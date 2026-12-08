# 06 — Database Deep Dive

**Source of truth:** `prisma/schema.prisma` (19 models, 9 enums). `prisma/schema-v2.sql` is the equivalent raw SQL (19 tables, 55 `CREATE INDEX`/`CREATE UNIQUE INDEX` statements, foreign keys with the same `ON DELETE` rules) used by `scripts/migrate-v2.mjs`. `prisma/init.sql` is the **old V1** schema — ignore it for the current system.

All primary keys are `String @id @default(uuid())`. Most tables have `createdAt @default(now())` and `updatedAt @updatedAt` (auto-maintained by Prisma).

---

## 1. Enums

| Enum | Values | Used by |
|---|---|---|
| `Role` | STUDENT, CLIENT, ADMIN | `User.role` |
| `VerificationStatus` | NOT_SUBMITTED, PENDING, APPROVED, REJECTED | `User.verificationStatus`, `StudentVerification.status` |
| `ParticipationMode` | ALL_PROVIDERS, DYNAMIC_SELECTION | `RequestRoom.participationMode` |
| `RequestRoomStatus` | OPEN, ACCEPTED, CANCELLED, CLOSED | `RequestRoom.status` |
| `ProposalStatus` | SUBMITTED, ACCEPTED, REJECTED | `Proposal.status` |
| `MediaType` | IMAGE, VIDEO, DOCUMENT, OTHER | `RequestMedia.mediaType` |
| `MediaVisibility` | PRIVATE, AUTHORIZED | `RequestMedia.visibility` (code always writes PRIVATE) |
| `ProposalAttachmentType` | PORTFOLIO, DOCUMENT, DEMO_VIDEO, OTHER | `ProposalAttachment.type` |
| `NotificationType` | REQUEST_INVITE, PROPOSAL_RECEIVED, PROPOSAL_UPDATED, PROPOSAL_ACCEPTED, PROPOSAL_REJECTED, CONTACT_UNLOCKED, VERIFICATION_UPDATE, SYSTEM | `Notification.type` (CONTACT_UNLOCKED and SYSTEM are defined but never created by the code) |

## 2. ER diagram

```mermaid
erDiagram
  User ||--o| StudentProfile : "has (1:0..1)"
  User ||--o| ClientProfile : "has (1:0..1)"
  User ||--o{ Notification : receives
  User ||--o{ StudentVerification : submits
  User ||--o{ Report : "reporter"
  User |o--o{ Report : "reportedUser"

  Category ||--o{ Subcategory : contains
  Category ||--o{ RequestRoom : classifies
  Subcategory ||--o{ StudentService : "offered as"
  Subcategory ||--o{ RequestRoom : classifies

  StudentProfile ||--o{ StudentService : offers
  StudentProfile ||--o{ StudentSkill : has
  Skill ||--o{ StudentSkill : "tagged on"
  StudentProfile ||--o{ Portfolio : shows

  ClientProfile ||--o{ RequestRoom : creates
  RequestRoom ||--o{ RequestInvite : invites
  StudentProfile ||--o{ RequestInvite : "invited to"
  RequestRoom ||--o{ RequestSkill : requires
  Skill ||--o{ RequestSkill : "required in"
  RequestRoom ||--o{ RequestMedia : "has files"

  RequestRoom ||--o{ Proposal : receives
  StudentProfile ||--o{ Proposal : submits
  Proposal ||--o{ ProposalAttachment : "has files"

  RequestRoom ||--o| Acceptance : "at most one"
  Proposal ||--o| Acceptance : "at most one"
  ClientProfile ||--o{ Acceptance : ""
  StudentProfile ||--o{ Acceptance : ""
  RequestRoom |o--o{ Report : "reportedRoom"
```

## 3. Tables, fields, constraints, indexes

### Identity

**User** — login identity.
| Field | Type | Notes |
|---|---|---|
| id | String (uuid) | PK |
| fullName | String | |
| email | String | **@unique** (also `@@index([email])` — redundant, unique already creates an index) |
| passwordHash | String | bcrypt hash, never returned by APIs |
| phone | String? | private, only via contact-unlock |
| role | Role | default CLIENT |
| isActive | Boolean | default true; false = locked out |
| isVerified | Boolean | student badge |
| verificationStatus | VerificationStatus | default NOT_SUBMITTED |
| avatar | String? | Legacy column; no longer written or displayed (initials are shown instead) |
Indexes: `email`, `role`, `isActive`.

