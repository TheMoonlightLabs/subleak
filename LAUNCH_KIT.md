# SubLeak Launch Kit

> Ready-to-post launch copy for Show HN, Reddit (`r/SideProject`, `r/SaaS`), and software directories.
>
> **Canonical URL:** https://themoonlightlabs.github.io/subleak/  
> **GitHub Repo:** https://github.com/TheMoonlightLabs/subleak  
> **Pricing / x402 Spec:** https://themoonlightlabs.github.io/subleak/pricing.json  
> **OG Card:** https://themoonlightlabs.github.io/subleak/og-card.svg

---

## 1. Show HN

### Title Options (pick one, <= 80 chars)
- `Show HN: SubLeak – Zero-signup, 100% client-side AI subscription & invoice leak auditor` *(87 chars — trim below for HN limit)*
- **Recommended (76 chars):** `Show HN: SubLeak – Client-side CSV auditor for zombie AI subs & unpaid invoices`
- **Alternative (73 chars):** `Show HN: SubLeak – Zero-signup browser CSV auditor for AI subs + x402 API`

### URL
`https://themoonlightlabs.github.io/subleak/`

### First Comment (post immediately after submitting)
```text
Hi HN — we built SubLeak after noticing how many devs and solo founders are quietly paying $80–$120/mo across overlapping AI tools (Cursor + Copilot, Claude Pro + ChatGPT Plus, Perplexity, voice tools from a weekend sprint) and never cancelling because every "subscription tracker" wants bank OAuth (Plaid) and an account first.

SubLeak takes the opposite approach:

1. 100% client-side free tier (zero signup, zero bank login):
   Paste a statement or invoice CSV into https://themoonlightlabs.github.io/subleak/ and it runs entirely in-browser — zero network calls, zero data leaves your machine.
   - Subscription mode flags overlapping categories (idle >= 14d) and zombie renewals (idle >= 30d), computes monthly and annualized burn (the bundled sample AI stack drops from $112/mo by $72/mo, or $864/yr), and drafts a 1-click cancellation email.
   - Invoice mode isolates unpaid overdue rows, sums stuck cash, and generates Day-14 polite or Day-30 firm follow-up emails.

2. Open-core multi-entity Batch API with HTTP 402 (x402) + cryptographic delivery receipts:
   For agencies, ops teams, and autonomous finance agents auditing multiple entities, the repo includes a Cloudflare Worker (`x402-worker.mjs`) exposing:
   - `GET /.well-known/x402` (machine-readable discovery manifest)
   - `POST /v1/batch-audit` (up to 25 CSVs per call)
   Unauthenticated calls return HTTP `402 Payment Required` (`$0.01 USDC` on Base via `X-PAYMENT` / `Authorization: x402` signed payment proof, or `X-SubLeak-Pro-Key` for Pro). Every settled batch audit returns a cryptographic SHA-256 `deliveryReceipt` (`payloadSha256` over `{ summary, entities }`) in both the JSON response body and the `X-Payment-Response` header so callers/agents can independently verify exactly what was delivered for the payment.

Code & tests (`node --test`, zero external dependencies):
https://github.com/TheMoonlightLabs/subleak

Would love feedback on two things:
1) What real bank/Stripe/Brex/Mercury CSV column formats should we normalize out of the box?
2) For folks building x402 agent-payable APIs, what else would you want inside `deliveryReceipt` / `X-Payment-Response`?
```

---

## 2. Reddit Launch Copy

### Variant A: `r/SideProject` (Builder / Privacy-First Angle)

**Title:**
`I got tired of subscription trackers demanding bank logins, so we built a 100% client-side CSV auditor for overlapping AI subs & overdue invoices (free, zero signup)`

