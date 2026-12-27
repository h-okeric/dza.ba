# dza.ba — Live Functional Testing Checklist (Task 14)

> **Goal:** Systematically exercise every user flow on the live Vercel + Supabase deployment to uncover functional bugs, UX friction, layout/contrast issues, missing translations, and data/Storage edge cases before moving to Task 15 (Bug Fixes) and Task 16 (Chaos Testing).

---

## Setup Before You Start (2 Minutes)

To maximize findings, keep these 4 things open side-by-side:
1. **Browser Window 1 (Normal):** **Account A** — Individual user (e.g., `test.individual+1@...`).
2. **Browser Window 2 (Incognito / Different Browser):** **Account B** — Organization user (e.g., `test.org+1@...`). *(Also used as a **Guest** before signing in.)*
3. **Browser DevTools (`F12`):** Keep **Console** and **Network** tabs open during testing. Watch for red console errors, React warnings, failed `4xx`/`5xx` requests, or unexpected `401`/`403` responses.
4. **Supabase Dashboard:** Keep **Table Editor** and **Storage** (`listing-images`, `avatars`) open to verify DB writes and Storage cleanup after deletes/edits.

> **Tip on Viewports:** Test at **Desktop (`≥ 1280px`)** first, then toggle DevTools Device Toolbar to **Mobile (`375×812`, iPhone SE/13)** — or open your live Vercel URL directly on your phone — for Phase 9.

---

## Phase 1 — Guest Experience, Navigation, i18n & Theme
*(Use Window 2 while logged out)*

- [ ] **1.1 Landing Page (`/`):** Hero, Offer/Need explanation, primary CTAs, header, and footer render cleanly with no horizontal scroll or broken icons.
- [ ] **1.2 Language Switcher (EN ↔ BS):** Switch between English and Bosnian. Verify:
  - Every visible label, button, nav item, and footer link translates (no raw keys like `common:nav.home` and no leftover English in BS mode).
  - Bosnian diacritics (`č, ć, đ, š, ž`) render cleanly.
  - Refresh the page (`F5`) — your chosen language persists.
- [ ] **1.3 Theme Toggle (Light / Dark / System):** Toggle Light and Dark modes on `/` and `/browse`. Check text readability, button contrast (especially Offer/Need badges and primary buttons), and verify no white flash on refresh in Dark mode.
- [ ] **1.4 SPA Deep-Link Routing:** Refresh directly on `/browse`, `/login`, `/signup`, and a non-existent URL like `/does-not-exist`. Confirm `/does-not-exist` shows the bilingual `NotFoundPage` (not a Vercel 404).
- [ ] **1.5 Protected Route Redirects:** While logged out, visit `/post`, `/dashboard`, and `/messages`. Confirm each redirects to `/login` cleanly.
- [ ] **1.6 Community Safety Tips:** Click **Safety Tips** in the footer. Confirm the modal opens, is readable in both EN & BS, and closes via button, backdrop click, and `Escape` key.

---

## Phase 2 — Authentication & Account Onboarding
*(Use Window 1 for Account A = Individual; Window 2 for Account B = Organization)*

- [ ] **2.1 Sign Up — Account A (Individual):**
  - Go to `/signup`, select **Individual**, enter display name, email, and password.
  - Confirm email confirmation flow (or instant redirect to `/onboarding`).
  - Check **Supabase → Table Editor → `profiles`**: verify the row was auto-created by trigger with `account_type = 'individual'` and `is_verified = false`.
- [ ] **2.2 Onboarding — Account A (`/onboarding`):**
  - Set optional default BiH Region + City (e.g., Sarajevo Canton → Novo Sarajevo), short bio, and add **Phone + WhatsApp** in contact channels. Save and verify redirect.
  - Check **Supabase → `profile_contacts`**: verify contact fields saved cleanly (and empty fields are `null`, not `""`).
- [ ] **2.3 Sign Up & Onboarding — Account B (Organization):**
  - In Window 2, sign up as **Organization**.
  - On `/onboarding`, fill Organization Type (e.g., `NGO / Charity`), Website URL (`https://example.org`), Registration Number, Physical Address, Region/City, and Contact Email + Viber.
  - Confirm the profile shows the neutral **"Unverified organization"** notice.
- [ ] **2.4 Login, Logout & Guest-Only Guard:**
  - Log out of Account A and log back in.
  - While logged in, manually visit `/login` — confirm `GuestOnlyRoute` redirects you away.
  - Try wrong password on `/login` — confirm a clean bilingual error message appears (no raw technical dump).
- [ ] **2.5 Forgot & Reset Password (Optional but Recommended):**
  - Trigger `/forgot-password` for one test account, click the email link, confirm it lands on `/reset-password` (not broken/404), and update the password.

