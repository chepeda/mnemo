# Testing and quality assurance

Technical reference: Mnemo v1.0.1 (`8035534a6e938a66bdf37b094d76f708a37310bc`). This document describes the frozen implementation and identifies proposed verification work for later milestones. It is not a certification of production readiness or learning effectiveness.

## 1. Scope and testing approach

Mnemo uses a custom Node.js regression suite rather than a dedicated test framework. The suite combines functional assertions, simulated integration scenarios, source structure checks and selected TypeScript compilation checks. It is designed to run without launching Expo, opening a browser, starting a live HTTP server or consuming OpenAI credits.

The architectural context is described in [ARCHITECTURE.md](ARCHITECTURE.md), with subsystem details in [FRONTEND.md](FRONTEND.md), [BACKEND.md](BACKEND.md), [DATA_MODEL.md](DATA_MODEL.md) and [MAJOR_SYSTEM.md](MAJOR_SYSTEM.md).

| Method | Implementation | Evidence provided |
| --- | --- | --- |
| Functional checks | Node assertions against real utility and service functions | Behaviour for selected inputs |
| Simulated integration | In-memory storage, mocked imports, fake React state and API handlers where appropriate | Cooperation of selected modules under controlled conditions |
| Static source checks | Source text, regular expressions and TypeScript syntax trees | Presence or absence of specified implementation structures |
| Geometry and contrast checks | Arithmetic using layout or palette values | Selected layout relationships and colour contrast ratios, not rendered appearance |
| TypeScript checks | Selected compilation or transpilation within scripts, and a separate project-wide compiler invocation | Selected type or syntax properties; transpilation alone is not full type checking |

A script may use more than one method. The historical name `e2e` denotes a simulated workflow in this suite, not a browser-driven end-to-end test. Test results count executed scripts rather than assertions, statements or branches covered. A passing static check does not establish runtime correctness, nor does a test of a mocked dependency establish its behaviour on a real device.

## 2. Running the regression suite

Keep `mnemo_app/` and `mnemo_server/` as sibling directories. Some frontend scripts read or execute backend source. Install the committed dependencies for both packages with `npm ci` before normal development testing. See the [README](../README.md) for setup. The frontend lockfile specifies TypeScript 6.0.3; the frozen React Native and OpenAI dependencies also impose Node.js engine requirements. Node.js 24 LTS (24.3 or newer within that major) is a recommended development baseline, not a runtime verified by this documentation run.

From the repository root:

```bash
cd mnemo_app
npm test
```

Run an individual group from the same directory:

```bash
npm run test:frontend
npm run test:backend
```

Run a specific script, for example:

```bash
node scripts/test-major-manual-defaults.cjs
```

The backend package's own `npm test` command is a placeholder that exits unsuccessfully. Use the frontend runner above, or invoke `node test-api-routes.mjs` from `mnemo_server/` to execute the standalone route check.

### TypeScript runtime compatibility

Some Major tests directly load `.ts` modules. The central runner uses the current Node executable but does not explicitly add type-stripping flags. In Node.js 22.16.0 the default invocation fails on TypeScript syntax in four such scripts. Enable type stripping for the runner and its child processes when reproducing the suite on that runtime. For Git Bash:

```bash
NODE_OPTIONS=--experimental-strip-types npm test
```

For PowerShell, use a dedicated terminal session or restore any pre-existing `NODE_OPTIONS` value afterwards:

```powershell
$env:NODE_OPTIONS = '--experimental-strip-types'
npm test
Remove-Item Env:NODE_OPTIONS
```

For a single direct TypeScript test:

```bash
node --experimental-strip-types scripts/test-major-phonetics.cjs
```

The flag is an environment-specific compatibility measure, not a correction of the application logic. On a newer runtime with type stripping enabled by default it may be unnecessary. Node versions and dependency versions should be recorded alongside test results. Do not confuse experimental type stripping with TypeScript type checking.

### Separate project-wide type check

From `mnemo_app/`, after installing dependencies:

```bash
npx --no-install tsc --noEmit
```

The central runner does not execute this command automatically. The repository also contains an `expo lint` script, but linting is not part of the documented regression result. Build, lint and compiler results must be reported separately.

## 3. Runner design and diagnostics

