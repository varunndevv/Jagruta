# AUDIT.md — Jagruta Civic Engagement Platform

> Read-only audit. No source files were modified.

---

## 1. Overview

### Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript, Vite 5 |
| Navigation | React Router v6 (browser router) |
| State | Zustand 4 (persisted to localStorage) |
| Server state | TanStack Query v5 + tRPC v11 (RC) |
| Backend | Node.js, Express 4 |
| Database | Supabase (PostgreSQL + pgvector) |
| AI | @ai-sdk/google (Gemini), LangChain RAG |
| Maps | Mapbox GL via react-map-gl |
| Charts | Recharts |
| Animation | Framer Motion 11 |
| i18n | i18next (English / Kannada / Hindi) |
| Mobile | Capacitor 8 (iOS + Android) |
| Styling | Tailwind CSS 3 + CSS custom properties |
| Package mgr | npm |

### Architecture Summary (12 lines)

Entry point: `src/main.tsx` → `<App>` wraps tRPC + QueryClient + AuthProvider + RouterProvider.
Layout shell: `AppShell` renders `<TopNav>` / `<main>` (Outlet) / `<TabBar>` for all 11 routes.
Pages are lazy-loaded via `React.lazy` / `<Suspense>`.
Global state: Zustand store (`jagruta-store`) persists pincode, theme, language, Mapbox usage.
Backend: Express server at port 3000 mounts tRPC at `/trpc` and three REST streaming endpoints at `/api/chat`, `/api/ai/problem-mapper`, `/api/ai/politician-summary`.
tRPC routers: `politician` · `constituency` · `manifesto` · `election`.
AI: Gemini via Vercel AI SDK; RAG with pgvector `match_documents` RPC.
Auth: Supabase auth wrapped in a React context (`AuthProvider`), modal-based sign-in/sign-up.
Deployment: Vercel — static frontend build + serverless Express function.
Mobile: Capacitor wraps the Vite `dist/` output for iOS/Android native shells.

### Overall Health Score: **4 / 10**

There are multiple broken navigation routes, widespread hardcoded/mock data presented as real, a likely-invalid AI model name that would crash all AI features, unauthenticated mutation endpoints, and a 1.7 MB unminified MapPage chunk. The design system and component structure are genuinely good, and the build succeeds; the problems are almost entirely in the data layer and feature completeness.

---

## 2. Automated Check Results

| Check | Command | Result |
|---|---|---|
| Install | `npm install` | Not re-run; `node_modules` present |
| **TypeScript** | `tsc` (via `npm run build`) | ✅ **PASS** — zero type errors |
| **Production build** | `vite build` | ✅ **PASS with 2 warnings** — builds successfully |
| Bundle size | — | ⚠️ main bundle 843 KB (254 KB gz), MapPage 1.73 MB (480 KB gz) |
| **ESLint** | `npm run lint` | ❌ **FAIL** — 50+ errors (zero-warning policy) |
| Unit tests | — | None exist |
| Format check | — | No formatter configured (Prettier absent) |

### ESLint failure categories

| Category | Count | Root cause |
|---|---|---|
| `react-refresh/only-export-components` | ~18 | Plugin applied to `server/` files — scope misconfiguration |
| `@typescript-eslint/no-explicit-any` | ~15 | Widespread `any` usage in routers and services |
| `@typescript-eslint/no-unused-vars` | ~10 | Dead variables in routers and scripts |
| `no-empty` | 4 | Silent catch blocks |
| `prefer-const` | 4 | `let` where `const` suffices |
| `@typescript-eslint/ban-ts-comment` | 3 | `@ts-ignore` instead of `@ts-expect-error` |

---

## 3. Findings Table

### Bugs (B)

