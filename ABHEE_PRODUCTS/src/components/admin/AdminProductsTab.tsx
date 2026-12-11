import { useState } from 'react';
import { Edit3, Plus, Trash2, Upload, X } from 'lucide-react';
import type { Category, HeatLevel, Product } from '../../types/store';
import { formatLkr } from '../../lib/whatsapp';
import { SafeImage } from '../ui/SafeImage';

interface AdminProductsTabProps {
  products: Product[];
  categories: Category[];
  token: string;
  onRefresh: () => Promise<void>;
}

interface VariantDraft {
  id?: string;
  label: string;
  weightGrams: number;
  priceLkr: number;
  sku: string;
  stockQuantity: number;
  isAvailable: boolean;
}

export function AdminProductsTab({ products, categories, token, onRefresh }: AdminProductsTabProps) {
  const [editing, setEditing] = useState<boolean>(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Product Form State
  const [prodId, setProdId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [sinhalaName, setSinhalaName] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [sku, setSku] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [storageInstructions, setStorageInstructions] = useState('Store in a cool, dry place.');
  const [heatLevel, setHeatLevel] = useState<HeatLevel>('Mild');
  const [imageUrl, setImageUrl] = useState('/src/assets/images/cat_curry_powders_1796998319375.jpg');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestseller, setIsBestseller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [variants, setVariants] = useState<VariantDraft[]>([
    { label: '50 g', weightGrams: 50, priceLkr: 150, sku: 'ABH-NEW-50G', stockQuantity: 30, isAvailable: true },
    { label: '100 g', weightGrams: 100, priceLkr: 280, sku: 'ABH-NEW-100G', stockQuantity: 30, isAvailable: true },
  ]);

  // Quick Category Form State
  const [catName, setCatName] = useState('');
  const [catSinhala, setCatSinhala] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const openNewProduct = () => {
    setProdId(undefined);
    setName('');
    setSinhalaName('');
    setSlug('');
    setCategoryId(categories[0]?.id ?? '');
    setSku(`ABH-${Math.floor(100 + Math.random() * 900)}`);
    setShortDescription('');
    setFullDescription('');
    setIngredients('');
    setStorageInstructions('Store in a cool, dry place away from direct sunlight.');
    setHeatLevel('Medium');
    setImageUrl('/src/assets/images/cat_curry_powders_1796998319375.jpg');
    setIsAvailable(true);
    setIsFeatured(false);
    setIsBestseller(false);
    setIsNewArrival(true);
    setVariants([
      { label: '50 g', weightGrams: 50, priceLkr: 150, sku: 'ABH-50G', stockQuantity: 30, isAvailable: true },
      { label: '100 g', weightGrams: 100, priceLkr: 280, sku: 'ABH-100G', stockQuantity: 30, isAvailable: true },
      { label: '250 g', weightGrams: 250, priceLkr: 650, sku: 'ABH-250G', stockQuantity: 20, isAvailable: true },
    ]);
    setEditing(true);
    setFeedback(null);
  };

  const openEditProduct = (prod: Product) => {
    setProdId(prod.id);
    setName(prod.name);
    setSinhalaName(prod.sinhalaName);
    setSlug(prod.slug);
    setCategoryId(prod.categoryId);
    setSku(prod.sku);
    setShortDescription(prod.shortDescription);
    setFullDescription(prod.fullDescription);
    setIngredients(prod.ingredients);
    setStorageInstructions(prod.storageInstructions);
    setHeatLevel(prod.heatLevel);
    setImageUrl(prod.images[0]?.imageUrl || '/src/assets/images/cat_curry_powders_1796998319375.jpg');
    setIsAvailable(prod.isAvailable);
    setIsFeatured(prod.isFeatured);
    setIsBestseller(prod.isBestseller);
    setIsNewArrival(prod.isNewArrival);
    setVariants(
      prod.variants.map((v) => ({
        id: v.id,
        label: v.label,
        weightGrams: v.weightGrams,
        priceLkr: v.priceLkr,
        sku: v.sku,
        stockQuantity: v.stockQuantity,
        isAvailable: v.isAvailable,
      }))
    );
    setEditing(true);
    setFeedback(null);
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    setFeedback(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      setImageUrl(data.url);
      setFeedback('Product photo uploaded.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const cleanSlug =
        slug.trim() ||
        name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');

      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: prodId,
          categoryId: categoryId || categories[0]?.id,
          name: name.trim(),
          sinhalaName: sinhalaName.trim(),
          slug: cleanSlug,
          sku: sku.trim() || 'ABH-SKU',
          shortDescription: shortDescription.trim(),
          fullDescription: fullDescription.trim() || shortDescription.trim(),
          ingredients: ingredients.trim(),
          storageInstructions: storageInstructions.trim(),
          heatLevel,
          dishTags: [],
          isAvailable,
          isFeatured,
          isBestseller,
          isNewArrival,
          isSample: false,
          variants: variants.map((v, idx) => ({
            ...v,
            weightGrams: Number(v.weightGrams) || 100,
            priceLkr: Number(v.priceLkr) || 0,
            stockQuantity: Number(v.stockQuantity) || 0,
            sortOrder: idx + 1,
          })),
          images: [
            {
              imageUrl: imageUrl.trim(),
              altText: name.trim(),
              sortOrder: 1,
              isPrimary: true,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to save product.');
      await onRefresh();
      setEditing(false);
      setFeedback(`Saved "${data.product.name}" to catalogue.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (id: string, prodName: string) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onRefresh();
      setFeedback(`Deleted "${prodName}".`);
    }
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (catName.trim().length < 2) return;
    const slugVal = catName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: catName.trim(),
        sinhalaName: catSinhala.trim(),
        slug: slugVal,
        description: catDesc.trim(),
        imageUrl: '/src/assets/images/cat_curry_powders_1796998319375.jpg',
        accentColor: '#CF0F0F',
        tintBg: '#FEF3C7',
        sortOrder: categories.length + 1,
        isActive: true,
      }),
    });
    if (res.ok) {
      setCatName('');
      setCatSinhala('');
      setCatDesc('');
      await onRefresh();
      setFeedback('Category added.');
    }
  };

  return (
    <div className="space-y-8">
      {feedback && (
        <p role="status" className="px-4 py-2.5 rounded-xl bg-[#FDF9F0] border border-[#181210]/12 text-xs font-heading font-bold text-[#181210]">
          {feedback}
        </p>
      )}

      {/* Product Editor Form */}
      {editing ? (
        <form onSubmit={saveProduct} className="bg-white rounded-2xl border-2 border-[#181210] p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#181210]/10">
            <h2 className="font-heading text-xl font-black text-[#181210]">
              {prodId ? 'Edit Product' : 'Add New Spice Product'}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(false)}
              aria-label="Close product editor"
              className="p-2 text-[#574942] hover:text-[#181210] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prod-name" className="block text-xs font-heading font-bold mb-1">Product Name *</label>
              <input
                id="prod-name"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!prodId) {
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-|-$/g, '')
                    );
                  }
                }}
                placeholder="e.g. Jaffna Curry Powder"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/18 text-sm"
              />
            </div>
            <div>
              <label htmlFor="prod-sinhala" className="block text-xs font-heading font-bold mb-1">Sinhala Name</label>
              <input
                id="prod-sinhala"
                value={sinhalaName}
                onChange={(e) => setSinhalaName(e.target.value)}
                placeholder="යාපනය තුනපහ"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/18 text-sm font-sinhala"
              />
            </div>
            <div>
              <label htmlFor="prod-category" className="block text-xs font-heading font-bold mb-1">Category *</label>
              <select
                id="prod-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/18 bg-white text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prod-slug" className="block text-xs font-heading font-bold mb-1">URL Slug *</label>
              <input
                id="prod-slug"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/18 text-sm"
              />
            </div>
            <div>
              <label htmlFor="prod-sku" className="block text-xs font-heading font-bold mb-1">Base SKU *</label>
              <input
                id="prod-sku"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/18 text-sm"
              />
            </div>
            <div>
              <label htmlFor="prod-heat" className="block text-xs font-heading font-bold mb-1">Heat Level</label>
              <select
                id="prod-heat"
                value={heatLevel}
                onChange={(e) => setHeatLevel(e.target.value as HeatLevel)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/18 bg-white text-sm"
              >
                {(['None', 'Mild', 'Medium', 'Hot', 'Extra Hot'] as HeatLevel[]).map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prod-short" className="block text-xs font-heading font-bold mb-1">Short Description</label>
              <textarea
                id="prod-short"
                rows={2}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/18 text-sm"
              />
            </div>
            <div>
              <label htmlFor="prod-ingredients" className="block text-xs font-heading font-bold mb-1">Ingredients</label>
              <textarea
                id="prod-ingredients"
                rows={2}
                value={ingredients}
                onChange={(e) => setIngredients(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/18 text-sm"
              />
            </div>
          </div>

          {/* Image URL & Upload */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-8">
              <label htmlFor="prod-image" className="block text-xs font-heading font-bold mb-1">
                Product Image URL
              </label>
              <input
                id="prod-image"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/18 text-sm"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FDF9F0] border border-[#181210]/20 font-heading text-xs font-bold text-[#181210] hover:border-[#CF0F0F] cursor-pointer">
                <Upload className="w-4 h-4 text-[#CF0F0F]" />
                <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleImageUpload(file);
                  }}
                />
              </label>
            </div>
          </div>

          {/* Flags */}
          <div className="flex flex-wrap gap-5 text-xs font-heading font-bold">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} />
              <span>Available in Store</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
              <span>Featured</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isBestseller} onChange={(e) => setIsBestseller(e.target.checked)} />
              <span>Bestseller</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isNewArrival} onChange={(e) => setIsNewArrival(e.target.checked)} />
              <span>New Arrival</span>
            </label>
          </div>

          {/* Packaging Variants */}
          <div className="pt-4 border-t border-[#181210]/10">
            <div className="flex items-center justify-between mb-3">
              <span className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#181210]">
                Packaging Variants &amp; Prices (Rs.)
              </span>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      label: '500 g',
                      weightGrams: 500,
                      priceLkr: 1200,
                      sku: `${sku || 'ABH'}-${prev.length + 1}`,
                      stockQuantity: 20,
                      isAvailable: true,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-heading font-bold text-[#CF0F0F] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Size Variant
              </button>
            </div>

            <div className="space-y-2.5">
              {variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-[#FDF9F0] p-2.5 rounded-xl">
                  <input
                    aria-label="Variant label"
                    value={v.label}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                      )
                    }
                    placeholder="100 g"
                    className="col-span-3 px-2.5 py-1.5 rounded-lg border border-[#181210]/15 bg-white text-xs"
                  />
                  <input
                    aria-label="Weight in grams"
                    type="number"
                    value={v.weightGrams}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, weightGrams: Number(e.target.value) } : item
                        )
                      )
                    }
                    placeholder="Grams"
                    className="col-span-2 px-2.5 py-1.5 rounded-lg border border-[#181210]/15 bg-white text-xs"
                  />
                  <input
                    aria-label="Price in LKR"
                    type="number"
                    value={v.priceLkr}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, priceLkr: Number(e.target.value) } : item
                        )
                      )
                    }
                    placeholder="Rs."
                    className="col-span-3 px-2.5 py-1.5 rounded-lg border border-[#181210]/15 bg-white text-xs"
                  />
                  <input
                    aria-label="Stock quantity"
                    type="number"
                    value={v.stockQuantity}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, stockQuantity: Number(e.target.value) } : item
                        )
                      )
                    }
                    placeholder="Stock"
                    className="col-span-2 px-2.5 py-1.5 rounded-lg border border-[#181210]/15 bg-white text-xs"
                  />
                  <div className="col-span-2 flex justify-end">
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove variant"
                        className="p-1.5 text-[#8A7A72] hover:text-[#CF0F0F] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-5 py-2.5 rounded-xl border border-[#181210]/15 font-heading text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-[#CF0F0F] text-white font-heading text-xs font-extrabold abhee-btn-shadow cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Product'}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl font-black text-[#181210]">
              Spice Catalogue ({products.length})
            </h2>
            <button
              type="button"
              onClick={openNewProduct}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#CF0F0F] text-white font-heading text-xs font-extrabold abhee-btn-shadow cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#181210]/12 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FDF9F0] border-b border-[#181210]/10 font-heading uppercase text-[#574942]">
                  <tr>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Variants &amp; Prices</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#181210]/8">
                  {products.map((prod) => (
                    <tr key={prod.id} className="hover:bg-[#FDF9F0]/60">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#FDF9F0] shrink-0">
                            <SafeImage
                              src={prod.images[0]?.imageUrl || ''}
                              alt={prod.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <div className="font-heading font-bold text-[#181210]">{prod.name}</div>
                            <div className="text-[11px] text-[#6B5B53]">SKU: {prod.sku}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[#574942]">{prod.categoryName}</td>
                      <td className="py-3 px-3 tabular-nums">
                        {prod.variants.map((v) => `${v.label}: ${formatLkr(v.priceLkr)} (${v.stockQuantity})`).join(' · ')}
                      </td>
                      <td className="py-3 px-3 font-heading font-semibold">
                        {prod.isAvailable ? 'Active' : 'Hidden'}
                        {prod.isBestseller ? ' · Bestseller' : ''}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditProduct(prod)}
                          aria-label={`Edit ${prod.name}`}
                          className="p-2 text-[#181210] hover:text-[#CF0F0F] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteProduct(prod.id, prod.name)}
                          aria-label={`Delete ${prod.name}`}
                          className="p-2 text-[#8A7A72] hover:text-[#CF0F0F] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Categories Quick Manager */}
      <div className="bg-white rounded-2xl border border-[#181210]/12 p-6">
        <h3 className="font-heading text-lg font-black text-[#181210] mb-4">
          Manage Categories ({categories.length})
        </h3>
        <div className="flex flex-wrap gap-2 mb-5">
          {categories.map((cat) => (
            <span
              key={cat.id}
              className="px-3.5 py-2 rounded-xl bg-[#FDF9F0] border border-[#181210]/10 font-heading text-xs font-bold text-[#181210]"
            >
              {cat.name} {cat.sinhalaName ? `(${cat.sinhalaName})` : ''}
            </span>
          ))}
        </div>
        <form onSubmit={addCategory} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="New category name"
            className="px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-xs"
          />
          <input
            value={catSinhala}
            onChange={(e) => setCatSinhala(e.target.value)}
            placeholder="Sinhala name (optional)"
            className="px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-xs font-sinhala"
          />
          <input
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            placeholder="Short description"
            className="px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#181210] text-[#FFE52A] font-heading text-xs font-extrabold hover:bg-[#CF0F0F] hover:text-white transition-colors cursor-pointer"
          >
            Add Category
          </button>
        </form>
      </div>
    </div>
  );
}
