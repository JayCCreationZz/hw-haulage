# HW Haulage integration setup

The public Pages site remains a local demo. The private report app is a separate build for a dedicated HTTPS origin. Never send real driver records to the demo or commit credentials, samples or account IDs.

## Before connecting

1. Ask the company owner or an authorised Trucky administrator to check company 17351 for outbound webhooks. Confirm the plan, delivery authentication, whether custom headers are possible and the official event schema. Obtain a redacted job start and completion sample. Keep API keys, webhook URLs and actual driver data private.
2. Create a company-controlled [Supabase project](https://supabase.com/dashboard) and a [Discord application](https://discord.com/developers/applications). Decide who may see company reports, how long to keep records and how to remove or correct them before using real data.
3. Trucky's [example bot](https://github.com/Trucky/vtchub-example-discord-bot) shows job ID, cities and planned distance. Its [webhook library](https://github.com/Trucky/trucky-webhook) lists event types. These sources do not establish the fields for actual distance, infractions or money, or support for custom credentials. Leave unverified fields unset. The receiver currently requires a trusted sender supplying X-HW-Secret. If unsupported, keep it disconnected until the official sender authentication can be verified and implemented. Never put the secret in a URL.

## Database and login

Use a new project and the Supabase CLI from the repository root. Sign in using the CLI's interactive login. Link the selected project with `supabase link --project-ref PROJECT_REF`, inspect `supabase db push --dry-run`, then apply the included migration with `supabase db push`. Keep hw_private outside exposed schemas. The public RPCs have separate execute grants. Do not expose the service role key.

Follow [Supabase Discord login](https://supabase.com/docs/guides/auth/social-login/auth-discord). Copy Supabase's OAuth callback into the Discord application. Put the Discord ID and secret in Supabase Auth provider settings only. Enable Discord, disable other login methods in this dedicated project, and allow only the exact private report URL as the Site URL and redirect destination. Use a dedicated origin with no untrusted scripts, HTTPS, frame-ancestors 'none' and no shared cache. Only the public publishable key belongs in the client.

Build from private-hq with Node 22 or newer. Run `npm ci`, then `npm run build` with HW_PROJECT_URL (https://PROJECT_REF.supabase.co) and HW_PUBLISHABLE_KEY (sb_publishable_…) in the build environment. Deploy only private-hq/dist to the dedicated origin. Once verified, set reportsURL in js/integrations.js to the public HTTPS address of this login page. Change the static setup text to reflect verified provider status. Keep the simulation separate.

After sign-in verify the Discord identity with the company before granting permissions. In the Supabase SQL editor substitute verified values for the placeholders below. A manager does not need a driver record. Use a null account for a driver without a login. Each driver must have a mapping to be visible.

```sql
insert into hw_private.drivers(trucky_id,account,display_name)
values ('TRUCKY_DRIVER_ID','DRIVER_AUTH_UUID','Approved display name');
insert into hw_private.permissions(account,permission)
values ('DRIVER_AUTH_UUID','delivery.read.own');
insert into hw_private.permissions(account,permission)
values ('APPROVED_MANAGER_AUTH_UUID','delivery.read.company');
```

Remove permissions immediately when access ends. Verify grants with a manager, a driver and an unapproved user. Reads and accepted job changes are logged. Establish audited admin change procedures and schedule retention cleanup before production. Deleted jobs retain a minimal marker with job and driver IDs to prevent replay. No automatic expiry is enabled.

## Receiver

In Supabase Edge Function secrets configure HW_WEBHOOK_SECRET with at least 32 random bytes and HW_FIELD_MAP with JSON. The runtime supplies SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Deploy with `supabase functions deploy trucky`. Gateway JWT verification is disabled for this one function because the sender uses a separate header. Check that an unauthenticated POST fails. Keep the endpoint restricted to authenticated senders and enforce rate limits at ingress.

The function expects a JSON POST with type or event and data. Map paths relative to data. The following is a **fictional test format**. Never assume it describes a Trucky payload.

```json
{"company":"fixtureCompany","driver":"driver.id","game":"simulator","distance":"actual","unit":"actualUnit","infractions":"count","currency":"money","scale":"major","costs":{"fuel":"fuel","repairs":"repairs","tolls":"tolls","fines":"fines","other":"other"}}
```

Verify numeric company and driver IDs on all subscribed events. Distance accepts mi, km or m. Currency accepts GBP, EUR or USD. Scale is major for decimal amounts or minor for integer pennies/cents. Only use fixedUnit or fixedCurrency if guaranteed by the provider. Map cumulative counts and non-overlapping costs only. Do not map planned distance. Missing values remain unavailable. No individual incident stream, continuous telemetry, historical backfill, bot or automatic role assignment is enabled.

Subscribe only after testing a fictional delivery. Supported stages are job_created, job_completed, job_cancelled and job_deleted. Unrelated event types are ignored. A repeated ID updates a started job once to a terminal stage. Deletion takes precedence. Late starts cannot overwrite completions. Review failed requests and corrected terminal events manually. Verify totals against Trucky before granting access. Reports show the latest 500 authorised active or completed records on refresh.

## Local checks without accounts

From private-hq run `npm ci`, `npm test` and `HW_PROJECT_URL=https://example.supabase.co HW_PUBLISHABLE_KEY=sb_publishable_fixture npm run build`. Tests run the migration with PGlite and simulated Supabase roles. From the repository root serve on loopback port 8042 and run `node tests/integrations.cjs` using Playwright and Chromium. The test intercepts the fixture host. Never deploy the fixture build. No cloud project or official credentials are required for these checks.