| ID | Sev | File : Line | What is wrong | Why it matters | Proposed fix |
|---|---|---|---|---|---|
| **B1** | Critical | `src/pages/HomePage.tsx:159` | `navigate('/constituency/${targetId}')` — the route `/constituency/:id` does not exist in the router | "Download Constituency Report Card" button is a dead link; navigation silently fails | Change to `navigate('/report/${targetId}')` |
| **B2** | Critical | `server/services/ai.ts:9` | `AI_MODEL = 'gemini-3.1-flash-lite'` is not a valid Gemini model name | Every AI endpoint (`/api/chat`, `/api/ai/problem-mapper`, `/api/ai/politician-summary`) throws at runtime | Change to a valid model e.g. `'gemini-2.0-flash-lite'` or `'gemini-1.5-flash-8b'` |
| **B3** | High | `server/routers/manifesto.ts:32–51` | `updatePromiseStatus` mutation has no authentication or authorization guard | Any unauthenticated caller can modify promise statuses in the production database | Add an auth check; verify the caller's JWT before allowing writes |
| **B4** | High | `server/index.ts:14` | `app.use(cors())` — no origin restriction | Any website can make cross-origin requests to the API, defeating CSRF protection | Restrict origins: `cors({ origin: process.env.ALLOWED_ORIGINS?.split(',') })` |
| **B5** | High | `vercel.json:25–27` | `"src": "/(.*)", "dest": "$1"` does not serve `index.html` for SPA routes | Refreshing the browser or following a deep link on any non-root route (e.g. `/map`, `/politician/:id`) returns a 404 in production | Change `dest` to `"/index.html"` |
| **B6** | High | `src/pages/MapPage.tsx:71–75` | `handleGeolocate` hardcodes `setPincode('560001')` as a TODO stub | Clicking "Detect Location" on the map always sets the pincode to 560001 regardless of the user's actual location | Implement actual reverse-geocoding or remove the stub |
| **B7** | High | `server/routers/constituency.ts:188` | `promises.filter(p => p.status === 'FULFILLED')` uses uppercase; schema defines status as lowercase `'fulfilled'` | `completedCount` is always 0, so every constituency's Report Card grade is permanently wrong | Change to `'fulfilled'` (lowercase) |
| **B8** | High | `src/pages/HomePage.tsx:84` | `setTimeout(() => handleSubmit(), 0)` after `setInputValue` / `setCoords` | `handleSubmit` closes over the old `inputValue` before state flushes; location-based submit silently does nothing if the input was previously empty | Refactor: pass the geocoded address directly to submit, or use a `useEffect` on a submitted-trigger state |
| **B9** | High | `server/services/ai.ts:151–155` | `p?.constituency_name` — `politicians` table has no `constituency_name` column; field is `constituency_id` | AI politician summary prompt interpolates `undefined`, producing malformed output | Query the `constituencies` table or use `p?.constituency` if that field exists |
| **B10** | Medium | `server/routers/politician.ts:214` | `const totalPriority = Object.values(input.priorities).reduce(...)` — variable computed but never used in scoring | Voting guide scoring is therefore incomplete; the priority weighting has no effect | Either use `totalPriority` to normalize scores or remove the dead code |
| **B11** | Medium | `server/routers/politician.ts:222` | `att.days_present / att.days_total` with no guard on `days_total === 0` | Division by zero produces `NaN`/`Infinity`, corrupting score calculation | Add `if (att && att.days_total > 0)` guard |
| **B12** | Medium | `server/routers/constituency.ts:140` | `const { data: constituency }` — variable assigned and immediately unused | Dead query adding latency; `constituency` data is never incorporated into the response | Remove the query or use the data |
| **B13** | Medium | `src/pages/ProblemMapperPage.tsx:149` | "Describe Another Issue" clears `input` and `responsiblePoliticianId` but does not clear the `messages` array from `useChat` | Old AI response remains visible; the right panel still shows the previous analysis | Add a `setMessages([])` call; `useChat` exposes `setMessages` |
| **B14** | Medium | `src/pages/PoliticianPage.tsx:181` | `count={politician.questionsAsked?.length \|\| 142}` — 142 is a hardcoded fallback | Politicians with 0 questions asked display "142", falsely inflating their records | Show `0` or `'N/A'` instead of a fake default |
| **B15** | Medium | `src/pages/MapPage.tsx:37–42` | `useEffect` with empty deps `[]` calling store actions; in React StrictMode effects run twice in development | Mapbox usage counter increments by 2 per dev page visit, corrupting the usage limit guard | Add `if (!alreadyMounted)` guard or use a ref-based once-flag |
| **B16** | Medium | `src/store/app.store.ts:88–98` | `hasSeenSplash` is not in the `partialize` list | Splash screen shows on every hard reload because `hasSeenSplash` is never persisted | Add `hasSeenSplash` to the `partialize` return object |
| **B17** | Low | `server/routers/politician.ts:98` | `catch(e) {}` — silent swallow of GeoJSON parse error | Map markers silently show wrong coordinates with no log | At minimum `console.error(e)` |
| **B18** | Low | `server/routers/constituency.ts:59` | `catch (e) {}` — same pattern | Point-in-polygon failures are invisible | Same: log the error |

