# @careconnect/ehr

## 1.2.1

### Patch Changes

- b9de18a: Fix the accessibility violations Chromatic found in the EHR and Portal Storybooks. EHR: allergy chips in the patient banner and the reference range on a critical vital sign now meet WCAG AA contrast. Portal: the booking ticket's reference number meets WCAG AA contrast, and the booking review's Change links sit inside the definition list as `dd` elements, so screen readers announce each row correctly. No layout change.

## 1.2.0

### Minor Changes

- b124a8f: Sign in to the demo accounts without the password. The EHR and Portal login forms arrive with `admin@se-tools.net` and `alice.smith@se-tools.net` filled in, and the password field holds a masked stand-in that cannot be revealed. Submitting the form unchanged signs in through the new `POST /api/auth/demo-login`, which checks the account still has the environment's seeded password, so the browser never receives the password. Typing a password signs in as before. Set `DEMO_SIGN_IN=off` in the API's environment to require the password.

### Patch Changes

- Updated dependencies [b124a8f]
- Updated dependencies [b124a8f]
  - @careconnect/api-client@1.3.0
  - @careconnect/design-system@1.4.0

## 1.1.0

### Minor Changes

- 4dbedfd: The staff EHR is redesigned. The tracking board, visit and encounter pages, patient chart, billing, reports and admin screens use the new green and rust palette, Figtree type and clinic photography. The board groups visits into tabs with live counts and filters as you type. Charting saves each field as it changes, and allergies, current medications, lab orders and prescriptions are entered in the encounter. Workflow components such as the patient banner, timeline and vital signs now live in the EHR, with their own Storybook (`npm run storybook:ehr`). Sign-in uses the API's cookie session.

### Patch Changes

- Updated dependencies [4dbedfd]
- Updated dependencies [4dbedfd]
  - @careconnect/design-system@1.3.0
  - @careconnect/types@1.1.0
  - @careconnect/api-client@1.2.0

## 1.0.20

### Patch Changes

- cdd012b: Package deployable artifacts on hosted runners when build inputs match, report per-unit release evidence, and preserve accurate staging deployment status.

## 1.0.19

### Patch Changes

- 9ad9e8a: Promote the staging tarball when production build inputs match. Verify its SHA-256 before deploying and run the existing production smoke tests.

## 1.0.18

### Patch Changes

- 063b2cb: Validate the staging Playwright and Chromatic configuration before updating the VM. Build each deployable unit and its workspace dependencies with Nx.
- Updated dependencies [5593774]
  - @careconnect/design-system@1.2.0

## 1.0.17

### Patch Changes

- Updated dependencies [c68b8ba]
  - @careconnect/design-system@1.1.5

## 1.0.16

### Patch Changes

- Updated dependencies [0d5766c]
  - @careconnect/design-system@1.1.4

## 1.0.15

### Patch Changes

- 482e198: Clinical staff can filter the tracking board by provider and location: the lists came from admin-only endpoints, so staff saw only "All". Choosing a provider now filters the board for everyone; it matched no visits before, because the board sent "First Last" and the API expected "Dr. First Last". The board now filters by provider id.
- Updated dependencies [482e198]
  - @careconnect/api-client@1.1.1

## 1.0.14

### Patch Changes

- Updated dependencies [6b38584]
  - @careconnect/design-system@1.1.3

## 1.0.13

### Patch Changes

- Updated dependencies [7839330]
  - @careconnect/design-system@1.1.2

## 1.0.12

### Patch Changes

- 26e6434: Patient search (Patients, Billing › Patients and the patient picker) no longer shows an older, unfiltered list when a slow earlier response arrives after the current search's results.
- 26e6434: Prefill the seeded demo account's email on the sign-in screen in every environment, so the team only enters the password. The password is still prefilled in local development only.

## 1.0.11

### Patch Changes

- 5f1d3c7: Deployed environments no longer use the public demo password. The API reads the seeded accounts' password from `SEEDED_PASSWORD`, which the installer generates on first install, and refuses to seed accounts with the documented default under `NODE_ENV=production`. Creating an employee now requires a password of at least 12 characters, and the EHR's Add Employee dialog asks for one.

## 1.0.10

### Patch Changes

- Updated dependencies [7d1d246]
  - @careconnect/design-system@1.1.1

## 1.0.9

### Patch Changes

- f48a6ce: The claims list's link column has a header for screen readers.
- Updated dependencies [f48a6ce]
  - @careconnect/design-system@1.1.0

## 1.0.8

### Patch Changes

- Updated dependencies [3ead6b9]
  - @careconnect/design-system@1.0.0

## 1.0.7

### Patch Changes

- Updated dependencies [056e1a9]
  - @careconnect/api-client@1.1.0

## 1.0.6

### Patch Changes

