import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import {
  attemptLogin, createSession, destroySession, generateTempPassword, hashPassword, passwordProblem,
  requireAdmin, verifyPassword, hasAnyAdmin,
} from './auth';
import { getSettings, listCategories, listProducts, mapSettings } from './catalog';
import { isDbConfigured, query, queryOne } from './db';
import { isEmailConfigured } from './email';
import { ah, HttpError, parseBody, rateLimit } from './http';
import {
  dashboard, exportOrdersCsv, getOrder, listOrders, setOrderStatus, setPaymentStatus, updateCourier, updateInternalNotes,
} from './orders';

export const adminRouter = Router();

const uuid = z.string().uuid();
function idParam(v: string): string {
  if (!uuid.safeParse(v).success) throw new HttpError(404, 'Not found.');
  return v;
}
const slugify = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

adminRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!isDbConfigured()) {
    res.status(503).json({ error: 'The database is not connected yet. Add DATABASE_URL in Vercel and redeploy.', code: 'NO_DATABASE' });
    return;
  }
  next();
});

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
adminRouter.get('/auth/status', ah(async (_req, res) => {
  res.json({
    hasAdmins: await hasAnyAdmin(),
    bootstrapConfigured: Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD),
  });
}));

adminRouter.post('/auth/login', rateLimit('login', 10, 60_000), ah(async (req, res) => {
  const body = parseBody(z.object({ email: z.string().trim().email('Enter your email.').max(160), password: z.string().min(1, 'Enter your password.').max(200) }), req.body);
  const result = await attemptLogin(req, body.email, body.password);
  if (!result.ok) throw new HttpError(result.status, result.error);
  await createSession(req, res, result.admin.id);
  res.json({ admin: result.admin });
}));

adminRouter.post('/auth/logout', ah(async (req, res) => {
  await destroySession(req, res);
  res.json({ ok: true });
}));

adminRouter.get('/auth/me', requireAdmin({ allowPasswordChange: true }), (req, res) => {
  res.json({ admin: req.admin });
});

adminRouter.post('/auth/change-password', requireAdmin({ allowPasswordChange: true }), ah(async (req, res) => {
  const body = parseBody(z.object({ currentPassword: z.string().min(1).max(200), newPassword: z.string().max(200) }), req.body);
  const user = await queryOne(`select password_hash from admin_users where id = $1`, [req.admin!.id]);
  if (!user || !(await verifyPassword(body.currentPassword, user.password_hash))) {
    throw new HttpError(400, 'Your current password is not correct.', { fieldErrors: { currentPassword: 'Not correct.' } });
  }
  const problem = passwordProblem(body.newPassword, req.admin!.email);
  if (problem) throw new HttpError(400, problem, { fieldErrors: { newPassword: problem } });
  if (body.newPassword === body.currentPassword) throw new HttpError(400, 'Choose a password you have not used here.');
  await query(
    `update admin_users set password_hash = $2, must_change_password = false, password_changed_at = now() where id = $1`,
    [req.admin!.id, await hashPassword(body.newPassword)]
  );
  // Sign out every other device.
  await query(`delete from admin_sessions where admin_id = $1 and id <> $2`, [req.admin!.id, req.sessionId]);
  res.json({ ok: true });
}));

adminRouter.patch('/auth/profile', requireAdmin(), ah(async (req, res) => {
  const body = parseBody(z.object({ name: z.string().trim().min(1).max(80) }), req.body);
  await query(`update admin_users set name = $2 where id = $1`, [req.admin!.id, body.name]);
  res.json({ ok: true });
}));

adminRouter.get('/auth/sessions', requireAdmin(), ah(async (req, res) => {
  const rows = await query(
    `select id, user_agent, ip, created_at, last_seen_at from admin_sessions where admin_id = $1 and expires_at > now() order by last_seen_at desc`,
    [req.admin!.id]
  );
  res.json({ sessions: rows.map((r) => ({ id: r.id, userAgent: r.user_agent, ip: r.ip, createdAt: r.created_at, lastSeenAt: r.last_seen_at, current: r.id === req.sessionId })) });
}));

adminRouter.post('/auth/sessions/revoke-others', requireAdmin(), ah(async (req, res) => {
  await query(`delete from admin_sessions where admin_id = $1 and id <> $2`, [req.admin!.id, req.sessionId]);
  res.json({ ok: true });
}));

