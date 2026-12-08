# 11 — University Viva Question Bank

Format for every question: **Answer** (technically correct, grounded in this repo) · **Simply** (plain-language idea) · **Code** (where to point) · **Follow-up** (what the evaluator may ask next).

Tip: don't memorise sentences. Memorise the **flow** (UI → API → auth → validation → rules → Prisma → response) and you can answer most questions.

---

## A. Basic questions

**A1. What is your project?**
- **Answer:** Skillora is a full-stack marketplace where Indian college students offer freelance services and clients post private "Request Rooms". Eligible students submit sealed proposals with ₹ quotations; the client accepts one, which atomically locks the room and unlocks both parties' contact details. Built with Next.js 16, React 19, TypeScript, Prisma, PostgreSQL on Neon and NextAuth.
- **Simply:** a private tender board for student freelancers.
- **Code:** `README.md`, `prisma/schema.prisma`.
- **Follow-up:** "How is it different from Fiverr?" → Fiverr is gig-first (buy a listed package, public reviews, payments). Skillora is request-first with confidential competing bids, invite-only mode, student verification, and contact unlock instead of payments.

**A2. What problem does it solve?**
- **Answer:** Students lack a trusted channel to earn from their skills; clients want multiple quotes without exposing their contact info or letting bidders undercut each other publicly. Skillora gives verified student profiles, private competition, and privacy until a match.
- **Follow-up:** "Who pays?" → nobody inside the platform; payments are out of scope (limitation).

**A3. Why did you choose this project?**
- **Answer (adapt to yourself):** it's a real problem on campus, and it exercises the core CS skills a full-stack system needs: relational modelling, authentication, role-based and object-level authorization, transactions/concurrency, file storage and a responsive UI.
- **Follow-up:** "What was the hardest part?" → making acceptance safe under concurrency and making sure no endpoint leaks competing proposals or contact details.

**A4. What are the main features?**
- **Answer:** registration/login with roles; student profiles, skills, services per subcategory, portfolio, verification; public browsing and search; Request Room creation in two modes (All Providers / Dynamic Selection) with private files; proposal submit/edit; side-by-side comparison with 10-s refresh; atomic acceptance; contact unlock; notifications; admin console (stats, verifications, users, categories, skills, room moderation).
- **Follow-up:** "Which one is the core?" → the Request Room → proposal → acceptance flow.

**A5. Who are the users and how are roles enforced?**
- **Answer:** `Role` enum STUDENT/CLIENT/ADMIN. Role is chosen at registration (admin only via seed). Every API calls `requireStudent/Client/Admin()` from `src/lib/auth.ts`, which re-reads the role from the database.
- **Follow-up:** "Can a user be both?" → No, one role per account (limitation).

**A6. What is a Request Room?**
- **Answer:** a `RequestRoom` row: brief, category/subcategory, `maxBudget` (Decimal, INR), `proposalDeadline`, `workDeadline`, `participationMode`, `status` (OPEN/ACCEPTED/CANCELLED/CLOSED), skills, reference links, private media, invites, proposals, and at most one acceptance.
- **Code:** `model RequestRoom` in `prisma/schema.prisma`.

**A7. Explain the two participation modes.**
- **Answer:** `ALL_PROVIDERS` — any student with an **active `StudentService` in that subcategory** may bid. `DYNAMIC_SELECTION` — only students with a `RequestInvite` may see/bid; the client picks them from eligible student cards and can change the list later.
- **Code:** `src/app/api/requests/[id]/proposals/route.ts` (POST), `src/app/api/requests/route.ts` (GET filter).
- **Follow-up:** "Where is this enforced?" → on the server, in both the feed query and the proposal POST; the UI just hides the form.

---

## B. Frontend questions

**B1. How is the frontend structured?**
- **Answer:** Next.js App Router. Each folder in `src/app` is a route; `page.tsx` is the page; `layout.tsx` wraps children. Shared components in `src/components/layout` (Navbar, CategoryNav, Footer, NotificationBell, Providers) and `src/components/marketplace` (HeroSearch, CategoryCard, StudentCard, HowItWorks, CtaBanner).
- **Follow-up:** "What does `[id]` mean?" → dynamic segment; in Next 16 `params` is a Promise you `await` (server) or read via `useParams()` (client).

