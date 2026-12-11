import type { CourierDetails, Order, OrderStatus, PaymentStatus } from '../src/types/store';
import { buildWhatsAppOrderMessage, buildWhatsAppUrl } from '../src/lib/whatsapp';
import { query, queryOne, transaction } from './db';
import { getSettings } from './catalog';

type Row = Record<string, any>;
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v == null ? '' : String(v));

export interface OrderHistoryEntry {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string;
  changedBy: string;
  createdAt: string;
}

export type OrderDetail = Order & { history: OrderHistoryEntry[] };

function mapOrder(r: Row, items: Row[], courier: Row | null, whatsappNumber: string): Order {
  const c: CourierDetails = {
    orderId: r.id,
    courierCompany: courier?.courier_company ?? '',
    trackingNumber: courier?.tracking_number ?? '',
    dispatchDate: courier?.dispatch_date ?? '',
    deliveryStatus: courier?.delivery_status ?? 'awaiting_dispatch',
    deliveryNotes: courier?.delivery_notes ?? '',
    updatedAt: iso(courier?.updated_at ?? r.updated_at),
  };
  return {
    id: r.id,
    orderNumber: r.order_number,
    clientRequestId: r.client_request_id ?? undefined,
    customerName: r.customer_name,
    customerPhone: r.customer_phone,
    customerEmail: r.customer_email ?? '',
    deliveryAddress: r.delivery_address,
    city: r.city,
    district: r.district,
    postalCode: r.postal_code ?? '',
    deliveryInstructions: r.delivery_instructions ?? '',
    subtotalLkr: Number(r.subtotal_lkr),
    deliveryChargeLkr: Number(r.delivery_charge_lkr),
    totalLkr: Number(r.total_lkr),
    status: r.status,
    paymentMethod: r.payment_method,
    paymentStatus: r.payment_status,
    whatsappMessage: r.whatsapp_message ?? '',
    whatsappUrl: buildWhatsAppUrl(whatsappNumber, r.whatsapp_message ?? '') ?? '',
    whatsappOpenedAt: r.whatsapp_opened_at ? iso(r.whatsapp_opened_at) : null,
    internalNotes: r.internal_notes ?? '',
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
    items: items.map((i) => ({
      id: i.id,
      orderId: i.order_id,
      productId: i.product_id,
      variantId: i.variant_id,
      productName: i.product_name,
      variantLabel: i.variant_label,
      unitPriceLkr: Number(i.unit_price_lkr),
      quantity: Number(i.quantity),
      lineTotalLkr: Number(i.line_total_lkr),
    })),
    courier: c,
  };
}

async function hydrate(rows: Row[]): Promise<Order[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const [items, couriers, settings] = await Promise.all([
    query(`select * from order_items where order_id = any($1::uuid[]) order by created_at, id`, [ids]),
    query(`select * from courier_details where order_id = any($1::uuid[])`, [ids]),
    getSettings(),
  ]);
  return rows.map((r) =>
    mapOrder(
      r,
      items.filter((i) => i.order_id === r.id),
      couriers.find((c) => c.order_id === r.id) ?? null,
      settings.whatsappNumber
    )
  );
}

export async function getOrder(id: string): Promise<OrderDetail | null> {
  const row = await queryOne(`select * from orders where id = $1`, [id]);
  if (!row) return null;
  const [order] = await hydrate([row]);
  const history = await query(`select * from order_status_history where order_id = $1 order by created_at`, [id]);
  return {
    ...order,
    history: history.map((h) => ({
      id: h.id,
      fromStatus: h.from_status,
      toStatus: h.to_status,
      note: h.note,
      changedBy: h.changed_by,
      createdAt: iso(h.created_at),
    })),
  };
}

export interface PlaceOrderInput {
  clientRequestId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  city: string;
  district: string;
  postalCode?: string;
  deliveryInstructions?: string;
  items: Array<{ variantId: string; quantity: number }>;
}