// Everything below needs a signed-in admin with a current password.
const staff = requireAdmin();
const owner = requireAdmin({ role: 'owner' });

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
adminRouter.get('/dashboard', staff, ah(async (_req, res) => {
  res.json({ ...(await dashboard()), emailConfigured: isEmailConfigured() });
}));

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
const orderStatus = z.enum(['pending_whatsapp', 'confirmed', 'processing', 'packed', 'dispatched', 'delivered', 'cancelled']);
const listQuery = z.object({
  status: z.union([orderStatus, z.literal('open'), z.literal('all')]).optional().default('all'),
  q: z.string().trim().max(80).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).max(10_000).optional().default(1),
  pageSize: z.coerce.number().int().min(5).max(100).optional().default(25),
});

adminRouter.get('/orders', staff, ah(async (req, res) => {
  const f = parseBody(listQuery, req.query, 'Invalid filter.');
  res.json({ ...(await listOrders(f)), page: f.page, pageSize: f.pageSize });
}));

adminRouter.get('/orders/export.csv', staff, ah(async (req, res) => {
  const f = parseBody(listQuery, req.query, 'Invalid filter.');
  const csv = await exportOrdersCsv(f);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="abhee-orders-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(csv);
}));

adminRouter.get('/orders/:id', staff, ah(async (req, res) => {
  const order = await getOrder(idParam(req.params.id));
  if (!order) throw new HttpError(404, 'Order not found.');
  res.json({ order });
}));

adminRouter.post('/orders/:id/status', staff, ah(async (req, res) => {
  const id = idParam(req.params.id);
  const body = parseBody(z.object({ status: orderStatus, note: z.string().trim().max(300).optional().default('') }), req.body);
  await setOrderStatus(id, body.status, body.note, req.admin!.name || req.admin!.email);
  res.json({ order: await getOrder(id) });
}));

adminRouter.post('/orders/:id/payment', staff, ah(async (req, res) => {
  const id = idParam(req.params.id);
  const body = parseBody(z.object({ paymentStatus: z.enum(['unpaid', 'paid', 'refunded']) }), req.body);
  if (!(await setPaymentStatus(id, body.paymentStatus, req.admin!.name || req.admin!.email))) throw new HttpError(404, 'Order not found.');
  res.json({ order: await getOrder(id) });
}));

adminRouter.put('/orders/:id/courier', staff, ah(async (req, res) => {
  const id = idParam(req.params.id);
  const body = parseBody(
    z.object({
      courierCompany: z.string().trim().max(120).default(''),
      trackingNumber: z.string().trim().max(120).default(''),
      dispatchDate: z.string().trim().max(10).regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Use a valid date.').default(''),
      deliveryStatus: z.enum(['awaiting_dispatch', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'returned']),
      deliveryNotes: z.string().trim().max(500).default(''),
    }),
    req.body
  );
  if (!(await updateCourier(id, body))) throw new HttpError(404, 'Order not found.');
  res.json({ order: await getOrder(id) });
}));

adminRouter.put('/orders/:id/notes', staff, ah(async (req, res) => {
  const id = idParam(req.params.id);
  const body = parseBody(z.object({ internalNotes: z.string().max(2000) }), req.body);
  if (!(await updateInternalNotes(id, body.internalNotes.trim()))) throw new HttpError(404, 'Order not found.');
  res.json({ order: await getOrder(id) });
}));

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------
adminRouter.get('/products', staff, ah(async (_req, res) => {
  const [products, categories] = await Promise.all([listProducts({ admin: true }), listCategories(true)]);
  res.json({ products, categories });
}));

adminRouter.get('/products/:id', staff, ah(async (req, res) => {
  const [product] = await listProducts({ admin: true, ids: [idParam(req.params.id)] });
  if (!product) throw new HttpError(404, 'Product not found.');
  res.json({ product });
}));

