# Frontend

[Project overview](../README.md) | [System architecture](ARCHITECTURE.md)

**Application baseline:** `v1.0.1` (`8035534a6e938a66bdf37b094d76f708a37310bc`). This document describes the existing frontend, not the planned Training or Dreamscapes implementations. Paths in the tables are relative to the repository's `mnemo_app/src/` directory unless linked explicitly.

## 1. Runtime and source organisation

The frontend uses React 19.3.0, React Native 0.88.1, Expo SDK 58 and TypeScript 6.0.3, with the resolved versions recorded in the [lockfile](../mnemo_app/package-lock.json). Expo Router supplies file-based navigation and React Native Web supports browser rendering. The [TypeScript configuration](../mnemo_app/tsconfig.json) enables strict checking and defines source and asset aliases. The [Expo configuration](../mnemo_app/app.json) specifies static web output, portrait orientation and the native splash screen configuration.

| Directory | Responsibility |
|---|---|
| `app/` | Route screens and root layout |
| `components/` | Presentation, editing controls, navigation and help |
| `hooks/` | Stateful workflow coordination and reusable React logic |
| `context/` | Shared application settings, drawer requests and help state |
| `services/` | HTTP client, generation workflows, local persistence and Major catalogue operations |
| `utils/` | Validation, inheritance, naming, phonetics and collision helpers |
| `config/` | Navigation tree and list configuration |
| `types/` | Regular list and settings contracts |
| `data/` | Major catalogue, pronunciation resources and declarations |
| `i18n/` | Translation dictionaries and localised item metadata |
| `theme/`, `styles/` | Colour palettes, style adaptation and typography |

The separation is pragmatic rather than a strict layered framework. The regular editor delegates most workflow logic to a controller hook; the Major screens also coordinate their own operations. There is no additional global state management library.

## 2. Application shell and routing

[`app/_layout.tsx`](../mnemo_app/src/app/_layout.tsx) is the root layout. It loads eight font faces, waits for the font loading result, and permits rendering with fallback fonts if loading fails. The native splash overlay hides the native splash screen and animates out; the web implementation returns no overlay. The shell wraps all stack screens in the shared drawer and mounts the help controls above the current page.

```mermaid
flowchart TD
    R[RootLayout] --> A[AppSettingsProvider]
    A --> T[ThemeScrollbarSync]
    A --> N[Navigation ThemeProvider]
    N --> D[Mode1DrawerNavigationProvider]
    D --> H[HelpProvider]
    H --> V[Application shell]
    V --> M[MnemoDrawer]
    M --> S[Expo Router Stack]
    V --> P[HelpPopover]
    V --> F[FloatingHelpButton]
    V --> O[AnimatedSplashOverlay]
```

The Expo Router navigation theme follows the system colour scheme. Mnemo's own theme is separately controlled by application settings. The stack uses `headerShown: false` because Mnemo supplies its own header and navigation shell.

| Route | Screen | Responsibility |
|---|---|---|
| `/` | [`index.tsx`](../mnemo_app/src/app/index.tsx) | Regular Symbol Lists |
| `/settings` | [`settings.tsx`](../mnemo_app/src/app/settings.tsx) | Application preferences |
| `/major/assignment` | [`major/assignment.tsx`](../mnemo_app/src/app/major/assignment.tsx) | Configurable phonetic assignments |
| `/major/list` | [`major/list.tsx`](../mnemo_app/src/app/major/list.tsx) | Major list editor |
| `/about/method` | [`about/method.tsx`](../mnemo_app/src/app/about/method.tsx) | Learning concept |
| `/about/research` | [`about/research.tsx`](../mnemo_app/src/app/about/research.tsx) | Research information |
| `/about/project` | [`about/project.tsx`](../mnemo_app/src/app/about/project.tsx) | Project overview |
| `/explore` | [`explore.tsx`](../mnemo_app/src/app/explore.tsx) | Retained Expo example route; not a Mnemo learning mode |

The drawer disables the planned Mode 2 and Mode 3 entries. Major navigation is conditional on the loaded settings; the Major screens also guard access when the feature is disabled. This is a UI feature gate, not an authentication boundary.

## 3. Navigation and shared state

[`MnemoDrawer.tsx`](../mnemo_app/src/components/navigation/MnemoDrawer.tsx) renders the hierarchical [`MODE1_DRAWER_TREE`](../mnemo_app/src/config/mode1DrawerTree.ts). The tree defines regular list destinations and Major routes. The internal `ListType` union contains `numbers`, `letters` and `science`; IT is nested within science, even though the public overview presents it as a separate knowledge area. Regular list leaves carry a type and subtype rather than a distinct URL for every list.

