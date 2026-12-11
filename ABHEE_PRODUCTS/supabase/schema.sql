-- =====================================================================
-- ABHEE PRODUCTS — database schema (v2)
-- Run this whole file once in Supabase → SQL Editor → New query → Run.
-- It is safe to run again: everything is "if not exists" / "or replace".
-- Then run supabase/seed.sql once to load the starter catalogue.
--
-- Security model: the browser NEVER talks to these tables. Only the server
-- (Vercel function) does, using the service-role key. Row Level Security is
-- enabled on every table with no public policies, so the anon key can't read
-- or write anything.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Store settings (single row, id = 'default')
-- ---------------------------------------------------------------------
create table if not exists public.site_settings (
  id text primary key default 'default',
  brand_name text not null default 'ABHEE PRODUCTS',
  logo_url text not null default '/assets/aistudio/logo-01_23ab6ee5.png',
  whatsapp_number text not null default '',
  phone_number text not null default '',
  email text not null default 'abheeproducts@gmail.com',
  business_address text not null default '',
  delivery_charge_lkr numeric(12, 2) not null default 0,
  free_delivery_threshold_lkr numeric(12, 2),
  delivery_note text not null default 'To be confirmed',
  announcement_bar text not null default '',
  hero_headline text not null default '',
  hero_subheadline text not null default '',
  promo_title text not null default '',
  promo_subtitle text not null default '',
  social_facebook text not null default '',
  social_instagram text not null default '',
  social_tiktok text not null default '',
  about_story text not null default '',
  orders_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.site_settings add column if not exists free_delivery_threshold_lkr numeric(12, 2);
alter table public.site_settings add column if not exists orders_enabled boolean not null default true;

-- ---------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sinhala_name text,
  slug text not null unique,
  description text not null default '',
  image_url text not null default '',
  accent_color text not null default '#F99A16',
  tint_bg text not null default '#FEF3C7',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.categories add column if not exists tint_bg text not null default '#FEF3C7';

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
  dish_tags text[] not null default '{}',
  sku text not null unique,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  is_new_arrival boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.products add column if not exists dish_tags text[] not null default '{}';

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

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text not null default '',
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------
create sequence if not exists public.order_number_seq start 1;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  client_request_id text unique,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  delivery_address text not null,
  city text not null,
  district text not null,
  postal_code text,
  delivery_instructions text,
  subtotal_lkr numeric(12, 2) not null check (subtotal_lkr >= 0),
  delivery_charge_lkr numeric(12, 2) not null default 0 check (delivery_charge_lkr >= 0),
  total_lkr numeric(12, 2) not null check (total_lkr >= 0),
  status text not null default 'pending_whatsapp' check (
    status in ('pending_whatsapp', 'confirmed', 'processing', 'packed', 'dispatched', 'delivered', 'cancelled')
  ),
  payment_method text not null default 'Cash on Delivery',
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'refunded')),
  whatsapp_message text not null default '',
  whatsapp_opened_at timestamptz,
  internal_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.orders add column if not exists customer_email text;
alter table public.orders add column if not exists internal_notes text not null default '';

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

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status text,
  to_status text not null,
  note text not null default '',
  changed_by text not null default 'system',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Contact messages
