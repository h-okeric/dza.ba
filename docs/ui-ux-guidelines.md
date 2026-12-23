# dza.ba — UI/UX Design Guidelines & Best Practices

> **Purpose:** Research-backed UI/UX standards for **dza.ba** synthesized from peer-to-peer free-sharing platforms (OLIO, Freecycle, Buy Nothing), mobile-first classifieds, and mutual-aid/community web apps.  
> **Audience:** `frontend-dev` (during design & implementation) and `qa-reviewer` (during UI/a11y audits).

---

## 1. Dignity-First, Peer-to-Peer Tone
Mutual-aid platforms succeed when they feel like **community solidarity**, not bureaucratic charity.
- **Reciprocal Language:** Avoid stigmatizing labels like *"needy"*, *"charity case"*, or *"beneficiary"*. Use neutral, respectful, reciprocal copy in both languages (e.g., *Offer / Need*, *Community Member*, *Request Support*, *Share for Free* — *Ponuda / Potražnja*, *Član zajednice*, *Zatraži pomoć*, *Pokloni džaba*).
- **Dual-Role Simplicity:** Every user can both give and receive from the same account and the same navigation bar—never segregate "donors" and "recipients" into separate silos.
- **User Agency & Privacy:** Make it effortless to mark a listing as *Reserved* or *Fulfilled*, edit details, or permanently delete a listing and its photos.

---

## 2. Clear Visual Hierarchy (Offer vs. Need, Goods vs. Services)
Users scan feeds quickly on small screens; they must distinguish listing types at a glance.
- **Color + Icon + Text (Never Color Alone):**
  - Always pair semantic colors with an icon and an explicit bilingual text badge so color-blind users and screen readers get the exact same signal.
  - Suggested semantic pairing:
    - **Offer (*Ponuda*):** Warm emerald/teal badge (`Offer`)
    - **Need (*Potražnja*):** Warm amber/indigo badge (`Need`)
    - **Status badges:** Subtle neutral/slate for `Reserved`, muted gray for `Fulfilled` / `Expired`.
- **Clean Listing Cards:** Keep each card scannable with a consistent 4-part hierarchy:
  1. **Visual header:** 16:10 or 4:3 compressed WebP photo — OR a clean, intentional category-icon placeholder card (especially common for **Needs** and **Services** that have 0 photos, so photo-less listings still look polished, never broken).
  2. **Badges row:** `Offer` / `Need` + `Goods` / `Service` (+ `Online / Remote` badge when applicable).
  3. **Title & short snippet:** Clear, 1–2 line clamped title with high contrast.
  4. **Meta footer:** BiH City/Region, relative time posted (*"2h ago"*), and poster type badge (Individual / Verified Org / Unverified Org).

---

## 3. Radical Friction Reduction on Listing Creation
Because everything is free, high form friction causes donors to give up.
- **Minimal Required Fields:** Only require `type` (Offer/Need), `kind` (Goods/Service), `title`, `category`, and `region/city` (or `is_remote` for services). Keep photos, condition, and long descriptions optional.
- **Smart Defaults:** Pre-fill `region` and `city` from the user's optional profile defaults, and default contact toggles from their saved contact preferences.
- **Helpful Prompt Placeholders:** Use friendly, concrete placeholders (e.g., *"e.g., Winter jacket size M, clean and warm"* / *"npr. Zimska jakna veličina M, čista i topla"*).
- **Clear Ethos Reminder:** Display a brief, friendly banner reminding users that everything on `dza.ba` is **100% free (*džaba*)**.

---

## 4. Equal First-Class Design: Mobile & Desktop (PC) Parity
Users will access `dza.ba` both on **smartphones** (often on mobile data, one-handed) and on **desktop PCs** (especially NGOs/organizations managing multiple listings or people browsing at home). Neither viewport is secondary—every screen must feel native and effortless on both:

- **Responsive Navigation:**
  - **Mobile (`< 768px`):** Clean compact top bar (logo, language switcher) + thumb-zone **bottom navigation bar** (Home, Browse, **+ Post**, Messages, Profile) so primary actions are always within one-handed reach.
  - **Desktop (`>= 768px`):** Full top navigation bar with clear links, prominent **Post Listing** button, language switcher, and account menu—no awkward mobile drawers on wide screens.
