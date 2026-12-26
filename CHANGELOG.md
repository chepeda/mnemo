# Changelog

This file records notable changes to Mnemo. Version numbers in this file
refer to development milestones, not to public app-store releases.

## Unreleased

### Phase I Hotfix 13

- Unified phone layouts across browsers and native clients. The compact header keeps the Mnemo wordmark visible and the drawer retains full descriptions.
- Gave each phone association its own full-width input and grouped the add and regenerate actions below it. List actions, headings and supported exports adapt to narrow widths.
- Reserved phone space for help and adjusted keyboard handling, scrollable dialogs, Major System fields and training controls. Phase I remains open for device acceptance.

### Phase I Hotfix 12f

- Added optional Cloudflare address resolution for confirmed Render Free web compute without proxy CIDRs. Production defaults to disabled. Disable AI before upgrading compute.

### Phase I Hotfix 12e

- Retired billable first-address forwarding after a confirmed bypass. Cloudflare resolution requires a verified socket peer and a single valid CF-Connecting-IP. Hosted AI stays disabled pending isolation evidence.

### Phase I Hotfix 12d

- Render forwarding now validates the full X-Forwarded-For chain and checks only the first address. Strict proxy verification remains the default. Keep AI disabled pending hosted verification.

### Phase I Hotfix 12c

- Render forwarding now ignores secondary identity headers while requiring one valid X-Forwarded-For address. Added optional reason codes to disabled verification logs.

### Phase I Hotfix 12b

- Added optional Render forwarding for AI access with a single unambiguous client address. Verified proxy mode remains the default. Production AI stays disabled.

### Phase I Hotfix 12

- Added selective server-side AI authorization, a non-billable eligibility check and process-wide request limits. Render remains disabled pending owner verification.
- Connected generation controls to uncached client availability while retaining offline editing, training and exports.

### Phase I Hotfix 11

- Added on-demand Japanese PDF support using the supplied Noto Sans JP variable font and its original license.
- Distinguished initial list loading, storage errors and empty results. Classic Survival waits for its Major source before reporting availability.
- Made kana and Hebrew glyph direction explicit and added web style validation. Phase I remains open for owner acceptance.

### Phase I Hotfix 10

- Added offline Hiragana and Katakana, combined letter practice and shared ordinary number cues.
- Promoted Special Characters in the drawer and aligned punctuation and leading-zero order across editing, training and exports.
- Enabled direct retries and added Survival confirmation, count-only hints in the dialog and measured round times. Japanese PDF export reports missing glyphs.

- Advance List Trainer immediately after correct answers. Add answer reveal, retry statistics, and keyboard controls. Add early recall to Survival and align Training navigation with the List Editor.

- Fix the Training list picker to use current saved identities and canonical names. Add automatic multiple-choice and direct recall, per-mode settings, custom Survival timing and nested Training navigation.

- Complete Mode 3 with offline List Trainer and Classic, Account Number and Password Survival. Add immutable session snapshots, deadline-based rounds and bounded local summary records.
- Add the first-use Password Survival tutorial and static Training routes with Render rewrites.

- Updated the mode order to List Editor, Dreamscapes and Training. Added the Training overview with List Trainer and Survival Mode pages.
- Added Special Characters under Letters with 32 independent ASCII punctuation entries and compact portrait document exports.

- Add local list export for TXT, CSV and versioned Mnemo JSON, editable Word on web,
  and Android and iOS sharing for the three data formats. Prepare web PDF for
  builds with the required font bundle. Platform acceptance remains pending.

- Migrate to Expo SDK 58 and add guarded hosted and loopback static web builds,
  a local preview and deployment smoke checks.
- Deploy the static frontend and free Render backend for templates and health
  checks with live AI disabled. Verify the hosted demo in the project audit.
- Synchronize static route rewrites and the four deployed frontend security headers
  in the Render Blueprint.
- Default the interface to English and integrate the optional Major System into
  the Learning Method, Research and Project pages in About Mnemo.
- Synchronize the README, deployment guide, security documentation and roadmap.
- Record the successful Gitleaks history scan and prepare the verified
  development milestone.
- Support an explicit backend bind address and bounded shutdown on termination.

- Validate API requests against the existing list definitions and protect
  generation with bounded request rates, concurrency, call quotas and deadlines.
- Default production AI to disabled. Add a validated browser origin allowlist
  and explicit reverse-proxy trust configuration.
- Return stable API error codes and show German and English messages for
  unavailable generation, validation failures, timeouts and throttling.
- Add mocked Phase E regression tests for request validation, CORS, provider
  accounting, cancellation and redaction.

## [1.0.1] - Major System cleanup and manual sound-code exceptions

### Changed
- Allow manual Major System entries to be saved even when their sound code
  does not match the assigned number. The editor retains a visible warning,
  including after reopening the saved list.
- Preserve duplicate checks and compatibility with previously saved entries.
- Keep the predefined 0 to 999 catalog, local phonetic validation, and manual
  editing independent of the backend and AI services.

### Removed
- Remove the unused Major System dictionary generation endpoint, client API,
  and background generation logic.
- Remove redundant server-side dictionaries and obsolete generation tests.
  Retain the frontend pronunciation data and its license notice.

### Verification
- Update regression tests for manual sound-code exceptions and saved entries.
- Verify that the six regular backend routes remain registered and that the
  removed Major System route is absent.
- Use the existing `npm test` and `npx --no-install tsc --noEmit` commands
  from `mnemo_app` to validate this milestone.

## [1.0.0] - Mode 1 milestone

### Added
- Symbol-list creation and editing for numbers, letters, scientific notation,
  and IT-related symbols.
- Optional AI-assisted generation for regular symbol lists, including individual
  symbol regeneration and completion of partially populated lists.
- Multiple mnemonic symbols per supported element, configurable inheritance,
  and local saving and reopening of lists.
- Major System support with a predefined 0 to 999 catalog, phonetic assignments,
  manual editing, local persistence, and phonetic validation.
- German and English interfaces, four visual themes, and configurable settings.
- Drawer navigation, contextual help, and informational pages about the project,
  learning methods, and research.
- Responsive layouts for the web and mobile interfaces.

### Changed
- Refactored list generation, validation, storage, and navigation into dedicated
  components and services.
- Refined mobile and web list editors, including regeneration controls,
  inheritance indicators, and aligned inputs for multiple symbols.
- Established the planned mode order: Symbol Lists (Mode 1), Training (Mode 2),
  and Dreamscape (Mode 3).
- Updated regression tests to reflect the current settings, navigation, help,
  and editor behavior.

### Removed
- Removed the AI fallback from the legacy Major System generation endpoint.
  Major System generation and validation use non-AI logic; previously saved
  data remains readable.

### Verification
- From `mnemo_app`, run `npm test` for the frontend and backend regression suite.
- Run `npm run test:frontend` or `npm run test:backend` for separate suites.
- Run `npx --no-install tsc --noEmit` for the frontend type check.
- The aggregate legacy test script is skipped to avoid duplicate execution.

### Known limitations
- This is a local development milestone, not a public production release.
- Training (Mode 2) and Dreamscape (Mode 3) are planned, not implemented.
- User accounts, cloud storage, and cross-device synchronization are not yet
  available. Saved lists and settings are stored locally.
- The regular AI-assisted generation features require the separately running
  backend and a valid server-side API configuration.
- Some Expo SDK 57 patch updates were recommended during validation; dependency
  upgrades are deferred to a separately tested development step.
- Production hosting, security hardening, and app-store distribution are pending.

## [0.1.0] - Initial development baseline

- Earlier frozen development state, before the B6g generation refactor.
