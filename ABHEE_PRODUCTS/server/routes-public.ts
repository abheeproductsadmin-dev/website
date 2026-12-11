import { Router } from 'express';
import { z } from 'zod';
import { validateCheckoutInput } from '../src/lib/whatsapp';
import { getProductBySlug, getSettings, listCategories, listProducts } from './catalog';
import { isDbConfigured, query } from './db';
import { sendContactEmail, sendNewOrderEmail } from './email';
import { ah, HttpError, parseBody, rateLimit } from './http';
import { markWhatsappOpened, placeOrder } from './orders';

export const publicRouter = Router();

publicRouter.get('/health', ah(async (_req, res) => {
  let db = 'not_configured';
  if (isDbConfigured()) {
    try {
      await query('select 1');
      db = 'ok';
    } catch {
      db = 'error';
    }
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: db !== 'error', database: db });
}));

publicRouter.get('/bootstrap', ah(async (_req, res) => {
  const [settings, categories, products] = await Promise.all([
    getSettings(),
    listCategories(false),
    listProducts({ admin: false }),
  ]);
  // Short CDN cache so a busy storefront doesn't hit the database on every page view.
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=300');
  res.json({ settings, categories, products, demoMode: !isDbConfigured() });
}));

publicRouter.get('/products/:slug', ah(async (req, res) => {
  const product = await getProductBySlug(req.params.slug);
  if (!product) throw new HttpError(404, 'Product not found.');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=300');
  res.json({ product });
}));

const phone = z
  .string()
  .trim()
  .min(9, 'Enter a valid mobile number.')
  .max(20)
  .refine((v) => /^[+\d\s()-]+$/.test(v) && v.replace(/\D/g, '').length >= 9, 'Enter a valid mobile number.');

const orderSchema = z.object({
  clientRequestId: z.string().trim().min(8).max(120).optional(),
  customerName: z.string().trim().min(2, 'Enter your full name.').max(120),
  customerPhone: phone,
  customerEmail: z.string().trim().email('Enter a valid email or leave it empty.').max(160).optional().or(z.literal('')),
  deliveryAddress: z.string().trim().min(5, 'Enter your full delivery address.').max(300),
  city: z.string().trim().min(2, 'Enter your city.').max(80),
  district: z.string().trim().min(2, 'Select your district.').max(80),
  postalCode: z.string().trim().max(20).optional().default(''),
  deliveryInstructions: z.string().trim().max(400).optional().default(''),
  website: z.string().max(0).optional(), // honeypot: real people never fill this hidden field
  items: z
    .array(z.object({ variantId: z.string().uuid('Your cart is out of date. Please refresh the page.'), quantity: z.number().int().min(1).max(100) }))
    .min(1, 'Your cart is empty.')
    .max(50),
});

publicRouter.post('/orders', rateLimit('orders', 10, 60_000), ah(async (req, res) => {
  if (!isDbConfigured()) throw new HttpError(503, 'Online ordering is not available yet. Please order on WhatsApp.');
  const data = parseBody(orderSchema, req.body, 'Please check your delivery details.');
  const check = validateCheckoutInput(data);
  if (!check.valid) throw new HttpError(400, 'Please check your delivery details.', { fieldErrors: check.errors });

  const { order, duplicate } = await placeOrder(data);
  if (!duplicate) await sendNewOrderEmail(order);
  // Never send internal fields back to the shopper.
  const { internalNotes: _n, ...publicOrder } = order;
  res.status(duplicate ? 200 : 201).json({ order: publicOrder });
}));

publicRouter.post('/orders/:id/whatsapp-opened', rateLimit('wa-open', 20, 60_000), ah(async (req, res) => {
  const body = parseBody(z.object({ orderNumber: z.string().max(20) }), req.body);
  if (isDbConfigured() && z.string().uuid().safeParse(req.params.id).success) {
    await markWhatsappOpened(req.params.id, body.orderNumber);
  }
  res.json({ ok: true });
}));

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(120),
  phone,
  email: z.string().trim().email('Enter a valid email.').max(160).optional().or(z.literal('')),
  message: z.string().trim().min(5, 'Write a short message.').max(1500),
  website: z.string().max(0).optional(),
});

publicRouter.post('/contact', rateLimit('contact', 5, 60_000), ah(async (req, res) => {
  if (!isDbConfigured()) throw new HttpError(503, 'The contact form is not available yet. Please call or WhatsApp us.');
  const data = parseBody(contactSchema, req.body, 'Please complete all required fields.');
  const [row] = await query(
    `insert into contact_messages (name, phone, email, message) values ($1, $2, $3, $4) returning id, created_at`,
    [data.name, data.phone, data.email || '', data.message]
  );
  await sendContactEmail({ name: data.name, phone: data.phone, email: data.email || '', message: data.message });
  res.status(201).json({ ok: true, id: row.id });
}));
