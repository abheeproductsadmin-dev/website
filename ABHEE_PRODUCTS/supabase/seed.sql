-- ABHEE PRODUCTS — starter data. Run once AFTER supabase/schema.sql.
-- Safe to re-run: existing rows are left untouched (on conflict do nothing).
-- Product prices and descriptions are samples; edit them in the admin panel.

update public.site_settings set
  brand_name = 'ABHEE PRODUCTS', logo_url = '/assets/aistudio/logo-01_23ab6ee5.png', whatsapp_number = '94770062303',
  phone_number = '077 006 2303', email = 'abheeproducts@gmail.com', business_address = 'No.72, Sri Rathanapala Mawatha, Waliweriya, Matara.',
  delivery_charge_lkr = 0, delivery_note = 'To be confirmed',
  announcement_bar = 'FRESHLY GROUND SRI LANKAN SPICES · ORDER DIRECT VIA WHATSAPP · ISLANDWIDE COURIER DELIVERY · CASH ON DELIVERY AVAILABLE', hero_headline = 'REAL SPICE. BOLD FLAVOUR.',
  hero_subheadline = 'Authentic Sri Lankan curry powders, sun-dried chillies, golden turmeric, and whole Ceylon spices—packed fresh for every family kitchen.', promo_title = 'Stock your spice rack. Cook boldly every day.', promo_subtitle = 'Sample featured bundle — customise pricing, discounts, and featured spice blends directly from the Admin Dashboard.',
  social_facebook = '', social_instagram = '', social_tiktok = '', about_story = 'This is an editable brand story placeholder for ABHEE PRODUCTS. Update this section in the Admin Dashboard with your founding journey, sourcing regions, and preparation craft once ready.'
where id = 'default' and brand_name = 'ABHEE PRODUCTS' and whatsapp_number = '';

update public.site_settings set email = 'abheeproducts@gmail.com'
where id = 'default' and email in ('', 'hello@abheeproducts.lk');

insert into public.categories (id, name, sinhala_name, slug, description, image_url, accent_color, tint_bg, sort_order, is_active) values
  ('17387e54-cae5-5a48-a51d-bbaf3c57c9cb', 'Curry Powders', 'තුනපහ කුඩු', 'curry-powders', 'Slow-roasted dark & aromatic unroasted Sri Lankan curry blends.', '/src/assets/images/cat_curry_powders_1796998319375.jpg', '#1D4ED8', '#DBEAFE', 1, true),
  ('f6c31ccc-8c5d-5a83-ae2b-7c49bb950c8d', 'Chilli Powders', 'මිරිස් කුඩු', 'chilli-powders', 'Vibrant red chilli powder and coarse crushed chilli flakes.', '/src/assets/images/cat_chilli_turmeric_1796998304231.jpg', '#CF0F0F', '#FEE2E2', 2, true),
  ('cca68bc2-7038-5cce-a6a8-13118870f596', 'Turmeric', 'කහ කුඩු', 'turmeric', 'Pure golden Sri Lankan turmeric milled for colour and aroma.', '/src/assets/images/cat_chilli_turmeric_1796998304231.jpg', '#D97706', '#FEF3C7', 3, true),
  ('17ed9a0a-9964-5ab9-a699-f88e6c75bab2', 'Whole Spices', 'සම්පූර්ණ කුළුබඩු', 'whole-spices', 'Ceylon cinnamon quills, black peppercorns, cardamom & cloves.', '/src/assets/images/cat_whole_spices_1796998304665.jpg', '#0F766E', '#CCFBF1', 4, true),
  ('e35e5ab5-3b26-5e2a-ac83-2e24594602e6', 'Spice Blends', 'කුළුබඩු මිශ්‍රණ', 'spice-blends', 'House-crafted meat curry, Jaffna & biriyani seasoning mixes.', '/src/assets/images/dish_srilankan_curry_1796998319099.jpg', '#EA580C', '#FFEDD5', 5, true),
  ('b9e38401-dfed-592e-afb3-e6a1ff6b0229', 'Special Products', 'විශේෂ නිෂ්පාදන', 'special-products', 'Kitchen starter bundles and pantry essentials.', '/src/assets/images/story_spice_craft_1796998321603.jpg', '#7C2D12', '#FDE68A', 6, true)
