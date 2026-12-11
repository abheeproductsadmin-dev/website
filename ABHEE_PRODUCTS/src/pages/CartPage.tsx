import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatLkr } from '../lib/whatsapp';
import { SafeImage } from '../components/ui/SafeImage';

export function CartPage() {
  const { cart, cartCount, cartSubtotal, updateCartQuantity, removeFromCart, settings } = useStore();

  return (
    <div className="bg-white min-h-[70vh] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#181210]/10">
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#CF0F0F] mb-1">
              Shopping Bag
            </p>
            <h1 className="font-heading text-3xl sm:text-4xl font-black text-[#181210]">
              Your Spice Cart ({cartCount})
            </h1>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 font-heading text-sm font-bold text-[#181210] hover:text-[#CF0F0F]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Continue Shopping</span>
          </Link>
        </div>

        {cart.length === 0 ? (
          <div className="my-14 py-16 px-6 rounded-3xl bg-[#FDF9F0] border border-[#181210]/10 text-center max-w-xl mx-auto">
            <ShoppingBag className="w-12 h-12 text-[#F99A16] mx-auto mb-4" />
            <h2 className="font-heading text-2xl font-black text-[#181210]">Your cart is empty</h2>
            <p className="mt-2 text-sm text-[#574942]">
              Pick your favourite Sri Lankan curry powders, chillies, and whole spices to get started.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#CF0F0F] text-white font-heading text-sm font-extrabold abhee-btn-shadow"
            >
              <span>Shop Spices</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Cart Items List */}
            <div className="lg:col-span-8 divide-y divide-[#181210]/10 border-b border-[#181210]/10">
              {cart.map((item) => (
                <div key={item.variantId} className="py-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                  <Link
                    to={`/product/${item.productSlug}`}
                    className="w-24 h-24 rounded-2xl overflow-hidden bg-[#FDF9F0] border border-[#181210]/10 shrink-0"
                  >
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/product/${item.productSlug}`}
                      className="font-heading text-lg font-extrabold text-[#181210] hover:text-[#CF0F0F]"
                    >
                      {item.productName}
                    </Link>
                    <p className="text-sm text-[#574942] mt-0.5">
                      Pack size: <strong className="text-[#181210]">{item.variantLabel}</strong> ·{' '}
                      <span className="tabular-nums">{formatLkr(item.unitPriceLkr)}</span> each
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5 w-full sm:w-auto">
                    <div className="inline-flex items-center border border-[#181210]/15 rounded-xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.variantId, item.quantity - 1)}
                        aria-label={`Decrease quantity for ${item.productName}`}
                        className="w-10 h-10 flex items-center justify-center hover:bg-[#FDF9F0] cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-10 text-center font-heading text-sm font-extrabold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.variantId, item.quantity + 1)}
                        aria-label={`Increase quantity for ${item.productName}`}
                        className="w-10 h-10 flex items-center justify-center hover:bg-[#FDF9F0] cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-right min-w-[92px]">
                      <div className="font-heading text-base font-black text-[#CF0F0F] tabular-nums">
                        {formatLkr(item.unitPriceLkr * item.quantity)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.variantId)}
                      aria-label={`Remove ${item.productName} ${item.variantLabel}`}
                      className="p-2 text-[#8A7A72] hover:text-[#CF0F0F] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary Card */}
            <aside className="lg:col-span-4 bg-[#FDF9F0] rounded-3xl p-6 sm:p-7 border border-[#181210]/12 lg:sticky lg:top-24">
              <h2 className="font-heading text-xl font-black text-[#181210] pb-4 border-b border-[#181210]/10">
                Order Summary
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-[#574942]">Subtotal ({cartCount} items)</dt>
                  <dd className="font-heading font-bold text-[#181210] tabular-nums">
                    {formatLkr(cartSubtotal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[#574942]">Delivery</dt>
                  <dd className="font-heading font-semibold text-[#181210]">
                    {settings && settings.deliveryChargeLkr > 0
                      ? formatLkr(settings.deliveryChargeLkr)
                      : settings?.deliveryNote || 'To be confirmed'}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[#574942]">Payment Method</dt>
                  <dd className="font-heading font-semibold text-[#181210]">Cash on Delivery</dd>
                </div>
                <div className="pt-3 border-t border-[#181210]/10 flex items-center justify-between text-base">
                  <dt className="font-heading font-extrabold text-[#181210]">Estimated Total</dt>
                  <dd className="font-heading text-xl font-black text-[#CF0F0F] tabular-nums">
                    {settings && settings.deliveryChargeLkr > 0
                      ? formatLkr(cartSubtotal + settings.deliveryChargeLkr)
                      : `${formatLkr(cartSubtotal)} + delivery`}
                  </dd>
                </div>
              </dl>

              <Link
                to="/checkout"
                className="mt-6 w-full py-4 px-5 rounded-xl bg-[#CF0F0F] text-white font-heading text-sm font-extrabold abhee-btn-shadow flex items-center justify-center gap-2"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <p className="mt-3 text-xs text-[#6B5B53] text-center">
                No account needed. Confirm your order directly on WhatsApp on the next step.
              </p>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
