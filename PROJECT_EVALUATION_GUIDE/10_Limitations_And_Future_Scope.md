# 10 — Limitations and Future Scope

Everything under "Current limitations" is **true of the code today**. Everything under "Future scope" is **not implemented** — present it as a plan, never as a feature.

## 1. Current limitations (be honest about these)

### Functional
1. **No payments / escrow.** Skillora stops at matching; money changes hands outside the platform.
2. **No project lifecycle after acceptance.** There is no "in progress → delivered → completed" tracking, no deliverable upload, no milestones (V1 had orders/deliveries; V2 removed them).
3. **No ratings or reviews** for students or clients.
4. **No in-app chat.** After acceptance, parties contact each other via the unlocked email/phone.
5. **Password reset and change-password are not implemented** (mock pages only).
6. **No email/SMS notifications** — notifications exist only inside the app.
7. **Reports cannot be filed from the UI** (`POST /api/reports` exists with no button).
8. **Clients cannot edit a room from the UI** (the `PUT` endpoint exists without validation and without a page).
9. **Proposal attachments cannot be removed**, only added.
10. **Verification uses a pasted ID-card link**, not a secure document upload; no automated college-email verification.
11. **One role per account** — a student cannot also act as a client with the same login.
12. **Search is basic substring matching**; no ranking, no relevance, no typo tolerance.
13. **Fixed result limits** (40 rooms, 48 students, 30 notifications) with no pagination.

### Technical
1. **Polling, not real-time push** (10–20 s delay; extra DB load).
2. **No automated tests, no CI pipeline, no Docker.**
3. **No rate limiting, no security headers, user enumeration on login** (doc 09).
4. **Route handlers mix controller + service + data access**; logic and error handling are duplicated.
5. **Client-side-only route guards** (APIs are protected; pages are not pre-blocked by middleware).
6. **Media streaming buffers whole files in memory.**
7. **Uploaded files are never garbage-collected.**
8. **Leftover V1 code and unused dependencies.**

## 2. Scalability considerations

| Area | Today | What breaks first | How to scale |
|---|---|---|---|
| Web tier | Single Next.js app | CPU on media streaming | Stateless — run many instances behind a load balancer/serverless; offload media to presigned URLs/CDN |
| Database | Neon serverless Postgres, pooled URL | Polling queries + `ILIKE` scans | Read replicas, `pg_trgm`/full-text indexes, pagination, caching (Redis) for categories/skills |
| Auth lookups | DB read on every API call | Hot `User` row reads | Short-TTL cache of user status |
| Notifications | Poll every 20 s | N users × 3 req/min | SSE/WebSockets (e.g. Neon Realtime, Pusher, Ably) |
| Files | S3-compatible bucket | Memory buffering in Node | Direct-to-bucket presigned uploads/downloads, CDN |
| Background work | None | Emails, cleanup, expiring rooms | Job queue / cron (e.g. auto-close rooms after deadline, delete orphan files) |

Statelessness note: because sessions are JWTs (no server memory), horizontal scaling needs no sticky sessions — a good point to mention.

## 3. Future features (roadmap)

1. **Secure payments with escrow** (Razorpay/Stripe Connect) released on delivery.
2. **Post-acceptance workspace**: milestones, deliverable uploads, approval, completion.
3. **Ratings & reviews** after completion; reputation score in listings.
4. **In-app messaging** with file sharing (instead of exposing phone numbers).
5. **Email/SMS notifications** and digest emails.
6. **Real password reset**, email verification on sign-up, optional OAuth (Google) and 2FA.
7. **College e-mail domain verification** + secure ID document upload with admin review.
8. **Smart matching/recommendations**: rank students by skills overlap, ratings, response time; AI-assisted proposal summaries for clients.
9. **Dual-role accounts** (switch between student and client modes).
10. **Room lifecycle automation**: auto-close after proposal deadline, reminders before deadlines.
11. **User reporting UI**, moderation queue with actions (warn/suspend).
12. **Analytics dashboards** for students (views, win rate) and admins (trends).
13. **Mobile app / PWA**.

## 4. Technical improvements worth implementing (priority order)

1. Seed/demo database on a separate Neon branch (C1).
2. Bind uploads to their uploader and validate keys on attach (H1).
3. Rate limiting + generic login error + remove `/api/auth/login` (H2).
4. Implement or remove password reset (H3).
5. `middleware.ts` for `/dashboard` and `/admin`; safe `callbackUrl` handling.
6. Security headers (CSP, frame-ancestors, nosniff).
7. Shared `handleApiError()` and a thin service layer (e.g. `services/proposals.ts`).
8. Zod validation for every body (`PUT /api/requests/[id]`, admin routes, portfolio, reports).
9. Tests: Vitest for route handlers (especially accept/contact/eligibility), Playwright e2e for the main flow; GitHub Actions CI running lint + typecheck + tests + build.
10. Stream media with S3 Range requests; orphan-file cleanup.
11. Replace polling with SSE/WebSockets.
12. Remove dead code and unused dependencies; update the SRS.
