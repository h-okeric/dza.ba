# dza.ba

**dza.ba** *(Bosnian **dža.ba**, from **džaba** — free)* is a bilingual (**English & Bosnian**) community web application for Bosnia & Herzegovina that connects **individuals and organizations in need** with **individuals and organizations donating goods and services for free**.

Every listing on `dza.ba` is 100% free — no selling, no fees, and no middlemen.

---

## Key Features

- **Needs & Offers (Goods & Services):** Post or browse **Offers** (*Ponude*) and **Needs** (*Potražnje*) across **9 Goods categories** (with optional item condition) and **9 Services categories**.
- **Bosnia & Herzegovina Geographic Filtering:** Two-level filtering across all **12 BiH regions** (10 FBiH Cantons, Republika Srpska, and Brčko District) and their municipalities/cities, plus an **Online / Remote** option for services.
- **Individual & Organization Accounts:** Supports both individuals (*Pojedinci*) and organizations (*Organizacije* — NGOs, charities, local initiatives, schools, religious communities), with changeable account types, public profile pages, and database-enforced **Verified Organization** badges.
- **Hybrid Donor–Recipient Communication:**
  - **In-App Realtime Chat:** Listing-scoped 1-to-1 text messaging powered by Supabase Realtime (`postgres_changes`), with live unread badges in desktop and mobile navigation.
  - **Privacy-First Direct Contact:** Optional Phone, WhatsApp, Viber, and Contact Email links stored in an RLS-protected table and visible **only to authenticated users**.
- **Client-Side WebP Image Compression:** Zero-dependency browser Canvas pipeline resizes and compresses photos (0–4 per listing to `≤ 1280px` WebP; profile avatars to `≤ 512px` WebP) before uploading to Supabase Storage, with automatic Storage cleanup on edit/delete.
- **Listing Lifecycle & Dashboard:** Manage `active`, `reserved`, `fulfilled`, and `expired` listings (30-day automatic expiration with one-click renewal), bookmark saved listings, and manage profile/contact settings from `/dashboard`.
- **Community Safety:** Authenticated users can flag listings (one report per user per listing, no self-reporting) and access **Community Safety Tips** from any page.
- **Bilingual (EN/BS), Accessible & Responsive:** Full English and Bosnian (`č, ć, đ, š, ž`) translation parity, Light/Dark/System themes, semantic accessible UI, and first-class layouts across mobile (`375px`) and desktop (`1280px+`).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, TypeScript (strict mode) |
| **Styling & UI** | Tailwind CSS v4, `shadcn/ui`, `lucide-react` |
| **Routing** | `react-router-dom` v7 (route-level code splitting via `React.lazy`) |
| **Internationalization** | `react-i18next` & `i18next` (`en` & `bs` locales) |
| **Backend / BaaS** | Supabase (PostgreSQL, Auth, Row Level Security, Storage, Realtime) — **EU Central (Frankfurt)** |
| **Hosting** | Vercel (`vercel.json` SPA rewrites & baseline security headers) |

### Architecture Overview

```text
Browser (React + Vite + TypeScript + Tailwind CSS + react-i18next)
   │
   ├── Static SPA Assets ──────────────► Vercel Edge Network (SPA rewrites + security headers)
   │
   └── Data, Auth, Storage, Realtime ──► Supabase Cloud (EU Central – Frankfurt)
                                           ├── PostgreSQL + Row Level Security (RLS)
                                           ├── Supabase Auth (Email + Password, Recovery)
                                           ├── Supabase Storage (listing-images, avatars)
                                           └── Supabase Realtime (1-to-1 listing chat)
```

---

## Repository Structure

