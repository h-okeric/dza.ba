# dza.ba — Project History & Decision Log

> **Purpose:** Running log of completed milestones, architectural/product decisions, and key files created or modified. Every agent and teammate should check this file alongside `docs/roadmap.md` before starting a new task so we never repeat work or re-litigate settled decisions.
>
> **Maintenance Rule:** Updated by `project-manager` at the end of every completed task (and whenever significant project-wide conventions or decisions are added).

---

## Completed Milestones

### 2026-12-23 — Project Setup & Agent Configuration
- **Commit:** `80a2d9a` (*Initial project structure.*)
- **Summary:** Bootstrapped repository structure, `.gitignore`, team agent definitions, and baseline engineering docs.
- **Key Decisions:**
  - Tech stack locked in: React + Vite + TypeScript (strict), Tailwind CSS + `shadcn/ui`, `react-i18next` (EN/BS), Supabase (PostgreSQL, Auth, RLS, Storage, Realtime in EU Central / Frankfurt), Cloudflare Workers Static Assets (`wrangler.jsonc`).
  - `.agents/` and `docs/` stay tracked in Git so all teammates share identical agents, rules, and documentation.
  - Agents never run `git commit` or `git push` automatically; each roadmap task maps to a user-reviewed commit.
- **Key Files:**
  - `.agents/rules/project-context.md`
  - `.agents/agents/{project-manager,frontend-dev,backend-dev,qa-reviewer}/agent.md`
  - `docs/architecture.md`, `docs/i18n-guidelines.md`, `docs/roadmap.md`, `.gitignore`

---

### 2026-12-23 — Task 1: Requirements & Feature Specification (Discovery Session)
- **Commit:** `ce5dfae` (*Task 1 finished, finalizing requirements, and setting UI/UX guidelines.*)
- **Status:** Complete (`[x]` in `docs/roadmap.md`)
- **Summary:** Finalized all v1 functional requirements and documented research-backed UI/UX guidelines for mobile/desktop parity.
- **Key Decisions:**
  - **100% Free Ethos:** Every listing is strictly free (*besplatno / džaba*), classified by `type` (`need` | `offer`) and `kind` (`goods` | `service`).
  - **Hybrid Communication + Privacy:** Listing-scoped 1-to-1 text chat via Supabase Realtime (max 1,500 chars, no chat attachments in v1) **plus** optional direct contact links (Phone, WhatsApp, Viber, Contact Email) strictly gated to authenticated users via RLS (`profile_contacts`).
  - **BiH Geography:** Two-level hierarchy — 12 top-level BiH regions (10 FBiH Cantons + Republika Srpska + Brčko District) and dynamically filtered cities/municipalities, plus `is_remote` for online/remote services.
  - **Categories & Condition:** 9 Goods categories (+ optional `condition`: `new`, `like_new`, `used`, `needs_minor_repair`) and 9 Services categories, stored as canonical keys and translated via `react-i18next`.
  - **Accounts & Org Verification:** Changeable `individual` / `organization` account type; optional default region/city; organizations can post immediately with an *"Unverified organization"* notice until admin-verified (`is_verified` read-only via RLS, auto-reset via trigger if switching to `individual` or editing `registration_number`).
  - **Listing Lifecycle & Media:** Statuses `active`, `reserved`, `fulfilled`, `expired`; 30-day expiration with one-click renewal; 0–4 photos per listing compressed client-side to WebP (`≤ 1280px`) with Storage cleanup on delete/remove.
  - **Safety & Reporting:** One report per user per listing in `listing_reports` with 5 predefined reasons + optional 500-char details.
  - **UI/UX Standard:** Equal first-class support for mobile (~375px) and desktop (~1280px+) documented in `docs/ui-ux-guidelines.md`.
- **Key Files:**
  - `docs/requirements.md`
  - `docs/ui-ux-guidelines.md`
  - `docs/roadmap.md` (marked Task 1 complete; refined Task 3 & Task 9 scopes)
  - `.agents/rules/project-context.md` & `.agents/agents/project-manager/agent.md`

---

### 2026-12-23 — Task 2: Frontend Scaffolding, UI Kit & Hosting Config
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Scaffolded the React + Vite + TypeScript (strict) application with Tailwind CSS v4, `shadcn/ui`, `react-router-dom`, bilingual `react-i18next` (EN/BS), Light/Dark theme support, `.env.example`, and Cloudflare Workers Static Assets (`wrangler.jsonc`). Verified by `qa-reviewer` (`typecheck`, `lint`, `build` all passed with 0 errors/warnings).
- **Key Decisions:**
  - **Package Manager:** Standardized on `npm` (`package-lock.json` tracked) for zero-friction team onboarding.
  - **Default Language:** English (`en`) default & fallback, Bosnian (`bs`) supported with full Latin diacritics (`č, ć, đ, š, ž`), persisted in `localStorage` (`dza-lang`) and synced to `<html lang>`.
  - **Theme:** Light & Dark mode supported (`light` / `dark` / `system`, persisted in `localStorage` as `dza-theme`) with an inline anti-FOUC script in `index.html`, warm WCAG AA OKLCH tokens, emerald/teal primary, and semantic Offer/Need tokens.
  - **Hosting:** `wrangler.jsonc` configured for Cloudflare Workers Static Assets (`./dist` + `single-page-application` fallback) with `wrangler` installed as a `devDependency` and `npm run deploy` script.
  - **Minor Follow-ups for Task 5/7 (from QA):** Ensure heading hierarchy (`h1` → `h2` → `h3`) on `BrowsePage` and bump `LanguageSwitcher` mobile button height to `min-h-11 sm:min-h-9` (44px touch target).
