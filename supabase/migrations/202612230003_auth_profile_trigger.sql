-- ============================================================================
-- dza.ba — Auth User Profile Provisioning Trigger (Hardened)
-- Migration: 202612230003_auth_profile_trigger.sql
-- Target: Supabase PostgreSQL (EU Central - Frankfurt)
--
-- Purpose:
--   Ensures every newly created auth.users record automatically receives a
--   matching public.profiles row with safe defaults, strict length/check
--   compliance, read-only is_verified = false, and minimal function privileges.
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_account_type text;
  v_raw_display_name text;
  v_email_local text;
  v_display_name text;
begin
  -- Only allow 'organization' explicitly; default everything else to 'individual'
  v_account_type := case
    when new.raw_user_meta_data->>'account_type' = 'organization'
    then 'organization'
    else 'individual'
  end;

  -- Safely derive display_name:
  --   1) trimmed raw_user_meta_data.display_name
  --   2) trimmed local part of email (before '@')
  --   3) 'User' fallback
  -- Truncate to 120 chars and re-trim so char_length(trim(display_name)) is
  -- always guaranteed to be between 1 and 120.
  v_raw_display_name := nullif(trim(coalesce(new.raw_user_meta_data->>'display_name', '')), '');
  v_email_local := nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), '');

  v_display_name := coalesce(
    nullif(trim(left(coalesce(v_raw_display_name, v_email_local, 'User'), 120)), ''),
    'User'
  );

  -- Note: is_verified is intentionally omitted so it always defaults to false
  -- and can never be set via user-supplied signup metadata.
  insert into public.profiles (id, account_type, display_name)
  values (new.id, v_account_type, v_display_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

-- Restrict direct execution of the SECURITY DEFINER trigger function
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Idempotently attach trigger on auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