```text
dza.ba/
├── src/
│   ├── components/         # UI primitives (shadcn/ui), layout, auth, listings, messages, dashboard, safety
│   ├── contexts/           # AuthContext, UnreadMessagesContext, SavedListingsContext
│   ├── data/               # BiH regions/cities dataset, goods & services categories
│   ├── hooks/              # Custom hooks (useAuth, useTheme, useListingsFeed, etc.)
│   ├── lib/                # Supabase client, i18n, Canvas WebP compression, data/storage helpers
│   ├── locales/            # Complete EN & BS translation JSON namespaces (common, auth, listings, messages, profile)
│   ├── pages/              # Lazy-loaded route pages (Home, Browse, Create/Edit/Detail, Messages, Dashboard, Profiles, Auth)
│   └── types/              # Strict TypeScript database & domain types
├── supabase/
│   ├── migrations/         # 6 ordered PostgreSQL schema, RLS, trigger, RPC & Storage migrations
│   └── README.md           # Detailed Supabase provisioning & migration guide
├── docs/                   # Project documentation (requirements, architecture, roadmap, history, technical notes, i18n, UI/UX)
├── .agents/                # Shared AI agent roles & project engineering rules (tracked in Git)
├── .env.example            # Environment variable template
└── vercel.json             # Vercel SPA rewrite fallback & security headers
```

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js** `20+` and **npm**
- A free [Supabase](https://supabase.com/) project (recommended region: **EU Central – Frankfurt**)

### 1. Clone & Install Dependencies

```bash
git clone <your-repo-url>
cd dza.ba
npm install
```

### 2. Set Up Supabase Database & Storage

Apply the 6 ordered SQL migrations in `supabase/migrations/` using either the **Supabase Dashboard SQL Editor** or the **Supabase CLI** (`npx supabase db push`):

1. `202612230001_initial_schema.sql` — `profiles`, `profile_contacts`, `listings`, RLS, triggers, `renew_listing` RPC
2. `202612230002_storage_buckets.sql` — `listing-images` & `avatars` buckets + owner-scoped Storage RLS
3. `202612230003_auth_profile_trigger.sql` — auto-provisions `public.profiles` on `auth.users` signup
4. `202612260001_conversations_and_messages.sql` — `conversations`, `messages`, `mark_conversation_read` RPC, Realtime publication
5. `202612260002_saved_listings.sql` — `saved_listings` bookmarks + RLS
6. `202612260003_listing_reports.sql` — immutable `listing_reports` audit log + anti-abuse RLS

See [`supabase/README.md`](supabase/README.md) for step-by-step instructions.

### 3. Configure Environment Variables

Copy `.env.example` to `.env` (gitignored) and add your Supabase project URL and **anon / publishable** key:

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> **Security:** Never place the Supabase `service_role` key in `.env` or any `VITE_*` variable, and never commit `.env` to Git.

### 4. Configure Supabase Auth URLs

In **Supabase Dashboard → Authentication → URL Configuration**, set:
- **Site URL:** `http://localhost:5173` (or your production Vercel URL)
- **Redirect URLs:**
  - `http://localhost:5173/onboarding`
  - `http://localhost:5173/reset-password`

### 5. Run the Development Server

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server with HMR |
| `npm run build` | Run TypeScript type-checking (`tsc --noEmit`) and build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the repository |
| `npm run typecheck` | Run strict TypeScript type-checking without emitting files |

---

## Deployment (Vercel)

1. Import the GitHub repository into [Vercel](https://vercel.com/) (Vite is auto-detected: build command `npm run build`, output directory `dist`).
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Project Settings → Environment Variables**.
3. Deploy — [`vercel.json`](vercel.json) automatically configures SPA deep-link rewrites (`/(.*) -> /index.html`) and baseline security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
4. Add your production URL (`https://<your-domain>/onboarding` and `https://<your-domain>/reset-password`) to **Supabase → Authentication → URL Configuration**.

---

## Security & Privacy Highlights

- **Row Level Security (RLS) Everywhere:** Explicit `REVOKE ALL` + minimal `GRANT`s and strict RLS policies on all 7 PostgreSQL tables (`profiles`, `profile_contacts`, `listings`, `conversations`, `messages`, `saved_listings`, `listing_reports`).
- **Contact Privacy:** Direct contact channels (`phone`, `whatsapp`, `viber`, `contact_email`) are isolated in `profile_contacts` with `TO authenticated` RLS so unauthenticated guests never receive private contact data.
- **Database Integrity Safeguards:** PostgreSQL triggers prevent client spoofing of `profiles.is_verified` and `listings.expires_at`, auto-reset verification if an organization changes its `account_type` or `registration_number`, and restrict renewals to the `SECURITY DEFINER` `renew_listing()` RPC.
- **Owner-Scoped Media Storage:** Uploads, updates, and deletions in `listing-images` (1 MiB cap) and `avatars` (512 KiB cap) are restricted to `{user_id}/...` paths.

---

## Documentation

- [`docs/requirements.md`](docs/requirements.md) — Finalized v1 functional requirements, BiH regions, categories, and lifecycle rules
- [`docs/architecture.md`](docs/architecture.md) — System architecture, Vercel + Supabase setup, and image compression strategy
- [`docs/roadmap.md`](docs/roadmap.md) — Milestone-by-milestone project roadmap and progress tracker
- [`docs/project-history.md`](docs/project-history.md) — Chronological decision log and completed milestones
- [`docs/technical-notes.md`](docs/technical-notes.md) — Detailed technical breakdown and Q&A notes
- [`docs/i18n-guidelines.md`](docs/i18n-guidelines.md) — English/Bosnian translation conventions and domain glossary
- [`docs/ui-ux-guidelines.md`](docs/ui-ux-guidelines.md) — Research-backed UI/UX and mobile/desktop parity guidelines
- [`supabase/README.md`](supabase/README.md) — Supabase project setup and SQL migration instructions
