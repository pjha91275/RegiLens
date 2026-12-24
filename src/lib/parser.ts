import {
  COMPANY_TYPE_SUGGESTIONS,
  MCA_COMPANY_TYPES,
  MCA_STATE_CODES,
  NIC_DIVISIONS,
} from "./mca-data";

export type EntityKind = "Company" | "LLP" | "Unknown";
export type CheckStatus = "valid" | "warning" | "invalid";
export type ListingStatus = "Listed" | "Unlisted" | "N/A";

export interface SegmentIssue {
  segment: string;
  positions: string;
  found: string;
  message: string;
  expected?: string;
  suggestion?: string;
  severity: "error" | "warning" | "info";
}

export interface AnatomySegment {
  key: string;
  label: string;
  value: string;
  startIndex: number; // 0-based inclusive
  endIndex: number; // 0-based exclusive
  positionsLabel: string; // 1-based human readable
  decoded: string;
  status: "valid" | "warning" | "error";
  detail?: string;
}

export interface ParsedIdentifier {
  lineNumber: number;
  rawInput: string;
  normalized: string;
  status: CheckStatus;
  isValid: boolean;
  entityKind: EntityKind;
  listingStatus: ListingStatus;
  stateCode: string | null;
  stateName: string | null;
  rocName: string | null;
  incorporationYear: number | null;
  companyAge: number | null;
  companyTypeCode: string | null;
  companyTypeLabel: string | null;
  companyTypeShort: string | null;
  industryCode: string | null;
  industryLabel: string | null;
  industryNote: string | null;
  registrationNumber: string | null;
  detectedOtherFormat: string | null;
  errors: SegmentIssue[];
  warnings: SegmentIssue[];
  anatomy: AnatomySegment[];
  isDuplicate: boolean;
  duplicateCount: number;
  firstSeenLine: number;
}

export interface BatchSummary {
  totalLines: number;
  uniqueCount: number;
  duplicateCount: number;
  validCount: number;
  validCleanCount: number;
  warningCount: number;
  invalidCount: number;
  companyCount: number;
  llpCount: number;
  unknownCount: number;
  listedCount: number;
  unlistedCount: number;
  wasTruncated: boolean;
  maxAllowedLines: number;
  skippedBlankLines: number;
}

export interface BatchCheckResult {
  results: ParsedIdentifier[];
  summary: BatchSummary;
  checkedAt: string;
  id?: string;
  persisted?: boolean;
}

export const MAX_BATCH_LINES = 5000;

function stripInvisibleAndQuotes(input: string): {
  cleaned: string;
  hadFormattingNoise: boolean;
} {
  let hadFormattingNoise = false;
  let cleaned = input.replace(/[\u200B-\u200D\uFEFF\u00A0]/g, () => {
    hadFormattingNoise = true;
    return "";
  });
  cleaned = cleaned.trim();

  // Strip accidental trailing commas/semicolons from spreadsheet/CSV copy-paste
  if (/[,;]+$/.test(cleaned)) {
    cleaned = cleaned.replace(/[,;]+$/, "").trim();
    hadFormattingNoise = true;
  }

  // Strip matching wrapping quotes
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
    hadFormattingNoise = true;
  }

  return { cleaned, hadFormattingNoise };
}

function getCompaniesActEra(year: number): string {
  if (year < 1857) return "Pre-limited liability era (Companies Act 1850)";
  if (year < 1866) return "Early Joint Stock Companies Act era";
  if (year < 1913) return "Companies Act 1866 / 1882 era";
  if (year < 1956) return "Indian Companies Act 1913 era";
  if (year < 2014) return "Companies Act 1956 era";
  return "Companies Act 2013 era";
}

function detectOtherIdentifier(val: string): { label: string; hint: string } | null {
  if (/^[A-Z]{5}\d{4}[A-Z]$/.test(val)) {
    return {
      label: "PAN (Permanent Account Number)",
      hint: "This looks like a 10-character Income Tax PAN, not a CIN (21 chars) or LLPIN (AAA-1234).",
    };
  }
  if (/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(val)) {
    return {
      label: "GSTIN",
      hint: "This looks like a 15-character GST Identification Number, not a CIN or LLPIN.",
    };
  }
  if (/^\d{8}$/.test(val)) {
    return {
      label: "DIN (Director Identification Number)",
      hint: "This looks like an 8-digit Director Identification Number (DIN), not a CIN or LLPIN.",
    };
  }
  if (/^F\d{5}$/.test(val)) {
    return {
      label: "FCRN / FLLPIN",
      hint: "This looks like a Foreign Company Registration Number (FCRN) or Foreign LLPIN (starts with F + 5 digits), not a domestic CIN or LLPIN.",
    };
  }
  return null;
}

