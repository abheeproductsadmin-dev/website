import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import { z } from 'zod';
import { getSupabaseAdmin, isSupabaseConfigured, storeRepository } from './src/server/store-repository.ts';
import { validateCheckoutInput } from './src/lib/whatsapp.ts';

dotenv.config();

const app = express();
app.set('trust proxy', process.env.TRUST_PROXY === 'true' || process.env.VERCEL ? 1 : false);
const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || (process.env.NODE_ENV === 'production' ? '' : crypto.randomBytes(32).toString('hex'));
if (process.env.NODE_ENV === 'production' && SESSION_SECRET.length < 32) {
  throw new Error('ADMIN_SESSION_SECRET must be configured with at least 32 characters in production.');
}
const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');

// Baseline security headers; keep CSP at the reverse-proxy layer so the existing font and image UI keeps working.
app.disable('x-powered-by');
app.use((req, res, next) => {
  if (req.path.startsWith('/api/admin/')) res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  next();
});
app.use(express.json({ limit: '7mb', strict: true }));

// Simple per-IP in-memory rate limiter for public write endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (rateBuckets.size > 5000) {
      const now = Date.now();
      for (const [key, value] of rateBuckets) if (now > value.resetAt) rateBuckets.delete(key);
    }
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

// Password hashing & HMAC Bearer session tokens (held in React memory, never localStorage)
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function createSignedToken(payload: { sub: string; role: string }): string {
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Date.now() + 1000 * 60 * 60 * 12 }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifySignedToken(token: string): { sub: string; role: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      sub: string;
      role: string;
      exp: number;
    };
    if (!parsed || typeof parsed.sub !== 'string' || !parsed.sub || !Number.isFinite(parsed.exp) || Date.now() >= parsed.exp || parsed.role !== 'admin') return null;
    return { sub: parsed.sub, role: parsed.role };
  } catch {
    return null;
  }
}

async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Invalid admin token.' });
    return;
  }

  // 1. Verify HMAC token issued by our server
  const verifiedLocal = verifySignedToken(token);
  if (verifiedLocal) {
    next();
    return;
  }

  // 2. Verify Supabase JWT if Supabase is configured
  const sb = getSupabaseAdmin();
  if (sb) {
    try {
      const { data, error } = await sb.auth.getUser(token);
      if (!error && data.user) {
        const { data: profile } = await sb
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .maybeSingle();
        if (profile?.role === 'admin') {
          next();
          return;
        }
      }
    } catch {
      // fall through to 401
    }
  }

  res.status(401).json({ error: 'Unauthorized or expired admin session.' });
}

// ==========================================
// PUBLIC STOREFRONT API ROUTES
// ==========================================

app.get('/api/bootstrap', async (_req, res) => {
  try {
    const [settings, categories, products] = await Promise.all([
      storeRepository.getSettings(),
      storeRepository.listCategories(false),
      storeRepository.listProducts(false),
    ]);
    res.json({ settings, categories, products });
  } catch (err) {
    console.error('GET /api/bootstrap failed:', err);
    res.status(500).json({ error: 'Unable to load storefront catalog.' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const products = await storeRepository.listProducts(false);
    const categorySlug = typeof req.query.category === 'string' ? req.query.category : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    let filtered = products;
    if (categorySlug) {
      filtered = filtered.filter((p) => p.categorySlug === categorySlug);
    }
    if (q) {
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sinhalaName.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.ingredients.toLowerCase().includes(q)
      );
    }
    res.json({ products: filtered });
  } catch (err) {
    console.error('GET /api/products failed:', err);
    res.status(500).json({ error: 'Unable to load products.' });
  }
});

app.get('/api/products/:slug', async (req, res) => {
  try {
    const product = await storeRepository.getProductBySlug(req.params.slug);
    if (!product || !product.isAvailable) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product });
  } catch (err) {
    console.error('GET /api/products/:slug failed:', err);
    res.status(500).json({ error: 'Unable to load product details.' });
  }
});

const orderCreateSchema = z.object({
  clientRequestId: z.string().max(120).optional(),
  customerName: z.string().min(2).max(120),
  customerPhone: z.string().min(9).max(30),
  deliveryAddress: z.string().min(5).max(300),
  city: z.string().min(2).max(80),
  district: z.string().min(2).max(80),
  postalCode: z.string().max(20).optional().default(''),
  deliveryInstructions: z.string().max(400).optional().default(''),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1).max(120),
        quantity: z.number().int().min(1).max(100),
      })
    )
    .min(1)
    .max(50),
});

