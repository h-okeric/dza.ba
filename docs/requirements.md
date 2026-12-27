# dza.ba — Functional Requirements & Specification (v1)

> **Status:** Approved (Task 1 Discovery Complete)  
> **Scope:** v1 MVP for **dza.ba** — a bilingual (English & Bosnian) community web application connecting individuals and organizations in need with individuals and organizations donating goods and services for free (*džaba*).

---

## 1. Core Domain Model & Ethos
- **100% Free Exchange:** Every listing on `dza.ba` is offered or requested strictly at no cost (*besplatno / džaba*). Monetization, selling, or paid services are prohibited.
- **Listing Dimensions:**
  - **Listing Type (`type`):** `need` (Need / *Potražnja*) or `offer` (Offer / *Ponuda*).
  - **Item Kind (`kind`):** `goods` (Goods / *Stvari*) or `service` (Services / *Usluge*).
- **Bilingual UI (EN & BS):** All UI chrome, categories, regions, cities, statuses, validation messages, and empty states must support English (`en`) and Bosnian (`bs` with full Latin diacritics: `č, ć, đ, š, ž`). Canonical machine-readable keys are stored in PostgreSQL and translated on the client via `react-i18next` (see `docs/i18n-guidelines.md`).

---

## 2. Communication Flow (Hybrid + Logged-In Privacy)
Donors and recipients can connect through **two complementary channels**:

### 2.1 In-App Realtime Chat (Supabase Realtime)
- **Model:** Listing-scoped 1-to-1 conversations (`conversations` table linked to `listing_id`, `poster_id`, and `inquirer_id`; `messages` table with `conversation_id`, `sender_id`, `body`, `created_at`, `read_at`).
- **Delivery:** Real-time message delivery via Supabase Realtime (`postgres_changes` on `messages`).
- **Scope (v1):** Text-only messages (max **1,500 characters** per message; no file/image attachments inside chat to keep database & storage overhead minimal).
- **Security:** Strict RLS ensures only the two participants (`poster_id` and `inquirer_id`) can read, send, or subscribe to messages in a conversation.

### 2.2 Direct External Contact Channels
- Users and organizations may optionally configure direct contact methods on their profile and choose which to share on listings:
  - **Phone** (`tel:...`)
  - **WhatsApp** (`https://wa.me/...`)
  - **Viber** (`viber://chat?number=...`)
  - **Contact Email** (`mailto:...`)
- **Privacy Rule (Mandatory):** All direct contact details (`phone`, `whatsapp`, `viber`, `contact_email`) are **visible only to authenticated (logged-in) users**. Guests browsing public listings see a prompt to sign in to view contact details or start a chat. Enforced at the database/RLS level (e.g., separate `profile_contacts` table or RLS-gated access so unauthenticated queries never receive contact fields).

---

## 3. Geographic Filtering (Bosnia & Herzegovina)
- **Two-Level Hierarchy:**
  - **Level 1 — Region (`region`):** 12 top-level BiH regions:
    1. `una_sana` — Una-Sana Canton (*Unsko-sanski kanton*)
    2. `posavina` — Posavina Canton (*Posavski kanton*)
    3. `tuzla` — Tuzla Canton (*Tuzlanski kanton*)
    4. `zenica_doboj` — Zenica-Doboj Canton (*Zeničko-dobojski kanton*)
    5. `bosnian_podrinje` — Bosnian-Podrinje Canton Goražde (*Bosansko-podrinjski kanton Goražde*)
    6. `central_bosnia` — Central Bosnia Canton (*Srednjobosanski kanton*)
    7. `herzegovina_neretva` — Herzegovina-Neretva Canton (*Hercegovačko-neretvanski kanton*)
    8. `west_herzegovina` — West Herzegovina Canton (*Zapadnohercegovački kanton*)
    9. `sarajevo` — Sarajevo Canton (*Kanton Sarajevo*)
    10. `canton_10` — Canton 10 / Livno (*Kanton 10 / Livanjski kanton*)
    11. `republika_srpska` — Republika Srpska (*Republika Srpska*)
    12. `brcko_district` — Brčko District (*Brčko distrikt*)
  - **Level 2 — City / Municipality (`city`):** Dynamically filtered list of municipalities/cities belonging to the selected region (e.g., Sarajevo Canton → Centar, Stari Grad, Novo Sarajevo, Novi Grad, Ilidža, Vogošća, Hadžići, Ilijaš, Trnovo; Republika Srpska → Banja Luka, Bijeljina, Doboj, Prijedor, Trebinje, Istočno Sarajevo, Zvornik, Gradiška, etc.; Brčko District → Brčko).
