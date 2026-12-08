# 09 — Security and Technical Audit

Part A explains the protections that **are implemented** (what you can claim). Part B lists **findings** (what is weak or missing) with severity, location and fix. Nothing in the project was modified during this audit.

---

## Part A — Implemented security mechanisms

### A1. Authentication
- NextAuth Credentials provider (`src/lib/auth-options.ts`), JWT session in an **HTTP-only, encrypted cookie** signed with `NEXTAUTH_SECRET`, 30-day lifetime.
- NextAuth **CSRF token** on the sign-in POST (double-submit cookie). **[Executed]** `/api/auth/csrf` issues a token and the credentials callback requires it.
- Deactivated accounts cannot log in (`authorize` checks `isActive`).

### A2. Authorization (two levels)
1. **Role checks** — `requireStudent/Client/Admin()` at the top of every protected route.
2. **Ownership / object-level checks (anti-IDOR)** — e.g. `room.clientProfileId !== authUser.clientProfileId → 403` in proposals list, cancel, eligible-students, selected-students, PUT room, accept; `existing.studentProfileId !== authUser.studentProfileId → 403` in proposal edit, service delete, portfolio delete; notifications updated with `where: { id, userId }`.
3. **Fresh DB lookup** on every request (`getCurrentUser`) — a stolen/old JWT for a deactivated user is useless on the API.

**[Executed]** without a session: `/api/requests`, `/api/requests/my`, `/api/proposals/my`, `/api/students/me`, `/api/clients/me`, `/api/notifications`, `/api/auth/me`, `/api/media/access`, `/api/media/upload` → **401**; `/api/admin/stats`, `/api/admin/users` → **403**.

### A3. Password handling
- `bcryptjs` hash with cost 10 (salted, slow, one-way). Plain passwords are never stored or returned; `passwordHash` is never selected in API responses.

### A4. Data privacy by design
- Public endpoints (`/api/students`, `/api/students/[id]`, home, category and profile pages, discovery feed) use Prisma `select` that **omits email and phone**. **[Executed]** `/api/students` JSON contains no `email`/`phone` keys.
- Competing proposals are returned only to the room owner; the student feed includes only the caller's own proposal.
- Contact details are released only when an `Acceptance` links the two profiles.

### A5. Input validation
- Zod schemas for register, profiles, services, rooms, proposals, verification, categories (`src/lib/validations.ts`), plus manual rules (deadlines, subcategory ↔ category, participation-mode requirements, status checks).
- HTML form attributes (`required`, `minLength`, `min`, `type=email/url`) for UX only.

### A6. Injection and XSS
- **SQL injection:** all queries go through Prisma (parameterised). The only string-built SQL is in `scripts/migrate-v2.mjs` using hard-coded table names.
- **XSS:** React escapes all rendered text; there is **no `dangerouslySetInnerHTML`** anywhere in `src`. React 19 also blocks `javascript:` URLs in `href`.

### A7. CSRF on the JSON API
- NextAuth's session cookie is `SameSite=Lax` by default, so browsers don't attach it to cross-site `fetch`/form POSTs → state-changing API calls from other sites are not authenticated.

### A8. File security
- MIME allow-list + size limits (`validateUploadFile`), sanitised file names, random UUID keys, **private** bucket, access only through an authorising route, `..` path-traversal rejection, `Cache-Control: private, no-store`, short-lived (120 s) presigned URLs, production refuses to fall back to local disk.

### A9. Concurrency / integrity
- Transactions + conditional update + unique constraints for acceptance; unique constraints for one-proposal-per-student, one-service-per-subcategory, unique emails.

### A10. Secrets / configuration
- Secrets come from environment variables; `.env` is in `.gitignore` and **[Executed]** `git ls-files` confirms `.env` is **not** tracked; `.env.example` documents required variables with placeholder values.

---

## Part B — Findings

Severity scale: **Critical** must be fixed before presenting/deploying · **High** significant functional/security issue · **Medium** important improvement · **Low** minor/code quality.

### Critical

