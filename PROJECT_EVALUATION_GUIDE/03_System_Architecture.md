# 03 — System Architecture

## 1. Big picture in one sentence

Skillora is a **single Next.js 16 application** (a "monolith") that contains both the **React frontend** (pages in `src/app/**/page.tsx`) and the **REST-style backend** (route handlers in `src/app/api/**/route.ts`). The backend talks to a **Neon PostgreSQL** database through **Prisma ORM** and stores private files in an **S3-compatible bucket** (Neon Object Storage). Authentication is handled by **NextAuth.js v4** using signed JWT session cookies.

## 2. Architecture diagram

```mermaid
flowchart LR
  subgraph Browser["User's browser"]
    UI["React 19 pages & components<br/>(src/app/**/page.tsx, src/components)"]
    SP["SessionProvider<br/>useSession / signIn / signOut"]
  end

  subgraph Next["Next.js 16 server (Node.js)"]
    RSC["Server Components<br/>/ , /categories/[slug], /students/[id]<br/>(query Prisma directly)"]
    NA["NextAuth route<br/>/api/auth/[...nextauth]"]
    API["Route Handlers /api/**<br/>requests, proposals, students,<br/>clients, media, notifications, admin"]
    AUTH["src/lib/auth.ts<br/>requireAuth/Student/Client/Admin"]
    VAL["src/lib/validations.ts<br/>Zod schemas"]
    STO["src/lib/storage.ts<br/>S3 client + local fallback"]
    PR["src/lib/prisma.ts<br/>PrismaClient + PrismaNeon adapter"]
  end

  subgraph Neon["Neon cloud"]
    DB[("PostgreSQL<br/>19 tables / 9 enums")]
    BKT[("Private bucket 'assets'<br/>S3-compatible")]
  end

  UI -- "fetch() JSON / FormData" --> API
  SP -- "credentials + CSRF" --> NA
  UI -- "HTML/RSC request" --> RSC
  NA --> PR
  API --> AUTH --> PR
  API --> VAL
  API --> STO
  RSC --> PR
  PR -- "WebSocket (wss/443) via @neondatabase/serverless" --> DB
  STO -- "PutObject / GetObject / presigned URL" --> BKT
```

## 3. Frontend architecture

| Concern | Implementation | Where |
|---|---|---|
| Framework | Next.js App Router (file-system routing) | `src/app` |
| Rendering | **Mixed**: public SEO pages are async **Server Components** that query the DB directly; dashboards/admin/forms are **Client Components** (`"use client"`) that call the API with `fetch` | `src/app/page.tsx`, `students/[id]`, `categories/[slug]` (server); everything under `dashboard/`, `admin/`, `login`, `register`, `explore` (client) |
| Global layout | `RootLayout` wraps every page with `Providers` (NextAuth `SessionProvider`), `Navbar`, `CategoryNav`, `Footer` | `src/app/layout.tsx` |
| Section layouts | `dashboard/layout.tsx` (role-based sidebar + login redirect), `admin/layout.tsx` (ADMIN-only screen) | |
| State management | **Local React state** (`useState`, `useEffect`, `useCallback`) per page + **session state** from `useSession()`. No Redux/Zustand/React Query. | every page |
| Data fetching | `fetch("/api/...")` inside `useEffect`; polling with `setInterval` (notifications 20 s, client proposals 10 s, client overview 10 s) | |
| Styling | Tailwind CSS utility classes, `cn()` helper (`clsx` + `tailwind-merge`), `tailwindcss-animate` | `tailwind.config.ts`, `src/lib/utils.ts` |
| Icons | `lucide-react` | |
| Responsiveness | Tailwind breakpoints (`sm:`, `md:`, `lg:`), mobile sidebars toggled by a menu button | layouts, navbar |
| Images | `next.config.mjs` allows remote images from Cloudinary, Unsplash, GitHub avatars; most images use plain `<img>` | |

### Component tree (simplified)

```mermaid
flowchart TD
  RL[RootLayout] --> P[Providers: SessionProvider]
  P --> NB[Navbar] --> BELL[NotificationBell]
  P --> CN[CategoryNav]
  P --> MAIN[page content]
  P --> FT[Footer]
  MAIN --> HOME["/ (Server): HeroSearch, CategoryCard, StudentCard, HowItWorks, CtaBanner"]
  MAIN --> EXP["/explore (Client): filters + StudentCard"]
  MAIN --> DL["dashboard/layout (Client)"]
  DL --> SD["student/* pages"]
  DL --> CD["client/* pages"]
  MAIN --> AL["admin/layout (Client)"] --> AP["admin/* pages"]
```

## 4. Backend architecture

