import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/products/ProductCard';
import { SafeImage } from '../components/ui/SafeImage';

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const { categories, products, loading } = useStore();

  const category = categories.find((c) => c.slug === slug);
  const categoryProducts = products.filter((p) => p.categorySlug === slug);

  if (!loading && !category) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-heading text-3xl font-black text-[#181210]">Category not found</h1>
        <p className="mt-3 text-sm text-[#574942]">
          This spice category may have been renamed or removed.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#CF0F0F] text-white font-heading text-sm font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Spices</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white">
      {/* Category Hero */}
      <section
        className="py-12 sm:py-16 border-b border-[#181210]/10"
        style={{ backgroundColor: category?.tintBg || '#FDF9F0' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7">
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-[#181210]/70 hover:text-[#CF0F0F] mb-4"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Spices</span>
            </Link>
            <h1 className="font-heading text-4xl sm:text-5xl font-black text-[#181210]">
              {category?.name || 'Spices'}
            </h1>
            {category?.sinhalaName && (
              <p className="font-sinhala text-lg font-semibold text-[#CF0F0F] mt-1">
                {category.sinhalaName}
              </p>
            )}
            <p className="mt-3 text-base text-[#3F332E] max-w-xl leading-relaxed">
              {category?.description}
            </p>
          </div>
          {category?.imageUrl && (
            <div className="md:col-span-5">
              <div className="rounded-2xl overflow-hidden border-2 border-[#181210] shadow-[6px_6px_0px_#181210] aspect-[16/10] bg-white">
                <SafeImage
                  src={category.imageUrl}
                  alt={category.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        {categoryProducts.length === 0 ? (
          <div className="text-center py-16 rounded-2xl bg-[#FDF9F0]">
            <p className="font-heading text-lg font-bold text-[#181210]">
              No products are listed in this category yet.
            </p>
            <Link to="/shop" className="mt-4 inline-block text-sm font-heading font-bold text-[#CF0F0F] hover:underline">
              Explore all available spices →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categoryProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Other Categories Strip */}
        <div className="mt-16 pt-10 border-t border-[#181210]/10">
          <h2 className="font-heading text-lg font-extrabold text-[#181210] mb-4">
            Explore Other Categories
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {categories
              .filter((c) => c.slug !== slug)
              .map((cat) => (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  className="px-4 py-2.5 rounded-xl bg-[#FDF9F0] border border-[#181210]/10 font-heading text-xs font-bold text-[#181210] hover:border-[#CF0F0F] hover:text-[#CF0F0F] transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
          </div>
        </div>
      </section>
    </div>
  );
}
