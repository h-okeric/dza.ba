-- ============================================================================
-- dza.ba — Saved Listings (Bookmarks) Schema & Row Level Security (RLS)
-- Migration: 202612260002_saved_listings.sql
-- Target: Supabase PostgreSQL (EU Central - Frankfurt)
--
-- Tables created:
--   1. public.saved_listings (Private per-user listing bookmarks)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. public.saved_listings
-- ----------------------------------------------------------------------------
create table if not exists public.saved_listings (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),

  primary key (user_id, listing_id)
);

-- Indexes for ordered dashboard queries and fast cascade deletes
create index if not exists idx_saved_listings_user_created
  on public.saved_listings (user_id, created_at desc);

create index if not exists idx_saved_listings_listing_id
  on public.saved_listings (listing_id);

-- Defense-in-depth table privileges (anon has zero access; bookmarks are insert/delete only)
revoke all on table public.saved_listings from anon;
revoke update on table public.saved_listings from authenticated;
grant select, insert, delete on table public.saved_listings to authenticated;

-- RLS for public.saved_listings
alter table public.saved_listings enable row level security;

drop policy if exists "saved_listings_select_own" on public.saved_listings;
create policy "saved_listings_select_own"
  on public.saved_listings
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "saved_listings_insert_own" on public.saved_listings;
create policy "saved_listings_insert_own"
  on public.saved_listings
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.listings l
      where l.id = saved_listings.listing_id
        and l.status in ('active', 'reserved')
        and l.expires_at > now()
    )
  );

drop policy if exists "saved_listings_delete_own" on public.saved_listings;
create policy "saved_listings_delete_own"
  on public.saved_listings
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- Intentionally no UPDATE policy (bookmarks are immutable insert/delete rows).
