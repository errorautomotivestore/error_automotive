-- ERROR AUTOMOTIVE - Admin-Controlled Offer Story Highlights Table
-- Run once in Supabase SQL Editor.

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
