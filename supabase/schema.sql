-- ERROR AUTOMOTIVE - Supabase PostgreSQL Schema (Category -> Product Architecture)
-- Run this in Supabase SQL Editor when connecting a live database.
-- Note: The app automatically falls back to local seed data & localStorage when env vars are omitted.

create extension if not exists "pgcrypto";

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  short_name text not null,
  description text not null default '',
  image text not null default '/products/splitter.jpg',
  created_at timestamptz not null default now()
);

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

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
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
  payment_method text not null check (payment_method in ('COD', 'RAZORPAY')),
  payment_status text not null default 'PENDING' check (payment_status in ('PENDING', 'PAID')),
  razorpay_payment_id text,
  status text not null default 'Confirmed' check (status in ('Confirmed', 'Packed', 'Dispatched', 'Delivered')),
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_created_at on public.orders (created_at desc);
create index if not exists idx_orders_status on public.orders (status);

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;

create policy "Public read categories" on public.categories
  for select using (true);

create policy "Anon manage categories (restrict in production)" on public.categories
  for all using (true) with check (true);

create policy "Public read products" on public.products
  for select using (true);

create policy "Anon manage products (restrict in production)" on public.products
  for all using (true) with check (true);

create policy "Public create orders" on public.orders
  for insert with check (true);

create policy "Read and update orders (restrict in production)" on public.orders
  for select using (true);

create policy "Update orders (restrict in production)" on public.orders
  for update using (true) with check (true);

-- Explicit privileges required for Supabase PostgREST (anon / authenticated roles)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.categories to anon, authenticated;
grant select, insert, update, delete on public.products to anon, authenticated;
grant select, insert, update, delete on public.orders to anon, authenticated;

-- Optional Supabase Storage bucket for Admin multi-image product uploads
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public read product images" on storage.objects
  for select using (bucket_id = 'product-images');

create policy "Upload product images (restrict in production)" on storage.objects
  for insert with check (bucket_id = 'product-images');

create policy "Delete product images (restrict in production)" on storage.objects
  for delete using (bucket_id = 'product-images');
