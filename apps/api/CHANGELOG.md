# @careconnect/api

## 2.1.0

### Minor Changes

- b124a8f: Sign in to the demo accounts without the password. The EHR and Portal login forms arrive with `admin@se-tools.net` and `alice.smith@se-tools.net` filled in, and the password field holds a masked stand-in that cannot be revealed. Submitting the form unchanged signs in through the new `POST /api/auth/demo-login`, which checks the account still has the environment's seeded password, so the browser never receives the password. Typing a password signs in as before. Set `DEMO_SIGN_IN=off` in the API's environment to require the password.

## 2.0.6

### Patch Changes

- 722e679: Reseed demo data that predates the demo clock. A database first seeded by the older seed kept that day's dates, so today's tracking board stayed empty. A one-time migration empties its data tables and the demo seed writes today's data, as on a new install, with the same logins. The deploy's pre-migration backup keeps the old data.

## 2.0.5

### Patch Changes

- fd19f02: Give Alice Smith her portal walkthrough story in databases seeded before it existed. A migration removes her older generic demo history, keeping her patient record and portal login, and the demo seed then writes her visits, lipid panel results, messages and upcoming visit.

## 2.0.4

### Patch Changes

- 0205054: The health check reports the server's time zone, so end-to-end tests see the same "today" as the demo data.

## 2.0.3

### Patch Changes

- 9a36d4f: Keep the demo data current. The API moves every demo timestamp forward to today when it starts and hourly, so a long-running environment keeps today's tracking board, upcoming visits and recent results. API deploys also raise the server's Node.js to the version in `.nvmrc` and drop the unused `JWT_SECRET`.

## 2.0.2

### Patch Changes

- a583ffd: Accept web sign-in behind the HTTPS proxy. Phone-only rules now check for the API's own TLS listener instead of the forwarded protocol.

## 2.0.1

### Patch Changes

- 7961689: Ship the API's own nested dependencies (zod, cookie) to the server on deploy and rollback, so migrations and the API can load them.

## 2.0.0

### Major Changes

- 4dbedfd: Sign-in now uses server-side sessions instead of JSON Web Tokens. The EHR and the Portal each get an HttpOnly, SameSite=Strict session cookie, and the mobile app gets a bearer token for a patient-only session. Every request must name its client in the `X-CareConnect-Client` header (`ehr`, `portal` or `mobile`). Sessions are held in memory, so restarting the API signs everyone out, and older EHR and Portal builds can no longer sign in: deploy the API together with the new EHR and Portal. `JWT_SECRET` is no longer read.
  
  The API also adds security headers, limits failed sign-ins to 15 a minute per address, validates request bodies, and trusts only the local reverse proxy for client addresses. New endpoints serve the redesigned apps: patient summaries and duplicate matching, vitals and extended chart data, undoing a check-in, claim scrubbing and a monthly billing summary, report overviews, and fax and lab inbox actions. Migrations 0003, 0004 and 0006 to 0008 run on start: they add the new tables and replace the demo data with fictional clinicians, payers, labs and pharmacies (Dr. Sarah Chen becomes Dr. Maya Chen and Dr. Michael Torres becomes Dr. Samuel Okafor; their sign-in emails stay the same).

### Patch Changes

- Updated dependencies [4dbedfd]
  - @careconnect/types@1.1.0

## 1.1.5

### Patch Changes

- cdd012b: Package deployable artifacts on hosted runners when build inputs match, report per-unit release evidence, and preserve accurate staging deployment status.

## 1.1.4

### Patch Changes

- 9ad9e8a: Promote the staging tarball when production build inputs match. Verify its SHA-256 before deploying and run the existing production smoke tests.

## 1.1.3

### Patch Changes

- 063b2cb: Validate the staging Playwright and Chromatic configuration before updating the VM. Build each deployable unit and its workspace dependencies with Nx.

## 1.1.2

### Patch Changes

- 482e198: Clinical staff can filter the tracking board by provider and location: the lists came from admin-only endpoints, so staff saw only "All". Choosing a provider now filters the board for everyone; it matched no visits before, because the board sent "First Last" and the API expected "Dr. First Last". The board now filters by provider id.

## 1.1.1

### Patch Changes

- 26e6434: Requests that leave optional fields out no longer fail with a server error. Registering a walk-in from the EHR (which sends no phone or email) and saving any section of an encounter chart both failed before.
- 26e6434: Patients and clinical staff can read the list of services again. Booking from the portal home page showed no services to choose from, and the EHR tracking board's service filter was empty for Staff and Provider users.
- 26e6434: Patients registered after the initial seed no longer gain invented demo visits, claims, labs and messages when the API restarts. Demo history is now limited to the seeded demo patients.

