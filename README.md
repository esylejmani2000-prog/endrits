# endrits.com

Endrit Sylejmani's portfolio, and Endrit OS, a private dashboard only he can open.

Next.js, TypeScript, Tailwind, Motion, Recharts, Postgres (Drizzle) and Google sign-in.

## Two ways to run it

| | Command | What you get |
|---|---|---|
| GitHub Pages | `npm run build:static` | Public pages only. The dashboard and API are not in the files at all. |
| Vercel (or any Node host) | `npm run build` | Public pages, contact form, `/dashboard`, sheet sync and reminders. |

GitHub Pages can't run a server, so the dashboard needs the second option. Every push to `main` publishes the first one through `.github/workflows/deploy.yml`.

> This repository is public. Never commit `.env.local`, a service-account file, a spreadsheet ID, or anything from the dashboard.

## Run it locally

Needs Node 22.18 or newer.

```sh
npm install
npm run dev
```

The public site works with no setup. For the dashboard, copy `.env.example` to `.env.local`, fill it in, load it into your shell, and run `npm run db:migrate`.

Checks: `npm run check`. The database tests are skipped unless `TEST_DATABASE_URL` points to a throwaway database with "test" in its name. They erase it.

## Put the dashboard online

### 1. Import the project into Vercel

Choose this repository. Vercel reads `vercel.json`; no build settings are needed. Before a database is added, the public site works and `/dashboard` says it isn't set up.

### 2. Add a Postgres database

In Vercel, open Storage and add a Postgres database (Neon works well), or create one elsewhere. Set `DATABASE_URL` to its pooled connection string. Tables are created on each deploy.

### 3. Set up Google sign-in

In [Google Cloud Console](https://console.cloud.google.com/), create a project and configure the OAuth consent screen. Then create an OAuth client of type Web application:

- Authorized JavaScript origin: `https://endrits.com`
- Authorized redirect URI: `https://endrits.com/api/auth/callback/google`

To test on the `vercel.app` address first, add that address to both lists and set `NEXTAUTH_URL` to it.

### 4. Add environment variables in Vercel

| Name | Value |
|---|---|
| `DATABASE_URL` | From step 2 |
| `OWNER_EMAILS` | The Google address allowed in. Separate several with commas. If empty, nobody can sign in. |
| `NEXTAUTH_URL` | `https://endrits.com` |
| `NEXTAUTH_SECRET` | Output of `openssl rand -base64 32` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From step 3 |
| `CRON_SECRET` | Output of `openssl rand -hex 32` |

Redeploy, then open `/dashboard`. It starts with made-up sample data.

### 5. Connect the goal spreadsheet

1. In the same Google Cloud project, enable the Google Sheets API.
2. Create a service account and add a JSON key to it.
3. Share the spreadsheet with the service account's email address as an Editor.
4. Set `GOOGLE_SHEET_ID` (the part of the sheet's address between `/d/` and `/edit`), `GOOGLE_SERVICE_ACCOUNT_EMAIL` (`client_email` in the JSON) and `GOOGLE_SERVICE_ACCOUNT_KEY` (`private_key` in the JSON).
5. Redeploy, open Settings, and choose Import my sheet. Make a copy of the spreadsheet first, as a backup.

How the sync behaves:

- Columns are found by their headings in row 4 (or wherever the heading row is). Tabs must keep their names: Q1 Goals to Q4 Goals, Daily Check-in, Weekly Review, Finance.
- An edit in the dashboard is saved first, then written to its cell. If Google is unavailable, the edit stays queued.
- Cells that hold formulas are never written to.
- A blank cell means "not reported". It is never read as zero or as a missed day.
- If you change the same item in both places before a sync, the dashboard's version wins.
- Journal entries, tasks, milestones, quarterly reviews, career and SeedPay records stay in the database only.

### 6. Email (optional)

Add `RESEND_API_KEY` and `EMAIL_FROM` from [Resend](https://resend.com) to receive contact messages and check-in reminders. Reminder emails contain no goals or numbers. Turn them on in Settings. Vercel runs the daily job once, at 01:00 UTC. Without email, contact messages still appear in Settings.

### 7. Move endrits.com from GitHub Pages to Vercel

Do this once the `vercel.app` address works.

1. In Vercel, add `endrits.com` and `www.endrits.com` under Domains.
2. At your domain registrar, replace the four GitHub A records and the `www` CNAME with the records Vercel shows. Leave any other records alone.
3. In this repository's Settings, Pages, remove the custom domain, and disable the deploy workflow under Actions.

To go back, restore the GitHub records and the custom domain.

## How privacy is enforced

- Sign-in is Google only. Only verified addresses in `OWNER_EMAILS` are accepted, and the list is checked again on every request. There is no registration.
- Every private query goes through `ownerDb()` in `server/auth.ts`. Every action goes through `ownerAction()` in `server/actions.ts`. `tests/guard.test.ts` fails if new code goes around them.
- Private pages are rendered per request, never cached, and marked `noindex`.
- `scripts/check-static.mjs` fails the public build if it contains a private route or setting.

## Edit the site

- Headline, introduction, email and links: Settings in the dashboard, or `content/site.ts`.
- Story: `content/story.ts`. Experience, skills and awards: `content/profile.ts`. Case studies: `content/work/`.
- Photos: put the original in `content/media-src/`, add it to `content/media.ts`, and run `npm run images`. Location data is stripped.
- Résumé: replace `public/endrit-sylejmani-resume.pdf`.

A case study's `missing` list shows only in Settings, as a reminder of facts still needed. Leave a section empty rather than guess: empty sections don't appear.

The logo files in `public/brand/` are cut from the supplied artwork. Don't redraw or recolor them.
