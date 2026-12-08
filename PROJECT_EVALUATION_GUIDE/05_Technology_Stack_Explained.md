# 05 — Technology Stack Explained

Only technologies **actually present** in `package.json` and used in code are listed as "used". Versions are the ranges in `package.json`; Next.js 16.4.6 was confirmed by the build output.

## 1. Core stack at a glance

| Layer | Technology | Version |
|---|---|---|
| Language | TypeScript (strict mode) | ^5.6 |
| Framework (frontend + backend) | Next.js App Router, Turbopack | 16.4.6 |
| UI library | React / React DOM | ^19.3 |
| Styling | Tailwind CSS + PostCSS + Autoprefixer + tailwindcss-animate | ^3.4 |
| Icons | lucide-react | ^0.454 |
| Auth | NextAuth.js (next-auth) — Credentials provider, JWT sessions | ^4.24 |
| Password hashing | bcryptjs | ^2.4 |
| Validation | Zod | ^4.6 |
| ORM | Prisma Client + Prisma CLI | ^5.22 |
| DB driver | @neondatabase/serverless + @prisma/adapter-neon + ws | 0.10 / 5.22 / 8.x |
| Database | PostgreSQL on Neon | — |
| Object storage | @aws-sdk/client-s3 + @aws-sdk/s3-request-presigner → Neon Object Storage | ^3 |
| Lint | ESLint 9 + eslint-config-next (core-web-vitals) | ^9.39 / ^16.4 |

## 2. Each technology in detail

### Next.js 16 (App Router)
- **What:** React meta-framework with file-based routing, Server Components, and API "Route Handlers".
- **Why chosen:** one project for UI + API, server-side rendering for public pages, simple deployment.
- **Where:** `src/app/**/page.tsx` (pages), `src/app/**/route.ts` (API), `layout.tsx` (shared shells), `next.config.mjs`.
- **Responsibility:** routing, rendering, bundling (Turbopack), serving the API.
- **Alternatives:** React (Vite) SPA + Express/NestJS backend; Remix; Django/Spring.
- **Why it makes sense here:** a small team gets type-sharing, one deploy, and SEO-friendly student/category pages.

### React 19
- **What:** UI library based on components and state.
- **Where:** all pages/components; hooks used: `useState`, `useEffect`, `useCallback`, `Suspense` (login/register/new-room pages wrap `useSearchParams` in `Suspense`).
- **Alternatives:** Vue, Angular, Svelte.

### TypeScript
- **What:** JavaScript with static types. `tsconfig.json` has `"strict": true` and the `@/*` → `src/*` path alias.
- **Where:** every `.ts/.tsx` file; `src/types/next-auth.d.ts` *augments* NextAuth's `Session`/`User`/`JWT` types with `role`, `studentProfileId`, etc.
- **[Executed]** `npx tsc --noEmit` → **0 errors**.
- **Caveat:** many `any` types in pages and `where: any` in routes reduce the benefit.

### Tailwind CSS (+ PostCSS, Autoprefixer, tailwindcss-animate, clsx, tailwind-merge)
- **What:** utility-first CSS. `cn()` in `src/lib/utils.ts` = `twMerge(clsx(...))` to merge conditional classes without conflicts.
- **Where:** `className` everywhere; `tailwind.config.ts`; `src/app/globals.css`.
- **Alternatives:** CSS Modules, styled-components, Bootstrap, MUI.
- **Why:** fast to build responsive UIs with breakpoints (`sm:`, `md:`, `lg:`).

### lucide-react
- Open-source SVG icon components (`<ShieldCheck />`, `<Loader2 />` spinner, etc.).

### NextAuth.js v4 (next-auth)
- **What:** authentication library for Next.js.
- **How used:** `CredentialsProvider` (email + password) in `src/lib/auth-options.ts`; `session: { strategy: "jwt", maxAge: 30 days }`; `jwt` and `session` callbacks put `id, role, isVerified, isActive, avatar, studentProfileId, clientProfileId` into the token/session; custom sign-in page `/login`.
- **Client side:** `SessionProvider` (`src/components/layout/providers.tsx`), `useSession`, `signIn`, `signOut`, `update`.
- **Server side:** `getServerSession(authOptions)` inside `getCurrentUser()`.
- **Alternatives:** Auth.js v5, Clerk, Firebase Auth, Supabase Auth, Lucia, hand-written JWT with `jsonwebtoken`.
- **Why:** handles cookies, CSRF, token encryption and session API for you.