## 1.1.0

### Minor Changes

- 5f1d3c7: Deployed environments no longer use the public demo password. The API reads the seeded accounts' password from `SEEDED_PASSWORD`, which the installer generates on first install, and refuses to seed accounts with the documented default under `NODE_ENV=production`. Creating an employee now requires a password of at least 12 characters, and the EHR's Add Employee dialog asks for one.

## 1.0.4

### Patch Changes

- 056e1a9: The API deploy artifact now installs only the API's own production dependencies (`npm ci --workspace=@careconnect/api`) instead of every workspace's, which keeps the frontends' and the mobile app's packages out of the server artifact.

## 1.0.3

### Patch Changes

- 01a3cdb: Release and deploy each unit independently. The API, EHR, Portal and design system now have their own versions, changelogs, `@careconnect/<name>@<version>` tags and GitHub Releases, and the three deployable units ship as separate artifacts (`careconnect-<unit>-<version>-<sha>.tar.gz`) through a per-unit staging → production pipeline. Frontends are published as atomic symlinked release directories with instant rollback; API deploys touch only the API's own paths. Deploying one unit no longer restarts or rebuilds the others.

## 1.0.2

### Patch Changes

- @careconnect/types@1.0.2

## 1.0.1

### Patch Changes

- @careconnect/types@1.0.1

## 1.0.0

### Major Changes

- 218f442: Consolidated the standalone Billing app into the EHR app as a role-gated `/billing` section, and added role-based access control to billing.

  - Added a new `Billing` role. Billing access is now enforced both on the API (`Administrator`/`Billing` get full view/edit/delete, `Manager` gets view-only, all other roles get no access) and in the EHR UI (nav item, routes, and write controls are hidden for users without access).
  - Previously, every billing API route only required being logged in — any authenticated user of any role could view or modify billing data. That gap is now closed.
  - The standalone `apps/billing` app, its dev port (4002), and its separate deployment (nginx server blocks, build step) have been removed. Billing now lives at `/billing` inside the EHR app.
  - Added demo accounts `billing@se-tools.net` (Billing role) and `manager@se-tools.net` (Manager role) to exercise the new access tiers.

### Patch Changes

- Updated dependencies [218f442]
  - @careconnect/types@1.0.0

## 0.9.5

### Patch Changes

- @careconnect/types@0.9.5

## 0.9.4

### Patch Changes

- 568a958: Remove outdated Ottehr feature-comparison table from README.
  - @careconnect/types@0.9.4

## 0.9.3

### Patch Changes

- 9c123f4: Fix LICENSE mismatch (now MIT to match README) and remove stale internal-only references (Cursor rules file, deleted Ottehr parity doc) from project docs.
  - @careconnect/types@0.9.3

## 0.9.2

### Patch Changes

- fb60957: Expand demo seed data to 90 days of history for all patients and staff across EHR, portal, and billing workflows.
  - @careconnect/types@0.9.2

## 0.9.1

### Patch Changes

- 79fd103: Enrich Alice and Bob demo patients with complete portal, EHR, and billing workflow data on seed and migration.
  - @careconnect/types@0.9.1

## 0.9.0

### Patch Changes

- @careconnect/types@0.9.0

## 0.8.0

### Patch Changes

- @careconnect/types@0.8.0

## 0.7.1

### Patch Changes

- @careconnect/types@0.7.1

## 0.7.0

### Patch Changes

- @careconnect/types@0.7.0

## 0.6.1

### Patch Changes

- @careconnect/types@0.6.1

## 0.6.0

### Patch Changes

- @careconnect/types@0.6.0

## 0.5.0

### Minor Changes

- 2d074b1: Add Ottehr full-surface workflow parity across EHR, Portal, and Billing apps with expanded API routes, parity matrix documentation, and simulated vendor integrations for billing and clinical modules.

### Patch Changes

- @careconnect/types@0.5.0

## 0.4.0

### Patch Changes

- @careconnect/types@0.4.0

## 0.3.1

### Patch Changes

- 29d3e81: Fix release tagging for private monorepo and clean legacy install directories during deploy sync.
  - @careconnect/types@0.3.1

## 0.3.0

### Minor Changes

- 471ec77: CareConnect EMR demo: Express/SQLite API, EHR, authenticated patient Portal, Billing, Storybook UI, Ubuntu deployment (nginx/systemd, remote install, Cloudflare Tunnel docs), Changesets CI/release, agent guidance, portal patient login with API scoping, staff login UX, and installer CONFIG_DIR fix.

### Patch Changes

- @careconnect/types@0.3.0
