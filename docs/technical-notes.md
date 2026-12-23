# dza.ba — Technical Notes & Presentation Prep Log

> **Purpose:** Living technical record maintained after **every completed task**. Captures functionalities built, technologies/libraries chosen, design patterns, security practices, and concise **"Why we did it this way"** explanations.
>
> At the end of the project (Task 12), this file will be compiled into a polished final **Project Summary & Technical Q&A Guide** so the entire team is prepared for any technical questions during grading or presentation.

---

## High-Level Architecture & Stack Rationale

| Layer | Technology | Why We Chose It |
| :--- | :--- | :--- |
| **Frontend** | React 19 + Vite + TypeScript (strict) | Fast HMR/builds, strong static type safety across UI and database types, industry-standard SPA architecture. |
| **Styling & UI** | Tailwind CSS v4 + `shadcn/ui` | Utility-first responsive styling with accessible, owned-source Radix-based primitives (no bloated black-box UI library) and clean Light/Dark CSS custom properties. |
| **Routing** | `react-router-dom` (v7) | Client-side SPA routing paired with Cloudflare Workers `single-page-application` fallback so deep links never 404. |
| **Internationalization** | `react-i18next` (`en` & `bs`) | Complete separation of UI copy from components; canonical keys in the DB translated client-side, supporting full Bosnian Latin diacritics (`č, ć, đ, š, ž`). |
| **Backend / BaaS** | Supabase (EU Central – Frankfurt) | Managed PostgreSQL + Auth + Row Level Security (RLS) + Storage + Realtime WebSockets in one platform, hosted in the EU for low latency in BiH and GDPR alignment. |
| **Hosting** | Cloudflare Workers (Static Assets) | Global edge delivery (fast in BiH), unlimited free static asset requests, built-in SPA fallback via `wrangler.jsonc`, and optional future edge Worker extensibility. |

---

## Task-by-Task Technical Breakdown

### Task 1: Requirements, Domain Modeling & UI/UX Specification
- **Functionalities Defined:**
  - Dual-dimension listing model: `type` (`need` | `offer`) × `kind` (`goods` | `service`), strictly 100% free (*besplatno / džaba*).
  - Hybrid communication flow: Supabase Realtime 1-to-1 text chat (max 1,500 chars) + optional direct external channels (Phone, WhatsApp, Viber, Contact Email) gated strictly to authenticated users.
  - Two-level BiH geographic model: 12 top-level regions (10 FBiH Cantons + Republika Srpska + Brčko District) → dynamically filtered cities/municipalities, plus `is_remote` flag for online services.
  - 9 Goods categories (with optional `condition`: `new`, `like_new`, `used`, `needs_minor_repair`) and 9 Services categories.
  - Unified accounts for `individual` and `organization` (changeable account type, admin-controlled `is_verified` badge with DB trigger safeguard, non-blocking "Unverified organization" notice).
  - Listing lifecycle (`active`, `reserved`, `fulfilled`, `expired`), 30-day automatic expiration with one-click renewal, 0–4 compressed WebP photos with storage cleanup, and 1-report-per-user-per-listing moderation table.
- **Design & Engineering Methods:**
  - **Canonical Keys over Localized DB Values:** Storing keys like `sarajevo` or `clothing_footwear` in PostgreSQL instead of English/Bosnian text ensures filters, analytics, and indexes work identically regardless of the user's selected language.
  - **Privacy by Architecture (RLS Separation):** Direct contact info is designed into a separate RLS-protected `profile_contacts` table rather than hiding columns only in the frontend, preventing unauthenticated API scraping.
  - **Dignity-First & Mobile/Desktop Parity:** Documented in `docs/ui-ux-guidelines.md` (color + icon + text badges for accessibility, WCAG AA contrast, equal mobile ~375px and desktop ~1280px+ layouts).
