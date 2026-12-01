-- ERROR AUTOMOTIVE - Incremental Migration for Existing Live Supabase Databases
-- Safe to re-run multiple times in Supabase SQL Editor.

-- 1. Create profiles table & helper functions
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
begin
  if lower(coalesce(new.email, '')) = 'errorautomotive.store@gmail.com' then
    assigned_role := 'admin';
  end if;

  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    assigned_role
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = case when excluded.full_name <> '' then excluded.full_name else public.profiles.full_name end,
        phone = case when excluded.phone <> '' then excluded.phone else public.profiles.phone end,
        role = case when lower(excluded.email) = 'errorautomotive.store@gmail.com' then 'admin' else public.profiles.role end,
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for any already-registered auth users & promote store admin email
insert into public.profiles (id, email, full_name, phone, role)
select
  u.id,
  lower(coalesce(u.email, '')),
  coalesce(u.raw_user_meta_data ->> 'full_name', ''),
  coalesce(u.raw_user_meta_data ->> 'phone', ''),
  case when lower(coalesce(u.email, '')) = 'errorautomotive.store@gmail.com' then 'admin' else 'customer' end
from auth.users u
on conflict (id) do update
  set role = case when lower(public.profiles.email) = 'errorautomotive.store@gmail.com' then 'admin' else public.profiles.role end;

-- 2. Add user_id & update payment_method constraint on orders (no COD)
alter table public.orders
  add column if not exists user_id uuid references auth.users(id) on delete set null;

create index if not exists idx_orders_user_id on public.orders (user_id);

alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders
  add constraint orders_payment_method_check
  check (payment_method in ('WHATSAPP_UPI', 'RAZORPAY', 'COD'));

alter table public.orders
  alter column payment_method set default 'WHATSAPP_UPI';

-- 3. Tighten RLS Policies
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;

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

drop policy if exists "Anon manage categories (restrict in production)" on public.categories;
drop policy if exists "Admin manage categories" on public.categories;
create policy "Admin manage categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Anon manage products (restrict in production)" on public.products;
drop policy if exists "Admin manage products" on public.products;
create policy "Admin manage products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public create orders" on public.orders;
drop policy if exists "Read and update orders (restrict in production)" on public.orders;
drop policy if exists "Update orders (restrict in production)" on public.orders;
drop policy if exists "Create orders" on public.orders;
drop policy if exists "Read own orders or admin" on public.orders;
drop policy if exists "Admin update orders" on public.orders;

create policy "Create orders" on public.orders
  for insert with check (user_id is null or auth.uid() = user_id);

create policy "Read own orders or admin" on public.orders
  for select using (auth.uid() = user_id or public.is_admin());

create policy "Admin update orders" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

revoke all on public.categories, public.products, public.orders, public.profiles from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.categories, public.products to anon, authenticated;
grant insert, update, delete on public.categories, public.products to authenticated;
grant insert on public.orders to anon, authenticated;
grant select, update on public.orders to authenticated;

-- 4. Product Images Storage Bucket & Admin Write Policies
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