| Context | State and actions | Lifetime |
|---|---|---|
| [`AppSettingsContext`](../mnemo_app/src/context/AppSettingsContext.tsx) | Settings, load flag, partial updates | Shared across routes; settings persisted |
| [`Mode1DrawerNavigationContext`](../mnemo_app/src/context/Mode1DrawerNavigationContext.tsx) | Active list, pending request, request identifiers | Shared across routes in the running application |
| [`HelpContext`](../mnemo_app/src/context/HelpContext.tsx) | Help activation, selected topic and measured anchor rectangle | In-memory UI state |

The interface defaults to English on a fresh setup. German is available in settings, and Major System word languages are chosen independently.

The navigation context starts with `numbers/zeroToHundred`. `requestList` assigns a monotonically increasing request identifier; `finishRequest` clears only the matching pending request. The active destination survives regular editor remounts within the root provider lifetime, but is not itself saved as a persistent setting for a new application session.

```mermaid
sequenceDiagram
    actor U as User
    participant D as Drawer
    participant N as Navigation context
    participant H as HomeScreen
    participant C as Mode 1 controller
    U->>D: Choose regular list
    D->>N: requestList(type, subtype)
    D->>H: Navigate to root route
    N-->>H: Pending request with ID
    H->>C: selectListDestination
    C->>C: Save pending changes if required
    alt Save succeeds or no save needed
        C->>C: Open saved list or request template
        C-->>H: Selection accepted
        H->>N: setActiveList
    else Save fails or selection is blocked
        C-->>H: Selection rejected
    end
    H->>N: finishRequest(ID)
```

Selection acceptance is not a guarantee that an asynchronous template request has succeeded. The controller rejects unavailable destinations, checks settings and list readiness, and prevents list changes during full-list generation. Template request IDs prevent obsolete results from overwriting a newer selection. The drawer uses `router.navigate` to reuse an existing stack screen where possible. The save-before-switch guard specifically applies to regular list destination changes; it is not a global guarantee for every route transition.

### Responsive navigation

The drawer uses a desktop breakpoint of 820 layout units. On wider windows it can occupy a 274-unit side panel. On narrower windows it overlays the content and uses the smaller of 274 units or 88% of the window width. Both drawer states initially start closed. An Android hardware back handler closes the mobile drawer when it is open. A separate native compact-layout condition uses `Platform.OS !== 'web'` and width below 600. The web layout is not automatically equivalent to the compact native layout at the same width.

## 4. Regular Symbol Lists

[`HomeScreen`](../mnemo_app/src/app/index.tsx) composes the regular editor. Its local responsibilities include expanded category state, scroll positioning, forwarding drawer requests and rendering controller state. [`useMode1Controller`](../mnemo_app/src/hooks/useMode1Controller.ts) coordinates the regular list workflow, including selection, saved lists, item updates, generation, inheritance, dialogs and autosave.

| Component | Responsibility |
|---|---|
| [`SymbolCategorySelector`](../mnemo_app/src/components/mode1/SymbolCategorySelector.tsx) | Expandable selection of `general`, `famousPeople`, `fictionalCharacters` and `superheroes` |
| [`ListGenerationControls`](../mnemo_app/src/components/mode1/ListGenerationControls.tsx) | Generate all or remaining entries, cancel generation and clear list controls |
| [`MnemonicListEditor`](../mnemo_app/src/components/mode1/MnemonicListEditor.tsx) | Learning values, descriptions, editable mnemonic fields, warnings and item actions |
| [`Mode1Dialogs`](../mnemo_app/src/components/mode1/Mode1Dialogs.tsx) | Confirmation and reassignment dialogs |
| [`SharedMnemonicDialog`](../mnemo_app/src/components/mode1/SharedMnemonicDialog.tsx) | Decision when regenerating a shared mnemonic |

The controller supplies state and callbacks rather than letting each presentation component make its own generation or storage requests. The editor renders regular items using `map` within the home screen's `ScrollView`; it is not a virtualised regular-list implementation. It adapts field and action placement on compact native screens and places the learning symbol before its description for applicable non-code entries. Code-oriented lists retain specialised formatting. Inheritance controls and conflict warnings depend on the item metadata and settings.

### Controller responsibilities