### bcryptjs
- **What:** pure-JS bcrypt — slow, salted, one-way password hashing.
- **Where:** `bcrypt.hash(password, 10)` in register; `bcrypt.compare` in `authorize()` and `/api/auth/login`; seed script.
- **Alternatives:** native `bcrypt`, `argon2` (stronger, memory-hard), `scrypt`.

### Zod v4
- **What:** runtime schema validation with TypeScript inference.
- **Where:** `src/lib/validations.ts` — `registerSchema`, `loginSchema`, `studentProfileSchema`, `clientProfileSchema`, `studentServiceSchema`, `requestRoomSchema`, `requestRoomMediaInputSchema`, `proposalSchema`, `proposalAttachmentInputSchema`, `verificationSchema`, `categorySchema`, `subcategorySchema`.
- **Pattern:** `const parsed = schema.safeParse(body); if (!parsed.success) return 400 with parsed.error.issues[0].message`.
- **Alternatives:** Yup, Joi, class-validator.

### Prisma ORM 5.22
- **What:** type-safe ORM; schema in `prisma/schema.prisma`, generated client in `node_modules/@prisma/client`.
- **Where:** `src/lib/prisma.ts` (singleton), every route handler and server page.
- **Features used:** relations & nested `include/select`, `_count`, `upsert`, `createMany({ skipDuplicates })`, `updateMany`, `aggregate(_sum)`, interactive `$transaction(async tx => ...)`, composite unique keys (`requestRoomId_studentProfileId`), `mode: "insensitive"` search.
- **Alternatives:** Drizzle, TypeORM, Sequelize, Knex, raw `pg`.
- **Why:** type safety, readable queries, prevents SQL injection by parameterising.

### @neondatabase/serverless + @prisma/adapter-neon + ws
- **What:** Neon's Postgres driver that speaks over **WebSockets/HTTP** (port 443) instead of raw TCP 5432; the Prisma adapter lets Prisma use it (`previewFeatures = ["driverAdapters"]`). `ws` supplies the WebSocket class in Node.
- **Why:** works on serverless/edge-like hosts and restricted networks; Neon is serverless Postgres with autoscaling, branching and scale-to-zero.
- **Alternatives:** standard Prisma TCP connection, Supabase, AWS RDS, local Postgres.

### PostgreSQL (Neon)
- Relational DB with enums, arrays (`String[]` for `referenceLinks`, `portfolioLinks`), `Decimal(12,2)` for money, `Json` for notification data, foreign keys with cascade rules.

### AWS SDK v3 for S3 (client-s3, s3-request-presigner)
- **What:** official S3 client; pointed at Neon Object Storage via `AWS_ENDPOINT_URL_S3` with `forcePathStyle: true`.
- **Where:** `src/lib/storage.ts` — `uploadPrivateFile`, `getPrivateFileBuffer`, `getShortLivedSignedUrl` (120 s), `deletePrivateFile` (defined but **not called** anywhere).
- **Alternatives:** Cloudinary, Firebase Storage, Supabase Storage, UploadThing, storing files in Postgres (bad idea).

### Node.js built-ins
- `crypto.randomUUID()` for unique storage keys, `fs/promises` + `path` for the local dev fallback (`.private-uploads/`).

### ESLint 9 + eslint-config-next
- `eslint.config.mjs` uses `core-web-vitals`, relaxing two React-Compiler rules to warnings. **[Executed]** `npx eslint .` → **0 errors, 25 warnings**.

### Neon platform config (`neon.ts`, `@neon/config`)
- Declares Neon services for the project (bucket `assets` private, a sample function `hello`, auth/AI gateway/realtime flags). The web app itself only uses Postgres and the bucket.

## 3. Present in package.json but NOT used by the application

| Package | Status |
|---|---|
| `cloudinary` | Never imported. `src/lib/cloudinary.ts` uses `fetch` directly and is itself never imported. |
| `date-fns` | Never imported (dates use `Intl.DateTimeFormat` in `src/lib/utils.ts`). |
| `@neon/env` | Never imported. |
| `class-variance-authority` | Only used by `badge.tsx`/`button.tsx`, which are never imported. |
| `@types/ws` | Type package listed under `dependencies` instead of `devDependencies`. |

Be honest if asked: "These are leftovers from earlier iterations and can be removed."

## 4. What is NOT in the project (don't claim it)

No Redux/Zustand/React Query, no Express, no MongoDB, no Socket.io/WebSockets for the UI, no payment gateway, no email service, no unit/integration/e2e tests (no Jest/Vitest/Playwright), no Docker, no CI pipeline, no rate-limiting library, no `middleware.ts`.
