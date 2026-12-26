# Upgrade checklist — road.rw / BARAKA RWANDA shop

Status: `[x]` done, `[~]` partly done, `[ ]` not done. Updated after each phase.

## Audit (2026-12-25)
- Stack: React 18 + Vite 6 + Tailwind 3 + TanStack Query + Framer Motion + three.js + i18next. Backend: Java 21 / Spring Boot 3.3 (Maven + JDK are NOT available in this environment, so backend cannot be compiled here). Database: PostgreSQL 16 migrations (not available here). Docker not available.
- Existing and working: shop, filters, sorting, product page, cart in localStorage, checkout (signed-in only), wishlist, compare, promotions, services, support, account, order tracking, admin (products, categories, stock, orders, delivery zones, promotions, users/roles, reports), i18n (en/rw), light monochrome theme, 15 unit tests, lint green.
- Broken / missing vs the request: monochrome palette (no green/amber tokens), no dark mode, no French, FAQ / returns / privacy / terms only short blocks on Support, no sticky Add to cart bar on desktop, no product variants (backend has none), guest checkout blocked by backend login requirement, no motion tokens/hooks, no glass heart, no send→sent button, no sliding tab indicator, none of the Phase 5 effects, no sitemap/robots/og image, no analytics, some `text-white`/`bg-white` tied to light theme.

## Phase 1 — Design and colours
- [x] Colour tokens light/dark (primary, accent, bg, surface, text, muted, border, error) in `index.css`
- [x] Dark mode (toggle + system) through `data-theme`
- [x] Tailwind mapping: brand = primary, accent = accent, on-brand / on-accent tokens
- [x] Fonts, spacing, radius, shadow, z-index kept consistent; 44px touch targets on coarse pointers
- [x] Home: hero with Shop button, categories, featured, new arrivals, delivery & payment, contact, footer

## Phase 2 — Shop
- [x] Search, categories, filters, sorting (existing; verified)
- [x] Product page: zoom (pointer and tap), price, real stock, delivery details, related products, sticky Add to cart / Buy bar on all sizes
- [ ] Product options (variants): not supported by backend schema — left out, no fake options
- [x] Cart survives refresh, wishlist, promo codes at checkout (existing; verified)
- [~] Short checkout + guest checkout: checkout is 4 short steps; guest checkout is blocked by the backend (`/orders/checkout` requires a signed-in user). Login logic not changed.
- [x] MTN MoMo, Airtel Money, cash on delivery (existing; payment confirmed on server by webhook/sandbox)
- [x] Delivery areas and fees, order confirmation, tracking, history, reorder ("Buy again")
- [x] Reviews from real buyers only (server checks a DELIVERED order)
- [x] WhatsApp and phone contact, FAQ, return, privacy, terms pages
- [x] English, Kinyarwanda, French; machine translations marked for review
- [x] Prices in RWF

## Phase 3 — Admin
- [x] Manage products, photos (URL + upload), categories, stock, orders, delivery fees, promo codes (existing)
- [x] Dashboard with real sales, orders, best sellers, low stock (existing)
- [x] Server-side role protection (`@PreAuthorize` on every admin endpoint; frontend guard is UX only)
- [x] Product gallery multiple photos: `ProductImageController` (`/admin/resources/products/{id}/images`: list, add, reorder, edit, remove; `PRODUCT_READ` / `PRODUCT_UPDATE`; max 12; audited). Admin product form has a gallery editor on saved products. No database change. Backend not compiled here (no JDK/Maven).

## Phase 4 — Motion and details
- [x] Shared motion tokens + hooks (`src/lib/motion.js`)
- [~] Button squeeze on landing, auth, portal and shop buttons (global `.btn` / `.btn-icon` rule; admin intentionally calm)
- [x] Shimmer skeletons (pages, images, grids)
- [x] Basket fly + cart counter bounce
- [x] Sticky Add / Buy bar on product detail (and sticky action bar on service request detail)
- [x] Instant tick on form fields, accessible errors
- [x] Sliding indicator on tab sets (Tabs, account nav, notifications filter, product gallery)
- [x] Count-up numbers on stats, totals, balances and prices (ends on exact value)
- [x] Staggered scroll reveal on home and long portal pages
- [x] Send → Sent after server confirms, with retry on failure
- [x] Heart fills like a glass on wishlist/favorite, with undo on failure

