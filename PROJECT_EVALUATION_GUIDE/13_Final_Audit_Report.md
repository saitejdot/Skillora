# 13 — Final Audit Report

**Project:** Skillora — Student Freelance Request Room Marketplace
**Repository:** `github.com/saitejdot/Skillora`, branch `main` (only branch), HEAD `3d57b22`
**Audit date:** 2026-12-08
**Audit type:** read-only. No application code, configuration or git history was changed; nothing was committed or pushed. The only files created are this `PROJECT_EVALUATION_GUIDE/` folder. (Running `npm run build` regenerated the git-ignored `.next/` build output and the Prisma client in `node_modules`.)

---

## 1. Scope and method

| Area | What was done |
|---|---|
| Source code | Read every API route handler (37 files), all `src/lib` modules, the Prisma schema, auth config, layouts and all major pages/components; skimmed remaining presentational JSX |
| Git history | 3 commits reviewed (`ece9540` V1 initial, `d107817` V2 redesign, `3d57b22` proposal refresh + profile write optimisation) |
| Static checks | `tsc --noEmit`, `eslint .`, `npm run build` |
| Runtime | Production server (`next start`) on localhost; public pages, public APIs, unauthenticated access to protected APIs, NextAuth CSRF + credentials flow; responsive rendering at 375 px and desktop in a browser |
| Database | Read-only row counts on the connected Neon database |

**Deliberately not executed:** any write operation (registration, room creation, proposals, acceptance, admin actions, uploads). `.neon` identifies the connected branch as **`production`**, so writing test data there was out of scope for a read-only audit. Combined with finding C1 (no users exist), all authenticated flows are **verified by code inspection only**.

---

## 2. Verification matrix

| Feature | Code inspection | Executed | End-to-end verified |
|---|---|---|---|
| Public home / explore / category / profile pages | ✅ | ✅ 200, renders, responsive | ✅ (with empty student data) |
| Public categories, skills, students APIs | ✅ | ✅ 200; 10 categories, 43 subcategories; no email/phone leaked | ✅ |
| Protected APIs reject guests | ✅ | ✅ 11 endpoints → 401/403 | ✅ |
| NextAuth CSRF + credentials callback | ✅ | ✅ responds; rejects unknown users | ⚠ success path not testable (no users) |
| Registration | ✅ | ❌ (would write) | ❌ |
| Login success / role redirect | ✅ | ❌ (no users) | ❌ |
| Student profile, skills, services, portfolio | ✅ | ❌ | ❌ |
| Verification submit / admin review | ✅ | ❌ | ❌ |
| Create Request Room (both modes, uploads) | ✅ | ❌ | ❌ |
| Discovery feed privacy filter | ✅ | ✅ guest → 401 | ❌ |
| Submit / edit proposal + eligibility | ✅ | ❌ | ❌ |
| Proposal comparison + polling | ✅ | ❌ | ❌ |
| Atomic acceptance | ✅ (logic sound) | ❌ | ❌ |
| Contact unlock | ✅ | ❌ | ❌ |
| Notifications | ✅ | ✅ guest → 401 | ❌ |
| Private media upload/access | ✅ | ✅ guest → 401 | ❌ |
| Admin console | ✅ | ✅ guest → 403 | ❌ |
| Forgot / reset password | ✅ — **mock only** | — | ❌ not implemented |
| Reports | ✅ — API only, no UI | — | ❌ |

---

## 3. Static check results

| Check | Result |
|---|---|
| TypeScript (`npx tsc --noEmit`, strict) | ✅ **0 errors** |
| ESLint (`npx eslint .`) | ✅ **0 errors**, ⚠ **25 warnings** (12 set-state-in-effect, 6 exhaustive-deps, 5 no-img-element, 2 purity) |
| Production build (`npm run build`) | ✅ **Success** — Next.js 16.4.6 Turbopack, 30 pages + 37 API route handlers |
| Broken imports | None (build + typecheck pass) |
| Secrets in git | ✅ `.env` and `.neon` are git-ignored and not tracked |

