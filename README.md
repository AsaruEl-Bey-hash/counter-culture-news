# Counter Culture News — REBEL RELAY

Independent media publication and AI-assisted newsroom for **Counter Culture News**. Six specialized agents
(TERRA, GHOST, ROOT, ECHO, ORACLE, NYX) research, verify, draft, and edit
stories inside a single workspace, with a separate Editor-in-Chief command
center.

## Stack

- **Next.js 16** (App Router, `proxy.ts` instead of `middleware.ts`)
- **React 19** + **Tailwind CSS 4**
- **Auth.js v5** (NextAuth) with Credentials + JWT sessions
- **Prisma 6** + **Neon PostgreSQL** (serverless HTTP adapter)
- **Vercel AI SDK** + OpenAI
- **ElevenLabs** for agent voice playback

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Fill in the required values:

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | Neon/Supabase/local PostgreSQL connection string |
| `AUTH_SECRET` | yes | `openssl rand -base64 32` |
| `NEXTAUTH_URL` | yes | `http://localhost:3000` in development |
| `OPENAI_API_KEY` | yes | Agent chat, drafting, and Reality Check |
| `ELEVENLABS_API_KEY` | no | Voice playback in the Meeting Room |

`AUTH_SECRET` is the current Auth.js name; `NEXTAUTH_SECRET` also works.

### 3. Set up the database

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

The seed creates the **Counter Culture News** organization, the six agents,
the source registry, and sample articles. All sources start `DISCONNECTED`
and must be tested/enabled from the Source Manager.

After pulling schema changes, run `npm run db:push` against the target database
before deploying. This adds the private public-submission review tables.

To also create an admin during seeding, set `SEED_ADMIN_EMAIL` and
`SEED_ADMIN_PASSWORD` in `.env.local` before running `npm run db:seed`.

### 4. Create your login

If you already registered but don't know the password — or want a known
account — set/reset one from the command line:

```bash
npm run user:password -- eic@rebelrelay.local "your-strong-password"
```

This creates the user if needed and makes them an **OWNER** of the
`counter-culture-news` organization. You can also create an account at
`/register`.

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You will be redirected
to `/login`.

## Routes

| Area | Path | Access |
| --- | --- | --- |
| Public homepage | `/` | Public |
| Published reporting | `/news`, `/news/[slug]` | Public; published articles only |
| About | `/about` | Public |
| Citizen journalism intake | `/submit` | Public; reviewed privately by editors |
| Dashboard | `/dashboard` | Signed in |
| Agents | `/agents` | Signed in |
| Sources / Feeds | `/sources`, `/streams` | Signed in |
| Reality Check | `/reality-check` | Signed in |
| Stories / Tech / Teams / Tasks | `/stories`, `/tech`, `/teams`, `/tasks` | Signed in |
| Editor-in-Chief | `/eic/**` | Signed in **and** OWNER of the newsroom org; includes private public-submission review queue |
| Login / Register | `/login`, `/register` | Public |

## Demo mode — skip the login screen

To browse the whole app without signing in, add this to `.env.local` and
restart the dev server:

```bash
AUTH_DISABLED="true"
```

Every page and API then runs as the seeded Editor-in-Chief user, `/login`
and `/register` redirect to `/dashboard`, and the top bar shows a
**Demo mode** badge. Remove the line (or set it to `"false"`) to restore the
normal login flow.

> Never enable `AUTH_DISABLED` on a public deployment.

## Auth architecture

- `proxy.ts` — route protection (Next.js 16 replacement for middleware).
  Imports only `lib/auth.config.ts`, so it never bundles Prisma or bcrypt.
- `lib/auth.ts` — full Auth.js setup with the Prisma adapter and Credentials
  provider (bcrypt password check).
- `lib/org.ts` — single source of truth for resolving a user's active
  organization. It prefers the `counter-culture-news` workspace, then falls
  back to the user's oldest membership.
- `lib/eic/auth.ts` — server-side OWNER guard for EIC pages and APIs.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run db:generate` | Generate the Prisma client |
| `npm run db:push` | Push the schema to the database |
| `npm run db:seed` | Seed org, agents, sources, articles |
| `npm run db:studio` | Open Prisma Studio |
| `npm run user:password -- <email> "<password>"` | Set/reset a login and grant OWNER |

## Deployment

1. Push the repo and import it into Vercel.
2. Add the environment variables above (`NEXTAUTH_URL` = your production URL).
3. Run `npm run db:push` (and optionally `npm run db:seed`) against the
   production database.
4. `vercel.json` schedules feed ingestion daily at 06:00 UTC.
