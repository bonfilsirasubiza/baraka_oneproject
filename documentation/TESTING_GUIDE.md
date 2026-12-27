# BARAKA RWANDA - Complete Project Testing Guide

Version 1.0 - 26 December 2026
Project: BARAKA RWANDA online shop (React + Vite frontend, Java Spring Boot backend, PostgreSQL database)
Live test link: use the current site link from the developer (the free tunnel link changes when the server restarts)

## 1. About this guide

This guide helps you test the whole BARAKA RWANDA project step by step. It covers the public shop, the customer account, all staff and admin screens, the server API, the database rules, phone screens, accessibility, and bad or unusual input.

Use this guide in four ways:

1. Manual browser test: follow the test case tables in the site. This is the main way.
2. API test: run the curl commands in Section 11 to test the server directly.
3. Automated test: run the existing unit, end-to-end, backend and database tests in Section 12.
4. Edge case test: use Section 14 to try bad input, limits and unusual states.

Every test case has an ID, what to do, what you should see, and a box to mark the result.

### 1.1 Test result states

| State | Meaning |
|---|---|
| NOT RUN | The tester did not start this test yet. |
| PASS | The result matches "What you should see" fully. |
| FAIL | The result is different. Add a bug report with a screenshot. |
| BLOCKED | You cannot test because something else is broken first. Write what blocks it. |
| SKIPPED | You chose not to test it now. Write why (for example "needs email inbox"). |

### 1.2 Bug severity levels

| Level | Meaning | Examples |
|---|---|---|
| S1 Critical | A main flow stops working or data or money is wrong. | Cannot log in, order is placed twice, stock goes negative, private data leaks. |
| S2 High | An important feature is broken, but a workaround exists. | Booking cannot be cancelled, report PDF is blank, role guard fails. |
| S3 Medium | A feature works with a small problem. | Wrong total on one edge case, filter does not keep its state. |
| S4 Low | Small look or text problem. | Typo, small spacing issue, unclear message. |

### 1.3 Suggested test order

1. Section 2: setup, test accounts and demo data.
2. Section 3: smoke tests (SMK). Stop and report if any smoke test fails.
3. Sections 4 to 10: full browser tests, area by area.
4. Section 11: API checks.
5. Section 12: automated tests.
6. Section 13: phone screen, keyboard and accessibility tests.
7. Section 14: bad input and edge cases.
8. Section 15: write the results and sign off.
9. Section 16: quick checklist before every release.

## 2. Setup before testing

### 2.1 What you need

- A computer with Chrome or Firefox, or a phone.
- Two browser windows: one normal window and one private/incognito window. Use them to be signed in as two users at the same time (for example Customer and Admin).
- The current live link. If the developer gives a new link, use the new link in all tests.
- A notebook or this PDF to mark PASS or FAIL.

### 2.2 Test accounts

All test accounts use the same password: Test12345!

| Email | Role | Lands on after login | Good for |
|---|---|---|---|
| test.superadmin@baraka.test | Super Admin | /admin | All admin screens, reports, settings, audit log, roles. |
| test.admin@baraka.test | Admin | /admin | Daily staff work with normal permissions. |
| test.customer@baraka.test | Customer | /account | Orders, bookings, requests, tickets, notifications from TEST seed. |
| test.customer2@baraka.test | Customer | /account | Second customer: checkout, booking limits, wrong password lock test. |

Notes:

- Old staff accounts such as test.salesstaff@baraka.test exist in demo data and now have the Admin role. There are only three roles: Super Admin, Admin and Customer.
- Do NOT test the wrong-password lock on the main accounts. After 5 wrong passwords, the account is locked for 15 minutes. Use test.customer2@baraka.test for that test, or make a new account.

### 2.3 Demo data you can test with

All demo records are labelled DEMO or TEST. They are not real products or real customers.

| Data | Values |
|---|---|
| Products | 9 DEMO products with opening stock 20 each at Main Shop. |
| Featured products | DEMO Tecno Spark smartphone (RWF 135,000, offer RWF 125,000, 12-month warranty), DEMO Itel feature phone (RWF 15,000, 6-month), DEMO Oraimo 10000mAh power bank (RWF 18,000, 6-month). |
| Other products | DEMO Oraimo wireless earbuds (RWF 22,000, offer RWF 19,500), DEMO solar LED light (RWF 6,500), DEMO solar torch (RWF 4,500), DEMO multi-socket (RWF 8,000), DEMO TV telecommand (RWF 5,000), DEMO rechargeable radio (RWF 12,000). |
| Categories | 8 categories: Smartphones, Radios, Telecommands, Solar LED lights, Torches, Multi-sockets, Power banks, Headphones. |
| Digital services (8) | Irembo, RRA, RDB, RSSB, RURA, Bank Agent, Mobile Money, Utility bills. Price depends on the work; staff confirm it. |
| Delivery: Kigali city | Fee RWF 3,000. Free over RWF 200,000. About 2 days. Cash on delivery allowed. |
| Delivery: Southern town | Fee RWF 1,000. Free over RWF 50,000. About 1 day. Cash on delivery allowed. |
| Delivery: Other districts | Fee RWF 5,000. No free delivery. About 4 days. Cash on delivery NOT allowed. |
| Coupon KARIBU | 5% off, minimum order RWF 10,000, one use per customer. |
| Automatic offers | DEMO Flash sale: 10% off all orders over RWF 25,000, max RWF 15,000. DEMO Weekend deal: 5% off, minimum RWF 10,000, max RWF 8,000. These two offers have an end date. If they expired, reset demo data or ignore the automatic discount. |
| TEST customer records | 4 TEST orders (paid POS sales, one assigned delivery, one waiting delivery), 3 service requests SR-TEST0001 to SR-TEST0003, 2 support tickets, 1 notification, booking records may be empty. |
| TEST repair and warranty | Repair job RJ-TEST001 for phone +250788000001 (DEMO seed shows TEST data). Warranty records may be empty; create one in admin to test the public check. |
| TEST expense and audit | Expense TEST-EXPENSE-1, audit action TEST_SEED. |

Important: some automatic offers can add a discount line to totals. Always read the "Discount" line and make sure: Total = Subtotal - Discount + Delivery fee.

### 2.4 Saved TEST bookings

New bookings are saved in the database table `bookings` with status PENDING, CONFIRMED, COMPLETED or CANCELLED. The TEST seed can contain no booking at first. Create a booking from /services (Book a date) or from /account?tab=bookings to test the list, cancel button and admin Bookings page.

### 2.5 Start the project on your computer (optional)

You do not need this if you test the live link.

One-port local run (frontend build + API proxy on port 8088):

```
# 1. Start PostgreSQL (Docker) and the backend with the dev profile on port 8080
docker compose up -d db
cd backend
mvn -q -DskipTests package
SPRING_PROFILES_ACTIVE=dev SERVER_PORT=8080 \
  DB_URL=jdbc:postgresql://127.0.0.1:5432/baraka DB_USER=baraka DB_PASSWORD=change_me \
  JWT_SECRET=change_me_to_at_least_32_chars COOKIE_SECURE=false \
  PUBLIC_URL=http://127.0.0.1:8088 java -jar target/baraka-backend-1.0.0.jar

# 2. In a second terminal: build the frontend and serve it with the proxy
cd frontend
npm install
npm run build
cd ..
node serve-all.mjs
```

Open http://localhost:8088. The dev profile loads the DEMO/TEST seed data again on start.

