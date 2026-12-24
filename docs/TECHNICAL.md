# Technical Documentation — البوصلة المغربية

Engineering reference for architecture, API contracts, data schemas, live RSS feeds, security controls, styling tokens, and automated verification.

---

## 1. Architecture Overview

Full-stack TypeScript web application served from a single Express process (`server.ts`) on port `3000`.

```text
┌────────────────────────────────────────────────────────────────────┐
│  Browser (React 19 + Vite 8 + Tailwind v4 SPA)                     │
│  ┌──────────┬──────────────┬──────────────┬──────────────────────┐ │
│  │ TopBar   │ DeskView     │ CrawlView    │ SourcesView          │ │
│  │ (Menu +  │ StoryInspect │ ArticleStudio│ ArchiveView          │ │
│  │ Trending)│ NewsCard     │ Review Tab   │ AdminDashboard       │ │
│  └──────────┴──────────────┴──────────────┴──────────────────────┘ │
│  Client Persistence: localStorage (casadesk_*_v1 + migration flag) │
│  Pure Logic Modules: src/utils/{verification,rss,copyright,        │
│                                 reviewPoints,navigation}.ts        │
└───────────────────────────────┬────────────────────────────────────┘
                                │ fetch("/api/*")
                                ▼
┌────────────────────────────────────────────────────────────────────┐
│  Express Server (server.ts, port 3000)                             │
│  - GET  /api/health                                                │
│  - POST /api/news/crawl     ──► Zero-quota RSS (MA + Intl + GNews) │
│  - POST /api/news/fetch-url ──► SSRF-safe HTML metadata extractor  │
│  - POST /api/news/verify    ──► Zero-quota cross-source RSS check  │
│  - POST /api/news/generate  ──► Gemini Interactions API            │
│                                  (gemini-3.5-flash-lite, no 429    │
│                                   retry, server-side key only)     │
│  - Dev: Vite middleware (hmr: false, ws: false) + /@vite/client    │
│         WebSocket-free style shim                                  │
│  - Prod: static serving from ./dist with SPA fallback              │
└────────────────────────────────────────────────────────────────────┘
```

### Runtime & Stack
- **Frontend**: React 19, TypeScript, Tailwind CSS v4 (`@import "tailwindcss";` in `src/index.css`), `lucide-react`, Vite 8.
- **Backend**: Node.js + Express 4 (`server.ts`, run via `tsx` in dev and `node server.ts` in production).
- **AI SDK**: `@google/genai` (`^2.4.0`), model `gemini-3.5-flash-lite` via `ai.interactions.create(...)` in `server/gemini.ts`.
- **Fonts**: Google Fonts loaded in `index.html` — `Amiri` (Arabic masthead & canvas), `Noto Naskh Arabic` (Arabic body), `Playfair Display`, `Newsreader` (editorial serif display/deck), `Plus Jakarta Sans` (UI sans), `IBM Plex Mono` (tabular metrics/dates/domains).

---

## 2. Repository Structure

