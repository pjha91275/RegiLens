"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { MCA_COMPANY_TYPES, MCA_STATE_CODES } from "@/lib/mca-data";
import { cn } from "@/lib/utils";

export function FormatReference() {
  const [stateSearch, setStateSearch] = useState("");
  const [tab, setTab] = useState<"types" | "states">("types");

  const statesList = useMemo(() => {
    const q = stateSearch.trim().toLowerCase();
    return Object.values(MCA_STATE_CODES)
      .filter((s) => {
        if (!q) return true;
        return (
          s.code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.roc.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [stateSearch]);

  const typesList = Object.values(MCA_COMPANY_TYPES);

  return (
    <section
      id="format"
      className="mx-auto mt-20 w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
    >
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-indigo-600">
            Format Reference
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            How Indian company &amp; LLP numbers work
          </h2>
        </div>
        <p className="max-w-md text-sm text-slate-600">
          Every CIN encodes six official fields in 21 characters. LLPINs use a simpler
          sequential format (7 alphanumeric characters plus a hyphen).
        </p>
      </div>

      {/* Side-by-side Structure Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-8">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Corporate Identity Number (CIN)
            </h3>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
              21 chars · no hyphens
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { pos: "1", sample: "L", name: "Listing", desc: "L = Listed, U = Unlisted", tone: "border-indigo-200 bg-indigo-50/70 text-indigo-800" },
              { pos: "2–6", sample: "17110", name: "Industry", desc: "5-digit NIC code", tone: "border-teal-200 bg-teal-50/70 text-teal-800" },
              { pos: "7–8", sample: "MH", name: "State / ROC", desc: "2-letter jurisdiction", tone: "border-sky-200 bg-sky-50/70 text-sky-800" },
              { pos: "9–12", sample: "1973", name: "Year", desc: "Incorporation year", tone: "border-amber-200 bg-amber-50/70 text-amber-800" },
              { pos: "13–15", sample: "PLC", name: "Type", desc: "Entity ownership", tone: "border-violet-200 bg-violet-50/70 text-violet-800" },
              { pos: "16–21", sample: "019786", name: "ROC No.", desc: "6-digit serial", tone: "border-slate-200 bg-slate-100/80 text-slate-800" },
            ].map((s) => (
              <div
                key={s.pos}
                className={cn("rounded-xl border p-3 text-center", s.tone)}
              >
                <div className="font-mono text-[10px] font-semibold opacity-70">
                  Pos {s.pos}
                </div>
                <div className="mt-1 font-mono text-base font-extrabold tracking-wider">
                  {s.sample}
                </div>
                <div className="mt-1 text-xs font-bold">{s.name}</div>
                <div className="mt-0.5 text-[10px] opacity-80">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-slate-900">
              LLP Identification Number
            </h3>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-teal-700">
              AAA-1234
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-center text-indigo-800">
              <div className="font-mono text-[10px] font-semibold opacity-70">1–3</div>
              <div className="mt-1 font-mono text-base font-extrabold">AAA</div>
              <div className="mt-1 text-xs font-bold">Series</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-100/80 p-3 text-center text-slate-800">
              <div className="font-mono text-[10px] font-semibold opacity-70">4</div>
              <div className="mt-1 font-mono text-base font-extrabold">-</div>
              <div className="mt-1 text-xs font-bold">Hyphen</div>
            </div>
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-center text-teal-800">
              <div className="font-mono text-[10px] font-semibold opacity-70">5–8</div>
              <div className="mt-1 font-mono text-base font-extrabold">1234</div>
              <div className="mt-1 text-xs font-bold">Serial</div>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Unlike CINs, LLPINs do not encode listing status, state, year, or industry.
            LLPs cannot be listed on Indian stock exchanges.
          </p>
        </div>
      </div>

      {/* Tabbed Lookup Tables */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200/80 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab("types")}
              className={cn(
                "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition",
                tab === "types"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              Company Types ({typesList.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("states")}
              className={cn(
                "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition",
                tab === "states"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              State &amp; ROC Codes ({Object.keys(MCA_STATE_CODES).length})
            </button>
          </div>

          {tab === "states" && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                id="format-state-search"
                name="stateSearch"
                type="search"
                value={stateSearch}
                onChange={(e) => setStateSearch(e.target.value)}
                placeholder="Search state or code…"
                aria-label="Search state or ROC code"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-56"
              />
            </div>
          )}
        </div>

        <div className="p-5">
          {tab === "types" ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {typesList.map((type) => (
                <div
                  key={type.code}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 transition hover:border-indigo-200 hover:bg-white"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-violet-100 px-2 py-0.5 font-mono text-xs font-bold text-violet-800">
                      {type.code}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">
                      {type.category}
                    </span>
                  </div>
                  <h4 className="mt-2 text-xs font-bold text-slate-900">
                    {type.label}
                  </h4>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    {type.description}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {statesList.map((state) => (
                <div
                  key={state.code}
                  className={cn(
                    "flex items-start justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs",
                    state.status === "legacy"
                      ? "border-amber-200 bg-amber-50/50"
                      : state.status === "sub-roc"
                      ? "border-sky-200 bg-sky-50/50"
                      : "border-slate-200/80 bg-slate-50/50"
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-slate-900">
                        {state.code}
                      </span>
                      {state.status !== "active" && (
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wider",
                            state.status === "legacy"
                              ? "bg-amber-200/70 text-amber-900"
                              : "bg-sky-200/70 text-sky-900"
                          )}
                        >
                          {state.status}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate font-medium text-slate-700">
                      {state.name}
                    </p>
                    <p className="truncate text-[10px] text-slate-400">
                      {state.roc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