| State or operation | Relevant implementation |
|---|---|
| Destination and initialisation | `openListSubtype`, `loadEmptyListTemplate`, `selectListDestination` |
| List contents | `items`, `savedLists`, `editingListId`, `symbolHistory` |
| Editing | `changeMnemonic`, `addMnemonic`, `removeMnemonic`, `toggleSharedInheritance` |
| Full-list generation | `generateList`, `activeGenerationRef`, `generationRequestIdRef` |
| Individual regeneration | `performRegenerateMnemonic`, `pendingRegenerationsRef`, `regeneratingItemIds` |
| Persistence | `hasUnsavedChanges`, `autosaveTimerRef`, `autosaveRevisionRef`, `saveCurrentListSilently` |
| Feedback | `error`, `loading`, `fillLoadingMode`, dialog state |

Initial list opening waits for settings and saved list loading. The controller looks for an existing list by type and subtype. If none exists, the template service supplies the learning values and metadata. Each new item receives a deterministic identifier based on type, subtype and value, and initially has an empty mnemonic field. Inheritance can populate applicable entries using existing saved associations.

### Generation and editing lifecycle

```mermaid
flowchart TD
    A[Generate all or remaining] --> B[Determine target items]
    B --> C[Generation service]
    C --> D[HTTP request and candidate results]
    D --> E[Apply shared inheritance]
    E --> F[Process related pairs]
    F --> G{Remaining mode?}
    G -->|Yes| H[Complete partially filled pairs]
    G -->|No| I[Check generation request ID]
    H --> I
    I -->|Current| J[Merge items and mark dirty]
    I -->|Obsolete| K[Ignore results]
    J --> L[Debounced autosave]
```

[`mode1GenerationService.ts`](../mnemo_app/src/services/mode1GenerationService.ts) selects and merges target items, prepares exclusions and coordinates pair requests. Remaining mode targets items without a non-empty mnemonic, not every empty additional field. Results are merged by learning value while retaining existing item identifiers. Cancelling full-list generation invalidates its request identifier and resets the loading state; it does not abort the underlying HTTP request or guarantee that intermediate pair requests stop.

Individual regeneration reserves a key based on item identifier and mnemonic index before sending a request. This prevents repeated requests for that exact key, while different keys can be processed concurrently. Paired items can affect each other when associations are added, removed or regenerated. Shared operators can require a user decision before regeneration. The UI and storage checks reduce conflicts, but do not guarantee uniqueness under every concurrent operation.

[`mode1SaveService.ts`](../mnemo_app/src/services/mode1SaveService.ts) prepares saved-list updates and synchronises applicable inherited associations. [`listStorage.ts`](../mnemo_app/src/services/listStorage.ts) persists the regular lists and checks new numerical conflicts with Major data. The controller debounces dirty edits by 500 ms and attempts to flush pending edits before a regular list change and when AppState becomes inactive or backgrounded. Incomplete associations are allowed in autosave. A revision check avoids marking a newer edit clean when an earlier save completes, but does not serialise all regular writes. Clearing a list removes mnemonic contents while retaining the learning items; deleting a saved list is a separate operation.

### API integration

The HTTP boundary is [`mnemonicApi.ts`](../mnemo_app/src/services/mnemonicApi.ts). All template, generation, pair and regeneration requests use `EXPO_PUBLIC_API_URL`. An unset development URL defaults to `http://localhost:3001`. Production builds require an explicit HTTPS URL, with HTTP allowed for explicit loopback testing. Configuration errors surface when a request is attempted, so static pages and offline workflows can load.

The adapter aborts template requests after 15 seconds and generation requests after 310 seconds, which leaves headroom for the backend's maximum configured AI deadline. It checks JSON response shapes and maps stable error codes to the existing German and English message catalogue. Paid requests have no automatic frontend retries. The controller clears loading state on failure and keeps existing associations available for manual editing. See [local setup](DEVELOPMENT.md#32-frontend-configuration) and [API errors](BACKEND.md#7-errors-and-validation-limits).

## 5. Major screens

The Major System uses a distinct local workflow. It does not use the regular generation controller or call an AI generation endpoint.

| Screen | Editing state and behaviour |
|---|---|
| Assignment | Loads German and English profiles, maintains editable drafts, validates assignments and offers a sample-word phonetic test |
| List | Loads profiles, stored entries and numerical conflicts; displays one of ten 100-number blocks in a `FlatList` |

