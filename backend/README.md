# CoffeeShop backend

The public reservation endpoint is `POST /api/bookings`. Listing, changing, and
deleting reservations requires an authenticated `admin` or `partner` account.
The owner dashboard summary is available at `GET /api/dashboard/summary`, and
reading customer messages also requires an authenticated staff account.

## Create the first owner account

Set `MONGO_URI` and `JWT_SECRET` in the backend environment before starting the
API. Create the initial owner from the backend directory using PowerShell:

```powershell
$env:OWNER_NAME = "Cafe Owner"
$env:OWNER_EMAIL = "owner@example.com"
$env:OWNER_PASSWORD = "use-a-unique-password-of-at-least-12-characters"
npm run create-owner
Remove-Item Env:OWNER_NAME, Env:OWNER_EMAIL, Env:OWNER_PASSWORD
```

Public registration always creates a regular customer account. The owner
creation command refuses to overwrite an existing account.

Run the backend validation tests with `npm test`.

## Security and configuration

Use Node.js 20.19 or newer. Install dependencies with `npm ci` from this
directory. Copy `.env.example` to `.env` and supply a unique random JWT secret
and your MongoDB connection string. Never commit real credentials. Existing
tracked environment files should be reviewed for historical exposure.

The repository already tracks files under `node_modules`. Installing the
updated lockfile will change those local files. Review and remove dependency
directories from Git in a separate repository-maintenance change.

Set `ALLOWED_ORIGINS` to a comma-separated list of frontend origins. Configure
`TRUST_PROXY_HOPS` only when the deployment has a known, trusted proxy path.
Rate limits currently use process-local memory and need a shared store when
running multiple API instances.

Password recovery requires `APP_PUBLIC_URL`, `RESEND_API_KEY`, and
`MAIL_FROM` with a verified sender. The public URL must use HTTPS in production.
Without this configuration, recovery requests return 503. Reset links expire
after 30 minutes and are single-use. A successful reset invalidates existing
JWT sessions for that account.

Coffee and blog writes require an authenticated admin or partner. Image uploads
accept JPEG and PNG files up to 5 MB each. Uploads still use local storage and
should move to object storage before deploying multiple instances.

The frontend development server proxies `/api` and `/uploads` to port 5000.
For production, configure a same-origin reverse proxy for both paths, or set
`VITE_API_URL` for API requests and separately proxy public uploads.

## Record management

Open `/manage` after signing in as an admin or partner. The dashboard links
directly to each collection. Partners can manage blogs, bookings, coffees and
messages. Only admins can manage users. Passwords and recovery tokens are
never returned by the management API. Administrator accounts cannot be
deleted or demoted through this interface.

The protected API provides `GET /api/manage/:collection` with `page` and
`search` parameters, `POST /api/manage/:collection`, and
`GET`, `PUT`, or `DELETE /api/manage/:collection/:id`. Supported collections
are `blogs`, `bookings`, `coffees`, `messages`, `users`, and `subscribers`.
Only admins can manage subscribers. Upload a JPEG
or PNG using the `image` multipart field at
`POST /api/manage/:collection/image` for blogs, coffees, and users. The
response contains the filename to attach to the record.

## Customer newsletter

`POST /api/newsletter/subscribe` accepts a JSON `email` and stores a normalized,
unique subscriber record. Administrators can manage subscribers in Manage records.
Ensure the MongoDB unique index on subscriber email is created in production.
The unsubscribe page is at `/newsletter/unsubscribe`. It requests a confirmation
link via `POST /api/newsletter/unsubscribe/request` and confirms it with
`POST /api/newsletter/unsubscribe/confirm`. The link expires after one hour.
Set `APP_PUBLIC_URL`, `RESEND_API_KEY`, and `MAIL_FROM` to enable delivery.
Campaign delivery, double opt-in, and provider suppression-list synchronization
still require a marketing integration before sending campaigns.

## Customer profiles and pickup requests

Authenticated customers can read and update their name and profile photo through
`GET` and `PATCH /api/auth/me`. The PATCH accepts multipart form data with
`name` and an optional JPEG or PNG `image`.

`POST /api/orders` records a pickup request. Prices and availability are checked
against the current coffee catalog on the server. Staff can review requests with
`GET /api/orders` and advance their status using
`PATCH /api/orders/:id/status`. The staff interface is at `/orders`.

Pickup requests do not collect payment or send confirmation messages. Staff
must arrange fulfillment with the customer. Ensure the unique index on
`orders.requestId` exists in production to protect against duplicate retries.

## Reservations, activity, and editorial workflow

Staff can review reservations at `/all-booking` and move them from pending to
confirmed, then completed, or cancel them. Customers signed in at submission
can see their own reservations and orders at `/activity`. Guest submissions
remain unlinked. Existing records are unchanged.

Blog records created in Manage records start as drafts. Set publication status
to published to show them on the public journal. New public comments require
staff approval in the blog record editor. Existing blogs and comments remain
visible. Dashboard insights are available at `/dashboard` and use UTC for the
seven-day pickup chart.

## Optional integrations

The default setup remains local. Copy the settings you need from `.env.example`
into your own `.env` and restart the API after changing them.

### Booking slots

