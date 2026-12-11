import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  Category,
  ContactInquiry,
  CourierDetails,
  DashboardMetrics,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  SiteSettings,
} from '../types/store';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  calculateAuthoritativeTotals,
  formatOrderNumber,
} from '../lib/whatsapp';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS, INITIAL_SETTINGS } from './seed-data';

interface LocalStoreData {
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  orders: Order[];
  inquiries: ContactInquiry[];
  orderSequence: number;
  adminPasswordHash: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'abhee-store.json');

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

let cachedSupabase: SupabaseClient | null = null;
export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedSupabase) {
    cachedSupabase = createClient(
      process.env.SUPABASE_URL!.trim(),
      process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
  }
  return cachedSupabase;
}

function ensureLocalStore(): LocalStoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const initial: LocalStoreData = {
      settings: structuredClone(INITIAL_SETTINGS),
      categories: structuredClone(INITIAL_CATEGORIES),
      products: structuredClone(INITIAL_PRODUCTS),
      orders: [],
      inquiries: [],
      orderSequence: 0,
      adminPasswordHash: null,
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as LocalStoreData;
    return {
      settings: { ...INITIAL_SETTINGS, ...(parsed.settings ?? {}) },
      categories: Array.isArray(parsed.categories) ? parsed.categories : structuredClone(INITIAL_CATEGORIES),
      products: Array.isArray(parsed.products) ? parsed.products : structuredClone(INITIAL_PRODUCTS),
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      orderSequence: typeof parsed.orderSequence === 'number' ? parsed.orderSequence : parsed.orders?.length ?? 0,
      adminPasswordHash: typeof parsed.adminPasswordHash === 'string' ? parsed.adminPasswordHash : null,
    };
  } catch (err) {
    console.error('Failed to read local store file, resetting to seed state:', err);
    const fallback: LocalStoreData = {
      settings: structuredClone(INITIAL_SETTINGS),
      categories: structuredClone(INITIAL_CATEGORIES),
      products: structuredClone(INITIAL_PRODUCTS),
      orders: [],
      inquiries: [],
      orderSequence: 0,
      adminPasswordHash: null,
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function saveLocalStore(data: LocalStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function hydrateProducts(products: Product[], categories: Category[]): Product[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  return products.map((product) => {
    const cat = catMap.get(product.categoryId);
    return {
      ...product,
      categorySlug: cat?.slug ?? 'spices',
      categoryName: cat?.name ?? 'Spices',
      variants: [...product.variants].sort((a, b) => a.sortOrder - b.sortOrder),
      images: [...product.images].sort((a, b) => a.sortOrder - b.sortOrder),
    };
  });
}

export const storeRepository = {
  getStorageMode(): 'supabase' | 'local' {
    return isSupabaseConfigured() ? 'supabase' : 'local';
  },

  async getAdminPasswordHash(): Promise<string | null> {
    // Serverless (Vercel) and Supabase deployments have no writable local disk; never touch it there.
    if (process.env.VERCEL || isSupabaseConfigured()) return null;
    try {
      return ensureLocalStore().adminPasswordHash;
    } catch (err) {
      console.error('getAdminPasswordHash failed:', err);
      return null;
    }
  },

  async setAdminPasswordHash(hash: string): Promise<boolean> {
    if (process.env.VERCEL) return false;
    const store = ensureLocalStore();
    if (store.adminPasswordHash) {
      return false; // Already claimed; lock one-time bootstrap
    }
    store.adminPasswordHash = hash;
    saveLocalStore(store);
    return true;
  },

  async getSettings(): Promise<SiteSettings> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { data, error } = await sb.from('site_settings').select('*').eq('id', 'default').maybeSingle();
        if (!error && data) {
          return {
            id: data.id,
            brandName: data.brand_name,
            logoUrl: data.logo_url,
            whatsappNumber: data.whatsapp_number,
            phoneNumber: data.phone_number,
            email: data.email,
            businessAddress: data.business_address,
            deliveryChargeLkr: Number(data.delivery_charge_lkr ?? 0),
            deliveryNote: data.delivery_note,
            announcementBar: data.announcement_bar,
            heroHeadline: data.hero_headline,
            heroSubheadline: data.hero_subheadline,
            promoTitle: data.promo_title,
            promoSubtitle: data.promo_subtitle,
            socialFacebook: data.social_facebook,
            socialInstagram: data.social_instagram,
            socialTiktok: data.social_tiktok,
            aboutStory: data.about_story,
            updatedAt: data.updated_at,
          };
        }
      } catch (err) {
        console.error('Supabase getSettings failed, using fallback store:', err);
      }
    }
    return ensureLocalStore().settings;
  },

  async updateSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
    const now = new Date().toISOString();
    const store = ensureLocalStore();
    const next: SiteSettings = {
      ...store.settings,
      ...patch,
      id: 'default',
      updatedAt: now,
    };

    const sb = getSupabaseAdmin();
    if (sb) {
      await sb.from('site_settings').upsert({
        id: 'default',
        brand_name: next.brandName,
        logo_url: next.logoUrl,
        whatsapp_number: next.whatsappNumber,
        phone_number: next.phoneNumber,
        email: next.email,
        business_address: next.businessAddress,
        delivery_charge_lkr: next.deliveryChargeLkr,
        delivery_note: next.deliveryNote,
        announcement_bar: next.announcementBar,
        hero_headline: next.heroHeadline,
        hero_subheadline: next.heroSubheadline,
        promo_title: next.promoTitle,
        promo_subtitle: next.promoSubtitle,
        social_facebook: next.socialFacebook,
        social_instagram: next.socialInstagram,
        social_tiktok: next.socialTiktok,
        about_story: next.aboutStory,
        updated_at: now,
      });
    }

    store.settings = next;
    saveLocalStore(store);
    return next;
  },

  async listCategories(includeInactive = false): Promise<Category[]> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        let query = sb.from('categories').select('*').order('sort_order', { ascending: true });
        if (!includeInactive) query = query.eq('is_active', true);
        const { data, error } = await query;
        if (!error && data && data.length > 0) {
          return data.map((c) => ({
            id: c.id,
            name: c.name,
            sinhalaName: c.sinhala_name ?? '',
            slug: c.slug,
            description: c.description ?? '',
            imageUrl: c.image_url ?? '',
            accentColor: c.accent_color ?? '#F99A16',
            tintBg: '#FEF3C7',
            sortOrder: c.sort_order ?? 0,
            isActive: Boolean(c.is_active),
          }));
        }
      } catch (err) {
        console.error('Supabase listCategories failed:', err);
      }
    }

    const store = ensureLocalStore();
    const rows = includeInactive ? store.categories : store.categories.filter((c) => c.isActive);
    return [...rows].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async saveCategory(input: Omit<Category, 'id'> & { id?: string }): Promise<Category> {
    const store = ensureLocalStore();
    const id = input.id?.trim() || `cat-${crypto.randomUUID().slice(0, 8)}`;
    const existingIdx = store.categories.findIndex((c) => c.id === id);
    const record: Category = {
      id,
      name: input.name.trim(),
      sinhalaName: input.sinhalaName?.trim() || '',
      slug: input.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
      description: input.description?.trim() || '',
      imageUrl: input.imageUrl?.trim() || '',
      accentColor: input.accentColor || '#F99A16',
      tintBg: input.tintBg || '#FEF3C7',
      sortOrder: Number.isFinite(input.sortOrder) ? input.sortOrder : store.categories.length + 1,
      isActive: input.isActive ?? true,
    };

    const sb = getSupabaseAdmin();
    if (sb) {
      await sb.from('categories').upsert({
        id: record.id,
        name: record.name,
        sinhala_name: record.sinhalaName,
        slug: record.slug,
        description: record.description,
        image_url: record.imageUrl,
        accent_color: record.accentColor,
        sort_order: record.sortOrder,
        is_active: record.isActive,
      });
    }

    if (existingIdx >= 0) {
      store.categories[existingIdx] = record;
    } else {
      store.categories.push(record);
    }
    saveLocalStore(store);
    return record;
  },

  async deleteCategory(id: string): Promise<boolean> {
    const store = ensureLocalStore();
    const inUse = store.products.some((p) => p.categoryId === id);
    if (inUse) {
      throw new Error('Cannot delete a category that still has products assigned to it.');
    }
    const before = store.categories.length;
    store.categories = store.categories.filter((c) => c.id !== id);
    if (store.categories.length === before) return false;

    const sb = getSupabaseAdmin();
    if (sb) {
      await sb.from('categories').delete().eq('id', id);
    }
    saveLocalStore(store);
    return true;
  },

  async listProducts(includeDisabled = false): Promise<Product[]> {
    const store = ensureLocalStore();
    const categories = await this.listCategories(true);
    const sb = getSupabaseAdmin();

    if (sb) {
      try {
        let query = sb
          .from('products')
          .select('*, product_variants(*), product_images(*)')
          .order('created_at', { ascending: false });
        if (!includeDisabled) query = query.eq('is_available', true);
        const { data, error } = await query;
        if (!error && data && data.length > 0) {
          const mapped: Product[] = data.map((p) => ({
            id: p.id,
            categoryId: p.category_id,
            name: p.name,
            sinhalaName: p.sinhala_name ?? '',
            slug: p.slug,
            shortDescription: p.short_description ?? '',
            fullDescription: p.full_description ?? '',
            ingredients: p.ingredients ?? '',
            storageInstructions: p.storage_instructions ?? '',
            heatLevel: p.heat_level ?? 'Mild',
            dishTags: [],
            sku: p.sku,
            isAvailable: Boolean(p.is_available),
            isFeatured: Boolean(p.is_featured),
            isBestseller: Boolean(p.is_bestseller),
            isNewArrival: Boolean(p.is_new_arrival),
            isSample: Boolean(p.is_sample),
            createdAt: p.created_at,
            updatedAt: p.updated_at,
            variants: (p.product_variants ?? []).map((v: Record<string, unknown>) => ({
              id: String(v.id),
              productId: String(v.product_id),
              label: String(v.label),
              weightGrams: Number(v.weight_grams),
              priceLkr: Number(v.price_lkr),
              compareAtPriceLkr: v.compare_at_price_lkr != null ? Number(v.compare_at_price_lkr) : null,
              sku: String(v.sku),
              stockQuantity: Number(v.stock_quantity),
              isAvailable: Boolean(v.is_available),
              sortOrder: Number(v.sort_order ?? 0),
            })),
            images: (p.product_images ?? []).map((img: Record<string, unknown>) => ({
              id: String(img.id),
              productId: String(img.product_id),
              imageUrl: String(img.image_url),
              altText: String(img.alt_text ?? p.name),
              sortOrder: Number(img.sort_order ?? 0),
              isPrimary: Boolean(img.is_primary),
            })),
          }));
          return hydrateProducts(mapped, categories);
        }
      } catch (err) {
        console.error('Supabase listProducts failed:', err);
      }
    }

    const filtered = includeDisabled ? store.products : store.products.filter((p) => p.isAvailable);
    return hydrateProducts(filtered, categories);
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    const products = await this.listProducts(true);
    return products.find((p) => p.slug === slug) ?? null;
  },

  async saveProduct(
    input: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'variants' | 'images'> & {
      id?: string;
      variants: Array<Omit<Product['variants'][number], 'id'> & { id?: string }>;
      images: Array<Omit<Product['images'][number], 'id'> & { id?: string }>;
    }
  ): Promise<Product> {
    const store = ensureLocalStore();
    const now = new Date().toISOString();
    const id = input.id?.trim() || crypto.randomUUID();
    const existingIdx = store.products.findIndex((p) => p.id === id);
    const existing = existingIdx >= 0 ? store.products[existingIdx] : null;

    const cleanSlug = (input.slug || input.name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const variants = input.variants.map((v, idx) => ({
      id: v.id?.trim() || crypto.randomUUID(),
      productId: id,
      label: v.label.trim(),
      weightGrams: Math.max(1, Math.round(Number(v.weightGrams) || 100)),
      priceLkr: Math.max(0, Number(v.priceLkr) || 0),
      compareAtPriceLkr: v.compareAtPriceLkr != null && Number(v.compareAtPriceLkr) > 0 ? Number(v.compareAtPriceLkr) : null,
      sku: v.sku?.trim() || `${input.sku || 'ABH'}-${idx + 1}`,
      stockQuantity: Math.max(0, Math.round(Number(v.stockQuantity) || 0)),
      isAvailable: v.isAvailable ?? true,
      sortOrder: idx + 1,
    }));

    const images = input.images.map((img, idx) => ({
      id: img.id?.trim() || crypto.randomUUID(),
      productId: id,
      imageUrl: img.imageUrl.trim(),
      altText: img.altText?.trim() || input.name.trim(),
      sortOrder: idx + 1,
      isPrimary: idx === 0,
    }));

    const record: Product = {
      id,
      categoryId: input.categoryId,
      name: input.name.trim(),
      sinhalaName: input.sinhalaName?.trim() || '',
      slug: cleanSlug,
      shortDescription: input.shortDescription?.trim() || '',
      fullDescription: input.fullDescription?.trim() || '',
      ingredients: input.ingredients?.trim() || '',
      storageInstructions: input.storageInstructions?.trim() || 'Store in a cool, dry place.',
      heatLevel: input.heatLevel || 'Mild',
      dishTags: Array.isArray(input.dishTags) ? input.dishTags : [],
      sku: input.sku?.trim() || `ABH-${id.slice(0, 5).toUpperCase()}`,
      isAvailable: input.isAvailable ?? true,
      isFeatured: Boolean(input.isFeatured),
      isBestseller: Boolean(input.isBestseller),
      isNewArrival: Boolean(input.isNewArrival),
      isSample: Boolean(input.isSample),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      variants,
      images,
    };

    const sb = getSupabaseAdmin();
    if (sb) {
      await sb.from('products').upsert({
        id: record.id,
        category_id: record.categoryId,
        name: record.name,
        sinhala_name: record.sinhalaName,
        slug: record.slug,
        short_description: record.shortDescription,
        full_description: record.fullDescription,
        ingredients: record.ingredients,
        storage_instructions: record.storageInstructions,
        heat_level: record.heatLevel,
        sku: record.sku,
        is_available: record.isAvailable,
        is_featured: record.isFeatured,
        is_bestseller: record.isBestseller,
        is_new_arrival: record.isNewArrival,
        is_sample: record.isSample,
        updated_at: now,
      });
      await sb.from('product_variants').delete().eq('product_id', record.id);
      if (variants.length > 0) {
        await sb.from('product_variants').insert(
          variants.map((v) => ({
            id: v.id,
            product_id: record.id,
            label: v.label,
            weight_grams: v.weightGrams,
            price_lkr: v.priceLkr,
            compare_at_price_lkr: v.compareAtPriceLkr,
            sku: v.sku,
            stock_quantity: v.stockQuantity,
            is_available: v.isAvailable,
            sort_order: v.sortOrder,
          }))
        );
      }
      await sb.from('product_images').delete().eq('product_id', record.id);
      if (images.length > 0) {
        await sb.from('product_images').insert(
          images.map((img) => ({
            id: img.id,
            product_id: record.id,
            image_url: img.imageUrl,
            alt_text: img.altText,
            sort_order: img.sortOrder,
            is_primary: img.isPrimary,
          }))
        );
      }
    }

    if (existingIdx >= 0) {
      store.products[existingIdx] = record;
    } else {
      store.products.unshift(record);
    }
    saveLocalStore(store);
    const categories = await this.listCategories(true);
    return hydrateProducts([record], categories)[0];
  },

  async deleteProduct(id: string): Promise<boolean> {
    const store = ensureLocalStore();
    const before = store.products.length;
    store.products = store.products.filter((p) => p.id !== id);
    if (store.products.length === before) return false;

    const sb = getSupabaseAdmin();
    if (sb) {
      await sb.from('products').delete().eq('id', id);
    }
    saveLocalStore(store);
    return true;
  },

  async createOrder(payload: {
    clientRequestId?: string;
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    city: string;
    district: string;
    postalCode?: string;
    deliveryInstructions?: string;
    items: Array<{ variantId: string; quantity: number }>;
  }): Promise<Order> {
    const store = ensureLocalStore();

    // Duplicate order protection via clientRequestId
    if (payload.clientRequestId) {
      const existing = store.orders.find((o) => o.clientRequestId === payload.clientRequestId);
      if (existing) {
        return existing;
      }
    }

    const settings = await this.getSettings();
    const products = await this.listProducts(true);

    // Server-side authoritative price & stock lookup (never trust browser prices/totals)
    const resolvedItems: Order['items'] = [];
    const orderId = crypto.randomUUID();

    for (const reqItem of payload.items) {
      const qty = Math.floor(Number(reqItem.quantity));
      if (!Number.isFinite(qty) || qty < 1 || qty > 100) {
        throw new Error('Invalid item quantity requested.');
      }

      let matchedProduct: Product | null = null;
      let matchedVariant: Product['variants'][number] | null = null;
      for (const prod of products) {
        const variant = prod.variants.find((v) => v.id === reqItem.variantId);
        if (variant) {
          matchedProduct = prod;
          matchedVariant = variant;
          break;
        }
      }

      if (!matchedProduct || !matchedVariant) {
        throw new Error('One or more selected spice variants could not be found.');
      }
      if (!matchedProduct.isAvailable || !matchedVariant.isAvailable) {
        throw new Error(`${matchedProduct.name} (${matchedVariant.label}) is currently unavailable.`);
      }
      if (matchedVariant.stockQuantity < qty) {
        throw new Error(
          `Only ${matchedVariant.stockQuantity} pack(s) of ${matchedProduct.name} (${matchedVariant.label}) remain in stock.`
        );
      }

      resolvedItems.push({
        id: crypto.randomUUID(),
        orderId,
        productId: matchedProduct.id,
        variantId: matchedVariant.id,
        productName: matchedProduct.name,
        variantLabel: matchedVariant.label,
        unitPriceLkr: matchedVariant.priceLkr,
        quantity: qty,
        lineTotalLkr: matchedVariant.priceLkr * qty,
      });
    }

    if (resolvedItems.length === 0) {
      throw new Error('Your cart is empty. Add at least one spice before placing an order.');
    }

    store.orderSequence += 1;
    const orderNumber = formatOrderNumber(store.orderSequence);
    const totals = calculateAuthoritativeTotals(resolvedItems, settings.deliveryChargeLkr);

    const whatsappMessage = buildWhatsAppOrderMessage({
      brandName: settings.brandName,
      orderNumber,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      deliveryAddress: payload.deliveryAddress,
      city: payload.city,
      district: payload.district,
      postalCode: payload.postalCode,
      deliveryInstructions: payload.deliveryInstructions,
      items: resolvedItems,
      subtotalLkr: totals.subtotalLkr,
      deliveryChargeLkr: totals.deliveryChargeLkr,
      deliveryNote: settings.deliveryNote,
      paymentMethod: 'Cash on Delivery',
    });

    const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, whatsappMessage) ?? '';
    const now = new Date().toISOString();

    const order: Order = {
      id: orderId,
      orderNumber,
      clientRequestId: payload.clientRequestId,
      customerName: payload.customerName.trim(),
      customerPhone: payload.customerPhone.trim(),
      deliveryAddress: payload.deliveryAddress.trim(),
      city: payload.city.trim(),
      district: payload.district.trim(),
      postalCode: payload.postalCode?.trim() || '',
      deliveryInstructions: payload.deliveryInstructions?.trim() || '',
      subtotalLkr: totals.subtotalLkr,
      deliveryChargeLkr: totals.deliveryChargeLkr,
      totalLkr: totals.totalLkr,
      status: 'pending_whatsapp',
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'unpaid',
      whatsappMessage,
      whatsappUrl,
      whatsappOpenedAt: null,
      createdAt: now,
      updatedAt: now,
      items: resolvedItems,
      courier: {
        orderId,
        courierCompany: '',
        trackingNumber: '',
        dispatchDate: '',
        deliveryStatus: 'awaiting_dispatch',
        deliveryNotes: '',
        updatedAt: now,
      },
    };

    // Deduct stock quantities
    for (const item of resolvedItems) {
      for (const prod of store.products) {
        const v = prod.variants.find((variant) => variant.id === item.variantId);
        if (v) {
          v.stockQuantity = Math.max(0, v.stockQuantity - item.quantity);
        }
      }
    }

    const sb = getSupabaseAdmin();
    if (sb) {
      const { error: orderErr } = await sb.from('orders').insert({
        id: order.id,
        order_number: order.orderNumber,
        client_request_id: order.clientRequestId ?? null,
        customer_name: order.customerName,
        customer_phone: order.customerPhone,
        delivery_address: order.deliveryAddress,
        city: order.city,
        district: order.district,
        postal_code: order.postalCode,
        delivery_instructions: order.deliveryInstructions,
        subtotal_lkr: order.subtotalLkr,
        delivery_charge_lkr: order.deliveryChargeLkr,
        total_lkr: order.totalLkr,
        status: order.status,
        payment_method: order.paymentMethod,
        payment_status: order.paymentStatus,
        whatsapp_message: order.whatsappMessage,
      });
      if (!orderErr) {
        await sb.from('order_items').insert(
          resolvedItems.map((i) => ({
            id: i.id,
            order_id: order.id,
            product_id: i.productId,
            variant_id: i.variantId,
            product_name: i.productName,
            variant_label: i.variantLabel,
            unit_price_lkr: i.unitPriceLkr,
            quantity: i.quantity,
            line_total_lkr: i.lineTotalLkr,
          }))
        );
        await sb.from('courier_details').insert({
          order_id: order.id,
          courier_company: '',
          tracking_number: '',
          delivery_status: 'awaiting_dispatch',
          delivery_notes: '',
        });
      }
    }

    store.orders.unshift(order);
    saveLocalStore(store);
    return order;
  },

  async listOrders(): Promise<Order[]> {
    const store = ensureLocalStore();
    return [...store.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async updateOrder(
    orderId: string,
    patch: { status?: OrderStatus; paymentStatus?: PaymentStatus; whatsappOpenedAt?: string }
  ): Promise<Order | null> {
    const store = ensureLocalStore();
    const idx = store.orders.findIndex((o) => o.id === orderId);
    if (idx < 0) return null;

    const now = new Date().toISOString();
    const updated: Order = {
      ...store.orders[idx],
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.paymentStatus ? { paymentStatus: patch.paymentStatus } : {}),
      ...(patch.whatsappOpenedAt ? { whatsappOpenedAt: patch.whatsappOpenedAt } : {}),
      updatedAt: now,
    };
    store.orders[idx] = updated;

    const sb = getSupabaseAdmin();
    if (sb) {
      await sb
        .from('orders')
        .update({
          status: updated.status,
          payment_status: updated.paymentStatus,
          whatsapp_opened_at: updated.whatsappOpenedAt,
          updated_at: now,
        })
        .eq('id', orderId);
    }

    saveLocalStore(store);
    return updated;
  },

  async updateCourier(orderId: string, patch: Partial<CourierDetails>): Promise<Order | null> {
    const store = ensureLocalStore();
    const idx = store.orders.findIndex((o) => o.id === orderId);
    if (idx < 0) return null;

    const now = new Date().toISOString();
    const nextCourier: CourierDetails = {
      ...store.orders[idx].courier,
      ...patch,
      orderId,
      updatedAt: now,
    };
    store.orders[idx] = {
      ...store.orders[idx],
      courier: nextCourier,
      updatedAt: now,
    };

    const sb = getSupabaseAdmin();
    if (sb) {
      await sb.from('courier_details').upsert({
        order_id: orderId,
        courier_company: nextCourier.courierCompany,
        tracking_number: nextCourier.trackingNumber,
        dispatch_date: nextCourier.dispatchDate || null,
        delivery_status: nextCourier.deliveryStatus,
        delivery_notes: nextCourier.deliveryNotes,
        updated_at: now,
      });
    }

    saveLocalStore(store);
    return store.orders[idx];
  },

  async saveContactInquiry(input: Omit<ContactInquiry, 'id' | 'createdAt'>): Promise<ContactInquiry> {
    const store = ensureLocalStore();
    const inquiry: ContactInquiry = {
      id: crypto.randomUUID(),
      name: input.name.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      message: input.message.trim(),
      createdAt: new Date().toISOString(),
    };
    store.inquiries.unshift(inquiry);
    saveLocalStore(store);
    return inquiry;
  },

  async listInquiries(): Promise<ContactInquiry[]> {
    return ensureLocalStore().inquiries;
  },

  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const [orders, products] = await Promise.all([this.listOrders(), this.listProducts(true)]);
    const pendingOrders = orders.filter((o) => o.status === 'pending_whatsapp').length;
    const confirmedOrders = orders.filter((o) => o.status === 'confirmed').length;
    const processingOrders = orders.filter(
      (o) => o.status === 'processing' || o.status === 'packed' || o.status === 'dispatched'
    ).length;
    const completedOrders = orders.filter((o) => o.status === 'delivered').length;
    const totalSalesLkr = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.totalLkr, 0);
    const lowStockProducts = products.filter((p) =>
      p.variants.some((v) => v.isAvailable && v.stockQuantity <= 10)
    ).length;

    return {
      totalOrders: orders.length,
      pendingOrders,
      confirmedOrders,
      processingOrders,
      completedOrders,
      totalSalesLkr,
      totalProducts: products.length,
      lowStockProducts,
      storageMode: this.getStorageMode(),
    };
  },
};
