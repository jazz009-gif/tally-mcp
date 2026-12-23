# Raw XML request cookbook (curl, no MCP client needed)

Every MCP tool maps to one of these XML calls. Run them straight against Tally with `curl` — useful for debugging and for contributors capturing payloads.

Tally listens on `http://localhost:9000` by default. All requests are HTTP POST with `text/xml` bodies.

## List companies

```bash
curl -s -X POST http://localhost:9000 -H "Content-Type: text/xml" --data-binary '
<ENVELOPE>
 <HEADER><TALLYREQUEST>Export</TALLYREQUEST></HEADER>
 <BODY><DESC>
  <STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT></STATICVARIABLES>
  <TDL><TDLMESSAGE>
   <COLLECTION NAME="CL" ISMODIFY="No"><TYPE>Company</TYPE><FETCH>NAME,GUID</FETCH></COLLECTION>
  </TDLMESSAGE></TDL>
 </DESC></BODY>
</ENVELOPE>'
```

## List ledgers (name, group, balances)

```bash
curl -s -X POST http://localhost:9000 -H "Content-Type: text/xml" --data-binary '
<ENVELOPE>
 <HEADER><TALLYREQUEST>Export</TALLYREQUEST></HEADER>
 <BODY><DESC>
  <STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT></STATICVARIABLES>
  <TDL><TDLMESSAGE>
   <COLLECTION NAME="LL" ISMODIFY="No"><TYPE>Ledger</TYPE><FETCH>NAME,PARENT,OPENINGBALANCE,CLOSINGBALANCE</FETCH></COLLECTION>
  </TDLMESSAGE></TDL>
 </DESC></BODY>
</ENVELOPE>'
```

Add `<SVCURRENTCOMPANY>Company Name</SVCURRENTCOMPANY>` inside `STATICVARIABLES` when multiple companies are loaded.

## Trial balance (date range)

```bash
curl -s -X POST http://localhost:9000 -H "Content-Type: text/xml" --data-binary '
<ENVELOPE>
 <HEADER><TALLYREQUEST>Export</TALLYREQUEST></HEADER>
 <BODY><DESC>
  <STATICVARIABLES>
   <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
   <REPORTNAME>Trial Balance</REPORTNAME>
   <SVFROMDATE>20260401</SVFROMDATE>
   <SVTODATE>20261224</SVTODATE>
  </STATICVARIABLES>
 </DESC></BODY>
</ENVELOPE>'
```

Swap `REPORTNAME` to `Profit and Loss` for P&L.

## Import a sales voucher (with GST)

Party debited ₹11,800; sales ₹10,000 credited; CGST 9% ₹900 + SGST 9% ₹900 credited. Lines must net to zero.

```bash
curl -s -X POST http://localhost:9000 -H "Content-Type: text/xml" --data-binary '
<ENVELOPE>
 <HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER>
 <BODY><IMPORTDATA>
  <REQUESTDESC>
   <REPORTNAME>Vouchers</REPORTNAME>
   <STATICVARIABLES><SVCURRENTCOMPANY>Your Company</SVCURRENTCOMPANY></STATICVARIABLES>
  </REQUESTDESC>
  <REQUESTDATA>
   <TALLYMESSAGE xmlns:UDF="TallyUDF">
    <VOUCHER VCHTYPE="Sales" ACTION="Create" OBJVIEW="Accounting Voucher View">
     <DATE>20261224</DATE>
     <EFFECTIVEDATE>20261224</EFFECTIVEDATE>
     <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
     <PARTYLEDGERNAME>Rajesh Enterprises</PARTYLEDGERNAME>
     <NARRATION>Demo invoice via tally-mcp</NARRATION>
     <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>Rajesh Enterprises</LEDGERNAME>
      <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
      <AMOUNT>11800.00</AMOUNT>
     </ALLLEDGERENTRIES.LIST>
     <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>Sales - Local</LEDGERNAME>
      <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
      <AMOUNT>-10000.00</AMOUNT>
     </ALLLEDGERENTRIES.LIST>
     <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>CGST 9%</LEDGERNAME>
      <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
      <AMOUNT>-900.00</AMOUNT>
     </ALLLEDGERENTRIES.LIST>
     <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>SGST 9%</LEDGERNAME>
      <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
      <AMOUNT>-900.00</AMOUNT>
     </ALLLEDGERENTRIES.LIST>
    </VOUCHER>
   </TALLYMESSAGE>
  </REQUESTDATA>
 </IMPORTDATA></BODY>
</ENVELOPE>'
```

> Ledger names must exist exactly in the company. Test in Educational Mode first.

## Capturing payloads for issues

When a report parses oddly on your setup, run the matching request above, save **both** the request and the response, redact names/amounts, and attach them to a [Tally XML payload issue](../../.github/ISSUE_TEMPLATE/tally-payload.md). That is the highest-value contribution you can make.
