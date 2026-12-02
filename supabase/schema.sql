-- ERROR AUTOMOTIVE - Supabase PostgreSQL Schema & Verified Auth Setup
-- Run this in Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- 1. User Profiles (linked to Supabase Auth with Verified Email)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null default '',
  phone text not null default '',
  address_line text not null default '',
  city text not null default '',
  state text not null default 'Maharashtra',
  pincode text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  must_change_password boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  assigned_role text := 'customer';
  needs_pw_change boolean := coalesce((new.raw_user_meta_data ->> 'must_change_password')::boolean, false);
begin
  if lower(coalesce(new.email, '')) = 'errorautomotive.store@gmail.com' then
    assigned_role := 'admin';
  end if;

  insert into public.profiles (
    id,
    email,
    full_name,
    phone,
    address_line,
    city,
    state,
    pincode,
    role,
    must_change_password
  )
  values (
    new.id,
    lower(coalesce(new.email, '')),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.raw_user_meta_data ->> 'address_line', ''),
    coalesce(new.raw_user_meta_data ->> 'city', ''),
    coalesce(nullif(new.raw_user_meta_data ->> 'state', ''), 'Maharashtra'),
    coalesce(new.raw_user_meta_data ->> 'pincode', ''),
    assigned_role,
    needs_pw_change
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = case when excluded.full_name <> '' then excluded.full_name else public.profiles.full_name end,
        phone = case when excluded.phone <> '' then excluded.phone else public.profiles.phone end,
        address_line = case when excluded.address_line <> '' then excluded.address_line else public.profiles.address_line end,
        city = case when excluded.city <> '' then excluded.city else public.profiles.city end,
        state = case when excluded.state <> '' then excluded.state else public.profiles.state end,
        pincode = case when excluded.pincode <> '' then excluded.pincode else public.profiles.pincode end,
        role = case when lower(excluded.email) = 'errorautomotive.store@gmail.com' then 'admin' else public.profiles.role end,
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auto-confirm customer emails on signup so checkout temp passwords work immediately
create or replace function public.auto_confirm_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  new.email_confirmed_at := coalesce(new.email_confirmed_at, now());
  return new;
end;
$$;

drop trigger if exists on_auth_user_auto_confirm on auth.users;
create trigger on_auth_user_auto_confirm
  before insert on auth.users
  for each row execute function public.auto_confirm_new_user();

-- 2. Categories Table
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  short_name text not null,
  description text not null default '',
  image text not null default '/products/splitter.jpg',
  created_at timestamptz not null default now()
);

-- 3. Products Table
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  sku text unique not null,
  name text not null,
  category text not null,
  category_slug text not null,
  description text not null,
  mrp_inr integer not null check (mrp_inr >= 0),
  sale_price_inr integer not null check (sale_price_inr >= 0),
  images text[] not null default '{}',
  variants jsonb not null default '[]'::jsonb,
  is_flash_deal boolean not null default false,
  flash_deal_ends_at timestamptz,
  rating numeric(2,1) not null default 4.8,
  review_count integer not null default 0,
  in_stock boolean not null default true,
  stock_count integer not null default 20,
  badge text,
  specs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category_slug on public.products (category_slug);
create index if not exists idx_products_flash_deal on public.products (is_flash_deal);

-- 4. Orders Table (WhatsApp Prepaid & UPI Verification Workflow — No COD)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  order_number text unique not null,
  customer_name text not null,
  phone text not null,
  email text,
  address_line text not null,
  city text not null,
  state text not null,
  pincode text not null,
  items jsonb not null default '[]'::jsonb,
  subtotal_inr integer not null,
  discount_inr integer not null default 0,
  shipping_inr integer not null default 0,
  total_inr integer not null,
  coupon_code text,
  payment_method text not null default 'WHATSAPP_UPI' check (payment_method in ('WHATSAPP_UPI', 'RAZORPAY', 'COD')),
  payment_status text not null default 'PENDING' check (payment_status in ('PENDING', 'PAID')),
  razorpay_payment_id text,
  status text not null default 'Confirmed' check (status in ('Confirmed', 'Packed', 'Dispatched', 'Delivered')),
  courier_name text,
  tracking_number text,
  tracking_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_created_at on public.orders (created_at desc);
