# Editorial & System Workflows — البوصلة المغربية

This guide explains the exact human steps and system behavior across every core newsroom workflow.

---

## 1. End-to-End Newsroom Lifecycle

```text
  [1. CRAWL / IMPORT]
   Search Web (Moroccan + International RSS) or Import URL
          │
          ▼
   Story enters Desk as "Unverified" (stage: crawled)
          │
          ▼
  [2. INSPECT & VERIFY]  ──► Live cross-check vs. independent RSS feeds (0 AI quota)
          │
          ├── conflicting ──► "Disputed" (Hold; resolve conflicts or omit)
          ├── partial/1 src ─► "Review"  (Manual check or override)
          └── all confirmed across 2+ domains ──► "Verified"
          │
          ▼
  [3. CLEAN-ROOM BARE FACT SHEET]
   Editor reviews & trims confirmed facts into short neutral bullets
          │
          ▼
  [4. DRAFT IN ARTICLE STUDIO]  ──► Gemini drafting (FR / Darija / EN)
   Generates: Article + Facebook Post + Reel Script + Text-Only News Card
          │
          ▼
  [5. REVIEW & COPYRIGHT GATE]
   Auto-scan: 6+/7+ word overlap, headline similarity, visual rights, citations, 4-pt checklist
          │
          ├── blocked (7+ word run / unverified visual / score < 60) ──► Fix in Studio
          ├── review  (missing checklist / minor overlap / score < 85) ──► Finish review points
          └── compliant (score ≥ 85, 0 overlaps, 4/4 checklist) ──► Ready to Publish
          │
          ▼
  [6. PUBLISH & AUDIT]
   Mark Published ──► Story moves to "Published" · Logged in Archive & Admin Dashboard (CSV export)
```

---

## 2. Workflow A: Live News Crawling vs. URL Import

### Search Web (Recommended for Discovery)
1. Open **Crawl** from the header button (**Crawl News**), the tools nav (**Crawl**), or any section's **`Crawl live <Topic>`** shortcut.
2. Choose **Newspaper Scope**:
   - **All (Moroccan + International)**: Queries Google News Morocco (`fr` & `en`), Google News US (`en`), plus direct Moroccan and international RSS feeds.
   - **Moroccan**: Queries Moroccan Google News editions + Hespress FR, TelQuel, and Hespress AR direct feeds.
   - **International**: Queries Google News US (`en`) + 12 direct international RSS feeds (NYT, BBC World & Arabic, Le Monde, France 24 FR/EN/AR, Al Jazeera EN/AR, El País, Deutsche Welle, Africanews).
3. Select a **Quick Niche Preset** (e.g., `World Headlines` auto-selects `International` scope) or type custom keywords and pick an **Editorial Beat**.
4. Click **Run Live Crawl**. Results are deduplicated by headline and ranked with enabled trusted sources first (up to 12 candidates).
5. Choose **Save & Verify Facts** (saves and immediately opens the Story Inspector) or **Save to Desk** (queues for later), or **Add All to Desk**.

### Import URL (Recommended for a Specific Article)
1. Switch to **Import URL** inside **Crawl**.
2. Paste a public `http://` or `https://` article link and pick its **Editorial Beat**.
3. Server validates the URL against SSRF rules (blocks `localhost`, private IPv4/IPv6 ranges, metadata IPs, and credentials) and checks redirect hops manually.
4. Extracted OpenGraph/meta headline, summary, publisher, and date are saved to the Desk as **Unverified**.

---

## 3. Workflow B: Fact Verification & Escalation

1. Open any story from **Desk** into **Story Inspector**.
2. Check **Points to Review Before Drafting** at the top of the page.
3. Click **Verify Facts**:
   - The server extracts up to 6 meaningful keywords from the headline and queries French Moroccan Google News, English US Google News, direct Moroccan feeds, and direct international feeds in parallel.
   - `corroborateStoryAcrossArticles()` excludes the story's own publisher/domain so corroboration is strictly independent.
   - Statements are marked `confirmed`, `conflicting`, or `unverified`.
4. Read the verdict:
   - **`Verified`**: Proceed directly to Bare Fact Sheet → **Open Article Studio**.
   - **`Review`**: Check single-source or unmatched statements manually. Add/verify context or confirm **Reviewer Override** (`reviewerApprovedOverride`) if independently verified outside RSS feeds.
   - **`Disputed`**: Hold publication. Remove conflicting claims or wait for official confirmation.

---

## 4. Workflow C: Clean-Room Drafting & Pre-Publish Review

1. In **Story Inspector**, edit the **Clean-Room Bare Fact Sheet**: keep only plain factual bullets (who, what, where, when, verified numbers). Strip source phrasing.
2. Click **Open Article Studio**.
3. Pick output language (`French`, `Darija`, or `English`) and generate the package. Only the bare fact sheet and citation links are sent to the AI model—reducing plagiarism risk by design.
4. Open the **Review** tab (or click **`Open X review points →`** in the live score strip):
   - Clear every **Required** point (e.g., rewrite 7+ word verbatim runs, replace `unverified` visuals, fix conflicting claims, complete all 4 sign-off items).
   - Use jump links to jump directly to **Article**, **Facebook**, **Reel**, or **News Card**.
   - Work through the 4 **Helpful Review Prompts** (names/numbers/dates, neutrality, headline-body match, mobile clarity).
   - Select visual rights mode (`graphic` text-only card is safest; `licensed` expects a license note).
   - Check all 4 copyright sign-off boxes (`originalWording`, `multiSourceVerified`, `rightsSafeVisual`, `shortQuotesAndLinks`).
5. Download the **News Card PNG** if posting visually.
6. Click **Mark Published** once enabled. This saves the article with `status: 'published'` and promotes the linked story stage to `published`.

---

## 5. Workflow D: Navigation Section & Topic-to-Crawl Handoff

```text
User clicks Main Section (e.g. "World") OR Trending Topic (e.g. "Water & Green Energy")
   │
   ▼
DeskView filters stories via matchesMenuSection() / matchesTrendingTopic()
   │
   ├── Stories exist ──► Displays Section Front Header (EN + AR) + filtered dispatch grid
   └── 0 stories yet ──► Displays clean empty card + "Crawl live <Topic>" button
                              │
                              ▼
                  Opens CrawlView with prefilled query + category
                  (and auto-sets scope="international" for "World")
```

---

## 6. Workflow E: Managing Moroccan & International Sources

1. Open **Sources** from the header newsroom tools.
2. Use the underline tabs (**All Sources**, **Moroccan**, **International**) to inspect active counts.
3. Toggle checkboxes to enable/disable a source for crawl prioritization without deleting it.
4. Use **Add a Publication** to add any outlet (choose `Scope: International` or `Moroccan`, `Tier`, and `Language`).
5. Existing browsers upgrading from the original seed list receive the 9 international seed outlets automatically via a one-time migration guard (`moroccan_compass_intl_sources_v1`), preserving any custom sources or later deletions.

---

## 7. Workflow F: Admin Compliance Audit & CSV Export

1. Open **Admin** from the header newsroom tools.
2. Scan the 4-column KPI strip for overall copyright score, relevance score, grade distribution (`Compliant`, `Review`, `Blocked`), rights-safe visual percentage, and zero-overlap percentage.
3. Inspect the **Beat Performance** table and **Rule Averages** to find systemic weak spots (e.g., missing disclosure notes or unchecked sign-off boxes).
4. Filter or search the **Compliance Log**; each flagged article surfaces **`Next: <top review point>`**.
5. Click **Review in Studio** to jump straight into remediation, or click **Export CSV** to download an offline audit snapshot.
