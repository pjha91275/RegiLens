import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  showTagline?: boolean;
  dark?: boolean;
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-8 w-8 shrink-0", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="regilens-mark-bg"
          x1="6"
          y1="6"
          x2="58"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#3730A3" />
          <stop offset="55%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient
          id="regilens-mark-core"
          x1="16"
          y1="16"
          x2="48"
          y2="48"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CCFBF1" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#regilens-mark-bg)" />
      <path
        d="M19 25V19H25"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.92"
      />
      <path
        d="M39 19H45V25"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.92"
      />
      <path
        d="M45 39V45H39"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.92"
      />
      <path
        d="M25 45H19V39"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.92"
      />
      <rect
        x="24"
        y="24"
        width="16"
        height="16"
        rx="4"
        transform="rotate(45 32 32)"
        fill="url(#regilens-mark-core)"
      />
      <circle cx="32" cy="32" r="3.5" fill="#3730A3" />
    </svg>
  );
}

export function Logo({ className, showTagline = false, dark = false }: LogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="h-9 w-9 shadow-sm shadow-indigo-500/20 rounded-[10px]" />
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[19px] font-extrabold tracking-tight",
            dark ? "text-white" : "text-slate-900"
          )}
        >
          Regi<span className={dark ? "text-teal-300" : "text-indigo-600"}>Lens</span>
        </span>
        {showTagline && (
          <span
            className={cn(
              "mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em]",
              dark ? "text-slate-400" : "text-slate-500"
            )}
          >
            CIN &amp; LLPIN Checker
          </span>
        )}
      </div>
    </div>
  );
}