The central entry point is [run-tests.cjs](../mnemo_app/scripts/run-tests.cjs). The npm commands are declared in the [frontend package manifest](../mnemo_app/package.json).

```mermaid
flowchart TD
    A[npm test] --> B[Select all or one group]
    B --> C[Discover and sort test scripts]
    C --> D{Historical aggregate?}
    D -->|Yes| E[Record intentional skip]
    D -->|No| F[Spawn isolated Node process]
    F --> G[Write individual log]
    G --> H{Exit status and process error}
    H -->|Success| I[Record pass]
    H -->|Failure| J[Record failure]
    E --> K[Combined summary after all scripts]
    I --> K
    J --> K
```

The runner accepts `all`, `frontend` or `backend` (default `all`). It discovers regular files matching `test-*.cjs` in `mnemo_app/scripts/` and `test-*.mjs` in `mnemo_server/`. It sorts filenames and runs the frontend group before the backend group in the combined invocation. Each child has its expected package working directory. Execution is sequential, with a 120-second timeout and a 16 MiB output buffer per script. The child process inherits the environment; the runner is not a security sandbox.

The runner intentionally skips `test-b7-all.cjs`, an older aggregate of eight scripts which the main runner already discovers individually. This avoids counting repeated execution as additional evidence. A new matching script is included automatically unless explicitly excluded. Non-test maintenance and patch scripts are not part of this discovery rule.

For each executed script the runner writes captured standard output, standard error and any process error or signal to a file in a newly created `mnemo-tests-*` directory under the operating system's temporary directory. Console output identifies `PASS`, `FAIL` or `SKIP`, and long failure messages are shortened with a pointer to the full log. The summary prints counts and the log directory. The process exits with status 1 for failures, 0 otherwise, and 2 for invalid runner arguments. An empty selected group also counts as a failure.

When a test fails, preserve the log, check runtime and dependency versions, reproduce the affected script from its expected working directory, distinguish an environment error from an assertion failure, investigate the source and repeat the complete suite after a fix. Do not change assertions simply to achieve a passing result. A deliberate behaviour change requires corresponding test and documentation changes. Temporary logs are diagnostic material, not files that should be automatically committed.

## 4. Main functional areas

Normal list tests exercise selected inheritance modes, propagation and persistence transformations. The A7 script compiles selected utility and save-service modules into a temporary directory, then applies assertions. The clear and keep-list scripts exercise selected controller behaviour through substitutes for runtime dependencies. Parallel regeneration is checked through static wiring assertions; simultaneous real requests and race conditions remain to be tested.

Internationalisation tests check German and English translations, persisted language selection, list labels, unmodified personal mnemonic words, and forwarding of the generation language. The B6 and B7 scripts use mocked server and OpenAI behaviour. B7 exercises full generation, individual regeneration, pair generation and partner generation in both languages, as well as legacy request compatibility and language input normalisation. These checks neither establish actual model output quality nor prove network interoperability.

Major System tests cover selected sound encodings, custom assignments, the bundled catalogue, manual entries, duplicate checks, initialisation, language fallback, navigation and removal of obsolete AI paths. Some tests load local TypeScript functions directly, while others transpile code and supply in-memory storage or check the source. Passing the tests is not an independent linguistic review of every catalogue word.

Navigation, help, visual design and informational page tests check source wiring, translation coverage, content structure, palette calculations and selected geometry. They do not launch or render the Expo application. Some historical scripts intentionally preserve checks for legacy source files or revised features; removal of such files needs a corresponding review of the test's purpose.

## 5. Backend and API verification

The E1 environment checks run with the normal regression runner. Run [the frontend and Git ignore check](../mnemo_app/scripts/test-environment.cjs) or [the backend startup check](../mnemo_server/test-environment.mjs) directly with Node.js 24 when dependencies are unavailable. The checks use mocked fetch and OpenAI clients, dummy credentials and Git ignore rules. They cover development and production URL handling, lazy validation, startup errors, and template trackability across both packages.

The standalone [backend test](../mnemo_server/test-api-routes.mjs) evaluates the server source in a VM context with fake Express registration, a dummy credential and an OpenAI substitute that throws if called. It asserts the complete set of six regular routes, the absence of obsolete Major backend paths and files, the health response, non-empty templates for each supported subtype and a 400 response for an unknown subtype. It asserts that no OpenAI request was made.

