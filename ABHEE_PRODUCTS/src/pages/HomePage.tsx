import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Flame,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl, formatLkr } from '../lib/whatsapp';
import { ProductCard } from '../components/products/ProductCard';
import { SafeImage } from '../components/ui/SafeImage';

const HERO_SLIDES = [
  {
    id: 'slide-1',
    kicker: 'Authentic Sri Lankan Spice House',
    headlineLine1: 'REAL SPICE.',
    headlineLine2: 'BOLD FLAVOUR.',
    subtitle:
      'Slow-roasted Sri Lankan curry powders, sun-dried chillies, golden turmeric, and whole Ceylon spices packed fresh for everyday cooking.',
    ctaText: 'Shop Now',
    ctaTo: '/shop',
    secondaryText: 'Explore Categories',
    secondaryTo: '/category/curry-powders',
    image: '/src/assets/images/hero_ceylon_spices_1796998313916.jpg',
    imageClass: 'w-[165%] max-w-none -ml-[65%] h-full object-cover object-right',
    bgClass: 'from-[#F99A16] via-[#E8640C] to-[#CF0F0F]',
  },
  {
    id: 'slide-2',
    kicker: 'Roasted & Unroasted Classics',
    headlineLine1: 'SUNDAY CURRY.',
    headlineLine2: 'CLAY-POT AROMA.',
    subtitle:
      'Discover our signature Roasted Curry Powder and traditional Sri Lankan spice blends crafted for rich gravies and fragrant coconut curries.',
    ctaText: 'Shop Curry Powders',
    ctaTo: '/category/curry-powders',
    secondaryText: 'View Bestsellers',
    secondaryTo: '/shop?filter=bestsellers',
    image: '/src/assets/images/cat_curry_powders_1796998319375.jpg',
    imageClass: 'w-full h-full object-cover object-center',
    bgClass: 'from-[#CF0F0F] via-[#B50D0D] to-[#7E0909]',
  },
  {
    id: 'slide-3',
    kicker: 'Pure Whole Ceylon Harvest',
    headlineLine1: 'PURE CEYLON.',
    headlineLine2: 'WHOLE & FRESH.',
    subtitle:
      'Hand-selected Ceylon cinnamon quills, bold Sri Lankan black pepper, green cardamom, and fiery crushed chilli flakes delivered islandwide.',
    ctaText: 'Shop Whole Spices',
    ctaTo: '/category/whole-spices',
    secondaryText: 'Order via WhatsApp',
    secondaryTo: '/checkout',
    image: '/src/assets/images/cat_whole_spices_1796998304665.jpg',
    imageClass: 'w-full h-full object-cover object-center',
    bgClass: 'from-[#181210] via-[#4A170B] to-[#9E240A]',
  },
];

const DISH_COLLECTIONS = [
  {
    name: 'Chicken Curry',
    tag: 'ROASTED & FIERY',
    image: '/src/assets/images/dish_srilankan_curry_1796998319099.jpg',
    query: 'Chicken Curry',
    offset: false,
  },
  {
    name: 'Dhal & Tempering',
    tag: 'WARM & COMFORTING',
    image: '/src/assets/images/cat_curry_powders_1796998319375.jpg',
    query: 'Dhal & Tempering',
    offset: true,
  },
  {
    name: 'Pol Sambol',
    tag: 'BOLD & CRUNCHY',
    image: '/src/assets/images/cat_chilli_turmeric_1796998304231.jpg',
    query: 'Pol Sambol',
    offset: false,
  },
  {
    name: 'Yellow Rice & Biryani',
    tag: 'FRAGRANT & FESTIVE',
    image: '/src/assets/images/cat_whole_spices_1796998304665.jpg',
    query: 'Yellow Rice & Biryani',
    offset: true,
  },
  {
    name: 'Devilled Dishes',
    tag: 'SMOKY & SPICY',
    image: '/src/assets/images/story_spice_craft_1796998321603.jpg',
    query: 'Devilled Dishes',
    offset: false,
  },
];