**B2. Server Components vs Client Components — where do you use each?**
- **Answer:** Home (`src/app/page.tsx`), category page and public student profile are async **Server Components** that call Prisma directly (fast, SEO). Dashboards, admin, login/register, explore are **Client Components** (`"use client"`) because they use state, effects, event handlers and `useSession`.
- **Simply:** server components render HTML on the server; client components run in the browser and are interactive.
- **Follow-up:** "Can a client component import Prisma?" → No, Prisma must run on the server; client components call the API.

**B3. How do you manage state?**
- **Answer:** local component state with `useState`; side effects with `useEffect`; memoised callbacks with `useCallback`; global auth state via NextAuth's `SessionProvider` + `useSession()`. No Redux/Zustand — the app's state is mostly server data fetched per page.
- **Follow-up:** "Why not Redux?" → little shared client state; each page owns its data; a library like React Query would be the next step for caching/refetching.

**B4. Explain props and hooks with an example from your code.**
- **Answer:** `StudentCard` receives a `student` object as a prop and renders it on home, explore, category and new-room pages. Hooks: `useSession` (auth), `useRouter`/`useSearchParams`/`useParams`/`usePathname` (routing), `useState`/`useEffect`/`useCallback`.
- **Code:** `src/components/marketplace/student-card.tsx`, `src/app/dashboard/client/requests/[id]/page.tsx`.

**B5. How does the frontend call the backend?**
- **Answer:** `fetch("/api/...")` with JSON bodies (`Content-Type: application/json`) or `FormData` for uploads. The session cookie is sent automatically (same origin). Responses are checked with `res.ok`, and `data.error` is shown in a red alert.
- **Follow-up:** "How do you show loading?" → `loading` state + `<Loader2 className="animate-spin">`; buttons disabled while submitting.

**B6. How does routing protection work on the frontend?**
- **Answer:** `dashboard/layout.tsx` redirects guests to `/login?callbackUrl=...` and renders a role-specific sidebar; `admin/layout.tsx` shows "Access Restricted" unless ADMIN. These are UX guards; real protection is on the API.
- **Follow-up:** "So can I open `/admin` as a student?" → you'll see the restricted screen; even if you bypass the JS, every admin API returns 403.

**B7. How do new proposals appear without refreshing?**
- **Answer:** short polling: `setInterval` every 10 s + refresh on window `focus` and `visibilitychange`, only when the tab is visible; cleanup on unmount.
- **Code:** `src/app/dashboard/client/requests/[id]/page.tsx` (`refreshProposals`).
- **Follow-up:** "Better alternative?" → Server-Sent Events or WebSockets.

**B8. How is the site responsive?**
- **Answer:** Tailwind breakpoint prefixes (`sm:`, `md:`, `lg:`), grid/flex layouts that collapse to one column, mobile menu buttons that toggle the sidebars (`mobileSidebarOpen`). Verified at 375 px width in this audit.

**B9. How do you format Indian currency?**
- **Answer:** `formatPrice` in `src/lib/utils.ts` uses `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })` → `₹12,000`, lakh grouping for big numbers.

**B10. What happens on the login page after success?**
- **Answer:** `signIn("credentials", { redirect: false })` → if no error, `router.push(callbackUrl)` and `router.refresh()`.
- **Follow-up:** "Any risk?" → `callbackUrl` isn't validated (open redirect, M1).

---

## C. Backend questions

**C1. What is a REST API and is yours RESTful?**
- **Answer:** resources addressed by URLs, manipulated with HTTP methods, stateless requests. Mostly yes: `GET /api/requests/my`, `POST /api/requests`, `PUT /api/proposals/[id]`. Some actions are RPC-style sub-resources (`POST /api/proposals/[id]/accept`, `/cancel`) because they're state transitions, not plain updates.

