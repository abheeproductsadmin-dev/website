import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/products/ProductCard';

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'newest';

export function ShopPage() {
  const { products, categories, loading } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') ?? '';
  const initialDish = searchParams.get('dish') ?? '';
  const initialFilter = searchParams.get('filter') ?? 'all';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDish, setSelectedDish] = useState<string>(initialDish);
  const [maxPrice, setMaxPrice] = useState<number>(5000);
  const [collectionFilter, setCollectionFilter] = useState<'all' | 'bestsellers' | 'new'>(
    initialFilter === 'bestsellers' ? 'bestsellers' : initialFilter === 'new' ? 'new' : 'all'
  );
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
      if (collectionFilter === 'bestsellers' && !p.isBestseller) return false;
      if (collectionFilter === 'new' && !p.isNewArrival) return false;
      if (selectedDish && !p.dishTags.some((t) => t.toLowerCase() === selectedDish.toLowerCase())) {
        return false;
      }
      const minVariantPrice = Math.min(...p.variants.map((v) => v.priceLkr));
      if (minVariantPrice > maxPrice) return false;

      if (q) {
        const hay = `${p.name} ${p.sinhalaName} ${p.shortDescription} ${p.ingredients} ${p.categoryName ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const aMin = Math.min(...a.variants.map((v) => v.priceLkr));
      const bMin = Math.min(...b.variants.map((v) => v.priceLkr));
      if (sortBy === 'price_asc') return aMin - bMin;
      if (sortBy === 'price_desc') return bMin - aMin;
      if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
      return Number(b.isFeatured) - Number(a.isFeatured);
    });
  }, [products, selectedCategory, collectionFilter, selectedDish, maxPrice, query, sortBy]);

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setSelectedDish('');
    setMaxPrice(5000);
    setCollectionFilter('all');
    setSortBy('featured');
    setSearchParams({});
  };

  return (
    <div className="bg-white min-h-[70vh]">
      {/* Page Header */}
      <section className="bg-[#FDF9F0] border-b border-[#181210]/10 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#CF0F0F] mb-2">
            ABHEE PRODUCTS Catalogue
          </p>
          <h1 className="font-heading text-4xl sm:text-5xl font-black text-[#181210]">
            Shop All Sri Lankan Spices
          </h1>
          <p className="mt-2 text-base text-[#574942] max-w-2xl">
            Choose your preferred packaging size directly on any spice card or open a product for full ingredient and storage details.
          </p>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#181210]/10">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#6B5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search products"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search spices, ingredients, or Sinhala names..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#181210]/15 bg-white text-sm focus:outline-none focus:border-[#CF0F0F]"
            />
          </div>

          {/* Collection Quick Filter & Sort */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex p-1 bg-[#FDF9F0] rounded-xl border border-[#181210]/10">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'bestsellers', label: 'Bestsellers' },
                  { id: 'new', label: 'New Arrivals' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCollectionFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-heading font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    collectionFilter === tab.id
                      ? 'bg-[#181210] text-[#FFE52A]'
                      : 'text-[#574942] hover:text-[#181210]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs font-heading font-semibold text-[#574942]">
              <SlidersHorizontal className="w-4 h-4 text-[#CF0F0F]" />
              <label htmlFor="shop-price-filter" className="whitespace-nowrap">
                Starting under Rs. {maxPrice.toLocaleString('en-LK')}
              </label>
              <input
                id="shop-price-filter"
                type="range"
                min={200}
                max={5000}
                step={100}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-24 accent-[#CF0F0F]"
              />
            </div>

            <select
              aria-label="Sort spices"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="px-3.5 py-2 rounded-xl border border-[#181210]/15 bg-white font-heading text-xs font-bold text-[#181210] focus:outline-none focus:border-[#CF0F0F]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest Arrivals</option>
            </select>
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-5 pb-6">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 rounded-lg font-heading text-xs font-bold border transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#CF0F0F] text-white border-[#CF0F0F]'
                : 'bg-white text-[#181210] border-[#181210]/15 hover:border-[#CF0F0F]'
            }`}
          >
            All Categories ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-3.5 py-2 rounded-lg font-heading text-xs font-bold border transition-colors cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-[#CF0F0F] text-white border-[#CF0F0F]'
                  : 'bg-white text-[#181210] border-[#181210]/15 hover:border-[#CF0F0F]'
              }`}
            >
              {cat.name}
            </button>
          ))}
          {selectedDish && (
            <button
              type="button"
              onClick={() => setSelectedDish('')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FFE52A] text-[#181210] font-heading text-xs font-bold cursor-pointer"
            >
              <span>Dish: {selectedDish}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Result Summary */}
        <div className="flex items-center justify-between text-xs text-[#6B5B53] mb-6">
          <span>
            Showing <strong className="text-[#181210] tabular-nums">{filteredProducts.length}</strong> spice
            {filteredProducts.length === 1 ? '' : 's'}
          </span>
          {(query || selectedCategory !== 'all' || selectedDish || collectionFilter !== 'all' || maxPrice < 5000) && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-heading font-bold text-[#CF0F0F] hover:underline cursor-pointer"
            >
              Reset all filters
            </button>
          )}
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className="h-96 rounded-2xl bg-[#FDF9F0] animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 px-6 rounded-2xl bg-[#FDF9F0] border border-[#181210]/10">
            <h2 className="font-heading text-xl font-bold text-[#181210]">No matching spices found</h2>
            <p className="mt-2 text-sm text-[#574942]">
              Try clearing your search or expanding the price filter to explore our full range.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 px-5 py-2.5 rounded-xl bg-[#CF0F0F] text-white font-heading text-xs font-bold cursor-pointer"
            >
              Show All Spices
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