---

## 4. Findings summary (details, locations and fixes in doc 09)

| Severity | Count | IDs |
|---|---|---|
| **Critical** | 1 | C1 database not seeded — no users, demo impossible |
| **High** | 3 | H1 client-supplied storage keys trusted · H2 no rate limiting + user enumeration + weak password policy · H3 fake password reset flow |
| **Medium** | 10 | M1 open redirect · M2 raw error messages · M3 unvalidated room `PUT` · M4 admin can reopen accepted rooms · M5 media buffered in memory / unchecked Range · M6 no security headers · M7 no tests · M8 outdated SRS · M9 trusted MIME + orphan files · M10 polling load |
| **Low** | 17 | L1–L17 (validation gaps, dead code, unused deps, lint warnings, soft 404s, UX gaps) |

### Top 5 actions before the evaluation
1. **Seed the database** within 4 days of the evaluation and log in with every demo account (C1).
2. **Decide on password reset**: remove the "Forgot password?" link or label it "coming soon" — don't let it claim success (H3).
3. **Update `SKILLORA_SRS_REPORT.txt`** to describe Request Rooms instead of V1 orders/reviews (M8).
4. Rehearse the demo in doc 12 including the 3 security proofs.
5. Prepare honest answers for H1, H2 and "no tests".

(Items 2–3 change project files; they are recommendations only — this audit did not change them.)

---

## 5. Strengths (what the evaluator should notice)

1. Consistent server-side authorization: role + ownership + participation mode + status + deadline checks on every write.
2. Concurrency-safe acceptance (transaction + conditional update + unique constraints + 409 mapping).
3. Privacy by design: no email/phone in public queries; contact unlocked only via `Acceptance`; competitors' bids never returned.
4. Well-normalised relational schema with sensible indexes, composite unique keys, `Decimal` money and deliberate cascade/restrict rules.
5. Zod validation across most inputs.
6. Private object storage with authorised streaming, range support and presigned URLs.
7. Clean build, strict TypeScript with zero type errors, zero lint errors.
8. Responsive Tailwind UI with role-specific dashboards and an admin console.

---

## 6. Overall assessment

| Dimension | Rating | Comment |
|---|---|---|
| Functionality | Good | Core loop complete; post-match lifecycle, payments, reviews intentionally absent; password reset mocked |
| Architecture | Good | Appropriate monolith; lacks a service layer |
| Security | Fair–Good | Strong authorization model; missing rate limiting, headers, upload ownership binding |
| Data design | Very good | Normalised, constrained, indexed |
| Code quality | Fair | Strict TS but many `any`, duplicated error handling, dead V1 code |
| Testing | Weak | No automated tests |
| Documentation | Fair | README accurate; SRS outdated |
| Demo readiness | **Not ready until seeded** | Ready after C1 is resolved and the script is rehearsed |

**Verdict:** The project is **technically sound and suitable for a B.Tech CSE final evaluation**, with a genuinely non-trivial core (authorization, transactions, privacy). It is **ready for evaluation once the database is seeded and the SRS/password-reset presentation issues are handled**. Expect probing questions on security weaknesses and testing — prepare the honest answers in doc 11 (section H).

---

## 7. Things that could not be verified

- Any authenticated workflow at runtime (no users in DB; writes to the production branch avoided).
- S3/Neon Object Storage upload and download (needs an authenticated upload).
- Concurrency behaviour of acceptance under real parallel requests (logic reviewed only).
- Whether a public deployment exists (no URL in the repository; the SRS has an empty "Deployed Link" section).
- Remote GitHub state beyond the local clone (local `main` matches `origin/main` refs; no pull requests or CI were inspected).

---

## Appendix A — Repository map (what each folder/file does)

