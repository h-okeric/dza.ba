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
| **Routing** | `react-router-dom` (v7) | Client-side SPA routing paired with Vercel `vercel.json` SPA rewrites so deep links never 404. |
| **Internationalization** | `react-i18next` (`en` & `bs`) | Complete separation of UI copy from components; canonical keys in the DB translated client-side, supporting full Bosnian Latin diacritics (`č, ć, đ, š, ž`). |
| **Backend / BaaS** | Supabase (EU Central – Frankfurt) | Managed PostgreSQL + Auth + Row Level Security (RLS) + Storage + Realtime WebSockets in one platform, hosted in the EU for low latency in BiH and GDPR alignment. |
| **Hosting** | Vercel (Static SPA) | Zero-config Vite builds, instant GitHub auto-deploys + PR preview URLs, clean `*.vercel.app` URL, free SSL, and SPA rewrite + security header support via `vercel.json`. *(Switched from Cloudflare Workers in Task 13.)* |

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

### Task 3: Supabase Database Schema, RLS Policies & Storage
- **Functionalities Built:**
  - Complete relational schema in PostgreSQL (`public.profiles`, `public.profile_contacts`, `public.listings`) with domain `CHECK` constraints matching every BiH region, Goods/Services category, condition, org type, status, remote-service rule, and 0–4 photo limit.
  - Automatic profile provisioning on signup (`public.handle_new_user()` trigger on `auth.users`).
  - Anti-tampering organization verification trigger (`public.guard_profile_verification()`) that blocks non-admin `is_verified` edits and automatically revokes verification if an org switches to `individual` or changes its `registration_number`.
  - One-click 30-day listing renewal RPC (`public.renew_listing(target_listing_id uuid)`).
  - Public-read, owner-write Supabase Storage buckets (`listing-images` at 1 MiB max, `avatars` at 512 KiB max; WebP/JPEG/PNG only).
  - Typed Supabase JS client (`src/lib/supabase.ts`) with safe degradation when `.env` is not yet configured, backed by strict TypeScript database types (`src/types/database.ts`).
- **Technologies & Engineering Methods:**
  - **Row Level Security (RLS) Everywhere:** Enabled on all 3 tables and `storage.objects`. `profile_contacts` grants `SELECT` strictly `TO authenticated`, ensuring unauthenticated guests cannot scrape phone numbers or emails even by calling the REST API directly.
  - **Database-Enforced Invariants (`CHECK` + Triggers):** Validation lives in PostgreSQL—not just React forms—so malformed categories, >4 photos, remote physical-goods listings, or unauthorized `is_verified = true` writes are rejected at the data layer.
  - **Least-Privilege Functions (`SECURITY DEFINER` vs `SECURITY INVOKER`):** `handle_new_user` uses `SECURITY DEFINER SET search_path = public` (required to insert into `public.profiles` from `auth.users`), while `renew_listing` uses `SECURITY INVOKER` with `REVOKE ALL ... FROM public, anon` so it executes with the caller's RLS permissions and cannot be called by unauthenticated users.
  - **Prefix-Scoped Storage Policies:** Storage `INSERT`/`UPDATE`/`DELETE` policies check `(storage.foldername(name))[1] = auth.uid()::text`, guaranteeing users can only manage files inside their own `{user_id}/` folder.
  - **Targeted Composite Indexes:** Created 5 indexes on `listings` (`(status, expires_at desc, created_at desc)`, `(type, kind, category)`, `(region, city)`, partial index on `is_remote`, and `(user_id, created_at desc)`) to keep feed filtering and dashboards fast without full table scans.
- **Likely Technical Questions & Answers:**
  - *Q: Why use `SECURITY INVOKER` on `renew_listing` instead of `SECURITY DEFINER`?*
    - **A:** `SECURITY INVOKER` runs with the calling user's permissions and respects RLS automatically, minimizing privilege-escalation risk. Combined with `REVOKE ALL ... FROM public, anon` and `WHERE user_id = auth.uid()`, only the listing's authenticated owner can renew it.
  - *Q: How do you prevent one user from overwriting or deleting another user's uploaded photos?*
    - **A:** Files are stored under `{user_id}/{listing_id}/{uuid}.webp`, and Supabase `storage.objects` RLS policies enforce `(storage.foldername(name))[1] = auth.uid()::text` on `INSERT`, `UPDATE`, and `DELETE`.
  - *Q: Why enforce MIME types and file size limits on Storage buckets if you already compress images on the client?*
    - **A:** Client-side compression is for UX and bandwidth, never security—a malicious user could bypass the browser and upload directly to the Storage API. Bucket-level `file_size_limit` (1 MiB / 512 KiB) and `allowed_mime_types` (`image/webp`, `image/jpeg`, `image/png`) enforce defense-in-depth on the server.

---

### Task 4: Authentication & Account Onboarding (Individuals & Organizations)
- **Functionalities Built:**
  - End-to-end Supabase Email/Password authentication: Sign Up (`/signup`), Login (`/login`), Logout, Forgot Password (`/forgot-password`), and Password Reset (`/reset-password`).
  - Automatic profile provisioning trigger (`supabase/migrations/202612230003_auth_profile_trigger.sql`) creating a `public.profiles` row on `auth.users` insert.
  - Global `AuthContext` (`src/contexts/AuthContext.tsx`) + `useAuth` hook subscribing to `supabase.auth.onAuthStateChange` and hydrating both `profiles` and `profile_contacts`.
  - Route guards (`ProtectedRoute` with `location.state.from` return-path preservation, and `GuestOnlyRoute` for `/login`).
  - Optional `/onboarding` page supporting Individual and Organization accounts (changeable `account_type`, display name, optional default BiH region → dynamically filtered city/municipality, bio, conditional org fields + neutral "Unverified organization" notice, and logged-in-only direct contact channels).
  - Reusable BiH 12-region + municipalities/cities dataset (`src/data/bih-locations.ts`) and dedicated bilingual `auth` i18n namespace (`en` & `bs`, 143 keys each).
