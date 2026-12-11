-- ABHEE PRODUCTS — Sample Seed Data for Supabase
-- Note: All prices and product descriptions below are clearly marked sample data.
-- Edit or replace them anytime from the Admin Dashboard (/admin).

insert into public.site_settings (
  id, brand_name, logo_url, whatsapp_number, phone_number, email, business_address,
  delivery_charge_lkr, delivery_note, announcement_bar, hero_headline, hero_subheadline,
  promo_title, promo_subtitle, about_story
) values (
  'default',
  'ABHEE PRODUCTS',
  '/assets/aistudio/logo-01_23ab6ee5.png',
  '94770062303',
  '077 006 2303',
  'hello@abheeproducts.lk',
  'No.72, Sri Rathanapala Mawatha, Waliweriya, Matara.',
  0,
  'To be confirmed',
  'FRESHLY GROUND SRI LANKAN SPICES · ORDER DIRECT VIA WHATSAPP · ISLANDWIDE COURIER DELIVERY · CASH ON DELIVERY',
  'REAL SPICE. BOLD FLAVOUR.',
  'Authentic Sri Lankan curry powders, fiery chillies, golden turmeric, and whole Ceylon spices—packed fresh for every meal.',
  'Ceylon Kitchen Essentials Pack',
  'Sample promotional highlight — customise offers, featured products, and pricing directly from your Admin Dashboard.',
  'Replace this editable placeholder with the official story of ABHEE PRODUCTS via the Admin Dashboard.'
) on conflict (id) do nothing;

insert into public.categories (name, sinhala_name, slug, description, image_url, accent_color, sort_order) values
  ('Curry Powders', 'තුනපහ කුඩු', 'curry-powders', 'Roasted & unroasted traditional Sri Lankan curry blends.', '/src/assets/images/cat_curry_powders_1796998319375.jpg', '#1D4ED8', 1),
  ('Chilli Powders', 'මිරිස් කුඩු', 'chilli-powders', 'Sun-dried red chilli powders and crushed chilli flakes.', '/src/assets/images/cat_chilli_turmeric_1796998304231.jpg', '#CF0F0F', 2),
  ('Turmeric', 'කහ කුඩු', 'turmeric', 'Bright golden, aromatic Sri Lankan turmeric powder.', '/src/assets/images/cat_chilli_turmeric_1796998304231.jpg', '#F99A16', 3),
  ('Whole Spices', 'සම්පූර්ණ කුළුබඩු', 'whole-spices', 'Ceylon cinnamon quills, black pepper, cardamom & cloves.', '/src/assets/images/cat_whole_spices_1796998304665.jpg', '#0F766E', 4),
  ('Spice Blends', 'කුළුබඩු මිශ්‍රණ', 'spice-blends', 'Signature meat, fish, and biryani masala mixes.', '/src/assets/images/dish_srilankan_curry_1796998319099.jpg', '#EA580C', 5),
  ('Special Products', 'විශේෂ නිෂ්පාදන', 'special-products', 'Seasonal harvests and pantry gift collections.', '/src/assets/images/story_spice_craft_1796998321603.jpg', '#991B1B', 6)
on conflict (slug) do nothing;