- **Online / Remote Option (`is_remote`):**
  - Available for **Services** listings (e.g., online tutoring, translation, IT/admin help).
  - When `is_remote = true`, physical `region` and `city` are optional, and users can filter the feed specifically for Online / Remote services.

---

## 4. Categories & Goods Condition
Categories are scoped by `kind` (`goods` vs. `service`) and stored as canonical keys:

### 4.1 Goods Categories (`kind = 'goods'`)
| Key | English (`en`) | Bosnian (`bs`) |
| :--- | :--- | :--- |
| `clothing_footwear` | Clothing & Footwear | Odjeća i obuća |
| `furniture_home` | Furniture & Home | Namještaj i dom |
| `electronics_appliances` | Electronics & Appliances | Elektronika i aparati |
| `food_hygiene` | Food & Hygiene | Hrana i higijena |
| `baby_kids` | Baby & Kids | Bebe i djeca |
| `school_books` | School & Books | Škola i knjige |
| `medical_mobility` | Medical & Mobility Aids | Medicinska i ortopedska pomagala |
| `sports_hobby` | Sports & Hobby | Sport i hobi |
| `other_goods` | Other Goods | Ostale stvari |

### 4.2 Mandatory Condition Field (Goods Only)
For `kind = 'goods'`, listings require a **mandatory** `condition` field simplified to 2 options (exact wear or details can be described in the listing description):
| Key | English (`en`) | Bosnian (`bs`) |
| :--- | :--- | :--- |
| `new` | New | Novo |
| `used` | Used | Korišteno |

### 4.2.1 Optional Quantity & "No fixed limit"
Listings (both Goods and Services) support an optional **Quantity** (`1–999`, e.g., *"10 tutors needed"* or *"3 winter coats"*) paired with a **"No fixed limit"** (*Bez fiksnog broja*) checkbox for ongoing or non-countable offers/needs (mutually exclusive with a specific number).

### 4.3 Services Categories (`kind = 'service'`)
| Key | English (`en`) | Bosnian (`bs`) |
| :--- | :--- | :--- |
| `tutoring_education` | Tutoring & Education | Instrukcije i edukacija |
| `repairs_maintenance` | Repairs & Maintenance | Popravke i održavanje |
| `transport_moving` | Transport & Moving | Prevoz i selidbe |
| `legal_admin` | Legal & Admin Help | Pravna i administrativna pomoć |
| `it_tech_support` | IT & Tech Support | IT i tehnička podrška |
| `healthcare_caregiving` | Healthcare & Caregiving | Zdravstvo i njega |
| `translation_writing` | Translation & Writing | Prevođenje i pisanje |
| `volunteering_general` | Volunteering & General Help | Volontiranje i opća pomoć |
| `other_services` | Other Services | Ostale usluge |

---

## 5. Accounts & Profiles (Individuals & Organizations)
- **Authentication:** Supabase Auth (email + password, password reset, email verification support, and self-service permanent account deletion from Profile Settings with Storage cleanup).
- **Changeable Account Type:** Users select `individual` (*Pojedinac*) or `organization` (*Organizacija*) during onboarding and **can change their account type later** in profile settings.

### 5.1 Shared Profile Fields
- `account_type`: `'individual' | 'organization'`
- `display_name`: Required (full name/nickname or organization name)
- `avatar_url`: Optional (client-side compressed WebP avatar/logo in `avatars` bucket)
- `default_region` & `default_city`: **Optional** (if set, pre-fills the listing creation form)
- `bio`: Optional short bio or mission statement
- **Contact channels** (stored in RLS-protected table/columns visible only to logged-in users): `phone`, `whatsapp`, `viber`, `contact_email`