- **Key Files:**
  - `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `components.json`
  - `index.html`, `public/favicon.svg`, `src/index.css`, `src/lib/utils.ts`, `src/lib/i18n.ts`
  - `src/locales/en/common.json`, `src/locales/bs/common.json`
  - `src/components/ui/{button,card,badge}.tsx`, `src/components/{theme-provider,theme-toggle,language-switcher,scaffold-header}.tsx`, `src/hooks/useTheme.ts`
  - `src/pages/{HomePage,BrowsePage,NotFoundPage}.tsx`, `src/App.tsx`, `src/main.tsx`
  - `.env.example`, `wrangler.jsonc`

---

### 2026-12-23 — Task 3: Supabase Database Schema, RLS Policies & Storage
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Created PostgreSQL migrations for `profiles`, `profile_contacts`, `listings`, triggers, indexes, strict RLS policies, `renew_listing` RPC, and `listing-images`/`avatars` storage buckets; added `supabase/README.md`, `@supabase/supabase-js` client (`src/lib/supabase.ts`), and strict TypeScript DB types (`src/types/database.ts`). Passed `qa-reviewer` security & build audit (including explicit `REVOKE ... FROM public, anon` hardening on `renew_listing`).
- **Key Decisions:**
  - **Verification Integrity:** `guard_profile_verification()` blocks `authenticated`/`anon` from mutating `is_verified` and automatically resets `is_verified = false` if a verified org switches to `individual` or changes `registration_number`.
  - **Contact Privacy:** `profile_contacts` is separated from `profiles` with `FOR SELECT TO authenticated` RLS so `anon` (guests) have zero database-level read access.
  - **Listing Visibility:** `listings` RLS allows public `SELECT` on `active`, `reserved`, and `fulfilled` (so direct links & chat headers stay legible when a listing is fulfilled) while feed queries filter `status in ('active', 'reserved')` and `expires_at > now()`; `expired` listings are private to owners.
  - **Storage Security:** `listing-images` (1 MiB cap) and `avatars` (512 KiB cap) restrict uploads/updates/deletes strictly to `{user_id}/...` via `(storage.foldername(name))[1] = auth.uid()::text`.
  - **Frontend DX Notes for Tasks 4 & 10 (from QA):** Always omit `is_verified` from client `profiles` `UPDATE` payloads (so the DB trigger handles auto-reset cleanly), and normalize empty contact form inputs to `null` before saving to `profile_contacts`.
- **Key Files:**
  - `supabase/migrations/202612230001_initial_schema.sql`
  - `supabase/migrations/202612230002_storage_buckets.sql`
  - `supabase/README.md`
  - `src/types/database.ts`, `src/lib/supabase.ts`, `src/vite-env.d.ts`
  - `package.json`, `package-lock.json` (`@supabase/supabase-js`)

---

### 2026-12-23 — Task 4: Authentication & Account Onboarding (Individuals & Organizations)
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Implemented full bilingual (EN/BS) Supabase authentication (sign-up, login, logout, forgot/reset password), automatic `auth.users` → `public.profiles` trigger migration, `AuthContext` + route guards, reusable BiH regions/cities dataset, accessible UI form primitives, and optional `/onboarding` profile & organization setup. Passed `qa-reviewer` audit after resolving an instant-session signup redirect race condition and 4 accessibility/validation polish items (`typecheck`, `lint`, `build`, and EN/BS key parity all passed).
- **Key Decisions:**
  - **Auto-Profile Trigger (`202612230003_auth_profile_trigger.sql`):** `SECURITY DEFINER` trigger `public.handle_new_user()` automatically creates `public.profiles` on `auth.users` insert using validated `raw_user_meta_data` (`account_type` defaults to `'individual'`, `display_name` falls back to email prefix/`'User'` bounded to 1–120 chars), omitting `is_verified` (always `false`) and revoking direct execute from `public, anon, authenticated`.
  - **Flexible Email Confirmation & Local Dev Support:** Sign-up passes `emailRedirectTo: ${window.location.origin}/onboarding` and handles both instant-session login (redirects straight to `/onboarding`) and email-confirmation-required mode ("Check your email" panel). Pages degrade gracefully with an informational banner when `!isSupabaseConfigured`.
  - **Strict DB Contract on Client:** `OnboardingPage` strictly omits `is_verified` from all `profiles` writes, normalizes empty strings to `null` for optional `profiles` and `profile_contacts` fields, clears org-only fields when switching back to `individual`, and enforces DB-matching `maxLength` attributes.
  - **BiH Locations Shared Dataset:** Added `src/data/bih-locations.ts` covering all 12 BiH regions and municipalities/cities (reusable in Tasks 6, 7, and 10).
  - **Avatar Upload Deferred:** Kept Task 4 focused on auth and profile/org metadata; client-side WebP avatar upload will be added alongside the shared image compression utility in Tasks 6/10.
- **Key Files:**
  - `supabase/migrations/202612230003_auth_profile_trigger.sql`, `supabase/README.md`
  - `src/data/bih-locations.ts`, `src/lib/auth-errors.ts`
  - `src/contexts/AuthContext.tsx`, `src/hooks/useAuth.ts`
  - `src/components/auth/{ProtectedRoute,GuestOnlyRoute,AuthLayout,AccountTypeSelector,PasswordInput}.tsx`
  - `src/components/ui/{input,label,textarea,select,alert}.tsx`
  - `src/pages/{LoginPage,SignupPage,ForgotPasswordPage,ResetPasswordPage,OnboardingPage,BrowsePage}.tsx`
  - `src/locales/en/auth.json`, `src/locales/bs/auth.json`, `src/locales/en/common.json`, `src/locales/bs/common.json`, `src/lib/i18n.ts`
  - `src/App.tsx`, `src/components/scaffold-header.tsx`

---

### 2026-12-23 — Task 5: App Shell, Navigation & Bilingual Switcher (EN/BS)
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Built the full responsive application shell (`AppShell`, `AppHeader`, `MobileBottomNav`, `AppFooter`), replaced the Task 2 scaffold landing page with a warm, dignity-first bilingual `HomePage`, added `ComingSoonPage` placeholders for upcoming `/post` and `/messages` routes, bumped mobile touch targets on `LanguageSwitcher` and `ThemeToggle` to `>= 44px`, and cleaned up heading hierarchy & single-`<main>` landmarks across all pages. Passed `qa-reviewer` audit (`typecheck`, `lint`, `build`, accessibility, and 111/111 EN/BS key parity all passed) plus 3 responsive/a11y polish improvements.
- **Key Decisions:**
  - **Mobile/Desktop Navigation Parity:** Desktop (`>= 768px`) renders a full sticky top navigation bar with `+ Post` CTA, account controls, `LanguageSwitcher`, and `ThemeToggle`; Mobile (`< 768px`) renders a compact top bar (logo + EN/BS + theme) paired with a fixed 5-item thumb-zone `MobileBottomNav` (`Home`, `Browse`, `Post`, `Messages`, `Profile`/`Sign in`) and safe-area bottom clearance (`pb-[calc(4.5rem+env(safe-area-inset-bottom))]`).
  - **Single-Landmark Layout Route:** Wrapped all app routes in `<Route element={<AppShell />}>` in `src/App.tsx` with a skip-to-content link targeting `<main id="main-content" tabIndex={-1}>`, removing the temporary `scaffold-header.tsx` and nested `<main>` tags.
  - **Upcoming Route Continuity:** Added `ComingSoonPage` for `/post` (Task 6) and `/messages` (Task 9) so every navigation link resolves cleanly without 404s.
- **Key Files:**
  - `src/components/layout/{AppShell,AppHeader,MobileBottomNav,AppFooter}.tsx`
  - `src/pages/{HomePage,ComingSoonPage,BrowsePage,NotFoundPage}.tsx`
  - `src/components/{language-switcher,theme-toggle}.tsx`, `src/components/auth/AuthLayout.tsx`
  - `src/App.tsx`, `src/locales/en/common.json`, `src/locales/bs/common.json`
  - Deleted: `src/components/scaffold-header.tsx`

---

### 2026-12-24 — Task 6: Listing Creation & Client-Side Image Compression
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Built the protected `/post` listing creation page (`CreateListingPage`), reusable categories/conditions dataset (`listing-categories.ts`), native Canvas/WebP client-side image compression utility (`image-compression.ts`), accessible 0–4 photo uploader (`ListingImageUploader`), and bilingual `listings` i18n namespace (`en` & `bs`). Passed `qa-reviewer` re-verification audit (`typecheck`, `lint`, `build`, EN/BS parity, a11y, and storage/DB contract checks all passed) after resolving 7 QA items (compression-vs-submit race condition, unmount memory leak guard, heading hierarchy, mobile touch targets, quality floor loop, ARIA live regions, and Bosnian paucal grammar).
- **Key Decisions:**
  - **Single-Page Form & Post-Submit Confirmation:** Built a centered `max-w-2xl` single-page form with visual Offer/Need & Goods/Service selectors, pre-filled BiH region/city from profile defaults, and an inline confirmation card ("Post another listing" / "Go to Browse") until the Browse feed (Task 7) and Listing Detail page (Task 8) are implemented.
  - **Zero-Dependency Client-Side Image Compression:** Implemented using native `createImageBitmap` (with `HTMLImageElement` fallback) and HTML5 `<canvas>`, resizing proportionally to `≤ 1280px` (never upscaling) and stepping WebP quality down toward ~240 KB (with JPEG fallback and safety downscale under the 1 MiB bucket cap). Presets support both listings (`≤ 1280px`) and future avatars (`≤ 512px`, Task 10).
  - **Orphan-Free Storage Upload:** Generates `listingId = crypto.randomUUID()` client-side, uploads compressed photos to `listing-images/{user_id}/{listing_id}/{uuid}.{webp|jpg}`, inserts into `public.listings`, and automatically removes any uploaded storage objects if an upload or DB insert fails.
  - **Strict Contact Privacy & DB Alignment:** Fetches `profile_contacts` on mount, only allows toggling configured channels, and enforces all DB `CHECK` constraints (`condition` cleared for `service`, `is_remote` cleared for `goods`, `region`+`city` required unless `is_remote`).
- **Key Files:**
  - `src/data/listing-categories.ts`
  - `src/lib/image-compression.ts`
  - `src/components/listings/ListingImageUploader.tsx`
  - `src/pages/CreateListingPage.tsx`
  - `src/locales/en/listings.json`, `src/locales/bs/listings.json`
  - `src/lib/i18n.ts`, `src/App.tsx`

---

### 2026-12-24 — Task 7: Listings Feed, Search & Filtering
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Built the full responsive `/browse` feed (`BrowsePage`), URL-synced filter state & debounced search hook (`useListingsFeed`), Supabase feed query & sanitizer (`listings-feed.ts`), bilingual relative-time helper (`format-relative-time.ts`), 4-part listing cards with category-icon placeholders (`ListingCard`, `ListingCategoryIcon`), loading skeletons (`ListingCardSkeleton`), shared filter controls (`ListingsFilterControls`), accessible mobile slide-over filter sheet (`ListingsFilterSheet`), and `/listings/:id` placeholder route (`ComingSoonPage`). Passed `qa-reviewer` re-verification audit (`typecheck`, `lint`, `build`, EN/BS parity, a11y, and PostgREST edge-case checks all passed) after resolving 9 QA items (out-of-bounds `PGRST103` page clamping, filter sheet focus stability & keyboard focus trap, `ILIKE` wildcard sanitization, mobile touch targets, desktop-resize scroll-lock guard, and legacy key cleanup).
- **Key Decisions:**
  - **URL-Synced Filters (`useSearchParams`):** All feed filters (`q`, `type`, `kind`, `category`, `condition`, `region`, `city`, `remote`, `account`, `status`, `page`) are stored in the URL so filtered searches are shareable, bookmarkable, and survive refresh/back navigation.
  - **PostgREST `!inner` Join & Safe Search:** Uses `profiles!listings_user_id_fkey!inner(...)` only when filtering by `account_type` so `count: 'exact'` and pagination stay accurate; sanitizes `,`, `(`, `)`, `*` and escapes `\`, `%`, `_` before building `.or()` `ILIKE` filters, and auto-clamps `PGRST103` out-of-bounds pages via `replace: true`.
  - **Mobile/Desktop Filter Parity:** Desktop (`>= 1024px`) displays a sticky left filter sidebar paired with a 2–3 column card grid; Mobile/tablet (`< 1024px`) displays horizontal quick-filter chips + a slide-over `role="dialog"` sheet with focus trap, Escape/backdrop close, and *"Show N listings"* live count.
  - **Card Navigation Continuity:** Every card links to `/listings/:id`, wired to `ComingSoonPage` (`feature="listingDetail"`) until Task 8 replaces it with the full Listing Detail view.
- **Key Files:**
  - `src/lib/listings-feed.ts`, `src/lib/format-relative-time.ts`, `src/hooks/useListingsFeed.ts`
  - `src/components/listings/{ListingCard,ListingCardSkeleton,ListingCategoryIcon,ListingsFilterControls,ListingsFilterSheet}.tsx`
  - `src/pages/{BrowsePage,ComingSoonPage}.tsx`, `src/App.tsx`
  - `src/locales/{en,bs}/listings.json`, `src/locales/{en,bs}/common.json`

---

### 2026-12-24 — Task 8: Listing Detail Page & Owner Management
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Built the full `/listings/:id` detail view (`ListingDetailPage`), 0–4 photo gallery with accessible lightbox (`ListingPhotoGallery`), owner delete confirmation dialog with Storage cleanup (`DeleteListingDialog`), protected owner-only edit page `/listings/:id/edit` (`EditListingPage`), reusable Storage/detail helpers (`listing-storage.ts`, `listing-detail.ts`), generalized `ListingImageUploader` for existing + new photos, wired `CreateListingPage`'s confirmation card to `/listings/:id`, and added `listingDeleted` feedback on `BrowsePage`. Passed `qa-reviewer` re-verification audit (`typecheck`, `lint`, `build`, EN/BS parity, security, and a11y all passed) after resolving 5 QA items (expired/past-`expires_at` status guard, mobile touch targets, gallery `<section>` landmark, Storage URL origin check, and `.select('id').single()` rollback check on edit save).
- **Key Decisions:**
  - **Dedicated `/listings/:id/edit` Route:** Reuses the Task 6 form structure and generalized `ListingImageUploader<T>` (supporting `ExistingImageItem | UploadedImageItem`) so owners can reorder/remove existing photos and add compressed WebP photos seamlessly on mobile and desktop.
  - **Safe Storage Cleanup & Rollback Order:** On Delete, the DB row is deleted first and then all `image_urls` are removed from `listing-images` Storage. On Edit, newly added photos upload first → DB updates (with `.select('id').single()`) → on failure, newly uploaded paths are rolled back; on success, only removed old URLs are deleted from Storage. `extractListingImageStoragePath` verifies `VITE_SUPABASE_URL` origin and rejects path traversal (`..`).
  - **Expired Status Integrity:** When a listing's `expires_at` is in the past, `Active` and `Reserved` quick-status buttons are disabled and owners are directed to **"Renew for 30 days"** (`supabase.rpc('renew_listing')`), preventing misleading status updates on expired rows.
  - **Clean Task 9 Boundary:** Non-owners see the privacy-first guest Sign In prompt (preserving `state: { from: location }`) or a calm logged-in preview card noting that Realtime in-app chat and direct contact links arrive in Task 9.
- **Key Files:**
  - `src/lib/listing-storage.ts`, `src/lib/listing-detail.ts`
  - `src/components/listings/{ListingPhotoGallery,DeleteListingDialog,ListingImageUploader}.tsx`
  - `src/pages/{ListingDetailPage,EditListingPage,CreateListingPage,BrowsePage}.tsx`, `src/App.tsx`
  - `src/locales/{en,bs}/listings.json`, `src/locales/{en,bs}/common.json`

---

### 2026-12-26 — Task 9: Donor–Recipient Communication Flow
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Implemented the hybrid communication flow: Supabase migration for listing-scoped 1-to-1 `conversations` & `messages` with strict participant-only RLS, integrity triggers, `mark_conversation_read` RPC, and `supabase_realtime` publication; typed messaging data layer (`messages.ts`) and sanitized direct contact link builders (`contact-links.ts`); logged-in-only **"Connect with poster"** card (direct Phone/WhatsApp/Viber/Email links + "Message poster" / "Open conversation") on `ListingDetailPage`; responsive split-pane desktop / stacked mobile `/messages` inbox & Realtime chat view (`MessagesPage`, `ConversationList`, `ChatThread`, `MessageComposer`); live unread message badge in `AppHeader` & `MobileBottomNav` (`UnreadMessagesContext`); and bilingual `messages` namespace (`en` & `bs`). Passed `qa-reviewer` re-verification audit (`PASS` — 0 Critical, 0 High, 0 Medium, 0 Low; `typecheck`, `lint`, `build`, and EN/BS key parity all passed) after resolving 6 QA items (`read_at is null` on `messages` `INSERT` RLS, strict `mailto:` email regex, multi-tab Realtime `UPDATE` sync, mobile `sr-only` `<h1>`, 44px dismiss touch target, and IME composition guard).
- **Key Decisions:**
  - **Draft-First Conversation Creation:** Clicking **"Message poster"** opens `/messages/new?listing=<id>` (or jumps straight to an existing thread if one exists) and only inserts the `conversations` row once the user sends their first message, avoiding empty orphan threads.
  - **Closed-Listing Read-Only Threads:** Existing conversations on `fulfilled` or `expired` listings remain readable (`SELECT` allowed) so users never lose pickup notes, while new conversations and new messages are blocked at both DB (trigger/RLS) and UI levels with a calm status banner.
  - **No `UPDATE` Policy on `conversations`:** Conversation participants and listing links are immutable; `last_message_at` is bumped by a `SECURITY DEFINER` `AFTER INSERT` trigger on `messages`, and client code uses select-first + insert + `23505` fallback instead of `.upsert()`.
  - **Live Unread Navigation Badge:** `UnreadMessagesProvider` subscribes to `postgres_changes` (`INSERT`/`UPDATE`) on `public.messages` and displays a `9+`-capped unread pill with bilingual `aria-label` in both desktop `AppHeader` and mobile `MobileBottomNav`.
- **Key Files:**
  - `supabase/migrations/202612260001_conversations_and_messages.sql`, `supabase/README.md`, `src/types/database.ts`
  - `src/lib/{contact-links,messages}.ts`
  - `src/contexts/UnreadMessagesContext.tsx`, `src/hooks/useUnreadMessages.ts`
  - `src/components/messages/{ConversationList,ChatThread,MessageComposer}.tsx`
  - `src/pages/{MessagesPage,ListingDetailPage}.tsx`, `src/components/layout/{AppHeader,MobileBottomNav}.tsx`, `src/App.tsx`
  - `src/locales/{en,bs}/messages.json`, `src/locales/{en,bs}/listings.json`, `src/locales/{en,bs}/common.json`, `src/lib/i18n.ts`

---

### 2026-12-26 — Task 10: User/Organization Profiles & My Listings Dashboard
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Implemented public Individual/Organization profile pages (`/profiles/:id`), saved/bookmarked listings (`saved_listings` table + strict RLS + app-wide `SavedListingsContext` + `SaveListingButton` on cards & detail view), and the protected `/dashboard` with URL-synced `?tab=listings|saved|settings` tabs (My Listings with effective-expiration grouping and inline Edit/Status/Renew/Delete actions, Saved Listings with stale-bookmark cleanup, and Profile Settings with client-side WebP avatar upload/removal + Verified Organization reset warning). Updated `AppHeader` and `MobileBottomNav` to route logged-in users to `/dashboard`, and linked poster/participant names on `ListingDetailPage` and `ChatThread` to `/profiles/:id`. Passed `qa-reviewer` audit (`PASS` — 0 Critical, 0 High, 0 Medium; 4 Low polish items applied and re-verified with `typecheck`, `lint`, and `build`).
- **Key Decisions:**
  - **Bookmarks (`saved_listings`) RLS & Stale Handling:** Added `202612260002_saved_listings.sql` with composite PK `(user_id, listing_id)`, `anon` revoked, no `UPDATE` policy, and `INSERT` restricted to `active`/`reserved` non-expired listings. `SavedListingsTab` handles expired/RLS-hidden joined `listings === null` rows gracefully with an idempotent `unsave(listingId)` removal action.
  - **Public Profile Privacy & Safe External Links:** `/profiles/:id` displays `profile_contacts` (Phone/WhatsApp/Viber/Email via `contact-links.ts`) strictly to authenticated users (guests see a sign-in prompt), and validates organization `website_url` strictly to `http:`/`https:` before rendering clickable links.
  - **Avatar Upload & Storage Cleanup:** Uses the existing `avatars` bucket and `AVATAR_IMAGE_COMPRESSION_OPTIONS` (`≤ 512px` WebP, under 512 KiB cap), validates `VITE_SUPABASE_URL` origin & path traversal on cleanup, clears rollback path after DB commit, and deletes the previous avatar after replacement or removal.
  - **Verified Org Safeguard & Mobile Account UX:** `ProfileSettingsTab` strictly omits `is_verified` from all `profiles` writes, warns verified organizations before switching to `individual` or changing `registration_number`, and provides a dedicated Sign Out button in `/dashboard` so mobile users (`< 768px`) have full account management.
- **Key Files:**
  - `supabase/migrations/202612260002_saved_listings.sql`, `supabase/README.md`, `src/types/database.ts`
  - `src/lib/{saved-listings,profiles}.ts`, `src/contexts/SavedListingsContext.tsx`, `src/hooks/useSavedListings.ts`
  - `src/components/listings/{SaveListingButton,ListingCard}.tsx`
  - `src/components/dashboard/{MyListingsTab,SavedListingsTab,ProfileSettingsTab}.tsx`
  - `src/pages/{PublicProfilePage,DashboardPage,ListingDetailPage}.tsx`, `src/components/messages/ChatThread.tsx`
  - `src/components/layout/{AppHeader,MobileBottomNav}.tsx`, `src/App.tsx`
  - `src/locales/{en,bs}/profile.json`, `src/locales/{en,bs}/common.json`, `src/locales/{en,bs}/listings.json`, `src/lib/i18n.ts`

---

### 2026-12-26 — Task 11: Safety Features — Listing Reporting & Community Safety Tips
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Implemented the `listing_reports` table and strict immutable RLS migration (`202612260003_listing_reports.sql`), typed reporting data layer (`listing-reports.ts`), accessible bilingual **"Report listing"** modal (`ReportListingDialog`), bilingual **Community Safety Tips** modal & trigger (`SafetyTipsDialog`), and integrations on `ListingDetailPage` and `AppFooter`. Passed `qa-reviewer` audit (`PASS` — 0 Critical, 0 High, 0 Medium; 2 Low polish tweaks applied and re-verified with `typecheck`, `lint`, and `build`).
- **Key Decisions:**
  - **Immutable Reporting Audit Log & Anti-Abuse RLS:** `public.listing_reports` revokes all privileges from `public`/`anon`, grants only `SELECT` and `INSERT` to `authenticated` (no `UPDATE`/`DELETE`), enforces unique `(listing_id, reporter_id)`, restricts `SELECT` to `reporter_id = auth.uid()`, and restricts `INSERT` to non-owners (`l.user_id <> auth.uid()`) targeting publicly visible listings (`status in ('active', 'reserved', 'fulfilled')`).
  - **Reason Validation Parity:** Both PostgreSQL `CHECK` constraints and client validation enforce the 5 canonical reasons (`asking_for_money`, `spam_scam`, `inappropriate`, `already_fulfilled`, `other`), optional trimmed `details` (`1..500` chars), and mandatory `>= 10` trimmed chars when `reason = 'other'`.
  - **Guest & Owner UX:** Owners never see the Report button; guests see a Report link redirecting to `/login` (preserving `state: { from: location }`); logged-in non-owners see a subtle Report button that transitions to *"You reported this listing"* after submission (or on `23505` duplicate detection), with dialog open state keyed to `listing.id` so route changes cleanly close it.
  - **Always-Reachable Community Safety Tips:** `SafetyTipsDialog` is accessible from both `AppFooter` (every page) and `ListingDetailPage` (near Connect/Report), reinforcing the 100% free ethos, safe public meetups, personal info protection, organization verification badges, and reporting.
- **Key Files:**
  - `supabase/migrations/202612260003_listing_reports.sql`, `supabase/README.md`, `src/types/database.ts`
  - `src/lib/listing-reports.ts`
  - `src/components/listings/ReportListingDialog.tsx`, `src/components/safety/SafetyTipsDialog.tsx`
  - `src/pages/ListingDetailPage.tsx`, `src/components/layout/AppFooter.tsx`
  - `src/locales/{en,bs}/common.json`, `src/locales/{en,bs}/listings.json`

---

### 2026-12-27 — Task 12: Full Code, Accessibility, RLS & EN/BS Translation Audit
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Conducted a comprehensive, report-first full-codebase audit via `qa-reviewer` across all 6 SQL migrations, TypeScript strictness, all 5 EN/BS i18n namespaces (764 keys, 0 missing diacritics, 0 hardcoded strings), accessibility, and bundle performance (0 Critical, 0 High findings). Applied all approved Medium and Low/Polish fixes via `backend-dev` and `frontend-dev`, then re-verified with `qa-reviewer` (`PASS` — `typecheck`, `lint`, and `build` all passed with 0 errors/warnings).
- **Key Decisions:**
  - **Database Lifecycle Hardening (`guard_listing_expires_at` & `renew_listing`):** Added a `BEFORE INSERT OR UPDATE` trigger on `public.listings` blocking client `expires_at` spoofing (`now() + 30 days` enforced on insert; direct updates rejected with `insufficient_privilege`) and converted `public.renew_listing(uuid)` to `SECURITY DEFINER` with explicit `auth.uid()` ownership enforcement so renewals remain the sole path to extending expiration.
  - **Defense-in-Depth Table `REVOKE`/`GRANT` Alignment:** Added explicit `REVOKE ALL ... FROM public, anon, authenticated` followed by minimal per-verb `GRANT`s on `profiles`, `profile_contacts`, `listings`, `conversations`, and `messages` to match the strict pattern established in `saved_listings` and `listing_reports`, and tightened `saved_listings.Update` to `never` in `src/types/database.ts`.
  - **Realtime & Bundle Performance:** Stabilized the `inbox-updates:${user.id}` Realtime channel in `MessagesPage.tsx` via `conversationIdRef`/`isDraftRouteRef` so switching threads no longer tears down and re-subscribes the channel. Converted all 14 route pages in `src/App.tsx` to `React.lazy` + `<Suspense>` (with bilingual `common:status.loading` fallback), cutting the main entry chunk from `859.07 kB` to `692.41 kB` (`205.49 kB` gzip).
  - **Mobile Accessibility & Token Polish:** Upgraded `AppFooter`, `DeleteListingDialog`, and `ListingsFilterSheet` mobile controls to `>= 44px` (`min-h-11`), pointed signed-in `AppFooter` account link to `/dashboard`, added iOS safe-area bottom clearance to `ListingsFilterSheet`, and introduced semantic `--need-solid-foreground` (`text-need-solid-foreground`) for WCAG AA contrast on solid Need toggle buttons.
  - **Deferred Dead-Code Cleanup (Per User Request):** Reported unused items (`src/pages/ComingSoonPage.tsx`, `src/features/.gitkeep`, `common:nav.themeLabel`, `common:comingSoon.*`) without deleting them; cleanup is deferred to a later task.
- **Key Files:**
  - `supabase/migrations/202612230001_initial_schema.sql`, `supabase/migrations/202612260001_conversations_and_messages.sql`, `src/types/database.ts`
  - `src/pages/{MessagesPage,CreateListingPage,EditListingPage}.tsx`, `src/App.tsx`, `src/index.css`
  - `src/components/layout/AppFooter.tsx`, `src/components/listings/{DeleteListingDialog,ListingsFilterSheet}.tsx`
  - `src/locales/{en,bs}/common.json`

---

### 2026-12-27 — Task 13: Supabase & Vercel Hosting Setup
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Switched frontend hosting from Cloudflare Workers (Wrangler) to **Vercel**, provisioned the production Supabase project in **EU Central (Frankfurt)**, applied all 6 ordered PostgreSQL migrations (`profiles`, `profile_contacts`, `listings`, Storage buckets, auth trigger, `conversations`/`messages` + Realtime, `saved_listings`, `listing_reports`), configured Supabase Auth URL allowlists (`Site URL` + `/onboarding` & `/reset-password` redirect URLs for both production and `localhost:5173`), wired `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel, and verified the live deployment and SPA deep-link routing (`/browse` refresh). Passed `qa-reviewer` verification (`PASS` — `typecheck`, `lint`, `build`, valid `vercel.json`, zero stray Cloudflare/Wrangler references).
- **Key Decisions:**
  - **Vercel over Cloudflare Workers:** Adopted Vercel for zero-config Vite detection, GitHub auto-deploys + PR preview URLs, clean `*.vercel.app` production URL, and declarative SPA rewrites + baseline security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`) in `vercel.json`. Removed `wrangler.jsonc`, uninstalled `wrangler` (39 packages), and updated `eslint.config.js`/`.gitignore` to `.vercel/`.
  - **Hybrid BaaS + Static Hosting Architecture:** Retained Supabase (EU Central – Frankfurt) alongside Vercel rather than building custom auth, API, and WebSocket infrastructure from scratch, keeping the full stack 100% free with no credit card required.
  - **Strict `VITE_*` Client Env & Auth Allowlist:** Verified `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (never `service_role`) are explicitly set in Vercel for Vite build-time bundling, and whitelisted production + local `/onboarding` and `/reset-password` URLs in Supabase Auth.