- **Technologies & Engineering Methods:**
  - **Dual-Mode Sign-Up Flow:** Handles both Supabase email-confirmation-enabled (`session === null` → "Check your email" screen with `emailRedirectTo: /onboarding`) and instant-login (`session !== null` → immediate redirect to `/onboarding`) without changing code.
  - **Race-Condition-Free Signup Navigation:** Kept `/signup` outside `<GuestOnlyRoute>` and guarded already-authenticated redirects inside `SignupPage` (`user && !submitting && !signupComplete`) so `onAuthStateChange('SIGNED_IN')` never preempts the post-signup redirect to `/onboarding`.
  - **Defense-in-Depth Profile Mutation:** Client code uses `Omit<ProfileUpdate, 'is_verified'>` so `is_verified` is never sent from the browser, normalizes empty strings to `null` before saving to PostgreSQL, and enforces client `maxLength` attributes aligned with DB `CHECK` constraints.
  - **Hardened `auth.users` Trigger:** `handle_new_user()` runs as `SECURITY DEFINER SET search_path = public`, sanitizes `raw_user_meta_data` (whitelisting `'organization'` vs `'individual'`, trimming/bounding `display_name` to 1–120 chars), uses `ON CONFLICT (id) DO NOTHING`, and revokes direct `EXECUTE` from `public`, `anon`, and `authenticated`.
  - **Accessible Form Primitives:** Added `Input`, `Label`, `Textarea`, `Select`, `Alert`, `PasswordInput`, and `AccountTypeSelector` with `min-h-11 sm:min-h-10` mobile touch targets, `aria-invalid`/`aria-describedby` wiring, proper heading hierarchy (`<div>` in `AlertTitle`), and Light/Dark mode tokens.
- **Likely Technical Questions & Answers:**
  - *Q: Why create the `profiles` row via a PostgreSQL trigger on `auth.users` instead of calling `supabase.from('profiles').insert(...)` from React after `signUp()`?*
    - **A:** When email confirmation is enabled, `signUp()` returns no active session yet, so a client-side `INSERT` would fail RLS (`auth.uid()` is null). An `AFTER INSERT` trigger on `auth.users` guarantees every confirmed or unconfirmed user immediately gets a valid `profiles` row safely on the server, and also works automatically if OAuth providers are added later.
  - *Q: How do you prevent a malicious user from signing up with `raw_user_meta_data: { is_verified: true }`?*
    - **A:** `handle_new_user()` intentionally ignores `is_verified` (leaving it at the column default `false`), and `guard_profile_verification()` blocks any `authenticated` or `anon` update that attempts to modify `is_verified`.
  - *Q: Why did you separate `profile_contacts` from `profiles` and still edit them together on `/onboarding`?*
    - **A:** PostgreSQL RLS operates at the row level, not easily per-column. Splitting `profile_contacts` into its own table lets `profiles` stay publicly readable (so guests can see poster names and org badges) while `profile_contacts` restricts `SELECT` strictly `TO authenticated`, preventing guest scraping of phone numbers or emails.

---

### Task 5: App Shell, Navigation & Bilingual Switcher (EN/BS)
- **Functionalities Built:**
  - Persistent responsive app shell (`AppShell`, `AppHeader`, `MobileBottomNav`, `AppFooter`) using React Router v7 layout routing (`<Route element={<AppShell />}>` + `<Outlet />`).
  - Dual-viewport navigation: full sticky desktop top bar (`>= 768px`) with active route states, `+ Post` CTA, EN/BS switcher, theme toggle, and auth-aware account controls; compact mobile top bar (`< 768px`) + fixed 5-item thumb-zone bottom bar with `env(safe-area-inset-bottom)` padding.
  - Bilingual dignity-first landing page (`HomePage`) introducing `dza.ba`, Offer (*Ponuda*) vs. Need (*Potražnja*) visual previews (color + icon + text), 3-step *"How it works"* guide, BiH coverage/privacy highlights, and auth-aware CTA band.
  - Reusable `ComingSoonPage` wired to `/post` and `/messages` until Tasks 6 and 9 land.
- **Technologies & Engineering Methods:**
  - **WCAG AA Landmark & Keyboard Architecture:** Enforced a single `<main id="main-content" tabIndex={-1}>` across every route, added a keyboard-focusable skip-to-content link, labeled every `<nav>` landmark distinctly (`aria-label` / `aria-labelledby`), and verified strict `h1` → `h2` → `h3` heading hierarchy across all pages.
  - **Touch-Target & Text-Expansion Resilience:** Enforced `>= 44px` (`min-h-11` / `min-h-12`) interactive targets on mobile for `LanguageSwitcher`, `ThemeToggle`, and `MobileBottomNav`, and tuned `md:` (`768px`) header spacing so longer Bosnian labels (`Registracija`, `Početna`, `Poruke`) never overflow or wrap awkwardly.
  - **Persistent i18n Synchronization:** `LanguageSwitcher` updates `react-i18next`, persists `dza-lang` in `localStorage`, and syncs `<html lang="en|bs">` for assistive technologies and browser hyphenation/spellcheck.
- **Likely Technical Questions & Answers:**
  - *Q: Why use a bottom navigation bar on mobile instead of a hamburger drawer?*
    - **A:** On smartphones, primary actions (*Browse*, *+ Post*, *Messages*, *Profile*) are much faster and more accessible in the natural thumb zone at the bottom of the screen, keeping the top bar clean for branding, language switching, and theme toggling—while desktop (`>= 768px`) gets a full top navigation bar.
  - *Q: Why add `tabIndex={-1}` on `<main id="main-content">` for the skip-to-content link?*
    - **A:** Some browsers scroll to `#main-content` without moving keyboard focus unless the target is programmatically focusable. `tabIndex={-1}` allows the skip link to reliably move focus into `<main>` without adding `<main>` to the normal `Tab` order.

---

### Task 6: Listing Creation & Client-Side Image Compression
- **Functionalities Built:**
  - Protected `/post` route (`<ProtectedRoute><CreateListingPage /></ProtectedRoute>`) supporting optional `?type=offer|need` pre-selection and graceful `!isSupabaseConfigured` handling.
  - Single-page structured listing form (`max-w-2xl`) with a 100% Free (*džaba*) ethos banner, visual Offer/Need and Goods/Service radio selectors, dynamic category switching (9 Goods / 9 Services), Goods-only optional `condition`, Service-only `is_remote` toggle, two-level BiH Region → City dropdowns pre-filled from profile defaults, and per-listing direct contact sharing toggles gated by configured `profile_contacts`.
  - Native client-side image compression utility (`src/lib/image-compression.ts`) and 0–4 photo drag-and-drop uploader (`ListingImageUploader.tsx`) with instant previews, size-savings badges, cover-photo reordering, and compression-in-progress submit locking.
  - Inline post-submission confirmation view summarizing the published listing with *"Post another listing"* and *"Go to Browse"* actions.
  - Dedicated `listings` i18n namespace (`src/locales/en/listings.json` & `src/locales/bs/listings.json`) with Bosnian CLDR plural forms (`_one`/`_few`/`_other`) and full diacritics.
