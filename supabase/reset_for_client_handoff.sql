-- ============================================================================
-- ERROR AUTOMOTIVE — CLIENT HANDOFF CLEAN RESET SCRIPT
-- Run once in Supabase Dashboard -> SQL Editor before handing over to client.
--
-- WHAT THIS DOES:
-- 1. Deletes ALL test orders (public.orders)
-- 2. Deletes ALL test customer accounts (auth.users + public.profiles)
--    EXCEPT the Admin account (errorautomotive.store@gmail.com)
-- 3. Ensures Admin account stays active, confirmed, and role = 'admin'
-- 4. Clears ALL test products, categories, offer highlights, and coupons
-- 5. Re-seeds clean starter coupons (FIRST15 & ERROR10) for fresh checkout
--
-- NOTE: To delete uploaded test images from Storage, open:
-- Supabase Dashboard -> Storage -> product-images -> select files -> Delete.
-- ============================================================================

-- 1. Clear all test orders
truncate table public.orders restart identity cascade;

-- 2. Remove all non-admin customer profiles & auth accounts
delete from public.profiles
where lower(coalesce(email, '')) <> 'errorautomotive.store@gmail.com';

delete from auth.users
where lower(coalesce(email, '')) <> 'errorautomotive.store@gmail.com';

-- 3. Preserve and verify Admin credentials
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where lower(coalesce(email, '')) = 'errorautomotive.store@gmail.com';

insert into public.profiles (id, email, full_name, role, must_change_password)
select
  u.id,
  lower(u.email),
  'Store Admin',
  'admin',
  false
from auth.users u
where lower(coalesce(u.email, '')) = 'errorautomotive.store@gmail.com'
on conflict (id) do update
  set role = 'admin',
      must_change_password = false,
      updated_at = now();

-- 4. Clear test catalog products, categories, highlights, and coupons
truncate table public.products restart identity cascade;
truncate table public.categories restart identity cascade;
truncate table public.stories restart identity cascade;
truncate table public.coupons restart identity cascade;

-- 5. Re-insert clean starter promo coupons (Client can edit/delete in /admin -> Coupons)
insert into public.coupons (
  code,
  description,
  discount_type,
  discount_value,
  min_order_inr,
  max_discount_inr,
  first_order_only,
  active
)
values
  (
    'FIRST15',
    'First-Time User Exclusive — 15% OFF your first order above ₹999 (up to ₹1,500 off)',
    'percent',
    15,
    999,
    1500,
    true,
    true
  ),
  (
    'ERROR10',
    'Storewide 10% OFF on body kits, exhausts, ambient LEDs & cockpit mods',
    'percent',
    10,
    0,
    null,
    false,
    true
  )
on conflict (code) do nothing;
