# Skillora — Student Freelance Request Room Marketplace

> **Tagline:** *Your skills. Your opportunities. Your marketplace.*

Skillora is a full-stack Indian college student freelance marketplace built with Next.js App Router, PostgreSQL, Prisma ORM, and Auth.js (NextAuth). Clients browse verified university talent across 10 categories, create private **Request Rooms** in **Indian Rupees (₹ INR)**, compare confidential student proposals, select one provider, and unlock direct email and mobile contact information.

---

## Key Architecture & Workflows

### 1. Request Room Workflow (Core Feature)
- **Browse Talent & Categories:** Clients explore 10 primary categories and dynamic PostgreSQL-backed subcategories, inspect student profiles, skills, offered services, and past portfolios.
- **Create Request Room:** Clients publish a project brief with category, subcategory, ₹ INR max budget, proposal deadline, work deadline, required skills, reference links, and private reference files/videos.
- **Two Participation Modes:**
  - **All Service Providers (`ALL_PROVIDERS`):** Open to any active student offering the Request Room's selected subcategory.
  - **Dynamic Selection (`DYNAMIC_SELECTION`):** Client browses matching student cards and invites specific students. Unselected students are blocked at the API level.

### 2. Proposal Privacy & Anti-IDOR Enforcement
- Competing proposals and ₹ quotations are **strictly private**.
- `GET /api/requests/[id]/proposals` allows **only** the authenticated Request Room owner (`CLIENT`).
- Students can only read and edit (`PUT /api/proposals/[id]`) their **own** proposal (`GET /api/proposals/my`) prior to the `proposalDeadline`.

### 3. Single-Acceptance Transaction & Contact Unlocking
- Clients review and compare proposals side-by-side and choose one student based on their own judgment (no auto-selection).
- Accepting a proposal (`POST /api/proposals/[id]/accept`) runs atomically inside `prisma.$transaction`:
  1. Locks the `RequestRoom` status to `ACCEPTED` (`updateMany` where `status = OPEN`).
  2. Creates a unique `Acceptance` record (`requestRoomId` + `proposalId` unique constraints prevent race conditions).
  3. Marks the selected proposal `ACCEPTED` and competing proposals `REJECTED`.
  4. Sends notifications and unlocks `GET /api/users/[userId]/contact` strictly for the matched Client and Student.

### 4. Private Media Storage
- `src/lib/storage.ts` provides a modular S3-compatible private bucket abstraction (configured for Neon Object Storage `assets` bucket via `@aws-sdk/client-s3` with `forcePathStyle: true`, plus a local `.private-uploads/` fallback for offline/dev testing).
- Files are never exposed publicly; `/api/media/access` verifies session & Request Room / Proposal authorization and supports HTTP Byte-Range streaming for videos.

---

## Technology Stack

- **Frontend:** React 19, Next.js 16 (App Router), Tailwind CSS, Lucide Icons
- **Backend:** Next.js Route Handlers, Server-side RBAC, Zod validation
- **Database:** Neon Lakebase PostgreSQL + Prisma ORM v5.22 (`@prisma/adapter-neon` over WSS/port 443)
- **Auth:** NextAuth.js v4 (JWT session + salted `bcryptjs`)
- **Private Storage:** S3-compatible private bucket (`@aws-sdk/client-s3`)

---

## Setup, Migration & Seed Commands

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Generate Prisma Client:**
   ```bash
   npx prisma generate
   ```
3. **Apply Database Schema (Neon HTTP/WebSocket-safe migration):**
   ```bash
   node --env-file=.env scripts/migrate-v2.mjs
   ```
4. **Seed 10 Categories, Subcategories, Indian Students, Clients & Sample Request Rooms:**
   ```bash
   node --env-file=.env scripts/seed.mjs
   ```
5. **Run Development Server:**
   ```bash
   npm run dev
   ```

---

## Production Deployment

- Use Node.js 20.9 or newer.
- Configure `DATABASE_URL` (pooled PostgreSQL URL), `DATABASE_URL_UNPOOLED` (direct URL), and a unique `NEXTAUTH_SECRET`. Set `NEXTAUTH_URL` to the production origin when it is not inferred by the hosting platform.
- Configure `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_S3_BUCKET`, and `AWS_ENDPOINT_URL_S3` for the private S3-compatible bucket. Production uploads do not fall back to local disk storage.
- Apply the database schema/migration before deploying the application, then run `npm ci` and `npm run build`. Start the built app with `npm start`.
- Development and production builds use separate Next.js output directories to prevent concurrent servers from serving mismatched chunks.

---

## Demo Accounts (Fictional Indian Accounts for Testing)

| Role | Name / University / Org | Email | Password |
|---|---|---|---|
| **Admin** | Skillora Administrator | `admin@skillora.edu` | `admin123` |
| **Student** | Aarav Sharma (LPU) | `aarav.sharma@lpu.in` | `password123` |
| **Student** | Priya Verma (Chandigarh Univ.) | `priya.verma@cuchd.in` | `password123` |
| **Student** | Arjun Reddy (IIT Hyderabad) | `arjun.reddy@iith.ac.in` | `password123` |
| **Student** | Ananya Iyer (VIT Vellore) | `ananya.iyer@vit.ac.in` | `password123` |
| **Client** | Vikram Malhotra (TechPulse Delhi) | `vikram.malhotra@client.in` | `password123` |
| **Client** | Meera Kapoor (Blossom Organics Mumbai) | `meera.kapoor@client.in` | `password123` |
| **Client** | Rohan Desai (FinEdge Labs Bengaluru) | `rohan.desai@client.in` | `password123` |