- **Technologies & Engineering Methods:**
  - **Zero-Dependency Native Image Compression:** Uses `createImageBitmap` (with `HTMLImageElement` fallback) and HTML5 `<canvas>` to downscale images proportionally to `≤ 1280px` without upscaling, then iteratively encodes `image/webp` stepping quality from `0.82` down to `0.45` targeting `~240 KB` (with a white-background `image/jpeg` fallback and safety resize pass under the 1 MiB Storage bucket limit). Keeps bundle size lean and works offline in the browser.
  - **Atomic-Style Upload with Orphan Cleanup:** Generates `listingId = crypto.randomUUID()` client-side so photos upload directly to their final RLS-protected path (`listing-images/{user_id}/{listing_id}/{uuid}.{webp|jpg}`). If any subsequent photo upload or the PostgreSQL `INSERT` fails, `cleanupOrphanUploads()` deletes all already-uploaded Storage objects so failed submissions never leak storage quota.
  - **Async Safety & Memory Hygiene:** Tracks `isMountedRef` across async compression promises to prevent post-unmount state updates or leaked `URL.createObjectURL` handles, revokes object URLs on remove/unmount, calls `ImageBitmap.close()` in `finally`, and exposes `onCompressingChange` so the form cannot be submitted mid-compression.
  - **Accessible Form Architecture:** Uses native `<fieldset>`/`<legend>` + radio inputs for keyboard-navigable visual selectors, strict `h1` → `h2` heading hierarchy, `>= 44px` mobile touch targets, and `role="status" aria-live="polite"` for compression feedback.
- **Likely Technical Questions & Answers:**
  - *Q: Why compress images client-side in the browser instead of on a backend server?*
    - **A:** Compressing on the client before upload cuts mobile data usage by ~80–90% (often turning 3–5 MB phone photos into ~150 KB WebP files), makes uploads fast on slower connections, keeps Supabase Storage well within free/low-tier quotas, and eliminates the need for a dedicated image-processing server.
  - *Q: What happens if a user's photos upload to Supabase Storage, but the database `INSERT` fails (e.g., network drop or validation error)?*
    - **A:** We record each uploaded storage path in an array and wrap the upload + insert flow in `try/catch`; if anything fails, `supabase.storage.from('listing-images').remove(uploadedPaths)` automatically cleans up the uploaded files so no orphaned images are left behind.
  - *Q: How do you ensure the frontend form stays consistent with PostgreSQL `CHECK` constraints when users switch between Goods and Services?*
    - **A:** Switching `kind` immediately clears incompatible fields in state (`condition` → `null` for `service`; `is_remote` → `false` for `goods`; `category` reset if not valid for the new `kind`), and the submit builder normalizes empty strings to `null` before inserting.

---

### Task 7: Listings Feed, Search & Filtering
- **Functionalities Built:**
  - Full `/browse` community feed supporting filtering by listing type (`offer` / `need`), kind (`goods` / `service`), category (dynamic 9 Goods / 9 Services), optional Goods condition, two-level BiH Region → City, Online/Remote services, poster account type (`individual` / `organization`), availability status (`active` + `reserved` default, or specific), and 300ms debounced keyword search.
  - URL-synced filter state (`useSearchParams`) with dependent filter resets (`category`/`condition` on `kind` change, `city` on `region` change, `page` reset on filter change), active removable filter pills, and accessible Previous/Next pagination (12 items/page).
  - Dual-viewport responsive UX: sticky desktop filter sidebar (`lg:w-72`) + 2–3 column grid (`sm:grid-cols-2 xl:grid-cols-3`), paired with mobile horizontal quick-filter chips and a slide-over filter drawer (`ListingsFilterSheet`) showing live *"Show N listings"* counts.
  - Scannable 4-part listing cards (`ListingCard`) with lazy-loaded WebP thumbnails or intentional category-icon placeholders (for photo-less Needs/Services), Color+Icon+Text badges, bilingual relative timestamps (`Intl.RelativeTimeFormat`), and Individual / Verified Org / Unverified Org poster badges.
  - 6-card skeleton loader grid, retryable error alert, and distinct actionable empty states (*"No matching results"* with Clear filters + Post a Need vs. *"No listings yet"*).