function resolveIndustryLabel(
  nicCode: string,
  year: number | null
): { label: string; note: string | null } {
  const division = nicCode.slice(0, 2);
  const info = NIC_DIVISIONS[division];
  if (!info) {
    return {
      label: `NIC Division ${division} (unrecognised)`,
      note: `Division "${division}" is not a standard 2-digit NIC-2008 or NIC-2004 division.`,
    };
  }

  // MCA switched new SPICe+ incorporations fully to NIC-2008 in V3 (~2023),
  // while pre-2023 CINs predominantly carry NIC-2004 codes.
  const likelyNic2004 = year !== null && year < 2023 && Boolean(info.nic2004);
  if (likelyNic2004 && info.differs) {
    return {
      label: info.nic2004!,
      note: `Decoded via NIC-2004 (typical for pre-2023 CINs). Under NIC-2008, division ${division} means "${info.nic2008}".`,
    };
  }

  if (info.differs && info.nic2004) {
    return {
      label: info.nic2008,
      note: `Decoded via NIC-2008. If originally allotted under NIC-2004, division ${division} meant "${info.nic2004}".`,
    };
  }

  return {
    label: info.nic2008,
    note: null,
  };
}

function parseLLPIN(
  lineNumber: number,
  rawInput: string,
  normalized: string,
  initialWarnings: SegmentIssue[],
  hadLowercase: boolean
): ParsedIdentifier {
  const errors: SegmentIssue[] = [];
  const warnings: SegmentIssue[] = [...initialWarnings];

  if (hadLowercase) {
    warnings.push({
      segment: "Case",
      positions: "All",
      found: rawInput.trim(),
      message: "Entered in lowercase — normalized to uppercase for validation.",
      expected: normalized,
      severity: "info",
    });
  }

  const compactNoHyphen = normalized.replace(/[\s–—_]/g, "");
  const isMissingHyphen = /^[A-Z]{3}\d{4}$/.test(compactNoHyphen);

  if (isMissingHyphen) {
    const fixed = `${compactNoHyphen.slice(0, 3)}-${compactNoHyphen.slice(3)}`;
    errors.push({
      segment: "Separator",
      positions: "Char 4",
      found: "(missing)",
      message: "Missing mandatory hyphen (-) between the 3-letter prefix and 4-digit serial number.",
      expected: fixed,
      suggestion: `Did you mean ${fixed}?`,
      severity: "error",
    });

    const prefix = compactNoHyphen.slice(0, 3);
    const serial = compactNoHyphen.slice(3);

    return {
      lineNumber,
      rawInput,
      normalized,
      status: "invalid",
      isValid: false,
      entityKind: "LLP",
      listingStatus: "N/A",
      stateCode: null,
      stateName: null,
      rocName: null,
      incorporationYear: null,
      companyAge: null,
      companyTypeCode: null,
      companyTypeLabel: "Limited Liability Partnership",
      companyTypeShort: "LLP",
      industryCode: null,
      industryLabel: null,
      industryNote: "LLPINs do not encode state, year, or industry.",
      registrationNumber: serial,
      detectedOtherFormat: null,
      errors,
      warnings,
      anatomy: [
        {
          key: "prefix",
          label: "Series Prefix",
          value: prefix,
          startIndex: 0,
          endIndex: 3,
          positionsLabel: "Chars 1–3",
          decoded: "MCA sequential LLP block",
          status: "valid",
        },
        {
          key: "hyphen",
          label: "Separator",
          value: "∅",
          startIndex: 3,
          endIndex: 3,
          positionsLabel: "Char 4",
          decoded: "Missing hyphen (-)",
          status: "error",
          detail: `Expected "${fixed}"`,
        },
        {
          key: "serial",
          label: "Serial Number",
          value: serial,
          startIndex: 3,
          endIndex: 7,
          positionsLabel: "Chars 4–7",
          decoded: `LLP sequence #${serial}`,
          status: serial === "0000" ? "warning" : "valid",
        },
      ],
      isDuplicate: false,
      duplicateCount: 1,
      firstSeenLine: lineNumber,
    };
  }

  // Standard 8-char (AAA-1234) or hyphenated LLPIN analysis
  const parts = normalized.split("-");
  const hasSingleHyphen = parts.length === 2;
  const prefix = parts[0] ?? "";
  const suffix = parts[1] ?? "";

  const prefixValid = /^[A-Z]{3}$/.test(prefix);
  const suffixValid = /^\d{4}$/.test(suffix);

  if (!hasSingleHyphen) {
    errors.push({
      segment: "Format",
      positions: `Length ${normalized.length}`,
      found: normalized,
      message: "LLPIN must contain exactly one hyphen in the format AAA-1234.",
      expected: "AAA-1234 (3 letters, hyphen, 4 digits)",
      severity: "error",
    });
  } else {
    if (!prefixValid) {
      errors.push({
        segment: "Prefix",
        positions: `Chars 1–${Math.max(1, prefix.length)}`,
        found: prefix || "(empty)",
        message:
          prefix.length !== 3
            ? `LLPIN prefix must be exactly 3 letters, found ${prefix.length}.`
            : `LLPIN prefix must contain only A–Z letters, found "${prefix}".`,
        expected: "3 uppercase letters (e.g. AAA, AAB, ACB)",
        severity: "error",
      });
    }
    if (!suffixValid) {
      const lookalikeHint = /[OI]/i.test(suffix)
        ? " Note: letter O looks like zero (0) and letter I looks like one (1)."
        : "";
      errors.push({
        segment: "Serial",
        positions: `Chars ${prefix.length + 2}–${normalized.length}`,
        found: suffix || "(empty)",
        message:
          suffix.length !== 4
            ? `LLPIN serial number must be exactly 4 digits, found ${suffix.length}.${lookalikeHint}`
            : `LLPIN serial number must contain only digits 0–9, found "${suffix}".${lookalikeHint}`,
        expected: "4 digits (e.g. 1234)",
        severity: "error",
      });
    }
  }

  if (suffixValid && suffix === "0000") {
    warnings.push({
      segment: "Serial",
      positions: "Chars 5–8",
      found: "0000",
      message: "Serial number 0000 is structurally valid but rarely assigned in real MCA records.",
      severity: "warning",
    });
  }

  const isValid = errors.length === 0;
  const status: CheckStatus = !isValid ? "invalid" : warnings.length > 0 ? "warning" : "valid";

  const anatomy: AnatomySegment[] = hasSingleHyphen
    ? [
        {
          key: "prefix",
          label: "Series Prefix",
          value: prefix || "?",
          startIndex: 0,
          endIndex: prefix.length,
          positionsLabel: `Chars 1–${Math.max(1, prefix.length)}`,
          decoded: prefixValid ? "MCA sequential LLP series" : "Must be 3 letters (A–Z)",
          status: prefixValid ? "valid" : "error",
        },
        {
          key: "hyphen",
          label: "Separator",
          value: "-",
          startIndex: prefix.length,
          endIndex: prefix.length + 1,
          positionsLabel: `Char ${prefix.length + 1}`,
          decoded: "Mandatory hyphen",
          status: "valid",
        },
        {
          key: "serial",
          label: "Serial Number",
          value: suffix || "?",
          startIndex: prefix.length + 1,
          endIndex: normalized.length,
          positionsLabel: `Chars ${prefix.length + 2}–${normalized.length}`,
          decoded: suffixValid ? `Sequential LLP ID #${suffix}` : "Must be 4 digits (0–9)",
          status: !suffixValid ? "error" : suffix === "0000" ? "warning" : "valid",
        },
      ]
    : [
        {
          key: "full",
          label: "Malformed LLPIN",
          value: normalized,
          startIndex: 0,
          endIndex: normalized.length,
          positionsLabel: `Length ${normalized.length}`,
          decoded: "Expected AAA-1234",
          status: "error",
        },
      ];

  return {
    lineNumber,
    rawInput,
    normalized,
    status,
    isValid,
    entityKind: "LLP",
    listingStatus: "N/A",
    stateCode: null,
    stateName: null,
    rocName: null,
    incorporationYear: null,
    companyAge: null,
    companyTypeCode: null,
    companyTypeLabel: "Limited Liability Partnership",
    companyTypeShort: "LLP",
    industryCode: null,
    industryLabel: null,
    industryNote: "LLPINs do not encode state, incorporation year, or industry sector.",
    registrationNumber: suffixValid ? suffix : null,
    detectedOtherFormat: null,
    errors,
    warnings,
    anatomy,
    isDuplicate: false,
    duplicateCount: 1,
    firstSeenLine: lineNumber,
  };
}

