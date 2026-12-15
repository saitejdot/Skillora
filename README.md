# Skillora

**A freelance marketplace for Indian college students.** *Your skills. Your opportunities. Your marketplace.*

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=black)
![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)

Clients browse student talent, open a private **Request Room** with a budget in Indian Rupees (₹), compare confidential proposals and accept one. Contact details are shared only after that match.

## Contents

- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Security and privacy](#security-and-privacy)
- [Known limitations](#known-limitations)

## Features

| Role | What they can do |
|---|---|
| **Visitor** | Search students, browse categories and view public profiles |
| **Student** | Manage profile, skills, services and portfolio; upload a college ID for verification; send and edit proposals |
| **Client** | Create Request Rooms, invite students, compare proposals and accept one |
| **Admin** | Verify students; manage users, categories and skills; moderate Request Rooms and reports |

Also included:

- Role-specific dashboards and in-app notifications
- Responsive layout for phones, tablets and desktops
- A consistent design system (Manrope and Bodoni Moda type, shared buttons, cards and form styles)

## How it works

```mermaid
flowchart LR
    A[Client creates a Request Room] --> B[Eligible students send private proposals]
    B --> C[Client accepts one proposal]
    C --> D[Contact details unlock for both]
```

A Request Room can be:

- **Open to all providers** (`ALL_PROVIDERS`): any active student offering that subcategory can apply.
- **Invite only** (`DYNAMIC_SELECTION`): only students the client selects can apply.

### Roles and navigation

| Role | Lands on after login | Can create Request Rooms |
|---|---|---|
| Student | `/dashboard/student` | No |
| Client | Home page | Yes |
| Admin | Home page | No |

A requested return page (`callbackUrl`) is honoured when it is an internal path that the role may open. Create, invite and quote buttons are shown only to visitors and clients. This is a convenience only: the dashboard redirects users out of other roles' areas, and the API enforces roles on its own.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, JavaScript (JSX), Tailwind CSS, Lucide icons |
| Backend | Next.js Route Handlers, Zod validation |
| Authentication | NextAuth.js v4 (JWT sessions), bcrypt password hashing |
| Database | PostgreSQL on Neon, Prisma ORM 5 |
| File storage | Private S3-compatible bucket |
| Hosting | Vercel, deployed from GitHub |

```mermaid
flowchart LR
    U[Browser] --> N[Next.js on Vercel]
    N --> P[Prisma] --> D[(Neon PostgreSQL)]
    N --> S[(Private file storage)]
```

## Getting started

**Requirements:** Node.js 20.9 or newer and a PostgreSQL database (Neon recommended).

```bash
git clone https://github.com/saitejdot/Skillora.git
cd Skillora
npm install
cp .env.example .env          # then fill in the values
npx prisma generate
npm run prisma:push           # creates the tables
node --env-file=.env scripts/seed.mjs   # optional sample data
npm run dev
```

The app runs at <http://localhost:3000>.

> [!CAUTION]
> `scripts/migrate-v2.mjs` is a one-time upgrade from an older schema. It **drops tables**, including users. Do not run it against a database that holds data you need.

### Sample data

The seed script adds categories, subcategories, skills, sample students and clients, and an admin account. These accounts use simple, publicly known passwords defined in [`scripts/seed.mjs`](scripts/seed.mjs).

> [!WARNING]
> Seed local or test databases only. Never seed a production database.

To show one-click demo logins on the sign-in page during a local demo, set `NEXT_PUBLIC_SHOW_DEMO_LOGINS=true`.

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Generate the Prisma client and create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run prisma:studio` | Browse the database |

## Environment variables

Copy [`.env.example`](.env.example) to `.env`. Never commit `.env`.

| Variable | Needed | Description |
|---|---|---|
| `DATABASE_URL` | Always | Pooled PostgreSQL connection string |
| `DATABASE_URL_UNPOOLED` | Always | Direct connection string, used for schema changes |
| `NEXTAUTH_SECRET` | Always | Long random string used to sign sessions |
| `NEXTAUTH_URL` | Local, custom hosts | Public URL of the app |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Production | Storage credentials |
| `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_S3_BUCKET` | Production | Storage location |
| `CLOUDINARY_*` | Optional | Image storage |
| `NEXT_PUBLIC_SHOW_DEMO_LOGINS` | Optional | Shows demo logins. Leave unset in production |

In development, uploads fall back to a local `.private-uploads/` folder. Production does not.

## Deployment

The project is deployed on **Vercel** through its GitHub integration.

1. Import the repository into Vercel.
2. Add the environment variables above in the project settings.
3. Apply the database schema before the first release.
4. Push to `main`. Vercel builds and publishes the new version.

To host elsewhere, run `npm ci`, `npm run build` and `npm start`.

## Project structure

```text
prisma/            Database schema
scripts/           Migration and seed scripts
src/
├── app/           Pages and API routes
│   ├── api/       Backend endpoints
│   ├── admin/     Admin console
│   └── dashboard/ Student and client dashboards
├── components/    UI, layout, marketplace and role-gating components
└── lib/           Auth, roles, database, storage and validation
```

## Security and privacy

- **Private proposals:** only the room's owner can list its proposals; a student sees only their own.
- **Single acceptance:** accepting runs in one database transaction, so a room cannot be awarded twice.
- **Contact unlocking:** email and phone numbers are released only to the matched client and student.
- **Server-side authorization:** protected API routes check the signed-in user's role.
- **Private files:** media is served through an access-checked endpoint, never a public URL.
- **Passwords:** stored only as salted bcrypt hashes.

## Known limitations

- Self-service password reset is not available yet. It needs email delivery and a reset-token flow.
- Some admin actions do not show an error message if saving fails.
- There is no automated test suite.

- Let me know if anything is out of lane or creating issues.