/** Creates the order atomically in the database, then stores the WhatsApp message for it. */
export async function placeOrder(input: PlaceOrderInput): Promise<{ order: Order; duplicate: boolean }> {
  const customer = {
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    customerEmail: input.customerEmail?.trim() || '',
    deliveryAddress: input.deliveryAddress.trim(),
    city: input.city.trim(),
    district: input.district.trim(),
    postalCode: input.postalCode?.trim() || '',
    deliveryInstructions: input.deliveryInstructions?.trim() || '',
  };
  const result = await queryOne<{ r: { order_id: string; duplicate: boolean } }>(
    `select place_order($1, $2::jsonb, $3::jsonb) as r`,
    [input.clientRequestId || null, JSON.stringify(customer), JSON.stringify(input.items)]
  );
  const orderId = result!.r.order_id;
  let order = await getOrder(orderId);
  if (!order) throw new Error('Order was created but could not be loaded.');

  if (!result!.r.duplicate || !order.whatsappMessage) {
    const settings = await getSettings();
    const message = buildWhatsAppOrderMessage({
      brandName: settings.brandName,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      deliveryAddress: order.deliveryAddress,
      city: order.city,
      district: order.district,
      postalCode: order.postalCode,
      deliveryInstructions: order.deliveryInstructions,
      items: order.items,
      subtotalLkr: order.subtotalLkr,
      deliveryChargeLkr: order.deliveryChargeLkr,
      deliveryNote: settings.deliveryNote,
      freeDelivery:
        settings.freeDeliveryThresholdLkr != null && order.subtotalLkr >= settings.freeDeliveryThresholdLkr,
      paymentMethod: order.paymentMethod,
    });
    await query(`update orders set whatsapp_message = $2 where id = $1`, [orderId, message]);
    order = { ...order, whatsappMessage: message, whatsappUrl: buildWhatsAppUrl(settings.whatsappNumber, message) ?? '' };
  }
  return { order, duplicate: result!.r.duplicate };
}

export async function markWhatsappOpened(id: string, orderNumber: string): Promise<void> {
  // The order number acts as a light proof that the caller is the customer who placed it.
  await query(
    `update orders set whatsapp_opened_at = coalesce(whatsapp_opened_at, now()) where id = $1 and order_number = $2`,
    [id, orderNumber]
  );
}

export interface OrderListFilter {
  status?: OrderStatus | 'open' | 'all';
  q?: string;
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
}

function buildOrderWhere(f: Omit<OrderListFilter, 'page' | 'pageSize'>): { sql: string; params: unknown[] } {
  const where: string[] = [];
  const params: unknown[] = [];
  if (f.status === 'open') where.push(`status not in ('delivered', 'cancelled')`);
  else if (f.status && f.status !== 'all') {
    params.push(f.status);
    where.push(`status = $${params.length}`);
  }
  if (f.q) {
    params.push(`%${f.q.replace(/[%_\\]/g, (m) => '\\' + m)}%`);
    const n = params.length;
    where.push(
      `(order_number ilike $${n} or customer_name ilike $${n} or customer_phone ilike $${n} or city ilike $${n} or district ilike $${n})`
    );
  }
  if (f.from) {
    params.push(f.from);
    where.push(`created_at >= $${params.length}::date`);
  }
  if (f.to) {
    params.push(f.to);
    where.push(`created_at < ($${params.length}::date + 1)`);
  }
  return { sql: where.length ? 'where ' + where.join(' and ') : '', params };
}

export async function listOrders(f: OrderListFilter): Promise<{ orders: Order[]; total: number }> {
  const { sql, params } = buildOrderWhere(f);
  const totalRow = await queryOne<{ n: number }>(`select count(*)::int as n from orders ${sql}`, params);
  const rows = await query(
    `select * from orders ${sql} order by created_at desc limit ${f.pageSize} offset ${(f.page - 1) * f.pageSize}`,
    params
  );
  return { orders: await hydrate(rows), total: totalRow?.n ?? 0 };
}

export async function exportOrdersCsv(f: Omit<OrderListFilter, 'page' | 'pageSize'>): Promise<string> {
  const { sql, params } = buildOrderWhere(f);
  const rows = await query(`select * from orders ${sql} order by created_at desc limit 5000`, params);
  const orders = await hydrate(rows);
  const esc = (v: unknown) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = [
    'Order', 'Date', 'Status', 'Payment', 'Customer', 'Phone', 'Address', 'City', 'District', 'Postal code',
    'Items', 'Subtotal (LKR)', 'Delivery (LKR)', 'Total (LKR)', 'Courier', 'Tracking', 'Delivery status',
  ];
  const lines = orders.map((o) =>
    [
      o.orderNumber, o.createdAt, o.status, o.paymentStatus, o.customerName, o.customerPhone, o.deliveryAddress,
      o.city, o.district, o.postalCode,
      o.items.map((i) => `${i.quantity} x ${i.productName} (${i.variantLabel})`).join('; '),
      o.subtotalLkr, o.deliveryChargeLkr, o.totalLkr, o.courier.courierCompany, o.courier.trackingNumber,
      o.courier.deliveryStatus,
    ]
      .map(esc)
      .join(',')
  );
  return '﻿' + [header.map(esc).join(','), ...lines].join('\r\n');
}

