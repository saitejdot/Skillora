# 08 — Important Code Explanation

Study these files in this order. If you understand these 12, you understand Skillora.

| Priority | File | Why it matters |
|---|---|---|
| 1 | `prisma/schema.prisma` | The whole data model |
| 2 | `src/lib/prisma.ts` | How the app talks to the database |
| 3 | `src/lib/auth-options.ts` | How login and the session token work |
| 4 | `src/lib/auth.ts` | How every API checks "who are you and are you allowed?" |
| 5 | `src/lib/validations.ts` | All input rules (Zod) |
| 6 | `src/app/api/auth/register/route.ts` | Transactional sign-up |
| 7 | `src/app/api/requests/route.ts` | Discovery feed (privacy filter) + room creation |
| 8 | `src/app/api/requests/[id]/proposals/route.ts` | Eligibility enforcement + proposal privacy |
| 9 | `src/app/api/proposals/[id]/accept/route.ts` | The atomic acceptance |
| 10 | `src/app/api/users/[userId]/contact/route.ts` | Contact unlock |
| 11 | `src/lib/storage.ts` + `src/app/api/media/*` | Private files |
| 12 | `src/app/dashboard/client/requests/[id]/page.tsx` | Main client UI, polling, accept button |

---

## 1. `src/lib/prisma.ts` — one shared database client

```ts
if (typeof WebSocket === "undefined") {
  neonConfig.webSocketConstructor = ws;          // Node has no global WebSocket in some versions
}
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return new PrismaClient({ log: [...] });  // fallback: normal driver
  const pool = new Pool({ connectionString });   // Neon serverless pool (WebSocket)
  const adapter = new PrismaNeon(pool);          // plug the pool into Prisma
  return new PrismaClient({ adapter, log: [...] });
}
export const prisma = globalForPrisma.prisma ?? createPrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```
**In simple words:** create the Prisma client once and reuse it. In development, Next.js reloads modules on every save; storing the client on `globalThis` stops it from opening a new DB pool each time (which would exhaust connections). The Neon adapter sends SQL over a WebSocket on port 443.

---

## 2. `src/lib/auth-options.ts` — login + JWT

```ts
async authorize(credentials) {
  const user = await prisma.user.findUnique({
    where: { email: credentials.email.toLowerCase().trim() },
    include: { studentProfile: { select: { id: true } }, clientProfile: { select: { id: true } } },
  });
  if (!user) throw new Error("No account found with this email address.");
  if (!user.isActive) throw new Error("This account has been deactivated...");
  const ok = await bcrypt.compare(credentials.password, user.passwordHash);
  if (!ok) throw new Error("Incorrect password. Please try again.");
  return { id: user.id, role: user.role, studentProfileId: ..., clientProfileId: ..., ... };
}
...
session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
callbacks: {
  async jwt({ token, user, trigger, session }) {
    if (user) { token.id = user.id; token.role = user.role; ... }          // at login
    if (trigger === "update" && session) { /* refresh name/avatar/profile ids */ }
    return token;
  },
  async session({ session, token }) { session.user.id = token.id; session.user.role = token.role; ... }
}
```
**In simple words:** `authorize` is the password check. Whatever it returns goes into the **JWT** (`jwt` callback), and from the JWT into the `session` object the frontend reads with `useSession()`. Nothing is stored in a sessions table — the token itself (encrypted with `NEXTAUTH_SECRET`, in an HTTP-only cookie) is the session.

**Be ready for:** "Different error messages for 'no account' vs 'wrong password' reveal which emails are registered (user enumeration)." — true, improvement in doc 09.

---

## 3. `src/lib/auth.ts` — the authorization "middleware"