**C2. How are API routes implemented?**
- **Answer:** Next.js Route Handlers — `src/app/api/<path>/route.ts` exporting `GET/POST/PUT/PATCH/DELETE(req, { params })` that return `NextResponse.json(data, { status })`.

**C3. Which HTTP status codes do you use and when?**
- **Answer:** 200 OK, 201 Created (register, room, proposal, service, upload), 206 Partial Content (video range), 400 validation/business-rule, 401 not logged in, 403 wrong role/not owner, 404 not found, 409 conflict (duplicate email, duplicate proposal, room already accepted), 500 unexpected.
- **Follow-up:** "Difference 401 vs 403?" → 401 = we don't know who you are; 403 = we know you, but you're not allowed.

**C4. Do you use middleware?**
- **Answer:** No Next.js `middleware.ts`. The equivalent is the guard functions in `src/lib/auth.ts` called first in each handler. Improvement: add `middleware.ts` for page-level redirects.

**C5. Where are controllers and services?**
- **Answer:** each route handler does both (validate → authorize → business rules → Prisma). Shared logic lives in `src/lib` (auth, validation, storage, utils). A separate service layer would reduce duplication.

**C6. How is input validated?**
- **Answer:** Zod `safeParse` with schemas in `src/lib/validations.ts`; extra checks in code (deadline order, subcategory belongs to category, etc.). First issue message returned with 400.

**C7. Explain error handling.**
- **Answer:** `try/catch` in every handler; helpers throw `Error("Unauthorized")` or `Error("Forbidden: ...")`; catch maps to 401/403/500. Accept route also maps `CONFLICT:` and Prisma `P2002` to 409. Frontend shows `data.error`.
- **Follow-up:** "Any weakness?" → raw `error.message` is returned for 500s (M2).

**C8. Walk me through `POST /api/requests/[id]/proposals`.**
- **Answer:** `requireStudent` → profile exists → `proposalSchema` → load room → OPEN? → deadline not passed? → eligibility (service for ALL_PROVIDERS, invite for DYNAMIC) → no existing proposal (409) → transaction: create proposal, attachments, notification to client → 201.

**C9. How do you prevent a student from submitting twice?**
- **Answer:** app check `findUnique` on the composite key + DB constraint `@@unique([requestRoomId, studentProfileId])`.

**C10. How does the upload API work?**
- **Answer:** `multipart/form-data`; `requireAuth`; scope-based role check; MIME allow-list + size limit; buffer → `PutObject` to private bucket with key `scope/uuid-name`; returns metadata; the key is later saved with the room/proposal.

**C11. How are files served securely?**
- **Answer:** `/api/media/access?key=` authenticates, finds the owning record, checks the caller's right, streams with `private, no-store`, supports Range (206). `mode=url` returns a 120-second presigned URL.

---

## D. Database questions

**D1. Why PostgreSQL and not MongoDB?**
- **Answer:** the data is highly relational (users ↔ profiles ↔ rooms ↔ proposals ↔ acceptance) and needs **ACID transactions**, foreign keys and unique constraints for correctness (one acceptance per room). Postgres also gives enums, arrays and `Decimal`.

**D2. Explain your main tables and relationships.**
- **Answer:** `User` 1–0..1 `StudentProfile`/`ClientProfile`; `ClientProfile` 1–N `RequestRoom`; `RequestRoom` 1–N `Proposal`, `RequestInvite`, `RequestSkill`, `RequestMedia`, 1–0..1 `Acceptance`; `StudentProfile` 1–N `Proposal`, `StudentService`, `StudentSkill`, `Portfolio`; `Category` 1–N `Subcategory`; `Skill` N–M students and rooms via join tables. (Doc 06 ER diagram.)

**D3. Why separate StudentProfile and ClientProfile?**
- **Answer:** different attributes per role, smaller `User` table, and foreign keys point at the right profile (a `Proposal` can only reference a `StudentProfile`).

