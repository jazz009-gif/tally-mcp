---
name: tally-invoice-entry
description: Create Tally vouchers (sales invoices, purchases, payments, receipts) from user text, chat or document details. Use when the user says "invoice daal do", "entry kar do", "voucher banao" or gives invoice details to record in Tally.
---

# Tally Invoice Entry

Turn invoice details into a balanced Tally voucher, safely.

## Workflow

1. **Connect** (`tally_test_connection`) and identify the company (`tally_list_companies` if needed).
2. **Gather the details.** Ask for anything missing: date, party, amount, GST rate, place of supply, ledger for sale/purchase, payment terms. Do not guess tax rates.
3. **Map ledgers.** Call `tally_list_ledgers` and match: party ledger (Sundry Debtors/Creditors), sales/purchase ledger, tax ledgers (`CGST 9%`, `SGST 9%`, `IGST 18%`…), round-off ledger if used.
4. **Compute GST** (India):
   - Intra-state → split CGST+SGST (half each); Inter-state → IGST.
   - If amount is **GST-inclusive**: base = amount / (1 + rate). e.g. ₹11,800 inclusive @18% → base ₹10,000, tax ₹1,800.
5. **Build the voucher lines** (sales example):

   | Side | Ledger | Amount |
   |---|---|---|
   | Debit | Party (Sundry Debtor) | 11,800.00 |
   | Credit | Sales - Local | 10,000.00 |
   | Credit | CGST 9% | 900.00 |
   | Credit | SGST 9% | 900.00 |

   Debits − credits must equal **0.00** — verify before calling the tool.
6. **Show the draft to the user and get confirmation** — always. Show ledger names verbatim.
7. Call `tally_create_voucher` with `date: YYYYMMDD`. If Tally returns line errors, show them verbatim and fix ledger names first.
8. After success, remind: re-open the voucher in Tally GUI to visually confirm.

## Payment / Receipt

- Payment: Debit the expense/party ledger, Credit bank/cash ledger.
- Receipt: Debit bank/cash, Credit the party/income ledger.

## Rules

- **Never create a voucher the user hasn't confirmed.**
- Ledger names must exist exactly; if the tax ledger is missing, tell the user to create it in Tally first (Gateway → Create → Ledger) — do not invent names.
- Voucher numbering: leave empty unless the user insists; Tally's auto-numbering is safer for compliance.
- If the user pastes a PDF/invoice image, extract fields first, then follow this workflow.
