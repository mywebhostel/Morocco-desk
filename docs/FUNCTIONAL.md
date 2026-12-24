# Functional Documentation — البوصلة المغربية

**البوصلة المغربية** (*The Moroccan Compass · La Boussole Marocaine*) is a newsroom verification and clean-room editorial workspace built for Moroccan digital publishers and creators covering both Morocco and the world.

It helps editors **discover real news** from Moroccan and international outlets, **cross-check claims across independent sources**, **draft 100% original articles and social formats** from a bare fact sheet, and **block risky or unverified content** before publication.

---

## 1. Brand & Positioning

- **Primary Title (Arabic)**: **البوصلة المغربية**
- **English Subtitle**: *The Moroccan Compass*
- **French Subtitle**: *La Boussole Marocaine*
- **Editorial Tone**: Broadsheet authority inspired by *The New York Times*, styled with understated Moroccan architectural accents (cobalt `#163A63`, Fez terracotta `#A8442C`, Atlas cedar green `#1E563A`, warm cotton paper `#FDFCFA`, and a seamless Moroccan zellige frieze beneath the navigation bar).
- **Positioning**: Deliberately distinct from existing Moroccan outlets such as *Le Desk* (`ledesk.ma`).
- **Internal Metadata Note**: `metadata.json` keeps `"name": "Casa Desk"` for platform continuity; all visible UI branding uses **البوصلة المغربية**.

---

## 2. Users & Roles

| Role | Primary Goals | Main Views Used |
| :--- | :--- | :--- |
| **Reporter / Content Creator** | Pull fresh news, import links, inspect claims, draft articles/Facebook posts/Reel scripts/news cards | Desk, Crawl, Story Inspector, Article Studio |
| **Editor / Reviewer** | Verify multi-source grounding, audit wording overlaps, check visual rights, sign off 4-point checklist, approve publication | Story Inspector, Article Studio (Review tab), Archive |
| **Newsroom Admin** | Track copyright compliance health, spot blocked drafts, prioritize beats by relevance, curate trusted Moroccan & international outlets, export audit CSV | Admin Dashboard, Sources Directory |

---

## 3. Core Navigation & Modules

### 3.1 Broadsheet Header (`TopBar.tsx`)
Three layered navigation zones:
1. **Main Sections** (primary single row): `Front Page`, `Morocco`, `World`, `Economy`, `Tech & AI`, `Sport`, `Culture`, `Climate & Society`.
2. **Newsroom Tools** (right side, muted styling): `Crawl`, `Archive`, `Sources`, `Admin` — plus primary `Crawl News` button in the masthead.
3. **Moroccan Zellige Frieze** (`.zellige-rule`): Repeating geometric divider directly beneath the menu.
4. **Actual & Trending Ribbon**: Unboxed quick filters highlighting current beats — `World Cup 2030`, `Casablanca Heritage`, `AI & Creators`, `Water & Green Energy`, `Atlas Lions`, `E-Commerce`, `Travel & Diaspora`, and `Global Affairs`.

On mobile (`390px`), the masthead collapses cleanly with a swipeable trending strip and a grouped hamburger drawer displaying Arabic section titles alongside English labels.

### 3.2 Front Page & Section Desk (`DeskView.tsx`)
- **Front Page mode**: Asymmetric 3-column broadsheet layout (lead headline/deck, dominant photograph with caption, `At the Desk` metrics & `In the Queue` rail), followed by status underline filters (`All stories`, `Unverified`, `Verified`, `Flagged`, `Published`), search, and a 3-column dispatch grid.
- **Section / Trending mode**: Displays a focused section header (English + Arabic title, description, queue count) and filters stories automatically. If a section has no stories yet, it shows a one-click **`Crawl live <Section>`** button that jumps directly to Crawl pre-filled with that beat's search query and category.

### 3.3 Live Crawl & URL Import (`CrawlView.tsx`)
- **Search Web mode**: Zero-quota live crawling across **Moroccan + International newspapers** and Google News RSS editions.
  - **Newspaper Scope switch**: `All (Moroccan + International)`, `Moroccan`, or `International`.
  - **Quick Niche Presets**: `Casablanca & Heritage`, `Tech & AI Morocco`, `Football & 2030`, `Daily Morocco Brief`, `E-Commerce & Business`, `World Headlines`, and `Climate & Energy`.
- **Import URL mode**: Accepts a public `http://` or `https://` news link, extracts OpenGraph/meta details safely (SSRF-validated), and adds it as `Unverified`.
- Every crawled or imported story enters the Desk with stage **`crawled` (Unverified)**.

### 3.4 Trusted Sources Directory (`SourcesView.tsx`)
- Ships with **15 preconfigured publications**:
  - **6 Moroccan**: MAP News, Médias24, TelQuel, Le Matin, Hespress, L'Économiste.
  - **9 International**: Reuters, The New York Times, BBC News, Le Monde, France 24, Al Jazeera, El País, Deutsche Welle, Africanews.
- Scope filter tabs (`All Sources`, `Moroccan`, `International`), active checkboxes (toggle priority per crawl), add-publication form (name, domain, beat, scope, tier, language), and delete control.

