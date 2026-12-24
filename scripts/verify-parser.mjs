import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { parseIdentifier, parseIdentifierBatch } = require("../node_modules/.cache/parser-test/parser.js");

const tests = [
  {
    name: "Reliance Industries (Listed, Textile NIC-2004, MH, 1973, PLC)",
    run: () => {
      const r = parseIdentifier("L17110MH1973PLC019786", 1);
      assert.equal(r.isValid, true);
      assert.equal(r.status, "valid");
      assert.equal(r.entityKind, "Company");
      assert.equal(r.listingStatus, "Listed");
      assert.equal(r.stateCode, "MH");
      assert.equal(r.incorporationYear, 1973);
      assert.equal(r.companyTypeCode, "PLC");
      assert.match(r.industryLabel ?? "", /textiles/i);
    },
  },
  {
    name: "FileSure India Private Limited (Unlisted, IT NIC-2008, MH, 2023, PTC)",
    run: () => {
      const r = parseIdentifier("U62013MH2023PTC411571", 1);
      assert.equal(r.isValid, true);
      assert.equal(r.entityKind, "Company");
      assert.equal(r.listingStatus, "Unlisted");
      assert.equal(r.stateName, "Maharashtra");
      assert.equal(r.incorporationYear, 2023);
      assert.equal(r.companyTypeCode, "PTC");
      assert.match(r.industryLabel ?? "", /Computer programming/i);
    },
  },
  {
    name: "Lowercase + leading/trailing spaces normalized gracefully",
    run: () => {
      const r = parseIdentifier("  u62013mh2023ptc411571  ", 1);
      assert.equal(r.isValid, true);
      assert.equal(r.normalized, "U62013MH2023PTC411571");
      assert.ok(r.warnings.some((w) => w.segment === "Case"));
    },
  },
  {
    name: "Valid LLPIN (AAA-1234)",
    run: () => {
      const r = parseIdentifier("AAA-1234", 1);
      assert.equal(r.isValid, true);
      assert.equal(r.entityKind, "LLP");
      assert.equal(r.listingStatus, "N/A");
      assert.equal(r.stateCode, null);
      assert.equal(r.incorporationYear, null);
      assert.equal(r.companyTypeLabel, "Limited Liability Partnership");
    },
  },
  {
    name: "LLPIN missing hyphen gives exact suggestion",
    run: () => {
      const r = parseIdentifier("AAB1234", 1);
      assert.equal(r.isValid, false);
      assert.equal(r.entityKind, "LLP");
      assert.ok(r.errors.some((e) => e.suggestion?.includes("AAB-1234")));
    },
  },
  {
    name: "LLPIN with lookalike O in digits",
    run: () => {
      const r = parseIdentifier("AA1-12O4", 1);
      assert.equal(r.isValid, false);
      assert.equal(r.errors.length, 2);
      assert.ok(r.errors.some((e) => e.message.includes("letter O")));
    },
  },
  {
    name: "LLPIN with 0000 suffix raises warning",
    run: () => {
      const r = parseIdentifier("AAA-0000", 1);
      assert.equal(r.isValid, true);
      assert.equal(r.status, "warning");
    },
  },
  {
    name: "Multiple simultaneous errors in one CIN",
    run: () => {
      const r = parseIdentifier("X12AB0XX2031ZZZ00000A", 1);
      assert.equal(r.isValid, false);
      assert.equal(r.errors.length, 6);
    },
  },
  {
    name: "Typo PVT suggests PTC",
    run: () => {
      const r = parseIdentifier("U46909DL2026PVT554593", 1);
      assert.equal(r.isValid, false);
      assert.ok(r.errors[0].suggestion?.includes("PTC"));
    },
  },
  {
    name: "Legacy state code OR (Odisha) is valid with note",
    run: () => {
      const r = parseIdentifier("L17110OR1985PLC001234", 1);
      assert.equal(r.isValid, true);
      assert.equal(r.stateName, "Odisha");
      assert.ok(r.warnings.some((w) => w.message.includes("OD")));
    },
  },
  {
    name: "Legacy state code UR (Uttarakhand) is valid with note",
    run: () => {
      const r = parseIdentifier("U72200UR2006PTC031234", 1);
      assert.equal(r.isValid, true);
      assert.equal(r.stateName, "Uttarakhand");
    },
  },
  {
    name: "Listed OPC triggers consistency warning",
    run: () => {
      const r = parseIdentifier("L62011MH2024OPC123456", 1);
      assert.equal(r.isValid, true);
      assert.equal(r.status, "warning");
      assert.ok(r.warnings.some((w) => w.segment === "Consistency"));
    },
  },
  {
    name: "Pre-2014 OPC triggers historical warning",
    run: () => {
      const r = parseIdentifier("U62011MH2011OPC123456", 1);
      assert.equal(r.isValid, true);
      assert.equal(r.status, "warning");
    },
  },
  {
    name: "Embedded hyphens in CIN flagged clearly",
    run: () => {
      const r = parseIdentifier("U62013MH2023-PTC-411571", 1);
      assert.equal(r.isValid, false);
      assert.ok(r.errors.some((e) => e.segment === "Separators"));
    },
  },
  {
    name: "Detects PAN, GSTIN, DIN, and FLLPIN/FCRN",
    run: () => {
      assert.equal(parseIdentifier("ABCDE1234F", 1).detectedOtherFormat, "PAN (Permanent Account Number)");
      assert.equal(parseIdentifier("27AADCF1234A1Z5", 1).detectedOtherFormat, "GSTIN");
      assert.equal(parseIdentifier("00016950", 1).detectedOtherFormat, "DIN (Director Identification Number)");
      assert.equal(parseIdentifier("F00123", 1).detectedOtherFormat, "FCRN / FLLPIN");
    },
  },
  {
    name: "Pre-1850 year rejected",
    run: () => {
      const r = parseIdentifier("U62013MH1849PTC123456", 1);
      assert.equal(r.isValid, false);
      assert.ok(r.errors.some((e) => e.segment === "Year of Incorporation"));
    },
  },
  {
    name: "Batch duplicate detection and blank-line skipping",
    run: () => {
      const batch = parseIdentifierBatch(
        "\nL17110MH1973PLC019786\n\nl17110mh1973plc019786\nAAA-1234\n"
      );
      assert.equal(batch.summary.totalLines, 3);
      assert.equal(batch.summary.uniqueCount, 2);
      assert.equal(batch.summary.duplicateCount, 1);
      assert.equal(batch.summary.companyCount, 2);
      assert.equal(batch.summary.llpCount, 1);
      assert.equal(batch.summary.skippedBlankLines, 3);
    },
  },
  {
    name: "Very long input (5,200 lines) caps cleanly and finishes fast",
    run: () => {
      const lines = Array.from({ length: 5200 }, (_, i) =>
        i % 2 === 0 ? "L17110MH1973PLC019786" : "ACB-7596"
      ).join("\n");
      const start = performance.now();
      const batch = parseIdentifierBatch(lines);
      const elapsed = performance.now() - start;
      assert.equal(batch.summary.totalLines, 5000);
      assert.equal(batch.summary.wasTruncated, true);
      assert.ok(elapsed < 2000, `Expected <2000ms, got ${elapsed.toFixed(1)}ms`);
      console.log(`  ⏱ 5,000 lines parsed in ${elapsed.toFixed(1)}ms`);
    },
  },
];

let passed = 0;
for (const t of tests) {
  t.run();
  passed++;
  console.log(`✓ ${t.name}`);
}

console.log(`\nAll ${passed}/${tests.length} parser verification tests passed.`);