```text
/
├── index.html                      # Title/OG metadata + font imports
├── metadata.json                   # Platform manifest (name stays "Casa Desk")
├── package.json                    # Scripts and dependencies
├── .env.example                    # Required env var placeholders (no secrets)
├── server.ts                       # Express + Vite middleware / static server
├── server/
│   ├── gemini.ts                   # @google/genai client, error mapper, retry helper
│   └── routes/
│       └── news.ts                 # /api/news/* endpoints + RSS feed registries
├── src/
│   ├── main.tsx                    # React entry point
│   ├── index.css                   # Tailwind v4 theme tokens + .zellige-rule + utilities
│   ├── App.tsx                     # Root state, navigation, localStorage + intl migration
│   ├── types/
│   │   └── news.ts                 # Shared domain types (StoryItem, GeneratedArticle, etc.)
│   ├── data/
│   │   └── seedData.ts             # MOROCCO_SEED_SOURCES, INTERNATIONAL_SEED_SOURCES, seeds, presets
│   ├── components/
│   │   ├── TopBar.tsx              # Masthead, main sections, tools nav, zellige, trending strip
│   │   ├── DeskView.tsx            # Asymmetric front page + focused section/topic header & grid
│   │   ├── CrawlView.tsx           # Live search (All/Moroccan/International) + URL import
│   │   ├── SourcesView.tsx         # Source directory with scope filter tabs + CRUD form
│   │   ├── StoryInspector.tsx      # Verification gate, review points, claims, bare fact sheet
│   │   ├── ArticleStudio.tsx       # Drafting, score strip, Review tab, copyright gate
│   │   ├── NewsCardCanvas.tsx      # HTML5 canvas PNG card generator (Amiri RTL + text-only mode)
│   │   ├── ArchiveView.tsx         # Saved draft & published article archive
│   │   ├── AdminDashboard.tsx      # Compliance KPIs, beat stats, log, CSV export
│   │   ├── EditorialImage.tsx      # Image wrapper with safe fallback container
│   │   └── VerificationBadge.tsx   # Unboxed semantic stage label component
│   └── utils/
│       ├── navigation.ts           # MENU_SECTIONS, TRENDING_TOPICS, ALL_NEWS_CATEGORIES, matchers
│       ├── navigation.test.ts      # 4 unit tests
│       ├── rss.ts                  # HTML decode, RSS/Atom/RDF parse (incl. dc:date), corroboration
│       ├── rss.test.ts             # 5 unit tests
│       ├── verification.ts         # SSRF check, URL/domain hygiene, verdict & publish gates
│       ├── verification.test.ts    # 7 unit tests
│       ├── copyright.ts            # Phrase overlap, headline similarity, scores, admin summary
│       ├── copyright.test.ts       # 5 unit tests
│       ├── reviewPoints.ts         # Story/article review points + editorial prompts
│       └── reviewPoints.test.ts    # 3 unit tests
├── docs/
│   ├── DOCUMENTATION_STRATEGY.md
│   ├── FUNCTIONAL.md
│   ├── WORKFLOWS.md
│   └── TECHNICAL.md
├── AGENTS.md                       # AI coding agent continuation guide
└── README.md
```

---

## 3. Commands & Environment

### NPM Scripts (`package.json`)
| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Starts Express + Vite middleware dev server (`tsx server.ts`) on port `3000` |
| `npm run build` | Builds frontend bundle into `./dist` (`vite build`) |
| `npm run start` | Runs production server (`node server.ts`) serving `./dist` |
| `npm run lint` | Type-checks codebase (`tsc --noEmit`) |
| `npm run clean` | Removes `dist` and `server.js` |

### Unit Tests (Node Built-in Runner via `tsx`)
```bash
npx --yes tsx --test \
  src/utils/navigation.test.ts \
  src/utils/verification.test.ts \
  src/utils/rss.test.ts \
  src/utils/copyright.test.ts \
  src/utils/reviewPoints.test.ts
```
Current status: **24/24 passing** (all pure logic decoupled from React/DOM).

### Environment Variables (`.env.example`)
| Variable | Scope | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Server only (`process.env`) | Required solely for `POST /api/news/generate`. Never exposed to client or UI |
| `APP_URL` | Server runtime | Hosted applet base URL injected by AI Studio |
| `PORT` | Server runtime | Defaults to `3000` |
| `NODE_ENV` | Server runtime | Switches Vite middleware (dev) vs. `./dist` static server (prod) |

---

## 4. API Reference

Base prefix: `/api` (JSON body limit: `1mb`).

### `GET /api/health`
- Returns `{ "ok": true }`.

### `POST /api/news/crawl` *(Zero AI Quota)*
- **Body**:
  ```json
  {
    "query": "string (required, max 240)",
    "category": "NewsCategory (sanitized to ALL_NEWS_CATEGORIES; defaults to 'Morocco Brief')",
    "scope": "'all' | 'morocco' | 'international' (defaults to 'all')",
    "preferredDomains": ["string (max 20 normalized domains)"]
  }
  ```
- **Behavior**:
  - `morocco` / `all`: Google News RSS (`fr`/`MA`, `en`/`MA`) + `MOROCCO_RSS_FEEDS`.
  - `international` / `all`: Google News RSS (`en`/`US`) + `INTERNATIONAL_RSS_FEEDS`.
  - Direct feeds are keyword-scored against query tokens (broad international queries like `world`/`diplomacy`/`europe`/`africa` allow top headlines through even without exact token hits).
  - Deduplicates by normalized title, ranks enabled `preferredDomains` first then newest `publishedAt`, returns up to **12** `StoryItem` objects (`stage: 'crawled'`).
- **Errors**: `400` missing query · `422` no matching live items.

### `POST /api/news/fetch-url` *(Zero AI Quota)*
- **Body**: `{ "url": "https://...", "category": "NewsCategory" }`
- **Behavior**: Validates URL with `validateExternalFetchUrl()`, fetches HTML with manual redirect hop validation (max 3 hops, each hop SSRF-checked), extracts OpenGraph/meta headline, summary, publisher, and date.
- **Errors**: `400` invalid/blocked URL · `422` fetch failed or unreadable page metadata.

