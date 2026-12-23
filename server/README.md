# Hosted Fieldhouse pilot

The server serves the same site as the static demo, with a separate SQLite database. Run one instance per organization and Stripe destination. Each database starts empty. Demo accounts and the `signin` query have no privileges here.

## Run locally

Use Node.js 24.2 or newer and Bash. No npm dependencies are required.

```bash
umask 077
mkdir -p "$HOME/.fieldhouse"
export FIELDHOUSE_DB="$HOME/.fieldhouse/fieldhouse.sqlite"
export PUBLIC_ORIGIN="http://127.0.0.1:3000"
read -r -s -p "Choose a director password (14+ characters) " STAFF_PASSWORD
export STAFF_PASSWORD
node server/accounts.mjs director organizer
unset STAFF_PASSWORD
read -r -s -p "Choose a separate scorekeeper password " STAFF_PASSWORD
export STAFF_PASSWORD
node server/accounts.mjs scorer scorekeeper
unset STAFF_PASSWORD
node server/main.mjs
```

Visit `http://127.0.0.1:3000`. Sign in as director, create a tournament, and share its event link from Event info. Open the link in a separate browser profile for registration or tickets. Use a third profile for the scorer. Run the account command again with the same username and a new password to rotate it and end its existing sessions.

- Organizers manage all tournaments in their instance. Scorekeepers have access to game results, rosters and door admissions across the instance.
- Fans and coaches can use a guest session. Keep the same browser profile for My teams and My tickets. The guest cookie lasts 30 days. Clearing cookies or switching to a staff login removes access to that guest wallet.
- Other visitors see schedules, teams and scores. The server omits rosters, coach contacts, detailed play logs and other visitors’ tickets from public responses.
- The court camera page at `/device` and every `/api/camera/` action need a staff session. Calibration, profile changes and service restarts need an organizer. Other visitors get a sign-in page or a 401. Camera pictures and diagnostics never appear in public responses.
- Organizers can pair phones and tablets from the device page. See [First-time setup](../docs/court-device.md#first-time-setup). Pairing also works on an instance without cameras by running `node server/pairing.mjs`, which prints a one-time setup link.
- Malformed requests return 400 and oversized ones 413. Camera requests are limited to 200 KB.
- A browser checks for updates every five seconds while visible. Concurrent writes to an outdated snapshot prompt a refresh.

## Deploy later

Use persistent storage outside the public web root, a private backup policy, TLS and a dedicated hostname. Set `PUBLIC_ORIGIN` to the exact HTTPS origin without a path or trailing slash, and `TZ` to the venue’s IANA time zone. `PORT` defaults to 3000 and `BIND` to 127.0.0.1. Reverse proxy to this process. Apply request limits at the edge. GitHub Pages and static Cloudflare previews continue to run the demo.

## Connect payments in test mode first

Configure server secrets through the host's secret manager. Never commit keys or put them in browser JavaScript.

1. Use a Stripe Connect platform with a connected account eligible for destination charges. Set `STRIPE_SECRET_KEY` and `STRIPE_DESTINATION` to the platform secret and connected account ID.
2. Register `/api/webhook` at the public HTTPS origin for `checkout.session.completed` and `checkout.session.expired`. Set `STRIPE_WEBHOOK_SECRET` to the signing secret for that endpoint.
3. Optionally set `RESEND_API_KEY` and `TICKET_FROM` to enable ticket codes by email with a verified sender. Without email, keep the browser wallet open for admission.
4. Test a ticket, a partial entry balance, cancellation, webhook retries and check-in using test data. Confirm payouts and fee amounts in Stripe before considering a live key.

The server computes USD totals. Buyers pay the existing admission surcharge of 5% plus $0.50 per paid ticket. Team entries have no surcharge. Stripe processing fees for destination charges come out of the platform balance. Checkout is hosted by Stripe. A valid paid webhook issues admissions or credits an entry. A redirect alone cannot mark an order paid. Cancelling leaves a hold until the expiration webhook, normally about 31 minutes.

## Operating limits

This pilot uses a single shared state revision and one Stripe destination. Use fictional data until access, privacy, retention, backups and payment operations have been reviewed. The application does not handle connected-account onboarding, chargebacks, refunds, automated account recovery or verified parent linking. Reconcile pending orders with Stripe when webhooks fail or checkout creation times out. Retry undelivered events from Stripe. Never release an ambiguous hold or record a second payment without checking the first.

Run `node --test` for automated checks. The tests use in-memory databases and simulated external services.