**StudentProfile** — 1:1 with User (`userId @unique`, `onDelete: Cascade`). Fields: bio (Text), university, degree, department, graduationYear (Int), profileImageUrl, portfolioUrl, experience (Text), githubUrl, linkedinUrl, `isPublic` (default true). Indexes: `isPublic`, `university`.

**ClientProfile** — 1:1 with User (`userId @unique`, cascade). Fields: organizationName, bio, website, profileImageUrl.

> **Design decision to explain:** *Why separate profile tables instead of putting everything in User?* — Students and clients have different attributes. Separate 1:1 tables keep `User` small (auth only), avoid many nullable columns, and let other tables reference the **profile** (e.g. `Proposal.studentProfileId`, `RequestRoom.clientProfileId`) so the foreign key itself guarantees "only a student can propose" at the data level.

### Taxonomy

**Category** — `name @unique`, `slug @unique`, description, icon (lucide icon name), `isActive`, `sortOrder`. Index `(isActive, sortOrder)` supports "active categories in order".
**Subcategory** — `categoryId` FK (cascade), name, `slug @unique`, `@@unique([categoryId, name])`. Indexes: categoryId, slug, isActive.
**Skill** — `name @unique`, `slug @unique`, isActive. Skills are **created on the fly** (upsert by slug) when students or clients type new ones.

### Student offering

**StudentService** — one row per (student, subcategory): `@@unique([studentProfileId, subcategoryId])`; title, description (Text), `startingPrice Decimal(12,2)?`, isActive. `subcategory` FK `onDelete: Restrict` (cannot delete a subcategory still offered). Index `(subcategoryId, isActive)` powers eligibility lookups.
**StudentSkill** — join table student↔skill, `@@unique([studentProfileId, skillId])`.
**Portfolio** — title, description, imageUrl, projectUrl, `sampleStorageKey` (private file).

### Request Rooms

**RequestRoom**
| Field | Type | Notes |
|---|---|---|
| clientProfileId | FK → ClientProfile | cascade |
| categoryId / subcategoryId | FK | **Restrict** (cannot delete taxonomy in use) |
| title, description, detailedRequirements | String/Text | |
| maxBudget | Decimal(12,2) | money stored exactly, converted with `Number()` in APIs |
| currency | String | default "INR" |
| workDeadline, proposalDeadline | DateTime | API enforces proposal ≤ work and proposal > now |
| participationMode | enum | default ALL_PROVIDERS |
| status | enum | default OPEN |
| referenceLinks | String[] | Postgres text array |
Indexes: clientProfileId, categoryId, subcategoryId, `(status, participationMode)`, proposalDeadline — these match the discovery query (`status = OPEN AND proposalDeadline >= now AND participationMode ...`).

**RequestInvite** — (room, student) `@@unique` — who may bid in DYNAMIC_SELECTION.
**RequestSkill** — (room, skill) `@@unique`.
**RequestMedia** — fileName, `storageKey`, mimeType, mediaType, sizeBytes, durationSeconds, visibility.

### Proposals and matching

**Proposal**
| Field | Notes |
|---|---|
| requestRoomId, studentProfileId | `@@unique([requestRoomId, studentProfileId])` → **one proposal per student per room** |
| proposedIdea, approach | Text |
| quotation | Decimal(12,2) |
| estimatedDurationDays | Int |
| portfolioLinks | String[] |
| status | SUBMITTED / ACCEPTED / REJECTED |
Indexes: requestRoomId, studentProfileId, status.

**ProposalAttachment** — fileName, storageKey, mimeType, sizeBytes, type.

**Acceptance** — the "match" record.
| Field | Notes |
|---|---|
| requestRoomId | **@unique** → a room can be accepted only once |
| proposalId | **@unique** → a proposal can be accepted only once |
| clientProfileId, studentProfileId | `onDelete: Restrict` — protects the match history |
| acceptedAt | default now |
It is also the **authorization proof** for contact unlocking.

### Supporting

**Notification** — userId (cascade), type, title, message (Text), `data Json?`, link, isRead, readAt. Index `(userId, isRead)` = "my unread notifications"; index on createdAt for ordering.
**StudentVerification** — userId, college, studentIdNumber, idCardStorageKey (Prisma field mapped with `@map("idCardUrl")` to the existing column, so no migration was needed; holds the private storage key of the uploaded ID card), status, adminNote.
**Report** — reporterId (Restrict), reportedUserId? (SetNull), reportedRequestRoomId? (SetNull), reason, `status String` default "PENDING" (a plain string, not an enum).