---

### Functionality (F)

| ID | Sev | File : Line | What is wrong | Why it matters | Proposed fix |
|---|---|---|---|---|---|
| **F1** | High | `src/pages/ElectionResultsPage.tsx:86` | `"Sarvagnanagar Assembly Constituency"` is hardcoded regardless of the loaded constituency | Users in other constituencies see wrong name on a data-rich page | Display constituency name from the API response or Zustand store |
| **F2** | High | `src/pages/ReportCardPage.tsx:19,49–54,74,131,140` | `constituencyId` defaults to `'c1'`; `mockNeighbors` hardcoded; name "Sarvagnanagar" hardcoded; infrastructure grade "B+" and "82%" hardcoded | Report Card is functionally a static mock — the grade section shows real data but metrics around it are fabricated | Replace hardcoded values with API data; derive neighbors from a real query |
| **F3** | High | `src/pages/ManifestoPage.tsx:46–49` | `partyScores` (BJP 120/45/30/15, INC 95/60/45/20) are hardcoded mock data | Party fulfillment percentages are always wrong regardless of DB state | Compute from actual manifesto promise records returned by the API |
| **F4** | High | `server/routers/constituency.ts:193` | `overallScore = infraScore*0.4 + attendance*0.15 + 70*0.45` — 45% of score is a hardcoded constant | Grades are systematically wrong; the comment says "Adding dummy values" | Replace the constant with real computed metrics (turnout, scheme data) |
| **F5** | High | `server/routers/constituency.ts:46` | Fetches ALL constituencies into server memory for JS-side point-in-polygon | Will OOM/timeout with a large constituency dataset; O(n) for every pincode search | Use PostGIS `ST_Contains` or add indexed bbox pre-filter in Supabase |
| **F6** | High | `server/routers/politician.ts:195–203` | `getRankedCandidates` fetches ALL politicians + ALL attendance + ALL affidavits in separate unfiltered queries | O(n) × 3 queries on every voting guide completion; will degrade severely at scale | Filter by constituency/pincode before fetching; use JOINs |
| **F7** | Medium | `src/pages/PoliticianPage.tsx:118–120` | "Add to Compare" button has no `onClick` handler | Core feature CTA does nothing on tap | Wire to `setComparePoliticians` from the Zustand store |
| **F8** | Medium | `src/pages/PoliticianPage.tsx:122–124` | "Share Profile" button has no `onClick` handler | Secondary CTA is dead | Implement Web Share API with `navigator.share()` fallback to clipboard |
| **F9** | Medium | `src/pages/ElectionResultsPage.tsx:149–151` | "Export CSV" button has no `onClick` handler | Broken affordance; misleads users | Implement CSV generation or remove the button |
| **F10** | Medium | `src/pages/ReportCardPage.tsx:115–117` | "Compare Others" button has no `onClick` handler | Dead CTA | Navigate to `/compare` or implement comparison flow |
| **F11** | Medium | `src/pages/ReportCardPage.tsx:193–195` | "View All" newsfeed button has no `onClick` handler | Dead CTA | Implement or remove |
| **F12** | Medium | `src/pages/ManifestoPage.tsx:140` | "Clear All" filter button has no `onClick` handler | Filter panel has a visible control that does nothing | Add `onClick={() => { setSelectedParties([]); setSelectedCategories([]); }}` |
| **F13** | Medium | `src/pages/VotingGuidePage.tsx:179–189` | No empty state when `matchedCandidates` is empty or undefined | After completing the guide, if no candidates match the user sees a blank page | Add an empty state card |
| **F14** | Medium | `src/pages/ProblemMapperPage.tsx:76` | Textarea shows "max 300 chars" but has no `maxLength` attribute | Unlimited user input increases AI token costs and latency; possible prompt injection surface | Add `maxLength={300}` to the textarea |
| **F15** | Medium | `server/services/ai.ts:66–68` | Nil UUIDs (`00000000-0000-0000-0000-000000000000`) used as fallback politician IDs | If geocoding fails, the AI is told to cite nil-UUID politicians that don't exist in the DB; `getFullProfile` query fires with a nil UUID and returns nothing | Use `null` and handle the no-result case gracefully |
| **F16** | Low | `src/pages/CalendarPage.tsx` | Built but not in the main tab bar; only accessible from `/more` menu | Reduces discoverability of time-sensitive election information | Consider adding to the main nav or surfacing upcoming events on the Home page |