---

## Phase 3 — Creating Listings & Client-Side Image Compression
*(Create 3–4 diverse listings across Account A and Account B so you have rich data for Feed & Chat testing)*

- [ ] **3.1 Listing 1 — Goods Offer with 4 Photos (Account A):**
  - Go to `/post`. Confirm default Region/City from Account A's profile is **pre-filled**.
  - Select **Offer** + **Goods**, pick a category (e.g., `Clothing & Footwear`), optional condition (`Like New`), title, description, toggle on your configured contact channels.
  - Upload **4 photos** (include at least one large > 2 MB JPG/PNG from your phone or desktop).
  - **Check:** Compression completes smoothly; reorder photos; remove 1 and re-add 1; verify the "100% Free" reminder is visible.
  - Submit and verify the confirmation screen links straight to `/listings/:id`.
  - **Supabase Storage Check:** Open `listing-images/{user_id}/{listing_id}/` and verify uploaded files are `.webp` and well under 1 MiB (~100–250 KB each).
- [ ] **3.2 Listing 2 — Online/Remote Service Offer with 0 Photos (Account B):**
  - Select **Offer** + **Service** (e.g., `Tutoring & Education`).
  - Verify the Goods-only **Condition** field disappears and the **Online / Remote** toggle appears.
  - Enable **Online / Remote**, leave physical region/city empty, upload **0 photos**, and submit.
- [ ] **3.3 Listing 3 — Goods Need (Account B):**
  - Select **Need** + **Goods** (e.g., `School & Books`), different BiH region (e.g., Tuzla Canton → Tuzla), 1–2 photos, submit.
- [ ] **3.4 Listing 4 — Local Service Need (Account A):**
  - Select **Need** + **Service** (e.g., `Repairs & Maintenance`), physical region/city (not remote), submit.

---

## Phase 4 — Browse Feed, Search, Filtering & URL Sync
*(Test on `/browse` as both Guest and Logged-in user)*

- [ ] **4.1 Card Anatomy & Placeholders:** Verify listings with photos show sharp thumbnails and 0-photo listings show the clean category-icon placeholder. Check Offer vs. Need visual distinction, organization badge, and relative timestamps in both EN & BS.
- [ ] **4.2 Single & Combined Filters:**
  - Filter by **Type** (Offer / Need), **Kind** (Goods / Service), **Category**, **Condition** (Goods only), **Region → City** (verify cities update dynamically when region changes), **Online / Remote**, **Account Type** (Individual / Organization), and **Status**.
- [ ] **4.3 Keyword Search:** Type a word from a listing title/description (try Bosnian diacritics like `odjeća` or `pomoć` too). Confirm debounced search works without flicker.
- [ ] **4.4 URL Persistence & Shareability:** With 2–3 filters active, copy the URL, paste it in a new tab (or hit `F5`). Confirm all filters and results restore identically.
- [ ] **4.5 Empty State & Reset:** Apply a filter combo with 0 matches. Confirm a helpful bilingual empty state appears with a working **"Clear filters"** button.

---

## Phase 5 — Listing Detail, Guest Privacy & Owner Management
*(Test `/listings/:id` across Guest, Account A, and Account B)*

- [ ] **5.1 Photo Gallery & Lightbox:** Open Listing 1 (4 photos). Click thumbnails, open the lightbox, navigate with arrows and keyboard (`ArrowLeft`/`ArrowRight`/`Escape`), and confirm smooth behavior.
- [ ] **5.2 Guest Contact Privacy Check:** Open Listing 1 while **logged out** (or in a fresh incognito tab):
  - Confirm **no** phone, WhatsApp, Viber, or email is shown in the UI.
  - Check **DevTools → Network** tab: confirm no `profile_contacts` data leaked in responses.
  - Click **"Sign in to connect"** — log in and confirm you return right back to the same listing!
- [ ] **5.3 Edit Listing & Storage Cleanup (Account A on Listing 1):**
  - Click **Edit** (`/listings/:id/edit`). Change title/description, **remove 1 existing photo**, and **add 1 new photo**. Save.
  - **Supabase Storage Check:** Verify the removed photo was **deleted** from `listing-images` and the new `.webp` photo exists.
- [ ] **5.4 Quick Status Changes (Account A):**
  - Mark Listing 1 as **Reserved** → verify it appears on `/browse` with a "Reserved" badge.
  - Mark Listing 4 as **Fulfilled** → verify it disappears from the default active `/browse` feed, while its direct link `/listings/:id` still loads cleanly with a Fulfilled banner.
