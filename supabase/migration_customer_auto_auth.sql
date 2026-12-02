-- ERROR AUTOMOTIVE - Checkout Auto-Account + Verified Order Linking Migration
-- Run once in Supabase SQL Editor.

-- 1. Track temporary default password status on profiles
alter table public.profiles
  add column if not exists must_change_password boolean not null default false;

-- 2. Auto-populate shipping address & temp password flag when checkout creates a customer account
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

-- 3. Allow verified customer to view orders placed under their verified email too
drop policy if exists "Read own orders or admin" on public.orders;
create policy "Read own orders or admin" on public.orders
  for select using (
    auth.uid() = user_id
    or (
      email is not null
      and lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
    or public.is_admin()
  );

-- 4. Ensure guest & logged-in checkout inserts work smoothly
drop policy if exists "Create orders" on public.orders;
create policy "Create orders" on public.orders
  for insert with check (user_id is null or auth.uid() = user_id);

grant insert on public.orders to anon, authenticated;
grant select, update on public.orders to authenticated;

-- 5. Auto-confirm every new signup & existing users (no email verification barrier)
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

update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where email_confirmed_at is null;