create index if not exists idx_orders_status on public.orders (status);
create index if not exists idx_orders_user_id on public.orders (user_id);

-- 5. Row Level Security (Strict Production Policies)
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;

-- Profiles: User reads/updates own profile; Admin reads all; role cannot be self-elevated
drop policy if exists "Read own profile or admin" on public.profiles;
create policy "Read own profile or admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "Update own profile safely" on public.profiles;
create policy "Update own profile safely" on public.profiles
  for update using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- Categories: Public read, Admin manage
drop policy if exists "Public read categories" on public.categories;
drop policy if exists "Anon manage categories (restrict in production)" on public.categories;
drop policy if exists "Admin manage categories" on public.categories;
create policy "Public read categories" on public.categories
  for select using (true);
create policy "Admin manage categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- Products: Public read, Admin manage
drop policy if exists "Public read products" on public.products;
drop policy if exists "Anon manage products (restrict in production)" on public.products;
drop policy if exists "Admin manage products" on public.products;
create policy "Public read products" on public.products
  for select using (true);
create policy "Admin manage products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- Orders: Insert for verified users/guests; Read own orders or Admin; Update Admin only
drop policy if exists "Public create orders" on public.orders;
drop policy if exists "Read and update orders (restrict in production)" on public.orders;
drop policy if exists "Update orders (restrict in production)" on public.orders;
drop policy if exists "Create orders" on public.orders;
drop policy if exists "Read own orders or admin" on public.orders;
drop policy if exists "Admin update orders" on public.orders;

create policy "Create orders" on public.orders
  for insert with check (user_id is null or auth.uid() = user_id);

create policy "Read own orders or admin" on public.orders
  for select using (
    auth.uid() = user_id
    or (
      email is not null
      and lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
    or public.is_admin()
  );

create policy "Admin update orders" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

-- Explicit PostgREST privileges
grant usage on schema public to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.categories, public.products to anon, authenticated;
grant insert, update, delete on public.categories, public.products to authenticated;
grant insert on public.orders to anon, authenticated;
grant select, update on public.orders to authenticated;

-- 6. Storage Bucket for Product Gallery Images
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read product images" on storage.objects;
drop policy if exists "Upload product images (restrict in production)" on storage.objects;
drop policy if exists "Delete product images (restrict in production)" on storage.objects;
drop policy if exists "Admin upload product images" on storage.objects;
drop policy if exists "Admin delete product images" on storage.objects;

create policy "Public read product images" on storage.objects
  for select using (bucket_id = 'product-images');

create policy "Admin upload product images" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());

create policy "Admin delete product images" on storage.objects
  for delete using (bucket_id = 'product-images' and public.is_admin());

-- 7. Admin-Controlled Offer Story Highlights Table
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  badge text not null default 'OFFER',
  offer_text text not null default '',
  image text not null,
  cta_label text not null default 'Shop Now',
  cta_href text not null default '/products',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_stories_sort_order on public.stories (sort_order asc, created_at desc);

alter table public.stories enable row level security;

drop policy if exists "Public read active stories" on public.stories;
drop policy if exists "Admin manage stories" on public.stories;

create policy "Public read active stories" on public.stories
  for select using (active = true or public.is_admin());

create policy "Admin manage stories" on public.stories
  for all using (public.is_admin()) with check (public.is_admin());

grant select on public.stories to anon, authenticated;
grant insert, update, delete on public.stories to authenticated;