**D4. What indexes did you create and why?**
- **Answer:** e.g. `RequestRoom(status, participationMode)` and `proposalDeadline` for the discovery feed; `StudentService(subcategoryId, isActive)` for eligibility; `Notification(userId, isRead)` for unread counts; `Category(isActive, sortOrder)`; FK indexes on all child tables; unique indexes for business rules.
- **Follow-up:** "Do they help your search?" → not for `ILIKE '%x%'`; you'd need `pg_trgm` or full-text.

**D5. How do you store money?**
- **Answer:** `Decimal @db.Decimal(12,2)` (exact), converted to `Number` in JSON. Floats would cause rounding errors.

**D6. What is a transaction? Where do you use one?**
- **Answer:** a group of operations that commit together or roll back together (ACID). Used in register, room creation, proposal submit/edit, acceptance, verification submit/review, invite replacement, profile save.

**D7. How do you keep data consistent during acceptance?**
- **Answer:** in one transaction: conditional `updateMany` (`status OPEN → ACCEPTED`), create `Acceptance` (unique roomId/proposalId), set winner ACCEPTED, others REJECTED, notifications. Any failure → full rollback.

**D8. What are `onDelete: Cascade` and `Restrict` used for?**
- **Answer:** Cascade removes children with the parent (room → proposals, invites, media). Restrict blocks deletion if referenced (subcategory used by a room; profiles referenced by an acceptance) to protect history.

**D9. How are schema changes applied?**
- **Answer:** `scripts/migrate-v2.mjs` runs `prisma/schema-v2.sql` over Neon (skips if V2 tables exist, preserves real V1 users), or `prisma db push`. Seed with `scripts/seed.mjs` (idempotent upserts).
- **Follow-up:** "Why not `prisma migrate`?" → honest answer: migration history wasn't set up; `prisma migrate` would be better for versioned migrations.

**D10. How do you optimise queries?**
- **Answer:** `select` only needed fields, `_count` instead of loading children, `take` limits, `Promise.all` for parallel queries, bulk `createMany` with `skipDuplicates` in profile save (latest commit), indexes on filter columns.

**D11. What is Neon and why use the serverless driver?**
- **Answer:** managed serverless Postgres (autoscaling, branching, scale-to-zero). `@neondatabase/serverless` speaks over WebSockets/HTTPS (port 443) which suits serverless hosts; `@prisma/adapter-neon` plugs it into Prisma.

---

## E. Security questions

**E1. Authentication vs authorization in your project?**
- **Answer:** authentication = NextAuth credentials login → JWT cookie; `requireAuth()` checks there is a valid, active user. Authorization = `requireClient()` etc. (role) **plus** ownership checks like `room.clientProfileId === authUser.clientProfileId`.

**E2. How are passwords stored?**
- **Answer:** bcrypt hash (cost 10) via `bcryptjs`; salt is embedded in the hash; login uses `bcrypt.compare`. Never stored or returned in plain text.
- **Follow-up:** "Why not SHA-256?" → fast hashes are easy to brute-force; bcrypt is deliberately slow and salted.

**E3. Is JWT safe? Where is it stored?**
- **Answer:** NextAuth stores it in an HTTP-only cookie (JavaScript can't read it → XSS can't steal it), encrypted/signed with `NEXTAUTH_SECRET`. We still re-check the user in the DB on each request so revocation (deactivation) works.
- **Follow-up:** "Downside of JWT?" → can't be revoked by itself; 30-day lifetime; mitigated by DB re-check.

**E4. What is IDOR and how do you prevent it?**
- **Answer:** Insecure Direct Object Reference — changing an id in a URL to access someone else's data. Prevented by ownership checks, e.g. `GET /api/requests/[id]/proposals` returns 403 unless you own the room.

**E5. SQL injection?**
- **Answer:** Prisma uses parameterised queries; no raw SQL with user input.

**E6. XSS?**
- **Answer:** React escapes output; no `dangerouslySetInnerHTML`; React 19 blocks `javascript:` URLs. Improvement: CSP header.

