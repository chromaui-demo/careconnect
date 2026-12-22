# Release Process

CareConnect is a single monorepo containing six independently released units, each owned by one team. Each unit has its own semantic version, changelog, git tag, and GitHub Release, and the deployable units each have their own deploy pipeline. Nothing is published to a package registry. A "release" means a tag and a GitHub Release, plus a deploy for `api`, `ehr`, and `portal`.

AI coding agents working in this repository should follow [AGENTS.md](../AGENTS.md).

---

## Release units

| Unit | Package | Team | Kind | A release consists of |
|---|---|---|---|---|
| `api` | `@careconnect/api` | Backend | Service | Tag, GitHub Release, and deploy (systemd restart with database migrations) |
| `ehr` | `@careconnect/ehr` | EHR frontend | Frontend | Tag, GitHub Release, and deploy (static bundle, atomic symlink swap) |
| `portal` | `@careconnect/portal` | Portal frontend | Frontend | Tag, GitHub Release, and deploy (static bundle, atomic symlink swap) |
| `portal-mobile` | `@careconnect/portal-mobile` | Portal frontend | Mobile | Tag, GitHub Release, and new Chromatic baselines (React Native Storybook on Android); not deployed |
| `design-system` | `@careconnect/design-system` | Design system | Library | Tag, GitHub Release, and new Chromatic baselines (Storybook and Vitest visual tests) |
| `design-system-native` | `@careconnect/design-system-native` | Design system | Library | Tag, GitHub Release, and new Chromatic baselines (its stories ship in the `portal-mobile` Storybook) |

The list is defined in [`scripts/release-units.mjs`](../scripts/release-units.mjs), and review ownership per unit is in [`.github/CODEOWNERS`](../.github/CODEOWNERS).

**Shared packages.** `@careconnect/types`, `api-client`, and `mock-data` are not release units. They are versioned and tagged independently like everything else, but nothing is announced or deployed for them; they ship inside the units that consume them. When one of them bumps, every workspace that depends on it receives an automatic patch bump (`updateInternalDependents: always` in [`.changeset/config.json`](../.changeset/config.json)), because that workspace's built output has changed.

