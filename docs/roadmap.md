# dza.ba — Project Roadmap & Commit Milestones

> **Workflow Rule:** The professor tracks incremental commits. Complete **one task at a time**. At the end of every task, the `project-manager` verifies `.gitignore` and `git status`, updates this checklist, and reminds the user to **commit and push** (keeping `.agents/` and `docs/` tracked so all teammates share the same setup).

## Task Breakdown (12 Milestones)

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

- [ ] **Task 11: Safety, Reporting, Accessibility & Full EN/BS Audit**
  - **Owners:** `frontend-dev`, `backend-dev`, `qa-reviewer`
  - **Scope:** Add listing reporting/flagging flow, perform a full English/Bosnian translation & diacritics audit, verify mobile responsiveness and WCAG accessibility, and harden RLS/validation edge cases.
  - **Suggested commit:** `fix(qa): add reporting flow and complete accessibility and EN/BS audit`

- [ ] **Task 12: Production Deployment & Final Verification**
  - **Owners:** `backend-dev`, `frontend-dev`, `qa-reviewer`, `project-manager`
  - **Scope:** Configure production Cloudflare Workers deployment + Supabase EU Central (Frankfurt) environment variables, verify SPA routing and image uploads in production, and update `README.md` with setup/deployment docs.
  - **Suggested commit:** `chore(deploy): configure Cloudflare Workers production deployment and update docs`
