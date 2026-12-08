# 07 — API Documentation

All endpoints live under `src/app/api/**/route.ts`. Requests/responses are JSON unless stated. Authentication is the NextAuth session cookie (sent automatically by the browser).

**Auth column:** `Public` · `Any` (any logged-in active user) · `Student` · `Client` · `Admin` · `Owner` (must own the resource).

**Standard error shape:** `{ "error": "<message>" }`.
**Standard status mapping** (in each route's `catch`): thrown `"Unauthorized"` → **401**; message containing `"Forbidden"` → **403**; Zod failure → **400**; not found → **404**; conflict → **409**; anything else → **500** (with the raw error message — see doc 09).

`[Executed]` marks endpoints that were called against the running production build during the audit.

---

## 1. Summary table (37 route files)

| # | Method | Endpoint | Auth | Purpose |
|---|---|---|---|---|
| 1 | GET, POST | `/api/auth/[...nextauth]` | Public | NextAuth: session, csrf, signin callback, signout |
| 2 | POST | `/api/auth/register` | Public | Create user + profile |
| 3 | POST | `/api/auth/login` | Public | Password check only, no session (**unused by UI**) |
| 4 | GET | `/api/auth/me` | Any | Full own user + profiles (**unused by UI**) |
| 5 | GET | `/api/categories` | Public | Categories + subcategories + counts (`?includeInactive=true`) |
| 6 | POST | `/api/categories` | Admin | Create category (duplicate of admin route) |
| 7 | GET | `/api/categories/[id]/subcategories` | Public | Subcategories by category id **or slug** |
| 8 | GET | `/api/skills` | Public | Active skills |
| 9 | GET | `/api/students` | Public | Search public students |
| 10 | GET | `/api/students/[id]` | Public | One public student (profile id or user id) |
| 11 | GET, PUT | `/api/students/me` | Student | Own profile read/update |
| 12 | GET, POST, DELETE | `/api/students/me/services` | Student | Services offered |
| 13 | GET, PUT | `/api/clients/me` | Client | Own client profile |
| 14 | GET, POST, DELETE | `/api/user/portfolio` | Student | Portfolio items |
| 15 | GET, POST | `/api/user/verification` | Student | Verification requests |
| 16 | GET | `/api/requests` | Student/Admin | Discovery feed |
| 17 | POST | `/api/requests` | Client | Create Request Room |
| 18 | GET | `/api/requests/my` | Client | Own rooms |
| 19 | GET | `/api/requests/[id]` | Any (role-shaped) | Room detail |
| 20 | PUT | `/api/requests/[id]` | Client Owner | Edit OPEN room (**no UI**) |
| 21 | POST | `/api/requests/[id]/cancel` | Client Owner | Cancel OPEN room |
| 22 | GET | `/api/requests/[id]/eligible-students` | Client Owner | Students offering the subcategory |
| 23 | POST | `/api/requests/[id]/selected-students` | Client Owner | Replace invite list |
| 24 | GET | `/api/requests/[id]/proposals` | Client Owner | All proposals of a room |
| 25 | POST | `/api/requests/[id]/proposals` | Student (eligible) | Submit proposal |
| 26 | GET | `/api/proposals/my` | Student | Own proposals |
| 27 | GET | `/api/proposals/[id]` | Owner student / owner client / admin | One proposal (**unused by UI**) |
| 28 | PUT | `/api/proposals/[id]` | Student Owner | Edit proposal |
| 29 | POST | `/api/proposals/[id]/accept` | Client Owner | Accept (transaction) |
| 30 | GET | `/api/users/[userId]/contact` | Any (matched) | Contact unlock |
| 31 | POST | `/api/media/upload` | Any (role per scope) | Private upload |
| 32 | GET | `/api/media/access` | Any (authorised) | Stream / signed URL |
| 33 | GET, PATCH | `/api/notifications` | Any | List / mark read |
| 34 | PATCH | `/api/notifications/[id]/read` | Any (owner) | Mark one read (**unused by UI**) |
| 35 | GET, POST, PATCH | `/api/reports` | GET/PATCH Admin, POST Any | Reports (**POST unused by UI**) |
| 36 | GET | `/api/admin/stats` | Admin | Dashboard stats |
| 37 | GET, PATCH | `/api/admin/users` | Admin | List / update users |
| 38 | GET, POST | `/api/admin/verifications` | Admin | List / approve-reject |
| 39 | POST, PATCH | `/api/admin/categories` | Admin | Create / update category |
| 40 | POST, PATCH | `/api/admin/subcategories` | Admin | Create / update subcategory |
| 41 | GET, POST, PATCH | `/api/admin/skills` | Admin | Skills taxonomy |
| 42 | GET, PATCH | `/api/admin/requests` | Admin | Moderate rooms |

(Rows > 37 because some files export several methods that are listed separately.)

---

## 2. Authentication

### POST `/api/auth/register` — `src/app/api/auth/register/route.ts`
Body:
```json
{ "fullName": "Aarav Sharma", "email": "a@x.in", "password": "secret1",
  "phone": "+91-98...", "role": "STUDENT", "university": "LPU", "organizationName": null }
```
Validation: name ≥ 2, valid email, password ≥ 6, phone 10–20 chars or empty, role `STUDENT|CLIENT` (default CLIENT).
201 → `{ message, user: { id, fullName, email, role, studentProfileId, clientProfileId } }`
Errors: 400 validation, 409 email exists, 500.

### NextAuth `/api/auth/[...nextauth]` — `src/app/api/auth/[...nextauth]/route.ts`
- `GET /api/auth/csrf` → `{ csrfToken }` **[Executed]**
- `POST /api/auth/callback/credentials` (form: csrfToken, email, password) → sets session cookie; on failure redirects with `?error=<message>` **[Executed]**
- `GET /api/auth/session` → `{}` or `{ user: { id, name, email, fullName, role, isVerified, isActive, avatar, studentProfileId, clientProfileId }, expires }` **[Executed]**
- `POST /api/auth/signout`

### POST `/api/auth/login` — returns `{ user }` or 401/403; **does not log in**. Unused.
### GET `/api/auth/me` — `{ user }` with profiles, skills, services, portfolios. 401 if no session **[Executed: 401]**.

---

## 3. Catalogue & discovery (public)

### GET `/api/categories` **[Executed: 200, 10 categories / 43 subcategories]**
Query: `includeInactive=true` (used by admin page; note this flag is **not** restricted to admins).
200 → `{ categories: [{ id, name, slug, description, icon, isActive, sortOrder, subcategories: [{ id, name, slug, _count: { studentServices, requestRooms } }], _count: { subcategories, requestRooms } }] }`

### GET `/api/categories/[id]/subcategories` → `{ category, subcategories }` or 404.
### GET `/api/skills` → `{ skills }` **[Executed: 200]**

### GET `/api/students` — `src/app/api/students/route.ts` **[Executed: 200, no email/phone fields]**
Query: `search, category (slug), subcategory (slug), subcategoryId, skill, university, verifiedOnly=true`.
200 → `{ students: [{ id, userId, bio, university, degree, department, graduationYear, profileImageUrl, portfolioUrl, experience, githubUrl, linkedinUrl, user: { id, fullName, avatar, isVerified, createdAt }, skills, services: [{ id, title, description, startingPrice, subcategory{...category} }], portfolios (3), _count: { acceptances, portfolios } }] }` (max 48).

### GET `/api/students/[id]` → `{ student }` or 404 (only public, active students).

---

## 4. Profiles

### GET/PUT `/api/students/me` — Student
PUT body (`studentProfileSchema`): `fullName` (required), `phone, bio (≤1000), university, degree, department, graduationYear (2000–2035), profileImageUrl, portfolioUrl, experience (≤2000), githubUrl, linkedinUrl (URLs or ""), isPublic, skills: string[]`.
200 → `{ message, studentProfile }`.

### GET/PUT `/api/clients/me` — Client
PUT body: `fullName, phone (10–20), organizationName, bio, website (URL), profileImageUrl (URL)`.

### `/api/students/me/services` — Student
- GET → `{ services }`
- POST body: `{ subcategoryId, title?, description (≥20), startingPrice? (100–500000), isActive? }` → 201 `{ message, service }` (upsert per subcategory); 400 inactive subcategory.
- DELETE body: `{ id }` → `{ message }`; 403 if not owner.

### `/api/user/portfolio` — Student
- POST body: `{ title (≥2), description?, imageUrl?, projectUrl?, sampleStorageKey? }` → 201 `{ item }`
- DELETE body `{ id }` (owner check).

### `/api/user/verification` — Student
- POST body: `{ college, studentIdNumber, idCardStorageKey }` → 201. The key must come from `POST /api/media/upload` with `scope=verifications` (STUDENT only; JPG/PNG/WebP/PDF) and start with `verifications/<own userId>/`, else 400; 400 if one is already PENDING.
- ID card files are readable through `GET /api/media/access?key=` only by their owner and admins.

---

## 5. Request Rooms

### GET `/api/requests` — Student or Admin (Client → 403) **[Executed: 401 unauthenticated]**
Query: `search, category, subcategory, skill, minBudget, maxBudget, deadlineBefore, eligibleOnly=true`.
Always filtered to `status = OPEN` and `proposalDeadline >= now`; students see ALL_PROVIDERS rooms + DYNAMIC rooms they are invited to.
200 → `{ requests: [{ id, title, description, maxBudget, currency, workDeadline, proposalDeadline, participationMode, status, createdAt, category, subcategory, skills, clientProfile: { id, organizationName, user: { id, fullName, avatar } }, mediaCount, isEligible, isInvited, ownProposal }] }` (max 40).

### POST `/api/requests` — Client
Body (`requestRoomSchema`):
```json
{ "title": "...(8-150)", "categoryId": "uuid", "subcategoryId": "uuid",
  "description": "...(>=20)", "detailedRequirements": "...(>=20)",
  "maxBudget": 12000, "proposalDeadline": "ISO", "workDeadline": "ISO",
  "participationMode": "ALL_PROVIDERS|DYNAMIC_SELECTION",
  "requiredSkills": ["Premiere Pro"], "referenceLinks": ["https://..."],
  "selectedStudentProfileIds": ["uuid"],
  "media": [{ "fileName": "", "storageKey": "", "mimeType": "", "mediaType": "VIDEO", "sizeBytes": 1, "durationSeconds": null }] }
```
Extra rules: proposal deadline in the future and ≤ work deadline; subcategory belongs to category and both active; dynamic mode needs ≥ 1 student.
201 → `{ message, requestRoom }`. Errors 400/401/403/500.

### GET `/api/requests/my` — Client → `{ requests: [ room + category + subcategory + skills + _count{proposals, invites, media} + acceptance{ proposal{quotation,...}, studentProfile{user} } ] }`.

### GET `/api/requests/[id]` — `src/app/api/requests/[id]/route.ts`
- **Owner client / admin:** full room incl. media, invites (with student info), acceptance, and **all proposals** with student details.
- **Student:** reduced view (`isEligible`, `isInvited`, `ownProposal`, `acceptance` only if theirs). **403** for DYNAMIC rooms if not invited and no proposal.
- Other clients → **403**. Missing → **404**.

### PUT `/api/requests/[id]` — Client Owner, room OPEN. Body: any of `title, description, detailedRequirements, maxBudget, proposalDeadline, workDeadline`. ⚠ No Zod validation / date-rule checks (doc 09). No UI uses it.

### POST `/api/requests/[id]/cancel` — Client Owner, OPEN → CANCELLED. 400 otherwise.

### GET `/api/requests/[id]/eligible-students` — Client Owner → `{ students: [ {..., isSelected, services[{title, startingPrice}] } ] }`.

### POST `/api/requests/[id]/selected-students` — Client Owner, room OPEN and DYNAMIC. Body `{ studentProfileIds: string[] }` (≥ 1). Replaces invites, notifies newly invited. → `{ message }`.

---

## 6. Proposals

### GET `/api/requests/[id]/proposals` — Client Owner only → `{ proposals: [ {..., quotation:number, attachments, studentProfile{ university, degree, ..., githubUrl, linkedinUrl, user{fullName, avatar, isVerified}, skills, portfolios(3) } } ] }`. Students → 403.

### POST `/api/requests/[id]/proposals` — Student
Body (`proposalSchema`): `proposedIdea (≥20), approach (≥20), quotation (100–1,00,00,000), estimatedDurationDays (1–365 int), portfolioLinks: url[], attachments: [{ fileName, storageKey, mimeType, sizeBytes, type: PORTFOLIO|DOCUMENT|DEMO_VIDEO|OTHER }]`.
Errors: 400 (validation / room not OPEN / deadline passed / no profile), 403 (not eligible / not invited), 404, 409 (already submitted).
201 → `{ message, proposal }`.

### GET `/api/proposals/my` — Student → own proposals with room summary, acceptance, client public info.
### GET `/api/proposals/[id]` — owner student, owner client or admin; else 403.
### PUT `/api/proposals/[id]` — owner student; proposal SUBMITTED; room OPEN; before deadline. Same body as POST; attachments are **appended**.

### POST `/api/proposals/[id]/accept` — `src/app/api/proposals/[id]/accept/route.ts`
No body. Owner client only.
200 → `{ message: "Proposal accepted! Contact details are now unlocked for both parties.", acceptance: { id, requestRoomId, proposalId, clientProfileId, studentProfileId, acceptedAt } }`
Errors: 403 not owner · 404 · 409 room not OPEN / concurrent acceptance (`CONFLICT` or Prisma `P2002`) · 400 proposal not SUBMITTED.

---

## 7. Contact unlock

### GET `/api/users/[userId]/contact` — `src/app/api/users/[userId]/contact/route.ts`
200 → `{ contact: { userId, fullName, email, phone, acceptedAt, requestRoomId } }` (self-lookup returns `{ contact: { id, fullName, email, phone, role } }`).
403 → `"Forbidden: Contact details remain private until a proposal is accepted between you and this user."`

---

## 8. Media

### POST `/api/media/upload` — `multipart/form-data`: `file`, `scope` = `requests` (Client/Admin) | `proposals` | `portfolios` (Student/Admin). **[Executed: 401 unauthenticated]**
Allowed MIME: jpeg, png, webp, gif (≤10 MB); mp4, webm, quicktime (≤50 MB); pdf, txt, doc, docx, zip (≤15 MB).
201 → `{ fileName, storageKey, mimeType, mediaType, sizeBytes }`.

### GET `/api/media/access?key=<storageKey>&mode=stream|url` **[Executed: 401 unauthenticated]**
- stream (default): bytes with `Content-Type`, `Accept-Ranges: bytes`, `Cache-Control: private, no-store`; with a `Range` header → **206** + `Content-Range`.
- `mode=url`: `{ url, expiresInSeconds: 120 }` presigned S3 URL.
- 400 invalid key (`..`), 403 not authorised, 404 missing.

---

## 9. Notifications & reports

- `GET /api/notifications` → `{ notifications (30 newest), unreadCount }` **[Executed: 401 unauthenticated]**
- `PATCH /api/notifications` body `{ notificationId }` or `{ markAll: true }` → `{ message }`; 400 missing params.
- `PATCH /api/notifications/[id]/read` → `{ notification }`; 404 if not yours.
- `POST /api/reports` body `{ reportedUserId?, reportedRequestRoomId?, reason (≥5) }` → 201 `{ report }`.
- `GET /api/reports` (Admin) → `{ reports }` · `PATCH /api/reports` (Admin) `{ reportId, status: PENDING|RESOLVED|DISMISSED }`.

---

## 10. Admin (all require `role === ADMIN`)

| Endpoint | Body / Query | Response |
|---|---|---|
| `GET /api/admin/stats` **[Executed: 403 unauthenticated]** | — | `{ stats: { totalUsers, totalStudents, totalClients, totalCategories, totalSubcategories, totalRequestRooms, openRequestRooms, acceptedMatches, totalProposals, pendingVerifications, pendingReports, acceptedVolumeINR }, recentRooms }` |
| `GET /api/admin/users?search=` **[Executed: 403]** | | `{ users }` incl. email/phone, profile counts |
| `PATCH /api/admin/users` | `{ userId, isActive?, isVerified?, role? }` | `{ message, user }` |
| `GET /api/admin/verifications` | | `{ verifications }` |
| `POST /api/admin/verifications` | `{ verificationId, action: "APPROVE" \| anything else = reject, adminNote? }` | `{ message, verification }` |
| `POST /api/admin/categories` | `categorySchema` | 201 `{ category }` |
| `PATCH /api/admin/categories` | `{ id, name?, description?, icon?, sortOrder?, isActive? }` | `{ category }` (renaming also changes slug) |
| `POST /api/admin/subcategories` | `{ categoryId, name, description?, isActive? }` | 201 `{ subcategory }` (slug = category-slug + name) |
| `PATCH /api/admin/subcategories` | `{ id, name?, description?, isActive? }` | `{ subcategory }` |
| `GET/POST/PATCH /api/admin/skills` | POST `{ name }` (upsert), PATCH `{ id, isActive }` | `{ skills }` / `{ skill }` |
| `GET /api/admin/requests?search=` | | `{ requests }` with client name/email, counts |
| `PATCH /api/admin/requests` | `{ requestRoomId, status: OPEN \| CLOSED \| CANCELLED }` | `{ requestRoom }` |

Note: admin routes that use `getCurrentUser()` directly (`stats`, `users`, `verifications`) return **403** both for guests and non-admins, while routes using `requireAdmin()` return **401** for guests and **403** for non-admins.
