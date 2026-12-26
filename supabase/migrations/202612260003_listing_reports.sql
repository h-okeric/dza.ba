-- ============================================================================
-- dza.ba — Listing Reports Schema & Row Level Security (RLS)
-- Migration: 202612260003_listing_reports.sql
-- Target: Supabase PostgreSQL (EU Central - Frankfurt)
--
-- Tables created:
--   1. public.listing_reports (Immutable user-submitted moderation reports)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. public.listing_reports
-- ----------------------------------------------------------------------------
create table if not exists public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null
    check (
      reason in (
        'asking_for_money',
        'spam_scam',
        'inappropriate',
        'already_fulfilled',
        'other'
      )
    ),
  details text,
  created_at timestamptz not null default now(),

  constraint listing_reports_listing_reporter_unique
    unique (listing_id, reporter_id),

  constraint listing_reports_details_length
    check (details is null or char_length(btrim(details)) between 1 and 500),

  constraint listing_reports_other_requires_details
    check (
      reason <> 'other'
      or (details is not null and char_length(btrim(details)) >= 10)
    )
);

-- Indexes for per-user duplicate checks, cascade deletes, and admin triage
create index if not exists idx_listing_reports_reporter_created
  on public.listing_reports (reporter_id, created_at desc);

create index if not exists idx_listing_reports_created_at_desc
  on public.listing_reports (created_at desc);

-- Defense-in-depth table privileges (immutable audit log: SELECT & INSERT only)
revoke all on table public.listing_reports from public, anon;
revoke all on table public.listing_reports from authenticated;
grant select, insert on table public.listing_reports to authenticated;

-- RLS for public.listing_reports
alter table public.listing_reports enable row level security;

drop policy if exists "listing_reports_select_own" on public.listing_reports;
create policy "listing_reports_select_own"
  on public.listing_reports
  for select
  to authenticated
  using (reporter_id = auth.uid());

drop policy if exists "listing_reports_insert_own" on public.listing_reports;
create policy "listing_reports_insert_own"
  on public.listing_reports
  for insert
  to authenticated
  with check (
    reporter_id = auth.uid()
    and exists (
      select 1
      from public.listings l
      where l.id = listing_reports.listing_id
        and l.user_id <> auth.uid()
        and l.status in ('active', 'reserved', 'fulfilled')
    )
  );

-- Intentionally no UPDATE or DELETE policies (reports are an immutable audit log).
