# HW Haulage Digital HQ

Static V3 prototype, packaged for GitHub Pages. Open index.html or serve with python3 -m http.server 8000. Demo only: no secure login or shared database. Do not enter real applicant data or API secrets.

## V3.1 development preview

Publish the contents of this directory at the repository root. After review and merge, select Settings → Pages → Deploy from a branch → main → / (root). No build or secrets are needed. Check the project URL and refresh #management after deployment.

The original emblem and nine JPEGs are stored once under assets. The preview fixes Back navigation to the homepage, wraps portal menus on small screens, warns before local application entry and guards against repeated onboarding.

### Demo boundaries

- The profile, recruitment status, interview date, notes, onboarding, ranks, convoy RSVPs and announcements use localStorage under hwh-v3. Anyone using this browser profile can access or alter them. Use fictional entries only. Clear site data to erase them. There is no authentication, server authorisation, shared database, tamper-resistant audit trail or automatic expiry.
- Public events are static. Demo convoys appear in Driver Hub. The operations filters change labels only. Mileage is a historical company snapshot. Personal statistics, leaderboards, deliveries, platform sync, Discord login, permissions and livery downloads are unavailable.
- Verify handbook rules and vehicle details with management before official publication.

### Browser checks

At 320, 390, 768 and 1440 CSS pixels check all eight destinations, eight Driver Hub buttons and eleven Management HQ buttons, Back navigation, horizontal overflow and all nine gallery dialogs. Save a fictional application, accept it, start induction, set probation dates and check the roster. Create a convoy and announcement, join and cancel in Driver Hub, save a profile and reload to check persistence. Repeat on physical devices before release.

The Driver Hub contains the handbook at `#portal/handbook`. Check that old `#rules` bookmarks open it and that Liveries remains a separate panel.

### Management HQ demo

Open #management and choose New demo application. Submit fictional details, then open Management HQ → Recruitment. Search by name, Discord username, reference or assigned officer. References are sequential within one browser store. Save details before leaving a record. Stage changes also save the displayed officer and notes.

Start review, optionally schedule an interview in UK local time, then accept or reject. Decision templates are drafts only. Start induction and choose trial dates to create a linked probationary driver. Approval becomes available on the recorded end date in the UK. Management can adjust dates. Approval updates the existing roster entry. Activity log entries are local recruitment, rank and delivery changes without verified identities. There is no automatic Discord or email delivery.

The browser test needs Node, Playwright and Chromium. Serve the project using `python3 -m http.server 8042 --bind 127.0.0.1` and run `node tests/management.cjs`. Set CHROMIUM to your browser executable if needed. Each test uses a fresh browser context.

### Driver performance

Open `#management/performance` or choose Driver performance beside an onboarded driver in Driver management. The fictional example drivers live in memory only. Entries for roster drivers persist in this browser. Never enter real personal information or disciplinary records.

Record the cumulative miles, costs and infractions for a job. Use Update delivery to replace its figures or mark it completed. A fine belongs on the infraction only. Totals include the matching in-progress and completed jobs, grouped by currency without conversion. The month filter uses the delivery start date. No live telemetry, external sync or automatic driver data is available.

With the same local server and dependencies used for the management checks, run `node tests/performance.cjs` to exercise driver isolation, examples, calculations, filtering and reloads.

### Integrations

Open `#management/integrations` to try a fictional delivery conversion. This uses no accounts and writes no records. See [provider setup and tests](INTEGRATIONS.md) for the separate Discord-authenticated reporting app, Supabase database and Trucky receiver. No provider connection has been activated on the public site.

### Driver Manager and Media Manager

Use `#management/drivers` to filter the roster and assign either or both demo duties independently of driving rank. Use `#management/media` to review the nine fleet photos, enter optional driver credits, edit captions and record decisions. The activity log includes role changes and media decisions. All changes remain in this browser. These duties grant no backend access and photo approvals do not alter the public site. Use fictional records only. Run `node tests/managers.cjs` with the local server above.