- **Technologies & Engineering Methods:**
  - **Dynamic PostgREST `!inner` Join for Related-Table Filtering:** Filtering `listings` by `profiles.account_type` switches the select from a standard left join to `profiles!listings_user_id_fkey!inner(...)` so PostgREST filters parent rows accurately and `{ count: 'exact' }` matches the filtered result set, while explicitly projecting only public profile columns (`id, display_name, account_type, is_verified, avatar_url` — never `profile_contacts`).
  - **Safe PostgREST `.or()` / `ILIKE` Sanitization & Out-of-Bounds Clamping:** `sanitizeSearchQuery()` strips `,`, `(`, `)`, `*`, caps length to 120 chars, and escapes PostgreSQL `ILIKE` special characters (`\`, `%`, `_`) so user punctuation cannot inject filter syntax or trigger wildcard scans. Out-of-range page URLs (`PGRST103` / HTTP 416) are caught and automatically clamped via `replace: true` instead of trapping users on an error screen.
  - **Stale-Response Guard & Accessible Modal Drawer:** `requestIdRef` discards out-of-order async responses when users toggle filters rapidly. `ListingsFilterSheet` implements `role="dialog"`, `aria-modal="true"`, `Tab`/`Shift+Tab` focus trapping, `onCloseRef` focus stability, Escape/backdrop dismissal, body scroll lock, and a `matchMedia('(min-width: 1024px)')` listener that auto-closes the drawer if resized to desktop.
- **Likely Technical Questions & Answers:**
  - *Q: Why store filter state in URL query parameters (`useSearchParams`) instead of plain React `useState`?*
    - **A:** URL-synced filters make filtered views shareable (e.g., sending someone a link to Sarajevo clothing offers), preserve filter state across browser Back/Forward navigation from a listing detail page, and survive page reloads cleanly.
  - *Q: Why switch to an `!inner` join on `profiles` only when filtering by `account_type`?*
    - **A:** In PostgREST/Supabase, a default foreign-table join behaves like a `LEFT JOIN`—filtering on a joined column nulls out the nested object without removing the parent `listings` row, which breaks pagination counts. Using `!inner` converts it to an `INNER JOIN` so both rows and `count: 'exact'` reflect only matching accounts.
  - *Q: How do you prevent special characters in keyword search from breaking Supabase `.or()` queries?*
    - **A:** PostgREST parses commas, parentheses, and asterisks as filter syntax in `.or()`, and PostgreSQL `ILIKE` treats `%`, `_`, and `\` as wildcards/escapes. Our sanitizer strips structural characters and escapes `ILIKE` metacharacters before constructing the query.

---

### Task 8: Listing Detail Page & Owner Management
- **Functionalities Built:**
  - Full responsive `/listings/:id` detail page (`ListingDetailPage`) with a 2-column desktop layout (`lg:grid-cols-[minmax(0,1fr)_22rem]`, sticky right rail) and stacked mobile layout, skeleton loader, invalid-UUID / not-found handling, retryable error state, and post-edit `listingUpdated` confirmation banner.
  - 0–4 photo gallery (`ListingPhotoGallery`) with a category-icon placeholder when 0 photos exist, thumbnail strip (`aria-current="true"`), Prev/Next controls, and an accessible fullscreen lightbox modal.
  - Poster identity card showing Individual vs. Verified Organization (green check) vs. Unverified Organization (calm neutral notice), optional org details (with safe `http:`/`https:` URL validation), and *"Member since [Year]"*.
  - Owner Management panel (visible only when `user?.id === listing.user_id`): quick status transitions (`Active` / `Reserved` / `Fulfilled` with expired-listing guard), one-click **Renew for 30 days** calling `supabase.rpc('renew_listing')`, **Edit listing** (`/listings/:id/edit`), and permanent **Delete listing** (`DeleteListingDialog`) with automatic Supabase Storage cleanup and `/browse` redirect (`listingDeleted` alert).
  - Protected owner-only `/listings/:id/edit` page (`EditListingPage`) reusing a generalized `ListingImageUploader<T>` that seamlessly combines existing remote photos and newly compressed client-side WebP uploads.
- **Technologies & Engineering Methods:**
  - **Transactional-Style Storage Cleanup & Rollback (`src/lib/listing-storage.ts`):** Because PostgreSQL and Supabase Storage are separate systems (no distributed transaction), mutations follow strict failure-safe ordering:
    - *Delete:* Delete the `public.listings` row first; only after DB deletion succeeds, remove associated `listing-images` objects (so a failed DB delete never leaves a live listing with broken photos).
    - *Edit:* Upload new compressed photos → update `public.listings` with `.select('id').single()` → if the DB update fails or matches 0 rows, delete newly uploaded paths to prevent orphans; if it succeeds, delete only removed old URLs.
  - **Defense-in-Depth URL & Path Validation:** `extractListingImageStoragePath()` validates `parsed.origin` against `VITE_SUPABASE_URL`, strips query/hash strings, decodes segments safely, and rejects traversal tokens (`.`, `..`, `/`, `\`). `getSafeExternalUrl()` strictly allows `http:`/`https:` to prevent `javascript:`/`data:` XSS on organization website links.
  - **Accessible Modal Architecture:** Both `DeleteListingDialog` and the `ListingPhotoGallery` lightbox enforce `role="dialog"`, `aria-modal="true"`, Escape/backdrop dismissal, `Tab`/`Shift+Tab` focus trapping, body scroll lock, focus restoration, and stable `onCloseRef` dependencies.
- **Likely Technical Questions & Answers:**
  - *Q: How do you avoid orphaned images or broken image links when editing or deleting a listing across PostgreSQL and Supabase Storage?*
    - **A:** On delete, we delete the PostgreSQL row first and clean up Storage objects only after the DB delete succeeds. On edit, we upload new files first, run the DB `UPDATE` with `.select('id').single()`, roll back newly uploaded files if the update fails, and delete removed old files only after the DB update commits.
  - *Q: Why disable the "Active" and "Reserved" status buttons when a listing's `expires_at` is in the past?*
    - **A:** Changing `status` to `'active'` without extending `expires_at` leaves the listing expired in feed queries (`expires_at > now()`). Requiring the owner to click **"Renew for 30 days"** invokes the `renew_listing` PostgreSQL RPC, which atomically sets both `status = 'active'` and `expires_at = now() + interval '30 days'`.

---

### Task 9: Donor–Recipient Communication Flow
- **Functionalities Built:**
  - Hybrid donor–recipient communication on `/listings/:id` (`ListingDetailPage`): logged-in non-owners see a **"Connect with poster"** card with **"Message poster"** (or **"Open conversation"** if a thread already exists) plus only the direct contact channels (**Phone**, **WhatsApp**, **Viber**, **Email**) that the poster both configured in `profile_contacts` and enabled (`share_*`) on that listing. Guests continue to see a privacy-first Sign In prompt and never trigger `profile_contacts` queries.
  - Full bilingual `/messages` inbox and Realtime 1-to-1 chat (`MessagesPage`, `ConversationList`, `ChatThread`, `MessageComposer`) with split-pane desktop layout (`lg:grid-cols-[340px_minmax(0,1fr)]`) and stacked single-pane mobile layout with a `>= 44px` Back button.
  - Draft-first conversation flow (`/messages/new?listing=<id>`): prevents empty conversation rows until the first message is actually sent, guards against self-messaging or closed listings, and auto-redirects if a thread already exists.
  - Listing lifecycle awareness inside chat: `Reserved` listings display an informational banner while remaining open; `Fulfilled` and `Expired` listings render existing history read-only with a calm notice and disabled composer.
  - Live unread message count badge (`UnreadMessagesContext`, capped at `9+`) in both desktop `AppHeader` and mobile `MobileBottomNav`, updated via Supabase Realtime and cleared automatically via `mark_conversation_read` when viewing a thread.
- **Technologies & Engineering Methods:**
  - **Participant-Only RLS & Database-Enforced Chat Integrity (`202612260001_conversations_and_messages.sql`):**
    - `public.conversations` enforces `UNIQUE (listing_id, inquirer_id)`, `CHECK (poster_id <> inquirer_id)`, and a `BEFORE INSERT` trigger (`validate_conversation_insert`) verifying `poster_id = listings.user_id` and that the listing is open (`status in ('active', 'reserved') and expires_at > now()`).
    - `public.messages` enforces trimmed `body` length `1–1500`, requires `read_at is null` on `INSERT` (preventing senders from forging read receipts to suppress unread badges), uses an immutable-columns `BEFORE UPDATE` trigger (`guard_message_update`) so only recipients can set `read_at`, and updates `conversations.last_message_at` via a `SECURITY DEFINER` `AFTER INSERT` trigger (`bump_conversation_last_message_at`, execute revoked from `public, anon, authenticated`).
    - `public.mark_conversation_read(p_conversation_id uuid)` (`SECURITY DEFINER`, `set search_path = public`, `REVOKE ALL FROM public, anon; GRANT EXECUTE TO authenticated`) marks all unread incoming messages in a thread read in one atomic call.
  - **Supabase Realtime (`postgres_changes`) & Deduplication:** `public.conversations` and `public.messages` are added idempotently to `supabase_realtime`. The active thread subscribes to `messages` filtered by `conversation_id=eq.<id>` with `id`-based deduplication (`mergeMessageById`), while inbox and global unread state subscribe to `INSERT` and `UPDATE` events to keep multi-tab unread indicators synchronized.
  - **Safe Direct Contact Link Sanitization (`src/lib/contact-links.ts`):** Normalizes local BiH phone numbers (`06...` → `3876...`) and strips all non-digit characters for `tel:`, `https://wa.me/`, and `viber://chat?number=%2B...`; validates `contact_email` against a strict regex rejecting `?`, `&`, `#`, `<`, `>`, quotes, and backslashes to prevent `mailto:` query-parameter injection.
- **Likely Technical Questions & Answers:**
  - *Q: Why not allow users to `UPDATE` the `conversations` table directly to bump `last_message_at`?*
    - **A:** Allowing client `UPDATE` on `conversations` would require careful column guards to prevent tampering with `poster_id`, `inquirer_id`, or `listing_id`. Instead, `conversations` has no `UPDATE` RLS policy at all, and an `AFTER INSERT` `SECURITY DEFINER` trigger on `messages` automatically updates `last_message_at` whenever a valid message is inserted.
  - *Q: How do you prevent a sender from suppressing the recipient's unread notification badge?*
    - **A:** The `messages` `INSERT` RLS policy explicitly enforces `read_at is null`, and the `UPDATE` policy requires `sender_id <> auth.uid()`. Only the recipient (or `mark_conversation_read` called by the recipient) can transition `read_at` from `NULL` to a timestamp.
  - *Q: Why use a draft route (`/messages/new?listing=...`) instead of creating the conversation row on button click?*
    - **A:** Creating a `conversations` row on click would pollute both users' inboxes with empty 0-message threads whenever someone clicks "Message poster" and backs out. Draft mode validates the listing and checks for an existing thread first, only inserting the `conversations` row when the first message is actually submitted.

---

---

### Task 10: User/Organization Profiles & My Listings Dashboard
- **Functionalities Built:**
  - **Public Profile Pages (`/profiles/:id`, `PublicProfilePage`):** Accessible to both guests and logged-in users; displays avatar/logo (or Individual/Organization fallback), `display_name`, account type badge, Verified/Unverified Organization notice, localized member-since date, BiH region/city, bio, organization details (`org_type`, `address`, sanitized `website_url`), community stats (open listings + fulfilled exchanges), logged-in-only direct contact links (or guest sign-in prompt), and a responsive grid of the user/org's active & reserved listings. Poster links on `ListingDetailPage` and participant links in `ChatThread` navigate directly to `/profiles/:id`.
  - **Saved Listings / Bookmarks (`saved_listings`):** Added bookmark toggle button (`SaveListingButton`) on `ListingCard` and `ListingDetailPage`, backed by `SavedListingsContext` (optimistic UI with rollback on error, guest redirect to `/login` preserving `state: { from: location }`).
  - **Private Account Dashboard (`/dashboard`, `DashboardPage`):** Protected route with URL-synced `?tab=listings|saved|settings` tabs, full ARIA `tablist`/`tab`/`tabpanel` keyboard navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`), profile summary header, View Public Profile link, `+ Post` CTA, and Sign Out button (providing full mobile account sign-out).
    - **My Listings (`MyListingsTab`):** Filter pills with counts (`All`, `Active`, `Reserved`, `Fulfilled`, `Expired`, grouping past-`expires_at` active listings under `Expired`), inline Edit, quick status transitions (Active/Reserved/Fulfilled), one-click **Renew for 30 days** (`renew_listing` RPC), and Delete with `DeleteListingDialog` + Storage cleanup.
    - **Saved Listings (`SavedListingsTab`):** Displays bookmarked listings with immediate unsave removal, plus graceful "Listing no longer available" cards with idempotent `unsave(listingId)` cleanup when a saved listing later expires and is hidden by RLS.
    - **Profile Settings (`ProfileSettingsTab`):** Client-side compressed avatar/logo upload (`≤ 512px` WebP) and removal with Storage cleanup, changeable `individual`/`organization` selector with Verified Organization reset warning, shared/org/contact fields, and strict `is_verified` omission.
  - **Navigation Continuity:** Updated `AppHeader` (with avatar thumbnail) and `MobileBottomNav` to route logged-in users directly to `/dashboard` instead of `/onboarding`.
- **Technologies & Engineering Methods:**
  - **Bookmarks Schema & RLS (`202612260002_saved_listings.sql`):** Composite primary key `(user_id, listing_id)` prevents duplicate bookmarks; `ON DELETE CASCADE` cleans up bookmarks automatically if a listing or profile is deleted; `anon` privileges are revoked, `UPDATE` is revoked from `authenticated`, and `INSERT` RLS verifies via `EXISTS` that the referenced listing is `active` or `reserved` and `expires_at > now()`.
  - **Safe Storage & External URL Handling (`src/lib/profiles.ts`):** `extractAvatarStoragePath()` validates `VITE_SUPABASE_URL` origin and rejects path traversal (`..`, `/`, `\`) before deleting old avatars; avatar upload rolls back the newly uploaded object if the DB `UPDATE` fails and clears the rollback path immediately after DB commit so post-commit errors cannot delete live avatars. `getSafeExternalUrl()` strictly allows `http:`/`https:` protocols for organization `website_url` links to prevent `javascript:` XSS.
  - **Accessible Card Composition (`ListingCard.tsx`):** Refactored cards to `<article>` with `<SaveListingButton>` as a positioned sibling of `<Link>` rather than nesting a `<button>` inside an `<a>`, maintaining valid HTML semantics and `>= 44px` touch targets.
- **Likely Technical Questions & Answers:**
  - *Q: What happens in the Saved Listings tab if a listing the user bookmarked later expires or is deleted?*
    - **A:** If the listing is deleted, `ON DELETE CASCADE` removes the `saved_listings` row automatically. If it expires (and the viewer isn't the owner), `listings` RLS returns `null` for the joined listing while keeping `saved_listings.listing_id` intact—our UI renders a calm "Listing no longer available" card with an idempotent **Remove from saved** button (`unsave(listingId)`).
  - *Q: How do you prevent a user from accidentally losing their Verified Organization badge or forging `is_verified` from Profile Settings?*
    - **A:** All client `profiles` updates use `Omit<ProfileUpdate, 'is_verified'>` so `is_verified` is never sent by the browser, while the PostgreSQL trigger (`guard_profile_verification()`) blocks unauthorized `is_verified` mutations and auto-resets `is_verified = false` if a verified org switches to `individual` or changes `registration_number`. The UI also displays a prominent warning banner whenever a verified org touches those fields before saving.
  - *Q: Why is `SaveListingButton` placed as a sibling of `<Link>` inside `<article>` instead of inside the card link?*
    - **A:** Nesting interactive elements (`<button>` inside `<a>`) violates HTML/WCAG accessibility standards and breaks screen readers and keyboard focus. Rendering the card as `<article>` with the bookmark button positioned as a sibling keeps both the card link and bookmark toggle independently keyboard-accessible.

---

### Task 11: Safety Features — Listing Reporting & Community Safety Tips
- **Functionalities Built:**
  - **Listing Reporting (`listing_reports` + `ReportListingDialog`):** Authenticated non-owners can report any publicly visible (`active`, `reserved`, or `fulfilled`) listing from `ListingDetailPage` via an accessible modal with 5 predefined reasons (`asking_for_money`, `spam_scam`, `inappropriate`, `already_fulfilled`, `other`) and a 500-character details field (optional for specific reasons, required with min 10 chars for `other`). Guests see a consistent sign-in redirect link preserving `state: { from: location }`; owners never see reporting controls. Once reported, the UI shows a calm *"You reported this listing"* status indicator.
  - **Community Safety Tips (`SafetyTipsDialog` & `SafetyTipsTrigger`):** Accessible bilingual modal reachable from both `AppFooter` (every page on mobile and desktop) and `ListingDetailPage` (right next to the Connect/Report actions), summarizing 5 core safety practices tailored to `dza.ba` (100% free — never pay, meet in safe public places, protect personal info, check organization verification badges, report suspicious activity).
- **Technologies & Engineering Methods:**
  - **Immutable Audit Log & Database-Level Enforcement (`202612260003_listing_reports.sql`):** Revokes all privileges from `public`/`anon` and grants only `SELECT` and `INSERT` to `authenticated` (no `UPDATE`/`DELETE` policies, and `Update: never` in `src/types/database.ts`). Unique `(listing_id, reporter_id)` prevents spam flooding; `INSERT` RLS checks `reporter_id = auth.uid()` and verifies via `EXISTS` that the target listing belongs to a different user (`l.user_id <> auth.uid()`) and is publicly visible. PostgreSQL `CHECK` constraints mirror client validation (`char_length(btrim(details)) between 1 and 500` and `>= 10` when `reason = 'other'`).
  - **Accessible Modal Architecture & Race-Condition Safety:** Both `ReportListingDialog` and `SafetyTipsDialog` implement keyboard focus trapping (`Tab`/`Shift+Tab`), `Escape` & backdrop dismissal, body scroll locking with unmount cleanup, return-focus to the trigger button, `role="dialog"` / `aria-modal="true"`, `>= 44px` mobile touch targets, and `max-h-[90vh] overflow-y-auto` scrolling on short viewports. `ReportListingDialog` prevents double-submits via a synchronous `isSubmittingRef`, maps Postgres `23505` duplicate errors gracefully to the "already reported" state, and `ListingDetailPage` derives `reportDialogOpen = reportDialogListingId === listing.id` so route changes automatically close the dialog without `useEffect`.
- **Likely Technical Questions & Answers:**
  - *Q: Why do you allow `SELECT` on `listing_reports` for `authenticated` users if admins review reports in Supabase?*
    - **A:** The `SELECT` policy is strictly scoped to `reporter_id = auth.uid()`, so users can never see anyone else's reports—only whether *they* already reported a given listing. That lets the UI show *"You reported this listing"* up front instead of letting them fill out the form again and hit a duplicate error.
  - *Q: How do you prevent users from spamming reports or reporting their own listings via direct API calls?*
    - **A:** Both protections are enforced in PostgreSQL, not just React: a `UNIQUE (listing_id, reporter_id)` constraint guarantees at most one report per user per listing, and the `INSERT` RLS `WITH CHECK` clause requires `l.user_id <> auth.uid()` and `l.status in ('active', 'reserved', 'fulfilled')`. Because `UPDATE` and `DELETE` are revoked from `authenticated`, users also cannot tamper with or erase submitted reports.
  - *Q: Why enforce the 10-character minimum for `reason = 'other'` in both SQL and React?*
    - **A:** Client validation gives immediate, accessible feedback (`role="alert"`) without a network round-trip, while the PostgreSQL `CHECK` constraint (`reason <> 'other' or (details is not null and char_length(btrim(details)) >= 10)`) guarantees data quality even if someone calls the Supabase REST API directly.

---

---

### Task 12: Full Code, Accessibility, RLS & EN/BS Translation Audit
- **Functionalities & Hardening Delivered:**
  - **Full-Codebase Static Audit:** Verified 100% EN/BS key and `{{interpolation}}` parity across all 5 namespaces (764 keys, 14 valid Bosnian `_few` plural keys, 0 missing diacritics, 0 hardcoded JSX/ARIA strings), single-`<main>` / heading hierarchy across all pages, modal focus-trap & keyboard accessibility across all 5 dialogs/sheets, and zero `any` / `dangerouslySetInnerHTML` / `service_role` usage.
  - **Listing Expiration Guard (`guard_listing_expires_at` + `SECURITY DEFINER` `renew_listing`):** Closed a direct-API bypass where an authenticated user could write an arbitrary future `expires_at` on `listings`. Client `INSERT`s now always normalize `expires_at` to `now() + interval '30 days'`, direct client `UPDATE`s to `expires_at` raise `insufficient_privilege`, and `public.renew_listing(uuid)` executes as `SECURITY DEFINER` (`SET search_path = public`) with an explicit `auth.uid()` ownership check.
  - **Defense-in-Depth SQL Grants & Strict DB Types:** Aligned earlier migrations (`profiles`, `profile_contacts`, `listings`, `conversations`, `messages`) with explicit `REVOKE ALL ... FROM public, anon, authenticated` followed by least-privilege per-verb `GRANT`s, and tightened `saved_listings.Update` to `never` in `src/types/database.ts`.
  - **Realtime Subscription Stability & Route Code Splitting:** Prevented `MessagesPage` from tearing down and recreating the `inbox-updates:${user.id}` Supabase Realtime channel on every thread switch by storing `conversationId` and `isDraftRoute` in refs read by `refreshInboxSilently`. Split all 14 route pages in `src/App.tsx` with `React.lazy` + `<Suspense>` (backed by bilingual `common:status.loading` in an accessible `role="status"` fallback), reducing the initial JS bundle from `859.07 kB` to `692.41 kB` (`205.49 kB` gzip).
  - **Mobile Accessibility & Design Token Consistency:** Standardized mobile touch targets (`min-h-11` / `>= 44px`) in `AppFooter`, `DeleteListingDialog`, and `ListingsFilterSheet`, updated `AppFooter`'s signed-in account link to `/dashboard`, added `env(safe-area-inset-bottom)` clearance to `ListingsFilterSheet`'s sticky footer, and added `--need-solid-foreground` (`text-need-solid-foreground`) in `src/index.css` to replace raw `text-white` on solid Need buttons.
  - **Dead-Code Inventory (Documented & Deferred):** Cataloged unused scaffold items (`src/pages/ComingSoonPage.tsx`, `src/features/.gitkeep`, `common:nav.themeLabel`, `common:comingSoon.*`) for removal in a dedicated cleanup step.
- **Technologies & Engineering Methods:**
  - **PostgreSQL `current_user` vs. `SECURITY DEFINER` Pattern:** Inside `guard_listing_expires_at()`, checking `current_user in ('authenticated', 'anon')` reliably distinguishes direct PostgREST client writes from trusted `SECURITY DEFINER` RPCs (`renew_listing`) and admin/service-role operations—without trusting client-supplied parameters.
  - **React Ref-Stabilized Realtime Subscriptions:** Decoupling active-route state (`conversationIdRef`, `isDraftRouteRef`) from the `useEffect` dependency array keeps a single persistent WebSocket channel open while users browse multiple conversations.
  - **Nested `<SuspenseOutlet />` Route Splitting:** Placing `<Suspense>` on a nested layout route inside `<AppShell />` keeps the header, bottom navigation, and theme/language controls mounted without layout shift during lazy chunk fetches.
- **Likely Technical Questions & Answers:**
  - *Q: Why did you convert `renew_listing` to `SECURITY DEFINER` when adding `guard_listing_expires_at()`?*
    - **A:** Because if `renew_listing` stayed `SECURITY INVOKER`, it would execute as `current_user = 'authenticated'`, and the trigger blocking direct client updates to `expires_at` would block `renew_listing` too. Making `renew_listing` `SECURITY DEFINER` with `SET search_path = public` and an explicit `WHERE id = target_listing_id AND user_id = auth.uid()` check lets the trigger block arbitrary PostgREST `UPDATE`s on `expires_at` while allowing owners to safely renew for 30 days through the RPC.
  - *Q: Why add explicit `REVOKE` statements if Row Level Security (RLS) already denies unauthorized actions?*
    - **A:** Defense in depth. Supabase grants broad default table privileges (`ALL`) to `anon` and `authenticated` and relies on RLS to filter rows. Explicitly revoking unused verbs (e.g., `DELETE` on `profiles`/`messages`, `UPDATE`/`DELETE` on `conversations`, all verbs for `anon` on `profile_contacts`/`conversations`/`messages`) guarantees that even a future misconfigured RLS policy cannot accidentally expose disallowed operations.
  - *Q: How did you prevent the Realtime inbox channel from re-subscribing every time a user clicks a different chat thread?*
    - **A:** Previously `refreshInboxSilently` closed over `conversationId` and `isDraftRoute` in its `useCallback` dependencies, which caused the subscription `useEffect` to clean up and reconnect on every navigation. Storing those values in React refs synced via `useEffect` lets the callback always read the latest active thread while keeping the WebSocket subscription stable for the user's session.

---

### Task 13: Supabase & Vercel Hosting Setup
- **Functionalities & Infrastructure Delivered:**
  - **Vercel SPA Configuration (`vercel.json`):** Configured SPA fallback rewrites (`/(.*)` → `/index.html`) so direct navigation and browser refreshes on client-side routes (`/browse`, `/listings/:id`, `/dashboard`, `/messages`) always resolve cleanly, alongside baseline HTTP security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`).
  - **Cloudflare Wrangler Cleanup:** Deleted `wrangler.jsonc`, uninstalled `wrangler` (and its 39 transitive packages), removed the legacy `deploy` script, and aligned `eslint.config.js` and `.gitignore` to `.vercel/`.
  - **Live Supabase Provisioning (EU Central – Frankfurt):** Provisioned the production PostgreSQL database with Data API and automatic RLS enabled on the `public` schema, executed all 6 ordered SQL migrations (7 tables, strict RLS policies, triggers, RPCs, 2 Storage buckets, and `supabase_realtime` publication), and configured Auth `Site URL` + `/onboarding` and `/reset-password` redirect allowlists for both production (`*.vercel.app`) and local dev (`http://localhost:5173`).
  - **Live Verification:** Confirmed production build on Vercel with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, verified SPA deep-link refresh on `/browse`, and confirmed live Supabase connectivity with zero configuration warnings.
