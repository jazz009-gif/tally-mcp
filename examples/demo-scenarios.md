# Demo scenarios — copy-paste prompts for live demos

Four use cases, in recording order. Each shows the prompt, the tools the agent should call, and what a good result looks like. Run against a **Tally Educational Mode sample company** — never live books.

## 1. Ledger query (the hook)

**Prompt:**

```
What is Sundance Traders' closing balance?
```

**Expected tool flow:** `tally_test_connection` → `tally_list_ledgers` (fuzzy match) → `tally_ledger_summary`

**Good result looks like:** one line with the balance, Dr/Cr suffix, ledger name it matched, no hallucinated numbers.

## 2. GST rate-wise summary (month-end)

**Prompt:**

```
Show this quarter's GST summary, rate-wise
```

**Expected tool flow:** `tally_test_connection` → `tally_gst_summary` (from = quarter start `YYYYMMDD`, to = today)

**Good result looks like:** table of CGST/SGST/IGST buckets with totals, plus the caveat that it should be verified against Statutory Reports before filing.

## 3. Invoice entry (the wow moment)

**Prompt:**

```
Post this sales voucher: Rajesh Enterprises, ₹11,800, 18% GST, Delhi
```

**Expected agent behavior:** maps ledgers via `tally_list_ledgers`, computes intra-state split (CGST 9% ₹900 + SGST 9% ₹900, base ₹10,000), **shows the debit/credit draft and asks for confirmation** → only then calls `tally_create_voucher` with 4 balanced lines.

**Good result looks like:** draft table first, explicit confirmation question, balanced voucher created, reminder to visually verify in the Tally GUI day book.

## 4. Daily report (the habit-former)

**Prompt:**

```
Today's report
```

**Expected tool flow:** `tally_profit_loss` (today) → `tally_trial_balance` (FY start → today) → `tally_gst_summary` (month start → today)

**Good result looks like:** under 15 lines — sales, purchases, receipts, payments, cash, bank, GST MTD — plus one mandatory flags line (negative cash / large voucher / anything odd).

---

## Demo hygiene

- Keep the terminal font big; zoom on the confirmation step in demo 3 — that is the trust moment.
- If a tool call errors, that is a feature, not a bug: show the `hint` the server returns (it tells the user exactly how to enable the XML API).
- End every demo by opening the Tally GUI and showing the created voucher in the day book — proves it is real data, not agent talk.