on conflict do nothing;

insert into public.products (id, category_id, name, sinhala_name, slug, short_description, full_description, ingredients, storage_instructions, heat_level, dish_tags, sku, is_available, is_featured, is_bestseller, is_new_arrival, is_sample)
select '6e94fd74-3e43-5e42-af97-773565a402ba', c.id, 'Roasted Curry Powder', 'බැදපු තුනපහ කුඩු', 'roasted-curry-powder', 'Deep, nutty dark-roasted Sri Lankan curry blend crafted for rich meat and seafood curries.', 'Sample product entry. Slow-roasted coriander, cumin, fennel, Ceylon cinnamon, curry leaves, and whole black pepper ground to an aromatic dark blend that gives traditional Sri Lankan chicken, beef, and pork curries their unmistakable depth.', 'Coriander seeds, cumin seeds, fennel seeds, Ceylon cinnamon, cloves, cardamom, curry leaves, black pepper, fenugreek.', 'Store in a cool, dry place away from direct sunlight. Reseal tightly after every use.', 'Medium', array['Chicken Curry','Black Pork Curry','Fish Ambul Thiyal']::text[], 'ABH-RCP', true, true, true, false, true
from public.categories c where c.slug = 'curry-powders'
on conflict do nothing;
insert into public.product_variants (id, product_id, label, weight_grams, price_lkr, compare_at_price_lkr, sku, stock_quantity, is_available, sort_order) values
  ('19651a0b-034c-5d16-a8ed-4120468fb948', '6e94fd74-3e43-5e42-af97-773565a402ba', '50 g', 50, 150, null, 'ABH-RCP-50G', 45, true, 1),
  ('eb2bdccf-08ae-5e8c-acdb-b7e63515f1c6', '6e94fd74-3e43-5e42-af97-773565a402ba', '100 g', 100, 280, null, 'ABH-RCP-100G', 41, true, 2),
  ('ab40379b-122a-51e6-a54d-f2caaef19622', '6e94fd74-3e43-5e42-af97-773565a402ba', '250 g', 250, 650, 728, 'ABH-RCP-250G', 37, true, 3),
  ('df8ba22b-be81-54c8-a859-a410cf868d28', '6e94fd74-3e43-5e42-af97-773565a402ba', '500 g', 500, 1200, 1344, 'ABH-RCP-500G', 33, true, 4)
on conflict do nothing;
insert into public.product_images (id, product_id, image_url, alt_text, sort_order, is_primary) values
  ('f46b090b-2d92-519f-ab5a-88bfaa916d12', '6e94fd74-3e43-5e42-af97-773565a402ba', '/src/assets/images/cat_curry_powders_1796998319375.jpg', 'ABHEE Roasted Curry Powder in stoneware bowl with whole spices', 1, true),
  ('92364d7c-5e2f-523a-acf2-95c11005262c', '6e94fd74-3e43-5e42-af97-773565a402ba', '/src/assets/images/dish_srilankan_curry_1796998319099.jpg', 'Sri Lankan curry dish cooked with ABHEE Roasted Curry Powder', 2, false)
on conflict do nothing;