**E7. CSRF?**
- **Answer:** NextAuth CSRF token protects sign-in; session cookie is SameSite=Lax so cross-site requests don't carry it.

**E8. How do you protect phone numbers and emails?**
- **Answer:** public queries `select` only public fields; `/api/users/[id]/contact` returns them only when an `Acceptance` links the two profiles.

**E9. How are environment variables handled?**
- **Answer:** secrets in `.env` (git-ignored, verified not tracked), documented in `.env.example`: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `AWS_*` storage keys.

**E10. What security weaknesses remain?**
- **Answer (honest):** no rate limiting and distinguishable login errors (enumeration); unvalidated `callbackUrl`; raw error messages; storage keys accepted from the client without ownership binding; mock password reset; no security headers. (Doc 09 H1–H3, M1–M6.)

---

## F. Architecture and design questions

**F1. Why this architecture?**
- **Answer:** a Next.js monolith gives one language, one repo, one deploy, shared types; server components for public pages; route handlers for the API; Postgres for relational integrity; object storage for files.

**F2. How do the layers communicate?**
- **Answer:** Browser → `fetch` JSON → Route Handler → `lib/auth` (session + DB user) → Zod → Prisma → Neon over WebSocket; files → S3 API. Server Components skip the HTTP hop and call Prisma directly.

**F3. What happens when a client clicks "Accept"?**
- **Answer:** confirm dialog → `POST /api/proposals/<id>/accept` → `requireClient` → ownership/status checks → transaction (conditional room update, Acceptance insert, winner/loser status updates, notifications) → 200 → page reloads room → calls `/api/users/<studentUserId>/contact` → shows email/phone. Losers get "Proposal Not Selected" in their bell within 20 s.

**F4. What happens when two clients'… or the same client double-clicks Accept?**
- **Answer:** only one `UPDATE ... WHERE status='OPEN'` can change the row; the other gets count 0 → `CONFLICT` → 409. The unique constraint on `Acceptance.requestRoomId` is a second guard.

**F5. How would the application scale?**
- **Answer:** JWT sessions make app servers stateless → horizontal scaling; Neon autoscaling + read replicas; replace polling with push; cache taxonomy; full-text search; presigned/CDN media; background jobs for cleanup/emails.

**F6. Why polling instead of WebSockets?**
- **Answer:** simpler, works on serverless hosts without persistent connections; acceptable latency for proposals. Trade-off: extra requests.

**F7. Why not a separate Express backend?**
- **Answer:** Route Handlers already provide an HTTP API in the same deployment; a separate service would add CORS, deployment and type-sharing overhead without benefit at this size.

---

## G. Code-level questions

**G1. What does `getCurrentUser()` do and why re-query the DB?** — reads the session, then loads the user (`role`, `isActive`, profile ids). Re-query ensures deactivated/role-changed users are handled immediately. `src/lib/auth.ts`.

**G2. What is `globalForPrisma` in `prisma.ts`?** — caches one PrismaClient on `globalThis` in development so hot-reload doesn't create new connection pools.

**G3. What does `export const dynamic = "force-dynamic"` do?** — tells Next.js not to statically cache the route; it must run per request (session-dependent/live data).

**G4. What is `studentProfileId_subcategoryId`?** — the Prisma-generated name of the composite unique key `@@unique([studentProfileId, subcategoryId])`, used in `findUnique`/`upsert`.

**G5. Why `updateMany` and not `update` in acceptance?** — `update` requires a unique `where`; `updateMany` allows `{ id, status: "OPEN" }` and returns `count`, making it a conditional (compare-and-set) update.

**G6. What does `z.coerce.number()` do?** — converts strings like `"5000"` to numbers before validating.

**G7. How do skills get created?** — `slugify(name)` then `skill.upsert({ where: { slug } })` (rooms) or `createMany({ skipDuplicates: true })` (profile save). New skills are created on the fly.

**G8. Why convert `Number(room.maxBudget)`?** — Prisma returns `Decimal` objects, which serialise as strings; numbers are easier for the UI.

