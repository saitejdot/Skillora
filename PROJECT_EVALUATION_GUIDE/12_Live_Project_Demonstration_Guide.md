# 12 — Live Project Demonstration Guide

Target length: **12–15 minutes** of demo + questions. Goal: show the full **Request Room → proposal → acceptance → contact unlock** loop, prove privacy/authorization, then the admin console.

---

## 0. Preparation (do this the day before AND re-check 1 hour before)

### 0.1 Seed the database (mandatory — see audit finding C1)
At audit time the connected database had **no users**. Every demo login fails until you seed.

```powershell
node --env-file=.env scripts/seed.mjs
```
Expected output ends with `Seeding finished successfully!`. The seed uses upserts (safe to re-run) and creates:
- **Admin:** `admin@skillora.edu` / `admin123`
- **8 students** (password `password123`): `aarav.sharma@lpu.in` (Web/API dev), `priya.verma@cuchd.in` (Logo, UI/UX), `arjun.reddy@iith.ac.in` (AI chatbot, Backend), `ananya.iyer@vit.ac.in` (Video editing, Reels, Motion graphics), `rahul.mehta@lpu.in`, `sneha.nair@vit.ac.in`, `karthik.rao@iith.ac.in`, `neha.patel@cuchd.in`
- **4 clients** (password `password123`): `vikram.malhotra@client.in`, `meera.kapoor@client.in`, `rohan.desai@client.in`, `kavya.menon@client.in`
- **3 sample rooms** (only if no rooms exist yet):
  1. Vikram — *Product Launch Demo Video & 3 Highlight Cuts* — ALL_PROVIDERS, Video Editing, ₹12,000, proposals due **+10 days**; Ananya's proposal ₹9,500.
  2. Rohan — *Next.js Investor Showcase & Waitlist Portal for FinEdge* — **DYNAMIC_SELECTION**, invites **Aarav and Arjun**, ₹18,000, proposals due **+5 days**; Aarav's proposal ₹15,000 (Arjun has not bid yet).
  3. Meera — *Minimalist Packaging & Brand Logo Refresh* — already **ACCEPTED**, Priya ₹6,500.

⚠ Deadlines are relative to the seeding time. **Seed within 4 days of the evaluation**, or room 2 will be closed for proposals. The seed does **not** recreate rooms if any room exists — if you rehearse the acceptance step, room 2 is consumed. Options: (a) rehearse on a separate Neon branch, or (b) in the real demo create a fresh room live (Step 3 alternative).

### 0.2 Start the app
```powershell
npm run build
```
```powershell
npm start
```
Open `http://localhost:3000`. (`NEXTAUTH_URL` in `.env` is `http://localhost:3000` — keep that port.)

### 0.3 Windows to have ready
- Browser window 1 (normal) and window 2 (**private/incognito**) so you can be logged in as two different users at once.
- VS Code open at: `prisma/schema.prisma`, `src/lib/auth.ts`, `src/app/api/proposals/[id]/accept/route.ts`, `src/app/api/requests/[id]/proposals/route.ts`, `src/app/api/users/[userId]/contact/route.ts`.
- Optional: browser DevTools → Network tab to show API calls and status codes.

### 0.4 Smoke test (5 minutes)
Log in once as admin, Rohan, Arjun, Aarav. If any fails → re-run the seed.

---

## 1. Demo script

