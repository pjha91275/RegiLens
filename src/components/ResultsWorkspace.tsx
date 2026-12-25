"use client";

import { Fragment, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Info,
  Scale,
  Search,
  Share2,
} from "lucide-react";
import type { BatchCheckResult, ParsedIdentifier } from "@/lib/parser";
import { cn, csvEscape, formatNumber } from "@/lib/utils";
import { AnatomySlab3D } from "./AnatomySlab3D";

type FilterKey = "all" | "valid" | "invalid" | "warning" | "company" | "llp";

const PAGE_SIZE = 50;

interface ResultsWorkspaceProps {
  data: BatchCheckResult;
  readOnlyBanner?: string;
}

function StatusBadge({ item }: { item: ParsedIdentifier }) {
  if (item.status === "valid") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Valid
      </span>
    );
  }
  if (item.status === "warning") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
        <AlertTriangle className="h-3.5 w-3.5" />
        Check note
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
      <AlertCircle className="h-3.5 w-3.5" />
      Invalid
    </span>
  );
}

function EntityBadge({ kind }: { kind: ParsedIdentifier["entityKind"] }) {
  if (kind === "Company") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
        <Building2 className="h-3 w-3" />
        Company
      </span>
    );
  }
  if (kind === "LLP") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
        <Scale className="h-3 w-3" />
        LLP
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
      Unknown
    </span>
  );
}

function ColoredIdentifier({ item }: { item: ParsedIdentifier }) {
  // Show subtle segment tinting for clean 21-char CIN or valid LLPIN
  if (item.entityKind === "Company" && item.anatomy.length === 6) {
    const colorMap: Record<string, string> = {
      listing: "text-indigo-700",
      nic: "text-teal-700",
      state: "text-sky-700",
      year: "text-amber-700",
      type: "text-violet-700",
      reg: "text-slate-700",
    };
    return (
      <span className="font-mono text-[13px] font-semibold tracking-[0.04em]">
        {item.anatomy.map((seg) => (
          <span
            key={seg.key}
            className={cn(
              seg.status === "error"
                ? "rounded bg-rose-100 px-0.5 text-rose-700 underline decoration-rose-500 decoration-wavy underline-offset-2"
                : seg.status === "warning"
                ? "rounded bg-amber-100/80 px-0.5 text-amber-900"
                : colorMap[seg.key] ?? "text-slate-800"
            )}
          >
            {seg.value}
          </span>
        ))}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "font-mono text-[13px] font-semibold tracking-[0.04em]",
        item.isValid ? "text-teal-800" : "text-rose-700"
      )}
    >
      {item.normalized}
    </span>
  );
}

