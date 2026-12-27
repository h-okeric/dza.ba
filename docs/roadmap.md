# dza.ba — Project Roadmap & Commit Milestones

> **Workflow Rule:** The professor tracks incremental commits. Complete **one task at a time**. At the end of every task, the `project-manager` verifies `.gitignore` and `git status`, updates this checklist, and reminds the user to **commit and push** (keeping `.agents/` and `docs/` tracked so all teammates share the same setup).

## Task Breakdown (18 Milestones)

- [x] **Task 1: Requirements & Feature Specification (Discovery Session)**
  - **Owner:** `project-manager` (with user)
  - **Scope:** Discuss and finalize v1 requirements: communication flow (in-app chat via Supabase Realtime vs. direct contact info), BiH regions/cantons/cities list, goods & services categories, individual vs. organization profiles & verification, listing statuses/expiration, and safety/moderation rules. Document all decisions in `docs/requirements.md`.
  - **Suggested commit:** `docs: finalize v1 functional requirements and specifications`

- [x] **Task 2: Frontend Scaffolding, UI Kit & Hosting Config**
  - **Owners:** `frontend-dev`, `backend-dev`, `qa-reviewer`
  - **Scope:** Initialize Vite + React + TypeScript, Tailwind CSS, `shadcn/ui`, `react-router-dom`, `react-i18next` (EN/BS skeleton), `.env.example`, and `wrangler.jsonc` for Cloudflare Workers Static Assets.
  - **Suggested commit:** `chore: scaffold React Vite TypeScript app with Tailwind, shadcn/ui, i18n, and Wrangler`

- [x] **Task 3: Supabase Database Schema, RLS Policies & Storage**
  - **Owners:** `backend-dev`, `qa-reviewer`
  - **Scope:** Create SQL migrations for `profiles` (changeable individual/organization, optional default region, `is_verified` safeguard trigger), `profile_contacts` (logged-in-only RLS for phone/WhatsApp/Viber/email), `listings` (need/offer, goods/services, category, optional condition, two-level BiH region/city + `is_remote`, status + 30-day expiration), storage buckets (`listing-images`, `avatars`), strict RLS policies, indexes, and TypeScript DB types.
  - **Suggested commit:** `feat(db): add Supabase schema, RLS policies, and storage buckets`

- [x] **Task 4: Authentication & Account Onboarding (Individuals & Organizations)**
  - **Owners:** `frontend-dev`, `backend-dev`, `qa-reviewer`
  - **Scope:** Implement sign-up, login, logout, password reset, protected routes, and profile onboarding supporting both Individual and Organization accounts (fully bilingual EN/BS).
  - **Suggested commit:** `feat(auth): implement authentication and individual/organization onboarding`

- [x] **Task 5: App Shell, Navigation & Bilingual Switcher (EN/BS)**
  - **Owners:** `frontend-dev`, `qa-reviewer`
  - **Scope:** Build responsive header, navigation, footer, landing/home page hero explaining `dza.ba`, and persistent English/Bosnian language switcher.
  - **Suggested commit:** `feat(ui): build responsive layout, navigation, and EN/BS language switcher`

- [x] **Task 6: Listing Creation & Client-Side Image Compression**
  - **Owners:** `frontend-dev`, `qa-reviewer`
  - **Scope:** Build the "Post a Need / Post an Offer" form (goods & services, category, region, description, photos) with client-side WebP compression before uploading to Supabase Storage.
  - **Suggested commit:** `feat(listings): add listing creation form with client-side image compression`

- [x] **Task 7: Listings Feed, Search & Filtering**
  - **Owners:** `frontend-dev`, `qa-reviewer`
  - **Scope:** Build the browse/feed page with filtering by listing type (Need/Offer), goods vs. services, category, region/canton, account type, and keyword search, plus pagination and empty/loading states.
  - **Suggested commit:** `feat(listings): implement browse feed with region, category, and type filters`

- [x] **Task 8: Listing Detail Page & Owner Management**
  - **Owners:** `frontend-dev`, `qa-reviewer`
  - **Scope:** Build the listing detail view (photo gallery, poster badge for Individual/Organization, region/category tags) and owner actions (edit listing, mark as fulfilled/reserved, delete listing + cleanup storage images).
  - **Suggested commit:** `feat(listings): add listing detail view and owner management actions`

- [x] **Task 9: Donor–Recipient Communication Flow**
  - **Owners:** `backend-dev`, `frontend-dev`, `qa-reviewer`
  - **Scope:** Implement the hybrid communication flow agreed in Task 1: Supabase Realtime 1-to-1 text chat threads per listing (`conversations` & `messages` with strict RLS) plus logged-in-only direct contact links (Phone, WhatsApp, Viber, Email) and bilingual UI.
  - **Suggested commit:** `feat(chat): implement donor-recipient communication flow`

- [x] **Task 10: User/Organization Profiles & My Listings Dashboard**
  - **Owners:** `backend-dev`, `frontend-dev`, `qa-reviewer`
  - **Scope:** Build public profile pages (especially helpful for organizations/NGOs) and a private dashboard for managing active/fulfilled/expired listings, saved items (`saved_listings` + RLS), and profile settings (including avatar/logo upload).
  - **Suggested commit:** `feat(profile): add public profiles and user dashboard`