```ts
export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const dbUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: {...} });
  if (!dbUser || !dbUser.isActive) return null;      // deactivated users are rejected immediately
  return { id, role, isActive, studentProfileId, clientProfileId, ... };
}
export async function requireAuth()    { const u = await getCurrentUser(); if (!u) throw new Error("Unauthorized"); return u; }
export async function requireStudent() { const u = await requireAuth(); if (u.role !== "STUDENT") throw new Error("Forbidden: Student access required"); return u; }
export async function requireClient()  { ... "CLIENT" ... }
export async function requireAdmin()   { ... "ADMIN" ... }
```
And in every route:
```ts
} catch (error: any) {
  const status = error.message?.includes("Forbidden") ? 403
               : error.message === "Unauthorized" ? 401 : 500;
  return NextResponse.json({ error: error.message }, { status });
}
```
**In simple words:** each API's first line is `await requireX()`. It decodes the cookie, **re-reads the user from the database**, and throws if not logged in (401) or wrong role (403). Re-reading the DB means the role/active flag can't be faked or go stale even though the JWT lives 30 days. **Authentication** = "who are you" (`requireAuth`); **authorization** = "may you do this" (`requireClient` + ownership checks inside routes).

---

## 4. `src/lib/validations.ts` — Zod schemas

```ts
export const proposalSchema = z.object({
  proposedIdea: z.string().min(20, "Proposed idea must be at least 20 characters"),
  approach: z.string().min(20, ...),
  quotation: z.coerce.number().min(100, "Quotation must be at least ₹100").max(10000000, ...),
  estimatedDurationDays: z.coerce.number().int().min(1).max(365),
  portfolioLinks: z.array(z.string().url("Invalid portfolio URL")).optional().default([]),
  attachments: z.array(proposalAttachmentInputSchema).optional().default([]),
});
```
**In simple words:** never trust the browser. The server re-validates every body; `z.coerce.number()` turns `"5000"` into `5000`; `.default([])` fills missing arrays. Routes return the **first** error message with status 400.

---

## 5. `src/app/api/auth/register/route.ts` — transactional sign-up

```ts
const passwordHash = await bcrypt.hash(password, 10);
const created = await prisma.$transaction(async (tx) => {
  const user = await tx.user.create({ data: { fullName, email: cleanEmail, passwordHash, role, ... } });
  if (role === "STUDENT") await tx.studentProfile.create({ data: { userId: user.id, university, ... } });
  else                    await tx.clientProfile.create({ data: { userId: user.id, organizationName, ... } });
  return { user, ... };
});
```
**In simple words:** user and profile are created together or not at all, so there is never a user without its profile. `10` is the bcrypt *cost factor* (2¹⁰ rounds).

---

## 6. `src/app/api/requests/route.ts` — the discovery privacy filter (GET)

```ts
const where: any = { status: "OPEN", proposalDeadline: { gte: new Date() } };
if (authUser.role === "STUDENT") {
  const invitedFilter = { participationMode: "DYNAMIC_SELECTION",
                          invites: { some: { studentProfileId: studentProfile.id } } };
  const allProvidersFilter: any = { participationMode: "ALL_PROVIDERS" };
  if (eligibleOnly) allProvidersFilter.subcategoryId = { in: Array.from(offeredSubcategoryIds) };
  where.AND = [{ OR: [allProvidersFilter, invitedFilter] }];
}
...
proposals: { where: { studentProfileId: studentProfile.id }, select: {...} },   // only MY proposal
clientProfile: { select: { id, organizationName, user: { select: { id, fullName, avatar } } } }, // no email/phone
```
**In simple words:** a student only ever sees (a) open rooms for everyone and (b) private rooms they were invited to. The nested `proposals` include is filtered to **their own** proposal, so competing quotes can never leak through this endpoint.

### Room creation (POST) — key part
```ts
const room = await prisma.$transaction(async (tx) => {
  const createdRoom = await tx.requestRoom.create({ data: {...status: "OPEN", currency: "INR"} });
  for (const rawSkill of requiredSkills) {
    const sk = await tx.skill.upsert({ where: { slug }, create: { name, slug }, update: {} });
    await tx.requestSkill.upsert({ where: { requestRoomId_skillId: {...} }, create: {...}, update: {} });
  }
  if (media.length) await tx.requestMedia.createMany({ data: media.map(...) });
  if (participationMode === "DYNAMIC_SELECTION") {
    const validStudents = await tx.studentProfile.findMany({ where: { id: { in: ids }, isPublic: true, user: { isActive: true, role: "STUDENT" } } });
    await tx.requestInvite.createMany(...);
    await tx.notification.createMany(...);   // REQUEST_INVITE
  }
  return createdRoom;
});
```

