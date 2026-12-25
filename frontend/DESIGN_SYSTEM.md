# BARAKA RWANDA — Design System

One design language for the shop, account, digital services, staff, delivery and Super Admin screens, in light and dark mode.

## 1. Colour tokens

All colours are CSS variables in `src/index.css` and mapped in `tailwind.config.js`. Components use token classes and never raw hex values.

| Token | Light | Dark | Tailwind use |
| --- | --- | --- | --- |
| Primary | `#0B6E4F` | `#34D399` | `bg-brand`, `text-brand`, `border-brand` |
| Text on primary | `#FFFFFF` | `#0F1512` | `text-on-brand` |
| Accent | `#F5A524` | `#FBBF4D` | `bg-accent`, `text-accent` |
| Text on accent | `#111827` | `#111827` | `text-on-accent` |
| Background | `#FAFAF7` | `#0F1512` | `bg-surface` |
| Surface / card | `#FFFFFF` | `#18211D` | `bg-card` |
| Elevated fill | derived | derived | `bg-elevated` |
| Text | `#111827` | `#F3F4F6` | `text-ink` |
| Muted text | `#4B5563` | `#A7B0AA` | `text-ink-muted` |
| Border | `#E5E7EB` | `#2A3630` | `border-line` |
| Error | `#B42318` | `#F97066` | `text-danger`, `bg-danger` |
| Success | `#0B6E4F` | `#34D399` | `text-success` |
| Warning | `#96400E` | `#FBBF4D` | `text-warning` |

### Dark mode
- `ThemeProvider` (`src/lib/theme.jsx`) supports `light`, `dark` and `system`, saved in `localStorage` (`baraka.theme`) and applied as `data-theme` on `<html>` (plus `.dark`).
- A small inline script in `index.html` applies the saved theme before first paint.
- The header and mobile drawer have the sun/moon toggle. Toasts follow the theme.

### Scales
- **Spacing**: Tailwind 4 px scale. Section rhythm: `.section` = `mt-14`. Cards use `p-4` / `p-5`.
- **Radius** (3 values): `rounded-control` (12 px: inputs, buttons, chips) · `rounded-card` (16 px) · `rounded-modal` (20 px: modals, hero panels, drawers).
- **Shadow** (3 levels): `shadow-e1` · `shadow-e2` · `shadow-e3`, plus `depth1`–`depth3` for layered cards.
- **Type**: Inter for body, Plus Jakarta Sans for headings (`font-display`). `h1` 36–48 px, `h2` 24–30 px, `text-2xs` 12 px labels.
- **Z-index**: `z-header` 40 · `z-dropdown` 60 · `z-drawer` 50 · `z-toast` 80.
- **Layout width**: `.page-wrap` (`max-w-page` = 78rem) with responsive padding. Works from 320 px up.
- **Touch targets**: on coarse pointers `.btn`, `.btn-sm`, `.btn-icon`, inputs, chips and nav items are at least 44×44 px.
- **Safe areas**: header uses `.safe-top`; drawers, bottom nav and sticky bars use `env(safe-area-inset-bottom)`.

### Currency and dates
- `money()` in `src/lib/format.js` is the only price formatter: `RWF 25,000` (no decimals).
- Dates use `when()` / `day()` with the `Africa/Kigali` timezone.

### Language
- `i18next` + `react-i18next` with `en`, `rw` and `fr` (`src/locales`). The header button cycles English → Kinyarwanda → Français and saves (`baraka.lang`).
- `rw.json` and `fr.json` carry a `_review` note: both are **machine translations and need human review** before launch. All pages fall back to English.

## 2. Motion tokens

`src/lib/motion.js` exports `MOTION` (seconds/easing), `MOTION_CSS` and hooks:
- `usePrefersReducedMotion()` — true for `prefers-reduced-motion: reduce`.
- `useWeakDevice()` — low memory, few cores or data saver.
- `useInViewOnce()` / `useVisible()` — reveal once; pause canvas off screen.
- `useCountUp(value, { duration, format, start })` — counts up and ends on the exact value.

