-- ============================================================================
-- dza.ba — Explicit service_role Table Grants
-- Migration: 202612270002_grant_service_role.sql
-- Target: Supabase PostgreSQL (EU Central - Frankfurt)
--
-- Why:
--   Earlier migrations ran `REVOKE ALL ON public.<table> FROM public, ...`
--   and re-granted minimal privileges to `anon` and `authenticated`.
--   In Supabase, `service_role` (used by `sb_secret_...` / legacy service_role
--   API keys) has BYPASSRLS but is not a PostgreSQL superuser, so it needs
--   explicit table-level grants for admin scripts (e.g., scripts/seed-demo.mjs).
--
-- Notes:
--   - Fully idempotent and safe to re-run.
--   - Does NOT change any `anon`, `authenticated`, or RLS security policies.
-- ============================================================================

grant all on table public.profiles to service_role;
grant all on table public.profile_contacts to service_role;
grant all on table public.listings to service_role;
grant all on table public.conversations to service_role;
grant all on table public.messages to service_role;
grant all on table public.saved_listings to service_role;
grant all on table public.listing_reports to service_role;
