# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

```bash
# Run both frontend (Vite, port 5173) and backend (Express, port 3000) concurrently
npm run dev

# Run individually
npm run dev:frontend   # Vite dev server
npm run dev:backend    # tsx watch on server/index.ts

# Build for production
npm run build

# Lint (zero-warning policy)
npm run lint

# Database utilities
npm run seed                  # Seed the Supabase database
npm run scrape:all            # Run all data scrapers
npm run load-test             # Run the load test script
```

There are no automated tests. Manual scripts in `server/scripts/` serve as integration checks (e.g., `test.ts`, `test_db.ts`), run with `tsx server/scripts/<file>.ts`.

## Environment Variables

Required in `.env` (not committed):
- `VITE_SUPABASE_URL` — Supabase project URL (used by both frontend and backend)
- `VITE_SUPABASE_ANON_KEY` — Supabase anon key (frontend)
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key (backend only)
- `VITE_API_URL` — Backend URL (defaults to `http://localhost:3000/trpc` in dev)
- `VITE_MAPBOX_TOKEN` — Mapbox GL token (frontend map)
- Google AI API key for Gemini (used by `server/services/ai.ts`)

## Architecture Overview

### Full-Stack Structure

**Frontend**: React 18 + Vite SPA (`src/`)
**Backend**: Express server with tRPC (`server/`)
**Database**: Supabase (PostgreSQL + pgvector for RAG)
**Mobile**: Capacitor wrapping the built Vite output (`dist/`) for iOS/Android

The Vite dev server proxies `/api/*` and `/trpc/*` requests to `localhost:3000`. In production, Vercel routes these paths to `server/index.ts` as a serverless function.

### Data Flow

1. **tRPC** (`server/routers/_app.ts`) is the primary API layer, with routers for `politician`, `constituency`, `manifesto`, and `election`. The frontend accesses these via the typed `trpc` client in `src/lib/trpc.ts`.
2. **REST endpoints** on the Express server handle AI streaming: `/api/chat`, `/api/ai/problem-mapper`, `/api/ai/politician-summary`.
3. **AI/RAG**: `server/services/ai.ts` uses `@ai-sdk/google` (Gemini) with pgvector semantic search against a `documents` table in Supabase for grounded answers.
4. **Global state**: Zustand store (`src/store/app.store.ts`) persists user preferences (pincode, theme, language) to `localStorage` under the key `jagruta-store`.

### Frontend Structure

- `src/router.tsx` — All routes; lazy-loaded pages wrapped in `<AppShell>`
- `src/components/layout/AppShell.tsx` — Root layout: `<TopNav>` + `<Outlet>` + `<TabBar>`
- `src/lib/auth.tsx` — Supabase auth context (`useAuth` hook), exposes `signIn`, `signUp`, `signOut`
- `src/lib/i18n.ts` — i18next setup with inline translations for `en`, `kn` (Kannada), `hi` (Hindi)

### Design System

CSS custom properties define all design tokens, applied via Tailwind. Key token namespaces:
- `bg-{void,base,depth}` — background layers
- `glass-{1,2,3,hover,border}` — glassmorphism surfaces
- `green-{core,dim}` — primary brand color
- `status-{good,warn,bad}` — traffic-light indicators
- `party-{bjp,inc,jds,ind}` — party brand colors

Dark/light mode is toggled by adding a `dark` or `light` class to `<html>`, managed via `useAppStore().theme`.

### Database Schema

Core tables (all in Supabase): `constituencies`, `politicians`, `affidavits`, `criminal_cases`, `attendance_records`, `bills_voted`, `manifesto_promises`, `candidates`, `election_results`, `documents` (pgvector for RAG).

Data is populated by scrapers in `server/scripts/scrapers/` targeting sources like MyNeta, ECI, PRS Legislative, and Wikipedia.

### Path Alias

`@/` resolves to `src/` (configured in `vite.config.ts` and `tsconfig.json`).