The assignment screen queues valid profile updates, uses a 700 ms debounce and flushes on input blur and selected language changes. An actual assignment change advances its profile revision. Existing word associations are not automatically regenerated when a profile changes.

The list screen separates drafts from saved entries. It attempts one-time initialisation of the German-oriented catalogue, checks local conflicts, and commits eligible drafts on a 700 ms debounce or blur. Blank drafts remove entries; non-empty phonetic mismatches can be stored as manual exceptions and shown with validation warnings. Conflicts are treated separately from phonetic mismatches. The screen checks profile revisions and consults current storage before applying changes.

Restoring a German catalogue block is an explicit confirmed action and is restricted to compatible default assignment profiles. It can replace personal entries in that block, and conflicts or excluded fallback words may leave positions unassigned. English is supported as a primary word language for manual entries; an independent English default catalogue is not included. Changing the optional secondary language does not automatically reseed an already initialised catalogue.

The Major list and assignment editors use different local save coordination from the regular editor. In particular, clearing a pending timer on unmount is not equivalent to flushing drafts. Rapid navigation and overlapping edits remain areas for practical verification. Detailed phonetic rules, catalogue structure and persistence contracts belong in the [Major System](MAJOR_SYSTEM.md) and [Data Model](DATA_MODEL.md) documentation.

## 6. Settings, internationalisation and visual design

The settings provider loads normalised data through [`settingsStorage.ts`](../mnemo_app/src/services/settingsStorage.ts). Partial updates merge into the current state only after loading; a promise queue serialises persistence. The settings screen uses the same shared provider as the drawer and editor.

| Setting | Default | Role |
|---|---|---|
| `inheritanceMode` | `custom` | Individual inheritance, all on or all off |
| `language` | `de` | Interface and regular generation language |
| `theme` | `nightBlue` | Mnemo colour theme |
| `majorSystemEnabled` | `false` | Major feature visibility |
| `majorSystemLanguage` | `de` | Primary Major word language |
| `majorSystemSecondaryLanguage` | `null` | Optional distinct secondary word language |

[`translations.ts`](../mnemo_app/src/i18n/translations.ts) defines typed translation keys from the German dictionary, requires corresponding English keys, and supports named placeholders. Missing placeholder parameters remain visible. [`useI18n.ts`](../mnemo_app/src/i18n/useI18n.ts) binds translation to the current settings. [`scienceMetadata.ts`](../mnemo_app/src/i18n/scienceMetadata.ts) localises scientific and programming descriptions. List naming is handled by [`listName.ts`](../mnemo_app/src/utils/listName.ts). The Major word languages are independent of the interface language. Some internal error and historical template strings remain German; complete translation of every runtime message is not established.

### Theme system

[`palette.ts`](../mnemo_app/src/theme/palette.ts) defines four palettes: `classic`, `classicInverted`, `nightBlue` and `warmBeige`. The palettes specify semantic backgrounds, surfaces, text, borders, actions, danger colours and scrollbar colours. [`useThemeStyles.ts`](../mnemo_app/src/theme/useThemeStyles.ts) adapts existing styles without mutating the base style object. Classic uses original styles; other palettes map selected colour properties heuristically. This is not a complete token-only styling system.

| Selected colour role | Night Blue |
|---|---|
| Background | `#151A34` |
| Panel | `#1A2340` |
| Card | `#222E50` |
| Text | `#F8F9FF` |
| Muted text | `#BFCAE6` |
| Primary action | `#3956AC` |
| Accent | `#88AAFF` |
| Danger | `#FF9B9B` |

[`ThemeScrollbarSync.tsx`](../mnemo_app/src/theme/ThemeScrollbarSync.tsx) updates web CSS variables and registers scrollbar styles in the document. It guards against native execution and absent browser DOM access. Native scrollbars retain system behaviour.

### Typography

[`typography.ts`](../mnemo_app/src/styles/typography.ts) defines reusable text roles and font names. Figtree is used for body and interface text, Source Serif 4 for brand and display roles, and JetBrains Mono for code-oriented roles. Special symbol styles deliberately omit an explicit family to retain system fallback for mathematical, Greek and Hebrew glyphs. These design choices do not by themselves establish accessibility compliance.

## 7. Contextual help and informational content

