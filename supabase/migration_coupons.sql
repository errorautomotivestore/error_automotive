-- Error Automotive: Additive Coupons Migration (Safe to run on existing DB)
-- Creates public.coupons + RLS policies + public.is_first_time_buyer RPC + starter coupons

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

-- Safe boolean RPC for checking first-time user / first-order coupon eligibility
-- without exposing order rows to anonymous visitors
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

-- Starter Promo Codes (ERROR10 storewide + FIRST15 first-time customer offer)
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
    'First-Time User Exclusive — 15% OFF your very first Error Automotive order (min ₹999, max ₹1,500 off)',
    'percent',
    15,
    999,
    1500,
    true,
    true
  ),
  (
    'ERROR10',
    'Storewide 10% OFF on body kits, exhausts, ambient LEDs & interior mods',
    'percent',
    10,
    0,
    null,
    false,
    true
  )
on conflict (code) do nothing;
