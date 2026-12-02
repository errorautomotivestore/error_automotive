-- Error Automotive: Disable Email Verification Requirement for Customers
-- Run once in Supabase SQL Editor.
-- Also turn OFF: Supabase Dashboard -> Authentication -> Providers -> Email -> "Confirm email"

create or replace function public.auto_confirm_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  -- Auto-confirm email on signup so first-time customers can sign in immediately with WELCOMEERROR
  -- (Only touch email_confirmed_at; confirmed_at is a generated column in Supabase auth.users)
  new.email_confirmed_at := coalesce(new.email_confirmed_at, now());
  return new;
end;
$$;

drop trigger if exists on_auth_user_auto_confirm on auth.users;
create trigger on_auth_user_auto_confirm
  before insert on auth.users
  for each row execute function public.auto_confirm_new_user();

-- Confirm any existing customers who were waiting on email verification
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where email_confirmed_at is null;
