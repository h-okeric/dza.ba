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
3. Verify in **Table Editor** (`profiles`, `profile_contacts`, `listings`) and **Storage** (`listing-images`, `avatars`) that all tables, RLS policies, and buckets are present.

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