- **Technologies & Engineering Methods:**
  - **Build-Time `VITE_*` Environment Injection:** Vite only bundles environment variables prefixed with `VITE_` into client code (`import.meta.env.VITE_SUPABASE_URL`, `import.meta.env.VITE_SUPABASE_ANON_KEY`), preventing accidental leakage of server-side secrets (such as `SUPABASE_SERVICE_ROLE_KEY` injected by platform integrations) into browser bundles.
  - **Auth Redirect Allowlisting:** Explicitly whitelisting `/onboarding` and `/reset-password` in Supabase Authentication prevents open-redirect phishing attacks while ensuring email confirmation and password-recovery links land on the intended SPA routes.
- **Likely Technical Questions & Answers:**
  - *Q: Why did you choose Vercel + Supabase instead of hosting both frontend and backend on a single provider (e.g., all-Cloudflare)?*
    - **A:** Cloudflare provides low-level primitives (Workers, D1 SQLite without RLS, R2 requiring a payment method, Durable Objects for custom WebSockets), which would require building custom authentication, a full REST API layer, and WebSocket chat servers from scratch. Pairing **Vercel** (zero-config Vite CDN + instant GitHub deploys) with **Supabase** (turnkey PostgreSQL + RLS + Auth + Storage + Realtime in EU Central – Frankfurt) keeps the architecture secure, maintainable, and 100% free with no credit card required.
  - *Q: How does client-side routing work in production on Vercel without returning 404 errors?*
    - **A:** Vercel serves built static files from `dist/` first, and `vercel.json` defines a catch-all rewrite (`/(.*)` → `/index.html`) so any deep link or page refresh (such as `/browse` or `/listings/<uuid>`) returns `index.html`, allowing `react-router-dom` to mount the matching route client-side.
  - *Q: Why is it safe to expose `VITE_SUPABASE_ANON_KEY` in the frontend bundle?*
    - **A:** The Supabase `anon` key is designed to be public and only grants the `anon` PostgreSQL role. Every table in `dza.ba` has Row Level Security (RLS) enabled and explicit least-privilege `REVOKE`/`GRANT` rules—so unauthenticated clients can only read public profile/listing metadata and can never access `profile_contacts`, `conversations`, `messages`, `saved_listings`, or `listing_reports`, nor mutate other users' data.

