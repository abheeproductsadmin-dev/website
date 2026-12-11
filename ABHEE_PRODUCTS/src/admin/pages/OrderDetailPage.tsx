import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Phone, Printer } from 'lucide-react';
import type { DeliveryStatus, Order, OrderStatus, PaymentStatus } from '../../types/store';
import { sanitizeWhatsAppNumber } from '../../lib/whatsapp';
import { api, errorMessage } from '../api';
import { DELIVERY_STATUS, formatDateTime, formatLkr, NEXT_STATUS, ORDER_STATUS, PAYMENT_STATUS } from '../format';
import { useApi, useFlash } from '../hooks';
import { Alert, Badge, Button, Card, ConfirmDialog, Field, PageHeader, Select, Spinner, TextArea, TextInput } from '../ui';

type OrderDetail = Order & {
  history: Array<{ id: string; fromStatus: OrderStatus | null; toStatus: OrderStatus; note: string; changedBy: string; createdAt: string }>;
};

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, setData, error, loading } = useApi<{ order: OrderDetail }>(`/orders/${id}`);
  const [flash, setFlash] = useFlash();
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const order = data?.order;

  async function run(key: string, path: string, method: string, body: unknown, done: string) {
    setBusy(key);
    setActionError(null);
    try {
      const res = await api<{ order: OrderDetail }>(path, { method, body });
      setData(res);
      setFlash(done);
      return true;
    } catch (err) {
      setActionError(errorMessage(err));
      return false;
    } finally {
      setBusy(null);
    }
  }

  const setStatus = (status: OrderStatus, note = '') =>
    run(`status-${status}`, `/orders/${id}/status`, 'POST', { status, note }, `Order marked ${ORDER_STATUS[status].label.toLowerCase()}.`);

  if (loading && !order) return <Spinner />;
  if (error || !order)
    return (
      <>
        <BackLink />
        <Alert>{error ?? 'Order not found.'}</Alert>
      </>
    );

  const next = NEXT_STATUS[order.status];
  const customerWa = sanitizeWhatsAppNumber(order.customerPhone);

  return (
    <>
      <PageHeader
        back={<BackLink />}
        title={`Order ${order.orderNumber}`}
        description={`Placed ${formatDateTime(order.createdAt)}`}
        actions={
          <>
            <Button variant="secondary" icon={<Printer className="w-4 h-4" />} onClick={() => window.print()} className="print:hidden">
              Print
            </Button>
            {order.status !== 'cancelled' && order.status !== 'delivered' && (
              <Button variant="danger" onClick={() => setConfirmCancel(true)} className="print:hidden">
                Cancel order
              </Button>
            )}
            {order.status === 'cancelled' && (
              <Button variant="secondary" loading={busy === 'status-pending_whatsapp'} onClick={() => void setStatus('pending_whatsapp', 'Re-opened')} className="print:hidden">
                Re-open order
              </Button>
            )}
            {next && (
              <Button loading={busy === `status-${next}`} onClick={() => void setStatus(next)} className="print:hidden">
                Mark {ORDER_STATUS[next].label.toLowerCase()}
              </Button>
            )}
          </>
        }
      />

      <div className="space-y-4 mb-6 print:hidden">
        {flash && <Alert tone="success">{flash}</Alert>}
        {actionError && <Alert>{actionError}</Alert>}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card
            title="Items"
            actions={
              <div className="flex gap-2">
                <Badge tone={ORDER_STATUS[order.status].tone}>{ORDER_STATUS[order.status].label}</Badge>
                <Badge tone={PAYMENT_STATUS[order.paymentStatus].tone}>{PAYMENT_STATUS[order.paymentStatus].label}</Badge>
              </div>
            }
          >
            <table className="w-full text-sm">
              <thead className="sr-only">
                <tr>
                  <th>Item</th>
                  <th>Quantity</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-abhee-line">
                {order.items.map((i) => (
                  <tr key={i.id}>
                    <td className="py-2.5">
                      <span className="font-semibold">{i.productName}</span>
                      <span className="block text-xs text-abhee-muted">
                        {i.variantLabel} · {formatLkr(i.unitPriceLkr)} each
                      </span>
                    </td>
                    <td className="py-2.5 text-center tabular-nums">× {i.quantity}</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">{formatLkr(i.lineTotalLkr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="mt-4 pt-4 border-t border-abhee-line space-y-1 text-sm">
              <div className="flex justify-between">
                <dt className="text-abhee-muted">Subtotal</dt>
                <dd className="tabular-nums">{formatLkr(order.subtotalLkr)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-abhee-muted">Delivery</dt>
                <dd className="tabular-nums">{order.deliveryChargeLkr > 0 ? formatLkr(order.deliveryChargeLkr) : 'To be confirmed'}</dd>
              </div>
              <div className="flex justify-between font-heading font-black text-base pt-1">
                <dt>Total ({order.paymentMethod})</dt>
                <dd className="tabular-nums">{formatLkr(order.totalLkr)}</dd>
              </div>
            </dl>
          </Card>

          <CourierCard order={order} busy={busy === 'courier'} onSave={(body) => run('courier', `/orders/${id}/courier`, 'PUT', body, 'Delivery details saved.')} />
          <NotesCard order={order} busy={busy === 'notes'} onSave={(notes) => run('notes', `/orders/${id}/notes`, 'PUT', { internalNotes: notes }, 'Note saved.')} />
        </div>

        <div className="space-y-6">
          <Card title="Customer">
            <p className="font-heading font-extrabold">{order.customerName}</p>
            <p className="text-sm">{order.customerPhone}</p>
            {order.customerEmail && <p className="text-sm break-all">{order.customerEmail}</p>}
            <div className="flex flex-wrap gap-2 mt-3 print:hidden">
              {customerWa && (
                <a
                  href={`https://wa.me/${customerWa}?text=${encodeURIComponent(`Hello ${order.customerName}, this is ABHEE PRODUCTS about your order ${order.orderNumber}.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-[#25D366] text-white font-heading text-xs font-bold"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </a>
              )}
              <a href={`tel:${order.customerPhone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-white border border-abhee-ink/15 font-heading text-xs font-bold">
                <Phone className="w-4 h-4" /> Call
              </a>
            </div>
            <h3 className="mt-5 font-heading text-xs font-bold uppercase tracking-wider text-abhee-muted">Deliver to</h3>
            <p className="text-sm mt-1">
              {order.deliveryAddress}
              <br />
              {order.city}, {order.district} {order.postalCode}
            </p>
            {order.deliveryInstructions && (
              <>
                <h3 className="mt-4 font-heading text-xs font-bold uppercase tracking-wider text-abhee-muted">Customer note</h3>
                <p className="text-sm mt-1 whitespace-pre-wrap">{order.deliveryInstructions}</p>
              </>
            )}
            <p className="mt-4 text-xs text-abhee-muted">
              {order.whatsappOpenedAt ? `Customer opened WhatsApp ${formatDateTime(order.whatsappOpenedAt)}` : 'Customer has not opened WhatsApp from the order page yet.'}
            </p>
          </Card>

          <Card title="Payment" className="print:hidden">
            <Field label="Payment status" htmlFor="payment-status">
              <Select
                id="payment-status"
                value={order.paymentStatus}
                disabled={busy === 'payment'}
                onChange={(e) => void run('payment', `/orders/${id}/payment`, 'POST', { paymentStatus: e.target.value as PaymentStatus }, 'Payment updated.')}
              >
                {Object.entries(PAYMENT_STATUS).map(([v, s]) => (
                  <option key={v} value={v}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </Field>
            <p className="mt-2 text-xs text-abhee-muted">Mark it paid when the courier hands over the cash.</p>
          </Card>

          <Card title="History" className="print:hidden">
            <ol className="space-y-3">
              {order.history.map((h) => (
                <li key={h.id} className="text-sm">
                  <p className="font-semibold">{h.fromStatus === h.toStatus ? h.note : ORDER_STATUS[h.toStatus]?.label ?? h.toStatus}</p>
                  <p className="text-xs text-abhee-muted">
                    {formatDateTime(h.createdAt)} · {h.changedBy}
                    {h.note && h.fromStatus !== h.toStatus ? ` · ${h.note}` : ''}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title={`Cancel ${order.orderNumber}?`}
        message="The items go back into stock. You can re-open the order later if there is still enough stock."
        confirmLabel="Cancel order"
        busy={busy === 'status-cancelled'}
        onCancel={() => setConfirmCancel(false)}
        onConfirm={async () => {
          if (await setStatus('cancelled', 'Cancelled by admin')) setConfirmCancel(false);
        }}
      />
    </>
  );
}

function BackLink() {
  return (
    <Link to="/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-abhee-muted hover:text-abhee-ink mb-2 print:hidden">
      <ArrowLeft className="w-4 h-4" /> Orders
    </Link>
  );
}

function CourierCard({ order, busy, onSave }: { order: Order; busy: boolean; onSave: (body: Record<string, string>) => Promise<boolean> }) {
  const [draft, setDraft] = useState(order.courier);
  useEffect(() => setDraft(order.courier), [order.courier]);
  const set = (k: keyof typeof draft, v: string) => setDraft((d) => ({ ...d, [k]: v }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void onSave({
      courierCompany: draft.courierCompany,
      trackingNumber: draft.trackingNumber,
      dispatchDate: draft.dispatchDate || '',
      deliveryStatus: draft.deliveryStatus,
      deliveryNotes: draft.deliveryNotes,
    });
  };
  return (
    <Card title="Delivery">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Courier" htmlFor="courier-company">
          <TextInput id="courier-company" value={draft.courierCompany} onChange={(e) => set('courierCompany', e.target.value)} placeholder="e.g. Domex, Pronto, Koombiyo" />
        </Field>
        <Field label="Tracking number" htmlFor="courier-tracking">
          <TextInput id="courier-tracking" value={draft.trackingNumber} onChange={(e) => set('trackingNumber', e.target.value)} />
        </Field>
        <Field label="Dispatch date" htmlFor="courier-date">
          <TextInput id="courier-date" type="date" value={draft.dispatchDate || ''} onChange={(e) => set('dispatchDate', e.target.value)} />
        </Field>
        <Field label="Delivery status" htmlFor="courier-status">
          <Select id="courier-status" value={draft.deliveryStatus} onChange={(e) => set('deliveryStatus', e.target.value as DeliveryStatus)}>
            {Object.entries(DELIVERY_STATUS).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Delivery notes" htmlFor="courier-notes">
            <TextArea id="courier-notes" rows={2} value={draft.deliveryNotes} onChange={(e) => set('deliveryNotes', e.target.value)} />
          </Field>
        </div>
        <div className="sm:col-span-2 print:hidden">
          <Button type="submit" loading={busy}>
            Save delivery details
          </Button>
        </div>
      </form>
    </Card>
  );
}

function NotesCard({ order, busy, onSave }: { order: Order; busy: boolean; onSave: (notes: string) => Promise<boolean> }) {
  const [notes, setNotes] = useState(order.internalNotes ?? '');
  useEffect(() => setNotes(order.internalNotes ?? ''), [order.internalNotes]);
  return (
    <Card title="Private notes" className="print:hidden">
      <Field label="Only your team sees these" htmlFor="order-notes">
        <TextArea id="order-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Customer asked for delivery after 5 pm" />
      </Field>
      <Button className="mt-3" variant="secondary" loading={busy} disabled={notes === (order.internalNotes ?? '')} onClick={() => void onSave(notes)}>
        Save note
      </Button>
    </Card>
  );
}
