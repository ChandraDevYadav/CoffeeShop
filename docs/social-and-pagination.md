# Social links and pagination

The footer offers social sharing links. Story pages include links to share the
current story on Facebook, X and LinkedIn. Shared localhost links are only
accessible to people who can reach your local server.

To link to café profiles instead of the footer's sharing links, add any of
these HTTPS URLs to `coffee-app/.env.local` and restart Vite.

```dotenv
VITE_SOCIAL_FACEBOOK_URL=
VITE_SOCIAL_X_URL=
VITE_SOCIAL_LINKEDIN_URL=
VITE_SOCIAL_INSTAGRAM_URL=
```

Instagram appears in the footer when a profile URL is configured. Empty or
invalid profile URLs use the available sharing links. These values are public
and should never contain credentials.

The menu, shop, journal, favorites, story comments, account activity, inventory,
records, orders, reviews and staff bookings show page controls when there is
more than one page. Staff bookings use server-side pagination and status
filtering. Catalog and journal pagination currently operate on the fetched
lists in the browser.