insert into public.products (id, category_id, name, sinhala_name, slug, short_description, full_description, ingredients, storage_instructions, heat_level, dish_tags, sku, is_available, is_featured, is_bestseller, is_new_arrival, is_sample)
select '56558f2e-81ca-5595-a71e-1dd81e190d77', c.id, 'Unroasted Curry Powder', 'අමු තුනපහ කුඩු', 'unroasted-curry-powder', 'Fragrant everyday golden curry powder ideal for creamy dhal, vegetable, and coconut milk curries.', 'Sample product entry. Freshly cleaned and milled unroasted Sri Lankan spices delivering bright, comforting aroma for everyday lentil, potato, jackfruit, and coconut-milk vegetable curries.', 'Coriander seeds, cumin seeds, fennel seeds, fenugreek, curry leaves, rampe (pandan), cinnamon.', 'Keep in an airtight jar in a cool, dry cupboard. Use a dry spoon.', 'Mild', array['Dhal & Tempering','Vegetable Curries']::text[], 'ABH-UCP', true, true, false, false, true
from public.categories c where c.slug = 'curry-powders'
on conflict do nothing;
insert into public.product_variants (id, product_id, label, weight_grams, price_lkr, compare_at_price_lkr, sku, stock_quantity, is_available, sort_order) values
  ('aa953194-6dc3-5e04-acd9-1f925a864f6d', '56558f2e-81ca-5595-a71e-1dd81e190d77', '50 g', 50, 140, null, 'ABH-UCP-50G', 50, true, 1),
  ('f7a962ba-b672-53f8-a257-d643b0e895ac', '56558f2e-81ca-5595-a71e-1dd81e190d77', '100 g', 100, 260, null, 'ABH-UCP-100G', 46, true, 2),
  ('6f31a3dc-6d74-542d-aa16-3558122410fc', '56558f2e-81ca-5595-a71e-1dd81e190d77', '250 g', 250, 610, 683, 'ABH-UCP-250G', 42, true, 3),
  ('8a1fb90e-1f61-508e-afc9-1af4914a0e80', '56558f2e-81ca-5595-a71e-1dd81e190d77', '500 g', 500, 1150, 1288, 'ABH-UCP-500G', 38, true, 4)
on conflict do nothing;
insert into public.product_images (id, product_id, image_url, alt_text, sort_order, is_primary) values
  ('8fb722e0-0ea9-5600-a614-b12210e27f6d', '56558f2e-81ca-5595-a71e-1dd81e190d77', '/src/assets/images/dish_srilankan_curry_1796998319099.jpg', 'Sri Lankan dhal and curry prepared with ABHEE Unroasted Curry Powder', 1, true),
  ('ee2ed5fa-6467-55b2-a35e-216211b8b63f', '56558f2e-81ca-5595-a71e-1dd81e190d77', '/src/assets/images/cat_curry_powders_1796998319375.jpg', 'ABHEE Unroasted Curry Powder with fresh coriander and cumin seeds', 2, false)
on conflict do nothing;

insert into public.products (id, category_id, name, sinhala_name, slug, short_description, full_description, ingredients, storage_instructions, heat_level, dish_tags, sku, is_available, is_featured, is_bestseller, is_new_arrival, is_sample)
select '3682516b-0548-57b5-af9a-83c03c86df5b', c.id, 'Fiery Red Chilli Powder', 'මිරිස් කුඩු', 'fiery-red-chilli-powder', 'Naturally vibrant, sun-dried red chillies ground for clean heat and rich crimson colour.', 'Sample product entry. Carefully cleaned and stemmed sun-dried red chillies ground finely for bold Sri Lankan spice heat and rich red gravy colour with no added artificial colouring.', '100% sun-dried red chillies.', 'Seal tightly after opening and store away from heat and moisture.', 'Hot', array['Chicken Curry','Pol Sambol','Devilled Dishes']::text[], 'ABH-RCPW', true, true, true, false, true
from public.categories c where c.slug = 'chilli-powders'
on conflict do nothing;
insert into public.product_variants (id, product_id, label, weight_grams, price_lkr, compare_at_price_lkr, sku, stock_quantity, is_available, sort_order) values
  ('6dc15f98-a9e8-5969-a6c1-4166854d5d47', '3682516b-0548-57b5-af9a-83c03c86df5b', '50 g', 50, 170, null, 'ABH-RCPW-50G', 38, true, 1),
  ('9588896c-7f8f-5c42-a862-758d14dd9aa0', '3682516b-0548-57b5-af9a-83c03c86df5b', '100 g', 100, 320, null, 'ABH-RCPW-100G', 34, true, 2),
  ('71b418c1-3d31-545f-a660-b1bcb5339dcf', '3682516b-0548-57b5-af9a-83c03c86df5b', '250 g', 250, 740, 829, 'ABH-RCPW-250G', 30, true, 3),
  ('d7ce0e93-1edd-5dac-ae14-4d9fef46d005', '3682516b-0548-57b5-af9a-83c03c86df5b', '500 g', 500, 1420, 1590, 'ABH-RCPW-500G', 26, true, 4)
