import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatLkr } from '../../lib/whatsapp';
import { SafeImage } from '../ui/SafeImage';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    updateCartQuantity,
    removeFromCart,
    settings,
  } = useStore();

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cartOpen, setCartOpen]);

  return (
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 bg-[#181210]/55 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#181210]/10">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#CF0F0F]" />
                <h2 className="font-heading text-lg font-extrabold text-[#181210]">
                  Your Spice Bag ({cartCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close shopping cart"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#181210] hover:bg-[#FDF9F0] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-[#FDF9F0] flex items-center justify-center mb-4">
                    <ShoppingBag className="w-7 h-7 text-[#F99A16]" />
                  </div>
                  <h3 className="font-heading text-lg font-bold text-[#181210]">Your bag is empty</h3>
                  <p className="mt-2 text-sm text-[#574942] max-w-xs">
                    Explore freshly milled Sri Lankan curry powders, fiery chillies, and whole Ceylon spices.
                  </p>
                  <Link
                    to="/shop"
                    onClick={() => setCartOpen(false)}
                    className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#CF0F0F] text-white font-heading text-sm font-bold abhee-btn-shadow"
                  >
                    <span>Explore Spices</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-[#181210]/8">
                  {cart.map((item) => (
                    <li key={item.variantId} className="py-4 first:pt-0 flex gap-4">
                      <Link
                        to={`/product/${item.productSlug}`}
                        onClick={() => setCartOpen(false)}
                        className="w-20 h-20 rounded-xl overflow-hidden bg-[#FDF9F0] shrink-0 border border-[#181210]/8"
                      >
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.productName}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              to={`/product/${item.productSlug}`}
                              onClick={() => setCartOpen(false)}
                              className="font-heading text-sm font-bold text-[#181210] hover:text-[#CF0F0F] line-clamp-1"
                            >
                              {item.productName}
                            </Link>
                            <p className="text-xs text-[#6B5B53] mt-0.5">
                              Size: {item.variantLabel} · {formatLkr(item.unitPriceLkr)} each
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.variantId)}
                            aria-label={`Remove ${item.productName} ${item.variantLabel}`}
                            className="p-1.5 text-[#8A7A72] hover:text-[#CF0F0F] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#181210]/15 rounded-lg overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.variantId, item.quantity - 1)}
                              aria-label={`Decrease quantity for ${item.productName}`}
                              className="w-8 h-8 flex items-center justify-center hover:bg-[#FDF9F0] text-[#181210] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-9 text-center font-heading text-xs font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.variantId, item.quantity + 1)}
                              aria-label={`Increase quantity for ${item.productName}`}
                              className="w-8 h-8 flex items-center justify-center hover:bg-[#FDF9F0] text-[#181210] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="font-heading text-sm font-extrabold text-[#CF0F0F] tabular-nums">
                            {formatLkr(item.unitPriceLkr * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div className="px-6 py-5 bg-[#FDF9F0] border-t border-[#181210]/10">
                <div className="flex items-center justify-between text-sm text-[#574942] mb-1">
                  <span>Subtotal</span>
                  <span className="font-heading text-lg font-extrabold text-[#181210] tabular-nums">
                    {formatLkr(cartSubtotal)}
                  </span>
                </div>
                <p className="text-xs text-[#6B5B53] mb-4">
                  Delivery:{' '}
                  {settings && settings.deliveryChargeLkr > 0
                    ? formatLkr(settings.deliveryChargeLkr)
                    : settings?.deliveryNote || 'To be confirmed via WhatsApp'}{' '}
                  · Cash on Delivery
                </p>
                <div className="flex flex-col gap-2.5">
                  <Link
                    to="/checkout"
                    onClick={() => setCartOpen(false)}
                    className="w-full py-3.5 px-5 rounded-xl bg-[#CF0F0F] text-white font-heading text-sm font-bold text-center abhee-btn-shadow flex items-center justify-center gap-2"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/cart"
                    onClick={() => setCartOpen(false)}
                    className="w-full py-2.5 px-4 rounded-xl border border-[#181210]/15 bg-white text-[#181210] font-heading text-xs font-bold text-center hover:border-[#CF0F0F] hover:text-[#CF0F0F] transition-colors"
                  >
                    View Full Cart
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
