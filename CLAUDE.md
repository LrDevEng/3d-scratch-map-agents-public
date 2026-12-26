# CLAUDE.md

## Architecture overview

Terra Scratch is a travel-diary / social app built around an interactive 3D globe.

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript, styled with Tailwind CSS + daisyUI. Package manager is pnpm, Node 24 (`.nvmrc`).
- **`app/`** – routes and UI.
  - `(home)/` landing page, register/log-in (`(home)/(auth)/`).
  - `my-globe/[userId]/[country]/[journey]/` – the globe, per-country journeys, and per-journey diaries/comments. Server actions live in `actions.ts`; client fetch helpers in `*ApiCalls.ts`.
  - `followers/`, `profile/`, `about/` – social and account pages.
  - `feed/` – new journeys and diaries of followed users, comments and likes on own journeys (`database/activities.ts`).
  - `stats/` – the user's travel statistics, computed in `util/travelStats.ts`.
  - `share/[token]/` – public read-only globe behind a link that users create in their profile. Shows only the first name and visited countries.
  - `api/` – REST route handlers (journeys, diaries, diaryImages, likes, comments, followers, users, password). They validate input with zod, read the `sessionToken` cookie, and call the data layer.
  - `api/followers/updates/[currentUserId]/` – Server-Sent Events endpoint for follower updates. All streams share one `pg` `LISTEN follower_updates` connection managed by `util/followerNotificationHub.ts` (opened on first subscribe, reconnects, closed when idle; unit-tested with a fake client). The trigger that emits `pg_notify` is defined in `migrations/00005-createTableFollowers.ts`.
  - `components/` – shared UI and 3D components (react-three/fiber + drei + three.js: `EarthOptimized`, `Starfield`, `Space`).
  - `stores/` – zustand stores for globe/scene state.
- **Responsive layout:** the globe and its content sit side by side from Tailwind's `lg` breakpoint (1024px); below it the content covers the globe (`compactLayoutQuery` in `util/useMediaQuery.ts`) and countries are selected by tapping. The navigation collapses into a menu below `lg` too. Full-height areas use `100dvh` minus `--nav-height` (`app/globals.css`).
- **`database/`** – data-access functions (one file per entity) using the `postgres` (Postgres.js) tagged-template `sql` client from `database/connect.ts`. Queries authorize via a join on the `sessions` table with the session token and are wrapped in React `cache`.
- **`migrations/`** – ley migrations (`NNNNN-description.ts`, exporting `up`/`down`). Each migration file also exports the entity's TypeScript type and zod schema, which the rest of the app imports.
- **`util/`** – auth/session checks, cookies, parsers, validation, env/DB config (`util/config.js`, loads `.env` via dotenv-safe). Jest unit tests live in `util/__tests__/`.
- **External services:** Cloudinary (image upload).
- **Tests:** Jest unit tests (`pnpm jest`); Playwright E2E tests in `playwright/`. CI is `.github/workflows/ci.yml`.

## Commands

```bash
pnpm install                   # install dependencies
pnpm jest                      # unit tests
pnpm migrate up                # apply database migrations (ley)
pnpm build                     # Next.js production build (also generates types used by tsc/eslint)
pnpm tsc                       # type check
pnpm eslint . --max-warnings 0 # lint
```

## Rules

- Start every task from an up-to-date main (`git checkout main && git pull`).
- One branch per task, named `agent/<short-description>`. Never push to main, never force-push.
- The database runs at host `postgres` (settings in `.env`). Run `pnpm migrate up` after adding a migration.
- Never commit `.env` or secrets, and never print `$GH_TOKEN`.
- Before pushing, `pnpm jest`, `pnpm build`, `pnpm tsc` and eslint (`pnpm eslint . --max-warnings 0`) must pass.
- Commit and push at least every 30 minutes.
- Ask before adding new dependencies.
- When done, open a pull request with the GitHub REST API via curl using `$GH_TOKEN`. Describe what changed, why, and how it was tested.
