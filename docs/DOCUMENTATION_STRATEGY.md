# Documentation Strategy — البوصلة المغربية (The Moroccan Compass)

This strategy keeps documentation clear for **human editors and stakeholders** while giving **AI coding agents** accurate, structured context to extend the codebase safely without guessing or regressing rules.

---

## 1. Audience & Document Map

Every document has one primary audience and one clear job—avoid duplicating long paragraphs across files.

| File | Primary Audience | Purpose |
| :--- | :--- | :--- |
| `/README.md` | Everyone | Front door, quick start commands, and navigation map |
| `/docs/DOCUMENTATION_STRATEGY.md` | Owners, leads, AI agents | Governance, update triggers, and single-source-of-truth rules |
| `/docs/FUNCTIONAL.md` | Editors, product owners, admins | What the app does, brand identity, features, scoring rules, and boundaries |
| `/docs/WORKFLOWS.md` | Editors, reviewers, operators | Step-by-step operational SOPs, gates, and visual process flows |
| `/docs/TECHNICAL.md` | Developers & AI agents | Architecture, API contracts, data model, feeds, security, design tokens, and testing |
| `/AGENTS.md` | AI coding agents | High-signal invariants, constraints, verification commands, and continuation roadmap |

---

## 2. Core Principles

1. **Code is the source of truth.** Never document aspirational behavior as shipped. If a feature is planned (for example, full Arabic/French/English UI switching or a server database), label it explicitly under **Roadmap / Current Boundaries**.
2. **One home per fact.** Thresholds live in `/src/utils/*.ts` and are summarized in `FUNCTIONAL.md`; API payloads live in `/server/routes/news.ts` and are documented in `TECHNICAL.md`. Link instead of copying.
3. **Dual readability.**
   - **Humans** get plain-language steps, decision tables, and visual ASCII flowcharts.
   - **AI agents** get exact file paths, type names, invariants, commands, and non-negotiable safety rules.
4. **Keep it concise and scannable.** Prefer short tables, checklists, and clear headings over long narrative walls.

---

## 3. Update Triggers (Definition of Done)

Whenever code changes touch any area below, update the matching document in the same commit/turn:

| Code Change | Documentation to Update |
| :--- | :--- |
| New/changed UI view, navigation section, or trending topic | `FUNCTIONAL.md`, `WORKFLOWS.md` (`src/utils/navigation.ts` section) |
| Changed RSS feed list or newspaper scope | `TECHNICAL.md` (Feed Registry), `FUNCTIONAL.md` (Source counts) |
| Changed copyright/relevance score weights or checklist rules | `FUNCTIONAL.md` (Scoring & Gates), `WORKFLOWS.md`, `AGENTS.md` |
| Changed verification verdict or publishing gate logic | `FUNCTIONAL.md`, `WORKFLOWS.md`, `TECHNICAL.md`, `AGENTS.md` |
| Added/changed API endpoint or request/response schema | `TECHNICAL.md` (API Reference) |
| Changed `localStorage` keys, migration flags, or DB backend | `TECHNICAL.md` (Persistence), `AGENTS.md` |
| Changed env vars, Gemini model, or retry policy | `TECHNICAL.md` (Environment & AI), `AGENTS.md`, `.env.example` |
| Changed visual design tokens, masthead, or zellige motif | `TECHNICAL.md` (Design System) |
| Added/renamed pure utility modules or unit tests | `TECHNICAL.md` (Test Suite), `AGENTS.md` |

---

## 4. Document Status & Review Cadence

- **Verification stamp**: Whenever you do a major architectural or feed update, confirm every command, feed count, and file path listed in `TECHNICAL.md` and `AGENTS.md` still passes.
- **Feed health check**: International and Moroccan RSS endpoints can change URLs or add bot blocking (403). Re-check feed HTTP status codes whenever crawling returns fewer publishers than expected.
- **Future ADRs**: When making major irreversible decisions (e.g., migrating from `localStorage` to Firestore or PostgreSQL, adding multi-user authentication, or introducing a full i18n framework), add short numbered records under `/docs/adr/001-<slug>.md` using four sections: *Context*, *Decision*, *Consequences*, *Alternatives Rejected*.

---

## 5. Writing & Formatting Conventions

- Use **exact file paths** starting from repo root (e.g., `src/utils/copyright.ts`, `server/routes/news.ts`).
- Mark brand names consistently: visible publication name is **البوصلة المغربية** (*The Moroccan Compass · La Boussole Marocaine*); `metadata.json` retains `"Casa Desk"` (do not rename).
- Include exact executable commands for every verification or test step.
- Flag every **gate** (verification gate, copyright gate, SSRF gate) clearly so neither humans nor AI agents accidentally bypass it.