The [production-readiness script](../mnemo_server/test-production-readiness.mjs) exercises all four POST routes, real Mnemo validation and accounting code, fixed-window limits, proxy defaults, origin checks, server deadlines and cancellation, and safe JSON errors. It substitutes Express routing and parsing, CORS response serialization and the OpenAI transport. The [frontend API script](../mnemo_app/scripts/test-api-resilience.cjs) tests response validation, cancellation, safe errors and bilingual text with mock fetch. The B6 and B7 scripts additionally exercise client/server language integration. These tests use no sockets and leave real Express parser behavior, browser CORS, hosting, TLS, proxy topology, the SDK and model availability for integration verification. See the [API contract](BACKEND.md).

The absence of real credentials and network requests is deliberate. Normal test runs must not need a paid API key. Future live integration checks should be separately opt-in, bounded by cost limits and performed in an isolated environment.

## 6. Test inventory

The inventory groups scripts by primary purpose or historical filename family. Frontend scripts are in `mnemo_app/scripts/` and backend scripts are in `mnemo_server/`. The runner discovers scripts automatically.

### Inheritance and language (9 scripts)

- [`test-a7-inheritance.cjs`](../mnemo_app/scripts/test-a7-inheritance.cjs)
- [`test-b1-i18n.cjs`](../mnemo_app/scripts/test-b1-i18n.cjs)
- [`test-b2-language.cjs`](../mnemo_app/scripts/test-b2-language.cjs)
- [`test-b3-navigation.cjs`](../mnemo_app/scripts/test-b3-navigation.cjs)
- [`test-b4-editor.cjs`](../mnemo_app/scripts/test-b4-editor.cjs)
- [`test-b5-names-science.cjs`](../mnemo_app/scripts/test-b5-names-science.cjs)
- [`test-b6-ai-language.cjs`](../mnemo_app/scripts/test-b6-ai-language.cjs)
- [`test-b7-all.cjs`](../mnemo_app/scripts/test-b7-all.cjs) (intentionally skipped aggregate)
- [`test-b7-language-e2e.cjs`](../mnemo_app/scripts/test-b7-language-e2e.cjs)

### Frontend API and environment (2 scripts)

- [`test-api-resilience.cjs`](../mnemo_app/scripts/test-api-resilience.cjs)
- [`test-environment.cjs`](../mnemo_app/scripts/test-environment.cjs)

### Information pages and learning method (14 scripts)

- [`test-about-learning-method-3-modes.cjs`](../mnemo_app/scripts/test-about-learning-method-3-modes.cjs)
- [`test-about-menureihenfolge.cjs`](../mnemo_app/scripts/test-about-menureihenfolge.cjs)
- [`test-about-method-accordions.cjs`](../mnemo_app/scripts/test-about-method-accordions.cjs)
- [`test-about-method-ohne-demo.cjs`](../mnemo_app/scripts/test-about-method-ohne-demo.cjs)
- [`test-about-project-cleanup.cjs`](../mnemo_app/scripts/test-about-project-cleanup.cjs)
- [`test-about-project-de.cjs`](../mnemo_app/scripts/test-about-project-de.cjs)
- [`test-about-projektmission.cjs`](../mnemo_app/scripts/test-about-projektmission.cjs)
- [`test-i1-about-navigation.cjs`](../mnemo_app/scripts/test-i1-about-navigation.cjs)
- [`test-i2-learning-method.cjs`](../mnemo_app/scripts/test-i2-learning-method.cjs)
- [`test-i3-research.cjs`](../mnemo_app/scripts/test-i3-research.cjs)
- [`test-i4-project.cjs`](../mnemo_app/scripts/test-i4-project.cjs)
- [`test-i5-about-final.cjs`](../mnemo_app/scripts/test-i5-about-final.cjs)
- [`test-method-intro-v2.cjs`](../mnemo_app/scripts/test-method-intro-v2.cjs)
- [`test-method-principles-overview.cjs`](../mnemo_app/scripts/test-method-principles-overview.cjs)

### Contextual help (5 scripts)

