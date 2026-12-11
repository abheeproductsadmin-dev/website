import type { Category, Product, ProductImage, ProductVariant, SiteSettings } from '../src/types/store';
import { query, queryOne, isDbConfigured } from './db';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS, INITIAL_SETTINGS } from '../src/server/seed-data';

type Row = Record<string, any>;
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? ''));

export function mapSettings(r: Row): SiteSettings {
  return {
    id: r.id,
    brandName: r.brand_name,
    logoUrl: r.logo_url,
    whatsappNumber: r.whatsapp_number,
    phoneNumber: r.phone_number,
    email: r.email,
    businessAddress: r.business_address,
    deliveryChargeLkr: Number(r.delivery_charge_lkr ?? 0),
    freeDeliveryThresholdLkr: r.free_delivery_threshold_lkr == null ? null : Number(r.free_delivery_threshold_lkr),
    deliveryNote: r.delivery_note,
    announcementBar: r.announcement_bar,
    heroHeadline: r.hero_headline,
    heroSubheadline: r.hero_subheadline,
    promoTitle: r.promo_title,
    promoSubtitle: r.promo_subtitle,
    socialFacebook: r.social_facebook,
    socialInstagram: r.social_instagram,
    socialTiktok: r.social_tiktok,
    aboutStory: r.about_story,
    ordersEnabled: r.orders_enabled !== false,
    updatedAt: iso(r.updated_at),
  };
}

export function mapCategory(r: Row): Category {
  return {
    id: r.id,
    name: r.name,
    sinhalaName: r.sinhala_name ?? '',
    slug: r.slug,
    description: r.description ?? '',
    imageUrl: r.image_url ?? '',
    accentColor: r.accent_color ?? '#F99A16',
    tintBg: r.tint_bg ?? '#FEF3C7',
    sortOrder: Number(r.sort_order ?? 0),
    isActive: Boolean(r.is_active),
  };
}

function mapVariant(r: Row): ProductVariant {
  return {
    id: r.id,
    productId: r.product_id,
    label: r.label,
    weightGrams: Number(r.weight_grams),
    priceLkr: Number(r.price_lkr),
    compareAtPriceLkr: r.compare_at_price_lkr == null ? null : Number(r.compare_at_price_lkr),
    sku: r.sku,
    stockQuantity: Number(r.stock_quantity),
    isAvailable: Boolean(r.is_available),
    sortOrder: Number(r.sort_order ?? 0),
  };
}

function mapImage(r: Row): ProductImage {
  return {
    id: r.id,
    productId: r.product_id,
    imageUrl: r.image_url,
    altText: r.alt_text ?? '',
    sortOrder: Number(r.sort_order ?? 0),
    isPrimary: Boolean(r.is_primary),
  };
}

function mapProduct(r: Row, variants: ProductVariant[], images: ProductImage[]): Product {
  return {
    id: r.id,
    categoryId: r.category_id,
    categorySlug: r.category_slug ?? 'spices',
    categoryName: r.category_name ?? 'Spices',
    name: r.name,
    sinhalaName: r.sinhala_name ?? '',
    slug: r.slug,
    shortDescription: r.short_description ?? '',
    fullDescription: r.full_description ?? '',
    ingredients: r.ingredients ?? '',
    storageInstructions: r.storage_instructions ?? '',
    heatLevel: r.heat_level ?? 'Mild',
    dishTags: Array.isArray(r.dish_tags) ? r.dish_tags : [],
    sku: r.sku,
    isAvailable: Boolean(r.is_available),
    isFeatured: Boolean(r.is_featured),
    isBestseller: Boolean(r.is_bestseller),
    isNewArrival: Boolean(r.is_new_arrival),
    isSample: Boolean(r.is_sample),
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
    variants,
    images,
  };
}

// ---------------------------------------------------------------------------
// Demo fallback: lets the storefront render before the database is connected.
// ---------------------------------------------------------------------------
function demoProducts(): Product[] {
  const cats = new Map(INITIAL_CATEGORIES.map((c) => [c.id, c]));
  return INITIAL_PRODUCTS.map((p) => ({
    ...p,
    categorySlug: cats.get(p.categoryId)?.slug ?? 'spices',
    categoryName: cats.get(p.categoryId)?.name ?? 'Spices',
  }));
}

export async function getSettings(): Promise<SiteSettings> {
  if (!isDbConfigured()) return { ...INITIAL_SETTINGS };
  const row = await queryOne(`select * from site_settings where id = 'default'`);
  return row ? mapSettings(row) : { ...INITIAL_SETTINGS };
}

export async function listCategories(includeInactive: boolean): Promise<Category[]> {
  if (!isDbConfigured()) return INITIAL_CATEGORIES.filter((c) => includeInactive || c.isActive);
  const rows = await query(
    `select * from categories ${includeInactive ? '' : 'where is_active'} order by sort_order, name`
  );
  return rows.map(mapCategory);
}

/**
 * Products with their variants and images.
 * Storefront mode hides unavailable products, unavailable variants and products in hidden categories.
 */
export async function listProducts(opts: { admin: boolean; ids?: string[]; slug?: string }): Promise<Product[]> {
  if (!isDbConfigured()) {
    let list = demoProducts();
    if (!opts.admin) list = list.filter((p) => p.isAvailable);
    if (opts.slug) list = list.filter((p) => p.slug === opts.slug);
    return list;
  }
  const where: string[] = [];
  const params: unknown[] = [];
  if (!opts.admin) where.push('p.is_available and c.is_active');
  if (opts.ids) {
    params.push(opts.ids);
    where.push(`p.id = any($${params.length}::uuid[])`);
  }
  if (opts.slug) {
    params.push(opts.slug);
    where.push(`p.slug = $${params.length}`);
  }
  const products = await query(
    `select p.*, c.slug as category_slug, c.name as category_name
       from products p join categories c on c.id = p.category_id
      ${where.length ? 'where ' + where.join(' and ') : ''}
      order by p.is_featured desc, p.created_at desc`,
    params
  );
  if (products.length === 0) return [];
  const ids = products.map((p) => p.id);
  const [variants, images] = await Promise.all([
    query(
      `select * from product_variants where product_id = any($1::uuid[]) ${opts.admin ? '' : 'and is_available'} order by sort_order`,
      [ids]
    ),
    query(`select * from product_images where product_id = any($1::uuid[]) order by sort_order`, [ids]),
  ]);
  const vBy = new Map<string, ProductVariant[]>();
  for (const v of variants) {
    const list = vBy.get(v.product_id) ?? [];
    list.push(mapVariant(v));
    vBy.set(v.product_id, list);
  }
  const iBy = new Map<string, ProductImage[]>();
  for (const i of images) {
    const list = iBy.get(i.product_id) ?? [];
    list.push(mapImage(i));
    iBy.set(i.product_id, list);
  }
  return products
    .map((p) => mapProduct(p, vBy.get(p.id) ?? [], iBy.get(p.id) ?? []))
    .filter((p) => opts.admin || p.variants.length > 0);
}

export async function getProductBySlug(slug: string, admin = false): Promise<Product | null> {
  const [p] = await listProducts({ admin, slug });
  return p ?? null;
}
