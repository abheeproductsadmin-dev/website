import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, ImagePlus, Plus, Trash2 } from 'lucide-react';
import type { Category, HeatLevel, Product } from '../../types/store';
import { SafeImage } from '../../components/ui/SafeImage';
import { api, ApiError, errorMessage } from '../api';
import { slugify } from '../format';
import { useApi } from '../hooks';
import { compressImage } from '../image';
import { Alert, Button, Card, ConfirmDialog, Field, PageHeader, Select, Spinner, TextArea, TextInput, Toggle } from '../ui';

interface VariantDraft {
  key: string;
  id?: string;
  label: string;
  weightGrams: string;
  priceLkr: string;
  compareAtPriceLkr: string;
  sku: string;
  stockQuantity: string;
  isAvailable: boolean;
}
interface ImageDraft {
  key: string;
  imageUrl: string;
  altText: string;
}
interface Draft {
  categoryId: string;
  name: string;
  sinhalaName: string;
  slug: string;
  sku: string;
  shortDescription: string;
  fullDescription: string;
  ingredients: string;
  storageInstructions: string;
  heatLevel: HeatLevel;
  dishTags: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isBestseller: boolean;
  isNewArrival: boolean;
  variants: VariantDraft[];
  images: ImageDraft[];
}

const key = () => Math.random().toString(36).slice(2);
const HEAT: HeatLevel[] = ['None', 'Mild', 'Medium', 'Hot', 'Extra Hot'];

function emptyDraft(categoryId: string): Draft {
  return {
    categoryId,
    name: '',
    sinhalaName: '',
    slug: '',
    sku: '',
    shortDescription: '',
    fullDescription: '',
    ingredients: '',
    storageInstructions: 'Store in a cool, dry place away from direct sunlight. Reseal after use.',
    heatLevel: 'Mild',
    dishTags: '',
    isAvailable: true,
    isFeatured: false,
    isBestseller: false,
    isNewArrival: true,
    variants: [{ key: key(), label: '100 g', weightGrams: '100', priceLkr: '', compareAtPriceLkr: '', sku: '', stockQuantity: '0', isAvailable: true }],
    images: [],
  };
}

function fromProduct(p: Product): Draft {
  return {
    categoryId: p.categoryId,
    name: p.name,
    sinhalaName: p.sinhalaName,
    slug: p.slug,
    sku: p.sku,
    shortDescription: p.shortDescription,
    fullDescription: p.fullDescription,
    ingredients: p.ingredients,
    storageInstructions: p.storageInstructions,
    heatLevel: p.heatLevel,
    dishTags: p.dishTags.join(', '),
    isAvailable: p.isAvailable,
    isFeatured: p.isFeatured,
    isBestseller: p.isBestseller,
    isNewArrival: p.isNewArrival,
    variants: p.variants.map((v) => ({
      key: v.id,
      id: v.id,
      label: v.label,
      weightGrams: String(v.weightGrams),
      priceLkr: String(v.priceLkr),
      compareAtPriceLkr: v.compareAtPriceLkr ? String(v.compareAtPriceLkr) : '',
      sku: v.sku,
      stockQuantity: String(v.stockQuantity),
      isAvailable: v.isAvailable,
    })),
    images: p.images.map((i) => ({ key: i.id, imageUrl: i.imageUrl, altText: i.altText })),
  };
}

