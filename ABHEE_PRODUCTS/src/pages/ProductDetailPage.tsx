import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Flame,
  MessageCircle,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatLkr } from '../lib/whatsapp';
import { ProductCard } from '../components/products/ProductCard';
import { SafeImage } from '../components/ui/SafeImage';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { products, addToCart, setCartOpen, loading } = useStore();

  const product = products.find((p) => p.slug === slug);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!product) return;
    const defaultVar = product.variants.find((v) => v.isAvailable && v.stockQuantity > 0) || product.variants[0];
    setSelectedVariantId(defaultVar?.id ?? '');
    setActiveImageIdx(0);
    setQuantity(1);
    document.title = `${product.name} – ABHEE PRODUCTS`;
    // Only reset the selection when navigating to a different product, not on every catalogue refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  if (!loading && !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-heading text-3xl font-black text-[#181210]">Spice not found</h1>
        <p className="mt-2 text-sm text-[#574942]">
          The product you are looking for may no longer be listed.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#CF0F0F] text-white font-heading text-sm font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Browse All Spices</span>
        </Link>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="h-[460px] rounded-3xl bg-[#FDF9F0] animate-pulse" />
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const images = product.images.length > 0 ? product.images : [];
  const activeImage = images[activeImageIdx] || images[0];
  const outOfStock = !activeVariant || !activeVariant.isAvailable || activeVariant.stockQuantity <= 0;

  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
    .concat(products.filter((p) => p.id !== product.id && p.categoryId !== product.categoryId))
    .slice(0, 4);

  const handleAddToCart = () => {
    if (!activeVariant || outOfStock) return;
    addToCart(product, activeVariant, quantity);
    setJustAdded(true);
    setCartOpen(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const handleInstantCheckout = () => {
    if (!activeVariant || outOfStock) return;
    addToCart(product, activeVariant, quantity);
    navigate('/checkout');
  };

  return (
    <div className="bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#6B5B53] mb-8">
          <Link to="/" className="hover:text-[#CF0F0F]">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/shop" className="hover:text-[#CF0F0F]">Shop</Link>
          <span aria-hidden="true">/</span>
          {product.categorySlug && (
            <>
              <Link to={`/category/${product.categorySlug}`} className="hover:text-[#CF0F0F]">
                {product.categoryName}
              </Link>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span className="text-[#181210] font-semibold">{product.name}</span>
        </nav>

        {/* Main 2-Column Contiguous Purchase Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Sticky Image Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div className="relative rounded-3xl overflow-hidden border border-[#181210]/10 bg-[#FDF9F0] aspect-[4/3.6]">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? 'Zoom out product image' : 'Zoom in product image'}
                className="w-full h-full block overflow-hidden cursor-zoom-in"
              >
                <SafeImage
                  src={activeImage?.imageUrl || ''}
                  alt={activeImage?.altText || product.name}
                  loading="eager"
                  className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
                    zoomed ? 'scale-125 cursor-zoom-out' : 'hover:scale-105'
                  }`}
                />
              </button>
              <span className="pointer-events-none absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/90 text-[#181210] font-heading text-xs font-semibold shadow-sm">
                <ZoomIn className="w-3.5 h-3.5" />
                <span>{zoomed ? 'Click to reset' : 'Click to zoom'}</span>
              </span>
            </div>

            {images.length > 1 && (
              <div className="mt-4 flex items-center gap-3 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => {
                      setActiveImageIdx(idx);
                      setZoomed(false);
                    }}
                    aria-label={`View image ${idx + 1} of ${product.name}`}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                      idx === activeImageIdx
                        ? 'border-[#CF0F0F] shadow-sm'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeImage src={img.imageUrl} alt={img.altText} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="lg:col-span-6">
            <div className="flex items-center gap-2 text-xs font-heading font-semibold text-[#6B5B53]">
              <span>{product.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span>SKU {activeVariant?.sku || product.sku}</span>
              {product.isSample && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#CF0F0F]">Sample Listing</span>
                </>
              )}
            </div>

            <h1 className="mt-2 font-heading text-3xl sm:text-4xl font-black text-[#181210] leading-tight">
              {product.name}
            </h1>
            {product.sinhalaName && (
              <p className="font-sinhala text-base font-semibold text-[#6B5B53] mt-1">
                {product.sinhalaName}
              </p>
            )}

            {/* Dynamic Price & Stock Status */}
            <div className="mt-5 flex flex-wrap items-baseline gap-3 pb-5 border-b border-[#181210]/10">
              <span className="font-heading text-3xl font-black text-[#CF0F0F] tabular-nums">
                {activeVariant ? formatLkr(activeVariant.priceLkr) : 'N/A'}
              </span>
              {activeVariant?.compareAtPriceLkr && activeVariant.compareAtPriceLkr > activeVariant.priceLkr && (
                <span className="text-base text-[#8A7A72] line-through tabular-nums">
                  {formatLkr(activeVariant.compareAtPriceLkr)}
                </span>
              )}
              <span
                className={`ml-auto font-heading text-xs font-bold ${
                  outOfStock ? 'text-[#CF0F0F]' : 'text-[#15803D]'
                }`}
              >
                {outOfStock
                  ? 'Out of stock'
                  : activeVariant.stockQuantity <= 10
                    ? `Low stock · ${activeVariant.stockQuantity} left`
                    : 'In stock · Ready to pack'}
              </span>
            </div>

            <p className="mt-5 text-base text-[#3F332E] leading-relaxed">
              {product.fullDescription || product.shortDescription}
            </p>

            {/* Packaging Size Selector */}
            <div className="mt-7">
              <div className="flex items-center justify-between mb-2.5">
                <span className="font-heading text-xs font-bold uppercase tracking-wider text-[#181210]">
                  Select Packaging Size
                </span>
                <span className="text-xs text-[#6B5B53]">
                  Selected: <strong className="text-[#181210]">{activeVariant?.label}</strong>
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {product.variants.map((variant) => {
                  const selected = variant.id === activeVariant?.id;
                  const disabled = !variant.isAvailable || variant.stockQuantity <= 0;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setQuantity(1);
                      }}
                      className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#CF0F0F] bg-[#FDF9F0]'
                          : disabled
                            ? 'border-neutral-200 bg-neutral-100 opacity-50 cursor-not-allowed'
                            : 'border-[#181210]/12 hover:border-[#181210]'
                      }`}
                    >
                      <div className="font-heading text-sm font-extrabold text-[#181210]">
                        {variant.label}
                      </div>
                      <div className="font-heading text-xs font-bold text-[#CF0F0F] tabular-nums mt-0.5">
                        {formatLkr(variant.priceLkr)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Primary CTAs */}
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <div className="inline-flex items-center justify-between border-2 border-[#181210]/15 rounded-xl px-2 h-14 sm:w-36 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-[#FDF9F0] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-heading text-base font-extrabold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(activeVariant?.stockQuantity || 99, q + 1))
                  }
                  aria-label="Increase quantity"
                  className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-[#FDF9F0] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAddToCart}
                className={`flex-1 h-14 px-6 rounded-xl font-heading text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  outOfStock
                    ? 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                    : justAdded
                      ? 'bg-[#15803D] text-white'
                      : 'bg-[#CF0F0F] text-white abhee-btn-shadow hover:bg-[#A60B0B]'
                }`}
              >
                {justAdded ? (
                  <>
                    <Check className="w-5 h-5" />
                    <span>Added to Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-5 h-5" />
                    <span>
                      Add to Cart · {activeVariant ? formatLkr(activeVariant.priceLkr * quantity) : ''}
                    </span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleInstantCheckout}
              className="mt-3 w-full h-12 px-6 rounded-xl bg-[#FFE52A] text-[#181210] border-2 border-[#181210] font-heading text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 hover:bg-[#F99A16] transition-colors disabled:opacity-50 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Proceed Straight to WhatsApp Checkout</span>
            </button>

            {/* Product Information Panels */}
            <div className="mt-8 space-y-5 pt-7 border-t border-[#181210]/10">
              <div className="flex items-center gap-6 text-xs font-heading font-semibold text-[#574942]">
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-[#CF0F0F]" />
                  Heat Level: <strong className="text-[#181210]">{product.heatLevel}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[#F99A16]" />
                  Cash on Delivery Available
                </span>
              </div>

              <div>
                <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-[#181210]">
                  Ingredients
                </h2>
                <p className="mt-1.5 text-sm text-[#574942] leading-relaxed">
                  {product.ingredients || '100% pure Sri Lankan spice.'}
                </p>
              </div>

              <div>
                <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-[#181210]">
                  Storage Instructions
                </h2>
                <p className="mt-1.5 text-sm text-[#574942] leading-relaxed">
                  {product.storageInstructions}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Related Spices */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 pt-14 border-t border-[#181210]/10">
            <h2 className="font-heading text-2xl sm:text-3xl font-black text-[#181210] mb-8">
              Pairs Well With
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
