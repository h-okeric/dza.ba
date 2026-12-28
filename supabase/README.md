# dza.ba — Supabase Setup & Migrations

This directory contains the ordered PostgreSQL migrations for **dza.ba**.

## 1. Create the Supabase Project

1. Go to [Supabase Dashboard](https://supabase.com/dashboard) and click **New project**.
2. Choose region **EU Central (Frankfurt)** (`eu-central-1`) for low latency in Bosnia & Herzegovina and EU data residency.
3. Wait for the database to finish provisioning.

## 2. Apply SQL Migrations

You can apply the migrations using **either** the Supabase Dashboard SQL Editor or the Supabase CLI.

### Option A: Supabase Dashboard SQL Editor (No CLI Required)

1. Open **SQL Editor** in your Supabase project dashboard.
2. Run each file in `supabase/migrations/` **in numerical order**:
   1. `supabase/migrations/202612230001_initial_schema.sql`
   2. `supabase/migrations/202612230002_storage_buckets.sql`
   3. `supabase/migrations/202612230003_auth_profile_trigger.sql`
   4. `supabase/migrations/202612260001_conversations_and_messages.sql`
   5. `supabase/migrations/202612260002_saved_listings.sql`
   6. `supabase/migrations/202612260003_listing_reports.sql`
   7. `supabase/migrations/202612270001_task15_schema_updates.sql`
   8. `supabase/migrations/202612270002_grant_service_role.sql`
3. Verify in **Table Editor** (`profiles`, `profile_contacts`, `listings`, `conversations`, `messages`, `saved_listings`, `listing_reports`) and **Storage** (`listing-images`, `avatars`) that all tables, RLS policies, and buckets are present.
4. Verify in **Database → Replication** (or **Realtime**) that `public.conversations` and `public.messages` are included in the `supabase_realtime` publication (added automatically by `202612260001_conversations_and_messages.sql`).

### Option B: Supabase CLI

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

## 3. Configure Local Environment Variables

1. Copy `.env.example` to `.env` in the repository root (`.env` is gitignored).
2. In Supabase Dashboard, go to **Project Settings → API** (or **Data API / API Keys**).
3. Copy your project URL and **anon / publishable** key into `.env`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> **Security Note:** Never place the `service_role` key in `.env` or any `VITE_*` variable, and never commit `.env` to Git.

## 4. Authentication Setup (Task 4)

In Supabase Dashboard, go to **Authentication → URL Configuration** and configure the following:

- **Site URL:** `http://localhost:5173` for local development (or `https://dza.ba` in production).
- **Redirect URLs** (required for email confirmation and password reset links):
  - Local development:
    - `http://localhost:5173/onboarding`
    - `http://localhost:5173/reset-password`
  - Production (replace with your deployed domain if different):
    - `https://dza.ba/onboarding`
    - `https://dza.ba/reset-password`

Ensure the **Email** provider is enabled under **Authentication → Providers** (email + password signup, confirmation emails, and password recovery). When a new user signs up, the `on_auth_user_created` trigger (`202612230003_auth_profile_trigger.sql`) automatically provisions their `public.profiles` row with `is_verified = false`.