- **Style:** REST-like JSON API implemented as **Next.js Route Handlers**. Each `route.ts` exports functions named after HTTP methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`).
- **Layers inside a route handler** (there is no separate controller/service folder — the handler *is* the controller and service):
  1. **Authentication/authorization** — `requireAuth()`, `requireStudent()`, `requireClient()`, `requireAdmin()` or `getCurrentUser()` from `src/lib/auth.ts`.
  2. **Input validation** — Zod `schema.safeParse(body)`; first error message returned with 400.
  3. **Business rules** — ownership, status, deadlines, participation mode.
  4. **Data access** — Prisma queries, `prisma.$transaction` for multi-step writes.
  5. **Response shaping** — `NextResponse.json(...)`, converting Prisma `Decimal` money values to `Number`, removing private fields.
  6. **Error mapping** — `catch` maps the thrown message `"Unauthorized"` → 401, messages containing `"Forbidden"` → 403, everything else → 500.
- **"Middleware" in this project** = the `require*` helper functions called at the top of each handler. There is **no Next.js `middleware.ts`**.
- **Dynamic routes** use the Next 15+/16 convention `params: Promise<{ id: string }>` and `await params`.
- **`export const dynamic = "force-dynamic"`** disables caching for routes that depend on the session or live data.

## 5. Database architecture

- **PostgreSQL** hosted on **Neon** (serverless Postgres; the connection host is in the `ap-southeast-1` AWS region).
- **Prisma schema:** `prisma/schema.prisma` — 19 models, 9 enums (doc 06).
- **Connection:** `src/lib/prisma.ts` creates a `Pool` from `@neondatabase/serverless` and wraps it in `PrismaNeon` (Prisma "driver adapter", preview feature `driverAdapters`). In Node it sets `neonConfig.webSocketConstructor = ws` so queries travel over a **WebSocket on port 443**. The client is cached on `globalThis` in development to avoid exhausting connections during hot reload.
- **Two URLs:** `DATABASE_URL` (pooled, PgBouncer `-pooler` host) for the app, `DATABASE_URL_UNPOOLED`/`directUrl` for migrations.
- **Schema management:** not via `prisma migrate`; instead `scripts/migrate-v2.mjs` executes `prisma/schema-v2.sql` (with V1 → V2 data preservation and a "skip if already migrated" check). `npm run prisma:push` (`prisma db push`) is also available.

## 6. Authentication architecture

```mermaid
flowchart LR
  L[Login form] -->|signIn credentials| NA["/api/auth/[...nextauth]"]
  NA --> AZ["authorize(): find user, isActive?, bcrypt.compare"]
  AZ -->|user object| JWT["jwt callback: id, role, profile ids, isVerified, avatar"]
  JWT --> CK[("Encrypted session cookie<br/>next-auth.session-token, 30 days")]
  CK -->|every request| GSS["getServerSession(authOptions)"]
  GSS --> GCU["getCurrentUser(): re-load user from DB;<br/>null if missing or inactive"]
  GCU --> RQ["requireStudent / requireClient / requireAdmin"]
```

Key points:
- **Stateless JWT sessions** (`session.strategy = "jwt"`), no `Session` table.
- **Fresh authorization data**: `getCurrentUser()` re-reads role/active/profile ids from the DB on every protected call, so changes made by an admin (deactivation, role change) apply immediately on the server side.
- **Passwords**: bcrypt hash with cost 10 (`bcryptjs`).
- **CSRF**: NextAuth's built-in double-submit CSRF token protects the sign-in POST.

## 7. External integrations

| Service | Used? | How |
|---|---|---|
| **Neon PostgreSQL** | Yes (required) | All data |
| **Neon Object Storage** (S3-compatible, bucket `assets`, declared in `neon.ts`) | Yes for uploads | `@aws-sdk/client-s3` with `forcePathStyle: true`, `AWS_ENDPOINT_URL_S3`; presigned URLs via `@aws-sdk/s3-request-presigner` |
| Unsplash / GitHub avatars | Allowed image hosts | `next.config.mjs` |
| **Cloudinary** | **No** (dead code) | `src/lib/cloudinary.ts` is never imported; `cloudinary` npm package unused |
| Neon Auth, AI Gateway, Realtime, Functions | Declared in `neon.ts` / `.env` but **not used by the app code** | Platform scaffolding |
| Email/SMS | **None** | No email sending exists (password reset is a mock) |
| Payments | **None** | Out of scope by design |

## 8. Deployment architecture

What the repository supports **[Inspected]**:
- `npm run build` = `prisma generate && next build` (**[Executed]: succeeds** — 30 pages + 37 API route handlers, Turbopack).
- `npm start` = `next start` (production Node server).
- `next.config.mjs` uses **separate output folders**: `.next-dev` for `next dev`, `.next` for production builds, so a dev server and a prod build don't overwrite each other.
- README targets Node ≥ 20.9 and mentions Vercel (`NEXTAUTH_URL` inferred on Vercel); `.gitignore` ignores `.vercel`. There is **no Dockerfile, no `vercel.json`, no CI workflow** in the repo.
- Production requirements (README): `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, and the `AWS_*` storage variables (uploads **throw** in production if storage is not configured — no local-disk fallback).
- **[Not verified]**: whether a live deployment exists. The SRS has a "Deployed Link" section but no URL was found in the code.

```mermaid
flowchart LR
  Dev["Developer: git push"] --> GH["GitHub: saitejdot/Skillora (main)"]
  GH --> Host["Node host (e.g. Vercel):<br/>npm ci → npm run build → npm start"]
  Host --> NeonDB[("Neon Postgres")]
  Host --> NeonS3[("Neon Object Storage")]
  User["Browser"] --> Host
```

## 9. Why this architecture? (defend it)

- **One codebase, one deploy**: frontend and API share TypeScript types, validation helpers and the Prisma client — ideal for a small team/student project.
- **Server Components for public pages** = fast first paint and SEO without an extra API hop.
- **Relational DB** fits the strongly-related data (users ↔ profiles ↔ rooms ↔ proposals ↔ acceptance) and needs **transactions** for acceptance.
- **Serverless Postgres + WebSocket driver** works on serverless hosts where long-lived TCP pools are a problem.
- **Private object storage** keeps large files out of the database and out of public URLs.
- **Trade-off you should admit:** no service layer, no automated tests, polling instead of WebSockets for live updates, UI-only route guards (APIs are still protected).