```
Skillora/
├── README.md                    Setup, workflows, demo accounts (accurate for V2)
├── SKILLORA_SRS_REPORT.txt      SRS document — describes V1 (outdated)
├── PROJECT_STUDENT_GUIDE.txt    Untracked, empty
├── package.json                 Scripts: dev, build (prisma generate && next build), start, lint, prisma:*, db:seed
├── next.config.mjs              Separate dist dirs (.next-dev / .next), remote image hosts
├── eslint.config.mjs            next core-web-vitals rules
├── tailwind.config.ts, postcss.config.mjs   Styling pipeline
├── tsconfig.json                strict TS, @/* → src/*
├── .env.example                 Required environment variables (placeholders)
├── neon.ts, hello.ts            Neon platform config + sample function (not used by the app)
├── prisma/
│   ├── schema.prisma            ★ Current data model (19 models, 9 enums)
│   ├── schema-v2.sql            SQL equivalent used by migrate-v2
│   └── init.sql                 V1 schema (legacy)
├── scripts/
│   ├── migrate-v2.mjs           V1→V2 migration (preserves real users, skips if done)
│   ├── seed.mjs                 ★ Demo data: categories, skills, admin, 8 students, 4 clients, 3 rooms
│   └── migrate.mjs              V1 migration (legacy)
└── src/
    ├── app/
    │   ├── layout.tsx, globals.css, page.tsx (home, server)
    │   ├── login/, register/, forgot-password/ (mock), reset-password/ (mock)
    │   ├── explore/, categories/[slug]/, students/[id]/   Public browsing
    │   ├── dashboard/           layout + student/*, client/*, portfolio, settings, redirect pages
    │   ├── admin/               layout + stats, verifications, users, categories, skills, requests
    │   └── api/                 ★ 37 route handlers (doc 07)
    ├── components/
    │   ├── layout/              navbar, notification-bell, category-nav, footer, providers
    │   ├── marketplace/         hero-search, category-card, student-card, how-it-works, cta-banner
    │   └── ui/                  avatar (initials only, used); badge, button, card, input, textarea (unused)
    ├── lib/
    │   ├── prisma.ts            ★ DB client
    │   ├── auth-options.ts      ★ NextAuth config
    │   ├── auth.ts              ★ require* guards
    │   ├── validations.ts       ★ Zod schemas
    │   ├── storage.ts           ★ Private S3 storage
    │   ├── sign-out.ts          sign out + relative redirect home
    │   ├── utils.ts             cn, formatPrice (INR), dates, slugify
    │   └── cloudinary.ts        unused
    └── types/
        ├── next-auth.d.ts       Session/JWT type augmentation
        └── index.ts             V1 types (unused)
```

---

## Addendum — changes made after the audit (2026-12-08)

At the user's request, three fixes were applied after this audit:

1. **Sign-out "localhost refused to connect"** — fixed. Navbar and Settings now call `signOutToHome()` (`src/lib/sign-out.ts`), which clears the session with `signOut({ redirect: false })` and then loads `/` on the current site. NextAuth no longer builds the post-logout URL from `NEXTAUTH_URL` (finding L14).
2. **No profile pictures** — the `Avatar` component shows initials only; registration no longer generates DiceBear avatars; the "Profile Image URL" fields were removed from both profile pages and APIs; the seed script no longer sets avatar photos.
3. **Verification ID is an uploaded file** — students upload a JPG/PNG/WebP image or PDF (scope `verifications`, stored privately under `verifications/<userId>/`); the verification API accepts only the student's own key; only the owner and admins can open it; admins see an image thumbnail or a PDF link.

Verified: `npx tsc --noEmit` clean, `npm run build` succeeds, ESLint shows no errors. A production server smoke test confirmed the pages render and the upload, access and verification APIs return 401 to guests. The signed-in flows (sign-out, uploading and reviewing an ID card) were **not** exercised end to end, because the only configured database is production and has no users.