Production deploy steps are in DEPLOYMENT_GUIDE.md and documentation/ folder.

Caution: never run destructive SQL (DELETE, DROP, TRUNCATE) on the live database. Ask the owner first. To test delete actions, create a new record (product, booking, ticket) and delete that record only.

## 3. Smoke tests (SMK) - run first

| ID | What to do | What you should see | OK |
|---|---|---|---|
| SMK01 | Open the site home page in a private window. | Home page loads in the white (light) theme. No blank screen. | [ ] |
| SMK02 | Open browser developer console (F12) on home. | No red errors. Images show. | [ ] |
| SMK03 | Open /shop. | Shop page lists the products with images and RWF prices. | [ ] |
| SMK04 | Click a product card. | Product page opens with title, price and image. | [ ] |
| SMK05 | Open /login and sign in as test.customer@baraka.test. | You land on /account customer dashboard. | [ ] |
| SMK06 | Sign out. Sign in as test.superadmin@baraka.test. | You land on /admin admin dashboard. | [ ] |
| SMK07 | Sign out. Sign in as test.admin@baraka.test. | You land on /admin. Admin menus show, Super Admin-only items are hidden. | [ ] |
| SMK08 | Open the site link with /api/v1/public/store at the end. | JSON shows services (8), categories, featured products, zones. | [ ] |
| SMK09 | Open /delivery. | The page shows the 404 "Page not found" screen (delivery role was removed). | [ ] |
| SMK10 | Resize the browser to phone width (about 360px). | No horizontal scrollbar on home and shop. Menu button shows. | [ ] |

## 4. Home page and public pages (HOME)

| ID | What to do | What you should see | OK |
|---|---|---|---|
| HOME01 | Clear site data (DevTools > Application > Clear storage), then open home. | Light theme by default: html attribute data-theme is light. No dark flash. | [ ] |
| HOME02 | Look at the hero area. | Simple white hero with clear title and a main button. Button scrolls to the Featured products section. No "Quick View Devices" block. | [ ] |
| HOME03 | Scroll to "Featured products". | Exactly 4 product cards show by default. Every card has a clear device image. Cards use the sample card style: rounded framed image on top, pill badge top-left, heart top-right, Quick view and Compare pills over the image bottom, brand, bold title, stock and reviews, price in RWF, warranty, green Add to cart. | [ ] |
| HOME04 | Click a category chip (for example Radios), then click All. | Chips filter the cards. All returns 4 cards. | [ ] |
| HOME05 | Scroll to "Find what you need" (categories). | Exactly 4 category cards show by default: Smartphones, Radios, Telecommands, Solar LED lights. Cards are tall (about 240px on desktop). Each device image is fully visible with no cropping. | [ ] |
| HOME06 | Click a category card. | Shop opens with that category filter active and the URL has category=... | [ ] |
| HOME07 | Scroll to the Services area on home. | 8 services show, including Utility bills (REG electricity and WASAC water bills). | [ ] |
| HOME08 | Check the whole home page for fake content. | No fake reviews, fake ratings, fake stock, fake discounts, fake countdowns, and no "What customers say" section. | [ ] |
| HOME09 | Scroll to "Frequently asked questions". | Section fills the left and right edges, the same as Featured products. Left: QUESTIONS label, title, short line, Talk to us button, All questions button. Right: 5 numbered question cards. Question 01 is open by default. | [ ] |
| HOME10 | Click question 03, then click it again. | Question 01 closes and 03 opens with its answer. Clicking 03 again closes it. Talk to us goes to /contact. All questions goes to /faq. | [ ] |
| HOME11 | Click the theme button in the header (moon/sun icon). Refresh the page. | Theme changes to dark and stays dark after refresh. Switch back to light. Both themes are readable. | [ ] |
| HOME12 | Use the header menu: Shop, Categories, Digital services, Promotions, Support. | Every link opens the correct page. The Categories menu lists categories. | [ ] |
| HOME13 | At phone width, open the menu button, then close it. | Menu fits the screen, links work, page scroll locks while open, and close works with the X button and Esc key. | [ ] |
| HOME14 | Use the footer links: Shop, Services, Support, FAQ, Returns, Privacy, Terms, Contact. | Every link opens a real page with text and no error. | [ ] |
| HOME15 | Open /contact. | Phone, WhatsApp and support links show. If no phone is set in Settings, a clear fallback text shows. | [ ] |
| HOME16 | Open a wrong address such as /this-page-does-not-exist. | 404 page shows "Page not found" with Go home and Browse shop buttons. | [ ] |
| HOME17 | Open /faq, /returns, /privacy, /terms. | Each page has a title and readable content. No lorem ipsum. | [ ] |

## 5. Shop, products, wishlist, compare and promotions (SHOP)

| ID | What to do | What you should see | OK |
|---|---|---|---|
| SHOP01 | Open /shop. | Heading "Shop electronics", product count text, all published products, and filters. | [ ] |
| SHOP02 | Check every product card in the grid (all 9 DEMO products). | Each card: framed rounded image loads (no blank image), pill badge if offered or NEW, heart, Quick view and Compare pills, brand, bold title, "No reviews yet" or real reviews, In stock, price, old price when discounted, warranty line, green Add to cart. | [ ] |
| SHOP03 | Check the card image on a discounted product such as DEMO Tecno Spark smartphone. | Discount badge shows -7% and the old price is crossed out. | [ ] |
| SHOP04 | Type "radio" in the shop search box. | Heading shows Results for "radio", only the radio product shows, count is correct. | [ ] |
| SHOP05 | Search for "zzzz". | Empty state message shows. Clear search returns the full list. | [ ] |
| SHOP06 | Filter by category Radios (radio button). | URL changes to category=..., the radio is checked, count changes, only radios show. | [ ] |
| SHOP07 | Click Clear all. | Full list returns and the count is back. | [ ] |
| SHOP08 | Change Sort products to Price low to high, then high to low. | URL gets sort=..., cards reorder by price correctly. | [ ] |
| SHOP09 | Use brand and price filters if shown, then reload. | Filters stay or reset cleanly; no error. Grid can be cleared. | [ ] |
| SHOP10 | Go to the last page or click Load more if shown. | All products can be reached; page controls work for next, previous and page number. | [ ] |
| SHOP11 | Open DEMO rechargeable radio. | Product page: title, image, price, warranty (3 months), stock, description, specifications, Add to cart, related products. | [ ] |
| SHOP12 | On the product page, click Add to cart, then open the cart drawer. | Drawer shows "Your cart (1)" with the product and price. Header cart badge shows 1. | [ ] |
| SHOP13 | In the drawer, click + (increase quantity). | Quantity becomes 2 and the line total doubles. Cart badge shows 2. | [ ] |
| SHOP14 | Add more than stock allows (opening stock is 20) using + repeatedly or the product quantity field. | Quantity stops at available stock and shows the available limit. You cannot add more than stock. | [ ] |
| SHOP15 | On a card, click Quick view. Then click Close, then open again and press Esc. | Modal opens and stays open, shows product details and Add to cart, closes with the X and with Esc, focus returns to the card. | [ ] |
| SHOP16 | Signed out, click the heart on a card. | You are asked to sign in. After sign-in as test.customer@baraka.test, the product can be saved. | [ ] |
| SHOP17 | Signed in as customer, click the heart on two products, open /wishlist, refresh. | Both products show in /wishlist and stay after refresh. Remove one item works. | [ ] |
| SHOP18 | Click Compare on 2 products, open /compare. | Both products show side by side with price and details. | [ ] |
| SHOP19 | Click Compare on 2 more products (total 4), then a 5th product. | The list takes 4 products. The 5th is refused with a clear message (max 4). | [ ] |
| SHOP20 | Remove a product from compare, then Clear all. | Removed item disappears; Clear all empties the compare list. | [ ] |
| SHOP21 | Open /promotions. | Active offers show with correct discount text. Expired offers do not show. Countdown moves down only when there is a real end date. | [ ] |
| SHOP22 | Open /product/999999 (a product that does not exist). | Friendly "not found" error with a way back to the shop. The page does not crash. | [ ] |
| SHOP23 | Open /shop at phone width. | Cards stack in 1 column (2 from about 480px), filters and sort still usable. | [ ] |

