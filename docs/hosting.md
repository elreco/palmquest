# Run PalmQuest on your own server

[Home](../README.md) · [Data handling](../PRIVACY.md) · [Security](../SECURITY.md)

## Local and single-server setup

Use Node.js 24 and run these commands from the repository root.

```sh
npm ci
cp .env.example .env
npm test
npm run build
npm start
```

Open [http://localhost:4173](http://localhost:4173). The app runs with embedded PostgreSQL via PGlite. Register in two different browser profiles, store each sign-in key securely and open the first player's invite in the second profile. Test one mission per validation mode. The invite is deliberately carried in a URL fragment. Never send a login key as an invitation.

For development use `npm run dev`. For internet access serve `npm start` behind a TLS reverse proxy at the **root** of its own origin. Keep the API on that same origin. Set `APP_URL` to the exact HTTPS origin, for example `https://quests.example.org`. Forward all paths, including `/api/*`, `/manifest.webmanifest` and `/sw.js`. Preserve Origin and cookies. Bypass shared caches for API responses. Limit body sizes, request rates and new registrations at the proxy. Use a persistent volume outside the public directory and a dedicated OS user. Never expose Vite to the internet.

| Setting | Default or purpose |
| --- | --- |
| `HOST`, `PORT` | 127.0.0.1 and 4173. In a container use 0.0.0.0 behind the proxy. |
| `APP_URL` | Exact public origin used for mutation checks and push contact |
| `DATA_DIR` | `.data` holds `pg/` and `private/`. Keep it persistent and outside Git. |
| `DATABASE_URL` | Optional PostgreSQL connection for a dedicated database, replacing PGlite |
| `FREE_PLUS` | Defaults to 1 on Node. All features are included. Set 0 only for hosted billing. |
| `VAPID_PUBLIC`, `VAPID_PRIVATE` | Optional Web Push key pair. Keep the private key server-side. |
| `HEALTH_SECRET` | Optional random bearer value for storage checks. Leave blank to disable them. |

One PGlite data directory supports a single server process. With PostgreSQL the database owner runs the idempotent [schema](../supabase/migrations/20261225232229_palmquest.sql) at startup. Use a dedicated database and TLS for remote connections. The Node runtime stores photos on disk in both modes. Keep one replica or provide shared storage. Stop writes for consistent backups, encrypt them, limit retention and regularly test a restore. Treat proof photos and access keys as sensitive. Never serve the data directory as static files.

For a fork, update the source link in `web/ui.tsx`, canonical URLs, guide links and artwork metadata before publishing. The guide is generated with `npm run pages` and works as a static site from `docs/`. Deploy the application on a server that can run its API.

## Supabase REST option

The hosted Worker uses this adapter. On Node it takes precedence over `DATABASE_URL` when all three settings exist. Use a separate Supabase project.

1. In a secure terminal generate a long random token, for example using `openssl rand -hex 32`. Save it as the private runtime variable `PALM_SERVER_KEY`.
2. Compute the lowercase SHA-256 digest of that exact string without a trailing newline. If the variable is already exported, run `printf %s "$PALM_SERVER_KEY" | openssl dgst -sha256`. Keep the raw value out of SQL and Git.
3. Apply the schema once and then [server-policy.sql](../supabase/server-policy.sql) with both `SERVER_SHA256` placeholders replaced by the digest. During rotation, replace the existing policy in a single transaction. RLS stays enabled.
4. Configure `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in the runtime. Never ship the server token to a client. Verify that publishable-key-only queries return no rows and requests through the app work.

The server checks membership before reading rooms and files. One SQL function compares revisions and atomically updates the invitation, profiles and room. A stale write fails with 409 and the app refreshes. The store is designed for small private duos with up to 60 open missions, 1,000 retained missions and 60 album entries per room.

## Hosted Worker

`npm run build` emits the browser bundle in `dist/client` and an ESM Worker at `dist/server/index.js`. The Worker requires Sites' trusted identity gateway, the three REST variables above, `APP_URL` and a private R2 binding named `BUCKET`. Only use this entry point behind a gateway that owns and sanitizes the `oai-authenticated-user-id` header. For other servers use the Node entry point, which ignores that header and handles its own sessions. Hosted identities and self-hosted keys are independent.

Proof access stops at seven days. The Node process checks for expired objects every minute. The hosted instance receives an hourly cleanup request from [GitHub Actions](../.github/workflows/cleanup.yml). Configure an equivalent job on your Worker. Send POST `/api/cleanup` on a schedule. It can only purge expired entries, up to 30 per call. Check schedule health, particularly after long periods of repository inactivity. Storage deletion can lag expiry if a job is delayed. Use `SMOKE_ORIGIN=https://quests.example.org npm run smoke` after deployment to check that each service worker asset is served directly, including the root and deep links. GET `/api/health` checks reachability. POST with the optional bearer credential performs an isolated write/read/delete and checks the database.

## Optional Stripe billing

Use your own Stripe sandbox for rehearsals. Keep all objects within one account and mode. Follow the [Stripe Payment Links guide](https://docs.stripe.com/payment-links), [Stripe Tax setup](https://docs.stripe.com/tax/set-up) and [webhook documentation](https://docs.stripe.com/webhooks). Check your tax registrations and seller disclosures before offering a paid service.

1. Set up a recurring monthly price and a Payment Link for one unit. The reference offer is EUR 2.99 including applicable tax. Redirect success to `APP_URL/?paid=1`. Enable a customer portal login link with cancellation at period end.
2. Set `STRIPE_PRICE`, `STRIPE_LINK`, `STRIPE_LINK_ID` and `STRIPE_PORTAL`. Use the private signing secret of your `/api/stripe` webhook as `STRIPE_SECRET`. Never use an account API key there. Set `FREE_PLUS=0`. Redeploy.
3. Send `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `invoice.paid`, `customer.subscription.updated` and `customer.subscription.deleted`. The handler verifies the raw body and signature. It filters by Payment Link or price and stores entitlement state. It ignores unrelated products.
4. Start checkout **in the app** to get a random, short-lived client reference tied to the initiating profile. Do not share a bare Payment Link. Never grant access based on a redirect. A signed paid session grants provisional access for up to one day while the paid invoice sets the exact end of coverage.
5. Verify the purchase, both players’ access, duplicate event delivery, the management link, cancellation, expiry and retained free missions in your sandbox. Check webhook delivery failures in the merchant dashboard. Resolve unmatched, repeated or refunded payments manually. A payment URL can be forwarded. It maps to the initiating profile.

The automated tests sign local fixtures and use no real customer, payment or billing credentials. A full checkout rehearsal requires a separate merchant sandbox.
