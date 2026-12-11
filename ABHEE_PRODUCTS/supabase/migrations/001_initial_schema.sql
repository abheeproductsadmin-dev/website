-- ABHEE PRODUCTS — Initial Supabase PostgreSQL Schema
-- Run this migration in your Supabase SQL Editor to create all 9 tables, indexes, and RLS policies.

create extension if not exists "pgcrypto";

-- 1. profiles (linked to auth.users for admin role verification)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sinhala_name text,
  slug text not null unique,
  description text not null default '',
  image_url text not null default '',
  accent_color text not null default '#F99A16',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null,
  sinhala_name text,
  slug text not null unique,
  short_description text not null default '',
  full_description text not null default '',
  ingredients text not null default '',
  storage_instructions text not null default '',
  heat_level text not null default 'Mild' check (heat_level in ('None', 'Mild', 'Medium', 'Hot', 'Extra Hot')),
  sku text not null unique,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  is_new_arrival boolean not null default false,
  is_sample boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. product_variants
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  label text not null,
  weight_grams integer not null check (weight_grams > 0),
  price_lkr numeric(12, 2) not null check (price_lkr >= 0),
  compare_at_price_lkr numeric(12, 2),
  sku text not null unique,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. product_images
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text not null default '',
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

-- 6. orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  client_request_id text unique,
  customer_name text not null,
  customer_phone text not null,
  delivery_address text not null,
  city text not null,
  district text not null,
  postal_code text,
  delivery_instructions text,
  subtotal_lkr numeric(12, 2) not null check (subtotal_lkr >= 0),
  delivery_charge_lkr numeric(12, 2) not null default 0 check (delivery_charge_lkr >= 0),
  total_lkr numeric(12, 2) not null check (total_lkr >= 0),
  status text not null default 'pending_whatsapp' check (
    status in (
      'pending_whatsapp',
      'confirmed',
      'processing',
      'packed',
      'dispatched',
      'delivered',
      'cancelled'
    )
  ),
  payment_method text not null default 'Cash on Delivery',
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'refunded')),
  whatsapp_message text not null default '',
  whatsapp_opened_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. order_items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_label text not null,
  unit_price_lkr numeric(12, 2) not null check (unit_price_lkr >= 0),
  quantity integer not null check (quantity > 0),
  line_total_lkr numeric(12, 2) not null check (line_total_lkr >= 0),
  created_at timestamptz not null default now()
);

-- 8. site_settings (single-row configuration table)
create table if not exists public.site_settings (
  id text primary key default 'default',
  brand_name text not null default 'ABHEE PRODUCTS',
  logo_url text not null default '/assets/aistudio/logo-01_23ab6ee5.png',
  whatsapp_number text not null default '',
  phone_number text not null default '',
  email text not null default '',
  business_address text not null default '',
  delivery_charge_lkr numeric(12, 2) not null default 0,
  delivery_note text not null default 'To be confirmed',
  announcement_bar text not null default 'FRESHLY GROUND SRI LANKAN SPICES · ORDER DIRECT VIA WHATSAPP · ISLANDWIDE COURIER DELIVERY',
  hero_headline text not null default 'REAL SPICE. BOLD FLAVOUR.',
  hero_subheadline text not null default 'Authentic Sri Lankan curry powders, fiery chillies, and aromatic whole spices packed fresh for your kitchen.',
  promo_title text not null default 'Stock your spice rack for less.',
  promo_subtitle text not null default 'Sample promotional bundle — update pricing and campaign details anytime in the Admin Dashboard.',
  social_facebook text not null default '',
  social_instagram text not null default '',
  social_tiktok text not null default '',
  about_story text not null default '',
  updated_at timestamptz not null default now()
);

-- 9. courier_details
create table if not exists public.courier_details (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  courier_company text not null default '',
  tracking_number text not null default '',
  dispatch_date text,
  delivery_status text not null default 'awaiting_dispatch' check (
    delivery_status in ('awaiting_dispatch', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'returned')
  ),
  delivery_notes text not null default '',
  updated_at timestamptz not null default now()
);

-- Indexes for performance
create index if not exists idx_products_category_id on public.products(category_id);
create index if not exists idx_products_slug on public.products(slug);
create index if not exists idx_product_variants_product_id on public.product_variants(product_id);
create index if not exists idx_product_images_product_id on public.product_images(product_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_order_items_order_id on public.order_items(order_id);

-- Automatic updated_at trigger
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists trg_categories_updated on public.categories;
create trigger trg_categories_updated before update on public.categories for each row execute function public.set_updated_at();
drop trigger if exists trg_products_updated on public.products;
create trigger trg_products_updated before update on public.products for each row execute function public.set_updated_at();
drop trigger if exists trg_variants_updated on public.product_variants;
create trigger trg_variants_updated before update on public.product_variants for each row execute function public.set_updated_at();
drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated before update on public.orders for each row execute function public.set_updated_at();
drop trigger if exists trg_settings_updated on public.site_settings;
create trigger trg_settings_updated before update on public.site_settings for each row execute function public.set_updated_at();
drop trigger if exists trg_courier_updated on public.courier_details;
create trigger trg_courier_updated before update on public.courier_details for each row execute function public.set_updated_at();

-- Helper function for RLS admin check
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$ language sql security definer stable;

-- Enable Row Level Security on all tables
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.site_settings enable row level security;
alter table public.courier_details enable row level security;

-- Public catalogue read policies
create policy "Public read active categories" on public.categories for select using (is_active = true or public.is_admin());
create policy "Public read available products" on public.products for select using (is_available = true or public.is_admin());
create policy "Public read variants" on public.product_variants for select using (is_available = true or public.is_admin());
create policy "Public read product images" on public.product_images for select using (true);
create policy "Public read site settings" on public.site_settings for select using (true);

-- Profiles: users read own profile; admins manage all
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "Admins manage profiles" on public.profiles for all using (public.is_admin());

-- Admin write policies for catalogue & settings
create policy "Admins manage categories" on public.categories for all using (public.is_admin());
create policy "Admins manage products" on public.products for all using (public.is_admin());
create policy "Admins manage variants" on public.product_variants for all using (public.is_admin());
create policy "Admins manage images" on public.product_images for all using (public.is_admin());
create policy "Admins manage settings" on public.site_settings for all using (public.is_admin());

-- Orders, order_items & courier_details: NEVER expose publicly; server creates guest orders via service role; admins manage
create policy "Admins manage orders" on public.orders for all using (public.is_admin());
create policy "Admins manage order_items" on public.order_items for all using (public.is_admin());
create policy "Admins manage courier_details" on public.courier_details for all using (public.is_admin());
