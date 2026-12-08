# 02 — Feature-by-Feature Explanation

Each feature follows the same template: **What / Why / User interaction / Internal flow / Frontend / Backend / Database / Response**.

Legend: **[Inspected]** code read · **[Executed]** run against the live app · **[Not verified]** not run (needs seeded data; see doc 13).

---

## F1. Registration (Student or Client)

- **What:** Creates a new account with one role.
- **Why:** Every protected action needs an identity and a role.
- **User interaction:** `/register` → toggle *Client (Hire Talent)* / *Student (Offer Skills)* → full name, email, optional mobile, university (student) or organisation (client), password (min 6) → **Create Account**. `/register?role=STUDENT` pre-selects Student.
- **Internal flow:**
  1. `src/app/register/page.tsx` → `handleSubmit` → `POST /api/auth/register` with JSON.
  2. `src/app/api/auth/register/route.ts` → `registerSchema.safeParse(body)` (Zod).
  3. Email lower-cased/trimmed; `prisma.user.findUnique({ where: { email } })` → 409 if taken.
  4. `bcrypt.hash(password, 10)`.
  5. `prisma.$transaction`: create `User` **and** either `StudentProfile` or `ClientProfile` — both or neither are saved.
  6. Returns **201** `{ message, user: { id, fullName, email, role, studentProfileId, clientProfileId } }`.
  7. The page immediately calls `signIn("credentials", { redirect:false })` and routes students to `/dashboard/student/profile`, clients to `/dashboard/client/requests/new`.
- **Database:** `User` + `StudentProfile` *or* `ClientProfile`.
- **Errors:** 400 (Zod message, e.g. "Password must be at least 6 characters"), 409 (duplicate email), 500.
- **Status:** [Inspected]. Not executed (would write to the production DB).

## F2. Login, Session and Logout