---

### UI/UX (U)

| ID | Sev | File : Line | What is wrong | Why it matters | Proposed fix |
|---|---|---|---|---|---|
| **U1** | High | `index.html:6` | `user-scalable=no` / `maximum-scale=1.0` | Violates WCAG 1.4.4 — users with low vision cannot zoom; rejected by App Store guidelines | Remove `maximum-scale` and `user-scalable=no` |
| **U2** | High | `src/components/ui/TubelightNavbar.tsx:48`, `src/pages/PoliticianPage.tsx:142–147` | Tab items use `px-3 py-1.5` (~32–36 px height); sub-nav buttons use `py-3 text-[10px]` (~40 px) | Below the iOS 44 pt / Android 48 dp minimum tap target | Increase padding to reach 44 px; consider `min-h-[44px]` |
| **U3** | High | Multiple files | `text-[9px]`, `text-[10px]`, `text-[11px]` used for tab labels, metadata, badges | WCAG AA requires 12 px minimum; 9 px is unreadable on many screens | Raise minimum text size to 12 px (`text-xs`) |
| **U4** | Medium | `src/components/layout/AuthModal.tsx:52–55` | Close `X` button is `p-2` with an 18 px icon — effective tap area ~34 px | Below 44 pt minimum; difficult to dismiss on mobile | Increase to `p-3` or add a minimum `w-11 h-11` size |
| **U5** | Medium | `src/pages/MapPage.tsx:142–146` | Party legend colors (BJP orange, INC green, JD(S) red) are conveyed by color only; no text key on the map | Fails WCAG 1.4.1; color-blind users cannot distinguish boundaries | Add a visible legend with text labels alongside color swatches |
| **U6** | Medium | `src/pages/ReportCardPage.tsx:26` | `alert('Report card link copied to clipboard!')` | Blocking native browser dialog; inconsistent with app design; blocked in some WebViews | Replace with an in-app toast/snackbar |
| **U7** | Medium | `index.html:6` | No `viewport-fit=cover` meta tag | Fixed bottom nav (`bottom-4`) overlaps the iOS home indicator on notched iPhones; content clips under Dynamic Island | Add `viewport-fit=cover`; apply `pb-safe` / `env(safe-area-inset-bottom)` to the tab bar |
| **U8** | Medium | Multiple pages | Framer Motion animations have no `prefers-reduced-motion` guard | Users who have enabled reduced motion (vestibular disorders) still see full animations | Wrap animation props with `useReducedMotion()` from Framer Motion |
| **U9** | Medium | `src/pages/ElectionResultsPage.tsx:120` | Voter turnout displays `{activeResult?.turnout \|\| '68.4'}%` — hardcoded fallback | 68.4% will show when no data is loaded, misleading users | Show a skeleton or `—` when data is absent |
| **U10** | Medium | `src/pages/MapPage.tsx:44–47` | No loading state for politician markers — map renders empty during data fetch | Users see a blank map with no indication that data is loading | Add a floating skeleton/spinner overlay while `isLoading === true` |
| **U11** | Medium | `src/pages/PoliticianPage.tsx:109` | Politician name at `text-5xl md:text-6xl` has no `break-words` or `line-clamp` | Long Kannada names or multi-word names wrap awkwardly on 320 px screens | Add `break-words` or `hyphens-auto` |
| **U12** | Low | `src/styles/globals.css:63–64` | `--font-display` and `--font-body` both set to `'Tenor Sans'` | No typographic hierarchy between display and body text; five Google fonts load on boot for this benefit | Assign distinct fonts or remove redundant font loads |
| **U13** | Low | `index.html:5` | Vite default favicon (`/vite.svg`) is used | App appears unbranded in browser tabs, home screen, and task switcher | Replace with a Jagruta-branded favicon/PWA icon set |
| **U14** | Low | `src/components/ui/TubelightNavbar.tsx:69` | `bg-green-deep` Tailwind class is used but not defined in `tailwind.config.js` | Class silently has no effect; active tab background missing | Add `'green-deep': 'var(--green-deep)'` to the Tailwind colors config |
| **U15** | Low | `src/components/ui/SaveButton.tsx:59,64,69` | Idle/saving/saved background colors use hardcoded `rgb()` literals instead of CSS variables | Breaks in light mode; colors don't respond to theme changes | Replace with `var(--bg-surface)`, `var(--status-good)`, etc. |
| **U16** | Low | `tailwind.config.js:65–66` | `'flip'` animation key defined twice | Duplicate key; second declaration silently overrides the first | Remove the duplicate |