function parseCIN(
  lineNumber: number,
  rawInput: string,
  normalized: string,
  initialWarnings: SegmentIssue[],
  hadLowercase: boolean
): ParsedIdentifier {
  const errors: SegmentIssue[] = [];
  const warnings: SegmentIssue[] = [...initialWarnings];
  const currentYear = new Date().getFullYear();

  if (hadLowercase) {
    warnings.push({
      segment: "Case",
      positions: "All",
      found: rawInput.trim(),
      message: "Entered in lowercase — normalized to uppercase for validation.",
      expected: normalized,
      severity: "info",
    });
  }

  // Handle accidental embedded hyphens/spaces in a 21-char CIN
  const stripped = normalized.replace(/[-\s]/g, "");
  if (stripped !== normalized && stripped.length === 21) {
    errors.push({
      segment: "Separators",
      positions: "Full string",
      found: normalized,
      message: "CIN must not contain hyphens or spaces.",
      expected: stripped,
      suggestion: `Remove separators: ${stripped}`,
      severity: "error",
    });
  }

  // Segment slicing on the 21-char string (or stripped if length became 21)
  const working = stripped.length === 21 ? stripped : normalized;
  if (working.length !== 21) {
    errors.push({
      segment: "Length",
      positions: `Length ${working.length}`,
      found: `${working.length} characters`,
      message:
        working.length < 21
          ? `Too short for a CIN: expected 21 characters, got ${working.length} (${21 - working.length} missing).`
          : `Too long for a CIN: expected 21 characters, got ${working.length} (${working.length - 21} extra).`,
      expected: "21 alphanumeric characters (no hyphens)",
      severity: "error",
    });

    return {
      lineNumber,
      rawInput,
      normalized,
      status: "invalid",
      isValid: false,
      entityKind: "Unknown",
      listingStatus: "N/A",
      stateCode: null,
      stateName: null,
      rocName: null,
      incorporationYear: null,
      companyAge: null,
      companyTypeCode: null,
      companyTypeLabel: null,
      companyTypeShort: null,
      industryCode: null,
      industryLabel: null,
      industryNote: null,
      registrationNumber: null,
      detectedOtherFormat: null,
      errors,
      warnings,
      anatomy: [
        {
          key: "raw",
          label: "Invalid Length",
          value: working,
          startIndex: 0,
          endIndex: working.length,
          positionsLabel: `Chars 1–${working.length}`,
          decoded: `Expected 21 chars for CIN or AAA-1234 for LLPIN`,
          status: "error",
        },
      ],
      isDuplicate: false,
      duplicateCount: 1,
      firstSeenLine: lineNumber,
    };
  }

  const listingChar = working.slice(0, 1);
  const nicCode = working.slice(1, 6);
  const stateCode = working.slice(6, 8);
  const yearStr = working.slice(8, 12);
  const typeCode = working.slice(12, 15);
  const regNo = working.slice(15, 21);

  // 1. Listing Status (char 1)
  let listingStatus: ListingStatus = "N/A";
  let listingAnatomyStatus: "valid" | "warning" | "error" = "valid";
  if (listingChar === "L") {
    listingStatus = "Listed";
  } else if (listingChar === "U") {
    listingStatus = "Unlisted";
  } else {
    listingAnatomyStatus = "error";
    errors.push({
      segment: "Listing Status",
      positions: "Char 1",
      found: listingChar,
      message: `Invalid listing flag "${listingChar}". The first character must be "L" (Listed) or "U" (Unlisted).`,
      expected: "L or U",
      suggestion: listingChar === "1" || listingChar === "I" ? 'Did you mean "L"?' : undefined,
      severity: "error",
    });
  }

  // 2. NIC Industry Code (chars 2-6)
  const nicDigitsOnly = /^\d{5}$/.test(nicCode);
  let nicAnatomyStatus: "valid" | "warning" | "error" = "valid";
  let industryLabel: string | null = null;
  let industryNote: string | null = null;

  // Parse year first so NIC-2004 vs NIC-2008 wording can be accurate
  const yearDigitsOnly = /^\d{4}$/.test(yearStr);
  const parsedYear = yearDigitsOnly ? parseInt(yearStr, 10) : null;

  if (!nicDigitsOnly) {
    nicAnatomyStatus = "error";
    errors.push({
      segment: "Industry Code (NIC)",
      positions: "Chars 2–6",
      found: nicCode,
      message: `NIC industry code must be 5 numeric digits, found "${nicCode}".`,
      expected: "5 digits (e.g. 62013, 17110)",
      severity: "error",
    });
  } else if (nicCode === "00000") {
    nicAnatomyStatus = "error";
    errors.push({
      segment: "Industry Code (NIC)",
      positions: "Chars 2–6",
      found: nicCode,
      message: "Industry code cannot be all zeros (00000).",
      expected: "Valid 5-digit MCA NIC code (division 01–99)",
      severity: "error",
    });
  } else {
    const resolved = resolveIndustryLabel(nicCode, parsedYear);
    industryLabel = resolved.label;
    industryNote = resolved.note;
    if (!NIC_DIVISIONS[nicCode.slice(0, 2)]) {
      nicAnatomyStatus = "warning";
      warnings.push({
        segment: "Industry Code (NIC)",
        positions: "Chars 2–6",
        found: nicCode,
        message: `NIC division "${nicCode.slice(0, 2)}" is not in the standard NIC-2004/2008 division list.`,
        severity: "warning",
      });
    }
  }

  // 3. State / ROC Code (chars 7-8)
  const stateLettersOnly = /^[A-Z]{2}$/.test(stateCode);
  const stateInfo = MCA_STATE_CODES[stateCode];
  let stateAnatomyStatus: "valid" | "warning" | "error" = "valid";
  if (!stateLettersOnly) {
    stateAnatomyStatus = "error";
    errors.push({
      segment: "State / ROC Code",
      positions: "Chars 7–8",
      found: stateCode,
      message: `State code must be 2 uppercase letters, found "${stateCode}".`,
      expected: "Valid MCA state code (e.g. MH, DL, KA, TN)",
      severity: "error",
    });
  } else if (!stateInfo) {
    stateAnatomyStatus = "error";
    errors.push({
      segment: "State / ROC Code",
      positions: "Chars 7–8",
      found: stateCode,
      message: `"${stateCode}" is not a recognized Indian MCA state or ROC code.`,
      expected: "Valid code such as MH, DL, KA, GJ, TN, WB, TS, OD, UT",
      severity: "error",
    });
  } else if (stateInfo.status === "legacy" || stateInfo.status === "sub-roc") {
    stateAnatomyStatus = "warning";
    warnings.push({
      segment: "State / ROC Code",
      positions: "Chars 7–8",
      found: stateCode,
      message: `${stateInfo.name} (${stateCode}) — ${stateInfo.note ?? "Legacy or regional code."}`,
      severity: "info",
    });
  }

  // 4. Year of Incorporation (chars 9-12)
  let yearAnatomyStatus: "valid" | "warning" | "error" = "valid";
  let incorporationYear: number | null = null;
  let companyAge: number | null = null;
  if (!yearDigitsOnly) {
    yearAnatomyStatus = "error";
    errors.push({
      segment: "Year of Incorporation",
      positions: "Chars 9–12",
      found: yearStr,
      message: `Incorporation year must be 4 numeric digits, found "${yearStr}".`,
      expected: `Year between 1850 and ${currentYear}`,
      severity: "error",
    });
  } else {
    incorporationYear = parsedYear!;
    if (incorporationYear < 1850) {
      yearAnatomyStatus = "error";
      errors.push({
        segment: "Year of Incorporation",
        positions: "Chars 9–12",
        found: yearStr,
        message: `Incorporation year ${incorporationYear} predates India's first Companies Act (1850).`,
        expected: `1850–${currentYear}`,
        severity: "error",
      });
    } else if (incorporationYear > currentYear) {
      yearAnatomyStatus = "error";
      errors.push({
        segment: "Year of Incorporation",
        positions: "Chars 9–12",
        found: yearStr,
        message: `Incorporation year ${incorporationYear} is in the future (current year is ${currentYear}).`,
        expected: `1850–${currentYear}`,
        severity: "error",
      });
    } else {
      companyAge = currentYear - incorporationYear;
      if (incorporationYear < 1956) {
        yearAnatomyStatus = "warning";
        warnings.push({
          segment: "Year of Incorporation",
          positions: "Chars 9–12",
          found: yearStr,
          message: `Historical incorporation (${getCompaniesActEra(incorporationYear)}).`,
          severity: "info",
        });
      }
    }
  }

  // 5. Company Type Code (chars 13-15)
  const typeLettersOnly = /^[A-Z]{3}$/.test(typeCode);
  const typeInfo = MCA_COMPANY_TYPES[typeCode];
  let typeAnatomyStatus: "valid" | "warning" | "error" = "valid";
  if (!typeLettersOnly) {
    typeAnatomyStatus = "error";
    errors.push({
      segment: "Company Type",
      positions: "Chars 13–15",
      found: typeCode,
      message: `Company type code must be 3 uppercase letters, found "${typeCode}".`,
      expected: "PTC, PLC, OPC, GOI, SGC, FTC, FLC, NPL, ULL, ULT, GAP, or GAT",
      severity: "error",
    });
  } else if (!typeInfo) {
    typeAnatomyStatus = "error";
    const suggestion = COMPANY_TYPE_SUGGESTIONS[typeCode];
    errors.push({
      segment: "Company Type",
      positions: "Chars 13–15",
      found: typeCode,
      message: `"${typeCode}" is not a valid MCA company classification code.`,
      expected: "PTC, PLC, OPC, GOI, SGC, FTC, FLC, NPL, ULL, ULT, GAP, or GAT",
      suggestion: suggestion ? `Did you mean ${suggestion}?` : undefined,
      severity: "error",
    });
  }

  // 6. Registration Number (chars 16-21)
  const regDigitsOnly = /^\d{6}$/.test(regNo);
  let regAnatomyStatus: "valid" | "warning" | "error" = "valid";
  if (!regDigitsOnly) {
    regAnatomyStatus = "error";
    errors.push({
      segment: "Registration Number",
      positions: "Chars 16–21",
      found: regNo,
      message: `ROC registration number must be 6 numeric digits, found "${regNo}".`,
      expected: "6 digits (e.g. 019786, 411571)",
      severity: "error",
    });
  } else if (regNo === "000000") {
    regAnatomyStatus = "warning";
    warnings.push({
      segment: "Registration Number",
      positions: "Chars 16–21",
      found: "000000",
      message: "Registration number 000000 is suspicious — real MCA serial numbers start from 000001.",
      severity: "warning",
    });
  }

  // 7. Cross-field domain consistency checks (what separates a real compliance tool from naive regex!)
  if (listingChar === "L" && typeCode === "OPC") {
    warnings.push({
      segment: "Consistency",
      positions: "Char 1 & 13–15",
      found: "L + OPC",
      message: "One Person Companies (OPC) cannot be publicly listed on a stock exchange under the Companies Act, 2013.",
      severity: "warning",
    });
    listingAnatomyStatus = "warning";
    typeAnatomyStatus = "warning";
  } else if (listingChar === "L" && typeCode === "PTC") {
    warnings.push({
      segment: "Consistency",
      positions: "Char 1 & 13–15",
      found: "L + PTC",
      message: "Private companies normally cannot list equity publicly — verify if this entity only has listed debt securities (NCDs/bonds).",
      severity: "warning",
    });
  } else if (listingChar === "L" && typeCode === "NPL") {
    warnings.push({
      segment: "Consistency",
      positions: "Char 1 & 13–15",
      found: "L + NPL",
      message: "Section 8 (Non-Profit) companies rarely appear as Listed (L) — double-check the first character.",
      severity: "warning",
    });
  }

  if (typeCode === "OPC" && incorporationYear !== null && incorporationYear < 2014) {
    warnings.push({
      segment: "Consistency",
      positions: "Chars 9–15",
      found: `${incorporationYear} + OPC`,
      message: `One Person Companies were introduced by the Companies Act, 2013 (effective April 2014). Verify year ${incorporationYear}.`,
      severity: "warning",
    });
    yearAnatomyStatus = "warning";
  }

  if (stateCode === "TS" && incorporationYear !== null && incorporationYear < 2014) {
    warnings.push({
      segment: "Consistency",
      positions: "Chars 7–12",
      found: `TS + ${incorporationYear}`,
      message: `Telangana was formed on 2 June 2014 — pre-2014 companies usually carry AP (unless updated).`,
      severity: "info",
    });
  }

  if (stateCode === "LA" && incorporationYear !== null && incorporationYear < 2019) {
    warnings.push({
      segment: "Consistency",
      positions: "Chars 7–12",
      found: `LA + ${incorporationYear}`,
      message: `Ladakh became a Union Territory in October 2019 — older entities normally carry JK.`,
      severity: "info",
    });
  }

  const isValid = errors.length === 0;
  const hasRealWarning = warnings.some((w) => w.severity === "warning");
  const status: CheckStatus = !isValid ? "invalid" : hasRealWarning ? "warning" : "valid";

  const anatomy: AnatomySegment[] = [
    {
      key: "listing",
      label: "Listing",
      value: listingChar,
      startIndex: 0,
      endIndex: 1,
      positionsLabel: "Char 1",
      decoded:
        listingChar === "L"
          ? "Listed company"
          : listingChar === "U"
          ? "Unlisted company"
          : "Must be L or U",
      status: listingAnatomyStatus,
    },
    {
      key: "nic",
      label: "Industry (NIC)",
      value: nicCode,
      startIndex: 1,
      endIndex: 6,
      positionsLabel: "Chars 2–6",
      decoded: industryLabel ?? (nicDigitsOnly ? `NIC code ${nicCode}` : "Must be 5 digits"),
      status: nicAnatomyStatus,
      detail: industryNote ?? undefined,
    },
    {
      key: "state",
      label: "State / ROC",
      value: stateCode,
      startIndex: 6,
      endIndex: 8,
      positionsLabel: "Chars 7–8",
      decoded: stateInfo ? `${stateInfo.name}` : "Invalid state code",
      status: stateAnatomyStatus,
      detail: stateInfo?.roc,
    },
    {
      key: "year",
      label: "Year",
      value: yearStr,
      startIndex: 8,
      endIndex: 12,
      positionsLabel: "Chars 9–12",
      decoded:
        incorporationYear !== null && incorporationYear >= 1850 && incorporationYear <= currentYear
          ? `${incorporationYear} (${getCompaniesActEra(incorporationYear)})`
          : "Invalid year",
      status: yearAnatomyStatus,
    },
    {
      key: "type",
      label: "Company Type",
      value: typeCode,
      startIndex: 12,
      endIndex: 15,
      positionsLabel: "Chars 13–15",
      decoded: typeInfo ? typeInfo.label : "Invalid type code",
      status: typeAnatomyStatus,
      detail: typeInfo?.description,
    },
    {
      key: "reg",
      label: "ROC Serial",
      value: regNo,
      startIndex: 15,
      endIndex: 21,
      positionsLabel: "Chars 16–21",
      decoded: regDigitsOnly ? `Registration #${regNo}` : "Must be 6 digits",
      status: regAnatomyStatus,
    },
  ];

  return {
    lineNumber,
    rawInput,
    normalized,
    status,
    isValid,
    entityKind: "Company",
    listingStatus,
    stateCode: stateInfo ? stateCode : stateLettersOnly ? stateCode : null,
    stateName: stateInfo ? stateInfo.name : null,
    rocName: stateInfo ? stateInfo.roc : null,
    incorporationYear,
    companyAge,
    companyTypeCode: typeInfo ? typeCode : null,
    companyTypeLabel: typeInfo ? typeInfo.label : null,
    companyTypeShort: typeInfo ? typeInfo.shortLabel : null,
    industryCode: nicDigitsOnly ? nicCode : null,
    industryLabel,
    industryNote,
    registrationNumber: regDigitsOnly ? regNo : null,
    detectedOtherFormat: null,
    errors,
    warnings,
    anatomy,
    isDuplicate: false,
    duplicateCount: 1,
    firstSeenLine: lineNumber,
  };
}

