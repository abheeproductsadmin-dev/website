import { Link } from 'react-router-dom';
import { ArrowRight, Mail, RefreshCw } from 'lucide-react';
import type { Order } from '../../types/store';
import { useAuth } from '../auth';
import { formatLkr, ORDER_STATUS, timeAgo } from '../format';
import { useApi } from '../hooks';
import { Alert, Badge, Button, Card, EmptyState, PageHeader, Spinner } from '../ui';
import { StockEditor } from './StockEditor';

interface DashboardData {
  counts: { total: number; pending: number; confirmed: number; in_progress: number; delivered: number; cancelled: number };
  sales: { today: number; week: number; month: number; orders_today: number; collected: number };
  series: Array<{ day: string; total: number; orders: number }>;
  lowStock: Array<{ variantId: string; productId: string; productName: string; variantLabel: string; stockQuantity: number }>;
  recentOrders: Order[];
  unreadMessages: number;
  emailConfigured: boolean;
}

function Kpi({ label, value, sub, to }: { label: string; value: string; sub?: string; to?: string }) {
  const body = (
    <>
      <p className="font-heading text-xs font-bold uppercase tracking-wider text-abhee-muted">{label}</p>
      <p className="mt-2 font-heading text-2xl font-black tabular-nums">{value}</p>
      {sub && <p className="mt-1 text-xs text-abhee-muted">{sub}</p>}
    </>
  );
  const cls = 'block bg-white rounded-2xl border border-abhee-line p-5';
  return to ? (
    <Link to={to} className={`${cls} hover:border-abhee-red transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abhee-red`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function DashboardPage() {
  const { admin } = useAuth();
  const { data, error, loading, reload } = useApi<DashboardData>('/dashboard');
  const max = Math.max(1, ...(data?.series.map((d) => d.total) ?? [1]));

  return (
    <>
      <PageHeader
        title={`Welcome${admin?.name ? ', ' + admin.name.split(' ')[0] : ''}`}
        description="Today's snapshot of your store."
        actions={
          <Button variant="secondary" onClick={() => void reload()} loading={loading} icon={<RefreshCw className="w-4 h-4" />}>
            Refresh
          </Button>
        }
      />
      {error && <Alert className="mb-6">{error}</Alert>}
      {!data && loading && <Spinner />}
      {data && (
        <div className="space-y-6">
          {!data.emailConfigured && admin?.role === 'owner' && (
            <Alert tone="warning">
              New-order emails are off. Add RESEND_API_KEY in Vercel to get an email at your store address for every order and message.
            </Alert>
          )}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Kpi label="Sales today" value={formatLkr(data.sales.today)} sub={`${data.sales.orders_today} order(s)`} />
            <Kpi label="Last 7 days" value={formatLkr(data.sales.week)} />
            <Kpi label="This month" value={formatLkr(data.sales.month)} sub={`${formatLkr(data.sales.collected)} collected in total`} />
            <Kpi label="Needs confirming" value={String(data.counts.pending)} sub="New orders waiting for WhatsApp" to="/orders?status=pending_whatsapp" />
            <Kpi label="In progress" value={String(data.counts.confirmed + data.counts.in_progress)} sub="Confirmed, packing or on the way" to="/orders?status=open" />
            <Kpi label="Delivered" value={String(data.counts.delivered)} to="/orders?status=delivered" />
            <Kpi label="All orders" value={String(data.counts.total)} sub={`${data.counts.cancelled} cancelled`} to="/orders" />
            <Kpi label="Unread messages" value={String(data.unreadMessages)} to="/messages" />
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <Card title="Sales, last 14 days" className="lg:col-span-3">
              <div className="flex items-end gap-1.5 h-40" aria-hidden="true">
                {data.series.map((d) => (
                  <div key={d.day} className="flex-1 flex flex-col items-center justify-end h-full" title={`${d.day}: ${formatLkr(d.total)} (${d.orders} orders)`}>
                    <div className="w-full rounded-t-md bg-abhee-red/85" style={{ height: `${Math.max(d.total > 0 ? 4 : 1, (d.total / max) * 100)}%` }} />
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-2 text-xs text-abhee-muted" aria-hidden="true">
                <span>{data.series[0]?.day.slice(5)}</span>
                <span>Today</span>
              </div>
              <table className="sr-only">
                <caption>Sales per day</caption>
                <tbody>
                  {data.series.map((d) => (
                    <tr key={d.day}>
                      <td>{d.day}</td>
                      <td>{formatLkr(d.total)}</td>
                      <td>{d.orders} orders</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            <Card title="Running low" className="lg:col-span-2">
              {data.lowStock.length === 0 ? (
                <p className="text-sm text-abhee-muted">Every size has more than 10 packs in stock.</p>
              ) : (
                <ul className="divide-y divide-abhee-line -my-2">
                  {data.lowStock.map((v) => (
                    <li key={v.variantId} className="flex items-center justify-between gap-3 py-2">
                      <Link to={`/products/${v.productId}`} className="min-w-0 text-sm hover:underline">
                        <span className="font-semibold block truncate">{v.productName}</span>
                        <span className="text-xs text-abhee-muted">{v.variantLabel}</span>
                      </Link>
                      <StockEditor variantId={v.variantId} value={v.stockQuantity} onSaved={() => void reload()} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card
            title="Latest orders"
            actions={
              <Link to="/orders" className="inline-flex items-center gap-1 text-sm font-bold text-abhee-red hover:underline">
                All orders <ArrowRight className="w-4 h-4" />
              </Link>
            }
          >
            {data.recentOrders.length === 0 ? (
              <EmptyState title="No orders yet">Orders placed on the website will appear here.</EmptyState>
            ) : (
              <ul className="divide-y divide-abhee-line -my-2">
                {data.recentOrders.map((o) => (
                  <li key={o.id}>
                    <Link to={`/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-abhee-cream -mx-2 px-2 rounded-lg">
                      <div className="min-w-0">
                        <p className="font-heading text-sm font-extrabold">
                          {o.orderNumber} · {o.customerName}
                        </p>
                        <p className="text-xs text-abhee-muted">
                          {o.city}, {o.district} · {timeAgo(o.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                        <span className="font-heading text-sm font-bold tabular-nums">{formatLkr(o.totalLkr)}</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          {data.unreadMessages > 0 && (
            <Link to="/messages" className="inline-flex items-center gap-2 text-sm font-bold text-abhee-red hover:underline">
              <Mail className="w-4 h-4" /> You have {data.unreadMessages} unread message(s)
            </Link>
          )}
        </div>
      )}
    </>
  );
}