on conflict do nothing;
insert into public.product_images (id, product_id, image_url, alt_text, sort_order, is_primary) values
  ('3b5a14d4-dd88-5f52-a406-ca33b1c45897', '3682516b-0548-57b5-af9a-83c03c86df5b', '/src/assets/images/cat_chilli_turmeric_1796998304231.jpg', 'ABHEE Fiery Red Chilli Powder with whole dried red chillies', 1, true),
  ('50ec59db-a152-5574-a531-b27981186634', '3682516b-0548-57b5-af9a-83c03c86df5b', '/src/assets/images/dish_srilankan_curry_1796998319099.jpg', 'Spicy Sri Lankan red curry prepared with ABHEE Chilli Powder', 2, false)
on conflict do nothing;

insert into public.products (id, category_id, name, sinhala_name, slug, short_description, full_description, ingredients, storage_instructions, heat_level, dish_tags, sku, is_available, is_featured, is_bestseller, is_new_arrival, is_sample)
select '69dbc01a-e9bd-5cf3-a4c2-1439292f76f9', c.id, 'Crushed Chilli Flakes', 'කෑලි මිරිස්', 'crushed-chilli-flakes', 'Coarse, aromatic red chilli flakes essential for pol sambol, kottu, and devilled dishes.', 'Sample product entry. Crisp, coarsely crushed sun-dried red chillies with balanced seed-to-flake ratio—delivering smoky punch to devilled chicken, katta sambol, and tempered dhal.', '100% coarsely crushed sun-dried red chillies.', 'Store airtight in a cool, dry place.', 'Hot', array['Pol Sambol','Devilled Dishes','Dhal & Tempering']::text[], 'ABH-CCF', true, false, false, true, true
from public.categories c where c.slug = 'chilli-powders'
on conflict do nothing;
insert into public.product_variants (id, product_id, label, weight_grams, price_lkr, compare_at_price_lkr, sku, stock_quantity, is_available, sort_order) values
  ('48b3087e-5fe4-5943-acac-65938dccaec8', '69dbc01a-e9bd-5cf3-a4c2-1439292f76f9', '50 g', 50, 165, null, 'ABH-CCF-50G', 30, true, 1),
  ('24fa7305-a2c9-5348-adac-3ad74c819ece', '69dbc01a-e9bd-5cf3-a4c2-1439292f76f9', '100 g', 100, 310, null, 'ABH-CCF-100G', 26, true, 2),
  ('893d610e-fd6c-58c1-a5a5-1426cac86836', '69dbc01a-e9bd-5cf3-a4c2-1439292f76f9', '250 g', 250, 720, 806, 'ABH-CCF-250G', 22, true, 3),
  ('ea72a020-14d8-5041-a98d-78a3af66a0c5', '69dbc01a-e9bd-5cf3-a4c2-1439292f76f9', '500 g', 500, 1380, 1546, 'ABH-CCF-500G', 18, true, 4)
on conflict do nothing;
insert into public.product_images (id, product_id, image_url, alt_text, sort_order, is_primary) values
  ('75ac57d2-c83f-598c-a406-28fe38b07a24', '69dbc01a-e9bd-5cf3-a4c2-1439292f76f9', '/src/assets/images/cat_chilli_turmeric_1796998304231.jpg', 'ABHEE Crushed Chilli Flakes in ceramic bowl', 1, true)
on conflict do nothing;

