-- Error Automotive: Additive Order Courier & Tracking Migration (Safe to run on existing DB)
-- Adds courier_name, tracking_number, and tracking_url columns to public.orders

alter table public.orders
  add column if not exists courier_name text,
  add column if not exists tracking_number text,
  add column if not exists tracking_url text;