CSS mirrors them as `--motion-fast` (150 ms), `--motion-base` (220 ms), `--motion-slow` (360 ms), `--ease-out`, `--ease-snug`.

Motion rules:
- Every `.btn` and `.btn-icon` squeezes on press (`scale .955` / `.92`). Off for reduced motion.
- `Reveal` / `Stagger` / `StaggerItem` animate once on scroll (transform + opacity).
- `MaskReveal` reveals content with a clip-path mask.
- `AnimatedCounter` counts up on stats, totals and prices; reduced motion shows the exact value.
- `SubmitButton` + `Form`: `Send` → spinner → `Sent` only after the server confirms; on error the button becomes `Try again` and resends the same payload.
- `GlassHeart`: heart fills from the bottom like a glass on wishlist / favourite; the wishlist mutation rolls back on failure and shows an error toast.
- `Tabs` and the account nav use a sliding indicator (`layoutId`).
- `useFlyToCart` throws a copy of the product image to the cart; the cart badge bounces when the count grows.
- Sticky Add to cart / Buy bar on the product page at all widths; sticky action bar on order and service request detail pages.

## 3. Visual effects

All in `src/components/effects/`. Never used on checkout, payment, forms or admin screens.

| Effect | Component | Notes |
| --- | --- | --- |
| Fluid simulation | `FluidHero` | Canvas blobs react to the pointer; paused off screen / hidden tab; static for reduced motion and weak devices. |
| Image trail | `ImageTrail` | Images follow the pointer; on touch each tap shows one. |
| Scroll-driven 3D | `Scroll3D` | Section tilts as it scrolls. |
| 3D carousel | `Carousel3D` | Swipe, arrows, keyboard (arrows, Home, End). |
| Mask reveal | `MaskReveal` | Clip-path reveal. |
| Halftone shader | `HalftoneCanvas` | WebGL fragment shader; CSS dot fallback. |
| Text scramble | `ScrambleText` | Headings settle from random glyphs; `aria-label` keeps the real text. |
| Ripple | `Ripple` | Global pointer listener inside the public Layout only. |
| Hover preview | `HoverPreview` | Floating preview on desktop; tap option (Quick view) on phones. |

## 4. Component map

| Area | Files |
| --- | --- |
| Buttons/inputs/cards | `src/index.css` |
| UI kit | `src/components/ui.jsx` (Badge, Table, Pager, Modal, Drawer, Tabs, Dropdown, Switch, Stepper, Chip, ConfirmDialog) |
| Forms | `src/components/Form.jsx` (Zod rules, instant tick, error summary, image upload) + `SubmitButton.jsx` |
| SEO | `src/components/Seo.jsx` (title, description, OG/Twitter, canonical, JSON-LD) |
| Layout | `src/components/Layout.jsx` (header, mega menu, footer, mobile bottom nav, theme + language switches) |
| Shop | `ProductCard.jsx`, `ProductImage.jsx`, `CartDrawer.jsx`, `CompareTray.jsx`, `FlashSale.jsx` |
| Effects | `src/components/effects/*` |

## 5. Accessibility
- Skip link, landmark regions, one `h1` per page, visible focus rings in both themes.
- Icon-only controls have `aria-label`. Icons are `aria-hidden` unless meaningful.
- Overlays close on Escape and return focus. `prefers-reduced-motion` disables animations, transitions, smooth scroll, ripple and parallax.
- Decorative canvases and ripple layers are `aria-hidden` and ignore pointer events.
- Contrast targets WCAG AA for every token pair in both themes.

## 6. Privacy-friendly analytics
`src/lib/analytics.js` sends `page_view`, `product_view`, `cart_add`, `checkout_start` and `order_completed` with no cookies and no personal data. Set `VITE_ANALYTICS_PROVIDER` (`plausible` or `umami`), `VITE_ANALYTICS_DOMAIN`, and optionally `VITE_ANALYTICS_SRC` at build time. Do Not Track and Data Saver stop events. With no provider configured, nothing leaves the browser.