insert into public.products (id, category_id, name, sinhala_name, slug, short_description, full_description, ingredients, storage_instructions, heat_level, dish_tags, sku, is_available, is_featured, is_bestseller, is_new_arrival, is_sample)
select '7cec44df-5057-506a-ad62-92673fad53a5', c.id, 'Pure Ceylon Turmeric Powder', 'කහ කුඩු', 'pure-ceylon-turmeric-powder', 'Bright, earthy golden turmeric ground finely for curries, yellow rice, and marinades.', 'Sample product entry. Selected sun-cured turmeric rhizomes finely milled to preserve warm earthy fragrance and vivid natural golden colour for yellow rice, curries, and everyday cooking.', '100% pure ground turmeric rhizomes.', 'Store away from direct light to preserve rich golden colour.', 'None', array['Dhal & Tempering','Yellow Rice & Biryani','Chicken Curry']::text[], 'ABH-TUR', true, true, false, false, true
from public.categories c where c.slug = 'turmeric'
on conflict do nothing;
insert into public.product_variants (id, product_id, label, weight_grams, price_lkr, compare_at_price_lkr, sku, stock_quantity, is_available, sort_order) values
  ('49f9a293-e6ef-5be8-a6b2-d21e5386690a', '7cec44df-5057-506a-ad62-92673fad53a5', '50 g', 50, 190, null, 'ABH-TUR-50G', 32, true, 1),
  ('39b67311-aeaa-5229-a4c4-d7d91e6995be', '7cec44df-5057-506a-ad62-92673fad53a5', '100 g', 100, 350, null, 'ABH-TUR-100G', 28, true, 2),
  ('875d2772-65a6-5c51-a9b4-c5dcf45fb6fb', '7cec44df-5057-506a-ad62-92673fad53a5', '250 g', 250, 820, 918, 'ABH-TUR-250G', 24, true, 3),
  ('50c4a136-4272-5317-a16e-b292585091fa', '7cec44df-5057-506a-ad62-92673fad53a5', '500 g', 500, 1550, 1736, 'ABH-TUR-500G', 20, true, 4)
on conflict do nothing;
insert into public.product_images (id, product_id, image_url, alt_text, sort_order, is_primary) values
  ('87815f4c-630d-55d0-a05b-f9aac925fa2e', '7cec44df-5057-506a-ad62-92673fad53a5', '/src/assets/images/cat_chilli_turmeric_1796998304231.jpg', 'Pure Ceylon Turmeric Powder alongside fresh turmeric slices', 1, true),
  ('6e3b60d7-0595-57e6-a5a0-3d7f308c5f96', '7cec44df-5057-506a-ad62-92673fad53a5', '/src/assets/images/story_spice_craft_1796998321603.jpg', 'Whole dried turmeric roots before milling', 2, false)
on conflict do nothing;

insert into public.products (id, category_id, name, sinhala_name, slug, short_description, full_description, ingredients, storage_instructions, heat_level, dish_tags, sku, is_available, is_featured, is_bestseller, is_new_arrival, is_sample)
select 'bca0c3f7-bf30-5581-a707-a1821b56f420', c.id, 'Ceylon Whole Black Pepper', 'ගම්මිරිස් ඇට', 'ceylon-whole-black-pepper', 'Bold, piperine-rich whole Sri Lankan black peppercorns for grinders and slow-simmered curries.', 'Sample product entry. Plump, sun-dried Sri Lankan black peppercorns delivering sharp citrusy heat and intense aroma when freshly cracked over curries, soups, and roasts.', '100% whole dried Ceylon black peppercorns.', 'Store in a sealed glass jar or spice mill in a cool, dry place.', 'Hot', array['Chicken Curry','Black Pork Curry','Devilled Dishes']::text[], 'ABH-BPP', true, true, false, false, true
from public.categories c where c.slug = 'whole-spices'
on conflict do nothing;
insert into public.product_variants (id, product_id, label, weight_grams, price_lkr, compare_at_price_lkr, sku, stock_quantity, is_available, sort_order) values
  ('2e878a92-904f-5b9b-a85e-e8920c67bfc0', 'bca0c3f7-bf30-5581-a707-a1821b56f420', '50 g', 50, 240, null, 'ABH-BPP-50G', 26, true, 1),
  ('c7c1b7e4-2057-583b-ad64-5c15b0ec113e', 'bca0c3f7-bf30-5581-a707-a1821b56f420', '100 g', 100, 450, null, 'ABH-BPP-100G', 22, true, 2),
  ('86efd304-8be3-5cc9-a532-e585c981fac8', 'bca0c3f7-bf30-5581-a707-a1821b56f420', '250 g', 250, 1050, 1176, 'ABH-BPP-250G', 18, true, 3),
  ('64da8fe7-c015-5c10-ac7d-3771ebe3e909', 'bca0c3f7-bf30-5581-a707-a1821b56f420', '500 g', 500, 1980, 2218, 'ABH-BPP-500G', 14, true, 4)