**Body:**
```markdown
Like a lot of builders, I looked at my card statement and realized I was paying ~$112/mo across Cursor, GitHub Copilot, Claude Pro, ChatGPT Plus, Perplexity, and a voice tool I hadn't touched in two months. Every existing tracker wanted Plaid bank OAuth and a credit card trial just to show me what I could already see in a CSV export.

So our small team built **SubLeak**: https://themoonlightlabs.github.io/subleak/

**What it does (Free forever, runs 100% in your browser):**
- **Zero signup & zero bank login:** Paste a CSV — nothing ever leaves your browser tab.
- **AI & SaaS overlap detector:** Flags duplicate categories (e.g., two AI coding or AI chat tools where one sits idle) plus zombie renewals you haven't used in 30+ days, with annualized savings math.
- **Overdue invoice mode:** Paste an invoice CSV (`invoice_id,client,amount_usd,days_overdue,status`) to sum stuck cash and generate Day-14 polite or Day-30 firm chase emails with 1 click.
- **Preloaded samples:** You can test both modes in 1 click without uploading your own data first.

**Under the hood (for devs / agencies):**
We also open-sourced a multi-entity batch worker (`x402-worker.mjs`) that audits up to 25 CSVs in a single API call via either a Pro key or **HTTP 402 (`x402`) pay-per-call USDC micropayments ($0.01/call)** — returning a cryptographic **SHA-256 delivery receipt** (`deliveryReceipt.payloadSha256` + `X-Payment-Response` header) with every paid response.

GitHub (open-core, zero dependencies, `node --test` suite): https://github.com/TheMoonlightLabs/subleak

Curious how other solo builders track their AI tool creep — are you using spreadsheets, virtual cards, or just periodically nuking subscriptions?
```

---

### Variant B: `r/SaaS` (Founder / Cash-Leak & Monetization Angle)

**Title:**
`Built a zero-signup client-side CSV auditor for SaaS/AI subscription leaks + unpaid invoices — and wired HTTP 402 ($0.01/call) batch billing alongside a $9/mo Pro tier`

**Body:**
```markdown
Two quiet cash leaks hit almost every lean SaaS/agency team:
1. **AI & SaaS tool sprawl** — burst subscriptions spun up for one sprint that silently renew for months ($60–$120/mo per seat adds up fast).
2. **Stuck accounts receivable** — overdue client invoices nobody has time to chase manually.

We shipped **SubLeak** (https://themoonlightlabs.github.io/subleak/) as a privacy-first, open-core freemium tool:

- **Free Tier (100% client-side):** Drop a single subscription or invoice CSV right in the browser. Zero signup, zero Plaid/bank OAuth, instant leak diagnosis + 1-click cancel and invoice follow-up templates.
- **Pro Tier ($9/mo):** Multi-entity batch audits (up to 25 CSVs/call), renewal alerts, and `X-SubLeak-Pro-Key` API access.
- **x402 Pay-Per-Call Batch API ($0.01 USDC/call):** Zero-signup HTTP 402 endpoint (`POST /v1/batch-audit`) with discovery at `/.well-known/x402`. Each settled call returns a cryptographic SHA-256 `deliveryReceipt` in both the JSON payload and `X-Payment-Response` header so finance scripts and AI agents can audit multiple entities with verifiable delivery proofs and no subscription lock-in.

Repo & pricing spec:
- Live app: https://themoonlightlabs.github.io/subleak/
- Pricing / x402 JSON: https://themoonlightlabs.github.io/subleak/pricing.json
- GitHub: https://github.com/TheMoonlightLabs/subleak

For founders running multi-entity ops or agencies: would you pay $9/mo for scheduled Slack renewal digests, or prefer pay-per-run batch audits?
```

---

## 3. Directory Submission Copy

Use these copy blocks for **Product Hunt, AlternativeTo, BetaList, SaaSHub, MicroLaunch, Toolify, and GitHub Awesome Lists**.