-- 8. Admin-Controlled Coupon Codes & First-Order Promo Eligibility
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  description text not null default '',
  discount_type text not null default 'percent' check (discount_type in ('percent', 'flat')),
  discount_value integer not null check (discount_value > 0),
  min_order_inr integer not null default 0 check (min_order_inr >= 0),
  max_discount_inr integer check (max_discount_inr is null or max_discount_inr > 0),
  first_order_only boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_coupons_code on public.coupons (code);
create index if not exists idx_coupons_active on public.coupons (active, created_at desc);

alter table public.coupons enable row level security;

drop policy if exists "Public read active coupons" on public.coupons;
drop policy if exists "Admin manage coupons" on public.coupons;

create policy "Public read active coupons" on public.coupons
  for select using (active = true or public.is_admin());

create policy "Admin manage coupons" on public.coupons
  for all using (public.is_admin()) with check (public.is_admin());

grant select on public.coupons to anon, authenticated;
grant insert, update, delete on public.coupons to authenticated;

create or replace function public.is_first_time_buyer(
  p_email text default '',
  p_phone text default ''
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(trim(coalesce(p_email, '')));
  v_phone10 text := right(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), 10);
  v_has_prior boolean := false;
begin
  select exists (
    select 1
    from public.orders o
    where
      (v_uid is not null and o.user_id = v_uid)
      or (v_email <> '' and lower(trim(coalesce(o.email, ''))) = v_email)
      or (
        length(v_phone10) = 10
        and right(regexp_replace(coalesce(o.phone, ''), '[^0-9]', '', 'g'), 10) = v_phone10
      )
  ) into v_has_prior;

  return not coalesce(v_has_prior, false);
end;
$$;

grant execute on function public.is_first_time_buyer(text, text) to anon, authenticated;

-- 9. Atomic Inventory Deduction When Payment Status Becomes PAID
create or replace function public.handle_order_stock_on_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_delta_sign integer := 0;
  v_line record;
  v_prod record;
  v_new_stock integer;
begin
  if (tg_op = 'INSERT' and new.payment_status = 'PAID')
     or (tg_op = 'UPDATE' and old.payment_status is distinct from 'PAID' and new.payment_status = 'PAID') then
    v_delta_sign := -1;
  elsif (tg_op = 'UPDATE' and old.payment_status = 'PAID' and new.payment_status is distinct from 'PAID') then
    v_delta_sign := 1;
  else
    return new;
  end if;

  for v_line in
    select
      case
        when coalesce(elem ->> 'productId', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          then (elem ->> 'productId')::uuid
        else null
      end as pid,
      coalesce(elem ->> 'sku', '') as psku,
      sum(greatest(0, coalesce((elem ->> 'qty')::integer, 0)))::integer as total_qty
    from jsonb_array_elements(coalesce(new.items, '[]'::jsonb)) as elem
    group by 1, 2
  loop
    if v_line.total_qty <= 0 then
      continue;
    end if;

    select p.id, p.name, p.stock_count
    into v_prod
    from public.products p
    where (v_line.pid is not null and p.id = v_line.pid)
       or (v_line.psku <> '' and p.sku = v_line.psku)
    order by (v_line.pid is not null and p.id = v_line.pid) desc
    limit 1
    for update;

    if not found then
      continue;
    end if;

    if v_delta_sign = -1 then
      if v_prod.stock_count < v_line.total_qty then
        raise exception 'Not enough stock for % (% left, % requested)',
          v_prod.name, v_prod.stock_count, v_line.total_qty;
      end if;
      v_new_stock := v_prod.stock_count - v_line.total_qty;
    else
      v_new_stock := v_prod.stock_count + v_line.total_qty;
    end if;

    update public.products
    set
      stock_count = v_new_stock,
      in_stock = (v_new_stock > 0),
      updated_at = now()
    where id = v_prod.id;
  end loop;

  return new;
end;
$$;

drop trigger if exists on_order_payment_status_stock on public.orders;
create trigger on_order_payment_status_stock
  after insert or update of payment_status on public.orders
  for each row execute function public.handle_order_stock_on_payment();