---

## Task 14 & Task 15 — Live Functional Testing, Bug Fixes & Post-Test Enhancements
- **Functionalities Added / Refined:**
  - Conducted a 9-phase live end-to-end functional test on the deployed Vercel + Supabase Frankfurt stack (`docs/qa-functional-testing.md`), switched from the Supabase ↔ Vercel Marketplace integration to clean manual `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` Config variables and manual Auth URL allowlists.
  - Added **key-based live i18n error/warning re-translation** (`src/lib/i18n-message.ts`), `email_address_invalid` (`400`) auth error mapping, wider `max-w-2xl` `AuthLayout`, removal of `"(optional)"` suffixes, `ProfileAvatar` with `onError` fallback + `MessagesPage` participant refresh, WCAG AA high-contrast Unverified Org & Status badges (`src/lib/badge-styles.ts`), WhatsApp/Viber SVG icons + automatic BiH/international phone formatting (`src/lib/contact-links.ts`).
  - Simplified Goods condition to mandatory **`New` / `Used`** (migrating legacy rows), added optional **`quantity` (`1–999`) + `"No fixed limit"` (`is_unlimited`)** with DB mutual-exclusivity constraints, and added **self-service permanent Account Deletion** (`DeleteAccountDialog` + `public.delete_my_account()` RPC + Storage cleanup).
