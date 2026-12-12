# HW Haulage Digital HQ

Static V3 prototype, packaged for GitHub Pages. Open index.html or serve with python3 -m http.server 8000. Demo only: no secure login or shared database. Do not enter real applicant data or API secrets.

## V3.1 development preview

Publish the contents of this directory at the repository root. After review and merge, select Settings → Pages → Deploy from a branch → main → / (root). No build or secrets are needed. Check the project URL and refresh #management after deployment.

The original emblem and nine JPEGs are stored once under assets. The preview fixes Back navigation to the homepage, wraps portal menus on small screens, warns before local application entry and guards against repeated onboarding.

### Demo boundaries

- The profile, recruitment status, interview date, notes, onboarding, ranks, convoy RSVPs and announcements use localStorage under hwh-v3. Anyone using this browser profile can access or alter them. Use fictional entries only. Clear site data to erase them. There is no authentication, server authorisation, shared database, audit trail or automatic expiry.
- Public events are static. Demo convoys appear in Driver Hub. The operations filters change labels only. Mileage is a historical company snapshot. Personal statistics, leaderboards, deliveries, platform sync, Discord login, permissions and livery downloads are unavailable.
- Verify handbook rules and vehicle details with management before official publication.

### Browser checks

At 320, 390, 768 and 1440 CSS pixels check all eight destinations, eight Driver Hub buttons and seven Management HQ buttons, Back navigation, horizontal overflow and all nine gallery dialogs. Save a fictional application, accept it, start onboarding and check the roster. Create a convoy and announcement, join and cancel in Driver Hub, save a profile and reload to check persistence. Repeat on physical devices before release.

The Driver Hub contains the handbook at `#portal/handbook`. Check that old `#rules` bookmarks open it and that Liveries remains a separate panel.
