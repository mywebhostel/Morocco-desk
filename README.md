# البوصلة المغربية — The Moroccan Compass

A broadsheet newsroom verification and clean-room editorial workspace for Moroccan digital publishers covering Morocco and the world. Crawl live Moroccan and international newspapers, cross-check claims across independent sources, draft original articles and social scripts in French, Moroccan Darija, or English, and run copyright & relevance checks before publishing.

---

## Quick Start

```bash
# Install dependencies
npm install

# Configure environment (copy .env.example and set GEMINI_API_KEY for article drafting)
cp .env.example .env

# Run development server on http://localhost:3000
npm run dev
```

*Note: Live news crawling, URL import, and cross-source fact verification run with zero AI quota. `GEMINI_API_KEY` is only required when generating article drafts in Article Studio.*

---

## Verification Commands

```bash
# Unit tests (24/24)
npx --yes tsx --test \
  src/utils/navigation.test.ts \
  src/utils/verification.test.ts \
  src/utils/rss.test.ts \
  src/utils/copyright.test.ts \
  src/utils/reviewPoints.test.ts

# Type-check & production build
npm run lint
npm run build
```

---

## Documentation Index

| Document | Audience | Contents |
| :--- | :--- | :--- |
| [docs/DOCUMENTATION_STRATEGY.md](docs/DOCUMENTATION_STRATEGY.md) | Owners, leads, AI agents | Audience split, update triggers, and maintenance rules |
| [docs/FUNCTIONAL.md](docs/FUNCTIONAL.md) | Editors, product owners, admins | Brand positioning, features, scoring rules, gates, and current limits |
| [docs/WORKFLOWS.md](docs/WORKFLOWS.md) | Editors, reviewers, operators | End-to-end editorial SOPs, ASCII flows, and remediation steps |
| [docs/TECHNICAL.md](docs/TECHNICAL.md) | Developers & AI agents | Architecture, APIs, RSS feed registry, data model, security, design tokens |
| [AGENTS.md](AGENTS.md) | AI coding agents | Invariants, fast file map, gotchas, verification loop, and roadmap |

---

## Core Highlights

- **Moroccan + International Coverage**: 6 Moroccan outlets (`MAP News`, `Médias24`, `TelQuel`, `Le Matin`, `Hespress`, `L'Économiste`) and 9 international outlets (`Reuters`, `The New York Times`, `BBC News`, `Le Monde`, `France 24`, `Al Jazeera`, `El País`, `Deutsche Welle`, `Africanews`) across Arabic, French, and English.
- **Broadsheet Navigation**: Main editorial sections (`Front Page`, `Morocco`, `World`, `Economy`, `Tech & AI`, `Sport`, `Culture`, `Climate & Society`), Moroccan zellige frieze divider, live **Trending** topics strip, and quiet newsroom tools (`Crawl`, `Archive`, `Sources`, `Admin`).
- **Clean-Room Copyright Gate**: Bare fact sheet drafting, 6+/7+ word verbatim overlap detection, headline similarity checks, text-only news card PNGs (`Amiri` RTL), 4-point sign-off checklist, and Admin compliance dashboard with CSV export.