export async function setOrderStatus(id: string, status: OrderStatus, note: string, by: string): Promise<void> {
  await query(`select set_order_status($1, $2, $3, $4)`, [id, status, note, by]);
}

export async function setPaymentStatus(id: string, status: PaymentStatus, by: string): Promise<boolean> {
  return transaction(async (c) => {
    const cur = await c.query(`select payment_status from orders where id = $1 for update`, [id]);
    if (cur.rowCount === 0) return false;
    if (cur.rows[0].payment_status === status) return true;
    await c.query(`update orders set payment_status = $2 where id = $1`, [id, status]);
    const s = await c.query(`select status from orders where id = $1`, [id]);
    await c.query(
      `insert into order_status_history (order_id, from_status, to_status, note, changed_by) values ($1, $2, $2, $3, $4)`,
      [id, s.rows[0].status, `Payment marked ${status}`, by]
    );
    return true;
  });
}

export async function updateCourier(id: string, patch: Partial<CourierDetails>): Promise<boolean> {
  const rows = await query(
    `insert into courier_details (order_id, courier_company, tracking_number, dispatch_date, delivery_status, delivery_notes)
     select id, $2, $3, nullif($4, ''), $5, $6 from orders where id = $1
     on conflict (order_id) do update set
       courier_company = excluded.courier_company, tracking_number = excluded.tracking_number,
       dispatch_date = excluded.dispatch_date, delivery_status = excluded.delivery_status,
       delivery_notes = excluded.delivery_notes
     returning order_id`,
    [
      id,
      patch.courierCompany ?? '',
      patch.trackingNumber ?? '',
      patch.dispatchDate ?? '',
      patch.deliveryStatus ?? 'awaiting_dispatch',
      patch.deliveryNotes ?? '',
    ]
  );
  return rows.length > 0;
}

export async function updateInternalNotes(id: string, notes: string): Promise<boolean> {
  const rows = await query(`update orders set internal_notes = $2 where id = $1 returning id`, [id, notes]);
  return rows.length > 0;
}

export async function dashboard(): Promise<Record<string, unknown>> {
  const [counts, sales, series, lowStock, recent, unread] = await Promise.all([
    queryOne(`select
        count(*)::int as total,
        count(*) filter (where status = 'pending_whatsapp')::int as pending,
        count(*) filter (where status = 'confirmed')::int as confirmed,
        count(*) filter (where status in ('processing','packed','dispatched'))::int as in_progress,
        count(*) filter (where status = 'delivered')::int as delivered,
        count(*) filter (where status = 'cancelled')::int as cancelled
      from orders`),
    queryOne(`select
        coalesce(sum(total_lkr) filter (where created_at >= date_trunc('day', now() at time zone 'Asia/Colombo') at time zone 'Asia/Colombo'), 0) as today,
        coalesce(sum(total_lkr) filter (where created_at >= now() - interval '7 days'), 0) as week,
        coalesce(sum(total_lkr) filter (where created_at >= date_trunc('month', now() at time zone 'Asia/Colombo') at time zone 'Asia/Colombo'), 0) as month,
        count(*) filter (where created_at >= date_trunc('day', now() at time zone 'Asia/Colombo') at time zone 'Asia/Colombo')::int as orders_today,
        coalesce(sum(total_lkr) filter (where payment_status = 'paid'), 0) as collected
      from orders where status <> 'cancelled'`),
    query(`select to_char(d, 'YYYY-MM-DD') as day,
              coalesce(sum(o.total_lkr), 0) as total, count(o.id)::int as orders
         from generate_series((now() at time zone 'Asia/Colombo')::date - 13, (now() at time zone 'Asia/Colombo')::date, interval '1 day') d
         left join orders o on (o.created_at at time zone 'Asia/Colombo')::date = d::date and o.status <> 'cancelled'
        group by d order by d`),
    query(`select v.id, v.label, v.stock_quantity, p.id as product_id, p.name
             from product_variants v join products p on p.id = v.product_id
            where v.is_available and p.is_available and v.stock_quantity <= $1
            order by v.stock_quantity, p.name limit 20`, [Number(process.env.LOW_STOCK_THRESHOLD || 10)]),
    query(`select * from orders order by created_at desc limit 6`),
    queryOne(`select count(*)::int as n from contact_messages where not is_read`),
  ]);
  return {
    counts,
    sales,
    series,
    lowStock: lowStock.map((r) => ({
      variantId: r.id,
      productId: r.product_id,
      productName: r.name,
      variantLabel: r.label,
      stockQuantity: Number(r.stock_quantity),
    })),
    recentOrders: await hydrate(recent),
    unreadMessages: unread?.n ?? 0,
  };
}
