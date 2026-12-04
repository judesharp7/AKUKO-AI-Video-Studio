# Security Report

## Scope and status

This report covers the selected critical/high findings: Supabase authentication,
per-user API ownership, client-controlled credit changes, payment/provider
webhooks, and the FFmpeg worker boundary. The pre-fix inventory is in
`SECURITY_AUDIT.md`.

The code changes are committed locally. They have not been pushed or deployed.
This is not a production security certification: Supabase, Vercel, provider,
and Google Cloud settings still require manual configuration and verification.

## What was found and fixed

- **Authentication and passwords:** the old signup route treated a matching
  email as a sign-in and discarded passwords; there was no verified session.
  Signup/sign-in now use Supabase Auth. Signup requires 10 characters and
  returns a generic response; sign-in errors do not reveal whether an email
  exists. Added confirmation callback, password-reset/update flow, and sign-out.
  Passwords are delegated to Supabase Auth and are not stored in the app JSON
  store or returned by the API.
- **Account/data ownership:** API handlers now require a verified Supabase
  session. Project, character, scene, export, and nested project operations
  resolve ownership from the authenticated user ID and return 404 for foreign
  records. User-controlled IDs do not establish identity. The demo-user
  fallback and seeded demo records were removed.
- **Credits/plans:** `/api/user` no longer accepts client-controlled credit or
  plan updates; it only permits a validated profile-name update.
- **Payment callbacks:** Paystack, Stripe, and Flutterwave signatures are
  checked against the raw body; Stripe timestamps are bounded. Signed event IDs
  are deduplicated. A valid success event does **not** grant credits because
  the app has no server-created payment-intent record to reconcile against.
- **Provider callbacks:** requests require an HMAC signature bound to provider
  and raw body, validated event fields, a unique event ID, and a matching
  provider job. Output URLs must be HTTPS.
- **Worker:** `/render` fails closed without a 32-character minimum backend
  Bearer secret, uses constant-time comparison, and bounds/validates its request
  body. Deployment guidance disables unauthenticated Cloud Run access.

## What remains / release blockers

1. **Storage is still public.** `supabase/migrations/0002_supabase_storage.sql`
   configures `akuko-assets` as public and grants public SELECT. Do not put
   private customer media in this bucket until it is made private and
   owner-scoped read/signed-download policies are applied.
2. **The API data store is still a local JSON file.** Ownership is checked in
   application handlers, but `.akuko-data/studio-db.json` is not a durable,
   transactional multi-instance production database. Move application data to
   Supabase Postgres and validate/force RLS before production use.
3. **RLS is not fully hardened.** Existing policies do not cover every
   operation with explicit checks; RLS is not forced on every table. Apply a
   reviewed migration with complete owner/admin policies before production.
4. **Payment credits are intentionally disabled for webhook success events**
   until server-created payment intents and provider transaction reconciliation
   exist. Payment UI/checkout must not claim credits were applied.
5. **Provider delivery needs a trusted signing integration.** Provider
   callbacks must be sent through a component that can set
   `x-akuko-provider-signature` to HMAC-SHA256 of
   `<provider>.<raw-request-body>` using `PROVIDER_WEBHOOK_SECRET`; event bodies
   must include `event_id` and `provider_job_id`.
6. **Rate limiting and lockout are not implemented in the app.** Configure
   Supabase Auth/Vercel rate limits for per-IP/email signup, login, and reset
   attempts before launch. The UI/API do not claim a lockout is active.
7. **Leaked-password protection is a dashboard setting** and has not been
   enabled or verified here.
8. **Admin functions are not implemented.** There is no `/admin` UI/API in this
   code. Owner-only `app_metadata`, MFA/AAL2 enforcement, admin RLS, audit log,
   and manual owner-promotion procedure remain to be built before adding admin
   capabilities.
9. **The worker is currently a stub.** Its render endpoint only checks FFmpeg
   availability; it does not render jobs or inspect input-file ownership.
   Cloud Run IAM/OIDC invocation for a Vercel backend caller is not configured.
10. **Secret history scanning was not completed.** No live secret value was
    intentionally added, and the edited environment example contains only
    empty/placeholders. Run Gitleaks over the full Git history and rotate any
    key it finds before launch.
11. The separate large-file download diagnosis/fix and motion-design work
    described in the original request were not performed in this security
    remediation.

## Tests and verification

- `npm test` — 20 tests passed, including auth-required, foreign project/export
  404, webhook signature/deduplication, and existing studio tests.
- `npm run type-check` — passed after the production build completed.
- `npm run lint` — passed with only existing unused-parameter warnings in
  `src/lib/providers/demo-provider.ts`.
- `npm run build` — passed.
- `worker` `npm test` — 2 worker authorization tests passed.
- No live Supabase login/reset, payment provider, Cloud Run IAM, or 500 MB+
  upload/download test was possible with the credentials and services available
  in this workspace.

## Manual steps before production

### Supabase Dashboard

1. For each environment, enable email confirmations and configure SMTP. Set the
   Site URL to that environment's app URL and allow the exact
   `/auth/callback` redirect URL.
2. Set minimum password length to 10 and enable leaked-password protection
   (HaveIBeenPwned). Set strict Auth rate limits for sign-in, signup, and reset.
3. Verify access-token expiry is short (the checked-in local config uses one
   hour) and refresh-token rotation/reuse protection is enabled.
4. Apply the database migrations to the intended project. Before storing
   customer files, make `akuko-assets` private, remove public SELECT, and add
   owner-only storage policies matching the object-key convention.
5. Before production data is used, migrate the JSON-store-backed APIs to
   Postgres and apply/verify RLS on every public table. The current policy set
   is insufficient for this release.
6. Do not enable customer payment crediting until a server-created payment
   intent/transaction table and reconciliation path are implemented and tested.

### Vercel Dashboard

1. Set environment-specific `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_APP_URL` for Production and
   Preview. Never put service-role, payment, webhook, or worker secrets in a
   `NEXT_PUBLIC_` variable.
2. Add server-only `PAYSTACK_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
   `FLUTTERWAVE_WEBHOOK_SECRET`, and `PROVIDER_WEBHOOK_SECRET` as applicable.
   Use separate values per environment and rotate any key exposed by a history
   scan.
3. Ensure webhook endpoints configured with the payment providers point to
   `/api/webhooks/payment`. Configure the provider signing integration and
   schema for `/api/webhooks/provider/{provider}`.
4. Apply Vercel Firewall or another shared rate-limit service for auth and
   expensive generation/export routes; local in-memory limits would not be
   sufficient on serverless instances.

### Google Cloud / Cloud Run

1. Create a Secret Manager secret named `worker-shared-secret` containing a
   random value of at least 32 characters. Grant the Cloud Run service identity
   Secret Manager Secret Accessor for that secret.
2. Deploy with `--no-allow-unauthenticated` and map the secret to
   `WORKER_SHARED_SECRET` as shown in `DEPLOYMENT_PLAN.md`.
3. Grant invocation only to the backend service identity. Configure the
   backend caller to obtain an OIDC identity token; the worker's Bearer shared
   secret is an additional application check, not a substitute for Cloud Run
   IAM.
4. Do not connect real render jobs until the worker authenticates each job and
   verifies ownership of every input object.

## Commits

- `fd3a7a0` — security audit
- `453779c` — Supabase auth and user ownership
- `192085d` — payment/provider webhook verification
- `b817c8a` — webhook correlation tests
- `876f96e` — FFmpeg worker authentication

These commits are local and have not been pushed.