export function parseIdentifier(rawInput: string, lineNumber: number): ParsedIdentifier {
  const { cleaned, hadFormattingNoise } = stripInvisibleAndQuotes(rawInput);
  const hadLowercase = cleaned !== cleaned.toUpperCase();
  const normalized = cleaned.toUpperCase();

  const initialWarnings: SegmentIssue[] = [];
  if (hadFormattingNoise) {
    initialWarnings.push({
      segment: "Cleanup",
      positions: "Edges",
      found: rawInput,
      message: "Extra spaces, quotes, trailing punctuation, or invisible characters were stripped.",
      severity: "info",
    });
  }

  // Check if user pasted a completely different Indian ID by mistake
  const other = detectOtherIdentifier(normalized);
  if (other) {
    return {
      lineNumber,
      rawInput,
      normalized,
      status: "invalid",
      isValid: false,
      entityKind: "Unknown",
      listingStatus: "N/A",
      stateCode: null,
      stateName: null,
      rocName: null,
      incorporationYear: null,
      companyAge: null,
      companyTypeCode: null,
      companyTypeLabel: null,
      companyTypeShort: null,
      industryCode: null,
      industryLabel: null,
      industryNote: null,
      registrationNumber: null,
      detectedOtherFormat: other.label,
      errors: [
        {
          segment: "Wrong ID Type",
          positions: "All",
          found: other.label,
          message: other.hint,
          expected: "21-char CIN or LLPIN (AAA-1234)",
          severity: "error",
        },
      ],
      warnings: initialWarnings,
      anatomy: [
        {
          key: "other",
          label: other.label,
          value: normalized,
          startIndex: 0,
          endIndex: normalized.length,
          positionsLabel: `${normalized.length} chars`,
          decoded: "Not a CIN or LLPIN",
          status: "error",
        },
      ],
      isDuplicate: false,
      duplicateCount: 1,
      firstSeenLine: lineNumber,
    };
  }

  // Route to LLPIN parser if it looks like an LLPIN (short hyphenated or 7-char AAA1234)
  const compact = normalized.replace(/[\s–—_]/g, "");
  const looksLikeLLPIN =
    (normalized.includes("-") && normalized.length <= 12) ||
    /^[A-Z]{3}\d{4}$/.test(compact) ||
    (normalized.length >= 6 && normalized.length <= 9 && /^[A-Z0-9-]+$/.test(normalized) && !/^[LU]\d{5}/.test(normalized));

  if (looksLikeLLPIN) {
    return parseLLPIN(lineNumber, rawInput, normalized, initialWarnings, hadLowercase);
  }

  return parseCIN(lineNumber, rawInput, normalized, initialWarnings, hadLowercase);
}