- dac6ac2: Upgrade the web apps and the design system to React 19 (19.2.3, the version Expo SDK 57 bundles, so web and a future React Native app share one copy). The design system's `react` / `react-dom` peer range is now `^19.0.0`; consumers on React 18 must upgrade. No component API changes. `useId()` values now render as `_r_N_` instead of `:rN:`.
- Updated dependencies [dac6ac2]
  - @careconnect/design-system@0.5.0

## 1.0.5

### Patch Changes

- Updated dependencies [bc67606]
  - @careconnect/design-system@0.4.0

## 1.0.4

### Patch Changes

- Updated dependencies [a25de7e]
- Updated dependencies [f714324]
  - @careconnect/design-system@0.3.3

## 1.0.3

### Patch Changes

- 01a3cdb: Release and deploy each unit independently. The API, EHR, Portal and design system now have their own versions, changelogs, `@careconnect/<name>@<version>` tags and GitHub Releases, and the three deployable units ship as separate artifacts (`careconnect-<unit>-<version>-<sha>.tar.gz`) through a per-unit staging → production pipeline. Frontends are published as atomic symlinked release directories with instant rollback; API deploys touch only the API's own paths. Deploying one unit no longer restarts or rebuilds the others.
- Updated dependencies [01a3cdb]
  - @careconnect/design-system@0.3.2

## 1.0.2

### Patch Changes

- 86d41ae: Bump `@careconnect/design-system` to 0.3.1, picking up the `--cc-text-sm` typography token update (0.875rem → 1.375rem).
  - @careconnect/types@1.0.2
  - @careconnect/api-client@1.0.2

## 1.0.1

### Patch Changes

- b8b8a38: Bump `@careconnect/design-system` to 0.3.0. See the [release notes](https://github.com/mkowalew-dev/careconnect-design-system/releases/tag/v0.3.0).
  - @careconnect/types@1.0.1
  - @careconnect/api-client@1.0.1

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
  - @careconnect/api-client@1.0.0
  - @careconnect/ui@1.0.0

## 0.9.5

### Patch Changes

- dc5df2b: Stop pre-filling and displaying demo credentials on the login screen in production builds. The email/password fields and "Demo: ..." hint are now only populated during local development (`npm run dev`); production builds ship with empty login fields and no credential hint.
- Updated dependencies [6da25ec]
  - @careconnect/ui@0.9.5
  - @careconnect/types@0.9.5
  - @careconnect/api-client@0.9.5

## 0.9.4

### Patch Changes

- @careconnect/ui@0.9.4
- @careconnect/types@0.9.4
- @careconnect/api-client@0.9.4

## 0.9.3

### Patch Changes

- @careconnect/ui@0.9.3
- @careconnect/types@0.9.3
- @careconnect/api-client@0.9.3

## 0.9.2

### Patch Changes

- @careconnect/ui@0.9.2
- @careconnect/types@0.9.2
- @careconnect/api-client@0.9.2

## 0.9.1

### Patch Changes

- @careconnect/ui@0.9.1
- @careconnect/types@0.9.1
- @careconnect/api-client@0.9.1

## 0.9.0

### Patch Changes

- @careconnect/ui@0.9.0
- @careconnect/types@0.9.0
- @careconnect/api-client@0.9.0

## 0.8.0

### Patch Changes

- Updated dependencies [72b214d]
  - @careconnect/ui@0.8.0
  - @careconnect/types@0.8.0
  - @careconnect/api-client@0.8.0

## 0.7.1

### Patch Changes

- @careconnect/ui@0.7.1
- @careconnect/types@0.7.1
- @careconnect/api-client@0.7.1

## 0.7.0

### Patch Changes

- Updated dependencies [30ae721]
  - @careconnect/ui@0.7.0
  - @careconnect/types@0.7.0
  - @careconnect/api-client@0.7.0

## 0.6.1

### Patch Changes

- Updated dependencies [c741a6b]
  - @careconnect/ui@0.6.1
  - @careconnect/types@0.6.1
  - @careconnect/api-client@0.6.1

## 0.6.0

### Patch Changes

- Updated dependencies [9ca5d1f]
  - @careconnect/ui@0.6.0
  - @careconnect/types@0.6.0
  - @careconnect/api-client@0.6.0

## 0.5.0

### Patch Changes

- @careconnect/ui@0.5.0
- @careconnect/types@0.5.0
- @careconnect/api-client@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies [b44fb5f]
- Updated dependencies [b44fb5f]
  - @careconnect/ui@0.4.0
  - @careconnect/types@0.4.0
  - @careconnect/api-client@0.4.0

## 0.3.1

### Patch Changes

- @careconnect/ui@0.3.1
- @careconnect/types@0.3.1
- @careconnect/api-client@0.3.1

## 0.3.0

### Patch Changes

- @careconnect/ui@0.3.0
- @careconnect/types@0.3.0
- @careconnect/api-client@0.3.0