on conflict do nothing;
insert into public.product_images (id, product_id, image_url, alt_text, sort_order, is_primary) values
  ('b53f870e-9992-5cf7-adad-e73d743a0771', 'bca0c3f7-bf30-5581-a707-a1821b56f420', '/src/assets/images/cat_whole_spices_1796998304665.jpg', 'Ceylon Whole Black Peppercorns and whole spices on travertine plinth', 1, true)
on conflict do nothing;

insert into public.products (id, category_id, name, sinhala_name, slug, short_description, full_description, ingredients, storage_instructions, heat_level, dish_tags, sku, is_available, is_featured, is_bestseller, is_new_arrival, is_sample)
select 'edd6d473-5de2-5ab7-a51c-fd83438ef26d', c.id, 'True Ceylon Cinnamon Quills', 'කුරුඳු පොතු', 'true-ceylon-cinnamon-quills', 'Delicate, sweet-scented hand-rolled Alba-style Ceylon cinnamon sticks.', 'Sample product entry. Thin, multi-layered genuine Ceylon cinnamon quills (Cinnamomum verum) with sweet floral warmth—ideal for yellow rice, curries, spiced tea, and baking.', '100% Ceylon cinnamon bark quills.', 'Keep sealed in an airtight container away from humidity.', 'None', array['Yellow Rice & Biryani','Chicken Curry','Dhal & Tempering']::text[], 'ABH-CIN', true, true, true, true, true
from public.categories c where c.slug = 'whole-spices'
on conflict do nothing;
insert into public.product_variants (id, product_id, label, weight_grams, price_lkr, compare_at_price_lkr, sku, stock_quantity, is_available, sort_order) values
  ('804d843d-6dd6-5dad-a643-058ca635b61b', 'edd6d473-5de2-5ab7-a51c-fd83438ef26d', '50 g', 50, 290, null, 'ABH-CIN-50G', 18, true, 1),
  ('448dd47b-4f95-5c25-a7ab-3227e995cf02', 'edd6d473-5de2-5ab7-a51c-fd83438ef26d', '100 g', 100, 540, null, 'ABH-CIN-100G', 14, true, 2),
  ('1f5fdb41-5059-5cec-a354-e7464a04fe2b', 'edd6d473-5de2-5ab7-a51c-fd83438ef26d', '250 g', 250, 1250, 1400, 'ABH-CIN-250G', 10, true, 3),
  ('2edd96f7-ec25-592e-a1cf-8669c067e613', 'edd6d473-5de2-5ab7-a51c-fd83438ef26d', '500 g', 500, 2350, 2632, 'ABH-CIN-500G', 6, true, 4)
on conflict do nothing;
insert into public.product_images (id, product_id, image_url, alt_text, sort_order, is_primary) values
  ('f47b1553-a9dd-5844-aa27-b9ec84a79975', 'edd6d473-5de2-5ab7-a51c-fd83438ef26d', '/src/assets/images/cat_whole_spices_1796998304665.jpg', 'True Ceylon Cinnamon Quills with green cardamom and cloves', 1, true)
on conflict do nothing;

