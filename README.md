# BARAKA RWANDA: Electronics and Digital Services Platform

Online shop, counter sales (POS), inventory, delivery, promotions, digital-services assistance, support and finance for BARAKA SHOP, Rwanda.

**Honest status first: read documentation/PROGRESS.md and TEST_REPORT.md.** The database layer and the React website were built and tested. The Spring Boot backend is fully written but **has never been compiled or run**, because the build environment could not reach Maven Central. Expect to fix compile errors on first build. Docker was also not available, so the Docker Compose stack was never started.

## Layout
| Folder | Contents |
|---|---|
| database/migrations | Flyway V1 schema (52 tables), V2 business rules (stock, orders, payments, refunds, delivery, finance as PostgreSQL functions and triggers), V3 reference data |
| database/seed-data | Demo data for development only (clearly marked DEMO) |
| database/tests | 16 business-rule tests against real PostgreSQL |
| database/erd | Generated ERD (Mermaid) |
| backend | Java 21, Spring Boot 3.3, JDBC, JWT |
| frontend | React 18, Vite, Tailwind, TanStack Query |
| documentation | Guides, API, security, audit and test reports |
| deployment, scripts | Docker, backup/restore, verification |

## Run it (Docker)
1. `cp .env.example .env`; set POSTGRES_PASSWORD, JWT_SECRET (`openssl rand -base64 48`), BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD (12+ characters). Add `SPRING_PROFILES_ACTIVE=dev` to load demo products.
2. `docker compose up --build`
3. Open http://localhost:8081 and sign in with the bootstrap email and password. That creates the first Super Admin. Then remove BOOTSTRAP_ADMIN_PASSWORD from `.env`.

## Run it (development, no Docker)
- PostgreSQL 16 database `baraka`. Use the standard PostgreSQL 16 build (or the Docker image `postgres:16`) with `pg_trgm` enabled. The extension ships with PostgreSQL 16 (package `postgresql-contrib` on some systems). Minimal or custom builds without `pg_trgm` make search and inventory queries fail, so do not use them for development. The backend falls back to a simple text match when `pg_trgm` is missing, but the SQL migration `V1` needs it to create the search index.
- Backend: `cd backend && mvn spring-boot:run` with env vars from `.env.example` and `SPRING_PROFILES_ACTIVE=dev`.
- Frontend: `cd frontend && npm ci && npm run dev` (proxies /api to localhost:8080).

### CORS per environment
`CORS_ORIGINS` is a comma-separated list of exact website origins. The `dev` profile defaults to `http://localhost:5173,http://localhost:3000` (the Vite dev server). Production has **no default**: set `CORS_ORIGINS` to your real HTTPS origins (for example `https://baraka.rw,https://www.baraka.rw`). The backend refuses to start if the list is empty, and wildcards (`*`) or paths are rejected. See `.env.example`.

### Sign-in token lifetime
Access tokens are stateless JWTs and expire after **15 minutes** (900 seconds, `JwtService`). The browser renews them with the HttpOnly refresh cookie. Signing out clears the cookie; an access token that was already issued stays valid until it expires, so keep the lifetime short and use HTTPS (`COOKIE_SECURE=true`).

## Frontend design, themes, languages and analytics
- Design tokens, light/dark mode, motion tokens, effects and analytics are documented in `frontend/DESIGN_SYSTEM.md`.
- Dark mode follows the saved choice (`baraka.theme`) or the system setting. A pre-paint script in `frontend/index.html` applies it before the page draws.
- Languages: English, Kinyarwanda and French. `rw` and `fr` are **machine translations** and need a human review before launch (see the `_review` note in `frontend/src/locales/rw.json` and `fr.json`).
- Privacy-friendly analytics (no cookies, no personal data) are off by default. To turn them on, set these Vite build variables for the frontend:
  - `VITE_ANALYTICS_PROVIDER` = `plausible` or `umami`
  - `VITE_ANALYTICS_DOMAIN` = your site domain (for example `baraka.rw`)
  - `VITE_ANALYTICS_SRC` (optional) = script URL for self-hosted Plausible/Umami
  - `VITE_SITE_URL` (optional) = public site URL used for canonical links (default `https://baraka.rw`)
  - In Docker, pass them as build arguments or set them in `frontend/.env.production` before `npm run build`.
- SEO files: `frontend/public/robots.txt`, `frontend/public/sitemap.xml` (update the domain if it is not `https://baraka.rw`) and `frontend/public/og-image.png`.
- Content-Security-Policy in `frontend/nginx.conf` allows Google Fonts and `plausible.io`; add your own analytics host if you self-host.
- Preview the frontend without the Spring Boot backend: start the Vite dev server, then `node frontend/e2e/dev-preview-server.mjs` (mock fixtures on port 8080, development only).
- Checkout still requires a signed-in account: the backend `POST /orders/checkout` needs an authenticated user, so guest checkout was not added (login and payment logic were not changed).

## Checks you can run without Maven or Docker
`scripts/verify.sh` (needs PostgreSQL and Node): database tests, SQL statement validation, frontend lint, tests and build.

## Product gallery photos
- Admin: open **Products**, then **Edit** on a saved product. The **Gallery photos** box adds photos by link or upload, changes the order and removes them. It needs `PRODUCT_READ` to view and `PRODUCT_UPDATE` to change.
- Endpoints: `GET/POST /api/v1/admin/resources/products/{id}/images`, `PUT .../images/order`, `PUT .../images/{imageId}`, `DELETE .../images/{imageId}`. Table `product_images` is unchanged.
- Public: `GET /api/v1/products/{id}` returns `images` in the saved order. The main photo stays in the product image URL field and shows first.

## What is not included
Live MTN MoMo / Airtel Money / card payments (gateway credentials and webhook secret needed), SMS, maps, TOTP two-factor, product variants, loyalty program, guest checkout, an analytics provider account, and human review of the Kinyarwanda and French translations. See PROGRESS.md and `frontend/BACKEND_GAPS.md` for the full list and the reason for each.