| ID | Finding | Location | Evidence | Fix |
|---|---|---|---|---|
| **C1** | **Connected database has no users, profiles, rooms or proposals.** Every README/login-page demo account fails with "No account found…". The whole authenticated demo is impossible in the current state. | Neon DB (`DATABASE_URL`), `scripts/seed.mjs` | **[Executed]** read-only counts: User 0, RequestRoom 0, Proposal 0; Category 10, Subcategory 43, Skill 25. Login for `aarav.sharma@lpu.in`, `vikram.malhotra@client.in`, `admin@skillora.edu` → "No account found". | Run `node --env-file=.env scripts/seed.mjs` (idempotent upserts) shortly before the demo, then log in with each demo account to confirm. Ideally use a separate Neon **branch** for demos instead of `production`. |

### High

| ID | Finding | Location | Explanation | Fix |
|---|---|---|---|---|
| **H1** | **Client-supplied `storageKey` is trusted** (no link between the uploader and the key). | `POST /api/requests` (`media[]`), `POST/PUT /api/requests/[id]/proposals`, `/api/proposals/[id]` (`attachments[]`), `POST /api/user/portfolio` (`sampleStorageKey`); checked in `src/app/api/media/access/route.ts` | Anyone who learns another file's key (keys are returned in room/proposal JSON to the people allowed to see them) can attach that key to their own room/proposal/portfolio. `media/access` then authorises based on *their* record — e.g. a portfolio item pointing at a proposal attachment key makes that attachment viewable by **any logged-in user**, and `findFirst` on duplicate keys is non-deterministic. Keys are random UUIDs, so exploitation needs a leaked key, but it is a real authorization design flaw. | Store an `Upload` record (`storageKey`, `uploaderUserId`, `scope`) at upload time and, when a room/proposal/portfolio is saved, accept only keys uploaded by the same user and not yet attached; make `storageKey` `@unique` across media tables. |
| **H2** | **No brute-force protection + user enumeration + weak password policy.** | `src/lib/auth-options.ts` (`authorize`), `src/app/api/auth/login/route.ts`, `registerSchema` | No rate limiting or lockout on sign-in; `authorize` returns different messages for unknown email vs wrong password (**[Executed]**: "No account found with this email address."); the unused `POST /api/auth/login` is an unthrottled password-checking endpoint; minimum password length is 6. | Return one generic message, add rate limiting (e.g. per IP + per email with Upstash/Redis or a DB counter), delete `/api/auth/login`, require ≥ 8 chars. |
| **H3** | **Password reset is fake but tells the user it worked.** | `src/app/forgot-password/page.tsx`, `src/app/reset-password/page.tsx` | Both pages only call `setSubmitted(true)`; reset page shows "Password Updated!" although nothing changed. There is also no change-password feature in Settings. Users locked out cannot recover; evaluators who try it will see a fake flow. | Implement token-based reset (table `PasswordResetToken`, hashed token, expiry, email via a provider) or remove the link/pages and state "not implemented". |

### Medium

