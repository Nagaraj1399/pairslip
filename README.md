# PairSlip

**The till says ₹8,450. UPI says ₹8,450. Which receipt still needs a call?**

[Try the sample challenge](https://nagaraj1399.github.io/pairslip/) · [Read the matching rules](docs/engine.js) · [Run the test cases](test.js)

PairSlip gives a shopkeeper or bookkeeper a second look at a day's UPI sales. Compare two CSV exports in English or Tamil. No sign-in, bank connection or server-side processing. You can download the code, go offline and open `docs/index.html` locally.

## Try it in one minute

1. Open the synthetic Kaveri Stores day and click **Start challenge**. Both totals agree, yet three receipts worth ₹830 need review. The timer runs locally. You can optionally open a GitHub issue draft containing the language and elapsed time. Publish only if you want to share your feedback publicly.
2. Click **KS-048**. The ₹350 sale expects **R1008**. The ₹350 credit one minute later says **R1999**. Equal totals hide this difference.
3. Select **KS-045**. Two payments of ₹240 could fit. Suppose the customer receipt confirms **R1005**. Select **UPI-205**, then **Confirm match**.
4. The remaining ₹240 pairing is now unique within five minutes. The match count rises from 9 to 11 of 12. The ₹350 sale stays open. Try **Undo**, switch to **தமிழ்**, or **Export report**.

![PairSlip showing matching totals and three open receipts](dashboard.jpg)

## Ask about the evidence

Select **Ask PairSlip**. Try “Why is ₹350 missing?”, “₹350 ஏன் பொருந்தவில்லை?” or “350 yen match aagala”. Switch the interface language for a Tamil or English answer. Ask about ₹240 to see why a single amount may refer to several sales. After confirming a payment, ask “Do the totals match?” to see what remains open.

The [local intent classifier](docs/explain.js) uses word and character trigram features, inverse document frequency and nearest-neighbour cosine similarity against labelled examples. It routes four types of question covering the day, a receipt, a next check or undo. IDs and amounts select records directly. A fixed similarity threshold rejects weak matches. The classifier can misread unfamiliar wording. Select the relevant row and try a suggested question if this happens.

The response renderer reads the current ledger and uses bilingual templates. The assistant has no write access to the decisions. It cannot certify receipt of funds. No model download, external inference or analytics is required.

## Bring your own CSV files

Use **Import CSV** to download examples or map your own columns. Compare one day in one local time zone. Use UPI-only sales and successful incoming payments, one row per sale or payment. Exclude fees, reversals, cash, split payments and refunds. Avoid uploading or sharing customer information.

```csv
id,time,amount,ref
KS-001,11:10,240.00,
KS-002,12:42,350.00,R1008
```

```csv
id,time,amount,ref
UPI-001,11:11,240.00,R1005
UPI-002,12:43,350.00,R1999
```

- UTF-8 comma-separated files, one header, 1–2,000 rows per file, up to 500 KB each. Use a unique ID per file. Retain leading zeroes. Use 24-hour HH:MM, positive INR amounts without grouping commas and at most two decimals.
- Include time, reference or both. A blank time needs a reference. Use the same payment reference on both sides whenever available. A sale ID is distinct from a bank reference.
- For an accounting export such as [Zoho Books Payments Received](https://www.zoho.com/in/books/help/reports/payments-received.html), export a single day, select only the relevant payments and map the identifier, amount, reference and optional time manually. This is a file workflow. No Zoho API access or affiliation. Tested with synthetic headers.
- The page keeps data in this tab's memory. Reloading starts over. Export before leaving. The report contains identifiers. Keep it private.

## How the engine makes a decision

Amounts are compared as integer paise. A unique shared reference plus the same amount takes precedence. Repeated references and amount conflicts stay open. An explicit reference never falls back to a time guess.

For the remaining sales without a reference, form a bipartite graph of equal amounts at most five minutes apart. An automatic pair needs exactly one candidate in each direction. Time matches are provisional and can be moved back to review. A human can confirm an eligible equal-amount credit outside that time window after verifying a receipt. Replay the decisions and recompute the graph after each edit. A credit cannot be reused. A held sale stays in the graph so its competitors cannot silently take its credit.

The engine counts edges but only retains the first two per sale. Worst-case comparisons scale with sales × payments. Working memory for this pass scales with the number of records. The small batch limit bounds browser work.

The exported CSV records both sides, amounts, status and decision reason. An unpaired payment can be a candidate for an open sale. Do not add the two exception counts together as losses. PairSlip compares records and cannot establish whether funds settled or a transaction was fraudulent.

## Why focus on the counter?

[NPCI reported](https://www.npci.org.in/what-we-do/upi/upi-ecosystem-statistics) 12,705.16 million person-to-merchant UPI transactions in August 2025. That measures payment volume. The share requiring manual review remains unknown. [Zoho Books](https://www.zoho.com/in/books/help/banking/matching-transactions.html) supports possible matches and multi-transaction workflows. PairSlip focuses on a narrower task for merchants who have two exports and want a bilingual, offline-capable check before closing.

## Development

No build step or dependencies. Open `docs/index.html` directly, or serve `docs/` with a static HTTP server. Run `node --test test.js` with Node 22 or newer. Tests include duplicates, one-paisa differences, competing same-price sales and 2,000 rows per side. Fixtures are synthetic.

Built with HTML, CSS and JavaScript with assistance from OpenAI Codex. Matching is deterministic and uses no model API. Contributions welcome. [Share feedback](https://github.com/Nagaraj1399/pairslip/issues/new) using synthetic examples only. Do not include merchant records in issues or pull requests.

MIT licensed.