insert into public.products (id, category_id, name, sinhala_name, slug, short_description, full_description, ingredients, storage_instructions, heat_level, dish_tags, sku, is_available, is_featured, is_bestseller, is_new_arrival, is_sample)
select 'b85c4ff3-dfa4-5133-ae63-ead33409fbfa', c.id, 'Signature Meat Curry Mix', 'මස් කරි මිශ්‍රණය', 'signature-meat-curry-mix', 'Bold roasted spice masala balanced with pepper, cloves, and roasted chilli for Sunday curries.', 'Sample product entry. A rich dark-roasted spice blend combining aromatic whole spices and fiery chilli notes so your chicken, mutton, or beef curry tastes like it simmered in a clay pot all afternoon.', 'Roasted coriander, cumin, fennel, black pepper, red chilli, cinnamon, cardamom, cloves, curry leaves.', 'Store tightly sealed in a cool, dry place.', 'Hot', array['Chicken Curry','Black Pork Curry']::text[], 'ABH-MCM', true, true, false, true, true
from public.categories c where c.slug = 'spice-blends'
on conflict do nothing;
insert into public.product_variants (id, product_id, label, weight_grams, price_lkr, compare_at_price_lkr, sku, stock_quantity, is_available, sort_order) values
  ('dcc94fb0-9c76-56d9-a50f-210051670db7', 'b85c4ff3-dfa4-5133-ae63-ead33409fbfa', '50 g', 50, 185, null, 'ABH-MCM-50G', 22, true, 1),
  ('92aa92d4-656c-577f-ab45-ab6364f7d167', 'b85c4ff3-dfa4-5133-ae63-ead33409fbfa', '100 g', 100, 340, null, 'ABH-MCM-100G', 18, true, 2),
  ('c0ff5da8-5435-5d1a-a480-c606dca2d711', 'b85c4ff3-dfa4-5133-ae63-ead33409fbfa', '250 g', 250, 790, 885, 'ABH-MCM-250G', 14, true, 3),
  ('761b1499-987f-5066-a996-849a327e7a56', 'b85c4ff3-dfa4-5133-ae63-ead33409fbfa', '500 g', 500, 1480, 1658, 'ABH-MCM-500G', 10, true, 4)
on conflict do nothing;
insert into public.product_images (id, product_id, image_url, alt_text, sort_order, is_primary) values
  ('d78f0f6a-9eb1-52fb-a382-a0440d58c608', 'b85c4ff3-dfa4-5133-ae63-ead33409fbfa', '/src/assets/images/dish_srilankan_curry_1796998319099.jpg', 'Rich Sri Lankan Meat Curry cooked with ABHEE Signature Meat Curry Mix', 1, true),
  ('cad1012c-90c5-5efc-ad59-9ece82037290', 'b85c4ff3-dfa4-5133-ae63-ead33409fbfa', '/src/assets/images/cat_curry_powders_1796998319375.jpg', 'Dark roasted curry masala texture close-up', 2, false)
on conflict do nothing;

insert into public.products (id, category_id, name, sinhala_name, slug, short_description, full_description, ingredients, storage_instructions, heat_level, dish_tags, sku, is_available, is_featured, is_bestseller, is_new_arrival, is_sample)
select '16e7ca13-142d-5c51-ac50-81d3e44692dd', c.id, 'Aromatic Biryani & Yellow Rice Mix', 'බිරියානි කුළුබඩු මිශ්‍රණය', 'aromatic-biryani-yellow-rice-mix', 'Fragrant cardamom, clove, nutmeg, and cinnamon blend for celebratory rice dishes.', 'Sample product entry. Balanced whole and finely ground royal spices tailored for Sri Lankan chicken buriyani, ghee rice, and festive yellow rice.', 'Green cardamom, cloves, Ceylon cinnamon, star anise, mace, nutmeg, cumin, coriander, turmeric.', 'Keep tightly sealed to preserve delicate volatile oils.', 'Mild', array['Yellow Rice & Biryani']::text[], 'ABH-BIR', true, false, false, true, true
from public.categories c where c.slug = 'spice-blends'
on conflict do nothing;
insert into public.product_variants (id, product_id, label, weight_grams, price_lkr, compare_at_price_lkr, sku, stock_quantity, is_available, sort_order) values
  ('03739d64-3e57-5837-a010-aa3a0e88b416', '16e7ca13-142d-5c51-ac50-81d3e44692dd', '50 g', 50, 210, null, 'ABH-BIR-50G', 15, true, 1),
  ('77c52c74-4e6d-5bbf-aec4-107dfc862be7', '16e7ca13-142d-5c51-ac50-81d3e44692dd', '100 g', 100, 390, null, 'ABH-BIR-100G', 11, true, 2),
  ('d01514cd-b4e5-5509-a3dd-9c1b57d1fc3f', '16e7ca13-142d-5c51-ac50-81d3e44692dd', '250 g', 250, 890, 997, 'ABH-BIR-250G', 7, true, 3),
  ('76a7ceba-b639-5c85-a077-cd12c75893f8', '16e7ca13-142d-5c51-ac50-81d3e44692dd', '500 g', 500, 1690, 1893, 'ABH-BIR-500G', 3, true, 4)
