# AGENTS.md

Instructions for AI coding agents working in this project. This is the cross-tool
entry point. Codex, Google Antigravity, and OpenCode read `AGENTS.md`. Other
compatible tools do too. Claude Code reads `CLAUDE.md`, which imports this file,
so there is a single source of truth.

Claude Code, Codex, and every other AI tool must not add AI attribution to
commits or pull requests, including AI `Co-Authored-By` trailers or generated-by
signatures. Preserve genuine human attribution. See
[Commit and PR attribution](blueprint/context/ai-interaction.md#commit-and-pr-attribution)
for optional tool settings.

## What this is

TG Homes is the direct-booking website for one owner's holiday homes in Kenya
(Kenya only; prices in Kenyan shillings, paid through Paystack): guests
browse and book nights, and the owner manages properties, bookings and payments
from an admin dashboard. Not a marketplace.

Layout:

- Repository root - Rails 8.1 API (Ruby 4.0, PostgreSQL), the only backend.
  JSON under `/api/v1`; uploaded files through Active Storage (`/rails/...`).
- `client/` - React 18 + Vite + Tailwind site (JavaScript, shadcn-style UI).

This project is built with the **AI Blueprint**, a workflow layer, not an
app skeleton. To start a new project, scaffold the app first in an empty folder
(create-next-app, Vite, etc.), then overlay these files on top. Never run a
framework scaffolder inside a directory that already holds the blueprint files
(`AGENTS.md`, `CLAUDE.md`, `.agents/`, `.claude/`, `blueprint/`); it fails
because the directory isn't empty.

The workflow is defined by the local skills and context files below.

## Proportional engineering

Build for established requirements, not hypothetical scale, threats, or future
flexibility. Reuse existing code, the standard library, native platform features,
and installed dependencies before adding machinery.

- Unknown scale or extensibility defaults to the smaller reversible design. Do
  not infer enterprise, multi-tenant, hostile-user, or compliance requirements.
- Derive trust and data-integrity boundaries from actual reachability: untrusted
  input, auth/session/ownership, shared persisted data, destructive operations,
  payments, secrets, and sensitive data.
- Ask only when an unknown materially changes behavior, architecture, persisted
  data, interoperability, a real security boundary, or cost. Otherwise choose the
  simplest repository-native implementation.
- Add an abstraction, dependency, service, configuration surface, compatibility
  layer, or security mechanism only for a current requirement.
- Simplicity never removes real trust-boundary validation, data-loss prevention,
  accessibility, explicit security requirements, configured tests, or project rules.
- Stack-specific template standards apply only when the project uses that stack.

## Read these when relevant

- `blueprint/config.json` - deterministic project workflow settings
- `blueprint/workflow.md` - workflow reference for configuration, skills, dashboard activity, and checks
- `blueprint/context/project-overview.md` - the project's source of truth
- `blueprint/context/coding-standards.md` - read before changing code
- `blueprint/context/ai-interaction.md` - read when running the Blueprint workflow
- `blueprint/context/current-feature.md` - the one feature, fix, or rollback being built in this checkout

Reuse relevant context already loaded in the session. Claude Code imports only
this file; its Blueprint skills load the other files on demand.

## Workflow

Build one feature, fix, or rollback at a time, behind review gates. The feature
loop is `/feature` -> `/implement` -> `/check` -> `/audit current` ->
`/complete`; approve the Feature spec before Implement. Each command is a local
skill at `.agents/skills/<skill>/SKILL.md` or `.claude/skills/<skill>/SKILL.md`
that carries its own instructions. Claude Code and Google Antigravity use slash
commands such as `/feature`, Codex uses `$feature`, and other tools can follow
the matching `SKILL.md` when asked.

Skills: `adopt`, `audit`, `blueprint-doctor`, `blueprint-status`, `brief`,
`check`, `ci`, `complete`, `debug`, `discovery`, `explore`, `feature`, `fix`,
`implement`, `onboard`, `overview`, `prototype`, `release`, `rollback`, and
`tests`, plus the explicit-only `autopilot` and `continuous`.

- Keep one active work item per checkout. Parallel work needs its own clone or
  Git worktree and branch; never replace another worker's active spec.
- `blueprint/config.json` can make review or verification stricter and tune
  local workflow settings. It never grants permission to commit, merge, push,
  deploy, publish, send, delete data, waive a failing check, or accept a finding.
- Never create or edit `blueprint/.state/run.json` directly. Tracked skills
  record dashboard activity through the managed helper.

## Commands

Run each from the folder named.

Backend (repository root):

- Setup: `bin/setup --skip-server` (installs gems, prepares databases)
- Dev server: `bin/rails server` (http://localhost:3000, health check `GET /up`)
- Migrate: `bin/rails db:migrate`
- Seed: `bin/rails db:seed` (amenities, 12 Kenyan demo listings, and an admin from
  `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD`; dev default `admin@tgbnb.test` /
  `admin-dev-password`; no admin is seeded in production without both vars; dev
  also gets a guest `guest@tgbnb.test` / `guest-dev-password` and a staff member
  `staff@tgbnb.test` / `staff-dev-password`)
- Test: `bin/rails test` (Minitest)
- Lint: `bin/rubocop`
- Security scans: `bin/brakeman --no-pager` and `bin/bundler-audit`
- Background jobs (when needed outside Puma): `bin/jobs`
- Payments (Kenyan stays, KES): Paystack. Set `PAYSTACK_SECRET_KEY` (use an
  `sk_test_...` key outside production) and, in production, `APP_URL` (where
  Paystack returns guests). Set the Paystack dashboard webhook URL to
  `<site>/api/v1/webhooks/paystack`. Without a key, Kenyan bookings show "We
  couldn't start the payment". Tests use a fake client and never call Paystack.
- Search engines and reviews: Rails serves `/sitemap.xml` and `/robots.txt`
  (Vercel and the Vite dev server pass both through). Pages set their own
  title, description and schema.org data with `usePageMeta`
  (`client/src/utils/seo.js`). Google Analytics 4 loads only when Vercel has
  `VITE_GA_MEASUREMENT_ID` and the visitor allows analytics cookies. The day
  after check-out, guests get a review request email linking to their booking
  page and, when set on Render, `GOOGLE_REVIEW_URL` and `TRUSTPILOT_REVIEW_URL`;
  `TRUSTPILOT_BCC` (Trustpilot's automatic feedback address) gets a copy.
  `SEED_SAMPLE_REVIEWS` on Render seeds sample reviews for the demo site.
- Email (password resets): in development, emails are written to
  `tmp/mails` instead of being sent. In production set `SMTP_ADDRESS`,
  `SMTP_PORT` (default 587), `SMTP_USERNAME`, `SMTP_PASSWORD` and `MAIL_FROM`
  for any SMTP provider; without them "Forgot password" sends nothing.

Client (`client/`):

- Install: `yarn install`
- Dev server: `yarn dev` (http://localhost:5173)
- Build: `yarn build`
- Preview build: `yarn preview`
- No lint or test script yet; Vitest is planned.

The Vite dev server proxies `/api/v1` and `/rails` (Active Storage files) to
Rails (`RAILS_API_URL`, default http://localhost:3000), so the client calls Rails
same-origin. `VITE_API_URL` overrides the Rails host if needed.

Deploy:

- API: Render web service `tg-bnb-api` (https://tg-bnb-api.onrender.com,
  Frankfurt, free plan), built from `backend/Dockerfile` in the old
  `Asmadeous/Qwako` repo (before Rails moved to the root). Database: Render Postgres `tg-bnb-db` (free; Render
  deletes free databases after 30 days unless upgraded). Env: `DATABASE_URL`,
  `RAILS_MASTER_KEY`, `SOLID_QUEUE_IN_PUMA=1` (jobs run inside Puma), `APP_URL`
  (the Vercel site). The first boot loads the schema and seeds the demo homes.
- Client: Vercel project `tg-bnb` (https://tg-bnb-lake.vercel.app), deployed
  with `vercel deploy --prod` from `client/` (not yet connected to Git). `client/vercel.json` rewrites `/api/v1`
  and `/rails` to the Render API, so the browser stays same-origin and sign-in
  cookies work. Websockets (live chat and notifications) can't pass through
  Vercel, so the browser connects straight to `wss://<render>/cable`, set in
  `client/src/utils/cable.js`. If the Render URL changes, update `vercel.json`
  and that file.
- Free-plan limits: the API sleeps after 15 idle minutes (first request then
  takes about a minute), and photos uploaded by the owner are stored on the
  service's temporary disk, so they disappear on each deploy or restart. Use
  https photo links, or add a Render disk or S3-style storage before relying on
  uploads.

Backend CI runs from `.github/workflows/backend.yml` (brakeman, bundler-audit,
rubocop, tests) on changes outside `client/`, `docs/`, `blueprint/`,
`.claude/` and Markdown files. There is no combined Verify command.

The backend `Test` command is the test gate for backend logic. The client has no
test runner yet; run `/tests` to add Vitest when client logic needs it.

Browser testing is also opt-in. Run `/tests browser` or `$tests browser` to add
or normalize a browser harness and document its exact command as `Browser
tests`. Check and Continuous Mode can then reuse it without installing tooling
mid-feature.
