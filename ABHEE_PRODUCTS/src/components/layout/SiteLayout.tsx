import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  Menu,
  MessageCircle,
  Search,
  ShoppingBag,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { buildWhatsAppUrl, formatLkr } from '../../lib/whatsapp';
import { CartDrawer } from '../cart/CartDrawer';
import { SafeImage } from '../ui/SafeImage';
import { useScrollReveal } from '../../lib/useScrollReveal';

export function SiteLayout({ children }: { children: React.ReactNode }) {
  const {
    settings,
    categories,
    products,
    cartCount,
    setCartOpen,
    searchOpen,
    setSearchOpen,
    toast,
    dismissToast,
    undoRemove,
  } = useStore();

  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [headerHidden, setHeaderHidden] = useState(false);
  const megaTimerRef = useRef<number | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);

  useScrollReveal(mainRef, location.pathname);

  const isHome = location.pathname === '/';

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      // Tuck the header away while reading down the page, bring it back on any scroll up.
      if (Math.abs(y - lastY) > 6) {
        setHeaderHidden(y > lastY && y > 320);
        lastY = y;
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMegaOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname, setSearchOpen]);

  const openMega = () => {
    if (megaTimerRef.current) window.clearTimeout(megaTimerRef.current);
    setMegaOpen(true);
  };

  const scheduleCloseMega = () => {
    if (megaTimerRef.current) window.clearTimeout(megaTimerRef.current);
    megaTimerRef.current = window.setTimeout(() => setMegaOpen(false), 180);
  };

  const searchResults = searchTerm.trim()
    ? products
        .filter((p) => {
          const q = searchTerm.trim().toLowerCase();
          return (
            p.name.toLowerCase().includes(q) ||
            p.sinhalaName.toLowerCase().includes(q) ||
            (p.categoryName ?? '').toLowerCase().includes(q) ||
            p.shortDescription.toLowerCase().includes(q)
          );
        })
        .slice(0, 6)
    : products.filter((p) => p.isBestseller).slice(0, 4);

  const announcementText =
    settings?.announcementBar ||
    'FRESHLY GROUND SRI LANKAN SPICES · ORDER DIRECT VIA WHATSAPP · ISLANDWIDE COURIER DELIVERY';

  const whatsappDirectUrl = buildWhatsAppUrl(
    settings?.whatsappNumber,
    `Hello ${settings?.brandName || 'ABHEE PRODUCTS'}, I would like to inquire about your spices.`
  );

  const featuredForMega = products.filter((p) => p.isFeatured).slice(0, 2);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#181210]">
      {/* 1. Dark Announcement Marquee Bar (Zoff-inspired) */}
      <div className="bg-[#181210] text-white h-9 flex items-center overflow-hidden border-b border-white/10">
        <div className="animate-abhee-marquee flex items-center gap-10 whitespace-nowrap text-[11px] font-heading font-semibold tracking-[0.14em] uppercase">
          {[0, 1, 2, 3].map((idx) => (
            <span key={idx} className="inline-flex items-center gap-3">
              <Sparkles className="w-3 h-3 text-[#FFE52A]" aria-hidden="true" />
              <span>{announcementText}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 2. Sticky Header with Clean 3-Zone Contract & Mega Menu */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 motion-reduce:transition-none ${
          headerHidden && !megaOpen && !mobileMenuOpen && !searchOpen ? '-translate-y-full' : 'translate-y-0'
        } ${
          scrolled || !isHome || megaOpen
            ? 'bg-white/97 backdrop-blur-md shadow-[0_4px_20px_rgba(24,18,16,0.06)] border-b border-[#181210]/8'
            : 'bg-[#FFFDF7]/95 backdrop-blur-sm border-b border-[#181210]/6'
        }`}
        onMouseLeave={scheduleCloseMega}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-8">
          {/* Zone 1: Official ABHEE PRODUCTS Logo (never modified, clear space preserved) */}
          <Link
            to="/"
            aria-label="ABHEE PRODUCTS Home"
            className="flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-[#CF0F0F] rounded-md"
          >
            <img
              src={settings?.logoUrl || '/assets/aistudio/logo-01_23ab6ee5.png'}
              alt="ABHEE PRODUCTS"
              className="h-20 sm:h-24 w-auto object-contain -my-5"
            />
          </Link>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-8 font-heading text-sm font-semibold text-[#181210]"
          >
            <div className="relative" onMouseEnter={openMega}>
              <button
                type="button"
                aria-expanded={megaOpen}
                onClick={() => setMegaOpen((o) => !o)}
                className="inline-flex items-center gap-1 py-2 whitespace-nowrap shrink-0 hover:text-[#CF0F0F] transition-colors cursor-pointer group"
              >
                <span className="relative">
                  Shop Spices
                  <span className="absolute left-0 -bottom-0.5 h-0.5 w-0 bg-[#CF0F0F] transition-all duration-200 group-hover:w-full" />
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${megaOpen ? 'rotate-180 text-[#CF0F0F]' : ''}`}
                />
              </button>
            </div>

            <Link
              to="/shop"
              className="py-2 whitespace-nowrap shrink-0 hover:text-[#CF0F0F] transition-colors relative group"
            >
              All Products
              <span className="absolute left-0 bottom-1 h-0.5 w-0 bg-[#CF0F0F] transition-all duration-200 group-hover:w-full" />
            </Link>

            <Link
              to="/about"
              className="py-2 whitespace-nowrap shrink-0 hover:text-[#CF0F0F] transition-colors relative group"
            >
              Our Story
              <span className="absolute left-0 bottom-1 h-0.5 w-0 bg-[#CF0F0F] transition-all duration-200 group-hover:w-full" />
            </Link>

            <Link
              to="/contact"
              className="py-2 whitespace-nowrap shrink-0 hover:text-[#CF0F0F] transition-colors relative group"
            >
              Contact
              <span className="absolute left-0 bottom-1 h-0.5 w-0 bg-[#CF0F0F] transition-all duration-200 group-hover:w-full" />
            </Link>
          </nav>

          {/* Zone 3: Search, Admin & Cart Action */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search spices"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#181210] hover:bg-[#FDF9F0] hover:text-[#CF0F0F] transition-colors cursor-pointer"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open cart, ${cartCount} items`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#CF0F0F] text-white font-heading text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 hover:bg-[#A60B0B] transition-colors shadow-sm cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Cart</span>
              <motion.span
                key={cartCount}
                initial={{ scale: 0.75 }}
                animate={{ scale: 1 }}
                className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#FFE52A] text-[#181210] text-xs font-extrabold tabular-nums"
              >
                {cartCount}
              </motion.span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-[#181210] hover:bg-[#FDF9F0] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Full-Width Mega Menu Dropdown */}
        <AnimatePresence>
          {megaOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onMouseEnter={openMega}
              onMouseLeave={scheduleCloseMega}
              className="hidden lg:block absolute left-0 right-0 top-full bg-white border-b border-[#181210]/10 shadow-[0_24px_48px_rgba(24,18,16,0.12)]"
            >
              <div className="max-w-7xl mx-auto px-8 py-8 grid grid-cols-12 gap-8">
                {/* Categories Grid */}
                <div className="col-span-7">
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-heading text-xs font-bold uppercase tracking-widest text-[#6B5B53]">
                      Browse by Category
                    </span>
                    <Link
                      to="/shop"
                      onClick={() => setMegaOpen(false)}
                      className="text-xs font-heading font-bold text-[#CF0F0F] hover:underline inline-flex items-center gap-1"
                    >
                      View all spices <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                  <div className="grid grid-cols-3 gap-3.5">
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/category/${cat.slug}`}
                        onClick={() => setMegaOpen(false)}
                        className="group flex items-center gap-3 p-2.5 rounded-xl border border-[#181210]/8 hover:border-[#CF0F0F] hover:bg-[#FDF9F0] transition-all"
                      >
                        <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-[#FDF9F0]">
                          <SafeImage
                            src={cat.imageUrl}
                            alt={cat.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-heading text-sm font-bold text-[#181210] group-hover:text-[#CF0F0F] truncate">
                            {cat.name}
                          </div>
                          {cat.sinhalaName && (
                            <div className="font-sinhala text-[11px] text-[#6B5B53] truncate">
                              {cat.sinhalaName}
                            </div>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Featured Picks */}
                <div className="col-span-5 pl-6 border-l border-[#181210]/8">
                  <span className="font-heading text-xs font-bold uppercase tracking-widest text-[#6B5B53] block mb-4">
                    Kitchen Favourites
                  </span>
                  <div className="grid grid-cols-2 gap-4">
                    {featuredForMega.map((prod) => {
                      const img = prod.images.find((i) => i.isPrimary)?.imageUrl || prod.images[0]?.imageUrl || '';
                      const minPrice = Math.min(...prod.variants.map((v) => v.priceLkr));
                      return (
                        <Link
                          key={prod.id}
                          to={`/product/${prod.slug}`}
                          onClick={() => setMegaOpen(false)}
                          className="group rounded-xl overflow-hidden border border-[#181210]/8 bg-[#FDF9F0] hover:border-[#CF0F0F] transition-colors"
                        >
                          <div className="aspect-[4/3] overflow-hidden">
                            <SafeImage
                              src={img}
                              alt={prod.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                          <div className="p-3">
                            <div className="font-heading text-xs font-bold text-[#181210] truncate">
                              {prod.name}
                            </div>
                            <div className="text-xs font-heading font-extrabold text-[#CF0F0F] mt-0.5 tabular-nums">
                              From {formatLkr(minPrice)}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-white border-t border-[#181210]/10 overflow-hidden"
            >
              <div className="px-5 py-5 space-y-4">
                <div className="flex flex-col space-y-2 font-heading font-bold text-base">
                  <Link to="/" className="py-2 text-[#181210] hover:text-[#CF0F0F]">
                    Home
                  </Link>
                  <Link to="/shop" className="py-2 text-[#181210] hover:text-[#CF0F0F]">
                    Shop All Spices
                  </Link>
                  <Link to="/about" className="py-2 text-[#181210] hover:text-[#CF0F0F]">
                    Our Story
                  </Link>
                  <Link to="/contact" className="py-2 text-[#181210] hover:text-[#CF0F0F]">
                    Contact
                  </Link>
                </div>
                <div className="pt-3 border-t border-[#181210]/10">
                  <p className="text-xs font-heading font-bold uppercase tracking-wider text-[#6B5B53] mb-3">
                    Categories
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/category/${cat.slug}`}
                        className="px-3 py-2 rounded-lg bg-[#FDF9F0] text-xs font-heading font-semibold text-[#181210]"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main ref={mainRef} className="flex-1">
        <div key={location.pathname} className="abhee-page-enter">
          {children}
        </div>
      </main>

      {/* Premium Editorial Footer */}
      <footer className="bg-[#181210] text-white pt-16 pb-10 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/12">
            {/* Brand Column */}
            <div className="md:col-span-4 space-y-4">
              <div className="inline-block bg-white/95 rounded-2xl p-3">
                <img
                  src={settings?.logoUrl || '/assets/aistudio/logo-01_23ab6ee5.png'}
                  alt="ABHEE PRODUCTS"
                  className="h-14 w-auto object-contain"
                />
              </div>
              <p className="text-sm text-white/75 leading-relaxed max-w-sm">
                {settings?.heroSubheadline ||
                  'Authentic Sri Lankan curry powders, fiery chillies, golden turmeric, and whole Ceylon spices.'}
              </p>
              {whatsappDirectUrl && (
                <a
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FFE52A] text-[#181210] font-heading text-xs font-extrabold hover:bg-[#F99A16] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Chat on WhatsApp</span>
                </a>
              )}
            </div>

            {/* Categories Column */}
            <div className="md:col-span-3">
              <h3 className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#FFE52A] mb-4">
                Shop Categories
              </h3>
              <ul className="space-y-2.5 text-sm text-white/80">
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <Link to={`/category/${cat.slug}`} className="hover:text-[#FFE52A] transition-colors">
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Quick Links */}
            <div className="md:col-span-2">
              <h3 className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#FFE52A] mb-4">
                Explore
              </h3>
              <ul className="space-y-2.5 text-sm text-white/80">
                <li>
                  <Link to="/shop" className="hover:text-[#FFE52A] transition-colors">
                    All Spices
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[#FFE52A] transition-colors">
                    About ABHEE
                  </Link>
                </li>
                <li>
                  <Link to="/cart" className="hover:text-[#FFE52A] transition-colors">
                    Shopping Cart
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-[#FFE52A] transition-colors">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-[#FFE52A] transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/cancellation-refund" className="hover:text-[#FFE52A] transition-colors">
                    Cancellation & Refund Policy
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact Details */}
            <div className="md:col-span-3">
              <h3 className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#FFE52A] mb-4">
                Contact & Ordering
              </h3>
              <ul className="space-y-2.5 text-sm text-white/80">
                <li>Phone: {settings?.phoneNumber || '077 006 2303'}</li>
                <li>Email: {settings?.email || 'abheeproducts@gmail.com'}</li>
                <li className="text-white/65 leading-relaxed">
                  {settings?.businessAddress || 'No.72, Sri Rathanapala Mawatha, Waliweriya, Matara.'}
                </li>
                <li className="text-xs text-[#FFE52A]/90 pt-1">
                  Cash on Delivery · Islandwide Courier
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/55">
            <p>© {new Date().getFullYear()} {settings?.brandName || 'ABHEE PRODUCTS'}. All rights reserved.</p>
            <div className="flex flex-wrap items-center justify-center gap-4"><Link to="/privacy" className="hover:text-[#FFE52A] transition-colors">Privacy Policy</Link><Link to="/cancellation-refund" className="hover:text-[#FFE52A] transition-colors">Cancellation & Refund Policy</Link></div>
          </div>
        </div>
      </footer>

      {/* Animated Slide-Over Cart Drawer */}
      <CartDrawer />

      {/* Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4"
            role="dialog"
            aria-modal="true"
            aria-label="Search spices"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSearchOpen(false)}
              className="fixed inset-0 bg-[#181210]/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, y: -16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-[#181210]/10"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearchOpen(false);
                  navigate(`/shop?q=${encodeURIComponent(searchTerm.trim())}`);
                }}
                className="flex items-center px-5 py-4 border-b border-[#181210]/10 gap-3"
              >
                <Search className="w-5 h-5 text-[#CF0F0F] shrink-0" />
                <input
                  autoFocus
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search curry powder, turmeric, cinnamon, කුළුබඩු..."
                  className="flex-1 text-base text-[#181210] placeholder:text-[#8A7A72] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="p-2 text-[#574942] hover:text-[#181210] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </form>
              <div className="p-5 max-h-[60vh] overflow-y-auto">
                <p className="text-xs font-heading font-bold uppercase tracking-wider text-[#6B5B53] mb-3">
                  {searchTerm.trim() ? 'Matching Spices' : 'Popular Spices'}
                </p>
                {searchResults.length === 0 ? (
                  <p className="text-sm text-[#574942] py-6 text-center">
                    No spices found matching &ldquo;{searchTerm}&rdquo;.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {searchResults.map((prod) => {
                      const img = prod.images.find((i) => i.isPrimary)?.imageUrl || prod.images[0]?.imageUrl || '';
                      const minPrice = Math.min(...prod.variants.map((v) => v.priceLkr));
                      return (
                        <Link
                          key={prod.id}
                          to={`/product/${prod.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 p-2.5 rounded-xl border border-[#181210]/8 hover:border-[#CF0F0F] hover:bg-[#FDF9F0] transition-colors"
                        >
                          <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#FDF9F0] shrink-0">
                            <SafeImage src={img} alt={prod.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-heading text-sm font-bold text-[#181210] truncate">
                              {prod.name}
                            </div>
                            <div className="text-xs font-heading font-bold text-[#CF0F0F] tabular-nums">
                              From {formatLkr(minPrice)}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Undoable Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            role="status"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#181210] text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-4 text-sm font-heading font-semibold"
          >
            <span>{toast.message}</span>
            {toast.undoItem && (
              <button
                type="button"
                onClick={undoRemove}
                className="inline-flex items-center gap-1 text-[#FFE52A] hover:underline cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
            )}
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="text-white/60 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