export function parseIdentifierBatch(rawText: string): BatchCheckResult {
  const rawLines = rawText.split(/\r?\n/);
  const nonEmptyEntries: { raw: string; lineNumber: number }[] = [];
  let skippedBlankLines = 0;

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (line.trim().length === 0) {
      skippedBlankLines++;
      continue;
    }
    nonEmptyEntries.push({ raw: line, lineNumber: i + 1 });
  }

  const wasTruncated = nonEmptyEntries.length > MAX_BATCH_LINES;
  const entriesToProcess = wasTruncated
    ? nonEmptyEntries.slice(0, MAX_BATCH_LINES)
    : nonEmptyEntries;

  const results: ParsedIdentifier[] = [];
  const seen = new Map<string, { firstLine: number; count: number }>();

  for (const entry of entriesToProcess) {
    const parsed = parseIdentifier(entry.raw, entry.lineNumber);
    const key = parsed.normalized;
    const existing = seen.get(key);
    if (existing) {
      existing.count += 1;
      parsed.isDuplicate = true;
      parsed.firstSeenLine = existing.firstLine;
    } else {
      seen.set(key, { firstLine: entry.lineNumber, count: 1 });
    }
    results.push(parsed);
  }

  // Stamp total duplicateCount across all matching entries
  let duplicateCount = 0;
  for (const r of results) {
    const meta = seen.get(r.normalized);
    if (meta) {
      r.duplicateCount = meta.count;
      if (r.isDuplicate) duplicateCount += 1;
    }
  }

  const summary: BatchSummary = {
    totalLines: results.length,
    uniqueCount: seen.size,
    duplicateCount,
    validCount: results.filter((r) => r.isValid).length,
    validCleanCount: results.filter((r) => r.status === "valid").length,
    warningCount: results.filter((r) => r.status === "warning").length,
    invalidCount: results.filter((r) => !r.isValid).length,
    companyCount: results.filter((r) => r.entityKind === "Company").length,
    llpCount: results.filter((r) => r.entityKind === "LLP").length,
    unknownCount: results.filter((r) => r.entityKind === "Unknown").length,
    listedCount: results.filter((r) => r.listingStatus === "Listed").length,
    unlistedCount: results.filter((r) => r.listingStatus === "Unlisted").length,
    wasTruncated,
    maxAllowedLines: MAX_BATCH_LINES,
    skippedBlankLines,
  };

  return {
    results,
    summary,
    checkedAt: new Date().toISOString(),
  };
}
