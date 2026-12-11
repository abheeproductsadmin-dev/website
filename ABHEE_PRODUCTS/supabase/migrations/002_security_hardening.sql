-- ABHEE PRODUCTS security hardening. Apply after 001_initial_schema.sql.
-- Prevent search_path manipulation when RLS policies call the privileged helper.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Ensure browser roles cannot read/write private operational tables. The server uses
-- the service-role key and must never expose it to the browser.
revoke all on public.orders from anon, authenticated;
revoke all on public.order_items from anon, authenticated;
revoke all on public.courier_details from anon, authenticated;

-- Public catalogue access remains read-only through the existing RLS policies.
revoke insert, update, delete on public.categories from anon, authenticated;
revoke insert, update, delete on public.products from anon, authenticated;
revoke insert, update, delete on public.product_variants from anon, authenticated;
revoke insert, update, delete on public.product_images from anon, authenticated;
revoke insert, update, delete on public.site_settings from anon, authenticated;
