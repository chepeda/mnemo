# Development guide

[Project overview](../README.md) | [System architecture](ARCHITECTURE.md) | [Testing and quality assurance](TESTING.md)

**Technical baseline:** Mnemo v1.0.1 (`8035534a6e938a66bdf37b094d76f708a37310bc`). This guide covers trusted local development and preparation for the planned portfolio demonstration. It does not describe an existing production deployment. The documentation was prepared after the frozen application tag.

## 1. Development environment

Mnemo consists of two sibling npm projects, `mnemo_app/` and `mnemo_server/`, each with its own package manifest and lockfile. Keep this arrangement: several frontend regression scripts reference the backend source by relative path. There is no root npm workspace in the baseline.

| Tool or dependency | Baseline or recommendation |
|---|---|
| Node.js | 24 LTS, at least 24.3.0 within the 24.x line, recommended |
| npm and Git | Required for installation and version control |
| Editor | Visual Studio Code or another TypeScript-capable editor |
| Expo / Expo Router | 57.0.24 / 57.0.22 |
| React / React Native | 19.2.3 / 0.86.3 |
| TypeScript | 6.0.3 |
| Express / OpenAI SDK | 5.2.1 / 7.20.0 |
| Browser | A modern browser for web development |
| Native testing | SDK-compatible Expo Go or an appropriate development build; optional emulator or simulator |

The dependency versions above are resolved versions from the committed lockfiles, not recommendations to upgrade. React Native declares Node support as `^20.19.4 || ^22.13.0 || ^24.3.0 || >= 25.0.0`, while the server's OpenAI SDK requires Node 22 or newer. The recommended Node 24 baseline satisfies both declared requirements. There is no project-level `.nvmrc` or `engines` field pinning a shared runtime. Record the actual Node and npm versions used when reporting issues.

The documented regression rerun used Node 22.16.0 with experimental TypeScript type stripping and globally available TypeScript 5.8.3. This is distinct from a clean installation using the locked compiler version. Node 24 and the complete locked dependency installation have not been verified in that documentation environment.

Check the local tools before installing:

```bash
node --version
npm --version
git --version
```

The examples use Git Bash on Windows or a POSIX-compatible shell on macOS or Linux. Windows paths in Git Bash use forms such as `/c/mnemo`; adjust to the actual repository location. Native iOS simulator development requires macOS and the appropriate Apple tooling. Web development does not require an Android or iOS emulator. A global Expo CLI installation is not required.

## 2. Obtain and install the project

For a new local checkout:

```bash
git clone https://github.com/chepeda/mnemo.git
cd mnemo
```

Access to the repository is required while it remains private. Choose the intended revision before installing. For ongoing development on the existing `develop` branch:

```bash
git switch develop
git status --short
git pull --ff-only origin develop
```

Run the pull only with a clean working tree and after checking that the remote and branch are correct. To reproduce the frozen application instead, use a separate checkout or a separate worktree. For example, from a clone containing the release tag:

```bash
git worktree add --detach ../mnemo-v1.0.1 v1.0.1
```

The detached worktree contains the tagged application, not the later documentation. Do not make development commits on the detached release checkout. Local dependencies and environment files need to be prepared independently for that worktree.

From the root of the chosen checkout:

```bash
cd mnemo_server
npm ci
cd ../mnemo_app
npm ci
cd ..
```

`npm ci` installs from the committed lockfile and replaces an existing `node_modules/` directory. It is the preferred reproducible installation method. Do not delete or regenerate a lockfile merely to suppress a dependency error. If a manifest and lockfile disagree, investigate the discrepancy and use a deliberate dependency-update commit. The baseline uses npm, not Bun or Yarn.

