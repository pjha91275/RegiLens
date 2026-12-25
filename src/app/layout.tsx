import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"
  ),
  title: {
    default: "RegiLens — Indian CIN & LLPIN Checker",
    template: "%s | RegiLens",
  },
  description:
    "Paste one or thousands of Indian Corporate Identity Numbers (CIN) or LLPINs to validate format, pinpoint exact character-level errors, and decode state, listing status, year, company type, and NIC industry.",
  applicationName: "RegiLens",
  keywords: [
    "CIN checker",
    "LLPIN checker",
    "Indian company CIN decoder",
    "MCA CIN format validator",
    "bulk CIN validator",
    "RegiLens",
  ],
  openGraph: {
    title: "RegiLens — Indian CIN & LLPIN Checker",
    description:
      "Instant bulk validation, exact error pinpointing, and 3D character-by-character decoding for Indian CINs & LLPINs.",
    type: "website",
    siteName: "RegiLens",
  },
  twitter: {
    card: "summary_large_image",
    title: "RegiLens — Indian CIN & LLPIN Checker",
    description:
      "Validate and decode Indian 21-character CINs and LLPINs in bulk with exact error pinpointing.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#3B4CCA",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-screen font-sans antialiased text-slate-900 bg-[#f6f8fc] selection:bg-indigo-100 selection:text-indigo-900">
        {children}
      </body>
    </html>
  );
}
