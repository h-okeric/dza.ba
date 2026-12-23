---
trigger: always_on
---

# dza.ba — Core Project Rules & Context

## 1. Project Identity
- **Name:** `dza.ba` (Bosnian *dža.ba*, from *džaba* — free).
- **Mission:** A community web application connecting **people and organizations in need** with **people and organizations who have goods or services to donate**, enabling direct exchange at no cost.
- **Account Types:** Supports both **individuals** and **organizations** (NGOs, charities, local initiatives).
- **Core Capabilities:**
  - Posting **Needs** (goods and/or services requested) and **Offers** (goods and/or services donated).
  - Filtering and browsing by **region** (BiH cantons/entities/cities), **category** (goods & services), and **listing type** (need vs. offer).
  - Full bilingual support in **English (`en`)** and **Bosnian (`bs`)**.

## 2. Approved Tech Stack
- **Frontend:** React + Vite + TypeScript (strict mode).
- **Styling & UI:** Tailwind CSS + `shadcn/ui` (accessible, mobile-first).
- **Internationalization (i18n):** `react-i18next` with complete `en` and `bs` locales.
- **Backend / BaaS:** Supabase (PostgreSQL, Auth, Row Level Security, Storage, Realtime) hosted in **EU Central (Frankfurt)**.
- **Hosting:** Cloudflare Workers (Static Assets via `wrangler.jsonc` with `single-page-application` fallback).
- **Media:** Client-side image compression (WebP/resized) before uploading to Supabase Storage.

## 3. Universal Engineering Standards
- **Bilingual Parity (Mandatory):** Never hardcode user-facing UI strings. Every new label, button, error, or empty state must be added to **both** `en` and `bs` translation files with proper Bosnian diacritics (`č, ć, đ, š, ž`).
- **Security First:** Never commit `.env` files, API keys, or service-role secrets. All Supabase tables must have explicit Row Level Security (RLS) policies enabled.
- **TypeScript Strictness:** Avoid `any`; keep database/domain types cleanly typed and shared.
- **Clean Architecture & Mobile/Desktop Parity:** Keep components modular, accessible (semantic HTML, keyboard support, ARIA labels), and **equally first-class on mobile phones and desktop PCs**—never treat either viewport as an afterthought. Every screen must be verified at both mobile (~375px) and desktop (~1280px+) widths.

## 4. Git & Team Workflow Rules
- **Tracked Team Config:** `.agents/` and `docs/` **must remain tracked in Git** so all colleagues share the same agents, rules, and documentation.
- **Clean `.gitignore`:** Keep `.gitignore` clean and up to date; never leave build artifacts, logs, or temporary files untracked.
- **No Unsolicited Commits/Pushes:** Agents must **not** run `git commit` or `git push` automatically. After completing each task, remind the user to review, commit, and push their changes so commit history is cleanly tracked.

## 5. On-Demand Documentation
Read these files in `docs/` when relevant to your task:
- `docs/requirements.md` — Finalized v1 functional requirements, categories, BiH regions, communication, and lifecycle rules.
- `docs/architecture.md` — Stack details, Cloudflare Workers + Supabase setup, image compression, and folder structure.
- `docs/roadmap.md` — The ~12-task project roadmap and commit milestones.
- `docs/project-history.md` — Chronological log of completed tasks, settled decisions, and key files (check to avoid repeating work).
- `docs/technical-notes.md` — Running technical breakdown (functionalities, technologies, methods, and Q&A prep) updated after each task for final project defense/documentation.
- `docs/i18n-guidelines.md` — English/Bosnian translation conventions and domain glossary.
- `docs/ui-ux-guidelines.md` — Research-backed UI/UX best practices for free-sharing, mutual-aid, and mobile-first classifieds apps.
