import type { CheckoutFormInput } from '../types/store';

export const SRI_LANKA_DISTRICTS = [
  'Ampara',
  'Anuradhapura',
  'Badulla',
  'Batticaloa',
  'Colombo',
  'Galle',
  'Gampaha',
  'Hambantota',
  'Jaffna',
  'Kalutara',
  'Kandy',
  'Kegalle',
  'Kilinochchi',
  'Kurunegala',
  'Mannar',
  'Matale',
  'Matara',
  'Monaragala',
  'Mullaitivu',
  'Nuwara Eliya',
  'Polonnaruwa',
  'Puttalam',
  'Ratnapura',
  'Trincomalee',
  'Vavuniya',
] as const;

export function formatLkr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rs. ${safe.toLocaleString('en-LK')}`;
}

export function sanitizeWhatsAppNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D+/g, '');
  if (!digits) return null;

  // Convert local Sri Lankan format 07XXXXXXXX (10 digits) to 947XXXXXXXX
  if (digits.length === 10 && digits.startsWith('0')) {
    return `94${digits.slice(1)}`;
  }
  // Convert 9-digit local mobile without leading zero (7XXXXXXXX) to 947XXXXXXXX
  if (digits.length === 9 && digits.startsWith('7')) {
    return `94${digits}`;
  }
  // International format must be between 10 and 15 digits
  if (digits.length >= 10 && digits.length <= 15) {
    return digits;
  }
  return null;
}

export interface WhatsAppOrderLineItem {
  productName: string;
  variantLabel: string;
  quantity: number;
  lineTotalLkr: number;
}

export interface WhatsAppOrderPayload {
  brandName: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  district: string;
  postalCode?: string;
  deliveryInstructions?: string;
  items: WhatsAppOrderLineItem[];
  subtotalLkr: number;
  deliveryChargeLkr: number;
  deliveryNote?: string;
  /** Order qualified for free delivery (subtotal reached the free-delivery threshold). */
  freeDelivery?: boolean;
  paymentMethod?: string;
}

export function buildWhatsAppOrderMessage(payload: WhatsAppOrderPayload): string {
  const brand = (payload.brandName || 'ABHEE PRODUCTS').toUpperCase();
  const itemBlocks = payload.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.productName}\nSize: ${item.variantLabel}\nQuantity: ${item.quantity}\nPrice: ${formatLkr(item.lineTotalLkr)}`
    )
    .join('\n\n');

  const deliveryLine = payload.freeDelivery
    ? 'Free'
    : payload.deliveryChargeLkr > 0
      ? formatLkr(payload.deliveryChargeLkr)
      : payload.deliveryNote?.trim() || 'To be confirmed';

  const totalLine =
    payload.freeDelivery || payload.deliveryChargeLkr > 0
      ? formatLkr(payload.subtotalLkr + payload.deliveryChargeLkr)
      : `${formatLkr(payload.subtotalLkr)} + delivery`;

  const postalLine = payload.postalCode?.trim() ? `\nPostal Code: ${payload.postalCode.trim()}` : '';
  const instructions = payload.deliveryInstructions?.trim() || 'None';

  return [
    `NEW ORDER — ${brand}`,
    '',
    `Order Number: ${payload.orderNumber}`,
    '',
    'CUSTOMER DETAILS',
    '',
    `Name: ${payload.customerName.trim()}`,
    `Phone: ${payload.customerPhone.trim()}`,
    `Address: ${payload.deliveryAddress.trim()}`,
    `City: ${payload.city.trim()}`,
    `District: ${payload.district.trim()}${postalLine}`,
    '',
    'ORDER DETAILS',
    '',
    itemBlocks,
    '',
    'ORDER SUMMARY',
    '',
    `Subtotal: ${formatLkr(payload.subtotalLkr)}`,
    `Delivery: ${deliveryLine}`,
    `Total: ${totalLine}`,
    '',
    `Payment: ${payload.paymentMethod || 'Cash on Delivery'}`,
    '',
    `Delivery Instructions: ${instructions}`,
    '',
    'Please confirm this order.',
  ].join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string | null | undefined, message: string): string | null {
  const sanitized = sanitizeWhatsAppNumber(whatsappNumber);
  if (!sanitized) return null;
  return `https://wa.me/${sanitized}?text=${encodeURIComponent(message)}`;
}

export interface CheckoutValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof CheckoutFormInput, string>>;
}

export function validateCheckoutInput(input: CheckoutFormInput): CheckoutValidationResult {
  const errors: Partial<Record<keyof CheckoutFormInput, string>> = {};

  const name = input.customerName?.trim() ?? '';
  if (name.length < 2) {
    errors.customerName = 'Please enter your full name (at least 2 characters).';
  }

  const rawPhone = input.customerPhone?.trim() ?? '';
  const phoneDigits = rawPhone.replace(/\D+/g, '');
  if (!rawPhone || phoneDigits.length < 9 || phoneDigits.length > 15) {
    errors.customerPhone = 'Please enter a valid mobile number (e.g. 077 123 4567).';
  }

  const address = input.deliveryAddress?.trim() ?? '';
  if (address.length < 5) {
    errors.deliveryAddress = 'Please enter a complete delivery address.';
  }

  const city = input.city?.trim() ?? '';
  if (city.length < 2) {
    errors.city = 'Please enter your city or town.';
  }

  const district = input.district?.trim() ?? '';
  if (district.length < 2) {
    errors.district = 'Please select your district.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function calculateAuthoritativeTotals(
  items: Array<{ unitPriceLkr: number; quantity: number }>,
  deliveryChargeLkr: number
): { subtotalLkr: number; deliveryChargeLkr: number; totalLkr: number } {
  const subtotalLkr = items.reduce((sum, item) => {
    const qty = Math.max(0, Math.floor(item.quantity));
    const price = Math.max(0, Number(item.unitPriceLkr) || 0);
    return sum + price * qty;
  }, 0);
  const safeDelivery = Math.max(0, Number(deliveryChargeLkr) || 0);
  return {
    subtotalLkr,
    deliveryChargeLkr: safeDelivery,
    totalLkr: subtotalLkr + safeDelivery,
  };
}

export function formatOrderNumber(sequenceNumber: number): string {
  const n = Math.max(1, Math.floor(sequenceNumber));
  return `ABH-${String(n).padStart(5, '0')}`;
}

/**
 * What to show for delivery on the cart, checkout and order pages.
 * Mirrors the server: free when the subtotal reaches the free-delivery threshold.
 */
export function deliveryQuote(
  settings: { deliveryChargeLkr: number; freeDeliveryThresholdLkr?: number | null; deliveryNote?: string } | null | undefined,
  subtotalLkr: number,
  fallbackNote = 'To be confirmed'
): { feeLkr: number; free: boolean; label: string; total: string } {
  const threshold = settings?.freeDeliveryThresholdLkr ?? null;
  const free = threshold != null && threshold > 0 && subtotalLkr >= threshold;
  const fee = free ? 0 : Math.max(0, Number(settings?.deliveryChargeLkr) || 0);
  const known = free || fee > 0;
  return {
    feeLkr: fee,
    free,
    label: free ? 'Free' : fee > 0 ? formatLkr(fee) : settings?.deliveryNote || fallbackNote,
    total: known ? formatLkr(subtotalLkr + fee) : `${formatLkr(subtotalLkr)} + delivery`,
  };
}