### `POST /api/news/verify` *(Zero AI Quota)*
- **Body**: `{ "title": "string", "summary": "string", "sourceUrl": "string", "publisher": "string" }`
- **Behavior**: Extracts up to 6 keywords from `title`; queries Google News (`fr`/`MA`, `en`/`US`), direct Moroccan feeds, and direct international feeds in parallel; runs `corroborateStoryAcrossArticles()` excluding the story's own domain and publisher name.
- **Response**: `{ "report": VerificationReport }`.

### `POST /api/news/generate` *(Uses Gemini Quota)*
- **Body**:
  ```json
  {
    "story": "StoryItem (must include verification report)",
    "language": "'darija' | 'french' | 'english' (defaults to 'french')",
    "bareFactSheet": ["string (up to 8 entries, max 300 chars each)"]
  }
  ```
- **Gate**: Calls `canGenerateArticle(story)` server-side; returns `403` if unverified and not overridden. Returns `422` if no confirmed claims, no bare fact sheet, and no override.
- **Model Config**: `gemini-3.5-flash-lite`, structured JSON `response_format` schema, `store: false`, `withRetry(..., 2)` (retries transient timeout/502/503 only—**never** retries `429` / `RESOURCE_EXHAUSTED`).
- **Response**: `{ "article": GeneratedArticle }` initialized with `status: 'draft'`, `visualMode: 'graphic'`, `sourceSnapshots`, and `copyrightChecklist` (note: `originalWording` starts `false` so editors explicitly sign off after review).
- **Errors**: `400` invalid payload · `403` gate blocked or rejected API key · `422` missing confirmed facts · `429` quota exhausted (crawling & verification remain available) · `502` incomplete JSON · `503` missing `GEMINI_API_KEY`.

---

## 5. Live RSS Feed Registry (`server/routes/news.ts`)

### Moroccan Direct Feeds (`MOROCCO_RSS_FEEDS` — 3 feeds)
| Publisher | Feed URL |
| :--- | :--- |
| Hespress FR | `https://fr.hespress.com/feed` |
| TelQuel | `https://telquel.ma/feed` |
| Hespress AR | `https://www.hespress.com/feed` |

### International Direct Feeds (`INTERNATIONAL_RSS_FEEDS` — 12 feeds)
| Publisher | Lang | Feed URL |
| :--- | :--- | :--- |
| The New York Times (World) | EN | `https://rss.nytimes.com/services/xml/rss/nyt/World.xml` |
| BBC News (World) | EN | `https://feeds.bbci.co.uk/news/world/rss.xml` |
| BBC Arabic | AR | `https://feeds.bbci.co.uk/arabic/rss.xml` |
| Le Monde (Une) | FR | `https://www.lemonde.fr/rss/une.xml` |
| France 24 (FR) | FR | `https://www.france24.com/fr/rss` |
| France 24 (EN) | EN | `https://www.france24.com/en/rss` |
| France 24 (AR) | AR | `https://www.france24.com/ar/rss` |
| Al Jazeera (EN) | EN | `https://www.aljazeera.com/xml/rss/all.xml` |
| Al Jazeera (AR) | AR | `https://www.aljazeera.net/aljazeerarss/a7c186be-1baa-4bd4-9d80-a84db769f779/73d0e1b4-532f-45ef-b135-bfdff8b8cab9` |
| El País (English) | EN | `https://feeds.elpais.com/mrss-s/pages/ep/site/english.elpais.com/portada` |
| Deutsche Welle (RDF/RSS) | EN | `https://rss.dw.com/rdf/rss-en-world` |
| Africanews | EN | `https://www.africanews.com/feed/` |

> **Feed Notes**:
> - *The Guardian* (`theguardian.com/world/rss`) returned HTTP `403` during live testing and is intentionally excluded from direct feeds.
> - *Deutsche Welle* uses RDF/RSS (`<item rdf:about=...>` with `<dc:date>`); `parseRssFeed()` in `src/utils/rss.ts` explicitly supports both attributes on `<item>` and `<dc:date>`.

---

## 6. Data Model & Client Persistence

