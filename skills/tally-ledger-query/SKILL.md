---
name: tally-ledger-query
description: Query Tally Prime ledgers, balances and reports in natural language. Use when the user asks about any account or party balance, outstanding amounts, sales/purchase figures, trial balance, or P&L — e.g. "Marg Traders ka outstanding kitna hai?" or "is month ka P&L dikhao".
---

# Tally Ledger Query

Turn fuzzy human questions into exact Tally data.

## Workflow

1. **Connect first.** Call `tally_test_connection`. If it fails, tell the user to start Tally Prime and enable the XML API: `F1 > Settings > Connectivity > Client/Server configuration`, port `9000`. Do not retry more than twice.
2. **Company check.** If multiple companies are loaded, call `tally_list_companies` and ask the user which one — never guess.
3. **Map words to ledgers.** Call `tally_list_ledgers`, then fuzzy-match the user's words to ledger names ("cash" → `Cash`, "marg traders" → `Marg Traders Pvt Ltd`). Names must match exactly for any write operation; for reads pick the closest case-insensitive match.
4. **Fetch the data.**
   - One account → `tally_ledger_summary`
   - Many accounts / full position → `tally_trial_balance` (from = FY start `YYYYMMDD`, to = today)
   - Income/expense question → `tally_profit_loss`
   - Tax question → `tally_gst_summary`
5. **Present like an accountant.** Indian number format (₹1,23,456.00), Dr/Cr suffix where meaningful, and always state the date range used.

## Rules

- **Never invent numbers.** If Tally didn't return it, it doesn't exist.
- Dates use Tally format `YYYYMMDD`. Default period = current financial year (1 April → today) unless the user says otherwise.
- If several ledgers match the user's words, list them and ask — wrong-ledger answers are worse than a question.
- If a balance looks absurd (e.g. negative cash), say so and suggest verifying in the Tally GUI.