const money = z.coerce.number().min(0, 'Must be 0 or more.').max(1_000_000);
const productSchema = z
  .object({
    categoryId: z.string().uuid('Choose a category.'),
    name: z.string().trim().min(2, 'Enter a product name.').max(160),
    sinhalaName: z.string().trim().max(160).default(''),
    slug: z.string().trim().max(160).default(''),
    sku: z.string().trim().min(2, 'Enter a product code (SKU).').max(60),
    shortDescription: z.string().trim().max(400).default(''),
    fullDescription: z.string().trim().max(5000).default(''),
    ingredients: z.string().trim().max(1000).default(''),
    storageInstructions: z.string().trim().max(600).default(''),
    heatLevel: z.enum(['None', 'Mild', 'Medium', 'Hot', 'Extra Hot']).default('Mild'),
    dishTags: z.array(z.string().trim().min(1).max(60)).max(12).default([]),
    isAvailable: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    isBestseller: z.boolean().default(false),
    isNewArrival: z.boolean().default(false),
    variants: z
      .array(
        z.object({
          id: z.string().uuid().optional(),
          label: z.string().trim().min(1, 'Enter a size label.').max(60),
          weightGrams: z.coerce.number().int('Whole grams only.').min(1, 'Enter the weight.').max(100_000),
          priceLkr: money,
          compareAtPriceLkr: money.nullable().optional(),
          sku: z.string().trim().min(1, 'Enter a code.').max(80),
          stockQuantity: z.coerce.number().int('Whole numbers only.').min(0, 'Cannot be negative.').max(1_000_000),
          isAvailable: z.boolean().default(true),
        })
      )
      .min(1, 'Add at least one size.')
      .max(20),
    images: z
      .array(z.object({ imageUrl: z.string().trim().min(1).max(600), altText: z.string().trim().max(200).default('') }))
      .min(1, 'Add at least one photo.')
      .max(10),
  })
  .superRefine((p, ctx) => {
    const skus = p.variants.map((v) => v.sku.toLowerCase());
    skus.forEach((s, i) => {
      if (skus.indexOf(s) !== i) ctx.addIssue({ code: 'custom', path: ['variants', i, 'sku'], message: 'Each size needs its own code.' });
    });
    p.variants.forEach((v, i) => {
      if (v.compareAtPriceLkr != null && v.compareAtPriceLkr > 0 && v.compareAtPriceLkr <= v.priceLkr) {
        ctx.addIssue({ code: 'custom', path: ['variants', i, 'compareAtPriceLkr'], message: 'The "was" price must be higher than the price.' });
      }
    });
    p.images.forEach((img, i) => {
      if (!/^(https:\/\/|\/)/.test(img.imageUrl)) ctx.addIssue({ code: 'custom', path: ['images', i, 'imageUrl'], message: 'Use an https:// link or upload a photo.' });
    });
  });

async function saveProduct(id: string | null, raw: unknown) {
  const p = parseBody(productSchema, raw);
  const slug = slugify(p.slug || p.name);
  if (slug.length < 2) throw new HttpError(400, 'The web address (slug) is too short.', { fieldErrors: { slug: 'Too short.' } });
  const payload = {
    ...p,
    id: id ?? undefined,
    slug,
    variants: p.variants.map((v) => ({ ...v, compareAtPriceLkr: v.compareAtPriceLkr && v.compareAtPriceLkr > 0 ? v.compareAtPriceLkr : null })),
    isSample: false,
  };
  const row = await queryOne<{ id: string }>(`select save_product($1::jsonb) as id`, [JSON.stringify(payload)]);
  const [product] = await listProducts({ admin: true, ids: [row!.id] });
  return product;
}

adminRouter.post('/products', staff, ah(async (req, res) => {
  res.status(201).json({ product: await saveProduct(null, req.body) });
}));

adminRouter.put('/products/:id', staff, ah(async (req, res) => {
  const id = idParam(req.params.id);
  const exists = await queryOne(`select 1 from products where id = $1`, [id]);
  if (!exists) throw new HttpError(404, 'Product not found.');
  res.json({ product: await saveProduct(id, req.body) });
}));

adminRouter.patch('/products/:id/visibility', staff, ah(async (req, res) => {
  const id = idParam(req.params.id);
  const body = parseBody(z.object({ isAvailable: z.boolean() }), req.body);
  const rows = await query(`update products set is_available = $2 where id = $1 returning id`, [id, body.isAvailable]);
  if (!rows.length) throw new HttpError(404, 'Product not found.');
  res.json({ ok: true });
}));

adminRouter.delete('/products/:id', staff, ah(async (req, res) => {
  const id = idParam(req.params.id);
  // Past orders keep their own copy of name and price, so deleting is safe for history.
  const rows = await query(`delete from products where id = $1 returning id`, [id]);
  if (!rows.length) throw new HttpError(404, 'Product not found.');
  res.json({ ok: true });
}));