- **Likely Technical Questions & Answers:**
  - *Q: Why store contact details in a separate table (`profile_contacts`) instead of columns on `profiles`?*
    - **A:** PostgreSQL Row Level Security operates at the row level. Keeping public profile fields (`display_name`, `avatar_url`, `account_type`) in `profiles` and sensitive contact fields (`phone`, `whatsapp`, `viber`, `contact_email`) in `profile_contacts` lets guests view public listings/profiles while guaranteeing at the database level that unauthenticated requests can never read private contact data.
  - *Q: How do you prevent organizations from forging a "Verified" badge?*
    - **A:** `is_verified` is blocked from user `UPDATE` via RLS/privileges (admin-only), and a PostgreSQL trigger resets `is_verified = false` if a verified organization switches to `individual` or changes its `registration_number`.

---

### Task 2: Frontend Scaffolding, UI Kit, i18n, Theme & Hosting Config
- **Functionalities Built:**
  - Working SPA scaffold with React Router (`/`, `/browse`, and bilingual `*` 404 fallback).
  - Persistent **English (`en`, default) / Bosnian (`bs`)** language switcher syncing `localStorage` (`dza-lang`) and `<html lang="...">`.
  - Persistent **Light / Dark / System** theme toggle (`localStorage` key `dza-theme`) with zero-flash (anti-FOUC) initialization.
  - Starter `shadcn/ui` component primitives (`Button`, `Card`, `Badge` with semantic `offer` & `need` variants).
  - Cloudflare Workers Static Assets deployment configuration (`wrangler.jsonc`) and safe environment template (`.env.example`).
- **Technologies & Configuration Methods:**
  - **TypeScript Strict Mode + `@/*` Path Aliases:** Configured `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, and `@/*` → `./src/*` identically across `tsconfig.app.json`, `tsconfig.json`, and `vite.config.ts` (`import.meta.dirname`) for clean, refactor-safe imports.
  - **Tailwind CSS v4 (`@tailwindcss/vite`) + OKLCH Tokens:** Uses CSS-first Tailwind v4 configuration (`src/index.css`) with `@custom-variant dark (&:where(.dark, .dark *));` and perceptually uniform OKLCH color tokens for WCAG AA contrast in both Light and Dark modes.
  - **Anti-FOUC Dark Mode Pattern:** A tiny inline `<script>` in `index.html` reads `localStorage` / `prefers-color-scheme` and applies the `.dark` class *before* React mounts, preventing a white screen flash on dark-mode reloads.
  - **SPA Fallback on Edge Hosting:** `wrangler.jsonc` sets `"not_found_handling": "single-page-application"` so direct navigation or page refreshes on client routes (like `/browse` or `/listings/123`) serve `index.html` instead of a 404 from the edge.
  - **Automated Quality Gates:** Standardized `npm run typecheck`, `npm run lint` (ESLint flat config with React Hooks & React Refresh plugins), and `npm run build` scripts verified after every task.
- **Likely Technical Questions & Answers:**
  - *Q: Why did you choose `shadcn/ui` instead of a traditional component library like MUI or Bootstrap?*
    - **A:** `shadcn/ui` copies accessible, Radix-backed component code directly into `src/components/ui/`. We own the code, bundle only what we use (smaller JS payload on mobile), and can customize semantic variants (like `offer` and `need` badges) directly with Tailwind tokens.
  - *Q: How do you prevent a "flash of wrong theme" when a dark-mode user refreshes the page?*
    - **A:** An inline synchronous script in `index.html` checks `localStorage` and `window.matchMedia('(prefers-color-scheme: dark)')` and toggles the `dark` class on `<html>` before the browser paints the React bundle.
  - *Q: How does SPA routing work in production on Cloudflare Workers?*
    - **A:** Vite builds static assets into `dist/`. `wrangler.jsonc` configures Cloudflare Workers Static Assets with `"not_found_handling": "single-page-application"`, so any non-asset URL falls back to `index.html` and `react-router-dom` renders the matching view.

---

*(Tasks 3–12 will be appended here automatically as each milestone is completed.)*