app.post('/api/orders', rateLimit(20, 60_000), async (req, res) => {
  const parsed = orderCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please check your delivery details and cart items.',
      issues: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const validation = validateCheckoutInput(parsed.data);
  if (!validation.valid) {
    res.status(400).json({ error: 'Invalid customer delivery details.', fieldErrors: validation.errors });
    return;
  }

  try {
    const order = await storeRepository.createOrder(parsed.data);
    res.status(201).json({ order });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to save order right now.';
    res.status(400).json({ error: msg });
  }
});

const contactSchema = z.object({
  name: z.string().min(2).max(120),
  phone: z.string().min(7).max(30),
  email: z.string().email().max(160).optional().or(z.literal('')),
  message: z.string().min(5).max(1500),
});

app.post('/api/contact', rateLimit(15, 60_000), async (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required contact fields.' });
    return;
  }
  try {
    const inquiry = await storeRepository.saveContactInquiry({
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email || '',
      message: parsed.data.message,
    });
    res.status(201).json({ inquiry });
  } catch {
    res.status(500).json({ error: 'Could not submit inquiry.' });
  }
});

// ==========================================
// ADMIN AUTH ROUTES
// ==========================================

app.get('/api/admin/auth/status', async (_req, res) => {
  const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE?.trim());
  let claimedHash: string | null = null;
  try {
    claimedHash = await storeRepository.getAdminPasswordHash();
  } catch (err) {
    console.error('admin status hash lookup failed:', err);
  }
  res.json({
    supabaseEnabled: isSupabaseConfigured(),
    // Never allow an anonymous visitor to claim the first production admin account.
    needsFirstRunSetup: process.env.NODE_ENV !== 'production' && !hasEnvPasscode && !claimedHash && !isSupabaseConfigured(),
  });
});

app.post('/api/admin/auth/setup', rateLimit(10, 60_000), async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    res.status(403).json({ error: 'First-run admin setup is disabled in production. Configure Supabase Auth or ADMIN_PASSCODE in server secrets.' });
    return;
  }
  if (process.env.ADMIN_PASSCODE?.trim()) {
    res.status(403).json({ error: 'Admin passcode is managed via environment secrets.' });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Choose an admin password with at least 8 characters.' });
    return;
  }

  const hash = hashPassword(password);
  const claimed = await storeRepository.setAdminPasswordHash(hash);
  if (!claimed) {
    res.status(409).json({ error: 'Admin account has already been set up. Please sign in.' });
    return;
  }

  const token = createSignedToken({ sub: 'admin-owner', role: 'admin' });
  res.status(201).json({ token, adminEmail: 'Admin Owner' });
});

app.post('/api/admin/auth/login', rateLimit(15, 60_000), async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
    let supabaseMessage = '';

    // 1. Supabase Auth when configured and email provided
    const sb = getSupabaseAdmin();
    if (sb && email) {
      if (!anonKey) {
        supabaseMessage = 'SUPABASE_ANON_KEY is missing on the server, so email sign-in cannot work.';
      } else {
        try {
          const { createClient } = await import('@supabase/supabase-js');
          const authClient = createClient(process.env.SUPABASE_URL!.trim(), anonKey, {
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { data, error } = await authClient.auth.signInWithPassword({ email, password });
          if (!error && data.session && data.user) {
            const { data: profile } = await sb
              .from('profiles')
              .select('role')
              .eq('id', data.user.id)
              .maybeSingle();
            if (profile?.role === 'admin') {
              res.json({ token: data.session.access_token, adminEmail: data.user.email });
              return;
            }
            res.status(403).json({ error: 'Signed in, but this user has no admin row in the profiles table (role must be admin).' });
            return;
          }
          supabaseMessage = error?.message || 'Supabase sign-in failed.';
        } catch (err) {
          console.error('Supabase admin sign-in error:', err);
          supabaseMessage = 'Supabase sign-in error. Check SUPABASE_URL and keys.';
        }
      }
    }

    // 2. Environment ADMIN_PASSCODE (works with or without email)
    if (envPasscode) {
      const a = Buffer.from(password);
      const b = Buffer.from(envPasscode);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        const token = createSignedToken({ sub: email || 'admin', role: 'admin' });
        res.json({ token, adminEmail: email || 'Store Admin' });
        return;
      }
      res.status(401).json({ error: supabaseMessage || 'Invalid admin credentials.' });
      return;
    }

    if (supabaseMessage) {
      res.status(401).json({ error: supabaseMessage });
      return;
    }

    // 3. First-run claimed scrypt hash (local dev only)
    const claimedHash = await storeRepository.getAdminPasswordHash();
    if (!claimedHash) {
      res.status(409).json({ error: 'No admin login is configured. Set ADMIN_PASSCODE, or sign in with a Supabase admin email.' });
      return;
    }
    if (!verifyPasswordHash(password, claimedHash)) {
      res.status(401).json({ error: 'Invalid admin password.' });
      return;
    }
    const token = createSignedToken({ sub: email || 'admin-owner', role: 'admin' });
    res.json({ token, adminEmail: email || 'Admin Owner' });
  } catch (err) {
    console.error('POST /api/admin/auth/login failed:', err);
    res.status(500).json({ error: 'Login failed on the server. Check Vercel function logs.' });
  }
});