Set `BOOKING_RULES` to a JSON object with an IANA time zone, opening and closing
times, weekdays (Sunday is 0), slot length, capacity per slot and maximum party
size. The example values are placeholders for your café. Slots are fixed,
non-overlapping intervals beginning at the opening time. The booking page
shows the café's time zone and remaining places.

Existing future bookings need slot claims before enabling these rules. From
the backend directory, with the intended rules in the environment, run
`node scripts/booking-slots.js` to preview the migration. Pause booking writes
while reviewing and applying it with `--apply`. Resolve blocked records first.
To preview orphaned claims use `node scripts/booking-slots.js --reconcile`,
then add `--apply` to release them. Reconcile after interrupted writes. Changing
slot rules can require another migration. Cancel and rebook to change a
reserved slot or party size while rules are enabled.

### Email notifications

Set `RESEND_API_KEY`, `MAIL_FROM`, and `APP_PUBLIC_URL`, then set
`EMAIL_NOTIFICATIONS_ENABLED=true` to queue booking and order status emails.
The worker retries delivery and stores the latest notification state on the
record. Rapid status changes may replace an unsent earlier update.

### Images

Set `IMAGE_STORAGE=s3` and provide `S3_REGION`, `S3_BUCKET`,
`S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY`. Temporary credentials also
require `S3_SESSION_TOKEN`. New images are stored in the private AWS bucket
and served through the API. Preview existing local files with
`node scripts/migrate-images.js`, then add `--apply` to copy them. The
script leaves local files in place.

### Payments

Set `CATALOG_CURRENCY` and `PAYMENT_CURRENCY` to the same supported currency,
configure `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and
`APP_PUBLIC_URL`, then set `PAYMENTS_ENABLED=true`. Configure Stripe to
deliver `checkout.session.completed` and
`checkout.session.async_payment_succeeded` to `/api/payments/webhook`.
The cart offers hosted checkout after creating a pickup request. Payment
status changes when the signed webhook is received. Refunds are handled in
Stripe.

### Local checkout with cash and sandbox gateways

The cart supports café pickup and delivery. Cash on delivery requires a
delivery address. Staff record cash received from `/orders` before completing
the order. Delivery progresses through ready and out for delivery.

For local testing, set `APP_PUBLIC_URL=http://localhost:5173` in
`backend/.env`. Enable only the gateways you have configured, then restart
the API. Keep secrets in the backend environment.

**Stripe** — Set `PAYMENTS_ENABLED=true`, `STRIPE_SECRET_KEY` to your
Stripe sandbox `sk_test_...` key, and `PAYMENT_CURRENCY` to
`CATALOG_CURRENCY`. Run
`stripe listen --forward-to localhost:5000/api/payments/webhook` and set
`STRIPE_WEBHOOK_SECRET` to the CLI's signing secret. Use Stripe's
[test cards](https://docs.stripe.com/testing).

**PayPal** — Set `PAYPAL_ENABLED=true`, `PAYPAL_CLIENT_ID`,
`PAYPAL_CLIENT_SECRET`, and `PAYPAL_CURRENCY` using a PayPal sandbox app.
If the catalog currency differs, set `PAYPAL_EXCHANGE_RATE` to the number
of PayPal currency units per catalog currency unit. The checkout displays
the converted charge. The integration uses PayPal's
[sandbox Orders API](https://developer.paypal.com/docs/api/orders/v2/).

**eSewa and Khalti** — Set `CATALOG_CURRENCY=npr` and enter catalog prices
in NPR. Set `ESEWA_ENABLED=true`, `ESEWA_PRODUCT_CODE` and
`ESEWA_SECRET_KEY` from the [eSewa test credentials](https://developer.esewa.com.np/pages/Test-credentials).
For Khalti set `KHALTI_ENABLED=true` and `KHALTI_SECRET_KEY` from your
[Khalti sandbox](https://docs.khalti.com/khalti-epayment/) merchant account.
The integrations use sandbox endpoints. If a gateway rejects localhost
return URLs, use a public HTTPS tunnel and set `APP_PUBLIC_URL` to its URL.

After returning from a gateway, the API checks the stored payment with the
provider. Staff can also use **Check gateway payment** on `/orders` if the
customer closes the return page. Cash and gateway payments are recorded
separately. Online refunds are handled in the gateway dashboard.

### Newsletter campaigns

Set the email settings above, create a dedicated Resend segment, set
`RESEND_SEGMENT_ID`, then enable `MARKETING_ENABLED=true`. New signups
confirm by email before synchronization. Existing signups need to confirm
again. The sync worker processes subscription and opt-out changes.
Administrators can create a draft at `/campaigns`; review the segment and
send the draft in Resend. Provider-side unsubscribes are honored by Resend
and are not reflected in the local subscriber list automatically.

## Ratings and comments

Coffee pages accept a 1–5 star rating and comment. Signed-in customers can
update their review by submitting again. Guests can provide a display name.
Coffee cards show the average and rating count, and the detail page shows the
star distribution. Staff can remove coffee reviews at `/reviews`.

Blog comments also accept a 1–5 star rating. Approve them in the blog record
editor to include them in the public rating and comment list. Older comments
without stars remain visible when approved and do not affect the average.
The new averages are calculated from reviews and approved rated comments.