export function ProductEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id;
  const navigate = useNavigate();
  const cats = useApi<{ categories: Category[] }>('/categories');
  const existing = useApi<{ product: Product }>(isNew ? null : `/products/${id}`);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isNew && cats.data && !draft) setDraft(emptyDraft(cats.data.categories[0]?.id ?? ''));
  }, [isNew, cats.data, draft]);
  useEffect(() => {
    if (existing.data) setDraft(fromProduct(existing.data.product));
  }, [existing.data]);

  if ((existing.loading || cats.loading) && !draft) return <Spinner />;
  if (existing.error) return <Alert>{existing.error}</Alert>;
  if (!draft) return <Spinner />;

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setDraft((d) => (d ? { ...d, [k]: v } : d));
    if (errors[k as string]) setErrors((e) => ({ ...e, [k]: '' }));
  };
  const setVariant = (i: number, patch: Partial<VariantDraft>) =>
    setDraft((d) => (d ? { ...d, variants: d.variants.map((v, idx) => (idx === i ? { ...v, ...patch } : v)) } : d));
  const err = (path: string) => errors[path];

  const addVariant = () =>
    setDraft((d) =>
      d ? { ...d, variants: [...d.variants, { key: key(), label: '', weightGrams: '', priceLkr: '', compareAtPriceLkr: '', sku: '', stockQuantity: '0', isAvailable: true }] } : d
    );
  const removeVariant = (i: number) => setDraft((d) => (d ? { ...d, variants: d.variants.filter((_, idx) => idx !== i) } : d));
  const moveImage = (i: number, dir: -1 | 1) =>
    setDraft((d) => {
      if (!d) return d;
      const imgs = [...d.images];
      const j = i + dir;
      if (j < 0 || j >= imgs.length) return d;
      [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
      return { ...d, images: imgs };
    });

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setError(null);
    try {
      for (const file of Array.from(files).slice(0, 10)) {
        const dataUrl = await compressImage(file);
        const { url } = await api<{ url: string }>('/uploads', { method: 'POST', body: { dataUrl } });
        setDraft((d) => (d ? { ...d, images: [...d.images, { key: key(), imageUrl: url, altText: '' }] } : d));
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const validate = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (draft.name.trim().length < 2) e.name = 'Enter a product name.';
    if (!draft.categoryId) e.categoryId = 'Choose a category.';
    if (draft.sku.trim().length < 2) e.sku = 'Enter a product code.';
    if (draft.images.length === 0) e.images = 'Add at least one photo.';
    if (draft.variants.length === 0) e.variants = 'Add at least one size.';
    draft.variants.forEach((v, i) => {
      if (!v.label.trim()) e[`variants.${i}.label`] = 'Enter a size.';
      if (!(Number(v.weightGrams) > 0)) e[`variants.${i}.weightGrams`] = 'Enter grams.';
      if (v.priceLkr === '' || !(Number(v.priceLkr) >= 0)) e[`variants.${i}.priceLkr`] = 'Enter a price.';
      if (!v.sku.trim()) e[`variants.${i}.sku`] = 'Enter a code.';
      if (!Number.isInteger(Number(v.stockQuantity)) || Number(v.stockQuantity) < 0) e[`variants.${i}.stockQuantity`] = 'Whole number.';
      if (v.compareAtPriceLkr && Number(v.compareAtPriceLkr) <= Number(v.priceLkr)) e[`variants.${i}.compareAtPriceLkr`] = 'Must be higher than the price.';
    });
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    setSaved(null);
    if (Object.keys(e).length) {
      setError('Please fix the highlighted fields.');
      return;
    }
    setSaving(true);
    setError(null);
    const body = {
      categoryId: draft.categoryId,
      name: draft.name,
      sinhalaName: draft.sinhalaName,
      slug: draft.slug || slugify(draft.name),
      sku: draft.sku,
      shortDescription: draft.shortDescription,
      fullDescription: draft.fullDescription,
      ingredients: draft.ingredients,
      storageInstructions: draft.storageInstructions,
      heatLevel: draft.heatLevel,
      dishTags: draft.dishTags.split(',').map((t) => t.trim()).filter(Boolean),
      isAvailable: draft.isAvailable,
      isFeatured: draft.isFeatured,
      isBestseller: draft.isBestseller,
      isNewArrival: draft.isNewArrival,
      variants: draft.variants.map((v) => ({
        id: v.id,
        label: v.label,
        weightGrams: Number(v.weightGrams),
        priceLkr: Number(v.priceLkr),
        compareAtPriceLkr: v.compareAtPriceLkr ? Number(v.compareAtPriceLkr) : null,
        sku: v.sku,
        stockQuantity: Number(v.stockQuantity),
        isAvailable: v.isAvailable,
      })),
      images: draft.images.map((i) => ({ imageUrl: i.imageUrl, altText: i.altText })),
    };
    try {
      const res = await api<{ product: Product }>(isNew ? '/products' : `/products/${id}`, { method: isNew ? 'POST' : 'PUT', body });
      if (isNew) {
        navigate(`/products/${res.product.id}`, { replace: true });
      } else {
        setDraft(fromProduct(res.product));
      }
      setSaved('Saved. The shop shows the change within a minute.');
      window.scrollTo({ top: 0 });
    } catch (e2) {
      setError(errorMessage(e2));
      if (e2 instanceof ApiError) setErrors(e2.fieldErrors);
      window.scrollTo({ top: 0 });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api(`/products/${id}`, { method: 'DELETE' });
      navigate('/products', { replace: true });
    } catch (e) {
      setError(errorMessage(e));
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader
        back={
          <Link to="/products" className="inline-flex items-center gap-1 text-sm font-semibold text-abhee-muted hover:text-abhee-ink mb-2">
            <ArrowLeft className="w-4 h-4" /> Products
          </Link>
        }
        title={isNew ? 'New product' : draft.name || 'Edit product'}
        actions={
          <>
            {!isNew && (
              <>
                <a href={`/product/${draft.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center h-10 px-4 rounded-xl font-heading text-sm font-bold hover:bg-white">
                  View in shop
                </a>
                <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                  Delete
                </Button>
              </>
            )}
            <Button type="submit" loading={saving}>
              {isNew ? 'Create product' : 'Save changes'}
            </Button>
          </>
        }
      />
      <div className="space-y-4 mb-6">
        {saved && <Alert tone="success">{saved}</Alert>}
        {error && <Alert>{error}</Alert>}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card title="Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor="p-name" error={err('name')} required>
                <TextInput
                  id="p-name"
                  value={draft.name}
                  invalid={Boolean(err('name'))}
                  onChange={(e) => {
                    set('name', e.target.value);
                    if (!slugTouched) set('slug', slugify(e.target.value));
                  }}
                />
              </Field>
              <Field label="Sinhala name" htmlFor="p-si">
                <TextInput id="p-si" className="font-sinhala" value={draft.sinhalaName} onChange={(e) => set('sinhalaName', e.target.value)} />
              </Field>
              <Field label="Category" htmlFor="p-cat" error={err('categoryId')} required>
                <Select id="p-cat" value={draft.categoryId} invalid={Boolean(err('categoryId'))} onChange={(e) => set('categoryId', e.target.value)}>
                  <option value="">Choose…</option>
                  {cats.data?.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.isActive ? '' : ' (hidden)'}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Product code (SKU)" htmlFor="p-sku" error={err('sku')} required>
                <TextInput id="p-sku" value={draft.sku} invalid={Boolean(err('sku'))} onChange={(e) => set('sku', e.target.value.toUpperCase())} placeholder="ABH-RCP" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Web address" htmlFor="p-slug" error={err('slug')} hint={`Shop link: /product/${draft.slug || slugify(draft.name) || '…'}`}>
                  <TextInput
                    id="p-slug"
                    value={draft.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set('slug', slugify(e.target.value));
                    }}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Short description" htmlFor="p-short" hint="One or two lines shown on product cards." error={err('shortDescription')}>
                  <TextArea id="p-short" rows={2} maxLength={400} value={draft.shortDescription} onChange={(e) => set('shortDescription', e.target.value)} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Full description" htmlFor="p-full">
                  <TextArea id="p-full" rows={5} value={draft.fullDescription} onChange={(e) => set('fullDescription', e.target.value)} />
                </Field>
              </div>
              <Field label="Ingredients" htmlFor="p-ing">
                <TextArea id="p-ing" rows={3} value={draft.ingredients} onChange={(e) => set('ingredients', e.target.value)} />
              </Field>
              <Field label="Storage" htmlFor="p-store">
                <TextArea id="p-store" rows={3} value={draft.storageInstructions} onChange={(e) => set('storageInstructions', e.target.value)} />
              </Field>
              <Field label="Heat level" htmlFor="p-heat">
                <Select id="p-heat" value={draft.heatLevel} onChange={(e) => set('heatLevel', e.target.value as HeatLevel)}>
                  {HEAT.map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Good for (dishes)" htmlFor="p-tags" hint="Separate with commas.">
                <TextInput id="p-tags" value={draft.dishTags} onChange={(e) => set('dishTags', e.target.value)} placeholder="Chicken curry, Dhal" />
              </Field>
            </div>
          </Card>

          <Card title="Sizes, prices and stock" actions={<Button variant="secondary" size="sm" icon={<Plus className="w-4 h-4" />} onClick={addVariant}>Add size</Button>}>
            {err('variants') && <Alert className="mb-4">{err('variants')}</Alert>}
            <div className="space-y-4">
              {draft.variants.map((v, i) => (
                <fieldset key={v.key} className="rounded-xl border border-abhee-line p-4">
                  <legend className="px-1 font-heading text-xs font-bold uppercase tracking-wider text-abhee-muted">Size {i + 1}</legend>
                  <div className="grid gap-3 grid-cols-2 md:grid-cols-6">
                    <div className="col-span-1 md:col-span-1">
                      <Field label="Label" htmlFor={`v-label-${v.key}`} error={err(`variants.${i}.label`)}>
                        <TextInput id={`v-label-${v.key}`} value={v.label} placeholder="250 g" invalid={Boolean(err(`variants.${i}.label`))} onChange={(e) => setVariant(i, { label: e.target.value })} />
                      </Field>
                    </div>
                    <Field label="Grams" htmlFor={`v-g-${v.key}`} error={err(`variants.${i}.weightGrams`)}>
                      <TextInput id={`v-g-${v.key}`} type="number" min={1} inputMode="numeric" value={v.weightGrams} invalid={Boolean(err(`variants.${i}.weightGrams`))} onChange={(e) => setVariant(i, { weightGrams: e.target.value })} />
                    </Field>
                    <Field label="Price (Rs.)" htmlFor={`v-p-${v.key}`} error={err(`variants.${i}.priceLkr`)}>
                      <TextInput id={`v-p-${v.key}`} type="number" min={0} inputMode="decimal" value={v.priceLkr} invalid={Boolean(err(`variants.${i}.priceLkr`))} onChange={(e) => setVariant(i, { priceLkr: e.target.value })} />
                    </Field>
                    <Field label="Was (Rs.)" htmlFor={`v-c-${v.key}`} error={err(`variants.${i}.compareAtPriceLkr`)} hint="Optional">
                      <TextInput id={`v-c-${v.key}`} type="number" min={0} inputMode="decimal" value={v.compareAtPriceLkr} invalid={Boolean(err(`variants.${i}.compareAtPriceLkr`))} onChange={(e) => setVariant(i, { compareAtPriceLkr: e.target.value })} />
                    </Field>
                    <Field label="Code" htmlFor={`v-s-${v.key}`} error={err(`variants.${i}.sku`)}>
                      <TextInput id={`v-s-${v.key}`} value={v.sku} invalid={Boolean(err(`variants.${i}.sku`))} onChange={(e) => setVariant(i, { sku: e.target.value.toUpperCase() })} placeholder={`${draft.sku || 'ABH'}-${v.weightGrams || ''}G`} />
                    </Field>
                    <Field label="In stock" htmlFor={`v-q-${v.key}`} error={err(`variants.${i}.stockQuantity`)}>
                      <TextInput id={`v-q-${v.key}`} type="number" min={0} inputMode="numeric" value={v.stockQuantity} invalid={Boolean(err(`variants.${i}.stockQuantity`))} onChange={(e) => setVariant(i, { stockQuantity: e.target.value })} />
                    </Field>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
                      <input type="checkbox" checked={v.isAvailable} onChange={(e) => setVariant(i, { isAvailable: e.target.checked })} className="w-4 h-4 accent-abhee-red" />
                      Sell this size
                    </label>
                    {draft.variants.length > 1 && (
                      <Button variant="ghost" size="sm" icon={<Trash2 className="w-4 h-4" />} onClick={() => removeVariant(i)}>
                        Remove size
                      </Button>
                    )}
                  </div>
                </fieldset>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Visibility">
            <div className="space-y-4">
              <Toggle label="Show in shop" description="Hidden products can't be found or ordered." checked={draft.isAvailable} onChange={(v) => set('isAvailable', v)} />
              <Toggle label="Featured" description="Shown first on the home page." checked={draft.isFeatured} onChange={(v) => set('isFeatured', v)} />
              <Toggle label="Bestseller badge" checked={draft.isBestseller} onChange={(v) => set('isBestseller', v)} />
              <Toggle label="New arrival badge" checked={draft.isNewArrival} onChange={(v) => set('isNewArrival', v)} />
            </div>
          </Card>

          <Card title="Photos">
            {err('images') && <Alert className="mb-3">{err('images')}</Alert>}
            <ul className="space-y-3">
              {draft.images.map((img, i) => (
                <li key={img.key} className="flex gap-3">
                  <SafeImage src={img.imageUrl} alt={img.altText || draft.name} className="w-16 h-16 rounded-xl object-cover shrink-0" />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <label className="sr-only" htmlFor={`img-alt-${img.key}`}>
                      Photo description
                    </label>
                    <TextInput
                      id={`img-alt-${img.key}`}
                      value={img.altText}
                      placeholder={i === 0 ? 'Main photo – describe it' : 'Describe the photo'}
                      onChange={(e) => setDraft((d) => (d ? { ...d, images: d.images.map((x) => (x.key === img.key ? { ...x, altText: e.target.value } : x)) } : d))}
                      className="!py-1.5 text-xs"
                    />
                    <div className="flex gap-1">
                      <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => moveImage(i, -1)} className="p-1 rounded hover:bg-abhee-cream disabled:opacity-30 cursor-pointer">
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button type="button" aria-label="Move down" disabled={i === draft.images.length - 1} onClick={() => moveImage(i, 1)} className="p-1 rounded hover:bg-abhee-cream disabled:opacity-30 cursor-pointer">
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove photo"
                        onClick={() => setDraft((d) => (d ? { ...d, images: d.images.filter((x) => x.key !== img.key) } : d))}
                        className="p-1 rounded hover:bg-abhee-cream text-abhee-red cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      {i === 0 && <span className="text-xs text-abhee-muted self-center ml-1">Main photo</span>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => void upload(e.target.files)} />
            <Button variant="secondary" className="w-full mt-4" loading={uploading} icon={<ImagePlus className="w-4 h-4" />} onClick={() => fileRef.current?.click()}>
              Upload photos
            </Button>
            <PasteUrl onAdd={(url) => setDraft((d) => (d ? { ...d, images: [...d.images, { key: key(), imageUrl: url, altText: '' }] } : d))} />
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${draft.name}?`}
        message="It disappears from the shop. Past orders keep their item details. If you might sell it again, hide it instead."
        confirmLabel="Delete product"
        busy={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void remove()}
      />
    </form>
  );
}

function PasteUrl({ onAdd }: { onAdd: (url: string) => void }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const add = () => {
    const v = url.trim();
    if (!/^(https:\/\/|\/)/.test(v)) {
      setError('Use a link starting with https://');
      return;
    }
    onAdd(v);
    setUrl('');
    setError(null);
  };
  return (
    <div className="mt-3">
      <label htmlFor="img-url" className="text-xs font-semibold text-abhee-muted">
        Or paste a photo link
      </label>
      <div className="flex gap-2 mt-1">
        <TextInput
          id="img-url"
          value={url}
          invalid={Boolean(error)}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder="https://…"
          className="!py-1.5 text-xs"
        />
        <Button variant="secondary" size="sm" onClick={add}>
          Add
        </Button>
      </div>
      {error && <p className="mt-1 text-xs font-semibold text-[#B91C1C]">{error}</p>}
    </div>
  );
}