## 6. Cart and checkout (CART)

| ID | What to do | What you should see | OK |
|---|---|---|---|
| CART01 | Open /cart with an empty cart. | Empty state "Your cart is empty..." and Browse products button. | [ ] |
| CART02 | Add DEMO Oraimo wireless earbuds (offer price RWF 19,500) to the cart. | Cart uses the offer price RWF 19,500, not RWF 22,000. | [ ] |
| CART03 | Use - and + on a cart line. | Subtotal and line total update. - at 1 removes the item or stops at 1 as designed. + stops at stock. | [ ] |
| CART04 | Click Save for later on a line. | The item moves to "Saved for later (1)". The cart count drops. | [ ] |
| CART05 | Click Move to cart on the saved item. | Item returns to the cart with the same price and quantity. | [ ] |
| CART06 | Click Remove on a cart line. | Line disappears and totals update. Remove all shows the empty cart state. | [ ] |
| CART07 | Refresh the page with items in the cart. | Cart items stay after refresh. | [ ] |
| CART08 | Check the order summary on /cart. | Subtotal matches the items. It says delivery and discounts are at checkout. Proceed to checkout button shows. | [ ] |
| CART09 | Signed out, click Proceed to checkout. | You are sent to /login. After sign-in the checkout or cart is reachable again. No error. | [ ] |
| CART10 | Signed in as test.customer@baraka.test, open /checkout with an item. | Checkout page with steps Contact, Delivery, Payment, Review. | [ ] |
| CART11 | Step 1 Contact: clear the name and phone, click Continue. | Errors show: "Enter your full name" and "Use the format +2507XXXXXXXX". You cannot continue. | [ ] |
| CART12 | Enter a valid name and phone +250788123456, click Continue. | Step 2 Delivery opens. | [ ] |
| CART13 | Step 2: choose delivery zone Kigali city. Look at the fee text. | Fee shows RWF 3,000 (or free when subtotal is over RWF 200,000) and ETA about 2 days. | [ ] |
| CART14 | Choose province Kigali, district Gasabo, sector Kimironko, and write a street address. | Dropdown lists change with each choice. Missing district or sector blocks Continue with a clear hint. | [ ] |
| CART15 | Make the cart subtotal over RWF 200,000 (for example 2 x DEMO Tecno Spark smartphone) and choose Kigali city. | Delivery fee becomes RWF 0 (free over RWF 200,000). | [ ] |
| CART16 | Step 2: instead of a zone, choose pickup at the store (zone field empty). | No address is needed. | [ ] |
| CART17 | Step 3 Payment with delivery to Kigali city. | Methods: MTN Mobile Money, Airtel Money, Bank transfer, Cash on delivery. No "Cash at the store". | [ ] |
| CART18 | Step 3 Payment with zone Other districts. | Cash on delivery is NOT listed. Only MoMo, Airtel Money and Bank transfer. | [ ] |
| CART19 | Step 3 Payment with pickup. | Methods: Cash at the store, MTN Mobile Money, Airtel Money, Bank transfer. No cash on delivery. | [ ] |
| CART20 | Step 4: tick the terms checkbox, then untick it and click Place order. | Unticked shows "Please accept the terms and conditions" and no order is placed. | [ ] |
| CART21 | Enter coupon KARIBU with a cart over RWF 10,000. | 5% discount line shows and total goes down. | [ ] |
| CART22 | Use KARIBU on a cart under RWF 10,000 (for example 1 x DEMO solar torch RWF 4,500). | Message says the order is below the coupon minimum. No discount. | [ ] |
| CART23 | Enter a wrong coupon code (for example HELLO123). | Message says the coupon is invalid or expired. Total does not change. | [ ] |
| CART24 | Use KARIBU a second time with the same customer account. | Message says the coupon usage limit is reached (one use per customer). | [ ] |
| CART25 | Place a COD order to Kigali city with valid details. | You land on /orders/{id}?new=1 with "Order placed successfully", the order number, and "Pay in cash when your order arrives." Cart badge shows 0. | [ ] |
| CART26 | Check the new order in /account?tab=orders and in admin Orders. | Same order number, total and items show for the customer and for staff. | [ ] |
| CART27 | Place an order with MTN Mobile Money. | Order detail shows payment step for mobile money (sandbox in demo). Complete the payment: status becomes CONFIRMED and payment PAID. | [ ] |
| CART28 | Place an order with Bank transfer. | Order detail shows bank transfer instructions with the order number. Order stays PENDING/UNPAID until staff records the payment. | [ ] |
| CART29 | On the Review step, click Place order twice very fast (or on a slow network). | Only ONE order is created. The button is disabled while submitting. | [ ] |
| CART30 | Open a PENDING order, click Cancel order and confirm. | Status becomes CANCELLED. Stock goes back (check the product stock in admin Inventory). | [ ] |
| CART31 | Cancel a DELIVERED order (or try). | Cancel is not offered or shows a clear message. No stock change. | [ ] |
| CART32 | On an order detail page, click the invoice download. | Invoice PDF downloads and opens, with order number, items, totals and customer details. | [ ] |
| CART33 | On a delivered or old order, click Buy again. | Items are added to the cart with current prices and stock limits. | [ ] |
| CART34 | Check order totals on the Review step and on the order page. | Subtotal - Discount + Delivery = Total. RWF values have no decimals. Old price and new price are not mixed. | [ ] |
| CART35 | Refresh the page during checkout step 2 or 3. | Page reloads without a crash; you can continue. Cart items stay. | [ ] |

## 7. Customer dashboard and account (CUST)

Login as test.customer@baraka.test and land on /account.

