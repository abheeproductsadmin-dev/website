import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  SRI_LANKA_DISTRICTS,
  deliveryQuote,
  formatLkr,
  validateCheckoutInput,
} from '../lib/whatsapp';
import type { CheckoutFormInput, Order } from '../types/store';
import { SafeImage } from '../components/ui/SafeImage';

export function CheckoutPage() {
  const { cart, cartSubtotal, settings, clearCart, refreshStore, dismissToast } = useStore();

  const [form, setForm] = useState<CheckoutFormInput>({
    customerName: '',
    customerPhone: '',
    deliveryAddress: '',
    city: '',
    district: 'Colombo',
    postalCode: '',
    deliveryInstructions: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof CheckoutFormInput, string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedOrder, setSavedOrder] = useState<Order | null>(null);
  const [copied, setCopied] = useState(false);
  const [whatsappClicked, setWhatsappClicked] = useState(false);

  // Unique idempotency key per checkout attempt prevents duplicate order submissions
  const clientRequestId = useMemo(
    () => `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    []
  );

  const delivery = deliveryQuote(settings, cartSubtotal);

  const updateField = <K extends keyof CheckoutFormInput>(key: K, value: CheckoutFormInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || savedOrder) return;

    const validation = validateCheckoutInput(form);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setServerError('Please fix the highlighted delivery details before submitting.');
      return;
    }

    if (cart.length === 0) {
      setServerError('Your shopping bag is empty.');
      return;
    }

    setSubmitting(true);
    setServerError(null);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientRequestId,
          customerName: form.customerName.trim(),
          customerPhone: form.customerPhone.trim(),
          deliveryAddress: form.deliveryAddress.trim(),
          city: form.city.trim(),
          district: form.district.trim(),
          postalCode: form.postalCode?.trim() || '',
          deliveryInstructions: form.deliveryInstructions?.trim() || '',
          items: cart.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        throw new Error(data.error || 'Could not save your order. Please try again.');
      }

      setSavedOrder(data.order as Order);
      clearCart();
      dismissToast();
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      void refreshStore();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Something went wrong while saving your order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!savedOrder) return;
    try {
      await navigator.clipboard.writeText(savedOrder.whatsappMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  // Post-Submission Confirmation Screen (explicitly distinguishes Saved Order vs WhatsApp Confirmed)
  if (savedOrder) {
    return (
      <div className="bg-[#FDF9F0] min-h-[75vh] py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="bg-white rounded-3xl border-2 border-[#181210] shadow-[6px_6px_0px_#181210] p-6 sm:p-10">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FFE52A] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-7 h-7 text-[#181210]" />
              </div>
              <div>
                <p className="font-heading text-xs font-bold uppercase tracking-[0.14em] text-[#CF0F0F]">
                  Step 1 Complete · Order Saved — Awaiting WhatsApp Confirmation
                </p>
                <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-black text-[#181210]">
                  Order {savedOrder.orderNumber} Saved!
                </h1>
                <p className="mt-2 text-sm text-[#574942] leading-relaxed">
                  Your order details have been saved in our system with status{' '}
                  <strong className="text-[#181210]">Pending WhatsApp Confirmation</strong>. To complete
                  your order, open WhatsApp below and press <strong>Send</strong> so our team can confirm
                  delivery and pack your spices.
                </p>
              </div>
            </div>

            {/* Primary WhatsApp Action */}
            <div className="mt-7 p-5 rounded-2xl bg-[#FDF9F0] border border-[#181210]/12">
              {savedOrder.whatsappUrl ? (
                <div className="space-y-3">
                  <a
                    href={savedOrder.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      setWhatsappClicked(true);
                      // Lets the shop see which customers actually opened WhatsApp.
                      void fetch(`/api/orders/${savedOrder.id}/whatsapp-opened`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ orderNumber: savedOrder.orderNumber }),
                        keepalive: true,
                      }).catch(() => undefined);
                    }}
                    className="w-full py-4 px-6 rounded-xl bg-[#15803D] text-white font-heading text-sm sm:text-base font-extrabold abhee-btn-shadow flex items-center justify-center gap-2.5 hover:bg-[#166534]"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>Open WhatsApp &amp; Send Order {savedOrder.orderNumber}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <p className="text-xs text-[#574942] text-center">
                    {whatsappClicked
                      ? 'WhatsApp link opened. Remember to press Send inside WhatsApp—our team will confirm your order once received.'
                      : 'Clicking above opens WhatsApp App or WhatsApp Web with your full order pre-filled. Please press Send manually.'}
                  </p>
                </div>
              ) : (
                <div className="flex items-start gap-3 text-sm text-[#991B1B]">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-heading font-bold">Store WhatsApp number is not configured yet.</p>
                    <p className="text-xs mt-1 text-[#574942]">
                      Your order <strong>{savedOrder.orderNumber}</strong> is safely saved. Please copy the
                      order message below or ask the store owner to set the WhatsApp number in Admin Settings.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Receipt Summary */}
            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
              <div>
                <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-[#6B5B53] mb-2">
                  Delivery Details
                </h2>
                <p className="font-heading font-bold text-[#181210]">{savedOrder.customerName}</p>
                <p className="text-[#574942]">{savedOrder.customerPhone}</p>
                <p className="text-[#574942] mt-1">
                  {savedOrder.deliveryAddress}, {savedOrder.city}, {savedOrder.district}
                  {savedOrder.postalCode ? ` ${savedOrder.postalCode}` : ''}
                </p>
                {savedOrder.deliveryInstructions && (
                  <p className="text-xs text-[#6B5B53] mt-1">
                    Note: {savedOrder.deliveryInstructions}
                  </p>
                )}
              </div>

              <div>
                <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-[#6B5B53] mb-2">
                  Saved Order Items
                </h2>
                <ul className="space-y-1.5">
                  {savedOrder.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-2 text-[#181210]">
                      <span>
                        {item.productName} ({item.variantLabel}) × {item.quantity}
                      </span>
                      <span className="font-heading font-bold tabular-nums">
                        {formatLkr(item.lineTotalLkr)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 pt-2.5 border-t border-[#181210]/10 flex justify-between font-heading font-black text-[#CF0F0F]">
                  <span>Total ({savedOrder.paymentMethod})</span>
                  <span className="tabular-nums">
                    {savedOrder.deliveryChargeLkr > 0 || deliveryQuote(settings, savedOrder.subtotalLkr).free
                      ? formatLkr(savedOrder.totalLkr)
                      : `${formatLkr(savedOrder.subtotalLkr)} + delivery`}
                  </span>
                </div>
              </div>
            </div>

            {/* Generated WhatsApp Message Preview */}
            <div className="mt-7">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-[#6B5B53]">
                  Generated WhatsApp Message Preview
                </h2>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-[#CF0F0F] hover:underline cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Message'}</span>
                </button>
              </div>
              <pre className="p-4 rounded-xl bg-[#181210] text-white/90 text-xs leading-relaxed whitespace-pre-wrap font-mono overflow-x-auto">
                {savedOrder.whatsappMessage}
              </pre>
            </div>

            <div className="mt-7 pt-5 border-t border-[#181210]/10 flex flex-wrap items-center justify-between gap-3">
              <Link
                to="/shop"
                className="font-heading text-sm font-bold text-[#181210] hover:text-[#CF0F0F]"
              >
                ← Continue Shopping
              </Link>
              <Link
                to="/"
                className="px-5 py-2.5 rounded-xl bg-[#FDF9F0] border border-[#181210]/15 font-heading text-xs font-bold text-[#181210] hover:border-[#181210]"
              >
                Return to Homepage
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <ShoppingBag className="w-12 h-12 text-[#F99A16] mx-auto mb-4" />
        <h1 className="font-heading text-3xl font-black text-[#181210]">Nothing to check out yet</h1>
        <p className="mt-2 text-sm text-[#574942]">
          Add spices to your bag first, then return here to place your WhatsApp order.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#CF0F0F] text-white font-heading text-sm font-extrabold"
        >
          <span>Explore Spices</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-[#574942] hover:text-[#CF0F0F] mb-5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Cart</span>
        </Link>

        <h1 className="font-heading text-3xl sm:text-4xl font-black text-[#181210]">
          Checkout &amp; WhatsApp Ordering
        </h1>
        <p className="mt-2 text-sm text-[#574942] max-w-2xl">
          No account required. Enter your Sri Lankan delivery details below—we save your order first, then
          generate your WhatsApp confirmation message ready to send.
        </p>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Delivery Details Form */}
          <form onSubmit={handleSubmit} noValidate className="lg:col-span-7 space-y-5">
            {serverError && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-[#FEF2F2] border border-[#CF0F0F]/30 text-[#991B1B] text-sm flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="checkout-name" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                  Full Name *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={form.customerName}
                  onChange={(e) => updateField('customerName', e.target.value)}
                  placeholder="e.g. John Silva"
                  className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none ${
                    fieldErrors.customerName ? 'border-[#CF0F0F] bg-[#FEF2F2]/40' : 'border-[#181210]/18 focus:border-[#CF0F0F]'
                  }`}
                />
                {fieldErrors.customerName && (
                  <p className="mt-1 text-xs text-[#CF0F0F] font-semibold">{fieldErrors.customerName}</p>
                )}
              </div>

              <div>
                <label htmlFor="checkout-phone" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                  Mobile Number (WhatsApp) *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={form.customerPhone}
                  onChange={(e) => updateField('customerPhone', e.target.value)}
                  placeholder="e.g. 077 123 4567"
                  className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none ${
                    fieldErrors.customerPhone ? 'border-[#CF0F0F] bg-[#FEF2F2]/40' : 'border-[#181210]/18 focus:border-[#CF0F0F]'
                  }`}
                />
                {fieldErrors.customerPhone && (
                  <p className="mt-1 text-xs text-[#CF0F0F] font-semibold">{fieldErrors.customerPhone}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="checkout-address" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                Delivery Address *
              </label>
              <textarea
                id="checkout-address"
                rows={2}
                required
                value={form.deliveryAddress}
                onChange={(e) => updateField('deliveryAddress', e.target.value)}
                placeholder="House / apartment number, street name, lane"
                className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none ${
                  fieldErrors.deliveryAddress ? 'border-[#CF0F0F] bg-[#FEF2F2]/40' : 'border-[#181210]/18 focus:border-[#CF0F0F]'
                }`}
              />
              {fieldErrors.deliveryAddress && (
                <p className="mt-1 text-xs text-[#CF0F0F] font-semibold">{fieldErrors.deliveryAddress}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label htmlFor="checkout-city" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                  City / Town *
                </label>
                <input
                  id="checkout-city"
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  placeholder="e.g. Matara"
                  className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none ${
                    fieldErrors.city ? 'border-[#CF0F0F] bg-[#FEF2F2]/40' : 'border-[#181210]/18 focus:border-[#CF0F0F]'
                  }`}
                />
                {fieldErrors.city && (
                  <p className="mt-1 text-xs text-[#CF0F0F] font-semibold">{fieldErrors.city}</p>
                )}
              </div>

              <div>
                <label htmlFor="checkout-district" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                  District *
                </label>
                <select
                  id="checkout-district"
                  value={form.district}
                  onChange={(e) => updateField('district', e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border bg-white text-sm focus:outline-none ${
                    fieldErrors.district ? 'border-[#CF0F0F]' : 'border-[#181210]/18 focus:border-[#CF0F0F]'
                  }`}
                >
                  {SRI_LANKA_DISTRICTS.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>
                {fieldErrors.district && (
                  <p className="mt-1 text-xs text-[#CF0F0F] font-semibold">{fieldErrors.district}</p>
                )}
              </div>

              <div>
                <label htmlFor="checkout-postal" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                  Postal Code (Optional)
                </label>
                <input
                  id="checkout-postal"
                  type="text"
                  value={form.postalCode}
                  onChange={(e) => updateField('postalCode', e.target.value)}
                  placeholder="e.g. 81000"
                  className="w-full px-4 py-3 rounded-xl border border-[#181210]/18 text-sm focus:outline-none focus:border-[#CF0F0F]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="checkout-notes" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                Delivery Instructions (Optional)
              </label>
              <textarea
                id="checkout-notes"
                rows={2}
                value={form.deliveryInstructions}
                onChange={(e) => updateField('deliveryInstructions', e.target.value)}
                placeholder="Landmark, preferred delivery time, or call-before-arrival note"
                className="w-full px-4 py-3 rounded-xl border border-[#181210]/18 text-sm focus:outline-none focus:border-[#CF0F0F]"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 px-6 rounded-xl bg-[#CF0F0F] text-white font-heading text-sm sm:text-base font-extrabold abhee-btn-shadow flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
              >
                <MessageCircle className="w-5 h-5" />
                <span>{submitting ? 'Saving Your Order...' : 'Order Through WhatsApp'}</span>
              </button>
              <p className="mt-2.5 text-xs text-[#6B5B53] text-center">
                Clicking above saves your order first with Cash on Delivery, then prepares your WhatsApp message so you can press Send.
              </p>
            </div>
          </form>

          {/* Order Summary Sidebar */}
          <aside className="lg:col-span-5 bg-[#FDF9F0] rounded-3xl p-6 sm:p-7 border border-[#181210]/12 lg:sticky lg:top-24">
            <h2 className="font-heading text-lg font-black text-[#181210] pb-4 border-b border-[#181210]/10">
              Review Your Order
            </h2>

            <ul className="divide-y divide-[#181210]/8 my-4 max-h-80 overflow-y-auto pr-1">
              {cart.map((item) => (
                <li key={item.variantId} className="py-3 flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-white border border-[#181210]/8 shrink-0">
                    <SafeImage src={item.imageUrl} alt={item.productName} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-heading text-sm font-bold text-[#181210] truncate">
                      {item.productName}
                    </div>
                    <div className="text-xs text-[#6B5B53]">
                      {item.variantLabel} × {item.quantity}
                    </div>
                  </div>
                  <div className="font-heading text-sm font-extrabold text-[#181210] tabular-nums">
                    {formatLkr(item.unitPriceLkr * item.quantity)}
                  </div>
                </li>
              ))}
            </ul>

            <dl className="pt-4 border-t border-[#181210]/10 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#574942]">Subtotal</dt>
                <dd className="font-heading font-bold tabular-nums">{formatLkr(cartSubtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#574942]">Delivery</dt>
                <dd className="font-heading font-semibold">
                  {delivery.label}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#574942]">Payment</dt>
                <dd className="font-heading font-semibold">Cash on Delivery</dd>
              </div>
              <div className="pt-3 border-t border-[#181210]/10 flex justify-between items-baseline">
                <dt className="font-heading font-extrabold text-[#181210]">Total</dt>
                <dd className="font-heading text-xl font-black text-[#CF0F0F] tabular-nums">
                  {delivery.total}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </div>
  );
}
