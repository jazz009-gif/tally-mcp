---
name: tally-gst-reconcile
description: Reconcile Tally sales/purchase data against GST rules and produce a mismatch report. Use when the user asks for GST checking, rate mismatch, ITC verification, GSTR-1 prep, or month-end GST closing — e.g. "GST check kar is month ka".
---

# Tally GST Reconcile

Month-end GST hygiene check on live Tally data.

## GST rate reference (India, 2026)

Standard rates: **0%, 0.25% (rough diamonds), 3% (gold/jewellery), 5%, 12%, 18%, 28%** (+cess on sin/luxury goods).

- **Intra-state supply** → CGST + SGST split (rate ÷ 2 each). e.g. ₹10,000 @ 18% → CGST 9% ₹900 + SGST 9% ₹900.
- **Inter-state supply** → IGST full rate. e.g. ₹10,000 @ 18% → IGST 18% ₹1,800.
- **Reverse Charge (RCM)** → tax paid by recipient; look for RCM-tagged ledgers/vouchers.
- e-Invoice mandatory above **₹5 crore** aggregate turnover; e-way bill for consignment value > **₹50,000**.
- Composition dealers: no input credit, fixed-rate scheme — different flow entirely.

## Workflow

1. Connect (`tally_test_connection`) and fix the company + period (default: current month or quarter).
2. Run `tally_gst_summary` for the period → tax collected by CGST/SGST/IGST buckets.
3. Run `tally_trial_balance` for the same range; cross-check that output tax ledgers roughly match the GST summary.
4. **Mismatch checks — report each with evidence:**
   - Sales booked with GST ledgers that don't exist in the summary (wrong-rate booking, e.g. "CGST 9%" used but rate should be 5%).
   - Taxable-looking sales ledgers (`Sales - Local`, `Sales - Inter-state`) with **no** corresponding tax ledger credit.
   - CGST/SGST charged on what looks like inter-state transactions (party state vs ledger naming) — flag for manual review.
   - Round-off drift > ₹1 per invoice.
5. Output a table: `Check | Result | Evidence | Action`. End with a filing-readiness verdict:
   ✅ ready / ⚠️ fix first / ❌ do not file.

## Rules

- This is a **heuristic** check — always tell the user to confirm against Tally's own `Statutory Reports > GST` before filing.
- Never modify vouchers automatically during reconcile; report only. Fixes need explicit user approval.
- Redact party names in any output the user says is going to their CA.