**G9. Explain the `jwt` callback `trigger === "update"` branch.** — when the profile page calls `update({ fullName, ... })`, NextAuth re-runs the `jwt` callback so the cookie reflects the new name without re-login.

**G10. What does `requestRoom GET` return differently to a student?** — a hand-built object without invites or other proposals; `ownProposal` only; `acceptance` only if theirs; 403 for uninvited dynamic rooms.

**G11. How does Range streaming work?** — parse `Range: bytes=start-end`, `buffer.subarray(start, end+1)`, respond 206 with `Content-Range: bytes start-end/total`.

**G12. Why is `uploadPrivateFile` falling back to local disk?** — developer convenience when no S3 keys are set; disabled in production (throws).

**G13. What does `selected-students` do with existing invites?** — in a transaction deletes all invites for the room and re-creates the new list; notifies only students not previously invited.

**G14. Why `Suspense` around the login form?** — `useSearchParams()` in a client component needs a Suspense boundary for static rendering in the App Router.

---

## H. Critical evaluator questions

**H1. What are the weaknesses of your project?**
- **Answer:** no payments/delivery/reviews; mock password reset; polling; no tests; no rate limiting; client-trusted storage keys; outdated SRS; some dead code. I know where each is and how I'd fix it (doc 09/10).

**H2. What happens if the server fails?**
- **Answer:** the app is stateless (JWT sessions, data in Neon, files in the bucket), so restarting or running another instance restores service with no data loss. In-flight requests fail; transactions that didn't commit roll back. No health checks/monitoring are configured — an improvement.

**H3. What happens if the database is unavailable?**
- **Answer:** Prisma throws; API routes return 500 with an error JSON; the home/category/profile server pages catch errors and render empty states ("Homepage data fetch error" is logged); login fails. Neon provides managed backups/point-in-time restore; no retry/circuit-breaker logic exists in code.

**H4. How do you prevent unauthorized access?**
- **Answer:** session required (401), role checks (403), ownership checks on every resource id, participation-mode checks, contact unlock tied to `Acceptance`, private files behind an authorising route, deactivation checked on every request. Verified: 11 protected endpoints returned 401/403 without a session.

**H5. What would you change if you rebuilt it?**
- **Answer:** design upload ownership from day one, add a service layer + shared error handler, `middleware.ts`, versioned Prisma migrations, tests + CI, rate limiting, real password reset/email, SSE for live updates, and keep the SRS in sync.

**H6. What makes your implementation technically meaningful?**
- **Answer:** it solves non-trivial correctness problems: concurrency-safe acceptance with transactions and constraints, object-level authorization across three roles, confidentiality of bids, privacy-preserving contact release, and private media with range streaming — not just CRUD screens.

**H7. Why is there an `Order`/`Review` type and an `init.sql` with different tables?**
- **Answer:** V1 was a gig/order marketplace; commit `d107817` redesigned it into Request Rooms. Those files are V1 leftovers; `prisma/schema.prisma` is current.

**H8. Does "Forgot password" work?**
- **Answer (honest):** No — it's a UI placeholder. Real implementation would use a hashed, expiring token emailed to the user.

**H9. Why can't I log in with the demo accounts?** *(only if not seeded)*
- **Answer:** the database must be seeded with `scripts/seed.mjs`; it creates the admin, 8 students, 4 clients and 3 sample rooms.

**H10. Is the data really private from other students — prove it.**
- **Answer:** show `src/app/api/requests/route.ts` (`proposals: { where: { studentProfileId: own } }`) and `src/app/api/requests/[id]/proposals/route.ts` GET (owner-only 403); in the demo, log in as a second student and show they can't see the first student's quote.

**H11. How do you know your code works without tests?**
- **Answer (honest):** type check and lint pass, production build passes, unauthenticated access was tested, and flows were tested manually; automated tests are the top technical improvement.

**H12. What if a client sets a proposal deadline after the work deadline?**
- **Answer:** `POST /api/requests` rejects it (400). (The unused `PUT` endpoint doesn't re-check — known gap M3.)