// ==========================================
// PROTECTED ADMIN API ROUTES
// ==========================================

app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  try {
    const [metrics, products, categories, orders, settings, inquiries] = await Promise.all([
      storeRepository.getDashboardMetrics(),
      storeRepository.listProducts(true),
      storeRepository.listCategories(true),
      storeRepository.listOrders(),
      storeRepository.getSettings(),
      storeRepository.listInquiries(),
    ]);
    res.json({ metrics, products, categories, orders, settings, inquiries });
  } catch (err) {
    console.error('GET /api/admin/overview failed:', err);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

const productUpsertSchema = z.object({
  id: z.string().optional(),
  categoryId: z.string().min(1),
  name: z.string().min(2).max(160),
  sinhalaName: z.string().max(160).optional().default(''),
  slug: z.string().min(2).max(160),
  shortDescription: z.string().max(400).optional().default(''),
  fullDescription: z.string().max(3000).optional().default(''),
  ingredients: z.string().max(1000).optional().default(''),
  storageInstructions: z.string().max(600).optional().default('Store in a cool, dry place.'),
  heatLevel: z.enum(['None', 'Mild', 'Medium', 'Hot', 'Extra Hot']).default('Mild'),
  dishTags: z.array(z.string().max(60)).optional().default([]),
  sku: z.string().min(2).max(60),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isSample: z.boolean().default(false),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        productId: z.string().optional().default(''),
        label: z.string().min(1).max(60),
        weightGrams: z.number().int().min(1).max(50000),
        priceLkr: z.number().min(0).max(500000),
        compareAtPriceLkr: z.number().min(0).max(500000).nullable().optional(),
        sku: z.string().min(1).max(80),
        stockQuantity: z.number().int().min(0).max(100000),
        isAvailable: z.boolean().default(true),
        sortOrder: z.number().int().optional().default(1),
      })
    )
    .min(1),
  images: z
    .array(
      z.object({
        id: z.string().optional(),
        productId: z.string().optional().default(''),
        imageUrl: z.string().min(1).max(500),
        altText: z.string().max(200).optional().default(''),
        sortOrder: z.number().int().optional().default(1),
        isPrimary: z.boolean().optional().default(false),
      })
    )
    .min(1),
});

app.post('/api/admin/products', requireAdmin, async (req, res) => {
  const parsed = productUpsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product data.', issues: parsed.error.flatten().fieldErrors });
    return;
  }
  try {
    const product = await storeRepository.saveProduct(parsed.data);
    res.status(201).json({ product });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to save product.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  try {
    const deleted = await storeRepository.deleteProduct(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to delete product.' });
  }
});

const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2).max(100),
  sinhalaName: z.string().max(120).optional().default(''),
  slug: z.string().min(2).max(100),
  description: z.string().max(300).optional().default(''),
  imageUrl: z.string().max(500).optional().default(''),
  accentColor: z.string().max(20).optional().default('#F99A16'),
  tintBg: z.string().max(20).optional().default('#FEF3C7'),
  sortOrder: z.number().int().min(0).max(999).optional().default(10),
  isActive: z.boolean().optional().default(true),
});

app.post('/api/admin/categories', requireAdmin, async (req, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid category data.' });
    return;
  }
  try {
    const category = await storeRepository.saveCategory(parsed.data);
    res.status(201).json({ category });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to save category.' });
  }
});

app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  try {
    const deleted = await storeRepository.deleteCategory(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to delete category.' });
  }
});

const orderUpdateSchema = z.object({
  status: z
    .enum(['pending_whatsapp', 'confirmed', 'processing', 'packed', 'dispatched', 'delivered', 'cancelled'])
    .optional(),
  paymentStatus: z.enum(['unpaid', 'paid', 'refunded']).optional(),
});

app.patch('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  const parsed = orderUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order update payload.' });
    return;
  }
  const order = await storeRepository.updateOrder(req.params.id, parsed.data);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ order });
});

const courierUpdateSchema = z.object({
  courierCompany: z.string().max(120).optional(),
  trackingNumber: z.string().max(120).optional(),
  dispatchDate: z.string().max(40).optional(),
  deliveryStatus: z
    .enum(['awaiting_dispatch', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'returned'])
    .optional(),
  deliveryNotes: z.string().max(500).optional(),
});

app.patch('/api/admin/orders/:id/courier', requireAdmin, async (req, res) => {
  const parsed = courierUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid courier payload.' });
    return;
  }
  const order = await storeRepository.updateCourier(req.params.id, parsed.data);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ order });
});