### 3.5 Story Inspector & Fact Verification (`StoryInspector.tsx`)
- Shows **Points to Review Before Drafting** (required/recommended/tip checks).
- **`Verify Facts`** cross-checks extracted statements against live independent Moroccan and international RSS feeds (zero AI quota).
- Renders a claim-by-claim table (`confirmed`, `conflicting`, `unverified`) with linked independent source domains.
- Includes an editable **Clean-Room Bare Fact Sheet**: editors distill verified facts into short plain bullets before invoking AI drafting.
- Provides a **`reviewerApprovedOverride`** escape hatch when a human reviewer has manually verified a story despite automated RSS limits.

### 3.6 Article Studio, Review Tab & News Card (`ArticleStudio.tsx`, `NewsCardCanvas.tsx`)
- Generates a multi-format publishing package strictly from the **Bare Fact Sheet** in **French**, **Moroccan Darija**, or **English**:
  - Full editorial article (`headline`, `deck`, `body`, `disclosureNote`)
  - Ready-to-paste **Facebook post**
  - 45–60 second **Reel script**
  - Downloadable **News Card PNG** (`moroccan-compass-*.png`) rendered on `<canvas>` in `Amiri` RTL for Arabic titles with text-only safe mode
- **Live Copyright & Relevance Score Strip** at the top with a direct link to open review points.
- **Dedicated Review Tab**: Lists dynamic, article-specific review points (with jump links to `Article`, `Facebook`, `Reel`, or `News Card`), interactive **Helpful Review Prompts** (verify figures, tone check, headline match, mobile clarity), and the mirrored 4-point sign-off checklist.
- **Visual Rights Selector**: `graphic` (Text-Only Graphic Card — zero photo risk), `original` (creator-owned photo), `licensed` (CC0/stock with license note), or `unverified` (blocks publishing).
- **Pre-Publish Copyright Gate**: `Mark Published` stays disabled until cleared.

### 3.7 Archive & Admin Dashboard (`ArchiveView.tsx`, `AdminDashboard.tsx`)
- **Archive**: Manage saved drafts and published packages, toggle draft/published status, reopen directly in Studio, or delete.
- **Admin Dashboard**:
  - 4-column KPI strip (average copyright score, average relevance score, compliant vs. review/blocked counts, rights-safe visual %, zero-overlap %).
  - Beat performance table and rule-level averages.
  - Filterable, searchable compliance log showing **`Next: <top review point>`** under flagged articles.
  - One-click **CSV Export** and **`Review in Studio`** jump action.

---

## 4. Business Rules, Scoring & Gates

### 4.1 Verification Verdict (`src/utils/verification.ts`)
| Verdict | Rule |
| :--- | :--- |
| **`verified`** | Every extracted claim is `confirmed` AND corroborated across **2 or more** unique source domains |
| **`disputed`** | At least 1 claim is `conflicting` |
| **`review`** | Otherwise (partial match, unverified claims, 0 claims, or fewer than 2 unique domains) |

**Article Generation Gate (`canGenerateArticle`)**: Allowed only when `stage` is `verified` or `published`, OR `verification.verdict === 'verified'`, OR `verification` exists with `reviewerApprovedOverride === true`.

### 4.2 Copyright Respected Score (0–100, `src/utils/copyright.ts`)
| Rule | Max Points | Key Conditions |
| :--- | ---: | :--- |
| **Original wording & zero overlap** | 30 | Subtract 15 per 7+ word verbatim run, 8 per 6-word run; subtract 10 if headline similarity ≥ 75%, or 5 if ≥ 55% |
| **Independent multi-source grounding** | 25 | 25 pts for 2+ unique domains · 12 pts for 1 · 0 pts for 0 |
| **Rights-safe visual media** | 20 | 20 pts for `graphic`, `original`, or `licensed` · 0 pts for `unverified` |
| **Source attribution & disclosure** | 15 | 10 pts for linked source(s) · 5 pts for disclosure note ≥ 15 characters |
| **Editor copyright sign-off** | 10 | Proportional across 4 checklist items (`originalWording`, `multiSourceVerified`, `rightsSafeVisual`, `shortQuotesAndLinks`) |

**Compliance Grades**:
- **`blocked`**: Any 7+ word verbatim overlap, OR `visualMode === 'unverified'`, OR `score < 60`.
- **`compliant`**: `score >= 85` AND zero 6+ word overlaps AND all **4 of 4** checklist items completed.
- **`review`**: Everything else.

### 4.3 Audience Relevance Score (0–100, `src/utils/copyright.ts`)
- Local Morocco context terms: up to **40 pts** (`10 × unique hits`, capped at 4).
- Recency: **25 pts** (≤ 3 days) · **20 pts** (≤ 7 days) · **14 pts** (≤ 21 days) · **8 pts** (older).
- Trusted source authority: **20 pts** (2+ enabled trusted domains) · **12 pts** (1) · **6 pts** (other cited domain) · **0 pts** (none).
- Multi-format package readiness: **15 pts** (full package) or **8 pts**.

---

## 5. Current Boundaries (Not Yet Built)

- **Browser-local persistence**: Stories, articles, and sources persist in `localStorage` (not a shared cloud database or multi-user backend).
- **No user authentication / RBAC**: Admin Dashboard is a workspace view inside the single-operator app.
- **Drafting languages vs. UI language**: Articles can be drafted in French, Moroccan Darija, or English, and navigation shows bilingual EN/AR section titles, but full UI chrome switching (AR/FR/EN i18n with full RTL layout flip) is not implemented yet.
- **No direct social auto-posting**: Facebook posts, Reel scripts, and News Card PNGs are prepared for copy/download rather than published directly via Meta APIs.