- **Key Files:**
  - `vercel.json`, `package.json`, `package-lock.json`, `eslint.config.js`, `.gitignore`
  - Deleted: `wrangler.jsonc`
  - Updated docs & rules: `docs/{architecture,requirements,roadmap,project-history,technical-notes}.md`, `.agents/rules/project-context.md`, `.agents/agents/{project-manager,backend-dev}/agent.md`

---

### 2026-12-27 — Task 14: Step-by-Step Live Functional Testing (User-Conducted)
- **Status:** Complete (`[x]` in `docs/roadmap.md`)
- **Summary:** Created the 9-phase live functional testing playbook (`docs/qa-functional-testing.md`). User disconnected the Supabase ↔ Vercel Marketplace integration in favor of clean manual `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` Config env vars and manual Auth URL allowlists, tested the live deployment end-to-end, and logged 12 findings (bugs, UX polish, and product enhancements) for Task 15 plus a post-Task 15 UI recoloring discussion.
- **Key Findings Logged for Task 15:**
  - **Bugs / Fixes:** Auth `email_address_invalid` (`400`) mapped to generic error; active warnings/errors don't re-translate on live EN ↔ BS switch; deleted profile avatar persisted in open conversations (investigate caching/rendering).
  - **UX Polish:** Widen `AuthLayout` card to match `/onboarding` width; remove `"(optional)"` suffixes (keep red `*` for mandatory fields); boost contrast/visibility of Unverified Org badge (amber/orange) and `Active`/`Reserved`/`Fulfilled` status badges; add WhatsApp & Viber icons + automatic standardized phone formatting.
  - **Product Enhancements (Pending Quick Sign-Off):** Optional quantity/count + ongoing/no-limit toggle for services; simplify Goods condition to mandatory `New` / `Used`; EN/BS tabbed drafting for bilingual text fields.