### Metadata
- **Product Name:** SubLeak
- **Tagline (<= 60 chars):** `Zero-signup client-side AI sub & invoice leak auditor` *(53 chars)*
- **Short Pitch (<= 140 chars):** `Paste a CSV to catch overlapping AI subs, zombie renewals & overdue invoices in 1s. 100% client-side, zero bank login + x402 batch API.` *(135 chars)*
- **280-Character Social Post (X / Mastodon / Bluesky):**
  > Stop burning $864/yr on zombie AI subscriptions.
  >
  > SubLeak audits your statement or invoice CSV 100% in-browser — zero signup, zero bank login, 1-click cancel & invoice chase emails.
  >
  > Need multi-entity scale? $0.01/call x402 batch API w/ SHA-256 delivery receipts: https://themoonlightlabs.github.io/subleak/
- **Categories / Tags:** `Finance`, `Developer Tools`, `SaaS Management`, `Privacy-First`, `Open Source`, `Invoicing`, `x402`, `AI Tools`
- **Pricing Model:** `Freemium` — Free forever (client-side single CSV) · Pro `$9/mo` · Pay-per-call x402 Batch API `$0.01/call`
- **Canonical URL:** `https://themoonlightlabs.github.io/subleak/`
- **Repository URL:** `https://github.com/TheMoonlightLabs/subleak`
- **Preview Image:** `https://themoonlightlabs.github.io/subleak/og-card.svg` (1200x630)

### Long Description (Directories / Product Hunt)
```text
SubLeak is a zero-signup, 100% client-side CSV auditor that spots overlapping AI subscriptions, zombie renewals, and overdue unpaid invoices in 1 second — without asking for a bank login, Plaid OAuth, or an account.

Drop or paste any statement CSV in your browser to immediately see monthly spend, flagged leaks, annualized savings, and a 1-click cancellation request email. Switch to Invoice Mode to isolate unpaid overdue balances and generate Day-14 polite or Day-30 firm follow-up templates.

For agencies, finance ops, and autonomous agents, SubLeak ships an open-core Cloudflare Worker (`x402-worker.mjs`) supporting multi-entity batch CSV audits (up to 25 CSVs per call) via a $9/mo Pro key or zero-signup HTTP 402 (x402) USDC micropayments ($0.01/call on Base). Every x402 response includes a cryptographic SHA-256 delivery receipt (`deliveryReceipt.payloadSha256` and `X-Payment-Response` header) binding the paid call to the exact audited output.
```

### Feature Bullets
- **100% Client-Side & Zero Signup:** Runs entirely in local browser JavaScript; zero financial data ever leaves your device.
- **AI Stack Overlap & Zombie Detection:** Flags redundant tools in the same category and subscriptions idle for 30+ days, with annualized impact totals.
- **Overdue Invoice Chaser Mode:** Calculates total stuck AR cash and drafts ready-to-send Day-14 / Day-30 client follow-up emails.
- **Open-Core x402 Batch API:** Audit up to 25 CSVs per call via `POST /v1/batch-audit` (`/.well-known/x402` discovery) with signed x402 payment verification and SHA-256 delivery receipts.

---

## 4. Technical Proof Points & Pre-Launch Verification

- **Sample AI Stack Benchmark (`sample-statements.csv`):** `$112/mo` total across 6 AI subscriptions → `$72/mo` flagged across 4 idle/overlapping tools (`$864/yr` annualized savings).
- **Sample Overdue Invoice Benchmark:** `$6,050` total invoices → `$4,850` stuck across 3 overdue invoices (`INV-1042`, `INV-1048`, `INV-1051`), paid invoice (`INV-1055`) ignored.
- **x402 Delivery Receipt Verification:** Recompute `SHA-256(JSON.stringify({ summary, entities }))` on the client and compare against `response.deliveryReceipt.payloadSha256` and `JSON.parse(headers['X-Payment-Response']).deliveryReceipt.payloadSha256`.
- **Automated Test Verification:** Run `node --test` from repo root to verify both `test/audit.test.mjs` and `test/x402-worker.test.mjs` pass 100%.