adminRouter.patch('/variants/:id/stock', staff, ah(async (req, res) => {
  const id = idParam(req.params.id);
  const body = parseBody(z.object({ stockQuantity: z.coerce.number().int().min(0).max(1_000_000) }), req.body);
  const rows = await query(`update product_variants set stock_quantity = $2 where id = $1 returning id`, [id, body.stockQuantity]);
  if (!rows.length) throw new HttpError(404, 'Size not found.');
  res.json({ ok: true });
}));

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
adminRouter.get('/categories', staff, ah(async (_req, res) => {
  const rows = await query(
    `select c.*, (select count(*)::int from products p where p.category_id = c.id) as product_count
       from categories c order by sort_order, name`
  );
  res.json({
    categories: rows.map((r) => ({
      id: r.id, name: r.name, sinhalaName: r.sinhala_name ?? '', slug: r.slug, description: r.description,
      imageUrl: r.image_url, accentColor: r.accent_color, tintBg: r.tint_bg, sortOrder: r.sort_order,
      isActive: r.is_active, productCount: r.product_count,
    })),
  });
}));

const hex = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Use a colour like #CF0F0F.');
const categorySchema = z.object({
  name: z.string().trim().min(2, 'Enter a name.').max(100),
  sinhalaName: z.string().trim().max(120).default(''),
  slug: z.string().trim().max(100).default(''),
  description: z.string().trim().max(300).default(''),
  imageUrl: z.string().trim().max(600).default(''),
  accentColor: hex.default('#F99A16'),
  tintBg: hex.default('#FEF3C7'),
  sortOrder: z.coerce.number().int().min(0).max(999).default(10),
  isActive: z.boolean().default(true),
});