| ID | What to do | What you should see | OK |
|---|---|---|---|
| CUST01 | Check the dashboard frame. | Sidebar and top bar are fixed. Only the middle content area scrolls. The page (window) does not scroll. Sidebar itself does not scroll. | [ ] |
| CUST02 | Count the menu items in the customer sidebar. | 8 items: Overview, Orders, Bookings, Service requests, Favorites, Messages, Notifications, Profile. | [ ] |
| CUST03 | Look at Overview cards and welcome block. | Real numbers from your records (orders, active requests, notifications, bookings). Profile completion bar works. No NaN, undefined or fake numbers. | [ ] |
| CUST04 | Open Orders tab and search by order number, filter by status. | Table filters correctly. Open an order from the list and come back. | [ ] |
| CUST05 | Open Bookings tab. | List of your bookings (or empty state with a way to book). | [ ] |
| CUST06 | Go to /services as a signed-in customer, choose a service, and click Book a date. | Booking form opens with service name, date, time, notes and phone. | [ ] |
| CUST07 | Try to send a booking with a past date. | Error "Choose today or a later date". Not saved. | [ ] |
| CUST08 | Try to send a booking with phone 0788123456. | Error asks for the format +2507XXXXXXXX. Not saved. | [ ] |
| CUST09 | Choose today or a later date, a time (for example 10:00), notes, and valid phone +250788123456, then submit. | Success message. The booking shows in /account?tab=bookings with status PENDING. | [ ] |
| CUST10 | Cancel a PENDING or CONFIRMED booking from Bookings. | Status becomes CANCELLED. The admin Bookings page shows the same status. | [ ] |
| CUST11 | Try to cancel a COMPLETED or already CANCELLED booking (ask admin to set COMPLETED first). | Cancel is not offered or shows "This booking can no longer be cancelled". | [ ] |
| CUST12 | Open Service requests tab and open SR-TEST0003 (COMPLETED). | Details, status, charge, paid mark and messages show. Reference and service name are correct. | [ ] |
| CUST13 | Open SR-TEST0001 (SUBMITTED) and send a message in the request. | Your message appears with author and time. Admin sees it on the request page. | [ ] |
| CUST14 | From /services click Request service on any service and send a request. | Request is created with a new reference and status SUBMITTED. It shows in your Service requests tab. | [ ] |
| CUST15 | Open Favorites tab. | Products you saved with the heart show here. Remove one works and /wishlist also updates. | [ ] |
| CUST16 | Open Notifications tab. | TEST notification shows. Click mark as read or mark all read. Unread count goes down. | [ ] |
| CUST17 | Open Messages (Support) tab. | Your TEST tickets show: "TEST Ticket: Cannot sign in" OPEN, and "TEST Ticket: Delivery question" CLOSED. Open one and read messages. | [ ] |
| CUST18 | Reply in an open ticket. | Reply shows in the thread. Admin ticket view also shows it. | [ ] |
| CUST19 | Open /support signed in, write a subject and message, click Send ticket. | Success message. New ticket appears in your Messages tab and in admin Support tickets. | [ ] |
| CUST20 | Open /support signed out. | You see "Sign in to open a support ticket" and the repair and warranty checks still work without sign in. | [ ] |
| CUST21 | Open Profile tab and change full name, phone, district or address. Save. Refresh. | Success toast. New values stay after refresh. Profile completion % updates. | [ ] |
| CUST22 | Use Export my data (if shown). | A file downloads with your account data. No other customer data is in it. | [ ] |
| CUST23 | Use Delete account on a NEW test account only. First cancel, then confirm. | Cancel keeps the account. Confirm asks for confirmation and handles the account as designed (data privacy flow). | [ ] |
| CUST24 | Click Sign out. Then open /account directly. | You are sent to /login. Back button does not show old private data. | [ ] |

## 8. Sign up, sign in and security (AUTH)

| ID | What to do | What you should see | OK |
|---|---|---|---|
| AUTH01 | Open /register and make a new customer with a new email, full name, phone +2507XXXXXXXX and password of 8+ characters. | Account is created. A verify email link is sent (in dev, check the backend log). New user gets only the CUSTOMER role. | [ ] |
| AUTH02 | Sign in with the new account. | You land on /account. No admin links are visible. | [ ] |
| AUTH03 | Register with the same email again. | Clear error: email already used or similar. No second account. | [ ] |
| AUTH04 | Register with password "123" or invalid phone "0788" or bad email. | Field errors show. Form is not sent. | [ ] |
| AUTH05 | Sign in as Super Admin, Admin and Customer one by one. | Super Admin and Admin land on /admin. Customer lands on /account. | [ ] |
| AUTH06 | Sign in with a wrong password for test.customer2@baraka.test. | Message "Wrong email or password". | [ ] |
| AUTH07 | Enter 5 wrong passwords in a row for test.customer2@baraka.test. | Account locks: "Too many attempts. Try again in 15 minutes". Correct password is also refused while locked. Wait or ask admin to unlock; do not do this on main accounts. | [ ] |
| AUTH08 | While signed in, open /login and /register. | You are redirected to your dashboard (/admin or /account). | [ ] |
| AUTH09 | Signed out, open /forgot and send a real test email, then an unknown email. | Both show the same neutral message ("If the account exists, a reset link has been sent"). The link is in the email or in the backend log in dev. | [ ] |
| AUTH10 | Open the reset link and set a new password (8+ characters). | Success "Password changed. Please sign in". Old password fails; new password works. | [ ] |
| AUTH11 | Open a reset or verify link a second time (or an expired link). | "This link is invalid or has expired". | [ ] |
| AUTH12 | Use the verify email link from a new registration. | "Email verified". Second use fails with invalid/expired. | [ ] |
| AUTH13 | Signed out, open /account, /admin, /wishlist, /checkout, /orders/1, /requests/1. | All send you to /login. No private data is shown first. | [ ] |
| AUTH14 | Sign in as Customer, then open /admin. | Message "You do not have permission to view this page." You do not see the admin dashboard. | [ ] |
| AUTH15 | Sign in, refresh the page. Then sign out. | Refresh keeps you signed in. Sign out clears the session; refresh does not sign you back in. | [ ] |
| AUTH16 | Check password fields and URLs. | Password fields are masked. Passwords never show in the URL, page text, or console. | [ ] |

## 9. Roles and permissions (ROLE)

There are exactly three roles: SUPER_ADMIN (Super Admin), ADMIN (Admin) and CUSTOMER (Customer).

| ID | What to do | What you should see | OK |
|---|---|---|---|
| ROLE01 | As Super Admin, open Users and roles. | The role list shows only Super Admin, Admin, Customer. | [ ] |
| ROLE02 | Look for "New role" or "Delete role" buttons. | No create or delete role button exists. Page text says there are three fixed roles. | [ ] |
| ROLE03 | As Super Admin, count the sidebar top-level groups. | 9 groups: Dashboard, Platform health, Users and roles, Catalog, Sales, Content, Support, Reports, Settings. Each opens a page. | [ ] |
| ROLE04 | Sign in as Admin and count the sidebar top-level groups. | 7 groups. Super Admin-only items are hidden: Platform health, Users and roles, Audit log (and role-only actions). | [ ] |
| ROLE05 | As Admin, type /admin/health or /admin/users in the address bar. | Page does not show protected data; a permission message or safe state shows. | [ ] |
| ROLE06 | As Customer, check the header and account menus. | No admin menu items and no links to /admin or old /delivery. | [ ] |
| ROLE07 | Open /delivery signed in as any role. | 404 Page not found. | [ ] |
| ROLE08 | As Super Admin in Users and roles, change the role of the NEW account from AUTH01 from Customer to Admin. Sign in as that user. | That user lands on /admin and sees the Admin menu. Change back to Customer and sign in again: lands on /account. | [ ] |
| ROLE09 | In Users and roles, disable the new account (status not ACTIVE) and try to sign in as it. | Sign-in refused: "This account is not active". Enable it again: sign-in works. | [ ] |
| ROLE10 | Use Reset password for the new account in admin. Sign in with the new password. | New password works; old password does not. | [ ] |
| ROLE11 | As Customer, open /admin/orders or /admin/reports directly. | Blocked with the permission message. No admin data shows. | [ ] |

## 10. Admin panel (ADM) - staff and Super Admin

Login as test.admin@baraka.test for daily work and test.superadmin@baraka.test for Super Admin-only pages. Create a new record for delete tests so demo data stays clean.

### 10.1 Dashboard, users, health, settings, audit, style guide