- [`test-h1-help.cjs`](../mnemo_app/scripts/test-h1-help.cjs)
- [`test-h2-help.cjs`](../mnemo_app/scripts/test-h2-help.cjs)
- [`test-h3-help.cjs`](../mnemo_app/scripts/test-h3-help.cjs)
- [`test-h4-help.cjs`](../mnemo_app/scripts/test-h4-help.cjs)
- [`test-h5-responsive-help.cjs`](../mnemo_app/scripts/test-h5-responsive-help.cjs)

### Major System (11 scripts)

- [`test-major-counter.cjs`](../mnemo_app/scripts/test-major-counter.cjs)
- [`test-major-default-catalog.cjs`](../mnemo_app/scripts/test-major-default-catalog.cjs)
- [`test-major-integration.cjs`](../mnemo_app/scripts/test-major-integration.cjs)
- [`test-major-lexicon.cjs`](../mnemo_app/scripts/test-major-lexicon.cjs)
- [`test-major-manual-defaults.cjs`](../mnemo_app/scripts/test-major-manual-defaults.cjs)
- [`test-major-no-ai.cjs`](../mnemo_app/scripts/test-major-no-ai.cjs)
- [`test-major-phonetics.cjs`](../mnemo_app/scripts/test-major-phonetics.cjs)
- [`test-major-return-navigation.cjs`](../mnemo_app/scripts/test-major-return-navigation.cjs)
- [`test-major-root-category.cjs`](../mnemo_app/scripts/test-major-root-category.cjs)
- [`test-major-secondary-language.cjs`](../mnemo_app/scripts/test-major-secondary-language.cjs)
- [`test-major-ux.cjs`](../mnemo_app/scripts/test-major-ux.cjs)

### Normal editor and native layout (4 scripts)

- [`test-mode1-parallel-new.cjs`](../mnemo_app/scripts/test-mode1-parallel-new.cjs)
- [`test-native-mnemonic-actions.cjs`](../mnemo_app/scripts/test-native-mnemonic-actions.cjs)
- [`test-native-mobile-layout.cjs`](../mnemo_app/scripts/test-native-mobile-layout.cjs)
- [`test-native-symbol-first.cjs`](../mnemo_app/scripts/test-native-symbol-first.cjs)

### Pre-release interface and controller regressions (23 scripts)

- [`test-pre-c-back-to-top.cjs`](../mnemo_app/scripts/test-pre-c-back-to-top.cjs)
- [`test-pre-c-brand-drawer-spacing.cjs`](../mnemo_app/scripts/test-pre-c-brand-drawer-spacing.cjs)
- [`test-pre-c-brand-editor-alignment.cjs`](../mnemo_app/scripts/test-pre-c-brand-editor-alignment.cjs)
- [`test-pre-c-brand-fixed-x.cjs`](../mnemo_app/scripts/test-pre-c-brand-fixed-x.cjs)
- [`test-pre-c-brand-position.cjs`](../mnemo_app/scripts/test-pre-c-brand-position.cjs)
- [`test-pre-c-brand-responsive.cjs`](../mnemo_app/scripts/test-pre-c-brand-responsive.cjs)
- [`test-pre-c-brand-safe-layout.cjs`](../mnemo_app/scripts/test-pre-c-brand-safe-layout.cjs)
- [`test-pre-c-brand-upright-list-heading.cjs`](../mnemo_app/scripts/test-pre-c-brand-upright-list-heading.cjs)
- [`test-pre-c-clear.cjs`](../mnemo_app/scripts/test-pre-c-clear.cjs)
- [`test-pre-c-drawer-auto-path.cjs`](../mnemo_app/scripts/test-pre-c-drawer-auto-path.cjs)
- [`test-pre-c-drawer-menu.cjs`](../mnemo_app/scripts/test-pre-c-drawer-menu.cjs)
- [`test-pre-c-drawer-only.cjs`](../mnemo_app/scripts/test-pre-c-drawer-only.cjs)
- [`test-pre-c-drawer-tree.cjs`](../mnemo_app/scripts/test-pre-c-drawer-tree.cjs)
- [`test-pre-c-editor-header-scroll.cjs`](../mnemo_app/scripts/test-pre-c-editor-header-scroll.cjs)
- [`test-pre-c-keep-list.cjs`](../mnemo_app/scripts/test-pre-c-keep-list.cjs)
- [`test-pre-c-list-heading.cjs`](../mnemo_app/scripts/test-pre-c-list-heading.cjs)
- [`test-pre-c-listtype-collapse.cjs`](../mnemo_app/scripts/test-pre-c-listtype-collapse.cjs)
- [`test-pre-c-scroll-active-list-title.cjs`](../mnemo_app/scripts/test-pre-c-scroll-active-list-title.cjs)
- [`test-pre-c-scrollbars.cjs`](../mnemo_app/scripts/test-pre-c-scrollbars.cjs)
- [`test-pre-c-start-collapsed.cjs`](../mnemo_app/scripts/test-pre-c-start-collapsed.cjs)
- [`test-pre-c-symbol-types-scroll.cjs`](../mnemo_app/scripts/test-pre-c-symbol-types-scroll.cjs)
- [`test-pre-c-themes.cjs`](../mnemo_app/scripts/test-pre-c-themes.cjs)
- [`test-pre-c-typography.cjs`](../mnemo_app/scripts/test-pre-c-typography.cjs)