---

## 7. `src/app/api/requests/[id]/proposals/route.ts` — who may bid

```ts
if (room.status !== "OPEN") return 400;
if (new Date() > room.proposalDeadline) return 400;
if (room.participationMode === "ALL_PROVIDERS") {
  const offering = await prisma.studentService.findUnique({
    where: { studentProfileId_subcategoryId: { studentProfileId, subcategoryId: room.subcategoryId } } });
  if (!offering || !offering.isActive) return 403;
} else {
  const invite = await prisma.requestInvite.findUnique({
    where: { requestRoomId_studentProfileId: { requestRoomId: room.id, studentProfileId } } });
  if (!invite) return 403;
}
const existing = await prisma.proposal.findUnique({ where: { requestRoomId_studentProfileId: {...} } });
if (existing) return 409;
```
**In simple words:** the UI hides the form when you're not eligible, but the **server re-checks everything** — status, deadline, eligibility, duplicate. `studentProfileId_subcategoryId` is the name Prisma generates for the composite unique key. The GET handler in the same file returns 403 unless `room.clientProfileId === authUser.clientProfileId` → classic **anti-IDOR** check.

---

## 8. `src/app/api/proposals/[id]/accept/route.ts` — atomic acceptance (MOST IMPORTANT)

```ts
const result = await prisma.$transaction(async (tx) => {
  const lockedRoom = await tx.requestRoom.updateMany({
    where: { id: room.id, status: "OPEN" },     // conditional update = optimistic lock
    data:  { status: "ACCEPTED" },
  });
  if (lockedRoom.count === 0) throw new Error("CONFLICT: This Request Room was already accepted or closed.");

  const acceptance = await tx.acceptance.create({ data: { requestRoomId, proposalId, clientProfileId, studentProfileId } });
  await tx.proposal.update({ where: { id: proposal.id }, data: { status: "ACCEPTED" } });
  await tx.proposal.updateMany({ where: { requestRoomId: room.id, id: { not: proposal.id } }, data: { status: "REJECTED" } });
  await tx.notification.createMany(/* losers */);
  await tx.notification.create(/* winner */);
  return { acceptance };
});
...
catch (error) {
  if (error.message?.startsWith("CONFLICT:") || error.code === "P2002") return 409;
}
```
**In simple words:**
- `updateMany ... where status = OPEN` only succeeds for the **first** request; PostgreSQL row locks make the second one see `count = 0`.
- If anything throws inside the callback, **everything is rolled back** (no half-accepted room).
- `P2002` = Prisma "unique constraint failed" — the `@unique` on `Acceptance.requestRoomId` is a second safety net.
- This is **ACID**: Atomic (all-or-nothing), Consistent (constraints hold), Isolated (row lock), Durable (committed in Postgres).

---

## 9. `src/app/api/users/[userId]/contact/route.ts` — contact unlock

```ts
if (authUser.role === "CLIENT" && authUser.clientProfileId && targetUser.studentProfile?.id) {
  acceptedMatch = await prisma.acceptance.findFirst({
    where: { clientProfileId: authUser.clientProfileId, studentProfileId: targetUser.studentProfile.id } });
} else if (authUser.role === "STUDENT" && ...) { /* mirror */ }
if (!acceptedMatch) return 403 "Contact details remain private until a proposal is accepted...";
return { contact: { email, phone, acceptedAt, requestRoomId } };
```
**In simple words:** the `Acceptance` row is the "permission slip". No acceptance between *these two* profiles → no email/phone.

---

## 10. `src/lib/storage.ts` + `src/app/api/media/*` — private files