- [ ] **5.5 Delete Listing & Storage Cleanup:**
  - Create a quick dummy listing with 1 photo, then click **Delete** and confirm in the dialog.
  - Verify redirect to `/browse` with the "Listing deleted" notice, row gone from `listings`, and image gone from `listing-images` Storage.

---

## Phase 6 — Hybrid Communication Flow (Realtime Chat + Direct Contacts)
*(Run Window 1 = Account A and Window 2 = Account B side by side!)*

- [ ] **6.1 Direct Contact Links (Account B viewing Account A's Listing 1):**
  - Confirm Account A's enabled Phone / WhatsApp buttons appear with valid `tel:` / `https://wa.me/` links (and unconfigured channels do not show).
- [ ] **6.2 Draft-First Chat Creation:**
  - In Window 2 (Account B), click **"Message poster"** on Listing 1 → lands on `/messages/new?listing=...`.
  - **Before sending**, check `conversations` in Supabase: confirm **no empty row** was created yet.
  - Send a message (`"Pozdrav! Je li još dostupno?"`). Confirm conversation is created and message appears.
- [ ] **6.3 Live Realtime Delivery & Unread Badge:**
  - Look at Window 1 (Account A) **without refreshing**:
    - Confirm the **unread badge (`1`)** pops up automatically in the header (and mobile bottom nav).
    - Open `/messages`, click the thread, verify the message is there and the unread badge clears to `0`.
  - Reply from Window 1 and confirm it appears **instantly** in Window 2 without page reload.
- [ ] **6.4 Multi-Line & Keyboard Composer:** Test `Enter` to send and `Shift+Enter` for newline. Test character limit indicator near 1,500 chars.
- [ ] **6.5 Closed-Listing Read-Only Thread:**
  - Have Account A mark Listing 1 as **Fulfilled**.
  - Return to the chat thread in both windows: confirm past messages remain readable, the composer is locked/hidden with a clear status banner, and no new messages can be sent.

---

## Phase 7 — Public Profiles, Saved Listings & Private Dashboard

- [ ] **7.1 Public Profile (`/profiles/:id`):**
  - From a listing detail page and from a chat thread header, click the poster's name to open `/profiles/:id`.
  - Check Account B's Organization profile: bio, org type, address, clickable `https://` website link, **"Unverified organization"** notice, active listings grid, and logged-in-only direct contacts (verify hidden for guests).
- [ ] **7.2 Saved / Bookmarked Listings:**
  - As Account B, click the bookmark/save icon on 2 listings (once from `/browse` card, once from `/listings/:id`).
  - Open `/dashboard?tab=saved` — confirm both appear. Unsave one and confirm state syncs back on `/browse`.
- [ ] **7.3 My Listings Tab (`/dashboard?tab=listings`):**
  - Verify active, reserved, and fulfilled listings are grouped properly, and inline Edit / Status / Delete actions work.
  - *(Optional DB test for 30-day renewal)*: In Supabase Table Editor, temporarily set one test listing's `expires_at` to yesterday, refresh `/dashboard?tab=listings`, confirm it appears under Expired, and click **"Renew for 30 days"** — verify `expires_at` jumps +30 days and status returns to `active`.
- [ ] **7.4 Profile Settings & Avatar Upload (`/dashboard?tab=settings`):**
  - Upload an avatar/logo image. Verify it compresses to `.webp` (`≤ 512px`) in `avatars/{user_id}/` and displays across header/profile/cards.
  - Replace the avatar with a second image → check Supabase `avatars` bucket to verify the **old avatar was deleted**.
  - Remove the avatar → verify fallback initials return and file is removed from Storage.
  - *(Optional Verification Reset Test)*: In Supabase Table Editor, manually set `is_verified = true` on Account B. Refresh `/dashboard?tab=settings` → verify the **"Verified organization"** badge appears. Try editing `registration_number` or switching to `individual` → confirm the warning appears and saving resets `is_verified` back to `false` in DB.

---

## Phase 8 — Safety Reporting & Community Safety Tips

- [ ] **8.1 Self-Report Prevention:** View your own listing — confirm the **"Report listing"** button is **not** rendered.
- [ ] **8.2 Guest Report Prompt:** While logged out, view a listing and click **"Report listing"** — confirm it redirects to `/login` and returns to the listing after sign-in.
- [ ] **8.3 Submit a Report (Account B on Account A's active listing):**
  - Open **"Report listing"**, select `Other`, type `< 10` characters → confirm validation blocks submit until `≥ 10` chars are entered.
  - Enter valid details and submit. Confirm button changes to **"You reported this listing"** (and stays that way after refresh).
  - Check Supabase `listing_reports` table to confirm the row was recorded accurately.

---

## Phase 9 — Mobile (`375px`) & Cross-Cutting Polish Sweep
*(Open the live Vercel URL on a real phone OR DevTools Device Mode at `375×812`)*

- [ ] **9.1 Mobile Navigation:** Verify compact top bar + 5-item bottom nav (`Home`, `Browse`, `Post`, `Messages`, `Profile`/`Sign in`), no overlapping content at the bottom of pages, and Sign Out reachable inside `/dashboard`.
- [ ] **9.2 Mobile Browse Filter Sheet:** On `/browse`, tap **Filters** → slide-over sheet opens, filters work, live *"Show N listings"* count updates, and sheet closes cleanly without leaving background scroll locked.
- [ ] **9.3 Mobile Chat View:** On `/messages`, verify stacked inbox → thread view with a clear **Back** button and composer staying usable above the keyboard/bottom nav.
- [ ] **9.4 Forms & Touch Targets:** Check `/post`, `/onboarding`, and `/dashboard?tab=settings` on `375px` — no clipped text, no horizontal overflow, and buttons/inputs are comfortable to tap.

---

## Findings Log (Fill In As You Test)

Record every bug, console error, awkward translation, or UI hiccup below (or paste your notes directly in chat for **Task 15**):

| # | Phase / Page | Viewport & Lang / Theme | Severity (`Blocker` / `Major` / `Minor` / `UX`) | What Happened vs. Expected |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Phase 2 / `/signup` (and `/login`) | Desktop | `UX` | The `AuthLayout` card is too narrow, causing the text inside the Individual vs. Organization selector to crop/wrap awkwardly. Use the `/onboarding` card width as the blueprint so auth forms scale comfortably on larger viewports. |
| 2 | Phase 2 / `/signup` | Desktop | `Minor` / `UX` | Supabase Auth returns `400` (`email_address_invalid`) for reserved/test domains like `@test.com`, which `mapAuthErrorToKey()` currently maps to generic *"Something went wrong"*. Map `email_address_invalid` to a specific bilingual *"Please enter a valid email address"* message. |
| 3 | Phase 2 / Auth & All Forms | EN ↔ BS | `Minor` | Active error/warning messages (e.g., incorrect email or password) do not re-translate when switching language while visible on screen. Store translation keys (not pre-translated strings) in state across all warnings/errors. |
| 4 | All Forms | Desktop / Mobile | `UX` | Remove `"(optional)"` / `"(opcionalno)"` text next to optional fields; the red `*` indicator on mandatory fields is sufficient. |
| 5 | Phase 6–7 / `/messages` + `/dashboard` | Desktop | `Major` | After a user deletes their profile photo (verified deleted in Supabase Storage), it remained visible in an open conversation — even after the other user logged out and back in. Investigate avatar rendering/caching in `ConversationList`/`ChatThread` and add `onError` fallback + cache-safe handling. |
| 6 | Phase 2, 4, 5, 7 / Org Badges | Light & Dark | `UX` | Make the **Unverified organization** badge stand out more clearly (e.g., warm yellow/amber/orange styling with WCAG AA contrast). |
| 7 | Phase 4, 5, 6, 7 / Status Badges | Light & Dark | `UX` | Make **Active**, **Reserved**, and **Fulfilled** status badges more prominent and visually distinct. |
| 8 | Phase 2, 5, 6, 7 / Direct Contacts | Desktop / Mobile | `UX` | Add recognizable icons for **WhatsApp** and **Viber** links/buttons, and implement automatic, standardized phone number formatting (e.g., BiH `+387 ...` / E.164). |
| 9 | Product / Listings Form & DB | All | `Enhancement` | **Approved:** Add optional **quantity / count** (`1–999`) for goods & services, paired with a **"No fixed limit"** (*Bez fiksnog broja*) checkbox for non-countable/ongoing offers or needs. |
| 10 | Product / Goods Condition | All | `Enhancement` | **Approved:** Simplify Goods **Condition** from 4 options to **2 mandatory options (`New` / `Used`)**, migrating existing `like_new`/`needs_minor_repair`/`null` goods rows to `used`. |
| 11 | Product / Bilingual Text Editor | All | `Deferred (Future)` | **Pinned for Post-v1:** EN / BS tabbed drafting for listing descriptions/bios recorded in `docs/requirements.md` §8 (Potential Future Features). |
| 12 | Product / Settings & Auth | All | `Enhancement` | **Approved:** Self-service permanent **Account Deletion** in `/dashboard?tab=settings` (Danger Zone confirmation dialog, Storage cleanup for user's avatar & listing images, `delete_my_account()` `SECURITY DEFINER` RPC deleting `auth.users` + cascading data, local sign-out & redirect). |
| 13 | Post-Task 15 Discussion | All | `Planned` | Complete UI recoloring discussion (deferred until after Task 15 fixes/enhancements are completed). |