on conflict do nothing;
insert into public.product_images (id, product_id, image_url, alt_text, sort_order, is_primary) values
  ('80d9f8bb-5dd3-5065-a7af-4f7b826ca12b', '16e7ca13-142d-5c51-ac50-81d3e44692dd', '/src/assets/images/dish_srilankan_curry_1796998319099.jpg', 'Fragrant Sri Lankan Yellow Rice and Biryani spice pairing', 1, true)
on conflict do nothing;

insert into public.products (id, category_id, name, sinhala_name, slug, short_description, full_description, ingredients, storage_instructions, heat_level, dish_tags, sku, is_available, is_featured, is_bestseller, is_new_arrival, is_sample)
select 'c1d9001a-600a-5a9e-a4c6-fd458471c7ee', c.id, 'Sri Lankan Kitchen Essentials Box', 'මුළුතැන්ගෙයි කුළුබඩු පැකේජය', 'sri-lankan-kitchen-essentials-box', 'Curated 5-spice starter bundle: Roasted Curry, Unroasted Curry, Chilli, Flakes & Turmeric.', 'Sample product entry. Everything you need to cook authentic Sri Lankan rice & curry from scratch in one convenient bundle—ideal for new homes, family kitchens, and thoughtful gifts.', 'Includes individual sealed packs of Roasted Curry Powder, Unroasted Curry Powder, Red Chilli Powder, Crushed Chilli Flakes, and Pure Turmeric Powder.', 'Keep individual spice packs sealed in a cool, dry pantry.', 'Medium', array['Chicken Curry','Dhal & Tempering','Pol Sambol']::text[], 'ABH-BOX', true, true, true, false, true
from public.categories c where c.slug = 'special-products'
on conflict do nothing;
insert into public.product_variants (id, product_id, label, weight_grams, price_lkr, compare_at_price_lkr, sku, stock_quantity, is_available, sort_order) values
  ('af9f2156-c4de-5708-a4b8-b5630f1b104d', 'c1d9001a-600a-5a9e-a4c6-fd458471c7ee', '5 × 100 g Box', 500, 1390, 1550, 'ABH-BOX-500G', 12, true, 1),
  ('88c23ba7-0306-5c33-afaa-b4f5392c2bf1', 'c1d9001a-600a-5a9e-a4c6-fd458471c7ee', '5 × 250 g Family Box', 1250, 3150, 3550, 'ABH-BOX-1250G', 6, true, 2)
on conflict do nothing;
insert into public.product_images (id, product_id, image_url, alt_text, sort_order, is_primary) values
  ('df4ff679-9a54-56a5-a19b-706365e68e0c', 'c1d9001a-600a-5a9e-a4c6-fd458471c7ee', '/src/assets/images/story_spice_craft_1796998321603.jpg', 'ABHEE Sri Lankan Kitchen Essentials Spice Collection', 1, true),
  ('50ab7703-c774-5214-a34f-ee5b77931f1c', 'c1d9001a-600a-5a9e-a4c6-fd458471c7ee', '/src/assets/images/hero_ceylon_spices_1796998313916.jpg', 'Assorted Sri Lankan spice powders and whole spices', 2, false)
on conflict do nothing;