```ts
export async function uploadPrivateFile({ buffer, fileName, mimeType, prefix }) {
  const storageKey = `${prefix}/${crypto.randomUUID()}-${sanitizeFileName(fileName)}`;
  const s3 = getS3Config();                  // null in dev if AWS keys missing; throws in production
  if (s3) { await s3.client.send(new PutObjectCommand({ Bucket, Key: storageKey, Body: buffer, ContentType: mimeType })); return ...; }
  // dev fallback: write to .private-uploads/<storageKey>
}
```
- `validateUploadFile(mime, size)` — allow-list of MIME types + per-type size limit.
- `sanitizeFileName` — keeps only `[a-zA-Z0-9._-]`, max 100 chars (prevents path tricks).
- `/api/media/access` refuses keys containing `..` (path traversal), finds which DB record owns the key, checks the caller's right, then streams the file. For `Range` requests it returns only the requested byte slice with **206 Partial Content** so `<video>` can seek.

---

## 11. `src/app/dashboard/layout.tsx` — client-side route guard

```tsx
const { data: session, status } = useSession();
if (status === "loading") return <Spinner/>;
if (!session?.user) { router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`); return null; }
const currentNavItems = isStudent ? studentNavItems : isClient ? clientNavItems : adminNavItems;
```
**In simple words:** this improves UX (redirect + role menu) but is **not** a security boundary — anyone can download the JavaScript. Security lives in the API routes.

---

## 12. `src/app/dashboard/client/requests/[id]/page.tsx` — live proposal board

```tsx
useEffect(() => {
  const refreshWhenVisible = () => { if (document.visibilityState === "visible") void refreshProposals(); };
  const interval = window.setInterval(refreshWhenVisible, 10000);
  window.addEventListener("focus", refreshWhenVisible);
  document.addEventListener("visibilitychange", refreshWhenVisible);
  return () => { clearInterval(interval); removeEventListener(...); };   // cleanup on unmount
}, [refreshProposals, roomId]);
```
**In simple words:** *short polling* — every 10 s (only when the tab is visible) the page re-fetches proposals, so new bids appear without reloading. The cleanup function stops the timer when you leave the page (prevents memory leaks). `useCallback` keeps `refreshProposals` stable so the effect isn't re-subscribed on every render.

`handleAcceptProposal` → `confirm()` → `POST /api/proposals/<id>/accept` → `loadRoom()` → fetches `/api/users/<studentUserId>/contact` and shows the unlocked email/phone.

---

## 13. `src/app/api/students/me/route.ts` — efficient profile save (latest commit)

```ts
const normalizedSkills = skills?.reduce((m, raw) => { const slug = slugify(raw.trim()); if (slug && !m.has(slug)) m.set(slug, {name, slug}); return m; }, new Map());
await prisma.$transaction(async (tx) => {
  await tx.user.update(...);
  const sp = await tx.studentProfile.upsert(...);
  await tx.studentSkill.deleteMany({ where: { studentProfileId: sp.id } });
  await tx.skill.createMany({ data: [...], skipDuplicates: true });   // 1 query instead of N upserts
  const saved = await tx.skill.findMany({ where: { slug: { in: slugs } } });
  await tx.studentSkill.createMany({ data: saved.map(...), skipDuplicates: true });
}, { maxWait: 10_000, timeout: 15_000 });
```
**In simple words:** replaces "N round-trips per skill" with a few bulk queries — important because each query to a remote serverless DB costs network latency. The transaction timeout is raised because interactive transactions default to 5 s.

---

## 14. Small helpers worth knowing

- `src/lib/utils.ts`: `formatPrice` (Indian `en-IN` ₹ formatting, e.g. ₹12,000), `formatDate`, `slugify` ("Premiere Pro" → `premiere-pro`), `formatFileSize`, `cn`.
- `src/types/next-auth.d.ts`: TypeScript **module augmentation** so `session.user.role` is typed.
- Money conversion pattern: Prisma returns `Decimal` objects; routes do `Number(room.maxBudget)` before sending JSON.