- [x] **Task 11: Safety Features — Listing Reporting & Community Safety Tips**
  - **Owners:** `backend-dev`, `frontend-dev`, `qa-reviewer`
  - **Scope:** Implement `listing_reports` table + strict RLS (one report per user per listing, no self-reporting, immutable audit log, `SELECT` own reports), accessible bilingual **"Report listing"** dialog on `ListingDetailPage` (5 predefined reasons + optional 500-char details, required for `other`, guest sign-in prompt), and bilingual **Community Safety Tips** UI (accessible dialog/section reinforcing 100% free ethos, safe public meetups, and org verification badges).
  - **Suggested commit:** `feat(safety): add listing reporting flow and community safety tips`

- [x] **Task 12: Full Code, Accessibility, RLS & EN/BS Translation Audit**
  - **Owners:** `qa-reviewer`, `frontend-dev`, `backend-dev`
  - **Scope:** Perform a comprehensive static & code audit across the entire codebase: EN/BS key & interpolation parity across all namespaces, Bosnian diacritics/grammar check, hardcoded string scan, WCAG accessibility & mobile/desktop responsiveness sweep, TypeScript strictness, and full SQL/RLS/Storage security review. Fix all discovered issues.
  - **Suggested commit:** `fix(qa): complete full code, accessibility, RLS, and EN/BS audit`

- [x] **Task 13: Supabase & Vercel Hosting Setup**
  - **Owners:** `backend-dev`, `frontend-dev`, `project-manager`
  - **Scope:** Provision the Supabase project in EU Central (Frankfurt), apply all SQL migrations in order, configure Auth redirect URLs & Storage buckets, connect environment variables, configure Vercel SPA deployment (`vercel.json`) and remove legacy Cloudflare Wrangler config, and verify initial live build & SPA routing.
  - **Suggested commit:** `chore(deploy): wire up Supabase Frankfurt and Vercel hosting`

- [x] **Task 14: Step-by-Step Live Functional Testing (User-Conducted)**
  - **Owners:** User (guided by `project-manager` & `qa-reviewer`)
  - **Scope:** Prepare a structured end-to-end live test checklist covering every user flow (Auth, Onboarding, Post/Edit/Delete/Renew Listing, Image Compression & Storage cleanup, Feed Search & Filters, Realtime Chat & Unread Badges, Direct Contacts, Public Profiles, Saved Listings, Reporting, EN/BS switching, Light/Dark mode, Mobile & Desktop). User executes the live test and logs all findings in `docs/qa-functional-testing.md`.
  - **Suggested commit:** `docs(qa): record live functional testing checklist and findings` *(or combine with Task 15 if no code changes)*

- [x] **Task 15: Live Functional Test Bug Fixes**
  - **Owners:** `frontend-dev`, `backend-dev`, `qa-reviewer`
  - **Scope:** Resolve all bugs, UX friction points, and approved enhancements discovered during Task 14 live functional testing (wider auth card, `email_address_invalid` mapping, live EN/BS warning re-translation, removing `"(optional)"` suffixes, `ProfileAvatar` fallback & chat refresh, high-contrast badges, WhatsApp/Viber icons + auto phone formatting, mandatory `New`/`Used` Goods condition, optional `quantity` + `"No fixed limit"`, and self-service Account Deletion), and re-verify builds and checks.
  - **Suggested commit:** `fix(qa): resolve live functional test findings and add account deletion`

- [x] **Task 15b: Editorial UI Redesign & Brand Copy Cleanup**
  - **Owners:** `frontend-dev`, `qa-reviewer`, `project-manager`
  - **Scope:** Translate the Google Stitch **Warm Editorial Neighborhood Board** design system (Limestone, Burnt Copper, River Slate-Teal & Harvest Ochre Light/Dark tokens, `Newsreader` + `Public Sans` typography, flat paper `1px` borders, archival radii, `dza.ba` ink-stamp wordmark) into `src/index.css`, UI primitives, App Shell, `MissionDialog`, use-first `HomePage` (live "Latest on the Board" feed + quick search & category strip), `BrowsePage`/`ListingCard`, and `ListingDetailPage`; remove all `džaba` pun text from EN/BS locales and `index.html`; verify WCAG AA Light/Dark contrast and mobile/desktop parity.
  - **Suggested commit:** `feat(ui): apply Warm Editorial Neighborhood Board redesign and clean brand copy`

- [ ] **Task 16: Live Chaos & Adversarial Testing (User-Conducted)**
  - **Owners:** User (guided by `project-manager` & `qa-reviewer`)
  - **Scope:** Prepare an intentional disruption / chaos test playbook (RLS bypass attempts via DevTools/API, malformed URLs/IDs, double-submit/rapid-click races, oversized/corrupt image uploads, expired/fulfilled listing edge cases, multi-tab auth & chat sync, offline/network drops, XSS/injection strings). User conducts the chaos test and logs any breaks.
  - **Suggested commit:** `docs(qa): record live chaos testing playbook and findings` *(or combine with Task 17 if no code changes)*

- [ ] **Task 17: Chaos Test Hardening & Bug Fixes**
  - **Owners:** `frontend-dev`, `backend-dev`, `qa-reviewer`
  - **Scope:** Harden any security, resilience, or edge-case issues uncovered during Task 16 chaos testing, and re-verify `typecheck`, `lint`, `build`, and RLS guarantees.
  - **Suggested commit:** `fix(security): harden app against chaos testing findings`

- [ ] **Task 18: Final Production Deployment & Documentation Polish**
  - **Owners:** `backend-dev`, `frontend-dev`, `qa-reviewer`, `project-manager`
  - **Scope:** Deploy the finalized application to Vercel production, perform a quick post-deploy smoke test, polish `README.md` with complete setup/architecture/deployment instructions, and finalize `docs/technical-notes.md` for project presentation/defense.
  - **Suggested commit:** `chore(deploy): finalize production deployment and project documentation`
