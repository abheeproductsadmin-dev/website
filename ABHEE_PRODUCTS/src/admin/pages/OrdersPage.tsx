import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Search } from 'lucide-react';
import type { Order } from '../../types/store';
import { formatDateTime, formatLkr, ORDER_STATUS, PAYMENT_STATUS } from '../format';
import { useApi } from '../hooks';
import { Alert, Badge, Card, EmptyState, PageHeader, Pagination, Spinner, TextInput } from '../ui';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'pending_whatsapp', label: 'New' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'packed', label: 'Packed' },
  { value: 'dispatched', label: 'Dispatched' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function OrdersPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || 'all';
  const page = Number(params.get('page') || 1);
  const from = params.get('from') || '';
  const to = params.get('to') || '';
  const [q, setQ] = useState(params.get('q') || '');

  // Search as you type, but wait for a short pause.
  useEffect(() => {
    const t = window.setTimeout(() => {
      if ((params.get('q') || '') !== q.trim()) update({ q: q.trim(), page: '' });
    }, 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  function update(patch: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    setParams(next, { replace: true });
  }

  const query = useMemo(() => {
    const s = new URLSearchParams({ status, page: String(page), pageSize: '25' });
    if (params.get('q')) s.set('q', params.get('q')!);
    if (from) s.set('from', from);
    if (to) s.set('to', to);
    return s.toString();
  }, [status, page, from, to, params]);

  const { data, error, loading } = useApi<{ orders: Order[]; total: number; page: number; pageSize: number }>(`/orders?${query}`);
  const exportHref = `/api/admin/orders/export.csv?${query}`;

  return (
    <>
      <PageHeader
        title="Orders"
        description="Every order placed on the website. Open one to confirm it, update delivery or mark it paid."
        actions={
          <a
            href={exportHref}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white border border-abhee-ink/15 font-heading text-sm font-bold hover:border-abhee-ink/40"
          >
            <Download className="w-4 h-4" /> Export CSV
          </a>
        }
      />

      <div className="flex flex-wrap gap-2 mb-4" role="tablist" aria-label="Order status">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={status === f.value}
            onClick={() => update({ status: f.value === 'all' ? '' : f.value, page: '' })}
            className={`px-3.5 py-1.5 rounded-full font-heading text-xs font-bold transition-colors cursor-pointer ${
              status === f.value ? 'bg-abhee-ink text-white' : 'bg-white border border-abhee-line hover:border-abhee-ink/40'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <Card>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] mb-4">
          <div className="relative">
            <Search className="w-4 h-4 text-abhee-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <label htmlFor="order-search" className="sr-only">
              Search orders
            </label>
            <TextInput id="order-search" type="search" placeholder="Order number, name, phone or town" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="from" className="text-xs font-bold text-abhee-muted">
              From
            </label>
            <TextInput id="from" type="date" value={from} onChange={(e) => update({ from: e.target.value, page: '' })} />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="to" className="text-xs font-bold text-abhee-muted">
              To
            </label>
            <TextInput id="to" type="date" value={to} onChange={(e) => update({ to: e.target.value, page: '' })} />
          </div>
        </div>

        {error && <Alert className="mb-4">{error}</Alert>}
        {loading && !data ? (
          <Spinner />
        ) : data && data.orders.length === 0 ? (
          <EmptyState title="No orders match">Try another status, search or date range.</EmptyState>
        ) : data ? (
          <div className={`overflow-x-auto -mx-5 ${loading ? 'opacity-60' : ''}`}>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-abhee-muted border-b border-abhee-line">
                  <th className="px-5 py-2 font-bold">Order</th>
                  <th className="px-3 py-2 font-bold">Customer</th>
                  <th className="px-3 py-2 font-bold hidden md:table-cell">Placed</th>
                  <th className="px-3 py-2 font-bold">Status</th>
                  <th className="px-3 py-2 font-bold hidden sm:table-cell">Payment</th>
                  <th className="px-5 py-2 font-bold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-abhee-line">
                {data.orders.map((o) => (
                  <tr key={o.id} className="hover:bg-abhee-cream">
                    <td className="px-5 py-3">
                      <Link to={`/orders/${o.id}`} className="font-heading font-extrabold text-abhee-red hover:underline">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <span className="font-semibold">{o.customerName}</span>
                      <span className="block text-xs text-abhee-muted">
                        {o.customerPhone} · {o.city}
                      </span>
                    </td>
                    <td className="px-3 py-3 hidden md:table-cell text-abhee-muted whitespace-nowrap">{formatDateTime(o.createdAt)}</td>
                    <td className="px-3 py-3">
                      <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                    </td>
                    <td className="px-3 py-3 hidden sm:table-cell">
                      <Badge tone={PAYMENT_STATUS[o.paymentStatus].tone}>{PAYMENT_STATUS[o.paymentStatus].label}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right font-heading font-bold tabular-nums whitespace-nowrap">{formatLkr(o.totalLkr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={(p) => update({ page: String(p) })} />}
      </Card>
    </>
  );
}