## 4. Delete behaviour (referential actions)

| If you delete… | Then… |
|---|---|
| a User | profiles, notifications, verifications are deleted (Cascade); **blocked** if they filed reports (Restrict) or have acceptances via profile (Restrict on Acceptance) |
| a Category | its subcategories cascade — but **blocked** if any RequestRoom uses it (Restrict) |
| a Subcategory | **blocked** if a StudentService or RequestRoom uses it |
| a RequestRoom | invites, skills, media, proposals, acceptance cascade; reports keep a NULL reference |
| a Proposal | attachments and acceptance cascade |

Note: the application has **no hard-delete endpoints** for users, rooms, categories — only status/active toggles (soft disable). Hard deletes exist only for StudentService, Portfolio and (internally) RequestInvite.

## 5. How data is created, read, updated, deleted (CRUD map)

| Entity | Create | Read | Update | Delete |
|---|---|---|---|---|
| User + profile | `POST /api/auth/register` (transaction) | `/api/auth/me`, `/api/students/me`, `/api/clients/me`, admin list | `PUT /api/students/me`, `PUT /api/clients/me`, admin `PATCH /api/admin/users` | — (deactivate instead) |
| StudentService | `POST /api/students/me/services` (upsert) | `GET` same, public `/api/students` | upsert | `DELETE` same |
| Skill / StudentSkill | upsert on profile save / room create; admin `POST` | `/api/skills`, admin GET | admin `PATCH isActive` | StudentSkill rows replaced on profile save |
| Portfolio | `POST /api/user/portfolio` | `GET` same, public profile | — | `DELETE` same |
| RequestRoom (+skills, media, invites) | `POST /api/requests` (transaction) | `/api/requests`, `/api/requests/my`, `/api/requests/[id]`, admin | `PUT /api/requests/[id]` (API only, no UI), cancel, admin status | — |
| RequestInvite | room create; `POST .../selected-students` (delete-all + createMany) | eligible-students | replace | replace |
| Proposal (+attachments) | `POST /api/requests/[id]/proposals` | `/api/proposals/my`, `/api/requests/[id]/proposals`, `/api/proposals/[id]` | `PUT /api/proposals/[id]`; status via accept | cascade only |
| Acceptance | `POST /api/proposals/[id]/accept` | contact route, `/api/requests/my` | — | — |
| Notification | side-effect of many routes | `GET /api/notifications` | `PATCH` mark read | — |
| StudentVerification | `POST /api/user/verification` | admin GET, `/api/students/me` | admin `POST` approve/reject | — |
| Category / Subcategory | admin `POST` | `/api/categories`, subcategories | admin `PATCH` | — |
| Report | `POST /api/reports` (no UI) | admin GET | admin PATCH | — |

## 6. Data consistency techniques used

1. **Transactions** (`prisma.$transaction`) for every multi-table write: register, create room, submit/edit proposal, accept, verification submit/review, invite replacement, profile save.
2. **Unique constraints** enforce business rules at the DB level: one proposal per student per room, one acceptance per room/proposal, one service per subcategory per student, unique emails/slugs.
3. **Optimistic conditional update** (`updateMany where status = 'OPEN'`) for acceptance.
4. **Decimal** for money (no floating-point rounding in storage).
5. **Restrict** foreign keys to protect history (acceptances, taxonomy in use).

## 7. Query optimisation present

- Indexes aligned to the hottest filters (see above).
- `select` instead of full rows on list endpoints; `take` limits (40 rooms, 48 students, 30 notifications).
- `Promise.all` for independent queries (home page, admin stats, notifications).
- `_count` aggregates instead of loading child rows.

**Weak spots to admit:** `contains` + `mode: insensitive` searches (`ILIKE '%term%'`) cannot use B-tree indexes (would need `pg_trgm`/full-text search); no pagination beyond the fixed `take`; admin user/room lists have no limit; the redundant `User.email` index.

## 8. Current state of the connected database [Executed, read-only counts]

At audit time: Category 10, Subcategory 43, Skill 25 — **every other table is empty (0 users)**. Run `node --env-file=.env scripts/seed.mjs` before any demo (doc 12).
