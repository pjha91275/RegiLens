# RegiLens — Indian CIN & LLPIN Checker

A focused, fast, editorial-grade bulk validator and decoder for Indian **Corporate Identity Numbers (CIN)** and **Limited Liability Partnership Identification Numbers (LLPIN)** — built for Chartered Accountants, lawyers, compliance teams, and founders.

---

## Features

- **Bulk validation (up to 5,000 lines per batch)** with live line counter, duplicate detection, file upload (`.txt` / `.csv`), clipboard paste, and `Ctrl+Enter` shortcut.
- **Exact character-level error pinpointing** — never stops at the first error; identifies *every* invalid segment with 1-based positions (e.g., `Chars 7–8`), found vs expected values, and smart suggestions (`PVT` → `PTC`, `PUB` → `PLC`, missing hyphen `AAA1234` → `AAA-1234`).
- **Complete MCA decoding**:
  - Entity type (`Company` or `LLP`)
  - Listing status (`Listed`, `Unlisted`, or `N/A` for LLP)
  - State / UT & ROC jurisdiction (including legacy & alternate codes: `OR`/`OD`, `UR`/`UT`/`UK`, `TG`/`TS`, `CT`/`CG`, `PN`, `DD`/`DN`, `LA`/`JK`)
  - Year of incorporation & Companies Act era (`1850`–present)
  - All 12 Company Type codes (`PTC`, `PLC`, `OPC`, `GOI`, `SGC`, `FTC`, `FLC`, `NPL`, `ULL`, `ULT`, `GAP`, `GAT`)
  - **NIC-2004 vs NIC-2008 aware industry divisions** (e.g., `17` = Textiles for pre-2023 Reliance `L17110MH1973PLC019786`, Paper in NIC-2008)
  - 6-digit ROC registration serial number
- **Domain consistency & wrong-ID detection**:
  - Flags impossible/unusual combinations such as `L + OPC`, `L + PTC`, `OPC` incorporated before 2014, `TS` before 2014, `LA` before 2019, and `000000` / `0000` serials.
  - Detects accidental pastes of **PAN**, **GSTIN**, **DIN**, and **FCRN/FLLPIN**.
- **Interactive 3D visuals**:
  - Lightweight pure-Canvas 3D wireframe prism lattice in the hero (pointer parallax, respects `prefers-reduced-motion`).
  - Perspective-tilted **3D Segment Anatomy Slab** both in the hero preview and inside every expandable row/card.
- **Built for real workflows**:
  - Clickable KPI summary strip, animated filter pills, live search, deduplicate toggle, CSV export, copy valid IDs, and pagination (50/page).
  - Fully responsive: sortable/expandable table on desktop and clean card stack on mobile.
- **Next.js full-stack architecture**:
  - **Server Action** (`src/app/actions/check-actions.ts`)
  - **REST API Routes** (`POST /api/check`, `GET /api/history`, `DELETE /api/history/[id]`, `GET /api/health`)
  - **MongoDB Atlas** persistence (`src/lib/mongodb.ts`, `src/lib/history-store.ts`) for recent check history & shareable permalinks (`/check/[id]`) with automatic 30-day TTL. Gracefully degrades if `MONGODB_URI` is not configured.

> **Honest Scope:** RegiLens validates and decodes the official MCA format/structure of CINs and LLPINs. It does not query live MCA master data or confirm active/struck-off status.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Backend:** Next.js Server Actions & API Routes (Node.js runtime) with Zod validation
- **Database:** MongoDB Atlas (`mongodb` official driver, graceful fallback when unset)
- **Deployment:** Vercel

---

## Local Setup

```bash
npm install
cp .env.example .env.local   # optional: add your MongoDB Atlas MONGODB_URI
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Optional | MongoDB Atlas connection string (`mongodb+srv://...`). Enables saved history & `/check/[id]` share links. |
| `MONGODB_DB_NAME` | Optional | Database name (defaults to `regilens`). |

---

## Verification & Quality Checks

```bash
npm run typecheck      # TypeScript strict check
npm run lint           # ESLint (next/core-web-vitals)
npm run test:parser    # Comprehensive CIN/LLPIN edge-case test suite + 5,000-line perf test
npm run build          # Production build
```

---

## API Endpoints

- `POST /api/check` — Body: `{ "input": "L17110MH1973PLC019786\nAAA-1234", "persist": false }`
- `GET /api/history?limit=15` — Returns recent saved checks (when MongoDB Atlas is connected)
- `GET /api/history/[id]` / `DELETE /api/history/[id]` — Fetch or delete a saved batch
- `GET /api/health` — Returns service and MongoDB Atlas connectivity status

---

## Deploying to Vercel

1. Push this repository to GitHub (public).
2. Import the repo into [Vercel](https://vercel.com/new).
3. Add `MONGODB_URI` and `MONGODB_DB_NAME` in **Project Settings → Environment Variables** (if using MongoDB Atlas).
4. Click **Deploy**. Every push to `main` redeploys automatically.