| ID | What to do | What you should see | OK |
|---|---|---|---|
| ADM01 | Open /admin as Admin and as Super Admin. | Dashboard cards (orders, customers, products, pending, stock value, month revenue) and sales trend show real numbers. No NaN or undefined. | [ ] |
| ADM02 | Do a POS sale or confirm an order, then open the dashboard again. | Sales and order numbers change to match the new action. | [ ] |
| ADM03 | Open Platform health as Super Admin. | Health checks show database and service status with clear OK or problem text. | [ ] |
| ADM04 | Open Users and roles, search for "test.customer", open a user. | User details, status, role and actions show. Search and filters work. | [ ] |
| ADM05 | Edit the new test user's full name and save. | Success toast. Value stays after refresh. | [ ] |
| ADM06 | Open Settings as Super Admin, change a safe value such as the business phone, save. Open /contact or home. | The new value shows on the public site. Put the old value back. | [ ] |
| ADM07 | Open Audit log. | Recent actions (LOGIN, CREATE, CANCEL...) show with actor, action, time. Search and filter work. | [ ] |
| ADM08 | Create or edit a product, then open Audit log again. | A new log row for your action appears. | [ ] |
| ADM09 | Open Style guide (/admin/style-guide). | Colors, buttons, badges and inputs show in both themes with readable contrast. | [ ] |
| ADM10 | As Admin, try /admin/settings and /admin/audit. | Super Admin-only actions are blocked with a clear message or hidden control. | [ ] |

### 10.2 Catalog: products, categories, brands, services, inventory, purchases, suppliers, warehouses

| ID | What to do | What you should see | OK |
|---|---|---|---|
| ADM11 | Open Catalog > Products. | Columns SKU, name, price, condition, published, active show. Filters (Status, Active, Featured) and search work. | [ ] |
| ADM12 | Click Add product and create a product: unique SKU, name, category, price 10000, purchase cost 6000, opening stock 5, condition NEW, Published on, Featured off. Save. | Product appears in the list. Opening stock movement is created. | [ ] |
| ADM13 | Open the new product in the shop. | It shows with its price and stock (In stock), if published. | [ ] |
| ADM14 | Try Add product with missing required fields, then with the same SKU again, then with negative price. | Clear field or server error. No record is created. | [ ] |
| ADM15 | Edit the new product: change the price and description. Save. | Shop and product page show the new price and text. | [ ] |
| ADM16 | Upload a product photo (JPG or PNG) in the product form or gallery. Reorder or delete gallery images. | Photo uploads with preview. The first photo shows on the shop card and product page. | [ ] |
| ADM17 | Upload a wrong file type (for example .txt or .exe) and a very large image. | Upload is rejected with a clear error. No broken image shows. | [ ] |
| ADM18 | Turn Published OFF for the new product and save. Open the shop. Then turn it ON. | Product disappears from the shop and public list when OFF, and comes back when ON. | [ ] |
| ADM19 | Turn Featured ON for the new product and save. Open home. Then turn it OFF. | Featured area can show it when ON (up to 4 cards). It leaves the featured list when OFF. | [ ] |
| ADM20 | Delete the new product (no orders). Then try to delete a DEMO product that has orders. | New product deletes after confirm. Product with order history is blocked (or kept safe) with a clear message. | [ ] |
| ADM21 | Open Catalog > Categories. Add a new category (name and slug). Deactivate it. | New category appears in admin. Deactivated category is hidden on home and shop. Reactivate or delete the new category. | [ ] |
| ADM22 | Try to delete a category that has products. | Deletion is blocked or category is kept. Products keep their category. | [ ] |
| ADM23 | Open Catalog > Brands. Add a brand, edit it, deactivate it. | Brand appears in product form dropdown. Inactive brand is hidden from shop filters. | [ ] |
| ADM24 | Open Catalog > Services. | 8 services show, including Utility bills, with photo and published state. | [ ] |
| ADM25 | Edit Utility bills (change description), save, then open /services. | New text shows on the services page. Put the old text back. | [ ] |
| ADM26 | Turn Published OFF for a service, open /services and try booking it. Then turn it ON. | Hidden service does not show on /services. The API refuses booking with "This service is not available for booking". Back ON restores it. | [ ] |
| ADM27 | Open Catalog > Inventory. | Stock rows show product, warehouse, on hand, reserved, average cost. | [ ] |
| ADM28 | Use Stock in on the new product: +10 with a reason. Then Stock out: -3. | On hand becomes 12. Movement history shows both moves with reason and author. | [ ] |
| ADM29 | Try Stock out more than on hand (for example 9999). | Refused with a clear "not enough stock" style error. On hand never goes below 0. | [ ] |
| ADM30 | Export inventory CSV. | CSV file downloads and opens with the same rows as the screen. | [ ] |
| ADM31 | Create a stock transfer Main Shop -> Kigali Store for 2 units. Approve it as the same user. Then approve as a second staff user. | Same person cannot approve. A different staff user can approve ("different person" rule). Stock moves to Kigali Store. Reject works on a new transfer. | [ ] |
| ADM32 | Open Suppliers. Add, edit, deactivate and search a supplier. | Record saves and shows in filters. | [ ] |
| ADM33 | Open Purchase orders. Create a PO for the new product, quantity 10, cost 5000. Look at inventory before receiving. | PO is saved but stock does NOT change yet. | [ ] |
| ADM34 | Receive 4 units on the PO. Then try to receive 7 more (more than left). | Stock goes up by 4. Over-receive is refused with an invalid quantity error. | [ ] |
| ADM35 | Open Warehouses. Add or edit a warehouse name and location. | Main Shop and Kigali Store exist. Save works and shows in dropdowns. | [ ] |

### 10.3 Sales: orders, bookings, counter sale, deliveries, zones, refunds, promos, ads

| ID | What to do | What you should see | OK |
|---|---|---|---|
| ADM36 | Open Sales > Orders. Use filters and search by order number. | Order list loads with status badges and totals. Search and filters work. | [ ] |
| ADM37 | Open a PENDING COD or CASH order and click Confirm. | Order becomes CONFIRMED. A delivery record is created. | [ ] |
| ADM38 | Try to confirm an unpaid MTN MoMo or bank transfer order. | Refused until the payment is recorded ("not paid" style message). Record the payment first. | [ ] |
| ADM39 | Move a CONFIRMED order through the valid steps to DELIVERED. | Each allowed step works and shows in the order timeline and history. | [ ] |
| ADM40 | Try an invalid step (skip a step or go back). | The action is not offered or the server refuses with an invalid transition message. | [ ] |
| ADM41 | On a paid order, cancel it. Then check Inventory and Refunds. | Order is CANCELLED, stock returns, and a refund record is created for the paid amount. | [ ] |
| ADM42 | Open Sales > Counter sale (/admin/pos). Add a product, quantity 1, payment CASH, customer name, then submit. | Sale completes. Order appears in Orders with counter sale channel. Stock goes down. Receipt or invoice is available. | [ ] |
| ADM43 | In Counter sale try: empty cart, quantity more than stock, unsupported payment. | Clear errors. No order is created. | [ ] |
| ADM44 | Open Sales > Bookings. Filter by status and open a booking from CUST09. | Columns show reference, customer, service, date, time, status. Change status to CONFIRMED, save. Customer sees CONFIRMED. Change to COMPLETED: customer cannot cancel it. | [ ] |
| ADM45 | Open Sales > Deliveries. Assign a waiting delivery to a staff user. | Delivery becomes ASSIGNED with agent and time. Assignment is logged. | [ ] |
| ADM46 | Open Sales > Delivery zones. Add a zone (name, district, fee 2000, ETA 2, COD allowed OFF). Open checkout. | New zone shows in checkout step 2 with fee 2000 and no COD option. Edit or deactivate the test zone after. | [ ] |
| ADM47 | Open Sales > Refunds. Approve one pending refund. Reject another pending refund. Try to approve the same refund again. | Approved refund updates order payment status (REFUNDED or PARTIALLY_REFUNDED). Rejected stays rejected. Second approval is refused ("already processed"). | [ ] |
| ADM48 | Open Sales > Promo codes. Create a coupon: code TEST10, PERCENT 10, scope ALL, min order 5000, usage limit 1, per customer 1, start now, end in 2 days. Use it in checkout. | Coupon works once on a valid order. Second use fails: usage limit reached. Expired or inactive coupon is ignored. | [ ] |
| ADM49 | Create an automatic offer (code empty) active now for a product or category. Check checkout. | Discount applies automatically when the rule matches. Stop or delete the test offer after. | [ ] |
| ADM50 | Open Sales > Banners and ads. Create a campaign, placement HOME_BANNER, status PUBLISHED, dates now to tomorrow, with image and message. Open the site home. Then set PAUSED. | Published campaign shows on home. Paused or out-of-date campaign does not show. Delete the test campaign. | [ ] |

