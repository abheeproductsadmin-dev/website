import type { DeliveryStatus, OrderStatus, PaymentStatus } from '../types/store';

export { formatLkr } from '../lib/whatsapp';

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  pending_whatsapp: { label: 'New – awaiting WhatsApp', tone: 'amber' },
  confirmed: { label: 'Confirmed', tone: 'blue' },
  processing: { label: 'Processing', tone: 'blue' },
  packed: { label: 'Packed', tone: 'violet' },
  dispatched: { label: 'Dispatched', tone: 'violet' },
  delivered: { label: 'Delivered', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'gray' },
};

/** The normal next step for each status, shown as the main action on an order. */
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  pending_whatsapp: 'confirmed',
  confirmed: 'processing',
  processing: 'packed',
  packed: 'dispatched',
  dispatched: 'delivered',
};

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  unpaid: { label: 'Unpaid', tone: 'amber' },
  paid: { label: 'Paid', tone: 'green' },
  refunded: { label: 'Refunded', tone: 'gray' },
};

export const DELIVERY_STATUS: Record<DeliveryStatus, string> = {
  awaiting_dispatch: 'Awaiting dispatch',
  picked_up: 'Picked up by courier',
  in_transit: 'In transit',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  returned: 'Returned',
};

export type Tone = 'amber' | 'blue' | 'violet' | 'green' | 'gray' | 'red';

export function formatDateTime(v: string | null | undefined): string {
  if (!v) return '—';
  return new Date(v).toLocaleString('en-LK', { timeZone: 'Asia/Colombo', dateStyle: 'medium', timeStyle: 'short' });
}

export function formatDate(v: string | null | undefined): string {
  if (!v) return '—';
  return new Date(v).toLocaleDateString('en-LK', { timeZone: 'Asia/Colombo', dateStyle: 'medium' });
}

export function timeAgo(v: string): string {
  const s = Math.round((Date.now() - new Date(v).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return formatDate(v);
}

export function slugify(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
