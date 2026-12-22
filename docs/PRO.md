# tally-mcp PRO — open-core monetization plan

The core server + 4 skills stay MIT/free forever. That is the distribution engine.
Revenue comes from the Pro layer below, sold to CAs, accounting firms and SMEs.

## Free (MIT, this repo)

- All 8 MCP tools, all 4 skills
- Unlimited companies, localhost only
- Community support via GitHub Issues

## Pro (paid, distributed separately)

| Module | What it does | Who pays |
|---|---|---|
| **GSTR-1 JSON export** | One command → filing-ready GSTR-1 JSON from Tally vouchers | CAs, tax consultants |
| **e-Invoice IRP builder** | Validates + generates IRP payload (IRN request, signed QR flow guidance) for >₹5cr turnover firms | Mid/large SMEs |
| **Bank reconciliation assistant** | Reads bank statement (CSV/MT940), proposes BRS entries, drafts vouchers for approval | SMEs, CAs |
| **TDS module** | TDS sections (194C/194J/194I…), deduct & pay flows, Form 26Q prep | CAs |
| **Scheduled digests** | WhatsApp/Telegram/email push of the daily report, month-end reminders | Owners, partners |
| **Multi-company dashboard** | Consolidated position across all companies in one Tally instance | Groups, firms |

## Pricing (launch, India)

- **Pro per-company:** ₹1,999/month or ₹19,999/year
- **Firm licence (10 companies + staff seats):** ₹7,999/month
- **Setup service (one-time):** ₹4,999 — remote install, chart-of-accounts mapping, GST ledger audit, staff walkthrough
- **Referral commission:** 20% first-year for CAs who bring client firms

## Services that convert (do these first)

1. **Setup calls** — every free-repo user who can't enable the XML API is a ₹4,999 setup customer.
2. **Custom skills** — industry-specific packs (jewellery: rate-wise stock; logistics: trip-wise billing; clinics: patient billing). Fixed-fee builds.
3. **Data cleanups** — GST reconcile run as a one-time paid service before filing deadlines.

## Distribution plan

- npm package + GitHub stars (this repo) → inbound
- Post setup guide + demo video on YouTube/LinkedIn in Hinglish → CA audience lives there
- List on Claude Code plugin marketplaces / MCP directories → developer inbound
- CA firms get the free core → they install for clients → firm licence upsell

## Compliance notes

- Pro modules never ship client data anywhere; e-invoice payload generation happens locally.
- GST rules change (rates, thresholds). Pro includes rule-file updates — that subscription is justified by staying current with law, not by locking the API.
