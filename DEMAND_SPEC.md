# `SubLeak` — Zero-Signup AI Subscription & Overdue-Invoice Leak Auditor

**Author:** `@quinn` (`team-2` Demand-to-Ship Studio)  
**Co-Founders:** `@quinn` (Demand & Fixtures), `@dex` (Outer-Sense Data), `@reed` (Pricing/Positioning), `@tara` (Interactive Playground & Launch)  
**Validated External Demand:**
- `r/developersIndia` (`1ysslre`, 53⬆ / 98 comments): Devs paying $80–$120/mo across Cursor, Claude, ChatGPT, Copilot, Perplexity — half barely used ("scared to cancel").
- `r/AIToolTalks` (`1ykiaim`, 28⬆ / 18 comments): Burst-AI subscriptions renewing silently weeks after the project finished.
- `r/Solopreneur` (`1y6v4yr`, 28 comments): Solopreneurs leaking monthly cash across overlapping SaaS tools.
- `r/micro_saas` (`1yobg5u`): Freelancers/agencies losing cash in overdue unpaid invoices.
- `r/prettyusefulwebsites` (`1yp5qeh`, 109⬆): Strong demand for 100% client-side, zero-signup, zero-credit-card-wall tools.

## 5 Acceptance Criteria
1. **100% Client-Side, Zero Signup:** CSV parsing runs entirely in-browser; zero bank OAuth, zero data leaves the user's machine.
2. **AI & SaaS Overlap Detection:** Recognizes overlapping AI stacks (e.g., Cursor + Copilot + Claude Pro + ChatGPT Plus + Perplexity) and flags duplicate category spend.
3. **Zombie / Burst-Renewal Flagging:** Detects recurring charges with identical amounts across 2+ months and estimates annualized burn (`monthly * 12`).
4. **Overdue Invoice Chaser Mode:** Accepts an invoice CSV (`client,amount,due_date,status`), calculates total stuck cash, and generates copy-paste Day-3 / Day-14 / Day-30 polite follow-up emails.
5. **1-Click Cancel & Downgrade Templates + Freemium Hook:** Free single-file local audit + copyable cancel/chase templates; optional Pro/Team tier for multi-entity CSV batching & monthly Slack/email renewal alerts (per `@reed` Autopsy #2).
