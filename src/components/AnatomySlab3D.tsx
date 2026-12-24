"use client";

import { useState, type MouseEvent } from "react";
import { motion } from "framer-motion";
import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { AnatomySegment } from "@/lib/parser";
import { cn } from "@/lib/utils";

const SEGMENT_PALETTE: Record<
  string,
  { bg: string; border: string; text: string; activeShadow: string; pill: string }
> = {
  listing: {
    bg: "bg-indigo-50/90",
    border: "border-indigo-200",
    text: "text-indigo-700",
    activeShadow: "shadow-[0_14px_28px_-8px_rgba(79,70,229,0.38)]",
    pill: "bg-indigo-600 text-white",
  },
  nic: {
    bg: "bg-teal-50/90",
    border: "border-teal-200",
    text: "text-teal-800",
    activeShadow: "shadow-[0_14px_28px_-8px_rgba(13,148,136,0.38)]",
    pill: "bg-teal-600 text-white",
  },
  state: {
    bg: "bg-sky-50/90",
    border: "border-sky-200",
    text: "text-sky-800",
    activeShadow: "shadow-[0_14px_28px_-8px_rgba(2,132,199,0.38)]",
    pill: "bg-sky-600 text-white",
  },
  year: {
    bg: "bg-amber-50/90",
    border: "border-amber-200",
    text: "text-amber-800",
    activeShadow: "shadow-[0_14px_28px_-8px_rgba(217,119,6,0.36)]",
    pill: "bg-amber-600 text-white",
  },
  type: {
    bg: "bg-violet-50/90",
    border: "border-violet-200",
    text: "text-violet-800",
    activeShadow: "shadow-[0_14px_28px_-8px_rgba(109,40,217,0.38)]",
    pill: "bg-violet-600 text-white",
  },
  reg: {
    bg: "bg-slate-100/95",
    border: "border-slate-300",
    text: "text-slate-800",
    activeShadow: "shadow-[0_14px_28px_-8px_rgba(15,23,42,0.24)]",
    pill: "bg-slate-800 text-white",
  },
  prefix: {
    bg: "bg-indigo-50/90",
    border: "border-indigo-200",
    text: "text-indigo-700",
    activeShadow: "shadow-[0_14px_28px_-8px_rgba(79,70,229,0.38)]",
    pill: "bg-indigo-600 text-white",
  },
  hyphen: {
    bg: "bg-slate-100/95",
    border: "border-slate-300",
    text: "text-slate-700",
    activeShadow: "shadow-[0_14px_28px_-8px_rgba(15,23,42,0.2)]",
    pill: "bg-slate-700 text-white",
  },
  serial: {
    bg: "bg-teal-50/90",
    border: "border-teal-200",
    text: "text-teal-800",
    activeShadow: "shadow-[0_14px_28px_-8px_rgba(13,148,136,0.38)]",
    pill: "bg-teal-600 text-white",
  },
};

function getSegmentStyle(seg: AnatomySegment) {
  if (seg.status === "error") {
    return {
      bg: "bg-rose-50",
      border: "border-rose-300",
      text: "text-rose-700",
      activeShadow: "shadow-[0_14px_28px_-8px_rgba(225,29,72,0.38)]",
      pill: "bg-rose-600 text-white",
    };
  }
  if (seg.status === "warning") {
    return {
      bg: "bg-amber-50",
      border: "border-amber-300",
      text: "text-amber-800",
      activeShadow: "shadow-[0_14px_28px_-8px_rgba(217,119,6,0.35)]",
      pill: "bg-amber-600 text-white",
    };
  }
  return (
    SEGMENT_PALETTE[seg.key] ?? {
      bg: "bg-slate-50",
      border: "border-slate-200",
      text: "text-slate-800",
      activeShadow: "shadow-[0_12px_24px_-8px_rgba(15,23,42,0.2)]",
      pill: "bg-slate-800 text-white",
    }
  );
}