| # | Page / action | What should happen | Concept to explain | Evidence to show |
|---|---|---|---|---|
| 1 | Open `/` as a guest | Hero, category grid, featured verified students | **Server Component** queries Prisma directly (`src/app/page.tsx`); SEO; `force-dynamic` | View source shows rendered HTML |
| 2 | Click a category, then a student card → `/students/<id>` | Public profile with skills, services, ₹ starting prices, portfolio. **No email/phone** | Privacy-by-`select` | DevTools → `GET /api/students` response has no email/phone |
| 3 | `/explore` → filter by category / "Verified only" / search "Next.js" | List updates | Client component + `GET /api/students?…` + Prisma `OR`/`contains` filters | Network tab |
| 4 | Window 2: log in as **Arjun** (`arjun.reddy@iith.ac.in`) | Redirect to student dashboard; bell shows "Invited to Request Room" | NextAuth credentials → bcrypt → JWT cookie; notifications polling | Application tab → `next-auth.session-token` cookie (HttpOnly) |
| 5 | Arjun → **Discover Requests** | Sees room 2 (invited, dynamic) and other open rooms; **does not** see Aarav's ₹15,000 quote | Feed filter: ALL_PROVIDERS OR invited DYNAMIC; only own proposal included | `src/app/api/requests/route.ts` lines ~54–78, 155–167 |
| 6 | Arjun opens room 2 → fill proposal (idea & approach ≥ 20 chars, ₹14,000, 7 days) → Submit | "Proposal submitted!…" | Server re-checks: OPEN, deadline, **invite**, duplicate (409); transaction + notification | `src/app/api/requests/[id]/proposals/route.ts` |
| 7 | Window 1: log in as **Rohan** (`rohan.desai@client.in`) → My Request Rooms → room 2 | Both proposals (Aarav ₹15,000 and Arjun ₹14,000) side by side; Arjun's appears within ~10 s if the page was already open | Owner-only proposals endpoint (anti-IDOR); 10-s polling | `GET /api/requests/<id>/proposals` every 10 s in Network tab |
| 8 | Rohan → **Accept** Arjun → confirm | Room becomes ACCEPTED; Arjun's proposal ACCEPTED, Aarav's REJECTED; Arjun's **email & mobile** appear | **Transaction**, conditional `updateMany`, `@unique` on Acceptance, 409 on conflict | Open `src/app/api/proposals/[id]/accept/route.ts` and walk through it |
| 9 | Window 2 (Arjun) → bell / My Proposals | "Proposal Accepted & Contact Unlocked!"; Rohan's email & phone visible | Contact unlock requires an `Acceptance` row | `src/app/api/users/[userId]/contact/route.ts` |
| 10 | **Security proof 1** — still as Arjun, open in the address bar `/api/requests/<room-1-id>/proposals` | `{"error":"Forbidden: Client access required"}` (403) | Role check | JSON response |
| 11 | **Security proof 2** — log in (window 2) as **Vikram** (another client) and open `/dashboard/client/requests/<room-2-id>` | Error: Forbidden — not the owner | Object-level authorization | Network tab 403 |
| 12 | **Security proof 3** — as Aarav (rejected) open `/api/users/<Rohan's userId>/contact` *(optional)* | 403 "Contact details remain private…" | No acceptance → no contact | JSON |
| 13 | Log out → `/dashboard/client` | Redirect to `/login?callbackUrl=…`; any API → 401 | Session required | |
| 14 | Log in as **admin** → `/admin` | Stats: users, rooms, proposals, matches, accepted volume ₹ | `Promise.all` of counts + `aggregate _sum` | `src/app/api/admin/stats/route.ts` |
| 15 | Admin → Categories → toggle a subcategory off/on; Skills → add "Flutter" | Instantly reflected; inactive subcategories vanish from public dropdowns | Soft-disable instead of delete; `Restrict` FKs | |
| 16 | Admin → Users → deactivate Aarav; try to log in as Aarav | "This account has been deactivated" | `isActive` checked at login **and** on every API call | `src/lib/auth.ts getCurrentUser` |
| 17 | Re-activate Aarav | | | |
| 18 | DevTools device toolbar → iPhone width on `/` and a dashboard | Layout collapses; mobile menu button | Tailwind responsive breakpoints | |

### Optional (if time permits)

- **Create a room live** (as Kavya `kavya.menon@client.in`): New Request Room → Programming & Tech / Web Development → choose **Dynamic Selection** → student cards load → select Aarav → upload a small PDF → Publish. Shows: dependent dropdowns, Zod validation (try a 5-character title → error), private upload, invite notification. *This is also your fallback if room 2 was already used.*
- **Verification flow:** register a new student → Profile & Verification → submit ID number + upload an ID card image or PDF → admin `/admin/verifications` → Approve → student's bell shows approval and badge appears.
- **Private media:** open a room with an uploaded file; show the URL is `/api/media/access?key=…` and that logging out makes it return 401.

---

## 2. What NOT to demonstrate (unstable or not implemented)

| Feature | Why |
|---|---|
| **Forgot password / Reset password** | UI only — shows "Password Updated!" but nothing happens (H3). If asked, say it's a planned feature. |
| Reporting a user/room | No UI exists (API only). |
| Editing a Request Room | No UI; API lacks validation. |
| Removing a proposal attachment | Not supported. |
| Admin changing a room from ACCEPTED back to OPEN | Creates inconsistent data (M4). |
| Admin deactivating/demoting **their own** account | You'd lock yourself out. |
| Uploading large videos (> ~20 MB) | Whole file is buffered in memory on access (M5); keep demo files small. |
| `/login?callbackUrl=https://...` | Open redirect (M1) — don't draw attention to it unless asked about weaknesses. |
| Anything involving payments, chat, reviews | Not implemented. |

---

## 3. One-minute closing statement (adapt in your own words)

"Skillora is a Next.js 16 + PostgreSQL marketplace whose core is a private Request Room. All rules — roles, ownership, participation mode, deadlines — are enforced on the server; competing quotes and contact details are never exposed; and acceptance is a single ACID transaction protected by a conditional update and unique constraints so a room can only ever be awarded once. The main things I'd add next are payments and delivery tracking, real password reset, rate limiting, automated tests, and real-time updates instead of polling."

---

## 4. Troubleshooting during the demo

| Symptom | Likely cause | Fix |
|---|---|---|
| "No account found with this email address." | DB not seeded | `node --env-file=.env scripts/seed.mjs` |
| Room 2 says submissions locked | Proposal deadline passed | Create a new room live |
| Accept returns "already accepted" | Room used in rehearsal | Use a new room |
| Pages load but lists empty | DB connection issue / wrong `DATABASE_URL` | Check `.env`, network |
| After login, redirected to wrong port | `NEXTAUTH_URL` mismatch | Run on port 3000 |
| Upload fails in production mode | `AWS_*` storage variables missing | Check `.env` |