---

## 4. Top 10 Priorities (Impact vs. Effort)

| # | ID | Finding | Why top priority |
|---|---|---|---|
| 1 | B2 | Invalid Gemini model name `gemini-3.1-flash-lite` | All three AI features (Chat, Problem Mapper, Politician Summary) crash at runtime — the app's core differentiator is broken |
| 2 | B1 | `navigate('/constituency/:id')` dead route | "Download Report Card" CTA on the main landing page leads nowhere |
| 3 | B5 | Vercel SPA routing misconfiguration | Every deep link or page refresh in production returns a 404 — the app is unfunctional for users sharing links |
| 4 | B7 | `'FULFILLED'` case mismatch in Report Card scoring | Every constituency grade is permanently wrong; `completedCount` is always 0 |
| 5 | F3/F4 | Hardcoded mock party scores and Report Card data | Core accountability screens show fabricated numbers presented as real data |
| 6 | B3 | Unauthenticated `updatePromiseStatus` mutation | Anyone can corrupt the promise database via a direct API call |
| 7 | B4 | Wildcard CORS | API is fully open to cross-origin access from any website |
| 8 | F5/F6 | Full-table scans for constituency search and voting guide | These will time out or OOM under real data volumes |
| 9 | U1/U3 | `user-scalable=no` + sub-12px text | WCAG violations; App Store will reject Capacitor build |
| 10 | B8/B6 | Stale closure on location submit + hardcoded pincode in map geolocation | Two distinct location-detection flows are silently broken |

---

## 5. Quick Wins (< 10 minutes each)

| # | ID | File : Line | Fix |
|---|---|---|---|
| QW1 | B1 | `src/pages/HomePage.tsx:159` | `'/constituency/${targetId}'` → `'/report/${targetId}'` |
| QW2 | B2 | `server/services/ai.ts:9` | `'gemini-3.1-flash-lite'` → `'gemini-2.0-flash-lite'` (or current valid model) |
| QW3 | B7 | `server/routers/constituency.ts:188` | `'FULFILLED'` → `'fulfilled'` |
| QW4 | B16 | `src/store/app.store.ts:95` | Add `hasSeenSplash: state.hasSeenSplash,` to `partialize` |
| QW5 | F12 | `src/pages/ManifestoPage.tsx:140` | Add `onClick={() => { setSelectedParties([]); setSelectedCategories([]); }}` |
| QW6 | U6 | `src/pages/ReportCardPage.tsx:26` | Replace `alert(...)` with a CSS toast or `navigator.clipboard` silent copy |
| QW7 | U13 | `index.html:5` | Replace `/vite.svg` favicon with a branded icon |
| QW8 | U14 | `tailwind.config.js:42` | Add `'green-deep': 'var(--green-deep)'` to the Tailwind colors |
| QW9 | U16 | `tailwind.config.js:65–66` | Remove duplicate `'flip'` animation key |
| QW10 | F14 | `src/pages/ProblemMapperPage.tsx:76` | Add `maxLength={300}` to the textarea |
| QW11 | B14 | `src/pages/PoliticianPage.tsx:181` | `\|\| 142` → `\|\| 0` |

---

## 6. Proposed Fix Plan

### Batch 1 — Crashes & Broken Core Features
*Independently testable: start the backend and exercise each AI and navigation feature.*

1. **B2** — Fix AI model name in `server/services/ai.ts:9`
2. **B1** — Fix dead route in `src/pages/HomePage.tsx:159`
3. **B5** — Fix Vercel SPA routing in `vercel.json:27`
4. **B7** — Fix status case mismatch in `server/routers/constituency.ts:188`
5. **B9** — Fix `constituency_name` field in AI summary prompt (`server/services/ai.ts:155`)

---

### Batch 2 — Security Hardening
*Independently testable: verify with unauthenticated API calls.*

