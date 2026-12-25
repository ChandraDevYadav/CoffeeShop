# CoffeeShop Booking MVP: Change and Test Report

**Report date:** 2026-12-25  
**Product scope:** Single-cafe pilot; public reservations with authenticated owner/staff dashboard and reservation management.

## Executive summary

The booking MVP slice and owner dashboard are implemented and their available automated checks pass. The reservation API accepts public booking requests, validates and normalizes their data, and restricts listing, editing, and deletion to authenticated `admin` or `partner` users. The dashboard loads protected booking, menu, blog, and inquiry metrics plus the next reservations. Public registration now creates customer accounts only; an explicit owner bootstrap command creates the first admin.

The production frontend build, lint for all frontend files changed in this slice, backend tests, backend JavaScript syntax checks, and browser smoke checks passed. The repository-wide frontend lint remains failing on issues in unrelated files. No live MongoDB integration test was run.

## Change inventory

### Backend

| File | Change |
|---|---|
| `backend/routes/booking.routes.js` | Keeps `POST /api/bookings` public. Requires a valid token and `admin` or `partner` role for booking list, update, and delete routes. |
| `backend/controllers/booking.controller.js` | Validates booking payloads before create/update, uses only normalized allowed fields, sorts bookings by date, and enables Mongoose update validators. |
| `backend/utils/booking.validation.js` | Adds reusable validation for required name/email/phone, email format, valid future date/time, and a positive whole-number guest count. Trims and lowercases values as appropriate. |
| `backend/models/booking.model.js` | Trims contact fields, lowercases email, and enforces a minimum of one guest and an integer guest count. |
| `backend/middleware/auth.middleware.js` | Returns unauthorized when the account in a token no longer exists and handles a missing role without throwing. |
| `backend/controllers/auth.controller.js` | Forces public registrations to the `user` role and no longer requires the unrelated `fabGame` value. |
| `backend/models/user.model.js` | Removes the unrelated required `fabGame` field. |
| `backend/scripts/create-owner.js` | Adds a one-time owner creation command. Requires `OWNER_NAME`, `OWNER_EMAIL`, and a password of at least 12 characters; refuses to overwrite an existing account. |
| `backend/package.json` | Adds `npm test` and `npm run create-owner` scripts. |
| `backend/controllers/dashboard.controller.js` | Computes dashboard counts and returns up to five upcoming bookings with only name, date, and guest-count fields. |
| `backend/routes/dashboard.routes.js` | Adds `GET /api/dashboard/summary`, restricted to authenticated `admin` or `partner` accounts. |
| `backend/routes/message.routes.js` | Keeps public contact-message submission, but requires staff authorization to list messages. |
| `backend/server.js` | Mounts the dashboard API at `/api/dashboard`. |
| `backend/README.md` | Documents the protected booking/dashboard/message endpoints and PowerShell owner-account setup. |
| `backend/test/booking.validation.test.js` | Tests normalization, removal of extra payload fields, and invalid email/date/guest-count rejection. |
| `backend/test/booking.routes.test.js` | Exercises public booking creation, invalid booking rejection, unauthenticated and non-staff denial, and admin list/update/delete behavior through an in-process Express server with mocked database methods. |
| `backend/test/auth.registration.test.js` | Verifies that a submitted `role: "admin"` cannot elevate a public registration. |
| `backend/test/dashboard.routes.test.js` | Verifies dashboard authorization and summary response shape using mocked models. |
| `backend/test/message.routes.test.js` | Verifies staff-only message listing and that public contact submissions still work. |

### Frontend