The help system uses [`FloatingHelpButton`](../mnemo_app/src/components/help/FloatingHelpButton.tsx), [`HelpSpot`](../mnemo_app/src/components/help/HelpSpot.tsx) and [`HelpPopover`](../mnemo_app/src/components/help/HelpPopover.tsx). Help spots appear only in help mode; selecting one measures its window rectangle and selects a bilingual topic from [`helpTopics.ts`](../mnemo_app/src/components/help/helpTopics.ts). The popover uses the pure [`getHelpCardPlacement`](../mnemo_app/src/components/help/helpLayout.ts) helper to account for viewport dimensions, safe areas and measured card height. Long content can scroll. Route and viewport changes clear obsolete anchors, and selected controls disable normal interactions while help mode is active.

The three informational routes use [`AboutPage.tsx`](../mnemo_app/src/components/about/AboutPage.tsx) with section-specific content. The main content components are `LearningMethodGuide`, `ResearchEvidence` and `ProjectOverview`; research references are maintained in [`researchCatalog.ts`](../mnemo_app/src/components/about/researchCatalog.ts). The research page presents informational content, not results from an empirical Mnemo study.

## 8. Platform boundaries and hosted web demonstration

The baseline uses a shared source tree, with platform-specific variants for selected template utilities and splash behaviour. Native layouts, browser layouts, keyboard handling, scrollbars and font fallback must still be verified separately. The [Expo configuration](../mnemo_app/app.json) selects `web.output: static`; this is a configuration for web export, not evidence that a deployed build has been tested.

Phase F uses `npm run build:web` for Render static builds with an explicit public HTTPS API origin and `npm run build:web:local` for loopback previews. The API origin is embedded at build time. Render rewrites the extensionless paths to their corresponding exported HTML files. Local Major editing and settings can work without a backend. Regular templates require Express and the hosted demo disables live AI. [Deployment guide](DEPLOYMENT.md)

## 9. Maintenance and verification priorities

| Area | Consideration |
|---|---|
| Controller size | Separate editing, generation and persistence responsibilities further if growing complexity justifies it |
| Regular list rendering | Measure larger lists before deciding whether to introduce virtualisation |
| Navigation and autosave | Test rapid transitions, overlapping writes and pending Major drafts |
| Concurrent generation | Test independent and paired regeneration with overlapping exclusion snapshots |
| Historical components | Check usage and regression-test dependencies before removal |
| Internationalisation | Extend typed keys, metadata and word-language resources consistently |
| Accessibility | Test keyboard navigation, focus, screen readers, contrast and real device rendering |
| Future content | Extend list contracts, drawer definitions and category selection together with server definitions; expand Major catalogues per supported language combination |

Some of the points above are potential issues identified through static source inspection, not reproduced runtime defects. The historical `LearningMethodDemo`, `MajorPlaceholder`, earlier selector/navigation components and Expo template files should not be removed merely because they are absent from the primary workflow. Some are still referenced by historical tests or routes.

The baseline regression suite has documented results of 66 passing scripts, zero failures and one intentionally skipped runner. Relevant frontend checks include inheritance, native mnemonic actions, responsive help, navigation, themes, Major manual entries and language integration. These combine functional, simulated and static checks; they do not prove full runtime coverage. No new build, device test or complete type check is claimed by this document.

## 10. Working with the frontend

The [frontend package definition](../mnemo_app/package.json) contains the development and test commands. Use `npm ci` for installation, `npm start` for development, and `npm run web` for browser development from `mnemo_app/`. Use `npm test` or `npm run test:frontend` for automated checks and `npx --no-install tsc --noEmit` for a separate project-wide type check after installation. The inherited `reset-project` script is not a safe routine maintenance command for Mnemo.

Consult the [project overview](../README.md) for initial setup and the [system architecture](ARCHITECTURE.md) for system-wide responsibilities. When adding a feature, update the relevant typed contracts, UI behaviour, translations and regression tests together. The detailed API, persistence, Major System and development instructions are maintained in their respective specialist documents as they become available.

## List export on web and native

Both editors provide Export beside the list title. The web action uses a responsive text or icon trigger and a body-level menu for browser downloads. Native builds use an icon, a themed modal and the Android or iOS share sheet for TXT, CSV and JSON. Modal dismissal completes before the iOS share sheet is presented. Word is available on web. PDF requires the local font bundle, and native Word and PDF are withheld pending runtime verification.

Exports read the live editor snapshot, including unsaved edits and visible inherited associations. Major export covers all 1,000 positions in the active Major language. Serializers run locally and leave stored lists intact. [Format and delivery details](DATA_MODEL.md#12-list-export-and-exchange)
