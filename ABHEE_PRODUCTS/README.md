# ABHEE PRODUCTS: online spice store

The storefront is a React app. The server is an Express API that runs as a Vercel serverless function. Data is stored in a Supabase Postgres database.
  
- **Shop:** `/`
- **Admin panel:** `/control-panel` (`/admin` redirects there)

## What's inside

| Area | How it works |
| --- | --- |
| Orders | Each order is created inside a single database transaction. Prices come from the database, never from the browser. Stock is locked and deducted in the same step, so two people can't buy the last pack. Pressing submit twice can't create two orders. Order numbers run in sequence: ABH-00001, ABH-00002, and so on. |
| WhatsApp | After an order is saved, the customer gets a WhatsApp message to send, already filled in. The admin panel shows whether they opened it. |
| Delivery | Set a flat delivery charge, a free-delivery threshold, or "to be confirmed". |
| Cancel / re-open | Cancelling an order puts its stock back. Re-opening an order checks stock first. Every change is written to the order's history. |
| Admin accounts | Each person signs in with their own email and password. Owners can do everything. Staff can work on orders, products and messages. |
| Admin security | Passwords are hashed with scrypt. Sessions use HttpOnly SameSite=Strict cookies and are stored server-side, so they can be signed out. Cross-site requests are blocked. Sign-in locks for 15 minutes after repeated failed attempts. Temporary passwords must be changed at first sign-in. |
| Admin panel | Dashboard (sales, low stock, latest orders), orders (search, filters, CSV export, status, courier, payment, private notes, print), products (sizes, prices, stock, several photos), categories, contact messages, store settings, team, and your account (password, signed-in devices). |
| Emails | Optional. With Resend set up, every new order and contact message is emailed to `abheeproducts@gmail.com`. |
| Database security | Row Level Security is on for every table, with no public access. Only the server can read or write, using its own credentials. |

## Set up (about 20 minutes)

### 1. Create the database (Supabase, free plan is fine)

1. Go to https://supabase.com → **New project**. Pick a region close to Sri Lanka (e.g. Mumbai), and save the database password somewhere safe.
2. Open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql), and press **Run**.
3. Open a new query, paste all of [`supabase/seed.sql`](supabase/seed.sql), and press **Run**. This loads the starter categories and products. You can edit them later in the admin panel.

### 2. Add environment variables in Vercel

In Vercel, go to **Project → Settings → Environment Variables** and add the variables listed in [`.env.example`](.env.example). At minimum:

| Variable | Where to find it |
| --- | --- |
| `DATABASE_URL` | Supabase → **Connect** → *Transaction pooler* → URI (port 6543), with your password filled in |
| `ADMIN_EMAIL` | `abheeproducts@gmail.com` |
| `ADMIN_PASSWORD` | A temporary password, used only for the first sign-in |
| `SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` key |
| `RESEND_API_KEY` | Optional, from https://resend.com, for order emails |
| `APP_URL` | `https://abheeproducts.vercel.app` |

### 3. Deploy

Push the code to your GitHub repo, or redeploy in Vercel. If Vercel's **Root Directory** setting points to `ABHEE_PRODUCTS`, leave it as it is.

### 4. First sign-in

1. Open `https://abheeproducts.vercel.app/control-panel`.
2. Sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
3. Choose your own password when asked.
4. Check **Store settings**, especially the WhatsApp number and delivery charge, then go through **Products** and replace the sample prices and text.
5. Optional: remove `ADMIN_PASSWORD` from Vercel. It is never used again.

To add staff, go to **Team → Add person**. They get a temporary password, which you pass to them privately.

**Forgot the owner password?** Another owner can reset it from **Team**. If you are the only owner, open Supabase → Table Editor → `admin_users`, delete your row, and sign in again with `ADMIN_EMAIL` and `ADMIN_PASSWORD`. That works only when no admin accounts exist.

## Check that it works

- `https://abheeproducts.vercel.app/api/health` should show `{"ok":true,"database":"ok"}`.
- Place a test order in the shop, then find it under **Orders**. Cancel it to put the stock back.

## Run on your computer

```bash
npm install
cp .env.example .env     # fill in DATABASE_URL etc.
npm run dev              # http://localhost:3000 and http://localhost:3000/control-panel
npm test                 # unit tests
npm run lint             # type check
```

Without `DATABASE_URL`, the shop shows the starter catalogue in read-only demo mode. Ordering and the admin panel are switched off until a database is connected.

## Project layout

```
server.ts                 Express app (API + local dev server)
server/                   API: db.ts, auth.ts, catalog.ts, orders.ts, email.ts, routes-*.ts
supabase/schema.sql       Tables, order/stock functions, security, photo bucket
supabase/seed.sql         Starter catalogue
src/                      Storefront (unchanged look)
src/admin/                Admin panel (React, /control-panel)
api/index.js              Built by `npm run build`; Vercel runs it as the API function
```