### Backend (3 scripts)

- [`test-api-routes.mjs`](../mnemo_server/test-api-routes.mjs)
- [`test-environment.mjs`](../mnemo_server/test-environment.mjs)
- [`test-production-readiness.mjs`](../mnemo_server/test-production-readiness.mjs)

## 7. Documented results and reproducibility

The v1.0.1 baseline recorded in the README is 65 frontend passes, one backend pass, zero failures and one intentional skip. A separate local type check was reported during the original freeze. The D3.6 documentation test run used a temporary checkout restored from the verified backup bundle, not the live development branch.

The review environment uses Node.js 22.16.0 and globally available TypeScript 5.8.3 (`NODE_PATH` resolves the global package). No fresh `npm ci` installation was performed. Two invocations distinguish runtime compatibility from application assertions:

| Invocation | Frontend passed | Backend passed | Failed | Skipped | Exit code |
| --- | ---: | ---: | ---: | ---: | ---: |
| `npm test` | 61 | 1 | 4 | 1 | 1 |
| `NODE_OPTIONS=--experimental-strip-types npm test` | 65 | 1 | 0 | 1 | 0 |

The first invocation failed before assertions in `test-major-default-catalog.cjs`, `test-major-integration.cjs`, `test-major-lexicon.cjs` and `test-major-phonetics.cjs`, with a syntax error at TypeScript type imports. All four passed when type stripping was enabled, without changing the source. The repeated suite therefore reproduces the documented baseline with the explicit runtime option. This does not establish that an unconfigured invocation passes on every supported runtime.

No new project-wide TypeScript check, dependency installation, lint run, browser build, native build or live API test was performed in this review. The original freeze result and this repeat run are separate pieces of evidence. No code coverage percentage has been measured. The backup checksums and Git object integrity were verified before the run; the temporary checkout remained unchanged.

For future milestone verification, record the exact commit, runtime and compiler versions, dependency installation method, commands and options, exit status, script counts, skipped scripts with reasons, and any relevant manual checks. Keep environment-specific failures visible rather than silently replacing their results with a successful retry.

### Phase E verification

The Windows verification workspace uses Node.js 24.15.0 with neither package's local dependencies installed. The pre-change run is the E1 baseline for this comparison.

| Invocation from `mnemo_app/` | Passed | Failed | Skipped | Exit code |
|---|---:|---:|---:|---:|
| Before E2–E6, `npm test` | 28 | 40 | 1 | 1 |
| After E2–E6, `npm test` | 30 | 40 | 1 | 1 |
| After E2–E6, `npm run test:frontend` | 27 | 40 | 1 | 1 |
| After E2–E6, `npm run test:backend` | 3 | 0 | 0 | 0 |

The failure list remained identical. Thirty-nine scripts could not load TypeScript, and `test-a7-inheritance.cjs` failed to spawn `tsc.cmd` on Windows with `EINVAL`. The historical B7 aggregate is intentionally skipped. Both new Phase E tests passed, including large configured lists in mocked development generation. Local TypeScript and Expo binaries were absent, so type checking and lint could not run. That run did not cover web export, devices, hosting or the live provider.

