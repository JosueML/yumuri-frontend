# Yumuri Frontend

[Español](README.es.md)

Web app for the **Campamento Yumuri** reservation system. Churches request the camp with rooms and meals from a
public page, and the camp staff manage requests, the calendar and the catalog from an admin panel.

- **API:** [JosueML/yumuri-backend](https://github.com/JosueML/yumuri-backend) (NestJS). This app needs it
  running.
- **Stack:** Next.js 16 (App Router), React 19, strict TypeScript, Tailwind CSS 4, pnpm, Vitest and Playwright.

## Features

- **Public pages, no account needed:**
  - `/solicitar`: booking request form with the active rooms and meals. Accepts
    `?entrada=YYYY-MM-DD&salida=YYYY-MM-DD` to prefill the dates.
  - Optional CAPTCHA on `/solicitar`, configured in the API (see below).
  - `/disponibilidad`: check a date range and a monthly calendar of booked days.
  - The login page links to both.
- **Staff panel:** dashboard, reservations (create, edit, approve with conflict resolution, reject, cancel,
  finish, history), occupancy calendar, rooms and meals with price-change decisions, users, change history, audit
  log and profile, according to each user's role.
- **Camp details** (name, address, phone, email) and public options all come from the API. Nothing is hard-coded.

## CAPTCHA on the public form

`GET /publico/configuracion` returns `captcha: { activo, proveedor, clavePublica }`. The form supports
**Cloudflare Turnstile**, **Google reCAPTCHA v2 (checkbox)** and **hCaptcha** (`proveedor`: `turnstile`, `recaptcha`
or `hcaptcha`):

- With `activo: false` nothing changes: no widget and no third-party script is loaded.
- With `activo: true`, the provider's official script is loaded only on `/solicitar` and its token is sent to
  `POST /publico/solicitudes` as `captchaToken`.
- If `activo` is `true` but `clavePublica` is missing (or the provider is unknown), the form shows a warning and
  cannot be sent.
- If the API rejects the token (`400`), the widget is reset and the user is asked to complete it again. Tokens are
  single-use, so the widget is also reset after any other error the API answered.

The app sends no Content-Security-Policy today. If you add one (in `next.config.ts` or at the proxy), allow the
provider's domains in `script-src`, `frame-src` and `connect-src`: `challenges.cloudflare.com` (Turnstile),
`www.google.com` and `www.gstatic.com` (reCAPTCHA), and `hcaptcha.com` and `*.hcaptcha.com` (hCaptcha).

## How it talks to the API (BFF pattern)

The browser **never** calls the API directly and never sees the token:

1. The login form calls a Next.js server action, which calls `POST /auth/login` on the API.
2. The JWT is stored in an `httpOnly` cookie (`secure` in production, `sameSite=lax`, 8 hours like the token).
3. Pages and actions run on the Next.js server, which calls the API with `Authorization: Bearer <token>`. That is
   why the API does not need CORS for this app.
4. If the API answers `401` (expired token or deleted user), the cookie is cleared and the user goes back to login.

## Requirements

- Node.js 22 and pnpm 10 (`corepack enable` installs the version pinned in `package.json`).
- The backend running locally, by default on `http://localhost:3000`.

## Getting started (local development)

1. **Start the backend** in another folder. Follow the
   [backend README](https://github.com/JosueML/yumuri-backend#getting-started-local-development): clone it, copy
   `.env.example` to `.env`, set `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`, and run `pnpm run start:dev`.

2. **Start the frontend** (this repository):

   ```bash
   pnpm install
   ```

   ```bash
   cp .env.example .env.local
   ```

   ```bash
   pnpm dev
   ```

   Open `http://localhost:3001` and sign in with the backend's admin account.

### Environment variables

| Variable | Description |
|---|---|
| `API_URL` | API base URL. Used only by the Next.js server. Locally `http://localhost:3000` |
| `FORWARD_CLIENT_IP` | Optional (`1`). Forwards the client IP to the API in `X-Forwarded-For` |

> **Rate limits.** The API allows 100 requests and 5 login attempts per minute **per IP**. With the BFF pattern
> every request leaves from the Next.js server, so without extra setup all users would share that limit. In
> production, with Next.js behind a trusted reverse proxy, set `FORWARD_CLIENT_IP=1` here and `TRUST_PROXY=1` in
> the API so limits apply per user. Do not enable it if Next.js is exposed directly to the internet: clients could
> spoof their IP.

## Deployment

It is a standard Next.js app listening on port 3001:

```bash
pnpm build && pnpm start
```

Set `NODE_ENV=production`, `API_URL` (the API's internal address if both run on the same network) and, behind a
reverse proxy, `FORWARD_CLIENT_IP=1`. On Dokploy it builds with Nixpacks (`NIXPACKS_NODE_VERSION=22`). The frontend
holds no secrets: the JWT secret lives only in the API.

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Development server on port 3001 |
| `pnpm build` / `pnpm start` | Production build and server on port 3001 |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | Generate Next.js route types and run `tsc --noEmit` |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm test:e2e` | End-to-end tests (Playwright) against the real backend |

## End-to-end tests locally

The e2e tests use the real API with a temporary SQLite database. In the backend folder, after `pnpm run build`:

```bash
NODE_ENV=development DB_TYPE=sqlite DB_FILE=/tmp/yumuri-e2e.sqlite JWT_SECRET=e2e-secret ADMIN_EMAIL=admin@yumuri.test ADMIN_PASSWORD=admin-e2e-12345 TRUST_PROXY=1 TZ=America/Havana node dist/main
```

Then in this repository:

```bash
pnpm build && E2E_ADMIN_EMAIL=admin@yumuri.test E2E_ADMIN_PASSWORD=admin-e2e-12345 pnpm test:e2e
```

Playwright starts Next.js on port 3001 with `FORWARD_CLIENT_IP=1`. Delete the SQLite file to start from scratch.

## CI

`.github/workflows/ci.yml` runs on every pull request and every push to `main`:

- **quality:** Node 22, `pnpm install --frozen-lockfile`, lint, `tsc --noEmit`, Vitest and `next build`.
- **e2e:** clones the backend, starts it with a temporary SQLite database and a test admin, and runs Playwright.

The e2e job only runs when the repository has a `BACKEND_REPO_TOKEN` Actions secret; without it the job is skipped
with a warning. Any token with read access to `JosueML/yumuri-backend` works. Set the optional Actions variable
`BACKEND_REF` to test against a backend branch other than `master`.

## Project structure

```text
src/
  app/    routes (App Router)
  lib/    API client, session and helpers (server-only unless noted)
  test/   Vitest setup
e2e/      Playwright tests
```

## License

[MIT](LICENSE) © JosueML