- **Key Files:**
  - `docs/qa-functional-testing.md`, `docs/roadmap.md`, `docs/project-history.md`

---

### 2026-12-27 — Task 15: Live Functional Test Bug Fixes & Approved Enhancements
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Resolved all bugs, UX friction points, and approved enhancements from Task 14 live functional testing, plus self-service permanent account deletion. Passed `qa-reviewer` audit (`typecheck`, `lint`, `build`, 100% EN/BS parity, SQL/RLS/RPC security) after fixing 1 Medium `<ProtectedRoute>` redirect race on account deletion and 1 Low ternary cleanup.
- **Key Decisions:**
  - **Database Migration (`202612270001_task15_schema_updates.sql`):** Migrated legacy Goods `condition` values (`like_new`, `needs_minor_repair`, `null`) to `'used'` and enforced mandatory `'new' | 'used'` for Goods (`null` for Services); added mutually exclusive `quantity` (`1..999`) + `is_unlimited` (*"No fixed limit"* / *"Bez fiksnog broja"*); added `SECURITY DEFINER` `public.delete_my_account()` RPC (`auth.uid()` guard, `REVOKE` from `public, anon`, `GRANT` to `authenticated`, verified `ON DELETE CASCADE` across all 7 public tables).
  - **Key-Based Live Warning Re-Translation:** Introduced `src/lib/i18n-message.ts` (`TranslatableMessage`) and refactored error/feedback state across auth, listing forms, dialogs, dashboard, and messaging so switching EN ↔ BS immediately re-translates visible alerts.
  - **Avatar Fallback & Refresh:** Added reusable `ProfileAvatar` (`onError` fallback to icon) across header, dashboard, profiles, listing detail, and chat, and added silent participant refresh on thread open/focus in `MessagesPage`.
  - **UX & Accessibility Polish:** Widened `AuthLayout` to `max-w-2xl` (matching `/onboarding`), mapped `email_address_invalid` (`400`) to `invalidEmail`, removed `"(optional)"` suffixes (relying on red `*`), upgraded Unverified Org & Listing Status badges to WCAG AA high-contrast palettes (`src/lib/badge-styles.ts`), and added WhatsApp/Viber SVG icons + automatic BiH/international phone formatting (`src/lib/contact-links.ts`).
  - **Self-Service Account Deletion:** Added Danger Zone + accessible `DeleteAccountDialog` in `/dashboard?tab=settings` with `DELETE`/`OBRIŠI` confirmation, best-effort Storage cleanup (`avatars` + `listing-images`) prior to `delete_my_account()`, safe navigation to `/` *before* local `signOut`, and dismissible confirmation banner on `HomePage`.
  - **Deferred Post-v1:** Recorded bilingual EN/BS tabbed drafting for user-generated content in `docs/requirements.md` §8.
