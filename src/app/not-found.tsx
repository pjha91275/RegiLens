import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="bg-arch-grid flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <Logo />
      <h1 className="mt-8 font-display text-3xl font-extrabold tracking-tight text-slate-900">
        Report not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        This saved check may have expired (30-day retention) or the link might be
        incorrect. You can run a fresh CIN or LLPIN check anytime.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to RegiLens
      </Link>
    </div>
  );
}
