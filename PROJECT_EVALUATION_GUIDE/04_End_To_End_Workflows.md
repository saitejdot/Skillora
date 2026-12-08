# 04 — End-to-End Workflows

Pattern used everywhere in Skillora:

> **User action → React component (`page.tsx`) → `fetch()` → Route handler (`src/app/api/.../route.ts`) → `require*()` auth helper → Zod validation → business rules → Prisma (→ Neon Postgres) → `NextResponse.json` → React `setState` → UI re-renders.**

---

## W0. What happens when someone opens the website

1. Browser requests `/`.
2. Next.js runs `RootLayout` (`src/app/layout.tsx`) and the **Server Component** `HomePage` (`src/app/page.tsx`).
3. `getHomeData()` runs two Prisma queries **in parallel** (`Promise.all`): active categories and 8 featured public students.
4. HTML is streamed to the browser. Client components then hydrate:
   - `Providers` → `SessionProvider` calls `GET /api/auth/session` to know if the user is logged in.
   - `Navbar` shows *Sign In / Join* (guest) or the role menu (logged in). `NotificationBell` starts polling `/api/notifications` every 20 s (logged-in only; for guests it gets 401).
   - `CategoryNav` calls `GET /api/categories` to render the category strip.

```mermaid
sequenceDiagram
  actor U as User
  participant B as Browser
  participant N as Next.js server
  participant DB as Neon Postgres
  U->>B: open https://site/
  B->>N: GET /
  N->>DB: category.findMany + studentProfile.findMany (parallel)
  DB-->>N: rows
  N-->>B: HTML (server-rendered)
  B->>N: GET /api/auth/session
  N-->>B: {} (guest) or {user:{id, role,...}}
  B->>N: GET /api/categories
  N->>DB: categories + subcategories + counts
  N-->>B: JSON → CategoryNav renders
```

---

## W1. Registration → automatic login

```mermaid
sequenceDiagram
  actor S as New user
  participant RP as register/page.tsx
  participant RA as POST /api/auth/register
  participant NA as /api/auth/[...nextauth]
  participant DB as Postgres
  S->>RP: fill form, click Create Account
  RP->>RA: JSON {fullName,email,phone,password,role,university|organizationName}
  RA->>RA: registerSchema.safeParse
  RA->>DB: user.findUnique(email)
  alt email exists
    RA-->>RP: 409 "account already exists"
  else new
    RA->>RA: bcrypt.hash(password,10)
    RA->>DB: $transaction{ user.create; studentProfile.create OR clientProfile.create }
    RA-->>RP: 201 {user}
    RP->>NA: signIn("credentials") (CSRF token + email + password)
    NA->>DB: authorize(): findUnique + bcrypt.compare
    NA-->>RP: Set-Cookie session token
    RP->>RP: router.push(student → /dashboard/student/profile | client → /dashboard/client/requests/new)
  end
```

---

## W2. Login and an authenticated API call

```mermaid
sequenceDiagram
  actor U as User
  participant LP as login/page.tsx
  participant NA as NextAuth
  participant API as any /api route
  participant AH as lib/auth.ts
  participant DB as Postgres
  U->>LP: email + password
  LP->>NA: signIn("credentials",{redirect:false})
  NA->>DB: findUnique(email) incl. profile ids
  NA->>NA: isActive? bcrypt.compare?
  NA-->>LP: cookie with JWT {id, role, studentProfileId, clientProfileId,...}
  LP->>LP: router.push(callbackUrl)
  Note over U,API: Later, any protected request
  U->>API: fetch("/api/requests/my") (cookie sent automatically)
  API->>AH: requireClient()
  AH->>NA: getServerSession(authOptions) → decode JWT
  AH->>DB: user.findUnique(id) → role, isActive, profile ids
  alt no session / inactive
    AH-->>API: throw "Unauthorized" → 401
  else wrong role
    AH-->>API: throw "Forbidden..." → 403
  else ok
    API->>DB: query
    API-->>U: 200 JSON
  end
```

---

## W3. Client creates a Request Room (with a private file)

```mermaid
sequenceDiagram
  actor C as Client
  participant NP as client/requests/new/page.tsx
  participant UP as POST /api/media/upload
  participant ST as lib/storage.ts
  participant S3 as Neon Object Storage
  participant RQ as POST /api/requests
  participant DB as Postgres
  C->>NP: choose file
  NP->>UP: FormData{file, scope:"requests"}
  UP->>UP: requireAuth, role CLIENT/ADMIN, validateUploadFile(mime,size)
  UP->>ST: uploadPrivateFile(buffer)
  ST->>S3: PutObject requests/<uuid>-<name>
  UP-->>NP: 201 {fileName, storageKey, mimeType, mediaType, sizeBytes}
  C->>NP: fill brief, mode, (select students), Publish
  NP->>RQ: JSON {title, categoryId, subcategoryId, ..., participationMode, requiredSkills, selectedStudentProfileIds, media[]}
  RQ->>RQ: requireClient + requestRoomSchema + date rules
  RQ->>DB: subcategory.findUnique (belongs to category? active?)
  RQ->>DB: $transaction{ requestRoom.create; skill.upsert + requestSkill.upsert (each skill); requestMedia.createMany; [DYNAMIC] requestInvite.createMany + notification.createMany }
  RQ-->>NP: 201 {requestRoom}
  NP->>NP: router.push(/dashboard/client/requests/<id>)
```

---

## W4. Student discovers a room and submits a proposal

