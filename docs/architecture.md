# dza.ba — System Architecture

## 1. Overview
**dza.ba** is a bilingual (Bosnian & English) Single Page Application (SPA) backed by Supabase and served globally via Cloudflare Workers (Static Assets).

```
Browser (React + Vite + TS + Tailwind + shadcn/ui + react-i18next)
   │
   ├── Static Assets (HTML/JS/CSS) ──► Cloudflare Workers (Static Assets, SPA fallback)
   │
   └── Data, Auth, Storage, Realtime ──► Supabase Cloud (EU Central – Frankfurt)
                                           ├── PostgreSQL + Row Level Security (RLS)
                                           ├── Supabase Auth (Individuals & Organizations)
                                           ├── Supabase Storage (Compressed WebP images)
                                           └── Supabase Realtime (Optional in-app chat)
```

## 2. Technology Stack
- **Frontend:** React + Vite + TypeScript (strict)
- **Styling & UI:** Tailwind CSS + `shadcn/ui`
- **Routing:** `react-router-dom`
- **Internationalization:** `react-i18next` (`en` and `bs` locales)
- **Client-Side Image Compression:** `browser-image-compression` (or Canvas-to-WebP pipeline)
- **Backend / BaaS:** Supabase (PostgreSQL, Auth, Storage, Realtime) — **EU Central (Frankfurt)**
- **Hosting / Deployment:** Cloudflare Workers with Static Assets (`wrangler.jsonc`)

## 3. Hosting & Deployment (Cloudflare Workers Static Assets)
Vite builds the production bundle into `dist/`. Cloudflare Workers serves `dist/` directly from the edge using `wrangler.jsonc`:

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "dza-ba",
  "compatibility_date": "2026-12-23",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "single-page-application"
  }
}
```

- **Why Workers Static Assets:** Free unlimited static asset requests, fast edge delivery in Bosnia & Herzegovina, automatic GitHub builds + PR previews, free SSL, and easy custom domain setup (`dza.ba`) via Cloudflare DNS.
- **Future Edge Extension:** If dynamic OpenGraph previews (for Viber/WhatsApp/Facebook link sharing) or Cloudflare Turnstile verification are needed later, a lightweight `src/worker.ts` can be attached via `"main"` + `"binding": "ASSETS"`.

## 4. Client-Side Image Compression Strategy
To keep mobile uploads fast and stay comfortably within Supabase's free 1 GB Storage tier:
1. Validate MIME type (`image/jpeg`, `image/png`, `image/webp`) and raw file size before processing.
2. Resize images client-side (e.g., max width/height `1280px`) and convert to **WebP** targeting **~100–250 KB**.
3. Upload compressed files to a dedicated Supabase Storage bucket (`listing-images` / `avatars`) with owner-scoped folder paths (`{user_id}/{listing_id}/{uuid}.webp`).

## 5. Planned Repository Structure
```text
dza.ba/
├── .agents/
│   ├── agents/
│   │   ├── project-manager/agent.md
│   │   ├── frontend-dev/agent.md
│   │   ├── backend-dev/agent.md
│   │   └── qa-reviewer/agent.md
│   └── rules/
│       └── project-context.md
├── docs/
│   ├── architecture.md
│   ├── i18n-guidelines.md
│   ├── requirements.md          # Created during Task 1
│   └── roadmap.md
├── public/
├── src/
│   ├── components/              # Shared & shadcn/ui components
│   ├── features/                # Feature modules (auth, listings, chat, profiles)
│   ├── hooks/
│   ├── lib/                     # Supabase client, image compression, utils
│   ├── locales/                 # en/ and bs/ translation JSON files
│   ├── pages/
│   └── types/                   # Shared & Supabase DB TypeScript types
├── supabase/
│   └── migrations/              # SQL schema & RLS migrations
├── .env.example
├── .gitignore
└── wrangler.jsonc
```

## 6. Security & Privacy Principles
- **Row Level Security (RLS):** Enabled on all Supabase tables from day one.
- **No Secrets in Repo:** Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are used in the frontend (via `.env`, ignored by Git). Never expose `service_role` keys to the browser.
- **Contact Privacy:** Sensitive contact fields (email/phone) are protected according to the privacy rules finalized in Task 1 (`docs/requirements.md`).