- **Technologies & Methods:**
  - PostgreSQL idempotent schema migration (`202612270001_task15_schema_updates.sql`), `SECURITY DEFINER` RPC with `set search_path = public, auth` and `auth.uid()` guard, `ON DELETE CASCADE` integrity across all 7 public tables, and React Router public-route navigation prior to local `signOut` to avoid `<ProtectedRoute>` redirect races.
- **Likely Defense Q&A:**
  - *Q: How do you let a user permanently delete their Supabase Auth account from a static SPA without exposing the `service_role` key?*
    - **A:** We created a `SECURITY DEFINER` PostgreSQL function `public.delete_my_account()` that checks `auth.uid() is not null`, deletes only `auth.users where id = auth.uid()` (relying on `ON DELETE CASCADE` across all 7 tables), revokes execute from `public`/`anon`, and grants execute only to `authenticated`. The browser first performs best-effort Storage cleanup (`avatars` & `listing-images`) via the Storage API while still authenticated, calls the RPC, navigates to `/`, and clears the local session.
  - *Q: Why did active error messages stay in the old language when switching EN ↔ BS, and how did you fix it?*
    - **A:** Previously some form states stored the already-translated string (`t(...)`). We introduced a lightweight `TranslatableMessage` (`{ key, params }`) pattern so state holds translation keys and `t()` runs during render, making every alert re-translate live.