| File | Change |
|---|---|
| `coffee-app/src/components/Auth/OwnerRoute.jsx` | Adds a client-side owner/staff route guard using the current session token and role. |
| `coffee-app/src/App.jsx` | Applies the route guard to `/dashboard` and `/all-booking`. |
| `coffee-app/src/components/Header/Navbar/Navbar.jsx` | Reads the session-based auth state, exposes Dashboard to staff, and clears the current session on logout. |
| `coffee-app/src/pages/Dashboard/Dashboard.jsx` | Adds the responsive owner overview: five database-backed metrics, next bookings, loading/error states, retry, and public-site quick links. |
| `coffee-app/src/pages/Authentication/Login.jsx` | Stores the login token and user in `sessionStorage`; routes staff to `/dashboard` and customers to the home page. Displays login errors. |
| `coffee-app/src/pages/Authentication/Register.jsx` | Removes the public role selector and obsolete favorite-game field; omits an empty image value and handles registration errors. |
| `coffee-app/src/pages/BookTable/BookTable.jsx` | Keeps booking public, enforces browser-side date/guest minimums, sends an ISO timestamp, prevents repeat submission while pending, and displays success/error feedback without redirecting customers to the staff page. |
| `coffee-app/src/pages/AllBookings.jsx` | Sends bearer tokens for staff booking requests, displays request errors and an empty state, and converts booking timestamps between stored instants and local `datetime-local` values. |

## Verification results

| Check | Result | Details |
|---|---|---|
| Backend automated tests: `cd backend; npm test` | **Passed** | 10 tests passed; 0 failed. Includes registration role assignment, booking validation, booking/dashboard/message authorization, public booking/contact creation, dashboard summary, and admin booking CRUD. |
| Backend JavaScript syntax: `node --check` over backend `.js` files outside `node_modules` | **Passed** | All backend JavaScript files, including scripts and tests, parsed successfully. |
| Frontend targeted lint | **Passed** | ESLint passed across changed frontend files: `App.jsx`, `OwnerRoute.jsx`, `Navbar.jsx`, `Dashboard.jsx`, `AllBookings.jsx`, `Login.jsx`, `Register.jsx`, and `BookTable.jsx`. |
| Frontend production build: `cd coffee-app; npm run build` | **Passed** | Vite 5.4.8 built 207 modules successfully. |
| Full frontend lint: `cd coffee-app; npm run lint` | **Failed on existing unrelated issues** | 116 problems: 113 errors and 3 warnings across files outside this change, including unused imports, missing prop validation, JSX attribute/text issues, and hook/Fast Refresh warnings. The changed frontend files pass targeted lint. |
| Browser booking page smoke check | **Passed** | `/booktable` rendered five required fields; date and guest minimums were present; an empty form was invalid. A valid submission with a mocked HTTP response displayed the success message and sent an ISO timestamp (`2099-06-15T04:15:00.000Z` in the test browser timezone). |
| Browser owner-route smoke check | **Passed** | Visiting `/all-booking` without a session redirected to `/login`. |
| Browser registration smoke check | **Passed** | Registration showed name, email, password, and optional image fields; no public role dropdown was present. |
| Browser dashboard smoke check | **Passed** | Mocked owner login routed to `/dashboard`; mocked summary data rendered all metric cards and the next-booking row. The dashboard request included the bearer token. |
| Patch whitespace check: `git diff --check` | **Passed** | No whitespace errors reported. |

## Test boundaries and remaining risks

- The backend route integration tests use mocked model methods and do not connect to MongoDB. This avoids reading or modifying a configured database. A live API/database test remains to be run against a dedicated test database.
- The frontend has no configured automated test script/framework; browser checks were run against the local Vite server with the booking HTTP response mocked.
- The whole-project frontend lint command remains red because of unrelated repository issues listed above.
- Existing account roles were not migrated. Review older accounts for unintended `admin` or `partner` roles before using this for a real pilot.
- Dashboard summary, booking management, and message listing require staff authorization. The existing coffee write endpoints were observed without authentication and must be protected before public deployment. Other management endpoints should also receive an authorization review.
- The browser reported an existing Tailwind CDN production-use warning. It is unrelated to these changes.
- Booking capacity, opening hours, cancellation/status workflow, multi-cafe tenancy, and AI features are not part of this slice. Dashboard metrics are descriptive only; no revenue data exists in the current schema.

## Working-tree notes

The report covers the booking/auth implementation files listed above. Other working-tree changes were not attributed to this task or reverted. In particular, the existing frontend package manifest/lockfile changes were already present before this implementation; later status checks also showed changes to `backend/.env` and `backend/package-lock.json`. The `.env` contents were not read or modified, and the configured database was not used.
