# UI verification

The browser checks covered the public home, menu, shop, coffee detail, blog list and detail, about, gallery, services, team, FAQ, contact, reservations, cart, favorites, comparison, rewards, profile, activity, registration and password-recovery screens.

Customer checks included login against the running application, menu filters and pagination, favorites, comparison, cart removal, navigation menus, image carousel and full-size viewer. A separate in-memory fixture was used for staff login, dashboard, all six record editors, coffee create/edit, inventory updates, reservation status, order status and cash collection. Contact, booking, cash checkout, rating and campaign submissions were also exercised against the fixture.

The fixture does not validate production business rules or contact external providers. Live payment gateways, email delivery, file uploads, password recovery and real administrator credentials were not exercised in the browser. Backend automated tests cover validation and authorization independently.

## Run the isolated fixture

From `coffee-app`, start the fixture in one terminal.

```powershell
node test/fixtures/ui-api.mjs
```

In a second PowerShell terminal, start Vite.

```powershell
$env:VITE_API_URL = 'http://127.0.0.1:5001'
npm run dev -- --port 5174
```

Open `http://localhost:5174/login` and use `staff@example.test` with `fixture-only-password`. These credentials work only against the isolated in-memory fixture. Stop both processes when finished. The fixture never connects to MongoDB or payment and email providers.