app.patch('/api/admin/settings', requireAdmin, async (req, res) => {
  const allowed = z
    .object({
      brandName: z.string().min(2).max(120).optional(),
      logoUrl: z.string().max(500).optional(),
      whatsappNumber: z.string().max(30).optional(),
      phoneNumber: z.string().max(40).optional(),
      email: z.string().max(160).optional(),
      businessAddress: z.string().max(300).optional(),
      deliveryChargeLkr: z.number().min(0).max(50000).optional(),
      deliveryNote: z.string().max(160).optional(),
      announcementBar: z.string().max(400).optional(),
      heroHeadline: z.string().max(160).optional(),
      heroSubheadline: z.string().max(400).optional(),
      promoTitle: z.string().max(200).optional(),
      promoSubtitle: z.string().max(400).optional(),
      socialFacebook: z.string().max(300).optional(),
      socialInstagram: z.string().max(300).optional(),
      socialTiktok: z.string().max(300).optional(),
      aboutStory: z.string().max(4000).optional(),
    })
    .safeParse(req.body);

  if (!allowed.success) {
    res.status(400).json({ error: 'Invalid settings update.' });
    return;
  }
  const settings = await storeRepository.updateSettings(allowed.data);
  res.json({ settings });
});

// Secure image upload (Supabase Storage when configured, confined public/uploads otherwise)
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

app.post('/api/admin/upload', rateLimit(30, 60_000), requireAdmin, async (req, res) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: 'Only PNG, JPEG, and WebP images are supported.' });
    return;
  }
  const mime = match[1];
  const ext = ALLOWED_MIME_EXT[mime];
  const buffer = Buffer.from(match[2], 'base64');
  const validImage =
    (mime === 'image/jpeg' && buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) ||
    (mime === 'image/png' && buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
    (mime === 'image/webp' && buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP');
  if (!validImage) {
    res.status(400).json({ error: 'The uploaded file is not a valid image.' });
    return;
  }
  if (buffer.length > 5 * 1024 * 1024) {
    res.status(400).json({ error: 'Image must be smaller than 5 MB.' });
    return;
  }

  const filename = `spice-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;

  const sb = getSupabaseAdmin();
  if (sb) {
    try {
      const { error } = await sb.storage.from('product-images').upload(filename, buffer, {
        contentType: mime,
        upsert: false,
      });
      if (!error) {
        const { data } = sb.storage.from('product-images').getPublicUrl(filename);
        res.status(201).json({ url: data.publicUrl });
        return;
      }
    } catch (err) {
      console.error('Supabase storage upload failed, falling back to local uploads:', err);
    }
  }

  if (process.env.VERCEL) {
    res.status(500).json({ error: 'Image upload failed: create a public Supabase Storage bucket named "product-images".' });
    return;
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload path.' });
    return;
  }
  fs.writeFileSync(resolved, buffer);
  res.status(201).json({ url: `/uploads/${filename}` });
});

// ==========================================
// SEO ROUTES: sitemap.xml & robots.txt
// ==========================================

app.get('/robots.txt', (_req, res) => {
  const baseUrl = (process.env.APP_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /control-panel\nDisallow: /admin.html\nSitemap: ${baseUrl}/sitemap.xml\n`);
});

app.get('/sitemap.xml', async (_req, res) => {
  const baseUrl = (process.env.APP_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
  const [categories, products] = await Promise.all([
    storeRepository.listCategories(false),
    storeRepository.listProducts(false),
  ]);
  const urls = [
    '/',
    '/shop',
    '/about',
    '/contact',
    ...categories.map((c) => `/category/${c.slug}`),
    ...products.map((p) => `/product/${p.slug}`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${baseUrl}${u}</loc></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

app.use('/uploads', express.static(UPLOADS_DIR));

// ==========================================
// VITE DEV MIDDLEWARE OR PRODUCTION DIST
// ==========================================

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled server error:', err);
  if (!res.headersSent) res.status(500).json({ error: 'Internal server error.' });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist', 'index.html'));
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.get('/control-panel', (_req, res) => {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
      res.sendFile(path.join(distDir, 'admin.html'));
    });
    app.get(['/admin', '/admin.html'], (_req, res) => res.status(404).send('Not found'));
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    app.get('/control-panel', (_req, res) => res.redirect(302, '/admin.html'));
    app.get('/admin', (_req, res) => res.status(404).send('Not found'));
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ABHEE PRODUCTS server listening on http://0.0.0.0:${PORT}`);
  });
}

// On Vercel the static files are served by the CDN and this app runs as a serverless function (api/index.js).
if (!process.env.VERCEL) {
  startServer();
}

export default app;