**The design system is consumed at HEAD.** The apps keep a workspace link (`"@careconnect/design-system": "*"`) and always build against the current component library. A breaking component change therefore fails the EHR or Portal build on the design-system pull request itself, and the design-system team fixes the consumers, or coordinates with them, before merging. A design-system bump also patch-bumps `ehr` and `portal`, which are then redeployed with the new components. This is deliberate: it gives each team independent releases without giving up atomic cross-cutting changes. The alternative, publishing the library to a registry and letting the apps pin versions, is discussed under [Alternatives considered](#alternatives-considered).

`@careconnect/playwright-e2e` is a test harness, not a release unit, and Changesets ignores it.

---

## Version policy

Each unit follows [Semantic Versioning](https://semver.org/) on its own timeline.

| Bump | When to use it | Examples |
|------|----------------|----------|
| **Patch** | Bug fixes, documentation, and internal refactors with no behavior change | A login error fix; a token tweak |
| **Minor** | New features and backward-compatible API or UI changes | A new report type; the walk-in flow; a new component |
| **Major** | Breaking changes | Removed API endpoints; a database migration that needs manual steps; removed or renamed component props |

For the API, "breaking" refers to the HTTP contract the frontends consume. A breaking API change and the frontend changes that adopt it should land in the same pull request, with a changeset for every unit involved. That is what the monorepo is for.

Units that only work together are also deployed together. When a release publishes a new API major alongside EHR or Portal versions, Release dispatches one Deploy run for the API with the others as `with-units`. That run builds every unit from the same commit, deploys all of them, runs the end-to-end suite once the batch is live, and rolls all of them back if it fails, on staging and again in production. Deployed one at a time, each unit would be tested against the old version of the others and roll back. To redeploy a batch by hand, run Deploy for the API's tag with `with-units` set to `ehr portal`.

---

## Day-to-day development

### 1. Make your changes

Work on a feature branch. CI runs one job per unit ([`ci.yml`](../.github/workflows/ci.yml)). On pull requests, one planning job uses Nx to identify the changed workspaces and their dependents. A portal-only change runs verification in the `portal` job. The other unit jobs report success without checking out the repo or installing dependencies.

### 2. Add a changeset

For any user-facing change:

```bash
npm run changeset
```

- Select only the workspaces you changed. Do not select their dependents; a design-system change bumps `ehr` and `portal` automatically.
- Choose patch, minor, or major.
- Write a short, user-facing summary. It becomes the changelog entry and the GitHub Release notes.
- Commit the generated `.changeset/*.md` file with your pull request.

Skip the changeset only for internal work with no release note, such as CI tweaks, comments, or tests.

To preview what would ship, run `npm run release:notes`.

### 3. Open a pull request

CODEOWNERS requests review from the owning team of every area you touched. The unit jobs and the aggregate **All units passed** check must all be green. Design-system PRs also receive two Chromatic visual reviews, one for [Storybook](../.github/workflows/chromatic.yml) and one for the [Vitest visual suite](../.github/workflows/ci.yml). PRs that affect `portal-mobile` (directly, or through `design-system-native`, `api-client` or `types`) receive a third, for the React Native Storybook on Android ([`chromatic-native.yml`](../.github/workflows/chromatic-native.yml)). Every PR also reports the EHR and Portal Storybook reviews (`UI Tests: CareConnect - EHR`, `UI Review: CareConnect - EHR` and the same two for `CareConnect - Portal`); they capture stories when the PR affects that app, including through the design system, and publish a skipped build otherwise. All eight Storybook and Vitest checks, **All units passed** and **No do-not-merge label** are required on `main`. Their checks are named after each Chromatic project, for example `UI Tests: careconnect` and `UI Tests: CareConnect – Vitest`.

### 4. Merge to `main`

The release train handles the rest.

---

## The release train

[`release.yml`](../.github/workflows/release.yml) runs on every push to `main`:

```
push to main
  │
  ├─ pending changesets?  ──yes──▶  open / refresh the "Version Packages" PR
  │                                 (changeset version: bumps only the packages
  │                                  with changes, writes their CHANGELOGs)
  │                                          │
  │                                    merge (auto-merge when its CI is green,
  │                                     if AUTO_MERGE_VERSION_PR=true)
  │                                          │
  └─ no pending changesets ────────▶  changeset publish
                                       • git tag @careconnect/<pkg>@<version>
                                         for every package whose version is untagged
                                       • GitHub Release for each *release unit* tagged
                                         (notes = its CHANGELOG section)
                                       • dispatch deploy.yml once per deployable
                                         unit that was tagged
```

Only packages with changes receive a new version, tag, release, and deploy. A portal-only PR produces a portal-only Version Packages PR, a `@careconnect/portal@x.y.z` tag and release, and a single `Deploy portal` run. The API is never restarted.

**Chromatic on version releases.** Storybook and Vitest captures are skipped on `changeset-release/main` pull requests when `scripts/web-version-only-release.mjs` verifies that the diff contains workspace version bumps, their changelogs, deleted changeset notes, and optionally matching workspace versions in the lockfile. On `main`, the same skip applies when the verified push only bumps API, EHR, or Portal versions. Storybook uses fixed app version fixtures. Other changes, including a web design-system version bump, use the normal build path on `main`. Merge-queue refs still run normally. Chromatic posts passing skip statuses for required checks. React Native uses the Android Storybook target’s inputs to decide whether to compile an APK. A verified version-only diff skips Android on the generated PR and on main or merge-queue runs when both native versions stay the same.

**Cadence.** There is one Version Packages PR for the whole repository, so every pending change rides together when it merges. With auto-merge enabled, this amounts to continuous delivery per unit: each merged PR reaches production on its own within one train cycle, independently of the others. A team that needs to hold a release holds its own PR by not merging to `main` yet, rather than holding the train.

### Deploy pipeline (per unit)

[`deploy.yml`](../.github/workflows/deploy.yml) runs once per unit and ref (for example, `Deploy portal @ @careconnect/portal@1.3.0`), so the Actions history doubles as a per-team deploy log. It calls [`deploy-environment.yml`](../.github/workflows/deploy-environment.yml) for each environment in turn:

1. **Staging.** Check out the tag and run Chromatic Doctor against the Playwright workspace before changing the VM. Doctor checks the configuration and Git history and checks the project ID against the CI token when available. Failed checks stop the deploy. Warnings, including a token mismatch, appear in the step log. Then build and upload the unit's artifact, deploy it, and run the full [Playwright suite](../apps/playwright-e2e/README.md) against staging. A ref older than the suite uses the copy from the workflow ref. The suite's browser snapshots go to Chromatic for visual review.
2. **The gate.** If any test fails (after one retry), that unit is rolled back on staging, production is never touched, and the run ends red with a summary of what to do next. Someone has to act: fix the regression and release again, or re-run the workflow if the failure was environmental.
3. **Visual review.** If the suite passes, the **Visual review** job holds production until every visual change in the staging run's Chromatic build has been accepted. It polls the build's **UI Tests** commit status ([`scripts/wait-for-chromatic-review.sh`](../scripts/wait-for-chromatic-review.sh)) on a GitHub-hosted runner, so the self-hosted deploy runner stays free.
   - **Unchanged or accepted:** production deploys at once.
   - **Denied, or the build broke:** the release stops.
   - **No decision within an hour:** the job fails, and staging stays a release ahead. Review the build, then **Re-run failed jobs** on the deploy run to continue to production.
4. **Production.** Check out the commit that actually ran on staging. When the build input digests match, download the staged tarball by its immutable Actions artifact ID and verify its SHA-256 before connecting to the production VM. Install only the Playwright workspace for the smoke tests. The production artifact remains available under its usual name for redeploys. If the build inputs differ or the ref predates promotion, rebuild from the staged commit with the production config. A missing or mismatched tarball on the promotion path stops the deploy before the VM changes. Both paths run the read-only `@smoke` tests and roll back on failure.

**Why visual changes gate production.** Pull requests review components in Storybook. The staging snapshots are the assembled app with real data, which is where an integration regression shows. Staging builds go to one branch per unit in the end-to-end Chromatic project (`staging-api`, `staging-ehr`, `staging-portal`) and are not auto-accepted. A build compares against that unit's last accepted staging build, so a change stays visible until someone decides on it.

- **Why one branch per unit:** Chromatic supersedes a build when a newer one arrives on its branch, and a superseded build can no longer be reviewed. With a shared branch, a second unit's deploy would strand the first unit's Visual review on a build nobody can accept. A unit's own deploys run one at a time, so its builds never overlap.

- **Several units at once:** each unit deployed from the same release has its own build on its own branch, and each is reviewed on its own. A change that shows on every page (a design-system release, for example) appears in each unit's next build and is accepted in each.
- **Data changes:** people using the shared demo accounts on staging can change a page without any UI change. Accept those like any other change.
- **Chromatic outages:** an outage, or a failed upload, holds the release rather than letting it through unreviewed. Re-run the deploy once Chromatic is back.
- **Re-running a deploy:** when the unit's last staging build is for the same commit and already accepted, Chromatic skips the upload as a rebuild, and Visual review passes without a new build.

Every production deploy follows a green staging run of the same commit. The visual review job enforces the staging approval before production starts.

Deploys of the same unit are serialized; different units deploy in parallel.

When an environment's job finishes with success or failure, `deploy.yml` dispatches [`staging-status.yml`](../.github/workflows/staging-status.yml) or [`production-status.yml`](../.github/workflows/production-status.yml), which passes or fails with that result. GitHub's status badges are per workflow, and one Deploy run covers both environments, so these two workflows exist to give the README a live badge for each environment. A skipped or cancelled environment does not report, so its badge keeps the last real result.

To redeploy any tag or commit by hand, for example to re-ship a known-good API after a rollback, use **Actions → Deploy → Run workflow**. You can limit the run to staging.

---

## One-time setup (GitHub)

The train degrades gracefully when a piece is missing, but this is the intended configuration.

### Allow Actions to open pull requests

Turn on **Settings → Actions → General → Workflow permissions → "Allow GitHub Actions to create and approve pull requests"**. Without it, `release.yml` fails at "Creating pull request" with *GitHub Actions is not permitted to create or approve pull requests*. The setting is off by default on new repositories.

### Branch protection on `main`

- Require the **All units passed** status check from `ci.yml`.
- Require the **No do-not-merge label** status check from `merge-guard.yml`. It fails while a PR has the `do not merge` label, which marks recorded demo PRs that must never merge.
- Require review from Code Owners.
- Disallow direct pushes, force pushes, and branch deletion.
- To let the Version Packages PR merge itself, configure the release app, enable **Allow auto-merge**, and set the repository variable `AUTO_MERGE_VERSION_PR=true`. Auto-merge waits for the required checks.

### A GitHub App for the release bot (recommended)

GitHub holds pull-request workflows created or updated by the built-in `GITHUB_TOKEN` until a maintainer approves the runs. A GitHub App lets the version PR checks start automatically. Install a private app on this repository only, with *Contents: write* and *Pull requests: write* permissions and webhooks disabled. Store the credentials as Actions secrets. Add the private key first so the workflow sees a complete configuration when the app ID is set.

| Secret | Value |
|---|---|
| `RELEASE_BOT_APP_ID` | The app ID |
| `RELEASE_BOT_PRIVATE_KEY` | The app's private key, in PEM format |

Without these, `release.yml` still works with `GITHUB_TOKEN`, but CI on the Version Packages PR (authored by `github-actions[bot]`) lands in the **action required** state and must be approved by hand before the PR can merge, either from the run's page or with `gh api -X POST repos/<owner>/<repo>/actions/runs/<run-id>/approve`.

### Delivery timing

The December 10 Nx and Chromatic release took about 49 minutes from the 4:18 p.m. CST start to the final production status at 5:07 p.m. The previous pipeline spent most of that time in these portions of the release.

| Where time went | Observed duration | Change |
|---|---:|---|
| Feature PR Android APK and capture | 10m 42s to build, 1m 16s to publish and capture | Select by native build inputs and restore Gradle dependencies on builds that still need an APK |
| Version-only PR Android APK and capture | 13m 22s to build, 1m 26s to publish and capture | Skip when the verified release diff leaves the mobile app and native library versions unchanged |
| Tag and GitHub Release workflow | About 44s through deploy dispatch | Keep independent Changesets versions and release tags |
| Staging through production for three units | About 14m 20s after dispatch | One LAN runner performed all six deployment jobs. Production rebuilt each unit after staging passed |

The [feature PR](https://github.com/chromaui-demo/careconnect/pull/52), [version PR](https://github.com/chromaui-demo/careconnect/pull/34), and [release workflow](https://github.com/chromaui-demo/careconnect/actions/runs/48666803799) are the timing references. The new timings still need a hosted run.

For the next iteration, enable the release GitHub App and version-PR auto-merge so automation can start and merge a green version PR. Keep the required checks and treat a genuinely changed visual baseline as a review decision.

Production now promotes the staging tarball by digest when the build inputs match. The profile covers the toolchain and hashes the frontend build environment, including deployment mode, base paths and dotenv files. Profiles omit credentials used only at runtime. Hosted packaging uses public build settings. The LAN job checks its build profile and verifies the tarball digest before deploy. For production it prefers the exact staged tarball, then compatible hosted packaging, and builds on the LAN only when no compatible tarball is available.

Keep shared staging writes serialized. The suite books visits and changes demo records, so parallelizing the current per-unit suites against one database could make the gate flaky. Independent preview environments or seeded, isolated test data would let integration suites run in parallel. Production should keep a short smoke check for each shipped unit and the existing rollback path.

### A self-hosted runner on the LAN

The VMs sit on a private network behind a Cloudflare tunnel. SSH deploy and rollback run on a repository-scoped runner labelled `careconnect-lan`. Packaging runs on GitHub-hosted runners when the public build inputs are configured. The staging server, full Playwright suite and any rollback share one queued lock across all units. The visual review wait sits outside that lock. Install it on any always-on LAN host:

```bash
deploy/setup-runner.sh --config deploy/<environment>.env
```

`VM_USER` in the config is only the admin account that installs the runner; it needs passwordless `sudo`. The runner itself runs as its own system user (`gha-careconnect` by default): no password, no login shell, not in any admin group. Jobs therefore never have `sudo`, so the script also installs Playwright's Chromium system libraries on the host once, and the deploy job installs the browser without `--with-deps`. The host needs `git`, `curl`, `rsync`, `tar`, `unzip` and Node.js. Minting the registration token needs admin on the repository through the GitHub CLI; otherwise pass a token from **Settings → Actions → Runners** as `RUNNER_TOKEN`. Set `RUNNER_REPO`, `RUNNER_LABELS` and `RUNNER_USER` to install another repository's runner on the same host.

This repository is public, so its self-hosted runner is guarded in three ways. Keep all three:

- **Trusted triggers only.** The deploy workflow runs on dispatch from `main` and from the release workflow, never on `pull_request`. Don't add `self-hosted` to any job that runs on pull requests.
- **Approval for outside contributors.** Workflows from pull requests by anyone outside the repository's collaborators wait for a maintainer's approval (**Settings → Actions → General**). Before approving, check the PR for changes under `.github/`: a fork can edit a workflow to target this runner.
- **Secrets only in environments.** Deploy keys live in the `staging` and `production` environments, which only `main` can deploy from.

### Environments: `staging` and `production`

Create both under **Settings → Environments**. The staging end-to-end suite is the production approval, so `production` needs **no** required reviewers (remove any it has, or every release waits for a click); restrict deployments to tags or `main` as you see fit. Each environment carries its own values:

| Kind | Name | Value |
|---|---|---|
| Secret | `DEPLOY_CONFIG` | The full contents of that environment's `careconnect.env` (based on [`deploy/careconnect.env.example`](../deploy/careconnect.env.example)): `DEPLOY_MODE`, `DOMAIN`, ports, and the SSH target `VM_USER`, `VM_HOST`, `VM_PORT` |
| Secret | `DEPLOY_SSH_KEY` | The private key for `VM_USER@VM_HOST`. That user needs passwordless `sudo` for `deploy-artifact.sh` and `rollback.sh` |
| Variable | `DEPLOY_KNOWN_HOSTS` | Optional but recommended: the VM's `known_hosts` line. Without it, the host key is trusted on first use |
| Variable | `EHR_URL`, `PORTAL_URL` | The public URLs the end-to-end tests hit. Required on `staging`: without them the gate fails rather than letting an untested release through. On `production`, unset means the smoke run is skipped |
| Secret | `E2E_PASSWORD` | Optional: the seeded demo password, if the environment does not use the default |

The VM itself is prepared once with the installer (see [deploy/DEPLOYMENT.md](../deploy/DEPLOYMENT.md)). After that, only artifacts are shipped to it.

### Hosted packaging and staging verification

The API packages on a hosted runner using runtime-only deployment configuration. To enable hosted frontend packaging, set the repository variables `STAGING_BUILD_MODE` and `PRODUCTION_BUILD_MODE` to the corresponding environment's public `DEPLOY_MODE`. Set `STAGING_EHR_BASE_PATH`, `STAGING_PORTAL_BASE_PATH`, `PRODUCTION_EHR_BASE_PATH`, and `PRODUCTION_PORTAL_BASE_PATH` where the deployment uses non-default paths. The hosted job receives no SSH key or private deployment config. The LAN job uses the exact Node version selected for the hosted package and still checks the full build profile, including npm. A missing or mismatched profile uses the LAN build.

Run **Check hosted staging access** from `main` to verify sign-in and the published applications with the read-only smoke suite and run Chromatic Doctor. Then set the repository variable `STAGING_TEST_RUNNER=hosted`. The next staging deployment runs the full suite and uploads its Chromatic captures from GitHub-hosted runners. A failed suite holds production and queues rollback on the LAN. Playwright report uploads time out after two minutes. The actual test result still gates deployment if the report cannot be uploaded. Use **Re-run all jobs** after an unsuccessful deployment or test so that verification targets a freshly deployed artifact. If only the visual review timed out, finish the review and rerun the failed gate.

### Delivery evidence and the GitHub deployment list

The **Delivery evidence** status links to a JSON artifact for the exact PR head. It lists the checks by release unit, skip reasons, the evidence URLs and who is expected to act. GitHub checks and Chromatic remain the merge gates. A release links back to the PRs that introduced the changesets consumed by the version PR. Each deployment run publishes a JSON artifact with its final digest, verification or smoke result, Chromatic build link, and runner timing when GitHub supplies the timestamps.

GitHub's default deployment status can mark a sibling staging deployment inactive because all units share the `staging` environment. The workflow publishes its own deployment records with automatic inactivation disabled and carries the release unit in each record. GitHub still applies environment access rules to the SSH and verification jobs.

### Chromatic

Chromatic keeps each test framework's builds in a project of its own, so the repository has one project per framework, each linked to this repository and each with its own token named after the framework:

| Name | Kind | Notes |
| --- | --- | --- |
| `CHROMATIC_PROJECT_TOKEN` | repository secret | Token of the Storybook project. |
| `CHROMATIC_VITEST_PROJECT_TOKEN` | repository secret | Token of the Vitest project. When adding it in Chromatic, choose this repository a second time and give the project a distinct name. |
| `CHROMATIC_REACT_NATIVE_PROJECT_TOKEN` | repository secret | Token of the React Native project ([`apps/portal-mobile`](../apps/portal-mobile/README.md#chromatic)); Chromatic must enable React Native on it. |
| `CHROMATIC_PLAYWRIGHT_PROJECT_TOKEN` | repository secret | Token of the Playwright project that the staging deploys upload to ([`apps/playwright-e2e`](../apps/playwright-e2e/README.md)). Choose this repository a third time, with another distinct name. |

A future suite in another framework gets its own project and token on the same pattern, for example `CHROMATIC_CYPRESS_PROJECT_TOKEN`. Mixing frameworks in one project would compare unrelated snapshots against each other's baselines.

Each job skips until its secret is set. UI Review for a project only works once that project has a build on `main`: on the PR that first adds a project, its UI Review check stays pending, and the build after the merge sets the baseline. See [packages/design-system/CONTRIBUTING.md](../packages/design-system/CONTRIBUTING.md).

---

## Manual fallbacks

Everything the train does can be done by hand from an up-to-date checkout of `main`.

```bash
# Consume pending changesets: bump versions, write CHANGELOGs
npm run version-packages
git add -A && git commit -m "Version packages"
git push origin main            # or open a PR if branch protection requires it

# Tag every untagged package version, push tags, create GitHub Releases
# for the release units (needs push access and an authenticated gh CLI)
npm run release:publish
#   = npm run release:tag      (changeset publish → git tags)
#   + git push origin --tags
#   + npm run release:github   (node scripts/github-releases.mjs)

# Deploy one unit's tag through staging → production
gh workflow run deploy.yml -f unit=portal -f ref=@careconnect/portal@1.3.0
```

`scripts/github-releases.mjs` is idempotent. It creates only the releases that are missing, so it is safe to re-run.

---

## Hotfixes

1. Branch from `main`.
2. Fix the issue in the affected unit and add a **patch** changeset for that unit.
3. Merge. The train releases and deploys only that unit.
4. The hotfix goes through the staging gate like any other release. If staging itself is down, the break-glass path is a laptop deploy, `./deploy/remote-install.sh --unit <unit> --config deploy/<environment>.env`, which bypasses CI and the gate entirely.

To roll a unit back on a VM without redeploying, run `sudo deploy/rollback.sh <unit>` on the VM, or `deploy/remote-rollback.sh --config deploy/<environment>.env <unit>` from a laptop. To roll forward to a known-good version, run **Deploy** with that tag.

---

## Conventional Commits (recommended)

Commit message format is not enforced, but following this convention helps reviewers pick the right changeset bump:

| Prefix | Typical bump |
|--------|----------------|
| `feat:` | Minor |
| `fix:` | Patch |
| `docs:`, `chore:`, `ci:` | Patch, or no changeset |
| `feat!:` or a `BREAKING CHANGE:` footer | Major |

Scope by unit where it helps: `fix(portal): …`, `feat(api): …`.

---

## Files reference

| File | Purpose |
|------|---------|
| [`.changeset/config.json`](../.changeset/config.json) | Independent versioning; private packages are versioned and tagged; dependents are always patch-bumped; playwright-e2e are ignored |
| [`scripts/release-units.mjs`](../scripts/release-units.mjs) | The release units with their teams and kinds; used by the release tooling |
| [`scripts/github-releases.mjs`](../scripts/github-releases.mjs) | Creates a GitHub Release for each tagged release unit from its CHANGELOG section; idempotent |
| [`scripts/release-publish.sh`](../scripts/release-publish.sh) | Manual fallback: tag, push tags, and create releases |
| [`scripts/wait-for-chromatic-review.sh`](../scripts/wait-for-chromatic-review.sh) | Holds a deploy until the staging run's Chromatic build is reviewed; used by `deploy.yml`'s Visual review job |
| [`.github/CODEOWNERS`](../.github/CODEOWNERS) | Review ownership per unit and shared package |
| [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) | One typecheck, test, and build job per unit, `--affected` on PRs, plus the aggregate required check |
| [`.github/workflows/release.yml`](../.github/workflows/release.yml) | Version Packages PR, then tags, GitHub Releases, and deploy dispatch |
| [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) | One unit, staging then production, promoted automatically when the staging end-to-end gate passes; also used for manual redeploys |
| [`.github/workflows/staging-status.yml`](../.github/workflows/staging-status.yml) · [`production-status.yml`](../.github/workflows/production-status.yml) | Mirror the latest deploy result for each environment, for the README status badges |
| [`.github/workflows/deploy-environment.yml`](../.github/workflows/deploy-environment.yml) | Reusable workflow: build, ship, run the end-to-end tests (and upload them to Chromatic on staging), and roll back on failure for one environment |
| [`apps/playwright-e2e`](../apps/playwright-e2e/README.md) | The Playwright end-to-end suite: the staging gate, and the `@smoke` subset run on production |
| [`.github/workflows/chromatic.yml`](../.github/workflows/chromatic.yml) | Visual review for Storybook on every PR. The baseline is auto-accepted on `main`. CI publishes the separate Vitest project. |
| [`deploy/package-artifact.sh`](../deploy/package-artifact.sh) | Builds and packages one unit as `careconnect-<unit>-<version>-<sha>.tar.gz` |
| [`deploy/deploy-artifact.sh`](../deploy/deploy-artifact.sh) · [`rollback.sh`](../deploy/rollback.sh) | On-VM deploy and rollback of one unit |
| [`deploy/remote-deploy.sh`](../deploy/remote-deploy.sh) · [`remote-rollback.sh`](../deploy/remote-rollback.sh) · [`fetch-ci-artifact.sh`](../deploy/fetch-ci-artifact.sh) | Laptop- and CI-side wrappers |
| `apps/*/CHANGELOG.md`, `packages/*/CHANGELOG.md` | Written by Changesets; the release-unit changelogs feed the GitHub Release notes |
| [`CHANGELOG.md`](../CHANGELOG.md) | Index of the per-unit changelogs plus the frozen pre-monorepo history; not updated per release |

---

## Alternatives considered

**Publishing the design system to a registry and pinning it in the apps.** This would give the frontend teams full control over when they adopt a component change, at the cost of losing atomic cross-cutting changes, needing registry authentication in CI, and letting the two apps drift onto different component versions. It is worth revisiting if the design system gains consumers outside this repository, and the package is already shaped for it (`exports`, `files`, `sideEffects`). To switch, set `private: false`, choose a registry, and change the apps' dependency ranges from `*` to a semver range.

**Separate repositories per team.** This is how teams achieved independence before path-filtered CI, CODEOWNERS, and independent-versioning tooling made it unnecessary. It would lose shared-type safety between the API and its clients and turn every contract change into a multi-repository exercise.

**A single version for everything.** This was the previous setup, using a Changesets `fixed` group. It was simple, but every release was everyone's release, and every deploy restarted the API.