### 10.4 Content: landing page content and stories

| ID | What to do | What you should see | OK |
|---|---|---|---|
| ADM51 | Open Content > Landing page content. Add a test banner (slot HERO), active, with title and body. Check the site. Then set inactive and check again. Delete the test row. | Active content shows where the slot is used. Inactive content is hidden. Demo content is unchanged. | [ ] |
| ADM52 | Open Content > Stories. Add a story with title, body and photo, active. Check the site. Then deactivate it. | Story saves. Active story shows where stories are displayed, inactive story is hidden. Delete the test story. | [ ] |
| ADM53 | Upload an image for content or story with wrong type or huge size. | Upload rejected with a clear error. | [ ] |

### 10.5 Support: service requests, tickets, repairs, warranties

| ID | What to do | What you should see | OK |
|---|---|---|---|
| ADM54 | Open Support > Service requests. Filter by status and search SR-TEST0001. Open it. | Full request details, customer, messages and documents show. | [ ] |
| ADM55 | Assign SR-TEST0001 to a staff user, set status PROCESSING, set charge 5000, add a message. Then set COMPLETED and mark paid. | Each change saves. Customer side shows the new status, charge, paid mark and message. | [ ] |
| ADM56 | Try an invalid request change: status COMPLETED without needed info if required, negative charge, unknown staff. | Clear error. Bad values are not saved. | [ ] |
| ADM57 | Open Support > Support tickets. Search and filter by status. Open "TEST Ticket: Cannot sign in". | Thread shows customer message. Reply, change priority and set status. Customer Messages tab shows the reply and new status. | [ ] |
| ADM58 | Open Support > Repair jobs. Add a repair job for a new customer name and phone (status RECEIVED). | Job saves with reference. Open /support and use Repair progress with that reference and phone: status and cost show. Wrong phone gives "No matching record found". | [ ] |
| ADM59 | Change the repair job to READY or COLLECTED. Check /support repair progress again. | Public check shows the new status. | [ ] |
| ADM60 | Open Support > Warranties. Add a warranty for a product, serial number TEST-SN-001, customer phone +250788000001, start today, end in 12 months. Check /support Warranty check. | Serial + phone returns product name, active true, end date. Wrong serial or phone gives no record. | [ ] |
| ADM61 | Try to delete a warranty record. | Delete is not offered (warranty history is kept). | [ ] |

### 10.6 Reports, expenses

| ID | What to do | What you should see | OK |
|---|---|---|---|
| ADM62 | Open Reports (/admin/reports). Open each report type: finance, sales, orders, payments, refunds, expenses, products, categories, stock, stock-movements, suppliers, customers, deliveries, marketing, services, staff. | All 16 report types load with real data, headings and correct columns. No blank tables for data that exists. | [ ] |
| ADM63 | Export a report as PDF (for example finance and sales). | PDF downloads and opens. Title, dates and totals match the screen. No blank pages. | [ ] |
| ADM64 | Add an expense: category OTHER, amount 1500, spent today, reference TEST-EXP-2. Open the expense decision as Super Admin and approve it. Then add a second expense and reject it. | Expenses list shows status PENDING then APPROVED or REJECTED. Finance report reflects the approved expense. | [ ] |
| ADM65 | Try to add an expense with amount 0 or negative, or no category. | Rejected with a clear error. | [ ] |

## 11. API checks with curl (API)

