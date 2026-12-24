# AGENTS.md — AI Coding Agent Guide

High-signal onboarding guide for any AI coding agent continuing development on **البوصلة المغربية** (*The Moroccan Compass · La Boussole Marocaine*). Read this file and `/docs/TECHNICAL.md` before changing core behavior.

---

## 1. Quick Context

- **What this app is**: A full-stack React 19 + Express + TypeScript editorial newsroom that crawls live Moroccan & international RSS feeds, verifies claims across independent publishers, enforces a clean-room copyright workflow, generates FR/Darija/EN articles + social scripts via Gemini, and provides an Admin Copyright & Relevance Dashboard.
- **Visible brand**: **البوصلة المغربية** (*The Moroccan Compass · La Boussole Marocaine*).
- **Do NOT rename `metadata.json`**: Keep `"name": "Casa Desk"` (platform rule). Keep existing `localStorage` key prefixes (`casadesk_*_v1`) intact so existing user data is not wiped.

---

## 2. Non-Negotiable Invariants

1. **Keep crawl & verify zero-quota.** Never route `/api/news/crawl`, `/api/news/fetch-url`, or `/api/news/verify` through Gemini. Only `POST /api/news/generate` uses `@google/genai` (`gemini-3.5-flash-lite`), and `withRetry()` must **never** retry HTTP `429` / `RESOURCE_EXHAUSTED`.
2. **Enforce verification & copyright gates.**
   - Server-side `canGenerateArticle(story)` must stay enforced in `POST /api/news/generate`.
   - `computeCopyrightCompliance()` must require `checklistCompletedCount === 4` AND zero 6+ word overlaps AND `score >= 85` for `'compliant'`, and must block on 7+ word overlap, `visualMode === 'unverified'`, or `score < 60`.
   - `ArticleStudio` sends the editable **Bare Fact Sheet** (not raw copied source prose) to `/api/news/generate`.
3. **Maintain SSRF & safe-URL hygiene.** Any new server-side HTTP fetch must validate URLs and every redirect hop using `validateExternalFetchUrl()`. Never use `dangerouslySetInnerHTML`.
4. **Use single sources of truth.**
   - Categories & nav sections/trending topics: `src/utils/navigation.ts` (`ALL_NEWS_CATEGORIES`, `MENU_SECTIONS`, `TRENDING_TOPICS`) — imported by both client components and `server/routes/news.ts`.
   - Source seeds: `src/data/seedData.ts` (`MOROCCO_SEED_SOURCES`, `INTERNATIONAL_SEED_SOURCES`).
   - Do not duplicate category arrays in components.
5. **Respect `localStorage` backward compatibility.** If adding new default seed items later, merge non-destructively behind a one-time flag (see `loadSourcesWithInternational()` in `src/App.tsx`).
6. **Preserve the broadsheet design language.**
   - Palette: `#FDFCFA` paper, `#121212` ink, `#163A63` cobalt, `#A8442C` terracotta, `#1E563A` cedar green.
   - Zero static pill capsules for metadata, zero `border-l-4` accent bars, zero decorative pulsing dots, single-line nav links (`whitespace-nowrap shrink-0`).
   - Preserve the `.zellige-rule` Moroccan zellige frieze directly below the navigation menu in `TopBar.tsx` and the `Trending` ribbon beneath it unless the user asks to change them.
7. **Keep API keys server-side.** Never add client-side API key inputs or expose `GEMINI_API_KEY` to Vite (`VITE_*`).

---

## 3. Where Things Live (Fast Map)

| Task | Primary Files |
| :--- | :--- |
| Add/modify main sections or trending topics | `src/utils/navigation.ts`, `src/types/news.ts`, `src/components/TopBar.tsx`, `src/components/DeskView.tsx` |
| Add/remove Moroccan or international RSS feeds | `server/routes/news.ts`, `src/data/seedData.ts`, `src/utils/rss.ts` |
| Adjust fact verification or SSRF rules | `src/utils/verification.ts`, `src/utils/rss.ts`, `server/routes/news.ts` |
| Adjust copyright scoring or relevance formula | `src/utils/copyright.ts`, `src/components/ArticleStudio.tsx`, `src/components/AdminDashboard.tsx` |
| Adjust editorial review prompts / points | `src/utils/reviewPoints.ts`, `src/components/ArticleStudio.tsx`, `src/components/StoryInspector.tsx` |
| Adjust news card PNG rendering | `src/components/NewsCardCanvas.tsx` |
| Adjust masthead, zellige frieze, or theme tokens | `src/index.css`, `src/components/TopBar.tsx`, `index.html` |
| Adjust Gemini prompt / schema / error handling | `server/gemini.ts`, `server/routes/news.ts` |

---

## 4. Verification Loop (Run After Code Changes)

1. **Unit tests (pure logic)**:
   ```bash
   npx --yes tsx --test src/utils/navigation.test.ts src/utils/verification.test.ts src/utils/rss.test.ts src/utils/copyright.test.ts src/utils/reviewPoints.test.ts
   ```
2. **Type-check & build**:
   ```bash
   npm run lint
   npm run build
   ```
3. **Browser smoke check** (after restarting dev server if HMR is disabled):
   - Check `http://localhost:3000` at `1440×900` and `390×844` (`scrollWidth <= innerWidth`).
   - Verify browser console has `0` errors and `0` warnings.
   - Visually inspect masthead, `.zellige-rule`, `Trending` strip, and any modified view.
4. **Update docs**: Check the trigger table in `/docs/DOCUMENTATION_STRATEGY.md` and update affected docs in the same turn.

---

## 5. Known Gotchas

- **HMR is disabled** (`server.ts` serves a WebSocket-free `/@vite/client` shim). Always restart the dev server after code edits before inspecting in a browser.
- **RDF RSS feeds** (like Deutsche Welle) use `<item rdf:about=...>` and `<dc:date>`. Keep `parseRssFeed()` compatible.
- **The Guardian RSS** returns HTTP `403` from this container—do not re-add it without testing live HTTP status first.
- **Amiri Arabic font on `<canvas>`**: `NewsCardCanvas.tsx` waits for `document.fonts.ready` before drawing Arabic titles (`البوصلة المغربية`). Preserve that check.
- **Pure tests use `npx --yes tsx --test`** because source files use extensionless TypeScript imports.

---

## 6. High-Value Next Opportunities (Roadmap)

1. **Full Trilingual UI (AR / FR / EN)**: Add an i18n dictionary and `<html dir="rtl" lang="ar">` toggle covering navigation, Desk labels, Review tab, and Admin UI (matching the existing multilingual drafting and masthead).
2. **Persistent Database Backend**: Move `stories`, `articles`, and `sources` off `localStorage` into Firestore or PostgreSQL so multiple editors share one live newsroom queue with role-based permissions.
3. **RSS Feed Health Diagnostics**: Track HTTP status, latency, and last-item timestamp per feed in the Admin view so broken feeds are spotted immediately.
4. **Automated Deduplication Across Crawls**: Detect near-duplicate headlines across Moroccan and international editions and cluster them as corroborating sources inside a single story card.
5. **Social Publishing & Scheduling**: Optional draft export templates (carousel slides, newsletter digest) once accounts/OAuth are explicitly requested.