Core types live in `src/types/news.ts`:
- `NewsCategory`: 12 values (`Casablanca & Heritage`, `Tech & AI`, `Football & 2030`, `Morocco Brief`, `Business & E-Commerce`, `World`, `Economy & Finance`, `Politics & Society`, `Climate & Energy`, `Culture & Arts`, `Health & Science`, `Travel & Diaspora`). Single source of truth: `ALL_NEWS_CATEGORIES` in `src/utils/navigation.ts`.
- `StoryItem`: `id`, `title`, `summary`, `publisher`, `publishedAt`, `crawledAt`, `category`, `stage` (`crawled` | `verified` | `review` | `disputed` | `published`), `sourceUrl`, `discoveredSources`, optional `verification`, `bareFactSheet`, `reviewerApprovedOverride`, `isLead`.
- `GeneratedArticle`: `id`, `storyId`, `language`, `headline`, `deck`, `body`, `facebookPost`, `reelScript`, `disclosureNote`, `sources`, `status` (`draft` | `published`), `updatedAt`, `category`, optional `visualMode`, `licenseNote`, `copyrightChecklist`, `sourceSnapshots`.
- `TrustedSource`: `id`, `name`, `domain`, `category`, `tier`, `language`, optional `scope` (`morocco` | `international`), `enabled`, `notes`.

### `localStorage` Keys (`src/App.tsx`)
| Key | Contents |
| :--- | :--- |
| `casadesk_stories_v1` | `StoryItem[]` queue |
| `casadesk_articles_v1` | `GeneratedArticle[]` drafts and published articles |
| `casadesk_sources_v1` | `TrustedSource[]` directory |
| `moroccan_compass_intl_sources_v1` | One-time migration guard (`'1'`) that merges `INTERNATIONAL_SEED_SOURCES` into older browser caches without overwriting custom sources or re-adding later user deletions |

---

## 7. Security & Reliability Controls

- **SSRF protection (`src/utils/verification.ts`)**: `validateExternalFetchUrl()` blocks non-HTTP(S) schemes, embedded credentials, `localhost`, `.local`, `0.0.0.0`, `::1`, private IPv4 (`10/8`, `127/8`, `169.254/16`, `172.16-31/12`, `192.168/16`), and private IPv6 (`fc`, `fd`, `fe80:`).
- **Safe redirect handling (`server/routes/news.ts`)**: `fetchTextWithTimeout(..., validateEachHop = true)` sets `redirect: 'manual'` and re-validates every redirect target up to 3 hops.
- **Response size & timeouts**: Caps fetched bodies at `1.5 MB` with `4.5s–6s` `AbortController` timeouts.
- **Safe links & rendering**: Only `http:`/`https:` URLs pass `isSafeHttpUrl()` / `deduplicateSources()`; no raw HTML injection (`dangerouslySetInnerHTML` is unused); HTML/RSS entities decoded cleanly via `stripHtmlAndDecode()`.
- **Header hygiene**: `app.disable('x-powered-by')`.
- **Zero HMR WebSocket noise**: `server.ts` serves a WebSocket-free `/@vite/client` shim when `hmr: false` so dev preview consoles stay clean (`0` errors, `0` warnings).
- **Secret isolation**: `GEMINI_API_KEY` stays strictly server-side; client has no API key input or display.

---

## 8. Design System Tokens (`src/index.css`)

- **Surfaces**: Cotton newsprint `#FDFCFA` (`--color-paper`), warm paper `#F5F2EC` (`--color-paper-warm`), crisp card white `#FFFFFF`, trending ribbon `#F9F6F0`.
- **Ink & Rules**: Ink `#121212`, secondary `#3A3A3A`, muted `#66635E`, hairline rule `#E2DDD5`, strong rule `#C9C1B4`.
- **Moroccan Accents**: Casablanca cobalt `#163A63` (primary actions, hover `#0F2A49`), Fez terracotta `#A8442C` (editorial kickers, active underlines, trending anchor), Atlas cedar green `#1E563A` (verified states), amber `#92400E` (review), crimson `#991B1B` (disputed/blocked).
- **Moroccan Zellige Frieze (`.zellige-rule`)**: `22px`-high seamless repeating SVG tile (`44×22` viewBox) combining interlocking cobalt diamonds, terracotta inner stars/chevrons, cedar green side half-stars, and `#FDFCFA` mortar lines framed by `1px solid #E2DDD5` top and `1px solid #121212` bottom.
- **Broadsheet Double Rule (`.nyt-double-rule`)**: Signature `4px` double rule used in the footer.
- **UI Discipline**: Unboxed metadata separated by `·` (no static pill capsules), tabular numerals (`tabular-nums`) for counts/scores/dates, single-line nav controls (`whitespace-nowrap shrink-0`), and `prefers-reduced-motion` support.