function RowDetailPanel({ item }: { item: ParsedIdentifier }) {
  return (
    <div className="space-y-4 bg-slate-50/80 p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <AnatomySlab3D
            segments={item.anatomy}
            caption={`Line ${item.lineNumber} anatomy · ${item.entityKind}`}
            compact
          />
        </div>
        <div className="space-y-3 lg:col-span-5">
          {/* Quick decoded metadata card */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Decoded Details
            </div>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
              <div>
                <dt className="text-slate-400">Entity</dt>
                <dd className="font-semibold text-slate-900">{item.entityKind}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Listing</dt>
                <dd className="font-semibold text-slate-900">{item.listingStatus}</dd>
              </div>
              <div>
                <dt className="text-slate-400">State / ROC</dt>
                <dd className="font-semibold text-slate-900">
                  {item.stateName ? `${item.stateName} (${item.stateCode})` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Year</dt>
                <dd className="font-semibold text-slate-900">
                  {item.incorporationYear
                    ? `${item.incorporationYear}${
                        item.companyAge !== null && item.companyAge >= 0
                          ? ` (${item.companyAge}y)`
                          : ""
                      }`
                    : "—"}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-400">Company Type</dt>
                <dd className="font-semibold text-slate-900">
                  {item.companyTypeLabel
                    ? `${item.companyTypeLabel}${
                        item.companyTypeCode ? ` (${item.companyTypeCode})` : ""
                      }`
                    : "—"}
                </dd>
              </div>
              {item.rocName && (
                <div className="col-span-2">
                  <dt className="text-slate-400">Jurisdiction</dt>
                  <dd className="font-medium text-slate-700">{item.rocName}</dd>
                </div>
              )}
              {item.industryCode && (
                <div className="col-span-2">
                  <dt className="text-slate-400">NIC Industry ({item.industryCode})</dt>
                  <dd className="font-medium text-slate-700">
                    {item.industryLabel ?? "—"}
                  </dd>
                  {item.industryNote && (
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                      {item.industryNote}
                    </p>
                  )}
                </div>
              )}
              {item.registrationNumber && (
                <div className="col-span-2">
                  <dt className="text-slate-400">
                    {item.entityKind === "LLP" ? "LLP Serial Number" : "ROC Registration No."}
                  </dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {item.registrationNumber}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Errors & Warnings */}
          {item.errors.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-rose-700">
                <AlertCircle className="h-3.5 w-3.5" />
                {item.errors.length} Error{item.errors.length === 1 ? "" : "s"} Found
              </div>
              <ul className="space-y-2">
                {item.errors.map((err, i) => (
                  <li key={i} className="text-xs leading-relaxed text-rose-900">
                    <span className="mr-1.5 rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-700">
                      {err.positions}
                    </span>
                    <span className="font-semibold">{err.segment}:</span> {err.message}
                    {err.suggestion && (
                      <span className="mt-0.5 block font-medium text-rose-700">
                        💡 {err.suggestion}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {item.warnings.length > 0 && (
            <div
              className={cn(
                "rounded-xl border p-3.5",
                item.warnings.some((w) => w.severity === "warning")
                  ? "border-amber-200 bg-amber-50/80"
                  : "border-sky-200 bg-sky-50/80"
              )}
            >
              <div
                className={cn(
                  "mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em]",
                  item.warnings.some((w) => w.severity === "warning")
                    ? "text-amber-800"
                    : "text-sky-800"
                )}
              >
                <Info className="h-3.5 w-3.5" />
                {item.warnings.some((w) => w.severity === "warning")
                  ? "Notes & Warnings"
                  : "Informational Notes"}
              </div>
              <ul className="space-y-1.5">
                {item.warnings.map((w, i) => (
                  <li
                    key={i}
                    className={cn(
                      "text-xs leading-relaxed",
                      w.severity === "warning" ? "text-amber-900" : "text-sky-900"
                    )}
                  >
                    <span className="font-semibold">{w.segment}:</span> {w.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {item.isDuplicate && (
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600">
              Duplicate of line <strong className="text-slate-900">#{item.firstSeenLine}</strong>{" "}
              ({item.duplicateCount} occurrences total in this batch).
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ResultsWorkspace({ data, readOnlyBanner }: ResultsWorkspaceProps) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [hideDuplicates, setHideDuplicates] = useState(false);
  const [expandedLine, setExpandedLine] = useState<number | null>(() => {
    const firstInvalid = data.results.find((r) => !r.isValid);
    return firstInvalid ? firstInvalid.lineNumber : data.results[0]?.lineNumber ?? null;
  });
  const [page, setPage] = useState(1);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const filteredResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.results.filter((item) => {
      if (hideDuplicates && item.isDuplicate) return false;
      if (filter === "valid" && !item.isValid) return false;
      if (filter === "invalid" && item.isValid) return false;
      if (filter === "warning" && item.status !== "warning") return false;
      if (filter === "company" && item.entityKind !== "Company") return false;
      if (filter === "llp" && item.entityKind !== "LLP") return false;
      if (!q) return true;
      return (
        item.normalized.toLowerCase().includes(q) ||
        item.rawInput.toLowerCase().includes(q) ||
        (item.stateName ?? "").toLowerCase().includes(q) ||
        (item.stateCode ?? "").toLowerCase().includes(q) ||
        (item.companyTypeLabel ?? "").toLowerCase().includes(q) ||
        (item.companyTypeCode ?? "").toLowerCase().includes(q) ||
        (item.industryLabel ?? "").toLowerCase().includes(q) ||
        (item.incorporationYear ? String(item.incorporationYear).includes(q) : false) ||
        item.errors.some((e) => e.message.toLowerCase().includes(q))
      );
    });
  }, [data.results, filter, searchQuery, hideDuplicates]);

  const totalPages = Math.max(1, Math.ceil(filteredResults.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filteredResults.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const triggerCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Line",
      "Input",
      "Normalized",
      "Status",
      "Entity",
      "Listing",
      "State Code",
      "State",
      "Year",
      "Type Code",
      "Company Type",
      "NIC Code",
      "Industry (Division)",
      "Registration No",
      "Duplicate",
      "Errors",
      "Notes",
    ];
    const rows = filteredResults.map((r) => [
      r.lineNumber,
      r.rawInput.trim(),
      r.normalized,
      r.status === "valid" ? "Valid" : r.status === "warning" ? "Valid (with note)" : "Invalid",
      r.entityKind,
      r.listingStatus,
      r.stateCode ?? "",
      r.stateName ?? "",
      r.incorporationYear ?? "",
      r.companyTypeCode ?? "",
      r.companyTypeLabel ?? "",
      r.industryCode ?? "",
      r.industryLabel ?? "",
      r.registrationNumber ?? "",
      r.isDuplicate ? `Yes (same as line ${r.firstSeenLine})` : "No",
      r.errors.map((e) => `${e.segment} (${e.positions}): ${e.message}`).join(" | "),
      r.warnings.map((w) => `${w.segment}: ${w.message}`).join(" | "),
    ]);

    const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `regilens-cin-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const { summary } = data;
  const shareUrl =
    typeof window !== "undefined" && data.id
      ? `${window.location.origin}/check/${data.id}`
      : "";

  const kpis: {
    key: FilterKey;
    label: string;
    value: number;
    tone: string;
    sub?: string;
  }[] = [
    {
      key: "all",
      label: "Total checked",
      value: summary.totalLines,
      tone: "text-slate-900",
      sub:
        summary.duplicateCount > 0
          ? `${summary.uniqueCount} unique · ${summary.duplicateCount} dup`
          : undefined,
    },
    {
      key: "valid",
      label: "Valid",
      value: summary.validCount,
      tone: "text-emerald-700",
      sub:
        summary.warningCount > 0
          ? `${summary.warningCount} with notes`
          : undefined,
    },
    {
      key: "invalid",
      label: "Invalid",
      value: summary.invalidCount,
      tone: "text-rose-600",
    },
    {
      key: "company",
      label: "Companies",
      value: summary.companyCount,
      tone: "text-indigo-700",
      sub:
        summary.companyCount > 0
          ? `${summary.listedCount} listed · ${summary.unlistedCount} unlisted`
          : undefined,
    },
    {
      key: "llp",
      label: "LLPs",
      value: summary.llpCount,
      tone: "text-teal-700",
    },
  ];

  const filterPills: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "All", count: summary.totalLines },
    { key: "valid", label: "Valid", count: summary.validCount },
    { key: "invalid", label: "Invalid", count: summary.invalidCount },
    { key: "warning", label: "With notes", count: summary.warningCount },
    { key: "company", label: "Companies", count: summary.companyCount },
    { key: "llp", label: "LLPs", count: summary.llpCount },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto mt-10 w-full max-w-7xl px-4 sm:px-6 lg:px-8"
      aria-label="Validation results"
    >
      {readOnlyBanner && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-medium text-indigo-800">
          <Info className="h-4 w-4 shrink-0" />
          <span>{readOnlyBanner}</span>
        </div>
      )}

      {summary.wasTruncated && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Very large paste detected: showing the first{" "}
            {formatNumber(summary.maxAllowedLines)} non-empty lines for instant performance.
          </span>
        </div>
      )}

      {/* Executive Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((kpi, idx) => {
          const active = filter === kpi.key;
          return (
            <button
              key={kpi.key}
              type="button"
              onClick={() => {
                setFilter(kpi.key);
                setPage(1);
              }}
              className={cn(
                "flex flex-col items-start rounded-2xl border bg-white p-4 text-left transition",
                idx === kpis.length - 1 && "col-span-2 sm:col-span-1",
                active
                  ? "border-indigo-500 ring-2 ring-indigo-500/15 shadow-sm"
                  : "border-slate-200/90 hover:border-slate-300 hover:shadow-sm"
              )}
            >
              <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
              <span
                className={cn(
                  "mt-1 font-display text-2xl font-extrabold tracking-tight tabular-nums",
                  kpi.tone
                )}
              >
                {formatNumber(kpi.value)}
              </span>
              {kpi.sub && (
                <span className="mt-0.5 text-[11px] font-medium text-slate-400">
                  {kpi.sub}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Results Card */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_12px_36px_-20px_rgba(15,23,42,0.16)]">
        {/* Controls Toolbar — clean two-row balanced layout */}
        <div className="flex flex-col gap-3 border-b border-slate-200/80 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {filterPills.map((pill) => {
                const active = filter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => {
                      setFilter(pill.key);
                      setPage(1);
                    }}
                    className={cn(
                      "relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition",
                      active
                        ? "text-white"
                        : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="results-filter-pill"
                        transition={{ type: "spring", stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-slate-900"
                      />
                    )}
                    <span className="relative z-10">{pill.label}</span>
                    <span
                      className={cn(
                        "relative z-10 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                        active ? "bg-white/20 text-white" : "bg-white text-slate-500"
                      )}
                    >
                      {formatNumber(pill.count)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative min-w-[200px] flex-1 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                id="results-filter-search"
                name="resultsSearch"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter state, year, error…"
                aria-label="Filter results by state, year, or error"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 sm:w-64"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>
                Showing{" "}
                <strong className="font-semibold text-slate-800 tabular-nums">
                  {formatNumber(filteredResults.length)}
                </strong>{" "}
                of {formatNumber(summary.totalLines)}
              </span>
              {summary.duplicateCount > 0 && (
                <label
                  htmlFor="results-deduplicate-toggle"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <input
                    id="results-deduplicate-toggle"
                    name="deduplicate"
                    type="checkbox"
                    checked={hideDuplicates}
                    onChange={(e) => {
                      setHideDuplicates(e.target.checked);
                      setPage(1);
                    }}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Hide duplicates ({summary.duplicateCount})
                </label>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerCopy(
                    "valid",
                    filteredResults
                      .filter((r) => r.isValid)
                      .map((r) => r.normalized)
                      .join("\n")
                  )
                }
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {copiedKey === "valid" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-500" />
                )}
                {copiedKey === "valid" ? "Copied!" : "Copy valid"}
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>

              {data.persisted && data.id && shareUrl && (
                <button
                  type="button"
                  onClick={() => triggerCopy("share", shareUrl)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  {copiedKey === "share" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" />
                  )}
                  {copiedKey === "share" ? "Link copied" : "Share"}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Empty filtered view */}
        {paginatedRows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No matching identifiers
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing your search or switching the active filter pill.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                    <th className="w-12 py-3 pl-4 pr-2">#</th>
                    <th className="py-3 pr-4">Identifier</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Entity</th>
                    <th className="py-3 pr-4">Listing</th>
                    <th className="py-3 pr-4">State</th>
                    <th className="py-3 pr-4">Year</th>
                    <th className="py-3 pr-4">Type</th>
                    <th className="py-3 pr-4">Summary / Issue</th>
                    <th className="w-10 py-3 pr-4" aria-label="Expand" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedRows.map((item) => {
                    const isExpanded = expandedLine === item.lineNumber;
                    const primaryIssue = item.errors[0]?.message ?? item.warnings[0]?.message;
                    return (
                      <Fragment key={`${item.lineNumber}-${item.normalized}`}>
                        <tr
                          onClick={() =>
                            setExpandedLine(isExpanded ? null : item.lineNumber)
                          }
                          className={cn(
                            "cursor-pointer transition",
                            isExpanded
                              ? "bg-indigo-50/35"
                              : "hover:bg-slate-50/80"
                          )}
                        >
                          <td className="py-3.5 pl-4 pr-2 font-mono text-xs text-slate-400 tabular-nums">
                            {item.lineNumber}
                          </td>
                          <td className="py-3.5 pr-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <ColoredIdentifier item={item} />
                              {item.isDuplicate && (
                                <span
                                  title={`Duplicate of line ${item.firstSeenLine}`}
                                  className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500"
                                >
                                  dup
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 whitespace-nowrap">
                            <StatusBadge item={item} />
                          </td>
                          <td className="py-3.5 pr-4 whitespace-nowrap">
                            <EntityBadge kind={item.entityKind} />
                          </td>
                          <td className="py-3.5 pr-4 whitespace-nowrap text-xs font-medium text-slate-700">
                            {item.listingStatus === "Listed" ? (
                              <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
                                Listed
                              </span>
                            ) : item.listingStatus === "Unlisted" ? (
                              <span className="text-slate-600">Unlisted</span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3.5 pr-4 whitespace-nowrap text-xs text-slate-800">
                            {item.stateName ? (
                              <span>
                                {item.stateName}{" "}
                                <span className="font-mono text-[11px] text-slate-400">
                                  ({item.stateCode})
                                </span>
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3.5 pr-4 whitespace-nowrap font-mono text-xs font-medium text-slate-800 tabular-nums">
                            {item.incorporationYear ?? (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3.5 pr-4 whitespace-nowrap text-xs font-medium text-slate-800">
                            {item.companyTypeShort ? (
                              <span>
                                {item.companyTypeShort}
                                {item.companyTypeCode && (
                                  <span className="ml-1 font-mono text-[11px] text-slate-400">
                                    {item.companyTypeCode}
                                  </span>
                                )}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="max-w-[260px] py-3.5 pr-4 text-xs">
                            {item.errors.length > 0 ? (
                              <span className="line-clamp-2 font-medium text-rose-700">
                                {item.errors.length > 1
                                  ? `${item.errors[0].segment}: ${item.errors[0].message} (+${item.errors.length - 1} more)`
                                  : primaryIssue}
                              </span>
                            ) : item.warnings.some((w) => w.severity === "warning") ? (
                              <span className="line-clamp-2 text-amber-800">
                                {item.warnings.find((w) => w.severity === "warning")?.message}
                              </span>
                            ) : item.warnings.length > 0 ? (
                              <span className="line-clamp-2 text-sky-700">
                                {primaryIssue}
                              </span>
                            ) : item.industryLabel ? (
                              <span className="line-clamp-2 text-slate-500">
                                {item.industryLabel}
                              </span>
                            ) : (
                              <span className="text-slate-400">Valid MCA LLPIN</span>
                            )}
                          </td>
                          <td className="py-3.5 pr-4 text-right">
                            <ChevronDown
                              className={cn(
                                "inline-block h-4 w-4 text-slate-400 transition-transform",
                                isExpanded && "rotate-180 text-indigo-600"
                              )}
                            />
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr>
                            <td colSpan={10} className="border-t border-slate-100 p-0">
                              <AnimatePresence initial={false}>
                                <motion.div
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  transition={{ duration: 0.18 }}
                                >
                                  <RowDetailPanel item={item} />
                                </motion.div>
                              </AnimatePresence>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Stack */}
            <div className="divide-y divide-slate-100 md:hidden">
              {paginatedRows.map((item) => {
                const isExpanded = expandedLine === item.lineNumber;
                return (
                  <div key={`m-${item.lineNumber}-${item.normalized}`} className="bg-white">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedLine(isExpanded ? null : item.lineNumber)
                      }
                      className="flex w-full flex-col gap-2.5 px-4 py-4 text-left transition active:bg-slate-50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-slate-400">
                              #{item.lineNumber}
                            </span>
                            <EntityBadge kind={item.entityKind} />
                            {item.isDuplicate && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                                dup
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 break-all">
                            <ColoredIdentifier item={item} />
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <StatusBadge item={item} />
                          <ChevronDown
                            className={cn(
                              "h-4 w-4 text-slate-400 transition-transform",
                              isExpanded && "rotate-180 text-indigo-600"
                            )}
                          />
                        </div>
                      </div>

                      {item.entityKind === "Company" && (
                        <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px]">
                          <div>
                            <div className="text-slate-400">State</div>
                            <div className="truncate font-semibold text-slate-800">
                              {item.stateCode ?? "—"}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400">Year</div>
                            <div className="font-mono font-semibold text-slate-800">
                              {item.incorporationYear ?? "—"}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400">Type</div>
                            <div className="truncate font-semibold text-slate-800">
                              {item.companyTypeShort ?? "—"}
                            </div>
                          </div>
                        </div>
                      )}

                      {item.errors.length > 0 && (
                        <p className="text-xs font-medium leading-snug text-rose-700">
                          {item.errors[0].segment}: {item.errors[0].message}
                        </p>
                      )}
                      {item.errors.length === 0 && item.warnings.some((w) => w.severity === "warning") && (
                        <p className="text-xs leading-snug text-amber-800">
                          {item.warnings.find((w) => w.severity === "warning")?.message}
                        </p>
                      )}
                      {item.errors.length === 0 && !item.warnings.some((w) => w.severity === "warning") && item.warnings.length > 0 && (
                        <p className="text-xs leading-snug text-sky-700">
                          {item.warnings[0].message}
                        </p>
                      )}
                    </button>

                    {isExpanded && <RowDetailPanel item={item} />}
                  </div>
                );
              })}
            </div>

            {/* Pagination Footer */}
            {totalPages > 1 && (
              <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 bg-slate-50/50 px-4 py-3 text-xs text-slate-600 sm:flex-row">
                <span>
                  Showing{" "}
                  <strong className="text-slate-900">
                    {formatNumber((safePage - 1) * PAGE_SIZE + 1)}–
                    {formatNumber(Math.min(safePage * PAGE_SIZE, filteredResults.length))}
                  </strong>{" "}
                  of{" "}
                  <strong className="text-slate-900">
                    {formatNumber(filteredResults.length)}
                  </strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage === 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Prev
                  </button>
                  <span className="px-2 font-mono text-[11px] font-semibold tabular-nums">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage === totalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                  >
                    Next <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </motion.section>
  );
}