- **Key Files:**
  - `supabase/migrations/202612270001_task15_schema_updates.sql`, `supabase/README.md`, `src/types/database.ts`
  - `src/lib/{i18n-message,badge-styles,auth-errors,contact-links,profiles}.ts`
  - `src/components/ui/profile-avatar.tsx`, `src/components/icons/SocialContactIcons.tsx`, `src/components/dashboard/DeleteAccountDialog.tsx`
  - `src/components/auth/AuthLayout.tsx`, `src/components/dashboard/{ProfileSettingsTab,MyListingsTab,SavedListingsTab}.tsx`
  - `src/components/messages/{ConversationList,ChatThread}.tsx`, `src/components/listings/{ListingCard,ListingImageUploader,ReportListingDialog}.tsx`
  - `src/pages/{HomePage,LoginPage,SignupPage,ForgotPasswordPage,ResetPasswordPage,OnboardingPage,CreateListingPage,EditListingPage,ListingDetailPage,MessagesPage,DashboardPage,PublicProfilePage}.tsx`
  - `src/locales/{en,bs}/{auth,common,listings,profile}.json`

---

### 2026-12-27 — Task 15b: Editorial UI Redesign & Brand Copy Cleanup
- **Status:** Complete (`[x]` in `docs/roadmap.md`, ready to commit)
- **Summary:** Prototyped a distinctive **Warm Editorial Neighborhood Board** visual identity in Google Labs Stitch (`ui_template/`, gitignored) and translated it cleanly into `dza.ba`'s React + Tailwind v4 + i18n + Supabase codebase without breaking any existing logic. Replaced the generic emerald/Inter aesthetic with the **Limestone, Copper, River Slate & Harvest Ochre** Light/Dark palette, **Newsreader** + **Public Sans** typography, flat paper `1px` hairline borders, `dza.ba` ink-stamp wordmark, accessible `MissionDialog`, use-first `HomePage` with live "Latest on the Board" listings, and redesigned `BrowsePage`, `ListingCard`, and `ListingDetailPage`. Removed all `džaba` pun copy from user-facing EN/BS text (keeping `dza.ba` strictly as the brand name). Passed `qa-reviewer` re-verification (`PASS` — 0 Critical, 0 High, 0 Medium, 0 blocking Low; `typecheck`, `lint`, `build`, WCAG AA Light/Dark contrast, `>= 44px` mobile targets, and 100% EN/BS parity all verified).
- **Key Decisions:**
  - **Stitch as Visual Direction, Not Code Drop-In:** Exported Stitch design tokens and reference screens (`Desktop 1440px` + `Mobile 390px`) and mapped them into semantic CSS variables in `src/index.css`, UI primitives, and signature pages so all 14 routes inherited the new design system while preserving Supabase Auth/RLS/Realtime, URL-synced filters, and accessibility.
  - **Palette & Typography:** Adopted Warm Limestone (`#FAF7F2`) / Deep Charcoal (`#1A1714`) surfaces, Burnt Copper (`#B84A27` / `#E06B46`) primary CTAs & ink-stamp border, River Slate-Teal (`#1E5B63` / `#7AC4CD`) for Offers, Harvest Ochre (`#986315` / `#E8BA6B`) for Needs, and `Newsreader` (editorial serif with full Bosnian `č, ć, đ, š, ž` Latin Extended support) paired with `Public Sans`.
  - **Brand Copy Cleanup:** Removed all `džaba` pun explanations from `index.html` and `src/locales/{en,bs}/*.json`, keeping `dza.ba` strictly as the brand name with dignified *"Always free"* / *"Uvijek besplatno"* copy.
  - **Use-First Home Page + Full Mission Modal:** Kept the landing hero compact with an inline *"Read our full mission →"* trigger (`MissionDialog`, also reachable from `AppFooter`), placing quick search, BiH region filter, Offer/Need switch, category chips, and a live 6-card *"Latest on the Board"* feed immediately accessible.
  - **Heart-with-Clasped-Hands Brand Logo Integration:** Updated `public/favicon.svg` to the Burnt Copper (`#B84A27`) & Warm Limestone (`#FAF7F2`) heart-handshake archival stamp, added reusable theme-aware `src/components/icons/BrandMark.tsx`, and integrated it into the `AppHeader` ink-stamp lockup and `AppFooter` brand link (verified by `qa-reviewer` `PASS`).
- **Key Files:**
  - `index.html`, `public/favicon.svg`, `src/index.css`, `src/lib/badge-styles.ts`, `.gitignore`
  - `src/components/icons/BrandMark.tsx`
  - `src/components/ui/{button,card,badge,input,select,textarea}.tsx`
  - `src/components/safety/{MissionDialog,SafetyTipsDialog}.tsx`
  - `src/components/layout/{AppHeader,MobileBottomNav,AppFooter}.tsx`, `src/components/{language-switcher,theme-toggle}.tsx`
  - `src/pages/{HomePage,BrowsePage,ListingDetailPage}.tsx`
  - `src/components/listings/{ListingCard,ListingCardSkeleton,ListingPhotoGallery,ListingsFilterControls,ListingsFilterSheet,SaveListingButton}.tsx`
  - `src/locales/{en,bs}/{common,listings}.json`

---

## Upcoming
- **Next Roadmap Task:** Task 16 — Live Chaos & Adversarial Testing (User-Conducted) (`docs/roadmap.md`)
