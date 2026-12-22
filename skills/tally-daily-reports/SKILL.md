---
name: tally-daily-reports
description: Generate a compact daily/weekly business digest from Tally — sales, receipts, payments, cash & bank position. Use when the user asks "aaj ka report", "daily summary", "morning digest", or wants a regular snapshot of business numbers.
---

# Tally Daily Reports

One command, complete morning digest.

## Workflow

1. Connect (`tally_test_connection`); pick company + date (default: **today**, `YYYYMMDD`).
2. Fetch, in this order:
   - `tally_profit_loss` (today) → sales & expenses booked today
   - `tally_trial_balance` (FY start → today) → cash & bank closing balances
   - `tally_gst_summary` (month start → today) → tax collected so far this month
3. Compose the digest in this exact shape:

```
📊 [Company] — [Date]
────────────────────────────
Sales (today):        ₹X,XX,XXX
Purchases (today):    ₹X,XX,XXX
Receipts booked:      ₹X,XX,XXX
Payments booked:      ₹X,XX,XXX
Cash in hand:         ₹X,XX,XXX Dr
Bank balance:         ₹X,XX,XXX Dr
GST collected (MTD):  ₹X,XX,XXX
────────────────────────────
⚠️ Flags: [anything odd — negative cash, missing receipts, big swing vs yesterday]
```

4. Keep it under 15 lines. Numbers only from Tally output — no estimates.

## Rules

- If Tally isn't running, say exactly that and give the fix (F1 → Connectivity → port 9000), then stop.
- Flags section is mandatory: negative cash balance, large single voucher, or a bank balance that changed wildly vs the trial balance context are worth one line each.
- For a scheduled version (WhatsApp/Telegram push), see docs/PRO.md — this skill only does on-demand.
