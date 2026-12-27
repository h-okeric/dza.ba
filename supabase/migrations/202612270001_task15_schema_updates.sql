-- ============================================================================
-- dza.ba — Task 15 Schema Updates:
--   1. Mandatory New / Used Goods Condition
--   2. Optional Listing Quantity & Unlimited Flag
--   3. Self-Service Account Deletion RPC (public.delete_my_account)
--
-- Migration: 202612270001_task15_schema_updates.sql
-- Target: Supabase PostgreSQL (EU Central - Frankfurt)
--
-- Notes:
--   - Fully idempotent and safe to re-run.
--   - Preserves all existing RLS policies, triggers, and table grants.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Mandatory New / Used Goods Condition on public.listings
-- ----------------------------------------------------------------------------
-- Safely normalize existing rows before enforcing the stricter constraint:
--   - Goods with null or legacy conditions ('like_new', 'needs_minor_repair', etc.) -> 'used'
--   - Services with any non-null condition -> null
update public.listings
set condition = 'used'
where kind = 'goods'
  and (condition is null or condition not in ('new', 'used'));

update public.listings
set condition = null
where kind = 'service'
  and condition is not null;

-- Replace previous condition check constraints with the mandatory goods constraint
alter table public.listings
  drop constraint if exists listings_condition_check,
  drop constraint if exists listings_condition_goods_only;

alter table public.listings
  add constraint listings_condition_check
    check (
      (kind = 'goods' and condition in ('new', 'used'))
      or (kind = 'service' and condition is null)
    );

-- ----------------------------------------------------------------------------
-- 2. Optional Quantity & "No fixed limit" (is_unlimited) on public.listings
-- ----------------------------------------------------------------------------
alter table public.listings
  add column if not exists quantity integer,
  add column if not exists is_unlimited boolean not null default false;

alter table public.listings
  drop constraint if exists listings_quantity_range,
  drop constraint if exists listings_quantity_unlimited_exclusive;

alter table public.listings
  add constraint listings_quantity_range
    check (quantity is null or quantity between 1 and 999),
  add constraint listings_quantity_unlimited_exclusive
    check (not (is_unlimited and quantity is not null));

-- ----------------------------------------------------------------------------
-- 3. Self-Service Account Deletion RPC: public.delete_my_account()
-- ----------------------------------------------------------------------------
-- Foreign key cascade audit across all public tables:
--   - public.profiles(id)             -> auth.users(id)          ON DELETE CASCADE
--   - public.profile_contacts(id)     -> public.profiles(id)     ON DELETE CASCADE
--   - public.listings(user_id)        -> public.profiles(id)     ON DELETE CASCADE
--   - public.conversations(listing_id)-> public.listings(id)     ON DELETE CASCADE
--   - public.conversations(poster_id) -> public.profiles(id)     ON DELETE CASCADE
--   - public.conversations(inquirer_id)-> public.profiles(id)    ON DELETE CASCADE
--   - public.messages(conversation_id)-> public.conversations(id)ON DELETE CASCADE
--   - public.messages(sender_id)      -> public.profiles(id)     ON DELETE CASCADE
--   - public.saved_listings(user_id)  -> public.profiles(id)     ON DELETE CASCADE
--   - public.saved_listings(listing_id)-> public.listings(id)    ON DELETE CASCADE
--   - public.listing_reports(listing_id)-> public.listings(id)   ON DELETE CASCADE
--   - public.listing_reports(reporter_id)-> public.profiles(id)  ON DELETE CASCADE
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid;
begin
  v_uid := auth.uid();

  if v_uid is null then
    raise exception 'Authentication required'
      using errcode = '42501';
  end if;

  delete from auth.users
  where id = v_uid;

  if not found then
    raise exception 'Account not found'
      using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
