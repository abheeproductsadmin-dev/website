import { useMemo, useState } from 'react';
import { ExternalLink, MessageCircle, Search, Truck } from 'lucide-react';
import type { DeliveryStatus, Order, OrderStatus, PaymentStatus } from '../../types/store';
import { buildWhatsAppUrl, formatLkr } from '../../lib/whatsapp';

interface AdminOrdersTabProps {
  orders: Order[];
  token: string;
  onRefresh: () => Promise<void>;
}

const ORDER_STATUSES: Array<{ value: OrderStatus; label: string }> = [
  { value: 'pending_whatsapp', label: 'Pending WhatsApp Confirmation' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'packed', label: 'Packed' },
  { value: 'dispatched', label: 'Dispatched' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const DELIVERY_STATUSES: Array<{ value: DeliveryStatus; label: string }> = [
  { value: 'awaiting_dispatch', label: 'Awaiting Dispatch' },
  { value: 'picked_up', label: 'Picked Up by Courier' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'returned', label: 'Returned' },
];

export function AdminOrdersTab({ orders, token, onRefresh }: AdminOrdersTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (q) {
        const hay = `${order.orderNumber} ${order.customerName} ${order.customerPhone} ${order.city} ${order.district}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, search, statusFilter]);

  const activeOrder = filtered.find((o) => o.id === selectedOrderId) || filtered[0] || null;

  const [courierDraft, setCourierDraft] = useState<{
    orderId: string;
    courierCompany: string;
    trackingNumber: string;
    dispatchDate: string;
    deliveryStatus: DeliveryStatus;
    deliveryNotes: string;
  } | null>(null);

  const currentCourier =
    activeOrder && courierDraft?.orderId === activeOrder.id
      ? courierDraft
      : activeOrder
        ? {
            orderId: activeOrder.id,
            courierCompany: activeOrder.courier.courierCompany,
            trackingNumber: activeOrder.courier.trackingNumber,
            dispatchDate: activeOrder.courier.dispatchDate,
            deliveryStatus: activeOrder.courier.deliveryStatus,
            deliveryNotes: activeOrder.courier.deliveryNotes,
          }
        : null;

  const updateOrderStatus = async (orderId: string, patch: { status?: OrderStatus; paymentStatus?: PaymentStatus }) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error('Failed to update order.');
      await onRefresh();
      setFeedback('Order updated successfully.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const saveCourier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder || !currentCourier) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/orders/${activeOrder.id}/courier`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          courierCompany: currentCourier.courierCompany,
          trackingNumber: currentCourier.trackingNumber,
          dispatchDate: currentCourier.dispatchDate,
          deliveryStatus: currentCourier.deliveryStatus,
          deliveryNotes: currentCourier.deliveryNotes,
        }),
      });
      if (!res.ok) throw new Error('Failed to update courier details.');
      await onRefresh();
      setFeedback('Courier & tracking information saved.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save courier details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6B5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search orders"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer name, phone, or district..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#181210]/15 bg-white text-sm focus:outline-none focus:border-[#CF0F0F]"
          />
        </div>
        <select
          aria-label="Filter orders by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
          className="px-4 py-2.5 rounded-xl border border-[#181210]/15 bg-white font-heading text-xs font-bold text-[#181210]"
        >
          <option value="all">All Order Statuses ({orders.length})</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {feedback && (
        <p role="status" className="px-4 py-2.5 rounded-xl bg-[#FDF9F0] border border-[#181210]/12 text-xs font-heading font-bold text-[#181210]">
          {feedback}
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#FDF9F0] border border-[#181210]/10 text-center">
          <p className="font-heading text-base font-bold text-[#181210]">No orders found</p>
          <p className="text-xs text-[#574942] mt-1">
            Orders submitted via Checkout appear here immediately with Pending WhatsApp Confirmation status.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Orders Table */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#181210]/12 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FDF9F0] border-b border-[#181210]/10 font-heading uppercase text-[#574942]">
                  <tr>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-3">Customer</th>
                    <th className="py-3 px-3">Total</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#181210]/8">
                  {filtered.map((order) => {
                    const selected = activeOrder?.id === order.id;
                    const statusLabel =
                      ORDER_STATUSES.find((s) => s.value === order.status)?.label || order.status;
                    return (
                      <tr
                        key={order.id}
                        className={`transition-colors ${
                          selected ? 'bg-[#FFE52A]/25' : 'hover:bg-[#FDF9F0]'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOrderId(order.id);
                              setCourierDraft(null);
                            }}
                            className="font-heading font-extrabold text-[#CF0F0F] hover:underline cursor-pointer"
                          >
                            {order.orderNumber}
                          </button>
                          <div className="text-[11px] text-[#6B5B53] tabular-nums">
                            {new Date(order.createdAt).toLocaleDateString('en-LK')}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-heading font-bold text-[#181210]">{order.customerName}</div>
                          <div className="text-[11px] text-[#6B5B53]">{order.district}</div>
                        </td>
                        <td className="py-3 px-3 font-heading font-bold text-[#181210] tabular-nums">
                          {formatLkr(order.totalLkr)}
                        </td>
                        <td className="py-3 px-4 font-heading font-semibold text-[#181210]">
                          {statusLabel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Active Order Detail + Courier Panel */}
          {activeOrder && currentCourier && (
            <div className="lg:col-span-6 bg-white rounded-2xl border border-[#181210]/12 p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#181210]/10">
                <div>
                  <p className="font-heading text-xs font-bold uppercase tracking-wider text-[#CF0F0F]">
                    Order Details
                  </p>
                  <h2 className="font-heading text-2xl font-black text-[#181210]">
                    {activeOrder.orderNumber}
                  </h2>
                </div>
                {(() => {
                  const customerWaUrl = buildWhatsAppUrl(
                    activeOrder.customerPhone,
                    `Hello ${activeOrder.customerName}, regarding your ABHEE PRODUCTS order ${activeOrder.orderNumber}: `
                  );
                  return customerWaUrl ? (
                    <a
                      href={customerWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] text-white font-heading text-xs font-bold hover:bg-[#166534]"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Chat Customer</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : null;
                })()}
              </div>

              {/* Status & Payment Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="admin-order-status" className="block font-heading text-xs font-bold uppercase text-[#574942] mb-1">
                    Order Status
                  </label>
                  <select
                    id="admin-order-status"
                    disabled={saving}
                    value={activeOrder.status}
                    onChange={(e) =>
                      void updateOrderStatus(activeOrder.id, { status: e.target.value as OrderStatus })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/18 bg-white font-heading text-xs font-bold"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="admin-payment-status" className="block font-heading text-xs font-bold uppercase text-[#574942] mb-1">
                    Payment Status ({activeOrder.paymentMethod})
                  </label>
                  <select
                    id="admin-payment-status"
                    disabled={saving}
                    value={activeOrder.paymentStatus}
                    onChange={(e) =>
                      void updateOrderStatus(activeOrder.id, {
                        paymentStatus: e.target.value as PaymentStatus,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/18 bg-white font-heading text-xs font-bold"
                  >
                    <option value="unpaid">Unpaid (COD Pending)</option>
                    <option value="paid">Paid / Collected</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
              </div>

              {/* Customer Info + Line Items */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#FDF9F0] p-4 rounded-xl">
                <div>
                  <p className="font-heading font-bold uppercase text-[#6B5B53] mb-1">Customer</p>
                  <p className="font-heading font-bold text-[#181210] text-sm">{activeOrder.customerName}</p>
                  <p className="text-[#574942]">{activeOrder.customerPhone}</p>
                  <p className="text-[#574942] mt-1">
                    {activeOrder.deliveryAddress}, {activeOrder.city}, {activeOrder.district}
                  </p>
                  {activeOrder.deliveryInstructions && (
                    <p className="text-[#CF0F0F] mt-1 font-semibold">
                      Note: {activeOrder.deliveryInstructions}
                    </p>
                  )}
                </div>
                <div>
                  <p className="font-heading font-bold uppercase text-[#6B5B53] mb-1">Items</p>
                  <ul className="space-y-1">
                    {activeOrder.items.map((item) => (
                      <li key={item.id} className="flex justify-between gap-2">
                        <span>
                          {item.productName} ({item.variantLabel}) × {item.quantity}
                        </span>
                        <span className="font-heading font-bold tabular-nums">
                          {formatLkr(item.lineTotalLkr)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 pt-2 border-t border-[#181210]/10 flex justify-between font-heading font-black text-[#CF0F0F]">
                    <span>Total</span>
                    <span className="tabular-nums">{formatLkr(activeOrder.totalLkr)}</span>
                  </div>
                </div>
              </div>

              {/* Courier Management Form */}
              <form onSubmit={saveCourier} className="space-y-3 pt-2 border-t border-[#181210]/10">
                <div className="flex items-center gap-2 font-heading text-xs font-extrabold uppercase tracking-wider text-[#181210]">
                  <Truck className="w-4 h-4 text-[#CF0F0F]" />
                  <span>Courier &amp; Delivery Management</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="courier-company" className="block text-[11px] font-heading font-bold text-[#574942] mb-1">
                      Courier Company
                    </label>
                    <input
                      id="courier-company"
                      type="text"
                      value={currentCourier.courierCompany}
                      onChange={(e) =>
                        setCourierDraft({ ...currentCourier, courierCompany: e.target.value })
                      }
                      placeholder="e.g. PromptX, Domex, Pronto"
                      className="w-full px-3 py-2 rounded-lg border border-[#181210]/15 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="courier-tracking" className="block text-[11px] font-heading font-bold text-[#574942] mb-1">
                      Tracking Number
                    </label>
                    <input
                      id="courier-tracking"
                      type="text"
                      value={currentCourier.trackingNumber}
                      onChange={(e) =>
                        setCourierDraft({ ...currentCourier, trackingNumber: e.target.value })
                      }
                      placeholder="Waybill / tracking #"
                      className="w-full px-3 py-2 rounded-lg border border-[#181210]/15 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="courier-date" className="block text-[11px] font-heading font-bold text-[#574942] mb-1">
                      Dispatch Date
                    </label>
                    <input
                      id="courier-date"
                      type="date"
                      value={currentCourier.dispatchDate}
                      onChange={(e) =>
                        setCourierDraft({ ...currentCourier, dispatchDate: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#181210]/15 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="courier-status" className="block text-[11px] font-heading font-bold text-[#574942] mb-1">
                      Delivery Status
                    </label>
                    <select
                      id="courier-status"
                      value={currentCourier.deliveryStatus}
                      onChange={(e) =>
                        setCourierDraft({
                          ...currentCourier,
                          deliveryStatus: e.target.value as DeliveryStatus,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#181210]/15 bg-white text-xs font-semibold"
                    >
                      {DELIVERY_STATUSES.map((ds) => (
                        <option key={ds.value} value={ds.value}>
                          {ds.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="courier-notes" className="block text-[11px] font-heading font-bold text-[#574942] mb-1">
                    Delivery Notes
                  </label>
                  <input
                    id="courier-notes"
                    type="text"
                    value={currentCourier.deliveryNotes}
                    onChange={(e) =>
                      setCourierDraft({ ...currentCourier, deliveryNotes: e.target.value })
                    }
                    placeholder="Dispatch remarks or courier contact"
                    className="w-full px-3 py-2 rounded-lg border border-[#181210]/15 text-xs"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#181210] text-[#FFE52A] font-heading text-xs font-extrabold hover:bg-[#CF0F0F] hover:text-white transition-colors cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Courier Details'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
