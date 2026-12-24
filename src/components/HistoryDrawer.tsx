"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Clock,
  Database,
  ExternalLink,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import type { CheckHistoryItem } from "@/lib/history-store";
import { formatRelativeTime } from "@/lib/utils";

interface HistoryDrawerProps {
  open: boolean;
  onClose: () => void;
  refreshToken: number;
}

export function HistoryDrawer({ open, onClose, refreshToken }: HistoryDrawerProps) {
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [items, setItems] = useState<CheckHistoryItem[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    fetch("/api/history?limit=20")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setConnected(Boolean(data.connected));
        setItems(Array.isArray(data.items) ? data.items : []);
      })
      .catch(() => {
        if (!cancelled) {
          setConnected(false);
          setItems([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, refreshToken]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/history/${id}`, { method: "DELETE" });
      if (res.ok) {
        setItems((prev) => prev.filter((item) => item.id !== id));
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 36 }}
            aria-label="Recent check history"
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900">
                    Recent Checks
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Saved in MongoDB Atlas (30-day TTL)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close history"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                  <p className="mt-2.5 text-xs font-medium">Loading saved checks…</p>
                </div>
              ) : connected === false ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm border border-slate-200">
                    <Database className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">
                    Database optional in local mode
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    The CIN &amp; LLPIN checker works at 100% without a database. Set{" "}
                    <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-indigo-700 border border-slate-200">
                      MONGODB_URI
                    </code>{" "}
                    in <code className="font-mono text-[11px]">.env.local</code> or Vercel
                    environment variables to persist history and unlock shareable check links.
                  </p>
                </div>
              ) : items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                  <p className="text-sm font-medium text-slate-700">No saved checks yet</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Run a check on the main page and it will appear here with a shareable link.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-indigo-200 hover:shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs font-semibold text-slate-900">
                            {item.label}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {formatRelativeTime(item.createdAt)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={deletingId === item.id}
                          className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          aria-label="Delete saved check"
                        >
                          {deletingId === item.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700 border border-emerald-100">
                          {item.summary.validCount} valid
                        </span>
                        {item.summary.invalidCount > 0 && (
                          <span className="rounded-md bg-rose-50 px-2 py-0.5 text-rose-700 border border-rose-100">
                            {item.summary.invalidCount} invalid
                          </span>
                        )}
                        {item.summary.llpCount > 0 && (
                          <span className="rounded-md bg-teal-50 px-2 py-0.5 text-teal-700 border border-teal-100">
                            {item.summary.llpCount} LLP
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                        <span className="text-[11px] text-slate-500">
                          {item.summary.totalLines} line{item.summary.totalLines === 1 ? "" : "s"}
                        </span>
                        <Link
                          href={`/check/${item.id}`}
                          onClick={onClose}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                        >
                          Open report <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