| ID | Finding | Location | Fix |
|---|---|---|---|
| M1 | **Open redirect** — `callbackUrl` from the query string is passed to `router.push` unchecked (`/login?callbackUrl=https://evil.example`). | `src/app/login/page.tsx` (`LoginForm`) | Accept only relative paths starting with `/` and not `//`. |
| M2 | **Internal error messages returned to clients** — every `catch` returns `error.message` (Prisma errors can reveal table/column names) with 500. | All route handlers | Log the error server-side; return a generic message for 500s. |
| M3 | **`PUT /api/requests/[id]` has no schema validation** — `maxBudget: "abc"` → `NaN`; deadlines can be invalid, in the past, or after the work deadline. (No UI uses it, but the endpoint is live.) | `src/app/api/requests/[id]/route.ts` (`PUT`) | Reuse `requestRoomSchema.partial()` and the same date rules as POST. |
| M4 | **Admin can put an ACCEPTED room back to OPEN** — `PATCH /api/admin/requests` allows OPEN/CLOSED/CANCELLED from any status. Re-opened rooms keep the `Acceptance` row and ACCEPTED/REJECTED proposals; a new accept then fails (409/P2002). Inconsistent state. | `src/app/api/admin/requests/route.ts` (`PATCH`) | Allow only valid transitions (e.g. OPEN → CLOSED/CANCELLED) or reset dependent rows in a transaction. |
| M5 | **Media streaming loads the whole file into memory** for every request, including Range requests (videos up to 50 MB); Range header isn't validated (`bytes=-500`, `start > end`, NaN). | `src/app/api/media/access/route.ts`, `getPrivateFileBuffer` in `src/lib/storage.ts` | Pass `Range` to S3 `GetObject` and stream the body; validate ranges and return 416 when invalid; or redirect to a presigned URL (`mode=url` already exists). |
| M6 | **No security headers** (Content-Security-Policy, X-Frame-Options/`frame-ancestors`, X-Content-Type-Options, Referrer-Policy). | `next.config.mjs` (no `headers()`) | Add `async headers()` in `next.config.mjs`; add `X-Content-Type-Options: nosniff` to media responses. |
| M7 | **No automated tests** (unit, API, e2e). The critical acceptance/permission rules are untested. | repository | Add Vitest for helpers and route handlers; Playwright for the main flows. |
| M8 | **Submission documents are out of date** — `SKILLORA_SRS_REPORT.txt` describes the V1 order/review system, "Customer" role and Next.js 14; `PROJECT_STUDENT_GUIDE.txt` (untracked) is empty. | repo root | Update the SRS to the Request Room model before submission. |
| M9 | **Upload MIME type is trusted from the browser** (`file.type`), no magic-byte check; uploaded but unused files are never deleted (`deletePrivateFile` is never called; deleting a portfolio item leaves its file). | `src/app/api/media/upload/route.ts`, `src/lib/storage.ts` | Sniff file signatures (e.g. `file-type`), clean up orphans (scheduled job), delete files when records are deleted. |
| M10 | **Polling load** — every logged-in tab polls notifications every 20 s; client pages poll every 10 s; each poll also does the `getCurrentUser()` DB lookup. Fine for a demo, costly at scale. | `notification-bell.tsx`, client dashboard pages | Server-Sent Events/WebSockets or longer intervals with back-off; cache user lookups. |

### Low

| ID | Finding | Location | Fix |
|---|---|---|---|
| L1 | Portfolio `imageUrl`/`projectUrl` not validated as URLs (React 19 blocks `javascript:` hrefs, but data quality suffers). | `src/app/api/user/portfolio/route.ts` | Zod `z.string().url()` with `https?:` only. |
| L2 | Clients can invite **any** public student by id, even one who doesn't offer the room's subcategory (the UI only lists eligible ones). | `POST /api/requests`, `selected-students/route.ts` | Add `services: { some: { subcategoryId, isActive: true } }` to the `validStudents` query. |
| L3 | Cancelling a room does not notify students and leaves their proposals `SUBMITTED`. | `src/app/api/requests/[id]/cancel/route.ts` | Transaction: mark proposals REJECTED + notifications. |
| L4 | Proposal edits only **append** attachments; no way to remove one. | `PUT /api/proposals/[id]` | Add attachment delete endpoint. |
| L5 | `GET /api/categories?includeInactive=true` is public, exposing disabled categories. | `src/app/api/categories/route.ts` | Honour the flag only for admins. |
| L6 | Admin can deactivate/demote **themself**; changing role via admin API doesn't create the matching profile; the UI keeps showing the old role from the JWT until re-login. | `src/app/api/admin/users/route.ts` | Block self-changes; create profile on role change; force re-login. |
| L7 | `POST /api/reports` has no UI, and an invalid `reportedUserId` causes a 500 (FK error). | `src/app/api/reports/route.ts` | Add a "Report" button; validate ids. |
| L8 | Admin verification: any `action` other than `"APPROVE"` rejects; missing `verificationId` → 500. | `src/app/api/admin/verifications/route.ts` | Validate with Zod enum `APPROVE|REJECT`. |
| L9 | Duplicate/unused code and dependencies: `/api/auth/login`, `/api/auth/me`, `/api/proposals/[id]` GET, `/api/notifications/[id]/read`, `POST /api/categories` (duplicate of admin route), `src/lib/cloudinary.ts`, `src/types/index.ts` (V1), `src/components/ui/{badge,button,card,input,textarea}.tsx`, packages `cloudinary`, `date-fns`, `@neon/env`; V1 files `prisma/init.sql`, `scripts/migrate.mjs`; ~15 copies of the same status-mapping `catch` block. | various | Remove dead code; extract a `handleApiError()` helper. |
| L10 | ESLint: 0 errors, **25 warnings** — 12 `react-hooks/set-state-in-effect`, 6 `react-hooks/exhaustive-deps`, 5 `@next/next/no-img-element`, 2 `react-hooks/purity` (`Date.now()` during render in `client/requests/new/page.tsx` lines 36/39). | listed by ESLint | Move fetch logic to `useCallback` deps / data library; use `next/image`; compute defaults in `useState(() => ...)`. |
| L11 | Not-found pages return **HTTP 200** (`/students/<bad-id>`, `/categories/<bad-slug>`) — **[Executed]**. | `src/app/students/[id]/page.tsx`, `src/app/categories/[slug]/page.tsx` | Call `notFound()` from `next/navigation`. |
| L12 | Search uses `ILIKE '%term%'` (no index can help); admin lists have no pagination; redundant `@@index([email])` next to `@unique`. | `api/students`, `api/requests`, `api/admin/*`, `schema.prisma` | `pg_trgm`/full-text index, cursor pagination, drop redundant index. |
| L13 | No `middleware.ts`: protected pages are guarded only client-side (APIs are still protected), so page shells download for anyone. | `src/app/dashboard/layout.tsx`, `src/app/admin/layout.tsx` | Add `middleware.ts` using `next-auth/middleware` for `/dashboard/:path*` and `/admin/:path*`. |
| L14 | `NEXTAUTH_URL` in `.env` is `http://localhost:3000`; when the app ran on another port, NextAuth redirect URLs pointed to port 3000 — **[Executed]**. Sign-out was affected ("localhost refused to connect"); **fixed** by `src/lib/sign-out.ts` (relative redirect). | `.env` | Still set `NEXTAUTH_URL` per environment (e.g. the Vercel domain). |
| L15 | Seeded sample rooms get proposal deadlines a few days after seeding and the seed only creates rooms when none exist; if you seed too early the demo rooms will be closed for proposals. | `scripts/seed.mjs` | Seed close to the demo or create a fresh room live. |
| L16 | A student's quotation may exceed the room's `maxBudget` (no check). Could be intentional — be ready to justify. | `proposalSchema` / proposals route | Warn in UI or enforce if desired. |
| L17 | `@types/ws` is in `dependencies` (should be `devDependencies`). | `package.json` | Move it. |