-- ---------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text not null default '',
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Admin accounts, sessions and login throttling
-- ---------------------------------------------------------------------
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null default '',
  password_hash text not null,
  role text not null default 'staff' check (role in ('owner', 'staff')),
  is_active boolean not null default true,
  must_change_password boolean not null default false,
  last_login_at timestamptz,
  password_changed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_sessions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.admin_users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  user_agent text not null default '',
  ip text not null default '',
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.admin_login_attempts (
  id bigserial primary key,
  email text not null,
  ip text not null default '',
  succeeded boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------
create index if not exists idx_products_category_id on public.products(category_id);
create index if not exists idx_product_variants_product_id on public.product_variants(product_id);
create index if not exists idx_product_images_product_id on public.product_images(product_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_order_history_order_id on public.order_status_history(order_id, created_at);
create index if not exists idx_contact_messages_created on public.contact_messages(created_at desc);
create index if not exists idx_admin_sessions_admin on public.admin_sessions(admin_id);
create index if not exists idx_admin_sessions_expires on public.admin_sessions(expires_at);
create index if not exists idx_login_attempts_email on public.admin_login_attempts(email, created_at desc);

-- ---------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['site_settings','categories','products','product_variants','orders','courier_details'] loop
    execute format('drop trigger if exists trg_%1$s_updated on public.%1$s', t);
    execute format('create trigger trg_%1$s_updated before update on public.%1$s for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- place_order: validates stock and prices from the database, creates the
-- order, its items, courier row and history, and deducts stock — all in
-- one transaction, with rows locked so two buyers can't take the last pack.
-- ---------------------------------------------------------------------
create or replace function public.place_order(
  p_client_request_id text,
  p_customer jsonb,
  p_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing uuid;
  v_order_id uuid := gen_random_uuid();
  v_settings public.site_settings%rowtype;
  v_item record;
  v_variant record;
  v_subtotal numeric(12, 2) := 0;
  v_delivery numeric(12, 2) := 0;
  v_number text;
  v_count integer := 0;
begin
  if p_client_request_id is not null and p_client_request_id <> '' then
    select id into v_existing from public.orders where client_request_id = p_client_request_id;
    if v_existing is not null then
      return jsonb_build_object('order_id', v_existing, 'duplicate', true);
    end if;
  end if;

  select * into v_settings from public.site_settings where id = 'default';
  if found and not v_settings.orders_enabled then
    raise exception 'Online orders are paused right now. Please contact us on WhatsApp.' using errcode = 'P0001';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty. Add at least one spice before placing an order.' using errcode = 'P0001';
  end if;

  -- Merge duplicate lines, lock the variant rows in a stable order.
  for v_item in
    select (e->>'variantId')::uuid as variant_id, sum((e->>'quantity')::int) as qty
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if v_item.qty is null or v_item.qty < 1 or v_item.qty > 100 then
      raise exception 'Invalid item quantity requested.' using errcode = 'P0001';
    end if;

    select v.id, v.label, v.price_lkr, v.stock_quantity, v.is_available as v_ok,
           p.id as product_id, p.name as product_name, p.is_available as p_ok
      into v_variant
      from public.product_variants v
      join public.products p on p.id = v.product_id
     where v.id = v_item.variant_id
     for update of v;

    if not found then
      raise exception 'One or more items in your cart are no longer sold. Please refresh your cart.' using errcode = 'P0001';
    end if;
    if not v_variant.v_ok or not v_variant.p_ok then
      raise exception '% (%) is currently unavailable.', v_variant.product_name, v_variant.label using errcode = 'P0001';
    end if;
    if v_variant.stock_quantity < v_item.qty then
      raise exception 'Only % pack(s) of % (%) left in stock.', v_variant.stock_quantity, v_variant.product_name, v_variant.label using errcode = 'P0001';
    end if;

    v_count := v_count + 1;
    v_subtotal := v_subtotal + v_variant.price_lkr * v_item.qty;
  end loop;

  v_delivery := coalesce(v_settings.delivery_charge_lkr, 0);
  if v_settings.free_delivery_threshold_lkr is not null and v_subtotal >= v_settings.free_delivery_threshold_lkr then
    v_delivery := 0;
  end if;

  v_number := 'ABH-' || lpad(nextval('public.order_number_seq')::text, 5, '0');

  insert into public.orders (
    id, order_number, client_request_id, customer_name, customer_phone, customer_email,
    delivery_address, city, district, postal_code, delivery_instructions,
    subtotal_lkr, delivery_charge_lkr, total_lkr
  ) values (
    v_order_id, v_number, nullif(p_client_request_id, ''),
    p_customer->>'customerName', p_customer->>'customerPhone', nullif(p_customer->>'customerEmail', ''),
    p_customer->>'deliveryAddress', p_customer->>'city', p_customer->>'district',
    coalesce(p_customer->>'postalCode', ''), coalesce(p_customer->>'deliveryInstructions', ''),
    v_subtotal, v_delivery, v_subtotal + v_delivery
  );

  insert into public.order_items (order_id, product_id, variant_id, product_name, variant_label, unit_price_lkr, quantity, line_total_lkr)
  select v_order_id, p.id, v.id, p.name, v.label, v.price_lkr, x.qty, v.price_lkr * x.qty
    from (
      select (e->>'variantId')::uuid as variant_id, sum((e->>'quantity')::int) as qty, min(ord) as ord
        from jsonb_array_elements(p_items) with ordinality as t(e, ord)
       group by 1
    ) x
    join public.product_variants v on v.id = x.variant_id
    join public.products p on p.id = v.product_id
   order by x.ord;

  update public.product_variants v
     set stock_quantity = v.stock_quantity - x.qty
    from (
      select (e->>'variantId')::uuid as variant_id, sum((e->>'quantity')::int) as qty
        from jsonb_array_elements(p_items) e group by 1
    ) x
   where v.id = x.variant_id;

  insert into public.courier_details (order_id) values (v_order_id);
  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
  values (v_order_id, null, 'pending_whatsapp', 'Order placed on website', 'customer');

  return jsonb_build_object('order_id', v_order_id, 'duplicate', false);
exception
  when unique_violation then
    -- Two submits of the same cart raced; return the one that won.
    select id into v_existing from public.orders where client_request_id = p_client_request_id;
    if v_existing is not null then
      return jsonb_build_object('order_id', v_existing, 'duplicate', true);
    end if;
    raise;
end;
$$;

-- ---------------------------------------------------------------------
-- set_order_status: changes status, returns stock to the shelf when an
-- order is cancelled (and takes it again if it is re-opened), and logs it.
-- ---------------------------------------------------------------------
create or replace function public.set_order_status(
  p_order_id uuid,
  p_status text,
  p_note text,
  p_changed_by text
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current text;
  v_short record;
begin
  select status into v_current from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;
  if v_current = p_status then
    return;
  end if;

  if p_status = 'cancelled' then
    update public.product_variants v
       set stock_quantity = v.stock_quantity + i.qty
      from (select variant_id, sum(quantity) as qty from public.order_items
             where order_id = p_order_id and variant_id is not null group by 1) i
     where v.id = i.variant_id;
  elsif v_current = 'cancelled' then
    select v.label, i.qty, v.stock_quantity into v_short
      from (select variant_id, sum(quantity) as qty from public.order_items
             where order_id = p_order_id and variant_id is not null group by 1) i
      join public.product_variants v on v.id = i.variant_id
     where v.stock_quantity < i.qty
     limit 1;
    if found then
      raise exception 'Not enough stock to re-open this order (% has % left).', v_short.label, v_short.stock_quantity using errcode = 'P0001';
    end if;
    update public.product_variants v
       set stock_quantity = v.stock_quantity - i.qty
      from (select variant_id, sum(quantity) as qty from public.order_items
             where order_id = p_order_id and variant_id is not null group by 1) i
     where v.id = i.variant_id;
  end if;

  update public.orders set status = p_status where id = p_order_id;
  if p_status = 'delivered' then
    update public.courier_details set delivery_status = 'delivered' where order_id = p_order_id;
  end if;
  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
  values (p_order_id, v_current, p_status, coalesce(p_note, ''), coalesce(p_changed_by, 'admin'));
end;
$$;

-- ---------------------------------------------------------------------
-- save_product: creates or updates a product with its variants and images
-- in one transaction. Variants keep their ids so carts and past orders stay
-- linked; variants removed from the form are deleted.
-- ---------------------------------------------------------------------
create or replace function public.save_product(p jsonb) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := coalesce(nullif(p->>'id', '')::uuid, gen_random_uuid());
  v_keep uuid[];
begin
  insert into public.products (
    id, category_id, name, sinhala_name, slug, short_description, full_description, ingredients,
    storage_instructions, heat_level, dish_tags, sku, is_available, is_featured, is_bestseller,
    is_new_arrival, is_sample
  ) values (
    v_id, (p->>'categoryId')::uuid, p->>'name', coalesce(p->>'sinhalaName', ''), p->>'slug',
    coalesce(p->>'shortDescription', ''), coalesce(p->>'fullDescription', ''), coalesce(p->>'ingredients', ''),
    coalesce(p->>'storageInstructions', ''), coalesce(p->>'heatLevel', 'Mild'),
    coalesce(array(select jsonb_array_elements_text(p->'dishTags')), '{}'),
    p->>'sku', coalesce((p->>'isAvailable')::boolean, true), coalesce((p->>'isFeatured')::boolean, false),
    coalesce((p->>'isBestseller')::boolean, false), coalesce((p->>'isNewArrival')::boolean, false),
    coalesce((p->>'isSample')::boolean, false)
  )
  on conflict (id) do update set
    category_id = excluded.category_id, name = excluded.name, sinhala_name = excluded.sinhala_name,
    slug = excluded.slug, short_description = excluded.short_description, full_description = excluded.full_description,
    ingredients = excluded.ingredients, storage_instructions = excluded.storage_instructions,
    heat_level = excluded.heat_level, dish_tags = excluded.dish_tags, sku = excluded.sku,
    is_available = excluded.is_available, is_featured = excluded.is_featured, is_bestseller = excluded.is_bestseller,
    is_new_arrival = excluded.is_new_arrival, is_sample = excluded.is_sample;

  -- Variants
  select coalesce(array_agg((e->>'id')::uuid), '{}') into v_keep
    from jsonb_array_elements(p->'variants') e where coalesce(e->>'id', '') <> '';
  delete from public.product_variants where product_id = v_id and not (id = any(v_keep));

  insert into public.product_variants (id, product_id, label, weight_grams, price_lkr, compare_at_price_lkr, sku, stock_quantity, is_available, sort_order)
  select coalesce(nullif(e->>'id', '')::uuid, gen_random_uuid()), v_id, e->>'label', (e->>'weightGrams')::int,
         (e->>'priceLkr')::numeric, nullif(e->>'compareAtPriceLkr', '')::numeric, e->>'sku',
         (e->>'stockQuantity')::int, coalesce((e->>'isAvailable')::boolean, true), ord::int
    from jsonb_array_elements(p->'variants') with ordinality as t(e, ord)
  on conflict (id) do update set
    label = excluded.label, weight_grams = excluded.weight_grams, price_lkr = excluded.price_lkr,
    compare_at_price_lkr = excluded.compare_at_price_lkr, sku = excluded.sku,
    stock_quantity = excluded.stock_quantity, is_available = excluded.is_available, sort_order = excluded.sort_order
  where public.product_variants.product_id = v_id;

  -- Images (simple replace; they carry no history)
  delete from public.product_images where product_id = v_id;
  insert into public.product_images (product_id, image_url, alt_text, sort_order, is_primary)
  select v_id, e->>'imageUrl', coalesce(nullif(e->>'altText', ''), p->>'name'), ord::int, ord = 1
    from jsonb_array_elements(p->'images') with ordinality as t(e, ord);

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Lock everything down: no access for browser roles.
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['site_settings','categories','products','product_variants','product_images','orders',
                           'order_items','courier_details','order_status_history','contact_messages',
                           'admin_users','admin_sessions','admin_login_attempts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

revoke all on function public.place_order(text, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.set_order_status(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.save_product(jsonb) from public, anon, authenticated;
grant execute on function public.place_order(text, jsonb, jsonb) to service_role;
grant execute on function public.set_order_status(uuid, text, text, text) to service_role;
grant execute on function public.save_product(jsonb) to service_role;
grant usage, select on sequence public.order_number_seq to service_role;

insert into public.site_settings (id) values ('default') on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Public bucket for product photos uploaded from the admin panel.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;