- **What:** Email + password sign-in that creates a session cookie.
- **Why:** Identify the user for every later request.
- **User interaction:** `/login` → email/password → **Sign In**. Three *Demo Testing Accounts* buttons only **fill** the fields (they don't log in by themselves).
- **Internal flow:**
  1. `src/app/login/page.tsx` → `signIn("credentials", { redirect:false, email, password })` (NextAuth client).
  2. NextAuth route `src/app/api/auth/[...nextauth]/route.ts` → `authOptions.providers[0].authorize()` in `src/lib/auth-options.ts`.
  3. `authorize`: find user by email → reject if missing or `isActive=false` → `bcrypt.compare` → return a user object containing `id, role, isVerified, studentProfileId, clientProfileId, avatar`.
  4. `jwt` callback copies those fields into the **JWT**; `session` callback copies them into `session.user`.
  5. NextAuth sets an **HTTP-only, signed/encrypted session cookie** (strategy `"jwt"`, `maxAge` 30 days).
  6. On success the page does `router.push(callbackUrl)`.
- **Logout:** `signOutToHome()` (`src/lib/sign-out.ts`) from the navbar menu or `/dashboard/settings`: `signOut({ redirect: false })` clears the session cookie, then `window.location.assign("/")` loads the home page of the current site. (Previously `signOut({ callbackUrl: "/" })` let NextAuth build the redirect from `NEXTAUTH_URL`, which sent users to `http://localhost:3000` → "connection refused" when the app ran anywhere else.)
- **Profile pictures:** none. The `Avatar` component shows the user's initials only; no avatar images are generated, stored or displayed.
- **Session refresh:** after a profile save, `useSession().update({...})` triggers the `jwt` callback with `trigger === "update"` to refresh the name and profile ids in the token.
- **Database:** read-only (`User`, plus profile ids).
- **[Executed]:** CSRF endpoint and credentials callback respond; a login for a non-existent email returns the error *"No account found with this email address."* (the database currently has no users).
- **Note:** there is also `POST /api/auth/login` (`src/app/api/auth/login/route.ts`) that checks a password and returns user JSON **without creating a session**. The frontend never calls it — it is effectively dead code (see doc 09).

## F3. Role-based dashboards and redirects

- `/dashboard` (`src/app/dashboard/page.tsx`) reads `useSession()` and `router.replace`s to `/admin`, `/dashboard/student` or `/dashboard/client`.
- `/dashboard/profile` and `/dashboard/requests` are similar redirect helpers.
- `src/app/dashboard/layout.tsx` (client component): shows a spinner while the session loads; if no session, pushes to `/login?callbackUrl=<current path>`; otherwise renders a sidebar whose items depend on the role (student: Overview, Discover Requests, My Proposals, Services Offered, Portfolio, Profile & Verification, Settings; client: Overview, My Request Rooms, Create Request Room, Browse Students, Client Profile, Settings).
- `src/app/admin/layout.tsx`: shows "Access Restricted" unless `session.user.role === "ADMIN"`.
- **Important:** these are **UI guards only**. There is **no `middleware.ts`/`proxy.ts`**. Real security is enforced by the API routes (F-all). A student who types `/dashboard/client` sees the client page shell, but its API calls return 403. [Inspected]

## F4. Home page

- **What:** Landing page with hero search, popular tags, categories grid, featured students, "How it works", CTA.
- **Internal flow:** `src/app/page.tsx` is an **async Server Component** (`export const dynamic = "force-dynamic"`). `getHomeData()` queries Prisma **directly on the server** (no API call): active categories ordered by `sortOrder` with active-subcategory counts, and up to 8 public, active students ordered verified-first.
- **Components:** `HeroSearch`, `CategoryCard`, `StudentCard`, `HowItWorks`, `CtaBanner` (`src/components/marketplace/*`).
- **Error handling:** `try/catch` returns empty lists so the page still renders if the DB fails.
- **[Executed]:** `GET /` → 200; renders correctly at desktop and 375 px mobile width.

## F5. Browse / search students, category pages, public profile

- **Explore** (`src/app/explore/page.tsx`, client component) → `GET /api/students?search=&category=&subcategory=&skill=&university=&verifiedOnly=`.
  - `src/app/api/students/route.ts` builds a Prisma `where`: `isPublic: true`, user `role: STUDENT`, `isActive: true`; optional filters; free-text `search` ORs across name, bio, university, degree, experience, skills and services (case-insensitive `contains`). Limited to `take: 48`, verified students first.
  - **Privacy:** `user` select has only `id, fullName, avatar, isVerified, createdAt` — no email/phone. **[Executed]** response contains no `email`/`phone` keys.
- **Category page** `src/app/categories/[slug]/page.tsx` — Server Component; finds the active category by slug and lists students with an active service in that category (optionally `?subcategory=slug`).
- **Public profile** `src/app/students/[id]/page.tsx` — Server Component; accepts either a StudentProfile id or a User id; shows bio, education, links, skills, services with starting price, portfolio items (with "View Sample File" through `/api/media/access`) and a **"Create a Request Room"** button that links to `/dashboard/client/requests/new?student=<id>` (pre-selects Dynamic Selection with that student).
- **Navigation:** `CategoryNav` (top category bar) fetches `/api/categories`.
- **Status:** [Executed] pages return 200; student list currently empty because the DB has no students.

## F6. Student profile management + skills

- **Page:** `/dashboard/student/profile` (`src/app/dashboard/student/profile/page.tsx`).
- **Load:** `GET /api/students/me` → user (incl. `email`, `phone`, `verificationStatus`, latest verification request) + full student profile with skills, services, portfolios.
- **Save:** `PUT /api/students/me` with `fullName, phone, bio, university, degree, department, graduationYear, experience, portfolioUrl, profileImageUrl, githubUrl, linkedinUrl, isPublic, skills[]`.
- **Backend (`src/app/api/students/me/route.ts`):**
  1. `requireStudent()` → `studentProfileSchema.safeParse`.
  2. De-duplicates skills by slug with a `Map`.
  3. One `prisma.$transaction` (`maxWait 10s, timeout 15s`): update `User` (name, phone) → `upsert` `StudentProfile` → delete all `StudentSkill` rows → `skill.createMany({ skipDuplicates:true })` → look up skill ids → `studentSkill.createMany`.
  4. Frontend then calls `update()` to refresh the JWT name.
- **Visibility toggle:** `isPublic=false` hides the student from `/api/students`, home, category pages and the public profile.
- **Status:** [Inspected].

## F7. Services Offered (per subcategory)

- **Page:** `/dashboard/student/services`.
- **APIs:** `GET /api/categories` (dropdowns), `GET/POST/DELETE /api/students/me/services`.
- **Logic:** `POST` validates with `studentServiceSchema` (description ≥ 20 chars, starting price ₹100–₹5,00,000), checks the subcategory and its category are active, then **upserts** on the unique pair `(studentProfileId, subcategoryId)` — a student can list each subcategory once; saving again updates it. `DELETE` verifies ownership before deleting.
- **Why it matters:** this is what makes a student **eligible** for `ALL_PROVIDERS` Request Rooms in that subcategory, and what makes them appear in the client's invite list for `DYNAMIC_SELECTION` rooms.
- **Status:** [Inspected].

## F8. Portfolio

- **Page:** `/dashboard/portfolio` (student only in practice; the API is `requireStudent`).
- **APIs:** `GET/POST/DELETE /api/user/portfolio`; optional sample upload via `POST /api/media/upload` with `scope=portfolios` which returns a `storageKey` stored in `Portfolio.sampleStorageKey`.
- **Display:** public profile lists items; sample files open via `/api/media/access?key=...` (any **logged-in** user may view a portfolio sample).
- **Gap:** title is checked (≥ 2 chars) but `imageUrl`/`projectUrl` are **not validated** as URLs (doc 09).
- **Status:** [Inspected].

## F9. Student verification (submit → admin review)

- **Student side:** profile page "Verification" form → `POST /api/user/verification` with `college` (taken from the university field), `studentIdNumber`, `idCardStorageKey`. The student picks a JPG/PNG/WebP image or a PDF of their college ID card (preview shown); on submit it is first uploaded privately to `POST /api/media/upload` with `scope=verifications` (students only; images ≤10 MB, PDF ≤15 MB), which stores it under `verifications/<userId>/<uuid>-<name>`.
  - Backend: `verificationSchema` (Zod, `idCardStorageKey` required); the route rejects keys that are not under `verifications/<own userId>/`, rejects if a `PENDING` request already exists, then a transaction creates `StudentVerification(status=PENDING)` and sets `User.verificationStatus = PENDING`.
- **Admin side:** `/admin/verifications` → `GET /api/admin/verifications`; Approve/Reject → `POST /api/admin/verifications { verificationId, action }`.
  - Transaction: update verification status + admin note → set `User.isVerified` and `User.verificationStatus` → create a `VERIFICATION_UPDATE` notification.
- **Effect:** verified students get the badge and are sorted first in listings (`orderBy: [{ user: { isVerified: "desc" } }, ...]`).
- **Status:** [Inspected].

## F10. Create a Request Room (Client) — core feature

- **Page:** `/dashboard/client/requests/new` (`src/app/dashboard/client/requests/new/page.tsx`).
- **User interaction:** title, category → subcategory (dependent dropdowns from `/api/categories`), description, detailed requirements, max budget ₹ (default 5000), proposal deadline (default +7 days), work deadline (default +14 days), required skills (chips), reference links, private file uploads, and **Participation Mode**:
  - **Option A – All Service Providers (`ALL_PROVIDERS`)**
  - **Option B – Dynamic Selection (`DYNAMIC_SELECTION`)** → the page loads matching students via `GET /api/students?subcategoryId=...` and shows selectable `StudentCard`s.
- **File upload:** each file → `POST /api/media/upload` (`multipart/form-data`, `scope=requests`) → returns `{ fileName, storageKey, mimeType, mediaType, sizeBytes }` which is kept in state and sent with the room.
- **Submit:** `POST /api/requests` (dates sent as `YYYY-MM-DDT23:59:59` local → ISO).
- **Backend (`src/app/api/requests/route.ts` → `POST`):**
  1. `requireClient()`; `requestRoomSchema.safeParse` (title 8–150 chars, budget ₹100–₹1 crore, etc.).
  2. Date rules: valid dates, `proposalDeadline > now`, `proposalDeadline <= workDeadline`.
  3. Subcategory must exist, belong to the chosen category, and both be active.
  4. Dynamic mode requires ≥ 1 selected student.
  5. `prisma.$transaction`: create `RequestRoom (status OPEN, currency INR)` → upsert each `Skill` by slug + `RequestSkill` → `requestMedia.createMany` (visibility PRIVATE) → if dynamic: keep only valid public active students, `requestInvite.createMany`, `notification.createMany` (`REQUEST_INVITE`).
  6. **201** `{ message, requestRoom }` → page navigates to `/dashboard/client/requests/<id>`.
- **Status:** [Inspected].

## F11. Client overview + "My Request Rooms"

- `/dashboard/client` and `/dashboard/client/requests` call `GET /api/requests/my` → the client's rooms with category, subcategory, skills, `_count` of proposals/invites/media and the acceptance (selected student + quoted price).
- The overview counts OPEN vs ACCEPTED rooms and **re-polls every 10 s while the tab is visible** (commit `3d57b22`).
- **Status:** [Inspected].

## F12. Client Request Room detail: compare proposals, invites, cancel

- **Page:** `/dashboard/client/requests/[id]` (`src/app/dashboard/client/requests/[id]/page.tsx`).
- **Load:** `GET /api/requests/[id]`. For the **owner client** (or admin) the API also returns **all proposals** with student details, skills and attachments.
- **Live refresh:** `refreshProposals()` calls `GET /api/requests/[id]/proposals` every 10 s, on window focus and on `visibilitychange`.
- **Invite manager (dynamic rooms, OPEN):** `GET /api/requests/[id]/eligible-students` (students with an active service in the subcategory, flagged `isSelected`) → **Save** → `POST /api/requests/[id]/selected-students` (replaces the invite list in a transaction; notifies only *newly* invited students).
- **Accept:** see F15. **Cancel:** `POST /api/requests/[id]/cancel` (owner only, OPEN only → `CANCELLED`).
- **Attachments/media:** rendered from `/api/media/access?key=...` (images, `<video>` for videos, links for documents).
- **Status:** [Inspected].

## F13. Student discovery feed ("Discover Requests")

- **Page:** `/dashboard/student/requests` → `GET /api/requests?search&category&subcategory&skill&minBudget&maxBudget&eligibleOnly`.
- **Backend (`GET /api/requests`):** only `STUDENT` or `ADMIN` (clients get 403). Base filter: `status OPEN` and `proposalDeadline >= now`. For students: `OR[ ALL_PROVIDERS rooms, DYNAMIC_SELECTION rooms where this student has an invite ]`; with `eligibleOnly=true`, ALL_PROVIDERS rooms are restricted to subcategories the student actively offers. Returns up to 40 rooms, each with `isEligible`, `isInvited` and **only the caller's own proposal** — never competitors'. Client info is limited to organisation name, full name and avatar.
- The student overview (`/dashboard/student`) uses `?eligibleOnly=true`.
- **[Executed]:** unauthenticated call → 401.

## F14. Student Request Room detail + submit/edit proposal

- **Page:** `/dashboard/student/requests/[id]`.
- **Load:** `GET /api/requests/[id]`. For a student, the API returns a *reduced* room view: no invite list, no other proposals, `ownProposal` only, `acceptance` only if it is the student's own accepted proposal. A non-invited student gets **403** for a dynamic room (unless they already have a proposal).
- **Form:** proposed idea (≥ 20), approach (≥ 20), quotation (₹100–₹1 crore), duration (1–365 days), portfolio links, attachments (Document / Demo video / Portfolio) uploaded with `scope=proposals`.
- **Gating in UI:** `canSubmitOrEdit = status OPEN && deadline not passed && isEligible && (no proposal || proposal SUBMITTED)`.
- **Submit:** `POST /api/requests/[id]/proposals` — server re-checks: student role, room OPEN, deadline not passed, eligibility (`StudentService` active in subcategory for ALL_PROVIDERS; `RequestInvite` for DYNAMIC), no existing proposal (409). Transaction: create `Proposal` + `ProposalAttachment`s + `PROPOSAL_RECEIVED` notification to the client.
- **Edit:** `PUT /api/proposals/[id]` — owner only, proposal SUBMITTED, room OPEN, before deadline; updates text/price/duration/links, **appends** new attachments, notifies client (`PROPOSAL_UPDATED`).
- **Note:** existing attachments cannot be removed (no delete endpoint).
- **Status:** [Inspected].

## F15. Accept a proposal (the most important transaction)

- **Trigger:** client clicks **Accept** on a proposal → browser `confirm()` → `POST /api/proposals/[id]/accept`.
- **Backend (`src/app/api/proposals/[id]/accept/route.ts`):**
  1. `requireClient()`; load proposal + room + student.
  2. Ownership check (403), room must be OPEN (409), proposal must be SUBMITTED (400).
  3. `prisma.$transaction`:
     - `requestRoom.updateMany({ where: { id, status: "OPEN" }, data: { status: "ACCEPTED" } })` → if `count === 0` throw `CONFLICT` (someone else already accepted).
     - `acceptance.create(...)` — `requestRoomId` and `proposalId` are `@unique`, so a second acceptance is impossible at DB level (Prisma error `P2002`).
     - Mark chosen proposal `ACCEPTED`; mark all other proposals of the room `REJECTED`.
     - `PROPOSAL_REJECTED` notifications to the losers; `PROPOSAL_ACCEPTED` notification to the winner.
  4. Returns `{ message, acceptance }`; `CONFLICT`/`P2002` mapped to **409**.
- **Status:** [Inspected] (not executed — would modify data).

## F16. Contact unlock

- **API:** `GET /api/users/[userId]/contact` (`src/app/api/users/[userId]/contact/route.ts`).
- **Rule:** self-lookup always allowed; otherwise a client may read a student's email/phone **only if an `Acceptance` exists with that client profile and that student profile** (and vice-versa for students). Otherwise **403** *"Contact details remain private until a proposal is accepted..."*.
- **Used by:** client room detail (after acceptance), student room detail (if own proposal ACCEPTED), student "My Proposals" page.
- **Status:** [Inspected].

## F17. Student "My Proposals"

- `GET /api/proposals/my` → only this student's proposals, each with room summary, acceptance and client public info. For accepted ones the page fetches the client's contact via F16.
- **Status:** [Inspected]; [Executed] unauthenticated → 401.

## F18. Notifications

- **Component:** `src/components/layout/notification-bell.tsx` (inside the navbar) → `GET /api/notifications` on mount and **every 20 s** → latest 30 + unread count.
- **Mark read:** `PATCH /api/notifications` with `{ notificationId }` or `{ markAll: true }` — both restricted with `where: { userId: user.id }`. A second endpoint `PATCH /api/notifications/[id]/read` exists but the UI does not use it.
- **Created by:** room invites, proposal received/updated, accepted/rejected, verification decisions.
- **Status:** [Inspected]; [Executed] unauthenticated → 401.

## F19. Private media upload and access

- **Upload:** `POST /api/media/upload` (`multipart/form-data`: `file`, `scope`). Role check per scope (requests → client/admin; proposals/portfolios → student/admin). `validateUploadFile` allows only listed MIME types with size limits (image 10 MB, document 15 MB, video 50 MB). `uploadPrivateFile` writes to the S3 bucket at `<scope>/<uuid>-<sanitised-name>`; in development it falls back to the local `.private-uploads/` folder (production throws instead).
- **Access:** `GET /api/media/access?key=...[&mode=url]`: finds which record owns the key (RequestMedia → ProposalAttachment → Portfolio) and authorises (room owner; students for ALL_PROVIDERS or invited; proposal owner or room owner; any logged-in user for portfolio samples; admins always). Streams bytes with `Cache-Control: private, no-store`, supports `Range` (HTTP 206) for video seeking; `mode=url` returns a **120-second presigned S3 URL**.
- **Status:** [Inspected]; [Executed] unauthenticated access/upload → 401.

## F20. Admin console

| Page | API | What it does |
|---|---|---|
| `/admin` | `GET /api/admin/stats` | 11 counters (users, students, clients, categories, subcategories, rooms, open rooms, matches, proposals, pending verifications, pending reports), total accepted volume ₹ (`aggregate _sum quotation`), 6 recent rooms |
| `/admin/verifications` | `GET/POST /api/admin/verifications` | Approve / reject student verification |
| `/admin/users` | `GET/PATCH /api/admin/users` | Search users; activate/deactivate (API also supports `isVerified` and `role`) |
| `/admin/categories` | `GET /api/categories?includeInactive=true`, `POST/PATCH /api/admin/categories`, `POST/PATCH /api/admin/subcategories` | Create categories/subcategories, toggle active |
| `/admin/skills` | `GET/POST/PATCH /api/admin/skills` | Add skills, toggle active, see usage counts |
| `/admin/requests` | `GET/PATCH /api/admin/requests`, `GET/PATCH /api/reports` | Search rooms, set OPEN/CLOSED/CANCELLED, resolve/dismiss reports |

- **[Executed]:** `/api/admin/stats` and `/api/admin/users` without a session → **403**.

## F21. Reports (backend only)

- `POST /api/reports` lets any logged-in user report a user or a room (reason ≥ 5 chars). **No page in the frontend calls it**, so users cannot actually file reports from the UI; admins can only see/resolve reports created by other means. [Inspected]

## F22. Settings

- `/dashboard/settings` shows name/email/role from the session, a link to edit the full profile, a privacy note and **Sign Out**. There is **no change-password feature**. [Inspected]

## F23. Forgot / Reset password — NOT IMPLEMENTED

- `src/app/forgot-password/page.tsx` and `src/app/reset-password/page.tsx` only change local React state (`setSubmitted(true)`). No API is called, no email is sent, no token exists, and no password is changed. **Do not demonstrate these as working features.** [Inspected]

## F24. Unused / leftover code (know it exists)

- `src/lib/cloudinary.ts` (`uploadImageToCloudinary`) — never imported.
- `src/types/index.ts` — V1 types (Order, Service, `CUSTOMER` role) — never imported.
- `src/components/ui/badge.tsx, button.tsx, card.tsx, input.tsx, textarea.tsx` — never imported.
- `hello.ts` + `neon.ts` — Neon platform scaffolding (a "Hello World" Neon Function, bucket and service declarations), not used by the web app at runtime.
- `prisma/init.sql`, `scripts/migrate.mjs` — V1 schema and migration.