- **Responsive Feeds & Filtering:**
  - **Mobile:** Horizontal scrollable quick-filter chips (**All / Offers / Needs**, **Goods / Services**, **Online / Remote**) + slide-over `shadcn/ui` **Sheet** for deep filters (Region → City, Category, Condition, Account Type) with a live result count (*"Show 24 listings"* / *"Prikaži 24 oglasa"*). Single-column (or clean 2-column compact) card layout with zero horizontal overflow.
  - **Desktop:** Persistent collapsible/sticky filter sidebar (or structured top filter bar) paired with a spacious **3–4 column** card grid, hover states, and fast keyboard navigation.
- **Responsive Detail, Chat & Forms:**
  - **Mobile:** Full-width stacked gallery, sticky bottom action bar (*Message / Contact*), full-screen chat thread, and comfortable 44–48px touch inputs.
  - **Desktop:** Two-column listing detail layout (gallery + description on the left, sticky poster/contact card on the right), split-pane inbox + chat view (conversation list on the left, active chat on the right), and well-proportioned centered forms (`max-w-2xl`).
- **Actionable Empty States (All Viewports):** Never show a dead blank screen when a filter returns 0 results. Explain why and offer a 1-click **"Clear filters"** or **"Post a Need"** CTA.

---

## 5. Trust, Safety & Transparent Signals
Trust is the core currency when no money changes hands.
- **Transparent Poster Identity:** Show account type (*Individual* vs. *Organization*), *"Member since [Year]"*, and clear organization verification status:
  - **Verified Organization:** Clear green check badge (*Verified organization* / *Verificirana organizacija*).
  - **Unverified Organization:** Calm, neutral info badge/notice (*Unverified organization* / *Neverificirana organizacija*)—informative without feeling hostile or accusatory.
- **Privacy-Gated Contacts:** Guests browsing public listings see a clear, friendly prompt (*"Sign in to message or view contact details"*) rather than raw phone numbers or emails.
- **Low-Friction Reporting:** Place a **"Report listing"** (*Prijavi oglas*) action within 1–2 taps on every listing detail page using quick radio reasons.
- **Safety Tip in Chat:** Show a subtle, dismissible safety tip banner in chat threads (e.g., *"Arrange handovers in safe public places. Everything on dza.ba is 100% free—report anyone asking for money."*).

---

## 6. Smooth Handshake & Chat UX
Most free-exchange drop-offs happen during pickup/handover coordination.
- **Bilingual Quick-Reply Chips:** Provide 2–3 tappable starter chips in empty chat threads to reduce typing friction:
  - For Offers: *"Hi, is this still available?"* / *"Zdravo, da li je ovo još dostupno?"*, *"When could I pick this up?"* / *"Kada bih mogao/la preuzeti?"*
  - For Needs: *"Hi, I'd like to help with this!"* / *"Zdravo, želim pomoći oko ovoga!"*
- **Instant Status Clarity:** Prominently display the listing's current status (`Active`, `Reserved`, `Fulfilled`, `Expired`) inside both the listing detail page and the chat header so participants always know where things stand.
- **1-Tap External Contact Buttons:** For logged-in users, render clean, recognizable action buttons for whichever channels the poster enabled (WhatsApp, Viber, Phone, Email) alongside the primary **In-App Message** button.

---

## 7. Accessibility (WCAG AA) & Bilingual Polish
`dza.ba` serves everyone—including older adults, people under stress, and users on older phones or bright outdoor screens.
- **Contrast & Typography:** Minimum **4.5:1** contrast for normal text and **3:1** for large text/UI controls. Choose a clean sans-serif font with full Latin-Extended support so Bosnian diacritics (`č, ć, đ, š, ž`) render crisply without fallback glyphs.
- **Text Expansion Resilience:** Bosnian strings are often 15–30% longer than English equivalents. Avoid fixed-width buttons or cramped nav tabs that truncate or overflow when switching between `EN` and `BS`.
- **Generous Touch Targets:** Keep interactive buttons, chips, and icon controls at least **44–48px** tall on mobile with comfortable spacing.
- **Semantic HTML & Keyboard Support:** Proper heading hierarchy (`h1` → `h2` → `h3`), visible `:focus-visible` rings, labeled form inputs (`<label htmlFor>`), descriptive `alt` text, and `aria-live` announcements for filter counts, form errors, and new chat messages.
- **Low-Bandwidth & Loading Polish:** Use skeleton loaders instead of jarring layout shifts, lazy-load listing images (`loading="lazy"`), and enforce client-side WebP compression (~100–250 KB) before upload.