---

## Part C — Common attack scenarios and how the project handles them

| Attack | Handled? | How / gap |
|---|---|---|
| Unauthenticated API access | ✅ | `requireAuth` → 401 (executed) |
| Student calling client-only APIs | ✅ | `requireClient` → 403 |
| Client A reading Client B's proposals (IDOR) | ✅ | ownership check on `clientProfileId` |
| Student reading competitors' quotes | ✅ | proposals list owner-only; feed selects only own proposal |
| Uninvited student bidding on a private room | ✅ | `RequestInvite` check (403) |
| Double acceptance / race condition | ✅ | conditional update + unique constraint in a transaction |
| Harvesting emails/phones | ✅ | `select` excludes them; contact route requires Acceptance |
| SQL injection | ✅ | Prisma parameterisation |
| Stored XSS | ✅ (mostly) | React escaping, no raw HTML; add CSP for defence-in-depth |
| CSRF | ✅ (mostly) | SameSite=Lax cookie + NextAuth CSRF token for sign-in |
| Path traversal on files | ✅ | `..` rejected, sanitised names |
| Brute-force login | ❌ | H2 |
| Account enumeration | ❌ | H2 |
| Open redirect phishing | ❌ | M1 |
| File-key reuse to access others' files | ⚠️ | H1 |
| Clickjacking | ❌ | M6 |
| Deactivated user with valid JWT | ✅ | DB re-check per request |

## Part D — Check results [Executed]

| Check | Command | Result |
|---|---|---|
| Type check | `npx tsc --noEmit` | ✅ 0 errors |
| Lint | `npx eslint .` | ✅ 0 errors, ⚠ 25 warnings |
| Production build | `npm run build` (`prisma generate && next build`) | ✅ success — 30 pages + 37 API route handlers |
| Server start | `next start` | ✅ served all public pages with 200 |
| Unauthenticated access | curl on 11 protected endpoints | ✅ all 401/403 |
| Privacy of public student API | inspect JSON | ✅ no email/phone keys |
| Demo login | NextAuth credentials callback | ❌ users missing (C1) |
| Responsive UI | built-in browser at 375 px and desktop | ✅ home and explore render without horizontal overflow |