For intentional Expo-related dependency changes, consult the instructions in [AGENTS.md](../mnemo_app/AGENTS.md) and the matching [Expo SDK documentation](https://docs.expo.dev/versions/v57.0.0/). Use `npx expo install <package>` to resolve SDK-compatible packages where appropriate. Review changes to the manifest and lockfile together. Do not run automated dependency fixes or major upgrades on the frozen checkout.

## 3. Configure local environments

### 3.1 Backend configuration

Create `mnemo_server/.env` with the following example content:

```dotenv
OPENAI_API_KEY=your_openai_api_key
PORT=3001
```

Replace the placeholder locally with a valid credential. The server calls `dotenv.config()` and expects the `.env` file in its working directory. Start it from `mnemo_server/`. A non-empty key is mandatory at startup, even for local templates and health requests; the startup check alone does not authenticate the credential. The port defaults to 3001. Model availability, credentials and actual API access must be verified separately if live generation is needed. See [BACKEND.md](BACKEND.md) for the request contracts and limits.

### 3.2 Frontend configuration

Create `mnemo_app/.env.local`:

```dotenv
EXPO_PUBLIC_API_URL=http://localhost:3001
```

The same URL is the fallback in [`mnemonicApi.ts`](../mnemo_app/src/services/mnemonicApi.ts). Use a base URL without a trailing slash or `/api` suffix because the adapter appends the route path. If both `.env` and `.env.local` exist in the frontend, inspect them for conflicting values and keep a single unambiguous local setting. A stale exported shell variable can also affect the effective build configuration. Stop and restart Expo after changing the URL; clear the Metro cache if necessary.

| Client environment | Example API base URL |
|---|---|
| Browser on the development computer | `http://localhost:3001` |
| Physical phone on the same trusted network | `http://192.168.1.100:3001` (substitute the computer's actual address) |
| Standard Android Studio emulator | `http://10.0.2.2:3001` |
| iOS simulator on the development Mac | `http://localhost:3001` |
| Future hosted demonstration | A reachable HTTPS API origin, if a backend is provided |

These are examples, not detected local addresses. `localhost` always refers to the machine or environment making the request. Do not place `OPENAI_API_KEY` or other secrets in the frontend or in any `EXPO_PUBLIC_` variable. Such variables are intended for public client configuration and may be included in distributed bundles.

The root [`.gitignore`](../.gitignore) excludes `.env` and `.env.*` except `.env.example`, dependency directories, generated exports, logs, local archives and several private key formats. Ignore rules are not a guarantee against disclosure of previously tracked content. The baseline does not contain an `.env.example` file. A sanitised template may be added in Phase E without real credentials.

To confirm the intended files are ignored, run from the repository root:

```bash
git check-ignore -v mnemo_server/.env mnemo_app/.env.local
git status --short
```

Do not include secrets in screenshots, diagnostic output, issue reports or commits. If a key is exposed, revoke or rotate it through the provider and assess the affected history; deleting the file in a later commit is insufficient.

## 4. Run the application locally

Use two terminals, initially located at the repository root. In terminal A:

```bash
cd mnemo_server
node index.js
```

The backend does not currently define an npm `start` script. Leave the process running. In another terminal or a browser, verify:

```bash
curl -f http://localhost:3001/api/health
curl -f http://localhost:3001/api/lists/zeroToHundred/template
```

The first response includes `ok: true` and the supported list subtype names. The second contains the regular numerical list template. Neither handler calls OpenAI. They demonstrate local HTTP reachability and template availability, not the validity of the API key or model access. A request to `/` is not a health check and can return `Cannot GET /` even when the server is working.

In terminal B:

```bash
cd mnemo_app
npm start
```

Use the Expo menu to select the web or native target, or start a particular platform with `npm run web`, `npm run android` or `npm run ios` from `mnemo_app/`. Stop a running development process with Ctrl+C before replacing it. Source edits are normally reflected by the development server; changes to environment variables, dependencies or native configuration may require a restart or rebuild.

The Expo development server typically uses port 8081. It serves the application bundle and development resources; the Express server uses port 3001 by default and serves API requests. The two processes and addresses are independent. A different Metro port chosen because 8081 is occupied does not require changing the backend port.

### 4.1 Native devices and network access

A physical phone must be able to reach both processes. On Windows use `ipconfig` to identify the active network adapter's IPv4 address, not a disconnected or virtual adapter. Configure the frontend API URL with that address and the server port. Confirm the phone can open `http://<computer-ip>:3001/api/health` in its browser before testing regular lists in the app. Use a trusted local network and appropriately scoped firewall rules; do not disable the firewall or forward the backend port to the public internet. Client isolation, VPNs, firewall policy and restrictive networks may prevent access even if devices share a Wi-Fi name.

An Expo tunnel can make the development bundle reachable but does not automatically tunnel the separately running Express API. An incompatible Expo Go version or a missing native module may require an SDK-compatible client or a development build. Check the installed SDK and current official compatibility instructions rather than upgrading the project just to open Expo Go. No EAS build profile or native project directory is tracked in v1.0.1.

### 4.2 Development without live AI

The local Major System, settings and previously saved regular lists do not require a live AI request. New regular list templates still require the backend. The current backend startup requirement means a key must be configured to run the server, even if only its non-AI routes are used. The automated regression suite does not need a real key or a running server. Do not use unbounded live generation as a routine smoke test; use a small, intentional request only when actual model integration needs verification and costs are understood.

## 5. Commands and verification workflow

| Command | Working directory | Purpose |
|---|---|---|
| `npm ci` | Either package | Reproducible dependency installation |
| `node index.js` | `mnemo_server/` | Start Express |
| `npm start` | `mnemo_app/` | Start Expo development server |
| `npm run web` | `mnemo_app/` | Start browser development |
| `npm run android` / `npm run ios` | `mnemo_app/` | Start native development target |
| `npx expo start --clear` | `mnemo_app/` | Restart Expo with cleared Metro cache |
| `npm test` | `mnemo_app/` | Combined regression suite |
| `npm run test:frontend` | `mnemo_app/` | Frontend group |
| `npm run test:backend` | `mnemo_app/` | Backend group |
| `node test-api-routes.mjs` | `mnemo_server/` | Standalone mocked route check |
| `npx --no-install tsc --noEmit` | `mnemo_app/` | Separate project-wide type check |
| `npm run lint` | `mnemo_app/` | Existing Expo lint command |
| `npx expo export --platform web` | `mnemo_app/` | Static web export |

The backend's own `npm test` script is a placeholder that returns an error; use the frontend runner for combined or backend-only checks. The Expo lint command exists but the baseline has no dedicated checked-in ESLint configuration or explicit ESLint dependency. Establish and review any required lint tooling separately before treating lint as a reproducible release gate. Some Expo tooling may offer to install packages or create configuration; review such changes rather than accepting them blindly.

After application changes, install dependencies if necessary and run from `mnemo_app/`:

```bash
npm test
npx --no-install tsc --noEmit
```

On Node 22.16.0, use this command for the regression suite instead:

```bash
NODE_OPTIONS=--experimental-strip-types npm test
```

In PowerShell, the equivalent for the current terminal session is `$env:NODE_OPTIONS = '--experimental-strip-types'` followed by `npm test`; restore the prior value afterwards. This is a runtime compatibility workaround, not a change to the application. The central runner inherits the environment for child processes. Review the per-script logs printed by the runner if any check fails.

The documented v1.0.1 result is 66 passing scripts, zero failures and one intentional skip. This counts scripts, not assertions or coverage. The TypeScript check must run independently, using installed project dependencies. Perform appropriate manual browser and native checks as well. See [TESTING.md](TESTING.md) for the test inventory, known runtime dependency, coverage limitations and planned demo acceptance criteria.

**Do not run `npm run reset-project`.** The inherited Expo script can move or recursively delete `src/` and `scripts/` and replace the application routes with a blank starter. Historical `apply-*.cjs` scripts are not a general maintenance or installation procedure either. Review their purpose and intended revision before any use.

## 6. Working on features

Use the subsystem documents before changing the corresponding implementation. Keep changes small, testable and consistent across the application layers.

| Change | Review together |
|---|---|
| New regular learning list type | Frontend types, drawer tree, list metadata, translations, server list definitions, batching, generation and tests |
| New mnemonic category | Frontend category selection, type contracts, server category resolution, instructions and tests |
| New interface language | Translation keys, scientific metadata, language settings, server language instructions and tests |
| New Major language combination | Assignment profiles, phonetic resources, catalogue identity, initialisation, collisions, restoration and tests |
| Storage change | Existing keys and stored formats, migration, write ordering, data preservation and tests |
| Layout or theme change | Shared palette, typography, responsive components, keyboard behaviour and platform-specific checks |
| API change | Server handler, client adapter, typed contracts, error handling, validation and mocked integration tests |

References: [FRONTEND.md](FRONTEND.md), [BACKEND.md](BACKEND.md), [DATA_MODEL.md](DATA_MODEL.md) and [MAJOR_SYSTEM.md](MAJOR_SYSTEM.md). Further categories, learning list types and independent catalogues for each supported language combination are planned extensions, not merely configuration switches already implemented in this baseline.

Keep route files within `src/app/` and reusable logic outside the route tree. Follow the existing TypeScript strict configuration in [`tsconfig.json`](../mnemo_app/tsconfig.json). Prefer the shared theme and localisation facilities rather than hard-coded colours or interface strings. Review both language variants when changing visible text. Test layout on a narrow browser as well as a native device: they do not necessarily follow identical layout branches.

Preserve personal data during experiments. Use synthetic learning lists, a separate browser profile or a dedicated development installation. Changing a historical storage key is a migration task, not a cosmetic rename. Browser origins and native application identities may have distinct storage contexts. Clearing browser data, restoring a Major block or uninstalling a native app can remove personal entries; do not use these as the first troubleshooting step.

## 7. Git workflow and release discipline

The existing project convention uses `master` for stable milestones and `develop` for ongoing development and documentation. The v1.0.1 tag identifies the frozen source. This is a working convention, not a claim that branch protection or automated release policies are already configured.

Before starting a change, inspect the working tree and branches:

```bash
git status
git branch -vv
git log -5 --oneline --decorate
```

A new feature can be developed on a short-lived branch from a clean, updated `develop` branch, for example:

```bash
git switch develop
git pull --ff-only origin develop
git switch -c feature/example-change
```

Choose a descriptive branch name. Review, test and stage specific changed files. The following illustrates a documentation-only commit once `docs/DEVELOPMENT.md` exists in the working tree:

```bash
git add -- docs/DEVELOPMENT.md
git diff --cached --check
git diff --cached --stat
git diff --cached
git commit -m "docs: document local development workflow"
```

This example is not a requirement to commit the document separately during Phase D. The current documentation batch is intended to be reviewed and integrated together. Push only the intended branch after reviewing the staged contents. For a feature branch, use `git push -u origin feature/example-change` and review a pull request targeting `develop`. A documentation commit directly on `develop` may be pushed with `git push origin develop`. Do not force-push a shared branch or move a published milestone tag to incorporate documentation.

To check the frozen release reference:

```bash
git rev-parse "v1.0.1^{commit}"
git status --short
```

The expected release commit is `8035534a6e938a66bdf37b094d76f708a37310bc`. Updating `develop` does not require moving that tag or changing the application version. Stable branch promotion and new tags should follow a deliberate milestone review. Backups should be stored separately from the working tree, with verification of both their integrity and ability to restore. They may contain private source history; do not publish archives or personal data as portfolio assets.

## 8. Prepare a web export (Phase E)

The frozen [`app.json`](../mnemo_app/app.json) sets `expo.web.output` to `static`. The intended local export command, after dependency installation and configuration, is:

```bash
cd mnemo_app
npx expo export --platform web
```

The expected output is `mnemo_app/dist/`, which is ignored by Git. This is a build preparation step, not a deployment command. The output contains the client application, not the running Express backend. A successful export alone does not establish that all routes, resources, browser storage or API requests work on the chosen host. Check the matching Expo documentation for the current static preview procedure and host-specific routing requirements. Do not test the export solely by double-clicking generated HTML files; use an HTTP preview server.

Choose the demonstration scope before building for publication:

| Scope | Required work |
|---|---|
| Local-only demonstration | Verify Major and settings functionality, define how normal templates and unavailable generation are presented, provide local example content where needed |
| Live backend demonstration | Host the backend with HTTPS, explicit access policy, strict input validation, request and concurrency limits, enforceable usage and cost budgets, abuse protection and appropriately scoped CORS |

The current backend is intended for trusted development. CORS is not authentication and cannot stop direct scripted requests. Rate limits alone do not impose an aggregate spending cap. Never expose the current server unchanged to the public internet. If reliable limits and access controls are not available, disable public live AI and present an explicitly labelled offline or example-based demonstration instead.

For a hosted API, configure `EXPO_PUBLIC_API_URL` with its public HTTPS base address before exporting. A localhost URL will refer to the visitor's own machine. A public HTTPS frontend must not depend on an insecure HTTP API. Public Expo variables are build-time client configuration, not a private server secret store. Rebuild after changing them and inspect the emitted artefacts for accidentally embedded credentials or development endpoints.

Verify direct route loading and refresh, static assets and base paths, desktop and mobile layouts, local persistence, clear backend failure states, and all features declared available in the demo. Review the retained example route and historical application identifiers. Hosting under a repository subpath may require additional base-path configuration and route testing. The hosting provider, domain, deployment pipeline and live AI policy remain undecided. No public demo or tested export is claimed for the baseline.

After successful Phase E acceptance, add the real demo URL and an accurate description of its available features and limitations to the root README. Record the actual hosting and deployment procedure in a separate deployment document once it exists. Do not add a placeholder URL as if the demo were live.

## 9. Troubleshooting

Diagnose one layer at a time: tools and dependencies, backend process, network reachability, frontend configuration, then feature behaviour.

| Symptom | Check or action |
|---|---|
| `node`, `npm` or `git` not recognised | Confirm installation and PATH, then reopen the terminal. |
| `npm ci` fails | Check Node engine requirements, working directory, network access and manifest/lockfile consistency. Preserve lockfiles while investigating. |
| Backend reports a missing API key | Verify `mnemo_server/.env`, working directory and environment variable spelling without printing the key. |
| `Cannot GET /` | Use `/api/health`; the root URL is not a defined health route. |
| `EADDRINUSE` | Identify the process using the port. Stop only the intended process or choose a new backend port and update the frontend base URL. |
| Expo shows 8081 rather than 3001 | Expected separation of the development bundle and API server. Test both independently. |
| Browser or phone reports a failed network request | Check backend process, actual API URL, reachability of `/api/health`, firewall, trusted LAN and browser security policy. |
| Phone works for Major but not a new regular list | Major is local; normal templates require a reachable backend. |
| Expo Go requests an update or cannot load the project | Verify SDK compatibility; use a suitable client or development build rather than blindly upgrading the source. |
| Environment changes are not visible | Stop Expo, check conflicting environment values, then run `npx expo start --clear`. |
| Health is successful but AI generation fails | Inspect sanitised server errors, credentials, model availability, quota, network access and request validity. Health does not exercise OpenAI. |
| Four Major tests fail while parsing TypeScript on Node 22.16.0 | Use the documented type-stripping option or a verified compatible runtime. |
| Backend `npm test` fails immediately | Use the central frontend runner; the server package script is a placeholder. |
| Lists appear missing after a new URL or app identity | Check the storage context before resetting data; see the persistence documentation. |
| Hosted page refresh returns 404 or assets are missing | Check static host routing, export output and base-path configuration. |

For bug reports, include the revision, Node/npm versions, operating system, target platform, steps to reproduce, expected and actual behaviour, relevant sanitised logs, and whether the failure occurs with a fresh test profile. Do not attach `.env` files, personal learning lists, API credentials or private backups. Distinguish a reproducible application defect from an environmental failure and record any unverified hypothesis accordingly.

## 10. Maintenance boundaries and implementation references

The following items are deliberate follow-up work rather than requirements already satisfied by the frozen version: a pinned development runtime, sanitised environment examples, consistent package scripts, reproducible lint tooling, continuous integration, public demo hosting, reviewed project licensing and safe removal of unused starter assets or historical code. Preserve third-party notices and review tests before deleting old files. Do not remove old storage compatibility merely to simplify names.

Key implementation references:

- [Frontend package manifest](../mnemo_app/package.json) and [lockfile](../mnemo_app/package-lock.json)
- [Backend package manifest](../mnemo_server/package.json) and [lockfile](../mnemo_server/package-lock.json)
- [Expo configuration](../mnemo_app/app.json) and [TypeScript configuration](../mnemo_app/tsconfig.json)
- [Frontend API adapter](../mnemo_app/src/services/mnemonicApi.ts) and [backend entry point](../mnemo_server/index.js)
- [Regression runner](../mnemo_app/scripts/run-tests.cjs) and [backend route test](../mnemo_server/test-api-routes.mjs)
- [Project ignore rules](../.gitignore) and [changelog](../CHANGELOG.md)

This guide was checked against the restored v1.0.1 source, its package manifests, lockfiles, configuration, existing documentation and recorded test results. Commands are documented procedures, not a claim that a clean install, live HTTP integration, lint, complete type check, native build or static web export was executed for this document. Use the verification gates in [TESTING.md](TESTING.md) before publishing changes.
