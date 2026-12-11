import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ShoppingBag, ArrowUpRight } from 'lucide-react';
import type { Product } from '../../types/store';
import { formatLkr } from '../../lib/whatsapp';
import { useStore } from '../../context/StoreContext';
import { SafeImage } from '../ui/SafeImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, setCartOpen } = useStore();
  const availableVariants = product.variants.filter((v) => v.isAvailable);
  const defaultVariant = availableVariants[1] || availableVariants[0] || product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState(defaultVariant?.id ?? '');
  const [justAdded, setJustAdded] = useState(false);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || defaultVariant;

  const primaryImage =
    product.images.find((i) => i.isPrimary)?.imageUrl || product.images[0]?.imageUrl || '';
  const secondaryImage = product.images.find((i) => !i.isPrimary)?.imageUrl;
  const outOfStock = !activeVariant || activeVariant.stockQuantity <= 0;

  const handleAdd = () => {
    if (!activeVariant || outOfStock) return;
    addToCart(product, activeVariant, 1);
    setJustAdded(true);
    setCartOpen(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const editorialLabel = product.isBestseller
    ? 'Bestseller'
    : product.isNewArrival
      ? 'New Arrival'
      : product.categoryName || 'Ceylon Spice';

  return (
    <article className="group flex flex-col bg-white rounded-2xl border border-[#181210]/10 overflow-hidden transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_14px_34px_rgba(24,18,16,0.10)]">
      {/* Product Photography */}
      <Link
        to={`/product/${product.slug}`}
        data-cursor="media"
        className="relative block aspect-[4/3] bg-[#FDF9F0] overflow-hidden focus-visible:outline-2 focus-visible:outline-[#CF0F0F]"
      >
        <SafeImage
          src={primaryImage}
          alt={product.name}
          className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${
            secondaryImage ? 'group-hover:opacity-0 transition-opacity' : ''
          }`}
        />
        {secondaryImage && (
          <SafeImage
            src={secondaryImage}
            alt={`${product.name} alternate view`}
            className="absolute inset-0 w-full h-full object-cover opacity-0 transition-all duration-500 ease-out group-hover:opacity-100 group-hover:scale-105"
          />
        )}
        <div className="absolute top-3 left-3 flex items-center gap-1.5 text-[11px] font-heading font-semibold uppercase tracking-wider text-[#181210] bg-white/92 backdrop-blur-xs px-2.5 py-1 rounded-md shadow-xs">
          <span>{editorialLabel}</span>
          {product.isSample && (
            <>
              <span aria-hidden="true" className="text-[#CF0F0F]">·</span>
              <span className="text-[#7C2D12]">Sample</span>
            </>
          )}
        </div>
        <span
          aria-hidden="true"
          className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-white/95 text-[#181210] flex items-center justify-center opacity-0 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0 shadow-sm"
        >
          <ArrowUpRight className="w-4 h-4" />
        </span>
      </Link>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center gap-2 text-xs text-[#6B5B53] mb-1">
          <span>{product.categoryName || 'Spices'}</span>
          {product.sinhalaName && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-sinhala">{product.sinhalaName}</span>
            </>
          )}
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="font-heading text-base sm:text-lg font-bold text-[#181210] leading-snug hover:text-[#CF0F0F] transition-colors line-clamp-1"
        >
          {product.name}
        </Link>

        <p className="mt-1.5 text-sm text-[#574942] leading-relaxed line-clamp-2 flex-1">
          {product.shortDescription}
        </p>

        {/* Interactive Packaging Size Selector */}
        <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label={`Packaging size for ${product.name}`}>
          {product.variants.map((variant) => {
            const active = variant.id === activeVariant?.id;
            const disabled = !variant.isAvailable || variant.stockQuantity <= 0;
            return (
              <button
                key={variant.id}
                type="button"
                disabled={disabled}
                onClick={() => setSelectedVariantId(variant.id)}
                className={`px-2.5 py-1 text-xs font-heading font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#181210] text-[#FFE52A] border-[#181210]'
                    : disabled
                      ? 'bg-neutral-100 text-neutral-400 border-neutral-200 line-through cursor-not-allowed'
                      : 'bg-white text-[#181210] border-[#181210]/18 hover:border-[#CF0F0F] hover:text-[#CF0F0F]'
                }`}
              >
                {variant.label}
              </button>
            );
          })}
        </div>

        {/* Price + Action Row */}
        <div className="mt-4 pt-3.5 border-t border-[#181210]/8 flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-lg font-extrabold text-[#CF0F0F] tabular-nums">
                {activeVariant ? formatLkr(activeVariant.priceLkr) : 'N/A'}
              </span>
              {activeVariant?.compareAtPriceLkr && activeVariant.compareAtPriceLkr > activeVariant.priceLkr && (
                <span className="text-xs text-[#8A7A72] line-through tabular-nums">
                  {formatLkr(activeVariant.compareAtPriceLkr)}
                </span>
              )}
            </div>
            <span className="text-[11px] text-[#6B5B53]">
              {outOfStock ? 'Out of stock' : `${activeVariant.label} pack`}
            </span>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAdd}
            aria-label={`Add ${product.name} ${activeVariant?.label ?? ''} to cart`}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg font-heading text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 ${
              outOfStock
                ? 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                : justAdded
                  ? 'bg-[#15803D] text-white'
                  : 'bg-[#CF0F0F] text-white hover:bg-[#A60B0B] active:scale-[0.98]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-4 h-4" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