```mermaid
sequenceDiagram
  actor S as Student
  participant DR as student/requests/page.tsx
  participant L as GET /api/requests
  participant RD as student/requests/[id]/page.tsx
  participant G as GET /api/requests/[id]
  participant P as POST /api/requests/[id]/proposals
  participant DB as Postgres
  S->>DR: open Discover Requests (filters)
  DR->>L: ?search&category&eligibleOnly...
  L->>DB: rooms OPEN & deadline>=now AND (ALL_PROVIDERS OR invited DYNAMIC)
  L-->>DR: rooms + isEligible + ownProposal only
  S->>RD: open a room
  RD->>G: GET
  G->>DB: room + invites; own proposal; own StudentService
  alt DYNAMIC and not invited and no proposal
    G-->>RD: 403 "not selected"
  else
    G-->>RD: reduced room view (no competitors)
  end
  S->>RD: fill idea/approach/₹quote/days (+ upload attachments) → Submit
  RD->>P: JSON proposal
  P->>P: requireStudent + proposalSchema
  P->>DB: room OPEN? deadline? eligible (StudentService or RequestInvite)? existing proposal?
  P->>DB: $transaction{ proposal.create; proposalAttachment.createMany; notification(PROPOSAL_RECEIVED → client) }
  P-->>RD: 201 → reload room
```

Editing later: `PUT /api/proposals/[id]` (owner, SUBMITTED, room OPEN, before deadline) → transaction updates the proposal, appends new attachments, notifies client with `PROPOSAL_UPDATED`.

---

## W5. Client compares proposals and accepts one (atomic)

```mermaid
sequenceDiagram
  actor C as Client
  participant CD as client/requests/[id]/page.tsx
  participant PR as GET /api/requests/[id]/proposals
  participant AC as POST /api/proposals/[id]/accept
  participant DB as Postgres
  loop every 10 s while tab visible
    CD->>PR: refreshProposals()
    PR->>DB: owner check, proposals + student info
    PR-->>CD: proposals[]
  end
  C->>CD: Accept (confirm dialog)
  CD->>AC: POST
  AC->>DB: load proposal+room; owner? room OPEN? proposal SUBMITTED?
  AC->>DB: BEGIN
  AC->>DB: UPDATE RequestRoom SET status='ACCEPTED' WHERE id=? AND status='OPEN'
  alt 0 rows updated
    AC->>DB: ROLLBACK
    AC-->>CD: 409 already accepted
  else 1 row
    AC->>DB: INSERT Acceptance (unique roomId, unique proposalId)
    AC->>DB: UPDATE chosen Proposal → ACCEPTED
    AC->>DB: UPDATE other Proposals → REJECTED
    AC->>DB: INSERT notifications (rejected students, accepted student)
    AC->>DB: COMMIT
    AC-->>CD: 200 {acceptance}
    CD->>CD: loadRoom() → GET /api/users/<studentUserId>/contact → show email & phone
  end
```

**Why it is safe under concurrency:** two simultaneous accepts both try the conditional `UPDATE ... WHERE status='OPEN'`; PostgreSQL row-locking lets only one succeed (`count = 1`), the other sees `count = 0` and aborts. Even if that were bypassed, `Acceptance.requestRoomId @unique` makes a second insert fail with `P2002`, which the route maps to 409.

---

## W6. Contact unlock

```mermaid
sequenceDiagram
  actor X as Client or Student
  participant CT as GET /api/users/[userId]/contact
  participant DB as Postgres
  X->>CT: target userId
  CT->>CT: requireAuth
  alt self
    CT-->>X: own contact
  else
    CT->>DB: target user (+ profile ids)
    CT->>DB: acceptance.findFirst({clientProfileId, studentProfileId}) in the right direction
    alt no acceptance
      CT-->>X: 403 "Contact details remain private..."
    else
      CT-->>X: {fullName, email, phone, acceptedAt, requestRoomId}
    end
  end
```

---

## W7. Private file access (e.g. a reference video)

```mermaid
sequenceDiagram
  actor U as Viewer
  participant V as <video src="/api/media/access?key=...">
  participant MA as GET /api/media/access
  participant DB as Postgres
  participant S3 as Bucket
  V->>MA: GET (Range: bytes=0-)
  MA->>MA: requireAuth; reject keys containing ".."
  MA->>DB: requestMedia.findFirst(key) → room owner / ALL_PROVIDERS / invited?
  MA->>DB: else proposalAttachment.findFirst(key) → proposal owner / room owner?
  MA->>DB: else portfolio.findFirst(sampleStorageKey) → any logged-in user
  alt not authorized
    MA-->>V: 403
  else
    MA->>S3: GetObject(key)
    MA-->>V: 206 Partial Content (Content-Range) or 200, Cache-Control: private, no-store
  end
```

---

## W8. Student verification

1. Student → `/dashboard/student/profile` → Verification form → `POST /api/user/verification` → `StudentVerification(PENDING)` + `User.verificationStatus=PENDING` (transaction).
2. Admin → `/admin/verifications` → Approve → `POST /api/admin/verifications {verificationId, action:"APPROVE"}` → transaction: verification APPROVED, `User.isVerified=true`, notification.
3. Student's bell shows "Student Verification Approved!" within ≤ 20 s; listings show the badge and sort the student first.

---

## W9. Notifications loop

`NotificationBell` → `GET /api/notifications` (on mount + every 20 s) → `findMany` latest 30 + `count` unread (parallel) → badge. Clicking an item → `PATCH /api/notifications {notificationId}` → `updateMany where {id, userId}` (cannot mark someone else's). "Mark all" → `{markAll:true}`.

---

## W10. Admin moderation

- Deactivate user → `PATCH /api/admin/users {userId, isActive:false}` → from the user's next request, `getCurrentUser()` returns `null` (inactive) → every protected API returns 401, and `authorize()` refuses new logins.
- Close/cancel a room → `PATCH /api/admin/requests {requestRoomId, status}` → room disappears from student discovery (`status OPEN` filter).
