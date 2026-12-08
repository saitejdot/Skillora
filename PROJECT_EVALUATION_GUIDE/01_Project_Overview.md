# 01 — Project Overview: Skillora

> **How to read this guide.** Documents 01–10 teach you the project. Document 11 is the viva question bank, 12 is the live-demo script, and 13 is the final audit report. Every claim is tagged where it matters:
> - **[Inspected]** — confirmed by reading the source code.
> - **[Executed]** — confirmed by running a command (build, lint, type-check) or calling the running app.
> - **[Not verified]** — could not be tested in this audit (explained in doc 13).

---

## 1. What is Skillora?

Skillora is a **full-stack web marketplace that connects Indian college students who offer freelance skills (video editing, web development, design, tutoring, etc.) with clients who need small projects done**.

The tagline in the code (`README.md`, `src/app/layout.tsx`) is: *"Your skills. Your opportunities. Your marketplace."*

The central idea is the **Request Room**:

1. A **client** opens a private "Request Room" describing a job — title, category/subcategory, maximum budget in ₹ INR, a proposal deadline, a work deadline, required skills, reference links and private reference files.
2. **Students** who are eligible submit a **private proposal** — their idea, approach, a ₹ quotation, estimated days, portfolio links and attachments.
3. Students **cannot see each other's proposals or quotes** (sealed-bid style).
4. The client compares all proposals and **accepts exactly one**.
5. Acceptance **atomically** locks the room, rejects every other proposal, notifies everyone, and **unlocks the email and mobile number** of the client and the chosen student — but only to each other.

The platform deliberately **does not handle payments or project delivery**. After the match, the two parties work together directly.

## 2. What problem does it solve?

| Problem | How Skillora addresses it |
|---|---|
| Students have skills but no trusted place to earn from small jobs | Public student profiles, services offered, portfolios, verification badge |
| Clients get spammed when they post their phone/email publicly | Contact details stay hidden until the client accepts a proposal (`/api/users/[userId]/contact`) |
| On open job boards, bidders see and undercut each other's prices | Proposals are visible only to the room owner; the API never returns competing proposals to students |
| Clients want to invite only specific people | **Dynamic Selection** mode: only invited students can see or bid on the room |
| Fake "students" | Student verification workflow: student submits college + ID number + an uploaded ID card image/PDF, admin approves/rejects |
| Two acceptances clicked at once / double booking | Acceptance runs in a database transaction with a conditional update and unique constraints |

## 3. Who are the users?

The `Role` enum in `prisma/schema.prisma` defines exactly three roles:

| Role | Who | What they can do |
|---|---|---|
| `STUDENT` | College students | Build a profile, add skills, list services per subcategory, add portfolio items, request verification, discover Request Rooms, submit/edit proposals, see client contact after acceptance |
| `CLIENT` | Individuals/startups/businesses | Browse students, create Request Rooms (two participation modes), upload private reference files, invite students, compare proposals, accept one, cancel rooms, see student contact after acceptance |
| `ADMIN` | Platform moderator | Dashboard statistics, approve/reject student verifications, activate/deactivate users, manage categories, subcategories and skills, moderate Request Rooms, resolve reports |

A user has **one role**, chosen at registration (Student or Client). Admin accounts are created by the seed script, not by registration.

## 4. Main objectives

1. Give students a credible portfolio + verification identity.
2. Let clients collect competing, **confidential** quotations.
3. Protect personal contact data until there is a mutual match.
4. Enforce all rules **on the server** (not only in the UI).
5. Keep the data model relational and consistent (PostgreSQL + Prisma, transactions, unique constraints).

## 5. What makes it more than a basic CRUD project?

Be ready to say these clearly — they are your strongest points:

1. **Role-based authorization on every API route** — helpers `requireAuth / requireStudent / requireClient / requireAdmin` in `src/lib/auth.ts` re-read the user from the database on each request, so a deactivated user is locked out immediately even with a valid JWT. **[Inspected]**
2. **Object-level authorization (anti-IDOR)** — routes check *ownership*, not just role. Example: `GET /api/requests/[id]/proposals` returns 403 unless `room.clientProfileId === authUser.clientProfileId`. **[Inspected]**
3. **Atomic proposal acceptance** — `POST /api/proposals/[id]/accept` uses `prisma.$transaction` + `updateMany({ where: { status: "OPEN" } })` as an optimistic lock + `@unique` on `Acceptance.requestRoomId` and `Acceptance.proposalId`. **[Inspected]**
4. **Two participation modes with server-side enforcement** — `ALL_PROVIDERS` (student must have an active service in that subcategory) vs `DYNAMIC_SELECTION` (student must have a `RequestInvite`). **[Inspected]**
5. **Privacy-by-design data selection** — public endpoints use Prisma `select` to never include `email`/`phone`. **[Executed]**: `/api/students` response contains no `email` or `phone` keys.
6. **Private file storage** — files go to a private S3-compatible bucket (Neon Object Storage, bucket `assets`), are served only through `/api/media/access` after an authorization check, with HTTP Range support for video. **[Inspected]**
7. **Validation with Zod** on registration, profiles, services, Request Rooms, proposals, verification and categories (`src/lib/validations.ts`). **[Inspected]**
8. **Notifications** stored in the database and polled by the navbar bell every 20 seconds. **[Inspected]**
9. **Admin moderation console** with statistics, verifications, users, taxonomy and room moderation. **[Inspected]**

## 6. Project history (from git)

| Commit | Date | Meaning |
|---|---|---|
| `ece9540` | — | *Initial commit: Skillora full-stack college freelance marketplace* — the **V1** design: Fiverr-style gigs, orders, deliveries, reviews, favourites (`prisma/init.sql`, `scripts/migrate.mjs`, `src/types/index.ts` are leftovers from V1) |
| `d107817` | 2026-12-02 | *Prepare Skillora for production deployment* — the big **V2 redesign**: removed orders/services/reviews APIs, introduced Request Rooms, proposals, acceptances, invites, private media, admin taxonomy, new Prisma schema, `schema-v2.sql`, `migrate-v2.mjs`, new seed |
| `3d57b22` | 2026-12-02 | *Refresh client proposals and optimize profile writes* — 10-second proposal polling for clients; student-profile save rewritten with `createMany`/`skipDuplicates` inside one transaction |

**Evaluator tip:** if asked "why are there `Order`/`Review` types in the repo?", answer honestly: the project pivoted from a gig/order model (V1) to a Request Room/proposal model (V2); `prisma/init.sql`, `scripts/migrate.mjs` and `src/types/index.ts` are V1 leftovers. The live schema is `prisma/schema.prisma`.

## 7. Important honesty notes before you present

- `SKILLORA_SRS_REPORT.txt` still describes the **V1** system (orders, reviews, "Customer" role, "Next.js 14"). It does **not** match the current code. If the SRS is part of your submission, update it or be ready to explain the pivot.
- **Forgot password / reset password pages are UI-only mock-ups.** No email is sent and no password changes (see doc 09/13).
- At the time of this audit, the connected Neon database contained categories, subcategories and skills but **zero users**, so the demo accounts in the README do not work until the seed script is run (see doc 12).