1. **B3** — Add auth guard to `updatePromiseStatus` mutation
2. **B4** — Restrict CORS to known origins in `server/index.ts:14`
3. **F14** — Add `maxLength={300}` to Problem Mapper textarea
4. **F15** — Replace nil-UUID fallbacks with `null` in `server/services/ai.ts:66–68`

---

### Batch 3 — Data Integrity (Remove Mock Data)
*Independently testable: load each screen and verify values match the database.*

1. **F1** — Replace hardcoded "Sarvagnanagar" in `ElectionResultsPage.tsx:86`
2. **F3** — Replace hardcoded `partyScores` in `ManifestoPage.tsx:46–49` with API-computed data
3. **F4** — Replace hardcoded `overallScore` formula constant (70) in `constituency.ts:193`
4. **F2** — Replace hardcoded Report Card values (`'c1'`, `mockNeighbors`, `B+`, `82%`) in `ReportCardPage.tsx`
5. **B14** — Replace `|| 142` questions fallback in `PoliticianPage.tsx:181`

---

### Batch 4 — Broken CTAs & State Bugs
*Independently testable: tap each button and verify correct behavior.*

1. **F7** — Wire "Add to Compare" button in `PoliticianPage.tsx:118`
2. **F8** — Implement or remove "Share Profile" in `PoliticianPage.tsx:122`
3. **F9** — Implement or remove "Export CSV" in `ElectionResultsPage.tsx:149`
4. **F10, F11** — Wire "Compare Others" and "View All" in `ReportCardPage.tsx`
5. **F12** — Wire "Clear All" in `ManifestoPage.tsx:140`
6. **B13** — Add `setMessages([])` on "Describe Another Issue" in `ProblemMapperPage.tsx:149`
7. **B16** — Persist `hasSeenSplash` in `app.store.ts`
8. **B6** — Fix geolocation stub in `MapPage.tsx:74`
9. **B8** — Fix stale closure on location-submit in `HomePage.tsx:84`

---

### Batch 5 — Performance & Build
*Independently testable: measure Lighthouse scores and bundle analyzer.*

1. **F5** — Move constituency point-in-polygon to PostGIS (`ST_Contains`) in `constituency.ts:46`
2. **F6** — Add pincode-based filtering to `getRankedCandidates` in `politician.ts:195–203`
3. Bundle split — configure `manualChunks` in `vite.config.ts` to separate Mapbox, Recharts, and Framer Motion
4. **B15** — Add once-flag to Mapbox usage `useEffect` in `MapPage.tsx:37`
5. **B10** — Remove dead `totalPriority` variable in `politician.ts:214`

---

### Batch 6 — Mobile/Accessibility Polish
*Independently testable: run WCAG contrast checker, test on a physical iPhone.*

1. **U1** — Remove `user-scalable=no` / `maximum-scale=1.0` from `index.html:6`
2. **U7** — Add `viewport-fit=cover` and `env(safe-area-inset-bottom)` padding to the tab bar
3. **U3** — Audit and raise all `text-[9px]` / `text-[10px]` labels to `text-[11px]` minimum
4. **U2** — Increase close button tap target in `AuthModal.tsx:52`
5. **U8** — Wrap Framer Motion animation props with `useReducedMotion()`
6. **U5** — Add party text labels to the map legend
7. **U13, U14, U15** — Brand favicon; add `green-deep` Tailwind token; fix duplicate `flip` key; fix `SaveButton` hardcoded colors

---

## 7. Needs Clarification

- **Authenticity of AI Model**: Confirm the intended Gemini model. `gemini-3.1-flash-lite` does not appear in the Google AI SDK documentation as of the audit date.
- **BullMQ / Redis**: Both are listed as dependencies in `package.json` but no usage appears in the main server code. Are these intended for a future job queue feature or should they be removed?
- **`postgres` package**: Listed as a dependency but not used in any file audited. Supabase JS client is used instead. Should this be removed?
- **Ward-level geojson data**: The `searchByPincode` route relies on `geojson_ref` data being populated in the `constituencies` table. If that data is absent (which the scraper dependency suggests may be partial), the point-in-polygon logic silently returns no results. Is GeoJSON data fully loaded?
- **AI chat endpoint auth**: `/api/chat`, `/api/ai/problem-mapper`, and `/api/ai/politician-summary` have no rate limiting. Is that intentional for the MVP? These could incur large Gemini API bills if hit repeatedly.