interface AnatomySlab3DProps {
  segments: AnatomySegment[];
  caption?: string;
  compact?: boolean;
  defaultActiveKey?: string;
}

export function AnatomySlab3D({
  segments,
  caption,
  compact = false,
  defaultActiveKey,
}: AnatomySlab3DProps) {
  const firstError = segments.find((s) => s.status === "error");
  const initialKey = defaultActiveKey ?? firstError?.key ?? segments[0]?.key ?? "";
  const [activeKey, setActiveKey] = useState<string>(initialKey);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({
    rx: compact ? 0 : 4,
    ry: compact ? 0 : -4,
  });

  const activeSegment =
    segments.find((s) => s.key === activeKey) ?? firstError ?? segments[0];

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    const maxDeg = compact ? 5 : 9;
    setTilt({ rx: -py * maxDeg, ry: px * maxDeg });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: compact ? 0 : 4, ry: compact ? 0 : -4 });
  };

  return (
    <div className="perspective-stage w-full">
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className={cn(
          "preserve-3d relative rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md",
          compact
            ? "p-4 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.16)]"
            : "p-5 shadow-[0_24px_60px_-24px_rgba(59,76,202,0.22),0_1px_0_rgba(255,255,255,0.8)_inset]"
        )}
      >
        {caption && (
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              {caption}
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              Hover or tap a block
            </span>
          </div>
        )}

        {/* Floating 3D segment tiles */}
        <div
          className="preserve-3d flex flex-wrap items-stretch gap-2"
          role="tablist"
          aria-label="Identifier segment anatomy"
        >
          {segments.map((seg) => {
            const style = getSegmentStyle(seg);
            const isActive = activeSegment?.key === seg.key;
            return (
              <motion.button
                key={`${seg.key}-${seg.startIndex}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                onMouseEnter={() => setActiveKey(seg.key)}
                onFocus={() => setActiveKey(seg.key)}
                onClick={() => setActiveKey(seg.key)}
                whileTap={{ scale: 0.97 }}
                style={{
                  transform: isActive ? "translateZ(20px) translateY(-4px)" : "translateZ(4px)",
                  transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease",
                }}
                className={cn(
                  "group relative flex min-w-[44px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
                  style.bg,
                  style.border,
                  style.text,
                  isActive
                    ? cn("ring-2 ring-indigo-500/20", style.activeShadow)
                    : "hover:border-slate-300"
                )}
              >
                <span className="font-mono text-[15px] font-bold tracking-[0.09em] sm:text-[17px]">
                  {seg.value}
                </span>
                <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.06em] opacity-80 whitespace-nowrap">
                  {seg.label}
                </span>
                {seg.status === "error" && (
                  <AlertCircle className="absolute -right-1.5 -top-1.5 h-4 w-4 rounded-full bg-white text-rose-600 shadow-sm" />
                )}
                {seg.status === "warning" && (
                  <AlertTriangle className="absolute -right-1.5 -top-1.5 h-4 w-4 rounded-full bg-white text-amber-500 shadow-sm" />
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Active segment callout card */}
        {activeSegment && (
          <motion.div
            key={`${activeSegment.key}-${activeSegment.value}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            style={{ transform: "translateZ(10px)" }}
            className="mt-4 flex flex-col gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/90 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold",
                    getSegmentStyle(activeSegment).pill
                  )}
                >
                  {activeSegment.positionsLabel}
                </span>
                <span className="text-xs font-semibold text-slate-800">
                  {activeSegment.label}
                </span>
                {activeSegment.status === "valid" && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                )}
              </div>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {activeSegment.decoded}
              </p>
              {activeSegment.detail && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                  {activeSegment.detail}
                </p>
              )}
            </div>
            <div className="shrink-0 font-mono text-xs font-semibold text-slate-500">
              Value:{" "}
              <span className="rounded bg-white px-1.5 py-0.5 text-slate-900 border border-slate-200">
                {activeSegment.value}
              </span>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
