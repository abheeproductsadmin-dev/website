import type { Order } from '../src/types/store';
import { formatLkr } from '../src/lib/whatsapp';

/**
 * Transactional email through Resend (https://resend.com) using its HTTP API.
 * Optional: when RESEND_API_KEY is not set, emails are skipped and logged.
 */

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

function notifyTo(): string[] {
  return (process.env.STORE_NOTIFICATION_EMAIL || 'abheeproducts@gmail.com')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

async function send(to: string[], subject: string, html: string, replyTo?: string): Promise<void> {
  if (!isEmailConfigured()) {
    console.info(`[email skipped: RESEND_API_KEY not set] ${subject}`);
    return;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM?.trim() || 'ABHEE PRODUCTS <onboarding@resend.dev>',
        to,
        subject,
        html,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
      signal: controller.signal,
    });
    if (!res.ok) console.error('Email send failed:', res.status, await res.text().catch(() => ''));
  } catch (err) {
    console.error('Email send failed:', err);
  } finally {
    clearTimeout(timer);
  }
}

function adminLink(path: string): string {
  const base = (process.env.APP_URL || '').replace(/\/$/, '');
  return base ? `${base}/control-panel${path}` : '';
}

export async function sendNewOrderEmail(order: Order): Promise<void> {
  const rows = order.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0">${esc(i.productName)} — ${esc(i.variantLabel)}</td><td style="padding:6px 0;text-align:center">${i.quantity}</td><td style="padding:6px 0;text-align:right">${esc(formatLkr(i.lineTotalLkr))}</td></tr>`
    )
    .join('');
  const link = adminLink(`/orders/${order.id}`);
  const html = `
  <div style="font-family:Arial,sans-serif;color:#181210;max-width:560px">
    <h2 style="margin:0 0 4px">New order ${esc(order.orderNumber)}</h2>
    <p style="margin:0 0 16px;color:#574942">${esc(new Date(order.createdAt).toLocaleString('en-LK', { timeZone: 'Asia/Colombo' }))}</p>
    <p style="margin:0"><strong>${esc(order.customerName)}</strong> · ${esc(order.customerPhone)}</p>
    <p style="margin:4px 0 16px">${esc(order.deliveryAddress)}, ${esc(order.city)}, ${esc(order.district)} ${esc(order.postalCode)}</p>
    <table style="width:100%;border-collapse:collapse;border-top:1px solid #eee;border-bottom:1px solid #eee">${rows}</table>
    <p style="margin:12px 0 0">Subtotal: ${esc(formatLkr(order.subtotalLkr))}<br/>Delivery: ${esc(order.deliveryChargeLkr > 0 ? formatLkr(order.deliveryChargeLkr) : 'To be confirmed')}<br/><strong>Total: ${esc(formatLkr(order.totalLkr))}</strong> (Cash on Delivery)</p>
    ${order.deliveryInstructions ? `<p>Notes: ${esc(order.deliveryInstructions)}</p>` : ''}
    ${link ? `<p><a href="${esc(link)}" style="display:inline-block;background:#CF0F0F;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Open in admin panel</a></p>` : ''}
  </div>`;
  await send(notifyTo(), `New order ${order.orderNumber} — ${formatLkr(order.totalLkr)}`, html, order.customerEmail || undefined);
}

export async function sendContactEmail(msg: { name: string; phone: string; email: string; message: string }): Promise<void> {
  const html = `
  <div style="font-family:Arial,sans-serif;color:#181210;max-width:560px">
    <h2 style="margin:0 0 12px">New message from the website</h2>
    <p style="margin:0"><strong>${esc(msg.name)}</strong> · ${esc(msg.phone)} ${msg.email ? '· ' + esc(msg.email) : ''}</p>
    <p style="white-space:pre-wrap;margin:12px 0">${esc(msg.message)}</p>
  </div>`;
  await send(notifyTo(), `Website message from ${msg.name}`, html, msg.email || undefined);
}