## Phase 5 — Visual effects (not on checkout, payment, forms, admin)
- [x] Fluid simulation in the hero
- [x] Image trail showcase
- [x] Scroll-driven 3D showcase
- [x] 3D carousel with swipe, arrows and keyboard
- [x] Mask reveal
- [x] Halftone shader
- [x] Text scramble on headings
- [x] Ripple on click / tap
- [x] Hover preview with a tap option

## Verification (2026-12-25)
- `cd frontend && npm run lint` → exit 0.
- `cd frontend && npm test` → 2 files, 15 tests pass.
- `cd frontend && npm run build` → exit 0 (warning: `Hero3DScene` chunk 906 kB; the home page no longer loads it).
- Browser checks at 320 / 375 / 768 / 1024 / 1440 / 1920 px were **not run**: the preview browser is blocked by the host and headless Chromium cannot start here (missing system libraries, no root to install them). Layout was checked by code review only. Run `npm run test:e2e` and check the widths on a real browser.
- Backend build, backend tests and database tests were **not run** (no Maven, JDK, PostgreSQL or Docker here).
- E2E spec (`frontend/e2e/customer-flows.spec.js`) was updated for the theme toggle and sticky bar, but not executed.
- `frontend/e2e/dev-preview-server.mjs` serves mock fixtures on port 8080 so the Vite dev server can be previewed without the backend (development only).
- Dark mode, theme toggle, 3-language cycle, glass heart, send→sent, count-up and the effects were not seen in a browser.

- [x] Keyboard, screen reader, reduced-motion support
- [x] Responsive images, lazy loading, effects paused off screen, simpler on weak devices
- [x] Server-side validation, permissions, price calculation, rate limits (existing in backend; login 20/min, public + payments 60/min)
- [x] SEO: titles, descriptions, product structured data, sitemap, robots, share image
- [~] Privacy-friendly analytics: first-party event tracker ready; needs an analytics provider or account to receive events
- [ ] Backend build and database tests: cannot run here (no Maven, JDK, PostgreSQL, Docker)

## Dashboard upgrade (25 Dec 2026)

- Every signed-in user lands on their own dashboard: staff at `/admin`, delivery agents at `/delivery`, customers at `/account`. Dashboard pages use a shared frame (sidebar + small top bar + content) and show no landing navbar or footer.
- Sidebar collapses on desktop, remembers the choice (`baraka.sidebar.collapsed`), marks the active page and opens as a drawer on phones. Menu items are filtered by server permissions.
- New migration `V8__bookings_and_services.sql`: `bookings` table, `digital_services.image_url` and `digital_services.published`, permission `BOOKING_HANDLE` (SUPER_ADMIN, ADMIN, SUPPORT_AGENT).
- New endpoints: `POST /api/v1/bookings`, `GET /api/v1/bookings/mine`, `POST /api/v1/bookings/{id}/cancel`. Admin bookings CRUD uses `BOOKING_HANDLE`.
- Resource lists (products, services, bookings, promo codes, etc.) have search, filters, sorting, pagination, bulk deactivate and CSV export of the current page. "Add product" has an Opening stock field; "Add service" has a photo and published switch.
- Users page: search, role filter, status filter, sorting, CSV export and soft delete (`DELETE /api/v1/admin/users/{id}`). The last active Super Admin cannot be removed.
- Landing hero uses `HeroBold`: headline "Power for every Rwandan home.", Shop now / Book a service, real photos with pointer/touch parallax, static with reduced motion.
- Home: stats card removed; featured products show 4 cards (2 on phones and tablets, 4 on large screens); service cards use icon, title, description, price note and button, with no images anywhere. `SERVICE_IMAGES` removed from `data/images.js`.
- Logo uses `frontend/public/icon.svg` (B mark) with the wordmark; only the B mark shows on small phones. `barak-logo.svg` was not found in the project.
- Verified by API: all 13 roles log in; server blocks forbidden calls (403); customer booking create/list/cancel; staff booking confirm/deactivate; service draft/publish/deactivate; product opening stock (5 available); user soft delete blocks login and restore works.
- Not verified: browser UI at 320–1920 px, dark mode, sidebar drawer and animations were not viewed (no working browser here). Rewards module was skipped (no table). `mvn test` still needs Docker.