You can test the server without the browser. In the commands below, set BASE to your site link (or http://localhost:8088). In dev, use the same login and password from Section 2.2.

Sign in as Super Admin and keep the token:

```
BASE=https://your-site-link-here
TOKEN=$(curl -s -X POST "$BASE/api/v1/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"test.superadmin@baraka.test","password":"Test12345!"}' \
  | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['accessToken'])")
```

Call an admin route:

```
curl -s -H "Authorization: Bearer $TOKEN" "$BASE/api/v1/admin/users"
```

Do not share real tokens or passwords in bug reports or screenshots.

| ID | What to do | What you should see | OK |
|---|---|---|---|
| API01 | GET /api/v1/public/store with no token. | HTTP 200. JSON has 8 services, categories, featured, latest, zones and settings. No private data. | [ ] |
| API02 | GET /api/v1/products?size=5, then add &q=radio, &sort=price_asc. | HTTP 200 with items, total, page, size. Results change with search and sort. | [ ] |
| API03 | GET /api/v1/orders with no token. | HTTP 401 Not signed in / Unauthorized. No order data. | [ ] |
| API04 | Sign in as Customer. GET /api/v1/admin/users with customer token. | HTTP 403 Forbidden. | [ ] |
| API05 | GET /api/v1/admin/users and /api/v1/admin/dashboard with Admin token. | HTTP 200. JSON does not contain another user's password data. | [ ] |
| API06 | GET /api/v1/admin/roles with Super Admin token. | Only codes SUPER_ADMIN, ADMIN, CUSTOMER. | [ ] |
| API07 | POST /api/v1/admin/roles with Super Admin token and a body like {"code":"TEST_ROLE","name":"Test role"}. | HTTP 400 with "Custom roles are disabled" message. No role is created. | [ ] |
| API08 | POST /api/v1/auth/login with wrong password 5 times for test.customer2@baraka.test. | First tries HTTP 401 "Wrong email or password"; after 5 tries "Too many attempts. Try again in 15 minutes". Wait 15 minutes or unlock in DB/admin. | [ ] |
| API09 | POST /api/v1/bookings as Customer with a past date (for example "2020-01-01"). | HTTP 400 "Choose today or a later date". | [ ] |
| API10 | POST /api/v1/bookings with bad phone "0788123456" and a valid future date. | HTTP 400 asks for +2507XXXXXXXX. | [ ] |
| API11 | POST /api/v1/bookings with a valid serviceId, today or future date, valid +2507 phone, then GET /api/v1/bookings/mine. | Booking is created with status PENDING and shows in /mine. | [ ] |
| API12 | POST /api/v1/bookings/{id}/cancel for your PENDING booking. Then repeat cancel on the same booking. | First: 200 "Booking cancelled". Second: 400 "This booking can no longer be cancelled". | [ ] |
| API13 | As Customer 2, try to cancel Customer 1's booking id. | Refused (not found / no permission). Booking stays unchanged. | [ ] |
| API14 | GET /api/v1/orders/{id} with another customer's order id. | Refused (403/404). No order data of the other customer. | [ ] |
| API15 | GET /api/v1/admin/reports/finance?format=pdf with token. | HTTP 200, content-type application/pdf, file opens. Repeat with a customer token: HTTP 403. | [ ] |
| API16 | GET /api/v1/products/999999. | HTTP 404 with a clear error message. | [ ] |
| API17 | GET /api/v1/actuator/health (or http://localhost:8080/actuator/health locally). | HTTP 200 and status UP. | [ ] |
| API18 | Make many rapid login requests (more than 20 in one minute). | You may get HTTP 429 Too many requests. Wait one minute; login works again. | [ ] |

## 12. Automated tests (AUTO)

These tests already exist in the project. Run them from the project folder. Write down the result and date for each command.

| ID | Command and area | What it checks | OK |
|---|---|---|---|
| AUTO01 | cd frontend && npm test | Vitest unit and component tests (2 files, 15 tests): money and phone format, cart discount price and stock cap, sold out ignored, save for later and restore, cart sync, compare max 4, Rwanda province-district-sector data, forms validation, shared components, ProductImage fallback. Expected: all 15 pass. (Last run in this workspace: 15 passed.) | [ ] |
| AUTO02 | cd frontend && npx playwright install chromium && npm run test:e2e | Playwright E2E tests with a mocked API (no backend needed): home links, light/dark theme toggle, quick view modal, shop list/filter/sort, product open, cart drawer quantity, 4-step checkout, admin route guard for guest, customer and staff. Known issue: the home spec still checks old home text ("Phones and everyday electronics", "What customers say", "1,250+") that changed in the redesign. Update those expectations first or count only the other specs. | [ ] |
| AUTO03 | cd backend && mvn test (Docker must run for Testcontainers PostgreSQL) | Backend API integration test: public products 200, orders without login 401, customer on admin routes 403, admin on admin routes 200, all 16 report PDFs 200, all 14 admin resources 200. Expected: pass. | [ ] |
| AUTO04 | Install psycopg, then: DB_URL=postgresql://baraka:baraka@127.0.0.1:5432/postgres python3 database/tests/test_database.py (user needs CREATE DATABASE right) | Database business rule tests on a throwaway database: stock ledger cost, no negative stock, immutable movements, no oversell under 25 parallel buyers, transfer needs a second person, PO stock only on receipt, order totals and idempotency, whole-order rollback, payment idempotency and amount check, failed payment stays PENDING, invalid status transition blocked, cancel restocks and owes refund, expired reservation released, coupon limits and stacking, delivery OTP and COD, partial return and refund, balances agree with ledger. | [ ] |
| AUTO05 | cd frontend && npm run build, and cd backend && mvn -q -DskipTests package | Both builds must finish with success and no errors. | [ ] |
| AUTO06 | cd frontend && npm run lint (optional) | Shows code problems. Fix errors that touch your change. | [ ] |

Note: The Playwright E2E tests use a mocked API, so they do not prove the real server, database and payments work. Always do the manual live tests in Sections 3 to 10 as well.

## 13. Phone screens, accessibility and UX (RES)

| ID | What to do | What you should see | OK |
|---|---|---|---|
| RES01 | Open home, shop, product, cart, checkout and login at widths 320, 360, 390, 414, 540, 768, 1024, 1280 and 1440 px. | No horizontal scrollbar. No cut-off text or buttons. No overlapping elements. | [ ] |
| RES02 | At 320-390px, use the home page and the menu. | Hero text and buttons fit. Menu opens as a drawer, fits the screen, closes with X and Esc, and the page behind does not scroll. | [ ] |
| RES03 | At phone width, check Featured products cards. | 1 column under 480px, 2 columns from 480px, 4 columns from 1024px. Card is at least about 210px wide. Quick view and Compare pills do not cover each other. Images load. | [ ] |
| RES04 | At phone width, check the category cards. | 2 columns. Cards are tall. Whole device image is visible (not cropped). Labels and arrows do not overlap the image. | [ ] |
| RES05 | At phone width, open the FAQ section. | Heading, buttons and question cards stack in one column, left and right edges line up with other sections. Answer text is readable. Arrow buttons are easy to tap. | [ ] |
| RES06 | At phone width, check shop filters, sort and product grid. | Filters and sort are reachable and usable. Grid is readable. Clear all works. | [ ] |
| RES07 | At phone width, open a product page. | Image and price fit. The sticky Add to cart bar does not cover important text or form fields at the bottom. Buttons are at least 44x44px. | [ ] |
| RES08 | Do checkout at phone width. | Stepper fits or scrolls inside its area. Inputs open the right keyboard (tel for phone). Summary and buttons are easy to use. | [ ] |
| RES09 | At phone width, open /account and /admin. | Sidebar becomes a drawer reachable from the top bar. Top bar and sidebar stay fixed. Only the center content scrolls. Window scroll stays at 0. | [ ] |
| RES10 | Check tap target sizes on phone: header icons, hearts, quick view, FAQ arrows, quantity buttons, dashboard menu. | Each target is at least 44x44px (or has enough padding to equal 44px). Spacing prevents wrong taps. | [ ] |
| RES11 | Use only the keyboard (Tab, Shift+Tab, Enter, Space, Esc). Go through header, menu, cards, FAQ, cart drawer, checkout, admin table. | Focus moves in a logical order. Focus ring is easy to see. Enter or Space activates buttons and links. Esc closes drawers, modals and menus. Focus returns to the button that opened the dialog. | [ ] |
| RES12 | Check labels with a screen reader (or inspect elements). | Icon-only buttons have a name (heart, cart, theme, close, quantity + and -). Images have alt text or empty alt when decorative. Inputs have labels. Errors are linked and readable. | [ ] |
| RES13 | Turn on the system "reduce motion" setting and repeat main pages. | Animations, slides, counters and carousel movement are reduced or off. Content is never hidden or blocked. FAQ open/close still works. | [ ] |
| RES14 | Check light and dark themes on home, shop, FAQ, checkout and dashboards. | Light is the default. Text, borders, inputs, badges and buttons stay readable in both themes. Focus ring is visible in both. | [ ] |
| RES15 | Zoom the browser to 200% and increase base text size. | Content reflows; no overlap, cut-off text or hidden buttons. | [ ] |
| RES16 | Throttle the network to Slow 3G in DevTools, then load home, shop and dashboards. Also turn off the network and retry. | Loading skeletons show (not a blank page). Offline gives a clear error with a retry button. Failed actions show a toast. | [ ] |
| RES17 | Use browser Back and Forward through shop filters, product, checkout, account tabs and admin pages. Then refresh on a deep link such as /admin/orders. | History works and filters/tabs restore. Deep links load correctly when refreshed (server returns index.html, no 404 from the server). | [ ] |

## 14. Negative and edge cases (NEG)

| ID | What to do | What you should see | OK |
|---|---|---|---|
| NEG01 | Send forms with only spaces in required fields (name, booking notes, ticket subject, expense reference). | Validation fails with a clear error. Nothing is saved. | [ ] |
| NEG02 | Type very long text: 200+ character name, long address, long notes (2000 characters). | Friendly limit error or accepted safely. Layout does not break or overflow. | [ ] |
| NEG03 | Put special characters and HTML in text fields: <script>alert(1)</script>, "O'Brien", % _ emoji. | Text shows as plain text everywhere (admin, shop, ticket). No script runs. No error. | [ ] |
| NEG04 | Try phone formats: 0788123456, +254788123456, +250 788 123 456, letters, empty. | All rejected with the +2507XXXXXXXX hint. Valid +250788123456 is accepted. | [ ] |
| NEG05 | Use quantity 0, -1, 1.5, or 9999 in cart, POS, stock in and purchase orders. | Server and form reject or cap. Stock and money never go negative or decimal. | [ ] |
| NEG06 | Use an expired coupon, a future coupon, and a coupon below its minimum order. | Each gives its own clear error. No discount is applied. | [ ] |
| NEG07 | Add an item, then change its stock in admin to 0 in another tab, then refresh cart and try checkout. | Cart syncs down or removes the line. Checkout refuses with "Not enough stock" if stock is gone. No oversell. | [ ] |
| NEG08 | Try to buy the last unit in two windows at the same time (two customers). | Only one order succeeds. The other gets "Not enough stock". Stock is not negative. | [ ] |
| NEG09 | Open another customer's order or request URL directly (/orders/{otherId}, /requests/{otherId}). | Refused or "not found". No data of the other customer is shown. | [ ] |
| NEG10 | Try old staff URLs: /delivery, /admin/roles/create, random /xyz. | 404 page. No broken screen. | [ ] |
| NEG11 | As Customer, call admin APIs directly with curl or the browser console. | Every admin route returns 403. No data leaks. | [ ] |
| NEG12 | Disable the new test user in admin while that user is signed in, then try an action in that session. | The next request is refused (401/403) and the user must sign in again. | [ ] |
| NEG13 | Upload files as product/service/content photo: .txt, .exe, .svg, 20MB+ image. | Rejected with a clear message. No upload path traversal (../../file) works. | [ ] |
| NEG14 | Try to delete a category, brand, warehouse or product that is used by orders, stock or products. | Deletion is blocked or the record is kept for history. No orphan records or broken pages. | [ ] |
| NEG15 | Change a product's stock to 0 and open the shop. Try Add to cart and buy it. | Card shows Out of stock and cannot be added. Server also refuses checkout. Stock in again to restore. | [ ] |
| NEG16 | Double click Save or submit on every form: product, booking, ticket, POS sale, expense, coupon. | Only one record is created each time. | [ ] |
| NEG17 | Send a payment webhook with the wrong amount (API test or sandbox). | Payment stays unpaid and order stays PENDING. No stock or invoice is marked paid. | [ ] |
| NEG18 | Open invoice PDF and report PDF as different users. | Invoice only shows the owner order. Reports require staff permission and contain no passwords or tokens. | [ ] |
| NEG19 | Stop the backend for 10 seconds and use the site. Start it again and click Retry or refresh. | Clear error message "Backend is not reachable" or retry screen. No infinite spinner. After restart the page works. | [ ] |
| NEG20 | Open the site with JavaScript console open on each main page and repeat key actions. | No red console errors. Failed requests show friendly messages, not raw stack traces. | [ ] |

## 15. Result record, bug report and sign-off

### 15.1 Bug report template

Copy this table for each bug you find.

| Field | Your answer |
|---|---|
| Bug ID | BUG-001 |
| Title | Short clear title (for example "Booking cancel fails for PENDING booking"). |
| Test case ID | For example CUST10. |
| Area | Public site / Customer / Admin / API / Database / Phone. |
| Environment | Site link, browser and version, phone or desktop, account role. |
| Steps to repeat | 1. ... 2. ... 3. ... |
| Expected result | What should happen. |
| Actual result | What happened instead. Add screenshot or short video. |
| Reproduces always? | Always / Sometimes / Once. |
| Severity | S1 Critical / S2 High / S3 Medium / S4 Low. |
| Tester and date | Name and date. |

### 15.2 Test run summary

| Area | Total tests | Pass | Fail | Blocked | Skipped | Notes |
|---|---|---|---|---|---|---|
| Smoke (SMK) | 10 | | | | | |
| Home (HOME) | 17 | | | | | |
| Shop (SHOP) | 23 | | | | | |
| Cart and checkout (CART) | 35 | | | | | |
| Customer account (CUST) | 24 | | | | | |
| Auth (AUTH) | 16 | | | | | |
| Roles (ROLE) | 11 | | | | | |
| Admin (ADM) | 65 | | | | | |
| API (API) | 18 | | | | | |
| Automated (AUTO) | 6 | | | | | |
| Responsive and accessibility (RES) | 17 | | | | | |
| Edge cases (NEG) | 20 | | | | | |
| TOTAL | 262 | | | | | |

### 15.3 Sign-off

| Item | Name | Date | Result |
|---|---|---|---|
| Tester | | | Pass with bugs listed above / Fail |
| Developer fix check | | | Fixed bugs re-tested and pass |
| Owner approval | | | Approved to go live / Not approved |
| Build version or commit | | | |

## 16. Release smoke checklist (30 minutes)

Run this short list before every release. Full details are in the sections above.

| Step | Check | OK |
|---|---|---|
| 1 | Home opens in light theme. Featured shows 4 cards with clear images. Categories show 4 tall cards. FAQ opens and closes. | [ ] |
| 2 | All shop cards show images. Search, filter, sort, quick view, compare and wishlist work. | [ ] |
| 3 | Add to cart, checkout as Customer with COD. Order shows in account and in admin Orders. | [ ] |
| 4 | Login works for Super Admin, Admin and Customer, each lands on the right dashboard. | [ ] |
| 5 | Customer on /admin is blocked. Guest on /account goes to login. /delivery is 404. | [ ] |
| 6 | Only 3 roles show. Creating a custom role fails. | [ ] |
| 7 | Customer dashboard: 8 menu items, only center scrolls. Booking create and cancel work. Past date is blocked. | [ ] |
| 8 | Admin: product add and edit works, stock in and out works, POS sale works, booking status change works. | [ ] |
| 9 | Reports open and a report PDF downloads. | [ ] |
| 10 | API: public store 200, orders without token 401, customer on admin 403. | [ ] |
| 11 | Phone 360px: no horizontal scroll on home, shop, product, cart, checkout. FAQ and category cards stack well. | [ ] |
| 12 | Dashboards on phone: sidebar drawer, fixed bars, content scrolls. | [ ] |
| 13 | Keyboard: Tab order, visible focus, Esc closes dialogs. Reduced motion works. Dark theme readable. | [ ] |
| 14 | Console has no red errors on main pages. | [ ] |
| 15 | Automated tests recorded: frontend unit tests pass. Known E2E and backend notes checked. | [ ] |

## 17. Known notes and limits

- The free preview link changes when the server restarts. Use the current link from the developer for every test run.
- Demo payments use a sandbox. No real money moves. Mobile money and card flows show how payment will work.
- Emails in dev are written to the backend log, not sent to a real inbox. Use the log link for verify and reset tests.
- All DEMO and TEST records are for testing only. Do not treat their names, prices or numbers as real business data.
- The Playwright home test still expects old home text from before the redesign. Update e2e/customer-flows.spec.js before running it, or note the known failure.
- The backend integration test needs Docker for its temporary PostgreSQL database.
- The database test needs a PostgreSQL user with CREATE DATABASE permission.
- There is no delivery agent role or /delivery page now. Deliveries are handled inside the admin Deliveries page.
- Rewards are not shown because there is no rewards module yet.