## 8. Phase F deployment verification

The [deployment guide](DEPLOYMENT.md) includes the Render setup and hosted smoke command. Phase F was checked on Windows with Node.js 24.15.0 before service creation. The table preserves that historical run. The project owner later recorded successful local and hosted smoke tests and a successful production export. [Recorded audit results](SECURITY.md#previously-recorded-verification)

| Check | Result |
|---|---|
| Frontend `npm test` | 31 passed, 40 failed, 1 deliberately skipped duplicate. TypeScript was missing for 39 scripts, and the inheritance script's Windows compiler fallback failed with `EINVAL`. |
| Backend `npm test` | All three mocked regressions passed, including disabled AI, provider accounting and production protections. |
| Hosted build guard and export verifier | The guard rejected loopback for hosted builds. Synthetic exports verified expected files and correctly rejected a missing asset, a private environment file, a synthetic credential and a loopback API in hosted output. |
| Local Express HTTP smoke | Startup attempted and stopped at missing Express. HTTP assertions remain pending. |
| Loopback preview | The preview process started against synthetic files. The sandbox denied a loopback client connection with `EACCES`, so route serving and reload remain unverified. |
| Web export, compiler and Expo compatibility check | Local Expo and TypeScript binaries were absent. Lint is also unconfigured. No hosted or loopback Expo export was produced here. |
| Hosted HTTP, browser and proxy checks | Hosting was pending at the time of this run. No live provider requests were made. |

With installed dependencies in an authorized environment, run the full regression suite and `npx --no-install tsc --noEmit` and `npx --no-install expo install --check` from `mnemo_app/`. Run `node scripts/smoke-deployment.mjs local` from the repository root and complete the local preview. The hosted checks require both real HTTPS origins. The [dependency audit findings](SECURITY.md#dependency-audits) remain open.

### Publication checks

| Area | Required verification before publication |
| --- | --- |
| Reproducible web export | Install locked dependencies, run the compiler check and export with `npm run build:web`; inspect the verified output and serve it through HTTP |
| Navigation and assets | Open the deployed root and direct routes, refresh pages, test navigation, fonts, icons and resource paths under the chosen hosting base path |
| Responsive interface | Test narrow and wide browser viewports, mobile browsers, scrolling, drawer, keyboard and touch interactions, help overlays and all four themes |
| Normal list workflow | Open representative templates, edit, add, remove and clear entries, switch lists, check inheritance and reopen saved data; test generation only if enabled in the demo |
| Major workflow | Check initial provisioning, language selection, assignments, manual warnings, collisions, block restoration and persistence without an API connection |
| Browser persistence | Verify reloads, fresh browser profiles, private mode where applicable, multiple tabs, navigation during pending saves and behaviour following updates; do not use personal learning data as a fixture |
| Failure handling | Exercise unreachable backend, rejected requests, malformed responses, interruption and retry; clearly communicate unavailable demo functionality |
| Public backend | Verify HTTPS, exact CORS origins, preflight, proxy trust, client identity, rejected requests and disabled AI over the deployed HTTP stack. |
| Public artefact | Inspect built client assets for unintended secrets and personal data, verify the actual demo URL and document its scope and limitations in the README |
| Accessibility and performance | Check keyboard navigation, focus, labels, zoom and contrast; measure initial load and large-list interaction on representative devices |

Keep live AI disabled for the initial template-assisted demo. Record hosted and browser results separately from the local export.

## 9. Future test strategy and release gates

Use the locked dependencies and Node.js 24.15.0 for repeatable build verification. Run the regression suite, compiler check, export verification and HTTP smoke tests before accepting a deployment. These checks use no provider key. Continuous integration remains future work.

Further improvements include runtime component tests for user interactions, real HTTP integration with a stubbed AI provider, automated browser workflows, native device smoke tests, deliberate concurrency and persistence failure scenarios, accessibility checks, dependency and secret scanning, and performance measurements. Coverage measurement can help identify untested branches, but should complement risk-based testing rather than become a substitute for meaningful assertions. Review historical source checks when refactoring so that tests express stable behaviour where practical rather than incidental file structure.

Additional learning modes, mnemonic categories, learning list types and language-combination-specific Major catalogues will require new tests of their own. Future catalogue tests should validate the supported domain, completeness, language metadata, encoding and declared exceptions, provenance and collision behaviour while keeping linguistic quality review separate. Accounts and synchronisation will require authorisation, migration, conflict resolution, recovery and data isolation tests. Training and Dreamscapes will require tests for their respective data models and workflows when their specifications are established.

For research milestones, freeze the tested commit and relevant catalogue and protocol versions, define reproducible trial conditions and verify any research data collection against the agreed study protocol. Software verification cannot establish that Mnemo improves memory performance. Controlled empirical evaluation and research ethics and data protection requirements are separate workstreams.

A sensible future release gate combines a known source revision, successful required automated checks, an explicit review of unresolved defects and risks, documented deployment configuration and manual acceptance on the intended platforms. Criteria must be defined for each milestone; a portfolio demonstration is not equivalent to a commercial production release.

## 10. Implementation references

- [Frontend package and commands](../mnemo_app/package.json) and [lockfile](../mnemo_app/package-lock.json)
- [TypeScript configuration](../mnemo_app/tsconfig.json)
- [Regression runner](../mnemo_app/scripts/run-tests.cjs)
- [Backend package](../mnemo_server/package.json) and [standalone API test](../mnemo_server/test-api-routes.mjs)
- [Changelog](../CHANGELOG.md)
- [Project README](../README.md)

The inventory and runner above describe the source at v1.0.1. Update this document when test commands, supported runtimes, coverage boundaries or release requirements change.

## List export verification

From `mnemo_app/`, run `npm test` or run `node scripts/test-export-document.cjs` and `node scripts/test-export-integration.cjs` for focused checks. The document script inspects actual Word ZIP/XML and, with jsPDF and the existing app fonts, generates a Latin PDF fixture to check embedded text, 1,000-position order and oversized-row continuation. It reports the Noto PDF checks as blocked when their files are missing. The native integration test uses file-system and sharing mocks.

Owner acceptance remains open. Check both editors on desktop and mobile web, open the Word files in the intended editor, and test the Android and iOS share sheets on devices. The offline build now verifies all six supplied Noto fonts, the five original notices and the supplementary attribution. Actual Noto PDFs were checked for all built-in list types in both interface languages. Inspect visual glyph placement, mixed Hebrew direction, reader extraction order and wrapping in the intended PDF reader. A static export establishes bundling and prerendering only. [Document and asset details](DATA_MODEL.md#12-list-export-and-exchange)

The Phase I1–I2 regressions cover localized mode numbering and drawer destinations, all 32 ASCII punctuation values through template and mocked generation, saved-list round trips, and all five export formats. Document tests check portrait layout and the actual bundled font glyph maps.

### Phase I3–I10 verification

`test-training-engines.cjs` exercises offline canonical template parity, inherited and Major sources, immutable snapshots, recall scopes and repetition, deterministic synthetic sequences, strict comparison, deadline and interruption transitions, tutorial persistence, bounded history and sensitive-field exclusion. Navigation and tutorial-only color checks inspect source wiring. The static verifier requires all six Training pages and validates bundled references and Phase H font notices. The hosted smoke command includes the same route inventory.

Owner acceptance covers real desktop and mobile web, Android and iOS, all four themes, both interface languages, larger text sizes, keyboard recall, focus and background interruption, and browser refresh on each deployed Training route. Bundle generation and static checks do not substitute for these tests.

The gameplay hotfix regressions cover current saved-list identity and refresh, same-list four-option questions, direct comparison, local per-mode preferences, timing validation and progression, immutable run timing, best versions and training drawer ancestry. Source checks verify navigation and input wiring. Practical browser and device checks are still required for focus, exit confirmation, keyboard behavior, responsive headers, and settings persistence after restarting the app.

Hotfix 06 extends the training suite with canonical source ordering, persisted multi-selection, combined scope, independent Numbers preferences, phonetic choices and ambiguity, and literal punctuation recall. The Special Characters suite exercises the offline template, exact cross-list inheritance, manual overrides, saving and export. API tests mock German and English phonetic generation, regeneration, invalid subtype/value combinations and the bounded retry. The alphabet and phonetic projections are compared strictly after CRLF normalization.

Hotfix 02 regressions cover immediate scoring, hidden missed answers, stable retry options, keyboard command handling, early recall and timer races, exit cancellation, and shared drawer styling. Device and browser acceptance still covers real focus, keyboard and IME behavior and native safe areas.

## Phase I Hotfix 10

Run `npm test` and `npx --no-install tsc --noEmit` from mnemo_app. Coverage includes both full kana inventories and readings, mocked generation, offline round trips, combined sources, literal punctuation migration, zero keys, shared cues, retry and confirmation guards, measured rounds and legacy history. Export tests inspect DOCX XML, text formats and actual PDF glyph support.

Owner checks remain open. On desktop web, Android and iOS, reopen existing data offline and edit both scripts. Check IME composition, held Enter, rapid clicks, Tab, Escape, screen reader focus and native dismissal. Try all three Survival modes with early recall, interruption, correction, a hint and confirmed failure. Check bests, final comparison and timing in both languages and four themes at narrow widths. Inspect exports in readers with Japanese fonts and check localized PDF rejection of unsupported characters. Verify direct Training links and refresh on the deployed site.

## Phase I Hotfix 11

The startup harness runs the controller with delayed storage, settings and template responses. It covers errors, retry, populated and empty results and switching Japanese lists. The React Native Web development validator checks text direction properties. Verify cold reloads, manual folder collapse, focus outlines, Hebrew and kana layout in a real development browser and on devices. Capture the full component stack if the direction warning recurs.

Document tests check the supplied Japanese binary checksum and TrueType tables, all 92 kana glyphs and Unicode mappings, mixed German, English and Japanese, multiple answers, wrapped lines and page breaks. The web verifier checks hashed assets and original notices. Inspect the default Thin outlines, printing and text selection in the intended readers.

## Phase I Hotfix 12

The production readiness suite uses synthetic documentation addresses and mocked provider responses. It checks the global switch, verification mode, malformed and competing headers, proxy chains, equivalent IPs, the four generation routes and shared request and call budgets. Client resilience tests cover health failures and disabled controls. Hosted verification requires separate allowed and denied networks and the [non-billable procedure](DEPLOYMENT.md#selective-ai-access). Local tests cannot establish Render ingress guarantees.

Hotfix 12e retires the first-address resolver after the hosted bypass. Tests cover disabled legacy behavior, trusted and untrusted socket peers, missing ingress configuration, private and direct callers, duplicate and malformed Cloudflare identity, IPv4 and IPv6 normalization, spoofed forwarding metadata, all four endpoints and fixed diagnostic outputs. The mocked peer ranges cannot establish actual Render isolation. Follow [Render Cloudflare verification](DEPLOYMENT.md#render-cloudflare-verification) with AI off.

Hotfix 12f tests simulated Render Free web indicators, explicit confirmation, rejected configurations, Cloudflare identity validation, diagnostic privacy, all four endpoints and rate limits across equivalent addresses. Mocked requests demonstrate why the operator must confirm inbound isolation. Follow [Render Free verification](DEPLOYMENT.md#render-free-verification) before enabling billing.

## Phase I Hotfix 13 mobile acceptance

Run the app regression suite and TypeScript check before exporting web, Android and iOS. The mobile layout tests cover breakpoint decisions, component trees with mocked platforms and source assertions. Bundle success cannot verify touch behavior.

Phase I remains open. On the hosted site, Android, iOS and Expo Go, check the following with disposable lists.

- Compare 320 through 480 wide phones, short landscape, 600 and 768 tablets, and 1024 through 1440 desktops. Check English and German, all themes, enlarged text, screen readers and safe areas. Verify the compact mode name, full drawer labels, nested selection and scrolling.
- Check long science and Japanese titles, kana readings, Hebrew direction, paired items and Major System assignments. Verify web PDF and DOCX actions remain reachable beside wrapped headings.
- Add, edit and remove several associations with AI unavailable. Verify full-width fields, independent action targets, one Add and persistence after reload. Check long text, IME composition, keyboard dismissal, rotation where supported, help and the last item.
- Check training setup, preferences, sources, typed and choice answers, feedback, exit confirmation and results in all modes. Inspect dialogs, settings and About pages for clipping and reachable controls.