---

## Task 15b — Warm Editorial Neighborhood Board UI Redesign & Brand Copy Cleanup
- **Functionalities & Visual System Delivered:**
  - **Design System Overhaul (`src/index.css`, `index.html`, `src/lib/badge-styles.ts`):** Replaced the default Tailwind emerald/Inter look with a custom **Warm Editorial Neighborhood Board** visual language prototyped in Google Labs Stitch: **Limestone, Burnt Copper, River Slate-Teal & Harvest Ochre** semantic Light/Dark tokens (all WCAG AA verified, including Dark Mode `--destructive: #F26B6F` on `#1A1714` at 6.04:1), **Newsreader** editorial serif headings + **Public Sans** UI typography (both with full Bosnian Latin Extended `č, ć, đ, š, ž`), flat paper `1px` hairline borders, archival `4px`/`6px` corners, and `dza.ba` ink-stamp wordmark.
  - **Use-First Home Page & Mission Dialog (`HomePage.tsx`, `MissionDialog.tsx`):** Rebuilt the landing page into an immediately actionable community board featuring a compact hero + underlined *"Read our full mission →"* accessible modal (`MissionDialog`, also linked in `AppFooter`), a Warm Stone quick-search/region/Offer-Need bar navigating directly to URL-filtered `/browse`, scrollable category chips, and a live 6-card **"Latest on the Board"** feed powered by `fetchListingsFeed`.
  - **Signature Feed & Detail Craft (`BrowsePage.tsx`, `ListingCard.tsx`, `ListingDetailPage.tsx`, `ListingPhotoGallery.tsx`):** Unified `ListingCard` (`4:3` photo or Warm Stone category placeholder, square `SaveListingButton`, serif title, hairline metadata footer), Warm Stone sticky filter sidebar, editorial pagination, crisp-bordered gallery/lightbox, and sticky Poster + Warm Stone *"Connect with Poster"* sidebar.
  - **Brand Copy Alignment:** Removed all `džaba` pun text across `index.html` and `src/locales/{en,bs}/*.json` (0 occurrences), preserving `dza.ba` strictly as the brand name with 100% EN/BS key parity.
- **Technologies & Engineering Methods:**
  - **Semantic CSS Token Propagation (Tailwind v4 `@theme inline`):** Updating `:root` and `.dark` CSS custom properties in `src/index.css` re-themed all 14 routes coherently without duplicating color classes or breaking Supabase/i18n logic.
  - **Controlled Design-to-Code Translation:** Used Google Stitch solely for art direction and token exploration rather than pasting raw AI HTML, preserving strict TypeScript types, `react-i18next` keys, RLS-aware interactions, focus-trapped modals, and `>= 44px` mobile touch targets.
- **Likely Defense Q&A:**
  - *Q: How did you redesign the entire 14-page application without breaking authentication, filters, or translations?*
    - **A:** Because our UI primitives and pages consume semantic CSS tokens (`bg-background`, `bg-card`, `text-primary`, `bg-offer-bg`, etc.) defined in `src/index.css`, updating the central token layer and typography immediately re-skinned the whole app. We then selectively upgraded the layout and surface craft of the App Shell, Home, Browse, and Listing Detail views while keeping all existing hooks (`useListingsFeed`, `useAuth`, `useSavedListings`) and `react-i18next` keys untouched.
  - *Q: How did you ensure the new editorial typography and color palette remained accessible in both English and Bosnian, Light and Dark mode?*
    - **A:** We selected `Newsreader` and `Public Sans` specifically for full Latin Extended support (`č, ć, đ, š, ž`), verified WCAG AA (`>= 4.5:1`) contrast ratios across all Light and Dark token pairs (including catching and fixing Dark Mode `--destructive` contrast during QA), and enforced `>= 44px` (`min-h-11` / `size-11`) mobile touch targets.

---

*(Tasks 16–18 will be appended here automatically as each milestone is completed.)*
