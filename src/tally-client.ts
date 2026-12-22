/**
 * tally-mcp — Tally Prime HTTP/XML client.
 *
 * Tally Prime exposes an XML API over HTTP, by default on http://localhost:9000.
 * Every request is a POST with an XML body; every response is XML.
 * Reference: TallyPrime Developer Reference (XML Export / XML Import / TDL Collections).
 *
 * NOTE: response shapes differ slightly across Tally versions and company settings.
 * All parsing below is defensive: missing nodes return empty arrays, never crashes.
 */
import { XMLParser } from "fast-xml-parser";

export interface TallyClientOptions {
  /** Base URL of the Tally Prime HTTP server. Default: http://localhost:9000 */
  baseUrl?: string;
  /** Request timeout in ms. Default: 30000 */
  timeoutMs?: number;
}

export class TallyError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly hint?: string
  ) {
    super(message);
    this.name = "TallyError";
  }
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
  parseTagValue: false,
});

/** Normalize a possibly-single object into an array. */
export function asArray<T>(v: T | T[] | undefined | null): T[] {
  if (v === undefined || v === null) return [];
  return Array.isArray(v) ? v : [v];
}

/** Dig into a parsed XML object by dotted path, e.g. "ENVELOPE.BODY.DATA". */
export function dig(obj: unknown, path: string): any {
  return path
    .split(".")
    .reduce<any>((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export interface Company {
  name: string;
  guid?: string;
}

export interface Ledger {
  name: string;
  parent?: string;
  openingBalance?: string;
  closingBalance?: string;
}

export interface VoucherLine {
  /** Ledger name exactly as it exists in the company's chart of accounts. */
  ledger: string;
  /** Positive amount in INR for this line. */
  amount: number;
  /** true = debit side, false = credit side. */
  isDebit: boolean;
}

export type VoucherType = "Sales" | "Purchase" | "Payment" | "Receipt" | "Journal";

export interface VoucherDraft {
  type: VoucherType;
  /** Date in Tally format: YYYYMMDD */
  date: string;
  /** Party ledger name (debtor/creditor/bank/cash). */
  party?: string;
  narration?: string;
  /** All accounting lines INCLUDING the party line, and they must net to zero. */
  lines: VoucherLine[];
  /** Company name (SVCURRENTCOMPANY). Required when multiple companies are loaded. */
  company?: string;
  voucherNumber?: string;
}

export interface CreateVoucherResult {
  ok: boolean;
  detail: string;
}

export class TallyClient {
  private baseUrl: string;
  private timeoutMs: number;

  constructor(opts: TallyClientOptions = {}) {
    this.baseUrl = (
      opts.baseUrl ??
      process.env.TALLY_URL ??
      "http://localhost:9000"
    ).replace(/\/+$/, "");
    this.timeoutMs = opts.timeoutMs ?? Number(process.env.TALLY_TIMEOUT_MS ?? 30000);
  }

  /** POST raw XML to Tally and return the raw XML response text. */
  async raw(xml: string): Promise<string> {
    let res: Response;
    try {
      res = await fetch(this.baseUrl, {
        method: "POST",
        headers: { "Content-Type": "text/xml;charset=utf-8" },
        body: xml,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      throw new TallyError(
        `Cannot reach Tally at ${this.baseUrl}: ${msg}`,
        undefined,
        "Start Tally Prime and enable the XML API: F1 > Settings > Connectivity > Client/Server configuration (port 9000)."
      );
    }
    const text = await res.text();
    if (!res.ok) {
      throw new TallyError(`Tally HTTP ${res.status}: ${text.slice(0, 300)}`, res.status);
    }
    // Tally often answers HTTP 200 with embedded <LINEERROR> blocks — surface those.
    if (/<LINEERROR/i.test(text)) {
      throw new TallyError(`Tally reported line errors: ${text.slice(0, 500)}`);
    }
    return text;
  }

  private parse(xml: string): any {
    return xmlParser.parse(xml);
  }

  /** Build an Export Collection request (TDL collection fetch). */
  private exportCollection(type: string, fetchFields: string, extraStatic = ""): string {
    return `<?xml version="1.0" encoding="utf-8"?>
<ENVELOPE>
  <HEADER><TALLYREQUEST>Export</TALLYREQUEST></HEADER>
  <BODY>
    <DESC>
      <STATICVARIABLES>
        <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>${extraStatic}
      </STATICVARIABLES>
      <TDL>
        <TDLMESSAGE>
          <COLLECTION NAME="TMCP_COLLECTION" ISMODIFY="No">
            <TYPE>${type}</TYPE>
            <FETCH>${fetchFields}</FETCH>
          </COLLECTION>
        </TDLMESSAGE>
      </TDL>
    </DESC>
  </BODY>
</ENVELOPE>`;
  }

  /** Build an Export Report request (built-in reports: Trial Balance, Profit & Loss, ...). */
  private exportReport(reportName: string, from: string, to: string, extraStatic = ""): string {
    return `<?xml version="1.0" encoding="utf-8"?>
<ENVELOPE>
  <HEADER><TALLYREQUEST>Export</TALLYREQUEST></HEADER>
  <BODY>
    <DESC>
      <STATICVARIABLES>
        <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
        <REPORTNAME>${reportName}</REPORTNAME>
        <SVFROMDATE>${from}</SVFROMDATE>
        <SVTODATE>${to}</SVTODATE>${extraStatic}
      </STATICVARIABLES>
    </DESC>
  </BODY>
</ENVELOPE>`;
  }

  /** Connectivity check — a working XML API answers with the company list. */
  async testConnection(): Promise<Company[]> {
    return this.listCompanies();
  }

  async listCompanies(): Promise<Company[]> {
    const xml = this.exportCollection("Company", "NAME,GUID");
    const parsed = this.parse(await this.raw(xml));
    const rows = asArray<any>(dig(parsed, "ENVELOPE.BODY.DATA.COLLECTION.COMPANY"));
    return rows
      .map((r) => ({
        name: String(r?.NAME ?? r?.["@_NAME"] ?? "").trim(),
        guid: r?.GUID ? String(r.GUID) : undefined,
      }))
      .filter((c) => c.name.length > 0);
  }

  async listLedgers(company?: string): Promise<Ledger[]> {
    const staticVars = company
      ? `<SVCURRENTCOMPANY>${escapeXml(company)}</SVCURRENTCOMPANY>`
      : "";
    const xml = this.exportCollection(
      "Ledger",
      "NAME,PARENT,OPENINGBALANCE,CLOSINGBALANCE",
      staticVars
    );
    const parsed = this.parse(await this.raw(xml));
    const collection = dig(parsed, "ENVELOPE.BODY.DATA.COLLECTION") ?? {};
    // Depending on version/settings, entries arrive as DIRECT-LEDGER, LEDGER or Ledger nodes.
    const rows = [
      ...asArray<any>(collection["DIRECT-LEDGER"]),
      ...asArray<any>(collection["LEDGER"]),
      ...asArray<any>(collection["Ledger"]),
    ];
    return rows
      .map((r) => ({
        name: String(r?.NAME ?? "").trim(),
        parent: r?.PARENT ? String(r.PARENT) : undefined,
        openingBalance: r?.OPENINGBALANCE ? String(r.OPENINGBALANCE) : undefined,
        closingBalance: r?.CLOSINGBALANCE ? String(r.CLOSINGBALANCE) : undefined,
      }))
      .filter((l) => l.name.length > 0);
  }

  /** Closing balance + period movement for one ledger (by exact or case-insensitive name). */
  async ledgerSummary(ledgerName: string, company?: string): Promise<Ledger | undefined> {
    const ledgers = await this.listLedgers(company);
    const wanted = ledgerName.trim().toLowerCase();
    return ledgers.find((l) => l.name.toLowerCase() === wanted);
  }

  /**
   * Generic report fetch: returns flattened {name, amount} rows from any
   * built-in report (Trial Balance, Profit and Loss, ...). Report XML layouts
   * vary; we walk the tree and collect any node that has a name-ish + amount-ish pair.
   */
  async reportRows(reportName: string, from: string, to: string, company?: string): Promise<Array<Record<string, string | number>>> {
    const staticVars = company
      ? `<SVCURRENTCOMPANY>${escapeXml(company)}</SVCURRENTCOMPANY>`
      : "";
    const xml = this.exportReport(reportName, from, to, staticVars);
    const parsed = this.parse(await this.raw(xml));
    const data = dig(parsed, "ENVELOPE.BODY.DATA") ?? {};
    const rows: Array<Record<string, string | number>> = [];
    const NAME_KEYS = ["LEDGERNAME", "PARTICULARS", "NAME", "LEDGER"];
    const AMOUNT_KEYS = ["AMOUNT", "CLOSINGBALANCE", "DEBITAMOUNT", "CREDITAMOUNT"];

    const walk = (node: any, depth: number): void => {
      if (node == null || depth > 12 || rows.length > 400) return;
      if (Array.isArray(node)) {
        node.forEach((n) => walk(n, depth + 1));
        return;
      }
      if (typeof node === "object") {
        const nameKey = NAME_KEYS.find((k) => node[k] != null && String(node[k]).trim() !== "");
        const amountKey = AMOUNT_KEYS.find((k) => node[k] != null && String(node[k]).trim() !== "");
        if (nameKey && amountKey) {
          rows.push({
            name: String(node[nameKey]).trim(),
            amount: Number(String(node[amountKey]).replace(/,/g, "")) || 0,
            source: amountKey,
          });
        }
        for (const v of Object.values(node)) walk(v, depth + 1);
      }
    };
    walk(data, 0);
    return rows;
  }

  async trialBalance(from: string, to: string, company?: string) {
    return this.reportRows("Trial Balance", from, to, company);
  }

  async profitAndLoss(from: string, to: string, company?: string) {
    return this.reportRows("Profit and Loss", from, to, company);
  }

  /**
   * GST summary: fetches vouchers in the date range and sums tax ledger credits
   * by rate. Works with the near-universal Indian ledger naming:
   * "CGST 9%", "SGST 9%", "IGST 18%", "Output CGST 2.5%" etc.
   */
  async gstSummary(from: string, to: string, company?: string): Promise<{
    byRate: Array<{ bucket: string; rate: number; totalTax: number; count: number }>;
    totalTax: number;
    note: string;
  }> {
    const staticVars =
      (company ? `<SVCURRENTCOMPANY>${escapeXml(company)}</SVCURRENTCOMPANY>` : "") +
      `<SVFROMDATE>${from}</SVFROMDATE><SVTODATE>${to}</SVTODATE>`;
    const xml = this.exportCollection(
      "Voucher",
      "DATE,VOUCHERTYPENAME,VOUCHERNUMBER,PARTYLEDGERNAME,ALLLEDGERENTRIES.LIST.LEDGERNAME,ALLLEDGERENTRIES.LIST.AMOUNT",
      staticVars
    );
    const parsed = this.parse(await this.raw(xml));
    const collection = dig(parsed, "ENVELOPE.BODY.DATA.COLLECTION") ?? {};
    const vouchers = [
      ...asArray<any>(collection["VOUCHER"]),
      ...asArray<any>(collection["TALLYMESSAGE"]),
    ];

    const buckets = new Map<string, { rate: number; totalTax: number; count: number }>();
    let totalTax = 0;

    for (const v of vouchers) {
      const entries = [
        ...asArray<any>(v?.["ALLLEDGERENTRIES.LIST"]),
        ...asArray<any>(v?.ALLLEDGERENTRIES?.LIST),
        ...asArray<any>(v?.ALLLEDGERENTRIES),
      ];
      for (const e of entries) {
        const ledgerName = String(e?.LEDGERNAME ?? "").trim();
        const amount = Number(String(e?.AMOUNT ?? "0").replace(/,/g, "")) || 0;
        // Tax ledgers are credited in sales vouchers => amount is negative in Tally XML.
        if (!amount || amount >= 0) continue;
        const m = ledgerName.match(/(CGST|SGST|IGST|UTGST)[^\d]*(\d+(?:\.\d+)?)/i);
        if (!m) continue;
        const kind = m[1].toUpperCase();
        const rate = Number(m[2]) || 0;
        const taxAmount = Math.abs(amount);
        const bucket = `${kind} ${rate}%`;
        const b = buckets.get(bucket) ?? { rate, totalTax: 0, count: 0 };
        b.totalTax += taxAmount;
        b.count += 1;
        buckets.set(bucket, b);
        totalTax += taxAmount;
      }
    }

    const byRate = [...buckets.entries()]
      .map(([bucket, b]) => ({ bucket, ...b }))
      .sort((a, b) => b.totalTax - a.totalTax);

    return {
      byRate,
      totalTax: Math.round(totalTax * 100) / 100,
      note:
        "Heuristic summary based on GST ledger names (e.g. 'CGST 9%'). Verify against Tally's Statutory Reports > GST before filing.",
    };
  }

  /** Import a voucher into Tally. Party line + all accounting lines must net to zero. */
  async createVoucher(d: VoucherDraft): Promise<CreateVoucherResult> {
    const sum = d.lines.reduce((acc, l) => acc + (l.isDebit ? l.amount : -l.amount), 0);
    if (Math.abs(sum) > 0.01) {
      throw new TallyError(
        `Voucher is not balanced: debits - credits = ${sum.toFixed(2)}. Adjust lines before import.`
      );
    }
    const linesXml = d.lines
      .map(
        (l) => `      <ALLLEDGERENTRIES.LIST>
        <LEDGERNAME>${escapeXml(l.ledger)}</LEDGERNAME>
        <ISDEEMEDPOSITIVE>${l.isDebit ? "Yes" : "No"}</ISDEEMEDPOSITIVE>
        <AMOUNT>${l.isDebit ? l.amount.toFixed(2) : (-l.amount).toFixed(2)}</AMOUNT>
      </ALLLEDGERENTRIES.LIST>`
      )
      .join("\n");

    const xml = `<?xml version="1.0" encoding="utf-8"?>
<ENVELOPE>
  <HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>${escapeXml(d.company ?? "")}</SVCURRENTCOMPANY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>
        <TALLYMESSAGE xmlns:UDF="TallyUDF">
          <VOUCHER VCHTYPE="${escapeXml(d.type)}" ACTION="Create" OBJVIEW="Accounting Voucher View">
            <DATE>${d.date}</DATE>
            <EFFECTIVEDATE>${d.date}</EFFECTIVEDATE>
            <VOUCHERTYPENAME>${escapeXml(d.type)}</VOUCHERTYPENAME>
            ${d.voucherNumber ? `<VOUCHERNUMBER>${escapeXml(d.voucherNumber)}</VOUCHERNUMBER>` : ""}
            ${d.party ? `<PARTYLEDGERNAME>${escapeXml(d.party)}</PARTYLEDGERNAME>` : ""}
            ${d.narration ? `<NARRATION>${escapeXml(d.narration)}</NARRATION>` : ""}
${linesXml}
          </VOUCHER>
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;

    const res = await this.raw(xml);
    const ok = /CREATED|<SUCCESS/i.test(res) && !/<LINEERROR/i.test(res);
    return { ok, detail: res.slice(0, 800) };
  }
}
