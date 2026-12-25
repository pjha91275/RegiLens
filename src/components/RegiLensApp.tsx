"use client";

import { useMemo, useRef, useState, useTransition, type ChangeEvent } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  ClipboardPaste,
  Clock,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { checkIdentifiersAction } from "@/app/actions/check-actions";
import { SAMPLE_PACKS } from "@/lib/mca-data";
import { parseIdentifier, type BatchCheckResult } from "@/lib/parser";
import { cn, formatNumber } from "@/lib/utils";
import { AnatomySlab3D } from "./AnatomySlab3D";
import { FormatReference } from "./FormatReference";
import { HeroPrism3D } from "./HeroPrism3D";
import { HistoryDrawer } from "./HistoryDrawer";
import { Logo } from "./Logo";
import { ResultsWorkspace } from "./ResultsWorkspace";

const HERO_CIN_PREVIEW = parseIdentifier("L17110MH1973PLC019786", 1).anatomy;
const HERO_LLPIN_PREVIEW = parseIdentifier("AAA-1234", 1).anatomy;

interface RegiLensAppProps {
  initialBatch?: BatchCheckResult | null;
  initialInput?: string;
  readOnlyBanner?: string;
}

export function RegiLensApp({
  initialBatch = null,
  initialInput = "",
  readOnlyBanner,
}: RegiLensAppProps) {
  const [inputText, setInputText] = useState(initialInput);
  const [result, setResult] = useState<BatchCheckResult | null>(initialBatch);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [previewMode, setPreviewMode] = useState<"cin" | "llpin">("cin");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyRefresh, setHistoryRefresh] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);

  const liveStats = useMemo(() => {
    if (!inputText.trim()) return { lines: 0, duplicates: 0, rawLineCount: 1 };
    const rawLines = inputText.split(/\r?\n/);
    const nonEmpty = rawLines.map((l) => l.trim().toUpperCase()).filter(Boolean);
    const unique = new Set(nonEmpty);
    return {
      lines: nonEmpty.length,
      duplicates: Math.max(0, nonEmpty.length - unique.size),
      rawLineCount: Math.max(1, rawLines.length),
    };
  }, [inputText]);

  const runCheck = (textOverride?: string) => {
    const textToRun = textOverride ?? inputText;
    setErrorMsg(null);

    if (!textToRun.trim()) {
      setErrorMsg("Paste at least one CIN or LLPIN, one per line — or click a sample below.");
      setResult(null);
      return;
    }

    startTransition(async () => {
      const response = await checkIdentifiersAction(textToRun, { persist: true });
      if (!response.ok || !response.data) {
        setErrorMsg(response.error ?? "Something went wrong while checking identifiers.");
        return;
      }
      setResult(response.data);
      if (response.data.persisted) {
        setHistoryRefresh((n) => n + 1);
      }
      window.requestAnimationFrame(() => {
        resultsAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  };

  const handleLoadSample = (lines: readonly string[]) => {
    const joined = lines.join("\n");
    setInputText(joined);
    setErrorMsg(null);
    runCheck(joined);
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setInputText(text);
        setErrorMsg(null);
      }
    } catch {
      setErrorMsg("Clipboard permission was denied. Use Ctrl+V (Cmd+V on Mac) inside the box.");
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? "");
      // Gracefully pull the first column if a CSV is uploaded with commas
      const cleaned = content
        .split(/\r?\n/)
        .map((line) => line.split(/[,\t;]/)[0]?.trim() ?? "")
        .filter(Boolean)
        .join("\n");
      setInputText(cleaned);
      setErrorMsg(null);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Minimal Crisp Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="focus:outline-none">
            <Logo showTagline />
          </Link>

          <nav className="flex items-center gap-2 sm:gap-5">
            <a
              href="#checker"
              className="hidden text-sm font-medium text-slate-600 transition hover:text-slate-900 sm:inline-block"
            >
              Checker
            </a>
            <a
              href="#format"
              className="hidden text-sm font-medium text-slate-600 transition hover:text-slate-900 sm:inline-block"
            >
              Format Guide
            </a>
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700"
            >
              <Clock className="h-3.5 w-3.5" />
              History
            </button>
          </nav>
        </div>
      </header>

      {/* Hero + Bulk Checker Studio */}
      <main className="flex-1">
        <section
          id="checker"
          className="bg-arch-grid relative overflow-hidden border-b border-slate-200/70 pb-14 pt-10 sm:pb-16 sm:pt-14"
        >
          {/* Subtle interactive 3D geometric lattice */}
          <HeroPrism3D />

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
              {/* Left column: Headline + Bulk Input Card */}
              <div className="lg:col-span-7">
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-white/85 px-3 py-1 text-[11px] font-semibold text-indigo-700 shadow-xs backdrop-blur-sm">
                    <Sparkles className="h-3 w-3" />
                    Built for CAs, lawyers &amp; compliance teams
                  </div>

                  <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
                    Indian CIN &amp; LLPIN,{" "}
                    <span className="bg-gradient-to-r from-indigo-700 via-indigo-500 to-teal-600 bg-clip-text text-transparent">
                      decoded.
                    </span>
                  </h1>

                  <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600">
                    Paste one or thousands of Corporate Identity Numbers or LLPINs below.
                    Get instant validation, exact character-level error pinpointing, and
                    every decoded MCA field.
                  </p>
                </motion.div>

                {/* Bulk Input Card */}
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-6 overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-[0_20px_50px_-24px_rgba(59,76,202,0.22)] backdrop-blur-md"
                >
                  {/* Card Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
                    <span className="text-xs font-semibold text-slate-700">
                      One identifier per line
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handlePasteClipboard}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-white hover:text-indigo-700"
                      >
                        <ClipboardPaste className="h-3.5 w-3.5" />
                        Paste
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-white hover:text-indigo-700"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Upload
                      </button>
                      <input
                        id="identifier-file-upload"
                        name="identifierFile"
                        ref={fileInputRef}
                        type="file"
                        accept=".txt,.csv"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      {inputText && (
                        <button
                          type="button"
                          onClick={() => {
                            setInputText("");
                            setResult(null);
                            setErrorMsg(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Line-numbered Textarea */}
                  <div className="relative flex bg-white">
                    <div
                      aria-hidden="true"
                      className="hidden select-none border-r border-slate-100 bg-slate-50/50 py-3.5 pl-3 pr-2.5 text-right font-mono text-[13px] leading-[1.65] text-slate-300 tabular-nums sm:block"
                      style={{ minWidth: "2.75rem" }}
                    >
                      {Array.from(
                        { length: Math.min(200, Math.max(6, liveStats.rawLineCount)) },
                        (_, i) => (
                          <div key={i}>{i + 1}</div>
                        )
                      )}
                      {liveStats.rawLineCount > 200 && <div>…</div>}
                    </div>
                    <textarea
                      id="identifier-bulk-input"
                      name="identifiers"
                      value={inputText}
                      onChange={(e) => {
                        setInputText(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                          e.preventDefault();
                          runCheck();
                        }
                      }}
                      rows={6}
                      spellCheck={false}
                      autoCapitalize="characters"
                      autoCorrect="off"
                      aria-label="Paste CINs and LLPINs, one per line"
                      placeholder={"L17110MH1973PLC019786\nU62013MH2023PTC411571\nAAA-1234"}
                      className="max-h-[340px] min-h-[164px] w-full resize-y bg-transparent px-4 py-3.5 font-mono text-[13px] leading-[1.65] text-slate-900 placeholder:text-slate-300 focus:outline-none sm:text-[14px]"
                    />
                  </div>

                  {/* Inline Validation Message */}
                  {errorMsg && (
                    <div className="flex items-center gap-2 border-t border-rose-100 bg-rose-50/80 px-4 py-2.5 text-xs font-medium text-rose-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {/* Footer CTA Bar */}
                  <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700 tabular-nums">
                        {formatNumber(liveStats.lines)}
                      </span>{" "}
                      line{liveStats.lines === 1 ? "" : "s"} detected
                      {liveStats.duplicates > 0 && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          {liveStats.duplicates} duplicate{liveStats.duplicates === 1 ? "" : "s"}
                        </span>
                      )}
                      <span className="hidden text-slate-300 md:inline">·</span>
                      <span className="hidden text-[11px] text-slate-400 md:inline">
                        Ctrl + Enter to check
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => runCheck()}
                      disabled={isPending}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-700 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:from-indigo-800 hover:to-indigo-700 active:scale-[0.99] disabled:opacity-70"
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Checking…
                        </>
                      ) : (
                        <>
                          Check Identifiers
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>

                {/* Quick Sample Chips */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">Try a sample:</span>
                  {SAMPLE_PACKS.map((pack) => (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => handleLoadSample(pack.lines)}
                      title={pack.description}
                      className="rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {pack.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Right column: Interactive 3D Anatomy Slab */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="lg:col-span-5 lg:pt-6"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                    Interactive 3D Anatomy
                  </span>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white/90 p-0.5 text-[11px] font-semibold shadow-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewMode("cin")}
                      className={cn(
                        "rounded-md px-2.5 py-1 transition",
                        previewMode === "cin"
                          ? "bg-indigo-600 text-white"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      21-char CIN
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode("llpin")}
                      className={cn(
                        "rounded-md px-2.5 py-1 transition",
                        previewMode === "llpin"
                          ? "bg-teal-600 text-white"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      LLPIN
                    </button>
                  </div>
                </div>

                <AnatomySlab3D
                  key={previewMode}
                  segments={
                    previewMode === "cin" ? HERO_CIN_PREVIEW : HERO_LLPIN_PREVIEW
                  }
                  caption={
                    previewMode === "cin"
                      ? "Example: Reliance Industries Ltd."
                      : "Example: Domestic Indian LLP"
                  }
                />

                {/* Subtle honesty & capabilities strip */}
                <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-xl border border-slate-200/80 bg-white/80 px-2.5 py-2.5 backdrop-blur-sm">
                    <div className="font-display text-sm font-extrabold text-slate-900">
                      43
                    </div>
                    <div className="text-[10px] font-medium text-slate-500">
                      State &amp; legacy codes
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white/80 px-2.5 py-2.5 backdrop-blur-sm">
                    <div className="font-display text-sm font-extrabold text-slate-900">
                      12
                    </div>
                    <div className="text-[10px] font-medium text-slate-500">
                      Company classes
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white/80 px-2.5 py-2.5 backdrop-blur-sm">
                    <div className="font-display text-sm font-extrabold text-slate-900">
                      5,000+
                    </div>
                    <div className="text-[10px] font-medium text-slate-500">
                      Lines per batch
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Results Anchor */}
        <div ref={resultsAnchorRef} className="scroll-mt-20">
          {result && (
            <ResultsWorkspace
              key={result.id ?? result.checkedAt}
              data={result}
              readOnlyBanner={readOnlyBanner}
            />
          )}
        </div>

        {/* Clean Format Guide */}
        <FormatReference />
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="space-y-2">
            <Logo dark showTagline />
            <p className="max-w-lg text-xs leading-relaxed text-slate-400">
              RegiLens validates and decodes the official structure of Indian Corporate
              Identity Numbers (CIN) and LLPINs using Ministry of Corporate Affairs (MCA)
              specifications and NIC-2004/2008 divisions. It does not query live MCA master
              records or verify active / struck-off status.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <a href="#checker" className="hover:text-white">
              Checker
            </a>
            <a href="#format" className="hover:text-white">
              Format Guide
            </a>
            <a href="/api/health" className="hover:text-white">
              API Health
            </a>
            <span className="text-slate-600">© {new Date().getFullYear()} RegiLens</span>
          </div>
        </div>
      </footer>

      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        refreshToken={historyRefresh}
      />
    </div>
  );
}