const FAQS = [
  {
    q: 'How do I place an order on ABHEE PRODUCTS?',
    a: 'Add your preferred spices and packaging sizes (50 g, 100 g, 250 g, or 500 g) to your bag, enter your delivery address at Checkout, and click "Order Through WhatsApp". Your order is saved immediately with a unique order number, and WhatsApp opens with your complete message ready for you to press Send.',
  },
  {
    q: 'Do I need to pay online right now?',
    a: 'No online card payment is required. Orders are confirmed directly with our team on WhatsApp and delivered with Cash on Delivery across Sri Lanka.',
  },
  {
    q: 'How will delivery charges be calculated?',
    a: 'Delivery charges depend on your district and parcel weight and are confirmed by our team when we reply to your WhatsApp order message, unless a flat delivery rate is active.',
  },
  {
    q: 'Can I order bulk or custom spice packs?',
    a: 'Yes! Reach out to us directly on WhatsApp or via the Contact page for restaurant, catering, or custom family pack requests.',
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    quote:
      'Sample customer feedback placeholder — replace with verified ABHEE PRODUCTS customer reviews from your WhatsApp orders.',
    author: 'Sample Customer · Colombo',
    dish: 'Roasted Curry Powder & Chilli Flakes',
  },
  {
    quote:
      'Sample customer feedback placeholder — highlight what real families love about your spice aroma, packaging freshness, and quick delivery.',
    author: 'Sample Customer · Matara',
    dish: 'Sri Lankan Kitchen Essentials Box',
  },
  {
    quote:
      'Sample customer feedback placeholder — ordering through WhatsApp was simple and our spices arrived neatly packed.',
    author: 'Sample Customer · Kandy',
    dish: 'Pure Ceylon Turmeric & Whole Spices',
  },
];