### 5.2 Organization-Specific Fields & Verification
- `org_type`: Optional (`ngo_charity`, `local_initiative`, `school_institution`, `religious_community`, `other`)
- `website_url`: Optional
- `registration_number`: Optional (e.g., BiH JIB / registration ID)
- `address`: Optional physical drop-off or office address
- `is_verified`: Boolean (default `false`), **read-only to users via RLS** (only settable by admins in Supabase).
  - **Immediate Posting:** Unverified organizations can sign up and post listings immediately.
  - **Soft Warning Badge:** Listings and profiles belonging to unverified organizations display a neutral, informative notice (*"Unverified organization"* / *"Neverificirana organizacija"*). Verified organizations display a *"Verified organization"* / *"Verificirana organizacija"* badge.
  - **Integrity Safeguard:** A PostgreSQL trigger automatically resets `is_verified = false` if a verified organization switches `account_type` to `individual` or modifies its `registration_number`.

---

## 6. Listing Lifecycle, Photos & Safety

### 6.1 Listing Statuses & Expiration
| Status Key | English (`en`) | Bosnian (`bs`) | Feed Visibility |
| :--- | :--- | :--- | :--- |
| `active` | Active | Aktivno | Visible in default public feed |
| `reserved` | Reserved | Rezervisano | Visible with "Reserved" badge (filterable) |
| `fulfilled` | Fulfilled | Ispunjeno | Hidden from default feed; visible in owner history |
| `expired` | Expired | Isteklo | Hidden from default feed; renewable by owner |

- **30-Day Expiration:** Active listings set `expires_at = now() + interval '30 days'`. Queries treat listings past `expires_at` (with status `active`) as expired.
- **One-Click Renewal:** Owners can renew an expired (or expiring) listing for another **30 days** from their dashboard.

### 6.2 Photos & Storage Cleanup
- **Limit:** **0 to 4 photos** per listing (optional, especially useful for Needs and Services).
- **Client-Side Compression:** Validated (`image/jpeg`, `image/png`, `image/webp`), resized to max `1280px` dimension, and converted to **WebP (~100–250 KB)** before upload to Supabase Storage (`listing-images/{user_id}/{listing_id}/{uuid}.webp`).
- **Storage Cleanup:** Deleting a listing (or removing an image during edit) must also delete the corresponding objects from Supabase Storage.

### 6.3 Safety, Moderation & Reporting
- **"100% Free" Reminder:** The listing creation form includes a clear reminder that all goods and services on `dza.ba` must be completely free (*besplatno / džaba*).
- **Listing Reporting:** Authenticated users can flag any listing (limit: **one report per user per listing** via unique constraint `(listing_id, reporter_id)`).
  - **Report Reasons:**
    - `asking_for_money` — Asking for money / not free (*Traži novac / nije besplatno*)
    - `spam_scam` — Spam or scam (*Spam ili prevara*)
    - `inappropriate` — Inappropriate or offensive content (*Neprikladan sadržaj*)
    - `already_fulfilled` — Already fulfilled / inactive (*Već ispunjeno / neaktivno*)
    - `other` — Other (*Ostalo*)
  - Optional free-text `details` field (max 500 characters).
  - Stored in a `listing_reports` table with RLS (authenticated users can `INSERT` their own reports; admins review via Supabase dashboard).

---

## 7. Non-Functional Requirements
- **Mobile-First & Accessible:** Responsive layouts across phone, tablet, and desktop; semantic HTML, keyboard navigation, visible focus states, and proper ARIA labels.
- **Security & Privacy:** RLS enabled on every table (`profiles`, `profile_contacts`, `listings`, `conversations`, `messages`, `listing_reports`, etc.); zero secrets in frontend code or Git.
- **Performance:** Client-side WebP compression, paginated feeds, indexed queries (`status`, `type`, `kind`, `category`, `region`, `city`, `expires_at`).
- **Hosting:** Static SPA hosted on Vercel (`vercel.json` SPA rewrites) with Supabase hosted in **EU Central (Frankfurt)**.

---

## 8. Potential Future Features (Post-v1 Backlog)
- **Bilingual User-Generated Content Drafting (EN | BS Tabs):** Allow posters and profile owners to draft listing titles/descriptions and/or profile bios in both English and Bosnian via a tabbed editor, displaying the viewer's active language with automatic fallback when only one language is provided.
- **Complete UI Recoloring:** Planned post-Task 15 design discussion to revisit the app's color palette.