async function saveCategory(id: string | null, raw: unknown) {
  const c = parseBody(categorySchema, raw);
  const slug = slugify(c.slug || c.name);
  if (slug.length < 2) throw new HttpError(400, 'The web address (slug) is too short.');
  const params = [c.name, c.sinhalaName, slug, c.description, c.imageUrl, c.accentColor, c.tintBg, c.sortOrder, c.isActive];
  const row = id
    ? await queryOne(
        `update categories set name=$2, sinhala_name=$3, slug=$4, description=$5, image_url=$6, accent_color=$7, tint_bg=$8, sort_order=$9, is_active=$10
          where id = $1 returning id`,
        [id, ...params]
      )
    : await queryOne(
        `insert into categories (name, sinhala_name, slug, description, image_url, accent_color, tint_bg, sort_order, is_active)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
        params
      );
  if (!row) throw new HttpError(404, 'Category not found.');
  return row.id as string;
}

adminRouter.post('/categories', staff, ah(async (req, res) => {
  res.status(201).json({ id: await saveCategory(null, req.body) });
}));
adminRouter.put('/categories/:id', staff, ah(async (req, res) => {
  res.json({ id: await saveCategory(idParam(req.params.id), req.body) });
}));
adminRouter.delete('/categories/:id', staff, ah(async (req, res) => {
  const id = idParam(req.params.id);
  const used = await queryOne<{ n: number }>(`select count(*)::int as n from products where category_id = $1`, [id]);
  if (used && used.n > 0) throw new HttpError(409, `Move or delete the ${used.n} product(s) in this category first.`);
  const rows = await query(`delete from categories where id = $1 returning id`, [id]);
  if (!rows.length) throw new HttpError(404, 'Category not found.');
  res.json({ ok: true });
}));

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------
adminRouter.get('/messages', staff, ah(async (req, res) => {
  const f = parseBody(z.object({ filter: z.enum(['all', 'unread']).default('all'), page: z.coerce.number().int().min(1).default(1) }), req.query);
  const where = f.filter === 'unread' ? 'where not is_read' : '';
  const [rows, total] = await Promise.all([
    query(`select * from contact_messages ${where} order by created_at desc limit 30 offset ${(f.page - 1) * 30}`),
    queryOne<{ n: number }>(`select count(*)::int as n from contact_messages ${where}`),
  ]);
  res.json({
    messages: rows.map((r) => ({ id: r.id, name: r.name, phone: r.phone, email: r.email, message: r.message, isRead: r.is_read, createdAt: r.created_at })),
    total: total?.n ?? 0,
    page: f.page,
    pageSize: 30,
  });
}));
adminRouter.patch('/messages/:id', staff, ah(async (req, res) => {
  const body = parseBody(z.object({ isRead: z.boolean() }), req.body);
  const rows = await query(`update contact_messages set is_read = $2 where id = $1 returning id`, [idParam(req.params.id), body.isRead]);
  if (!rows.length) throw new HttpError(404, 'Message not found.');
  res.json({ ok: true });
}));
adminRouter.delete('/messages/:id', staff, ah(async (req, res) => {
  const rows = await query(`delete from contact_messages where id = $1 returning id`, [idParam(req.params.id)]);
  if (!rows.length) throw new HttpError(404, 'Message not found.');
  res.json({ ok: true });
}));

// ---------------------------------------------------------------------------
// Settings (owner only)
// ---------------------------------------------------------------------------
adminRouter.get('/settings', staff, ah(async (_req, res) => {
  res.json({ settings: await getSettings() });
}));

const url = z.string().trim().max(300).refine((v) => v === '' || /^https:\/\//.test(v), 'Use a full https:// link.');
const settingsSchema = z.object({
  brandName: z.string().trim().min(2).max(120),
  logoUrl: z.string().trim().max(600),
  whatsappNumber: z.string().trim().max(30).refine((v) => v.replace(/\D/g, '').length >= 9, 'Enter the WhatsApp number with country code, e.g. 94770062303.'),
  phoneNumber: z.string().trim().max(40),
  email: z.string().trim().email('Enter a valid email.').max(160),
  businessAddress: z.string().trim().max(300),
  deliveryChargeLkr: money,
  freeDeliveryThresholdLkr: money.nullable(),
  deliveryNote: z.string().trim().max(160),
  announcementBar: z.string().trim().max(400),
  heroHeadline: z.string().trim().max(160),
  heroSubheadline: z.string().trim().max(400),
  promoTitle: z.string().trim().max(200),
  promoSubtitle: z.string().trim().max(400),
  socialFacebook: url,
  socialInstagram: url,
  socialTiktok: url,
  aboutStory: z.string().trim().max(5000),
  ordersEnabled: z.boolean(),
});

adminRouter.put('/settings', owner, ah(async (req, res) => {
  const s = parseBody(settingsSchema, req.body);
  const row = await queryOne(
    `update site_settings set brand_name=$1, logo_url=$2, whatsapp_number=$3, phone_number=$4, email=$5, business_address=$6,
       delivery_charge_lkr=$7, free_delivery_threshold_lkr=$8, delivery_note=$9, announcement_bar=$10, hero_headline=$11,
       hero_subheadline=$12, promo_title=$13, promo_subtitle=$14, social_facebook=$15, social_instagram=$16,
       social_tiktok=$17, about_story=$18, orders_enabled=$19
     where id = 'default' returning *`,
    [s.brandName, s.logoUrl, s.whatsappNumber.replace(/[^\d+]/g, ''), s.phoneNumber, s.email, s.businessAddress,
     s.deliveryChargeLkr, s.freeDeliveryThresholdLkr && s.freeDeliveryThresholdLkr > 0 ? s.freeDeliveryThresholdLkr : null,
     s.deliveryNote, s.announcementBar, s.heroHeadline, s.heroSubheadline, s.promoTitle, s.promoSubtitle,
     s.socialFacebook, s.socialInstagram, s.socialTiktok, s.aboutStory, s.ordersEnabled]
  );
  res.json({ settings: mapSettings(row!) });
}));

// ---------------------------------------------------------------------------
// Team (owner only)
// ---------------------------------------------------------------------------
adminRouter.get('/users', owner, ah(async (_req, res) => {
  const rows = await query(`select id, email, name, role, is_active, must_change_password, last_login_at, created_at from admin_users order by created_at`);
  res.json({
    users: rows.map((r) => ({
      id: r.id, email: r.email, name: r.name, role: r.role, isActive: r.is_active,
      mustChangePassword: r.must_change_password, lastLoginAt: r.last_login_at, createdAt: r.created_at,
    })),
  });
}));

adminRouter.post('/users', owner, ah(async (req, res) => {
  const body = parseBody(
    z.object({ email: z.string().trim().toLowerCase().email('Enter a valid email.').max(160), name: z.string().trim().min(1, 'Enter a name.').max(80), role: z.enum(['owner', 'staff']) }),
    req.body
  );
  const tempPassword = generateTempPassword();
  await query(
    `insert into admin_users (email, name, password_hash, role, must_change_password) values ($1, $2, $3, $4, true)`,
    [body.email, body.name, await hashPassword(tempPassword), body.role]
  );
  // Shown once to the owner so they can pass it on; the person must change it at first sign-in.
  res.status(201).json({ tempPassword });
}));

async function ownersLeftAfter(excludeId: string): Promise<number> {
  const r = await queryOne<{ n: number }>(`select count(*)::int as n from admin_users where role = 'owner' and is_active and id <> $1`, [excludeId]);
  return r?.n ?? 0;
}

adminRouter.patch('/users/:id', owner, ah(async (req, res) => {
  const id = idParam(req.params.id);
  const body = parseBody(z.object({ role: z.enum(['owner', 'staff']).optional(), isActive: z.boolean().optional(), name: z.string().trim().min(1).max(80).optional() }), req.body);
  if (id === req.admin!.id && (body.isActive === false || body.role === 'staff')) {
    throw new HttpError(400, 'You cannot switch off or downgrade your own account.');
  }
  if ((body.isActive === false || body.role === 'staff') && (await ownersLeftAfter(id)) === 0) {
    const target = await queryOne(`select role from admin_users where id = $1`, [id]);
    if (target?.role === 'owner') throw new HttpError(400, 'The store needs at least one active owner.');
  }
  const rows = await query(
    `update admin_users set role = coalesce($2, role), is_active = coalesce($3, is_active), name = coalesce($4, name) where id = $1 returning id`,
    [id, body.role ?? null, body.isActive ?? null, body.name ?? null]
  );
  if (!rows.length) throw new HttpError(404, 'User not found.');
  if (body.isActive === false) await query(`delete from admin_sessions where admin_id = $1`, [id]);
  res.json({ ok: true });
}));

adminRouter.post('/users/:id/reset-password', owner, ah(async (req, res) => {
  const id = idParam(req.params.id);
  if (id === req.admin!.id) throw new HttpError(400, 'Use "Change password" for your own account.');
  const tempPassword = generateTempPassword();
  const rows = await query(
    `update admin_users set password_hash = $2, must_change_password = true, password_changed_at = now() where id = $1 returning id`,
    [id, await hashPassword(tempPassword)]
  );
  if (!rows.length) throw new HttpError(404, 'User not found.');
  await query(`delete from admin_sessions where admin_id = $1`, [id]);
  res.json({ tempPassword });
}));

adminRouter.delete('/users/:id', owner, ah(async (req, res) => {
  const id = idParam(req.params.id);
  if (id === req.admin!.id) throw new HttpError(400, 'You cannot delete your own account.');
  if ((await ownersLeftAfter(id)) === 0) throw new HttpError(400, 'The store needs at least one active owner.');
  const rows = await query(`delete from admin_users where id = $1 returning id`, [id]);
  if (!rows.length) throw new HttpError(404, 'User not found.');
  res.json({ ok: true });
}));

// ---------------------------------------------------------------------------
// Photo uploads → Supabase Storage (public bucket "product-images")
// ---------------------------------------------------------------------------
const MIME_EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

adminRouter.post('/uploads', staff, rateLimit('upload', 30, 60_000), ah(async (req, res) => {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceKey) {
    throw new HttpError(503, 'Photo upload needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. You can paste an image link instead.');
  }
  const body = parseBody(z.object({ dataUrl: z.string().max(4_000_000, 'Photo is too large.') }), req.body);
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(body.dataUrl);
  if (!m) throw new HttpError(400, 'Only JPG, PNG or WebP photos are supported.');
  const buf = Buffer.from(m[2], 'base64');
  const ok =
    (m[1] === 'image/jpeg' && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) ||
    (m[1] === 'image/png' && buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
    (m[1] === 'image/webp' && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP');
  if (!ok) throw new HttpError(400, 'That file is not a valid photo.');
  if (buf.length > 2.5 * 1024 * 1024) throw new HttpError(400, 'Photo must be under 2.5 MB.');

  const sb = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const path = `products/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${MIME_EXT[m[1]]}`;
  const { error } = await sb.storage.from('product-images').upload(path, buf, { contentType: m[1], cacheControl: '31536000', upsert: false });
  if (error) {
    console.error('Supabase upload failed:', error);
    throw new HttpError(502, `Upload failed: ${error.message}. Check that the "product-images" bucket exists (supabase/schema.sql creates it).`);
  }
  const { data } = sb.storage.from('product-images').getPublicUrl(path);
  res.status(201).json({ url: data.publicUrl });
}));