export function HomePage() {
  const { settings, categories, products, addToCart, setCartOpen, loading } = useStore();
  const [slideIdx, setSlideIdx] = useState(0);

  // Advance the hero carousel every 10 seconds. The interval is cleaned up
  // automatically when the page unmounts.
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setSlideIdx((current) => (current + 1) % HERO_SLIDES.length);
    }, 10_000);

    return () => window.clearInterval(intervalId);
  }, []);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const slide = HERO_SLIDES[slideIdx];
  const reduceMotion = useReducedMotion();
  /** Slide text; the first slide can be edited from the admin panel (Store settings → Home page). */
  const heroCopy = (idx: number): HeroCopyData => {
    const s = HERO_SLIDES[idx];
    const custom = idx === 0 ? settings?.heroHeadline?.trim() : '';
    const [first, ...rest] = custom ? custom.split('.') : [];
    return {
      line1: custom ? `${first}.` : s.headlineLine1,
      line2: custom && custom.includes('.') ? rest.join('.').trim() || s.headlineLine2 : s.headlineLine2,
      subtitle: (idx === 0 && settings?.heroSubheadline) || s.subtitle,
      ctaText: s.ctaText,
      ctaTo: s.ctaTo,
      secondaryText: s.secondaryText,
      secondaryTo: s.secondaryTo,
    };
  };
  const bestsellers = products.filter((p) => p.isBestseller).slice(0, 4);
  const featured = products.filter((p) => p.isFeatured).slice(0, 4);
  const spotlightProducts = products.filter((p) => p.isFeatured || p.isBestseller).slice(0, 3);
  const activeSpotlight = spotlightProducts[spotlightIdx % Math.max(1, spotlightProducts.length)];
  const spotlightVariant = activeSpotlight?.variants[1] || activeSpotlight?.variants[0];

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
    setTilt({ x: nx, y: ny });
  };

  const whatsappDirectUrl = buildWhatsAppUrl(
    settings?.whatsappNumber,
    `Hello ${settings?.brandName || 'ABHEE PRODUCTS'}, I have a question about your spices.`
  );

  return (
    <div className="overflow-x-clip">
      {/* 1. EDITORIAL HERO SECTION (Zoff-inspired bold pop-editorial energy + ABHEE brand colours) */}
      <section
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        className={`relative bg-gradient-to-br ${slide.bgClass} text-white transition-colors duration-700 ease-in-out`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 z-10">
              <div className="inline-flex items-center gap-4 mb-4">
                <img
                  src={settings?.logoUrl || '/assets/aistudio/logo-01_23ab6ee5.png'}
                  alt="ABHEE PRODUCTS official mark"
                  className="h-20 sm:h-24 w-auto object-contain -my-4 drop-shadow-[0_4px_12px_rgba(24,18,16,0.28)]"
                />
                <span className="grid font-heading text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#FFE52A]">
                  {HERO_SLIDES.map((s, idx) => (
                    <span
                      key={s.id}
                      aria-hidden={idx !== slideIdx}
                      className={`[grid-area:1/1] transition-opacity duration-500 ${idx === slideIdx ? 'opacity-100' : 'opacity-0'}`}
                    >
                      {s.kicker}
                    </span>
                  ))}
                </span>
              </div>

              {/*
                Every slide's copy is laid out invisibly in the same grid cell, so the hero is always as tall
                as its tallest slide and nothing below it jumps when the slides change.
              */}
              <div className="grid">
                {HERO_SLIDES.map((s, idx) => (
                  <div key={s.id} className="[grid-area:1/1] invisible" aria-hidden="true" inert>
                    <HeroCopy copy={heroCopy(idx)} animate={false} sizer />
                  </div>
                ))}
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={slide.id}
                    className="[grid-area:1/1]"
                    exit={{ opacity: 0, y: -14, transition: { duration: 0.28, ease: [0.4, 0, 1, 1] } }}
                  >
                    <HeroCopy copy={heroCopy(slideIdx)} animate={!reduceMotion} />
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Slide Controls */}
              <div className="mt-10 flex items-center gap-4">
                <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
                  {HERO_SLIDES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === slideIdx}
                      aria-label={`Show slide ${idx + 1}`}
                      onClick={() => setSlideIdx(idx)}
                      className={`abhee-tap h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                        idx === slideIdx ? 'w-9 bg-[#FFE52A]' : 'w-2.5 bg-white/45 hover:bg-white/75'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2 ml-2">
                  <button
                    type="button"
                    onClick={() => setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                    aria-label="Previous hero slide"
                    className="w-9 h-9 rounded-full bg-white/15 hover:bg-white hover:text-[#181210] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
                    aria-label="Next hero slide"
                    className="w-9 h-9 rounded-full bg-white/15 hover:bg-white hover:text-[#181210] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Visual Showcase with Cursor Parallax */}
            <div className="lg:col-span-6 relative">
              <motion.div
                animate={{ x: tilt.x, y: tilt.y }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                className="relative"
              >
                <div className="relative rounded-[28px] overflow-hidden border-[3px] border-white shadow-[8px_10px_0px_#181210] bg-[#E8640C] aspect-[4/3]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={slide.id}
                      initial={{ opacity: 0, scale: 1.04 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                      className="w-full h-full overflow-hidden"
                    >
                      <SafeImage
                        src={slide.image}
                        alt={slide.headlineLine1}
                        loading="eager"
                        className={slide.imageClass}
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Compact Floating Order Note */}
                <div className="animate-abhee-float hidden sm:flex items-center gap-3 absolute -bottom-5 -left-4 bg-white text-[#181210] px-4 py-3 rounded-2xl border-2 border-[#181210] shadow-[4px_4px_0px_#181210]">
                  <div className="w-10 h-10 rounded-xl bg-[#FFE52A] flex items-center justify-center shrink-0">
                    <MessageCircle className="w-5 h-5 text-[#CF0F0F]" />
                  </div>
                  <div>
                    <div className="font-heading text-xs font-extrabold uppercase tracking-wide">
                      Order via WhatsApp
                    </div>
                    <div className="text-xs text-[#574942]">Cash on Delivery · Islandwide</div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. BRAND BENEFITS TICKER */}
      <section aria-label="Brand highlights" className="bg-[#FFE52A] border-y-2 border-[#181210] py-3.5 overflow-hidden">
        <div className="animate-abhee-marquee flex items-center gap-10 whitespace-nowrap font-heading text-xs sm:text-sm font-extrabold uppercase tracking-[0.12em] text-[#181210]">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-10">
              <span className="inline-flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#CF0F0F]" /> Authentic Sri Lankan Spices
              </span>
              <span className="inline-flex items-center gap-2">
                <PackageCheck className="w-4 h-4 text-[#CF0F0F]" /> 50 g · 100 g · 250 g · 500 g Packs
              </span>
              <span className="inline-flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-[#CF0F0F]" /> Instant WhatsApp Ordering
              </span>
              <span className="inline-flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#CF0F0F]" /> Islandwide Courier Delivery
              </span>
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#CF0F0F]" /> Hygienically Packed Fresh
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 3. SHOP BY CATEGORY ("Find your flavour." — directly inspired by Zoff Screenshot 1) */}
      <section className="bg-[#FDF9F0] py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#CF0F0F] mb-2">
                Shop by Category
              </p>
              <h2 className="font-heading text-4xl sm:text-5xl font-black tracking-tight abhee-pop-heading">
                Find your flavour.
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 font-heading text-sm font-bold text-[#181210] hover:text-[#CF0F0F] transition-colors whitespace-nowrap"
            >
              <span>Browse full catalogue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                data-cursor="media"
                className="group flex flex-col rounded-2xl overflow-hidden border-2 bg-white transition-all duration-300 ease-out hover:-translate-y-1.5 hover:-rotate-1 focus-visible:-translate-y-1.5"
                style={{
                  borderColor: cat.accentColor || '#181210',
                  boxShadow: `0 5px 0 ${cat.accentColor || '#181210'}`,
                }}
              >
                <div className="aspect-[4/4.3] overflow-hidden relative bg-[#FDF9F0]">
                  <SafeImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.07]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>
                <div
                  className="px-3 py-3 flex items-center justify-between gap-1.5 transition-colors"
                  style={{ backgroundColor: cat.tintBg || '#FEF3C7' }}
                >
                  <div className="min-w-0">
                    <h3 className="font-heading text-[13px] font-extrabold text-[#181210] leading-tight whitespace-nowrap transition-transform duration-200 group-hover:-translate-y-0.5">
                      {cat.name}
                    </h3>
                    {cat.sinhalaName && (
                      <p className="font-sinhala text-[11px] text-[#574942] truncate mt-0.5">{cat.sinhalaName}</p>
                    )}
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#181210] transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. BESTSELLING PRODUCTS (Clean White Catalogue Surface) */}
      <section className="bg-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#6B5B53] mb-2">
                Kitchen Favourites · Sample Pricing
              </p>
              <h2 className="font-heading text-4xl sm:text-5xl font-black tracking-tight abhee-pop-heading inline-flex items-center gap-2">
                <span>Bestsellers.</span>
                <span aria-hidden="true" className="text-[#CF0F0F] text-3xl sm:text-4xl">♥</span>
              </h2>
            </div>
            <Link
              to="/shop?filter=bestsellers"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-[#181210] font-heading text-xs font-extrabold text-[#181210] hover:bg-[#181210] hover:text-[#FFE52A] transition-colors whitespace-nowrap"
            >
              <span>View All Bestsellers</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[0, 1, 2, 3].map((n) => (
                <div key={n} className="h-96 rounded-2xl bg-[#FDF9F0] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {bestsellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. PROMOTIONAL SPOTLIGHT BANNER (Directly inspired by Zoff Screenshot 2) */}
      {activeSpotlight && spotlightVariant && (
        <section className="bg-[#CF0F0F] text-white py-16 sm:py-20 relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6">
              <span className="font-heading text-xs font-bold uppercase tracking-[0.18em] text-[#FFE52A]">
                Featured Spice Spotlight
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSpotlightIdx(
                      (prev) => (prev - 1 + spotlightProducts.length) % spotlightProducts.length
                    )
                  }
                  aria-label="Previous featured spice"
                  className="w-10 h-10 rounded-full bg-white text-[#181210] flex items-center justify-center hover:bg-[#FFE52A] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSpotlightIdx((prev) => (prev + 1) % spotlightProducts.length)}
                  aria-label="Next featured spice"
                  className="w-10 h-10 rounded-full bg-white text-[#181210] flex items-center justify-center hover:bg-[#FFE52A] transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5">
                <Link
                  to={`/product/${activeSpotlight.slug}`}
                  data-cursor="media"
                  className="block rounded-3xl overflow-hidden border-[3px] border-white shadow-[8px_8px_0px_#181210] bg-[#F99A16] aspect-[4/3.6]"
                >
                  <SafeImage
                    src={
                      activeSpotlight.images.find((i) => i.isPrimary)?.imageUrl ||
                      activeSpotlight.images[0]?.imageUrl ||
                      ''
                    }
                    alt={activeSpotlight.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                </Link>
              </div>

              <div className="lg:col-span-7">
                <h2 className="font-heading text-3xl sm:text-5xl font-black leading-[1.06] tracking-tight abhee-pop-heading-white">
                  {settings?.promoTitle || 'Less guesswork.'}{' '}
                  <span className="text-[#FFE52A]">More flavour.</span>
                </h2>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <span className="font-heading text-lg sm:text-xl font-bold text-white">
                    {activeSpotlight.name} · {spotlightVariant.label}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#FFE52A] text-[#181210] font-heading text-sm font-black tabular-nums">
                    {formatLkr(spotlightVariant.priceLkr)}
                  </span>
                </div>

                <p className="mt-4 text-base text-white/90 max-w-xl leading-relaxed">
                  {activeSpotlight.shortDescription}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-heading font-semibold text-white/90">
                  <span>Heat: {activeSpotlight.heatLevel}</span>
                  <span aria-hidden="true">·</span>
                  <span>SKU: {spotlightVariant.sku}</span>
                  <span aria-hidden="true">·</span>
                  <span>Cash on Delivery</span>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-5">
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(activeSpotlight, spotlightVariant, 1);
                      setCartOpen(true);
                    }}
                    className="inline-flex items-center gap-2.5 px-7 py-4 rounded-xl bg-[#FFE52A] text-[#181210] font-heading text-sm font-extrabold abhee-btn-shadow hover:bg-white cursor-pointer"
                  >
                    <span>
                      Add to bag · {formatLkr(spotlightVariant.priceLkr)}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <Link
                    to={`/product/${activeSpotlight.slug}`}
                    className="font-heading text-xs sm:text-sm font-bold uppercase tracking-[0.12em] text-white hover:text-[#FFE52A] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span>View full details</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 6. SHOP BY DISH ("What are you cooking today?" — Directly inspired by Zoff Screenshot 4) */}
      <section className="bg-[#DF4708] text-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="font-heading text-xs font-bold uppercase tracking-[0.18em] text-white/85 mb-2">
            Shop by Dish
          </p>
          <h2 className="font-heading text-4xl sm:text-5xl font-black tracking-tight abhee-pop-heading-white">
            What are you cooking <span className="text-[#FFE52A]">today?</span>
          </h2>
          <p className="mt-2 text-base text-white/90">
            Pick a classic Sri Lankan dish—we will show you the exact spices you need.
          </p>

          <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5 items-start">
            {DISH_COLLECTIONS.map((dish) => (
              <Link
                key={dish.name}
                to={`/shop?dish=${encodeURIComponent(dish.query)}`}
                data-cursor="media"
                className={`group block ${dish.offset ? 'lg:mt-8' : ''}`}
              >
                <div className="rounded-2xl overflow-hidden border-[3px] border-white shadow-[5px_6px_0px_#181210] aspect-[4/4.6] bg-[#F99A16] transition-[translate,rotate,box-shadow] duration-300 ease-out group-hover:-translate-y-1.5 group-hover:rotate-[-1.5deg] group-hover:shadow-[7px_9px_0px_#181210] motion-reduce:transition-none">
                  <SafeImage
                    src={dish.image}
                    alt={dish.name}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                </div>
                <h3 className="mt-3.5 font-heading text-xl font-black text-white abhee-pop-heading-white group-hover:text-[#FFE52A] transition-colors">
                  {dish.name}
                </h3>
                <p className="text-[11px] font-heading font-bold uppercase tracking-[0.14em] text-white/85 mt-0.5">
                  {dish.tag}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. INSIDE ABHEE — BRAND STORY & PREPARATION */}
      <section className="bg-[#FDF9F0] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="rounded-3xl overflow-hidden border-2 border-[#181210] shadow-[8px_8px_0px_#F99A16] aspect-[16/11]">
                <SafeImage
                  src="/src/assets/images/story_spice_craft_1796998321603.jpg"
                  alt="Whole Sri Lankan spices prepared in a sunlit spice roastery"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6">
              <p className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#CF0F0F] mb-2">
                Inside ABHEE PRODUCTS
              </p>
              <h2 className="font-heading text-3xl sm:text-5xl font-black text-[#181210] leading-tight">
                Crafted for <span className="font-editorial italic text-[#CF0F0F]">authentic</span> Sri Lankan kitchens.
              </h2>
              <p className="mt-4 text-base text-[#574942] leading-relaxed">
                {settings?.aboutStory ||
                  'Editable brand story placeholder — customise your spice sourcing story and heritage in the Admin Dashboard.'}
              </p>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="pt-4 border-t-2 border-[#181210]">
                  <span className="font-display text-3xl text-[#CF0F0F]">01</span>
                  <h3 className="font-heading text-sm font-extrabold text-[#181210] mt-1">
                    Careful Selection
                  </h3>
                  <p className="text-xs text-[#574942] mt-1 leading-relaxed">
                    Cleaned whole spices inspected before roasting and milling.
                  </p>
                </div>
                <div className="pt-4 border-t-2 border-[#181210]">
                  <span className="font-display text-3xl text-[#F99A16]">02</span>
                  <h3 className="font-heading text-sm font-extrabold text-[#181210] mt-1">
                    Balanced Grinding
                  </h3>
                  <p className="text-xs text-[#574942] mt-1 leading-relaxed">
                    Prepared to preserve natural aroma, colour, and essential oils.
                  </p>
                </div>
                <div className="pt-4 border-t-2 border-[#181210]">
                  <span className="font-display text-3xl text-[#181210]">03</span>
                  <h3 className="font-heading text-sm font-extrabold text-[#181210] mt-1">
                    Fresh Packing
                  </h3>
                  <p className="text-xs text-[#574942] mt-1 leading-relaxed">
                    Sealed in convenient 50 g to 500 g sizes delivered straight to you.
                  </p>
                </div>
              </div>

              <div className="mt-8">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 font-heading text-sm font-extrabold text-[#CF0F0F] hover:underline"
                >
                  <span>Read our full brand story</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FEATURED SPICE COLLECTION */}
      <section className="bg-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#6B5B53] mb-2">
                Curated Pantry Picks
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-black text-[#181210]">
                Featured Spice Collection
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 font-heading text-sm font-bold text-[#CF0F0F] hover:underline"
            >
              <span>Shop all {products.length} products</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 9. CUSTOMER TESTIMONIALS (Clearly labeled editable placeholders) */}
      <section className="bg-[#FDF9F0] py-16 sm:py-20 border-y border-[#181210]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#CF0F0F] mb-2">
              Community Voices · Editable Sample Section
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl font-black text-[#181210]">
              Trusted in everyday Sri Lankan homes.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SAMPLE_TESTIMONIALS.map((item, idx) => (
              <blockquote
                key={idx}
                className="bg-white p-6 rounded-2xl border border-[#181210]/10 flex flex-col justify-between"
              >
                <p className="text-sm text-[#3F332E] leading-relaxed">
                  &ldquo;{item.quote}&rdquo;
                </p>
                <footer className="mt-5 pt-4 border-t border-[#181210]/8">
                  <div className="font-heading text-sm font-bold text-[#181210]">{item.author}</div>
                  <div className="text-xs text-[#6B5B53] mt-0.5">{item.dish}</div>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 10. WHY CHOOSE ABHEE + FAQ + WHATSAPP CONTACT CTA */}
      <section className="bg-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Why Choose + Direct Contact Card */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#CF0F0F] mb-2">
                Why Choose ABHEE PRODUCTS
              </p>
              <h2 className="font-heading text-3xl font-black text-[#181210]">
                Simple ordering. Honest spices.
              </h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3.5">
                <ShieldCheck className="w-5 h-5 text-[#CF0F0F] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-heading text-sm font-bold text-[#181210]">Direct-to-Home Ordering</h3>
                  <p className="text-sm text-[#574942]">
                    No account signup required—select your sizes, confirm your order via WhatsApp, and pay on delivery.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <Truck className="w-5 h-5 text-[#CF0F0F] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-heading text-sm font-bold text-[#181210]">Islandwide Courier Dispatch</h3>
                  <p className="text-sm text-[#574942]">
                    Packed carefully and dispatched across all 25 Sri Lankan districts with tracking updates.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-[#FFE52A] border-2 border-[#181210] shadow-[5px_5px_0px_#181210]">
              <h3 className="font-heading text-lg font-black text-[#181210]">
                Need help picking spices?
              </h3>
              <p className="text-sm text-[#3F332E] mt-1">
                Message our team directly on WhatsApp or visit our Contact page for bulk & custom orders.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {whatsappDirectUrl && (
                  <a
                    href={whatsappDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#CF0F0F] text-white font-heading text-xs font-extrabold hover:bg-[#A60B0B] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp Us</span>
                  </a>
                )}
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#181210] font-heading text-xs font-extrabold border border-[#181210]/20 hover:border-[#181210] transition-colors"
                >
                  <span>Contact Page</span>
                </Link>
              </div>
            </div>
          </div>

          {/* FAQ Accordion */}
          <div className="lg:col-span-7">
            <p className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#6B5B53] mb-2">
              Frequently Asked Questions
            </p>
            <h2 className="font-heading text-3xl font-black text-[#181210] mb-6">
              Ordering & Delivery Help
            </h2>

            <div className="divide-y divide-[#181210]/10 border-y border-[#181210]/10">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="py-4">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 text-left font-heading text-base font-bold text-[#181210] hover:text-[#CF0F0F] transition-colors cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#CF0F0F]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-sm text-[#574942] leading-relaxed pr-8">{faq.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Hero copy: headline and subtitle rise word by word on every slide change   */
/* ------------------------------------------------------------------------ */

interface HeroCopyData {
  line1: string;
  line2: string;
  subtitle: string;
  ctaText: string;
  ctaTo: string;
  secondaryText: string;
  secondaryTo: string;
}

const HERO_EASE = [0.22, 1, 0.36, 1] as const;

function RisingWords({ text, animate, delay, step, className = '' }: { text: string; animate: boolean; delay: number; step: number; className?: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  if (!animate) return <span className={className}>{text}</span>;
  return (
    <span className={className}>
      {words.map((w, i) => (
        <Fragment key={`${w}-${i}`}>
          <motion.span
            className="inline-block will-change-transform"
            initial={{ opacity: 0, y: '0.55em', rotate: 2 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: 0.55, ease: HERO_EASE, delay: delay + i * step }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </span>
  );
}

function HeroCopy({ copy, animate, sizer = false }: { copy: HeroCopyData; animate: boolean; sizer?: boolean }) {
  const Heading = sizer ? 'div' : 'h1';
  const Text = sizer ? 'div' : 'p';
  const line1Words = copy.line1.split(/\s+/).filter(Boolean).length;
  const line2Words = copy.line2.split(/\s+/).filter(Boolean).length;
  const subtitleStart = 0.12 * (line1Words + line2Words) + 0.1;
  const buttonsDelay = Math.min(subtitleStart + 0.35, 1.4);
  return (
    <>
      <Heading className="font-display text-[64px] sm:text-[84px] lg:text-[106px] leading-[0.88] tracking-wide uppercase abhee-hero-shadow">
        <RisingWords text={copy.line1} animate={animate} delay={0} step={0.12} className="block text-white" />
        <RisingWords text={copy.line2} animate={animate} delay={0.12 * line1Words} step={0.12} className="block text-[#FFE52A]" />
      </Heading>

      <Text className="mt-5 text-base sm:text-lg text-white/95 max-w-xl leading-relaxed font-medium">
        <RisingWords text={copy.subtitle} animate={animate} delay={subtitleStart} step={0.018} />
      </Text>

      <motion.div
        className="mt-8 flex flex-wrap items-center gap-4"
        initial={animate ? { opacity: 0, y: 14 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: HERO_EASE, delay: animate ? buttonsDelay : 0 }}
      >
        <Link
          to={copy.ctaTo}
          className="inline-flex items-center gap-2.5 px-7 py-4 rounded-xl bg-[#FFE52A] text-[#181210] font-heading text-sm sm:text-base font-extrabold abhee-btn-shadow hover:bg-white"
        >
          <span>{copy.ctaText}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>

        <Link
          to={copy.secondaryTo}
          className="inline-flex items-center gap-2 px-6 py-4 rounded-xl bg-[#181210]/25 backdrop-blur-xs border-2 border-white/80 text-white font-heading text-sm sm:text-base font-bold hover:bg-white hover:text-[#181210] transition-colors"
        >
          <span>{copy.secondaryText}</span>
        </Link>
      </motion.div>
    </>
  );
}
