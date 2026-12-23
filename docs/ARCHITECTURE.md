# System Architecture

[Back to project overview](../README.md) | [Technical roadmap](ROADMAP.md)

**Application baseline:** `v1.0.1` (`8035534a6e938a66bdf37b094d76f708a37310bc`). This document describes the frozen Mode 1 implementation. Documentation commits may follow this tag without changing the application version.

## 1. Scope and architectural approach

Mnemo is a component-based, cross-platform mnemonic learning application with a separate Node.js backend and local data persistence. The repository contains two independently managed npm projects, `mnemo_app` and `mnemo_server`.

The frontend is responsible for interaction, application workflows and personal learning data. The backend supplies regular learning list templates and optional AI-assisted mnemonic generation. The Major System uses local catalogue and phonetic data instead of an external generation service.

This is a functional client-server architecture with a separation of responsibilities through components, hooks, contexts, services and utilities. It is not a strict implementation of Clean Architecture, MVC or a microservice architecture. The backend is a single Express application. Mode 3 Training runs entirely on the client. Mode 2 Dreamscapes is planned.

## 2. System context

```mermaid
flowchart TD
    U[User on web or mobile] --> F[Mnemo frontend]
    F --> R[Regular Symbol Lists]
    F --> M[Local Major System]
    F --> S[Application settings]
    R --> C[Mode 1 controller and services]
    M --> P[Catalogue, phonetics and editing services]
    C --> L[(Local AsyncStorage)]
    P --> L
    S --> L
    C <-->|HTTP and JSON| B[Express backend]
    B --> T[Predefined list templates]
    B <-->|Generation requests| O[OpenAI API]
```

The diagram describes responsibilities and principal communication paths rather than a complete import graph. Local data remains within the client persistence layer unless selected values are needed as input to a generation request. The backend does not provide a central store of personal mnemonic lists.

| Boundary | Responsibility | Technology |
|---|---|---|
| Client | Presentation, navigation, application state, editing, validation and saving | React, React Native, Expo, TypeScript |
| Local persistence | Saved regular lists, settings and Major data | AsyncStorage, JSON |
| Server | Regular templates, generation instructions, batching and response checks | Node.js, Express, JavaScript |
| External AI service | Optional generation of regular mnemonic words and related pairs | OpenAI Responses API |

## 3. Frontend organisation

The root layout composes application settings, the navigation theme, drawer navigation state and contextual help around the Expo Router stack. Screens and reusable components present the UI, while hooks and services coordinate operations. Not every screen follows an identical layering pattern: the Major screens also coordinate their own editing state and persistence workflows.

| Responsibility | Representative source |
|---|---|
| Application shell and routing | [`_layout.tsx`](../mnemo_app/src/app/_layout.tsx) |
| Drawer navigation | [`MnemoDrawer.tsx`](../mnemo_app/src/components/navigation/MnemoDrawer.tsx), [`mode1DrawerTree.ts`](../mnemo_app/src/config/mode1DrawerTree.ts) |
| Regular list screen and workflow | [`index.tsx`](../mnemo_app/src/app/index.tsx), [`useMode1Controller.ts`](../mnemo_app/src/hooks/useMode1Controller.ts) |
| Shared settings | [`AppSettingsContext.tsx`](../mnemo_app/src/context/AppSettingsContext.tsx) |
| Generation and save preparation | [`mode1GenerationService.ts`](../mnemo_app/src/services/mode1GenerationService.ts), [`mode1SaveService.ts`](../mnemo_app/src/services/mode1SaveService.ts) |
| HTTP communication | [`mnemonicApi.ts`](../mnemo_app/src/services/mnemonicApi.ts) |
| Major screens | [`assignment.tsx`](../mnemo_app/src/app/major/assignment.tsx), [`list.tsx`](../mnemo_app/src/app/major/list.tsx) |
| Data contracts | [`types/`](../mnemo_app/src/types/) |

Internationalisation, contextual help, themes and typography are shared concerns. App interface language and Major word languages are independently configurable. The regular list domain uses three top-level `ListType` values (`numbers`, `letters`, `science`); IT is grouped under science in the data model and navigation tree. The README presents IT separately as a knowledge area.

## 4. Principal runtime workflows

### 4.1 Opening a regular learning list

```mermaid
sequenceDiagram
    actor U as User
    participant C as Mode 1 controller
    participant L as Local list state
    participant A as HTTP client
    participant B as Express backend
    U->>C: Select list subtype
    C->>L: Find saved list by type and subtype
    alt Saved list exists
        L-->>C: Stored associations
    else No saved list
        C->>A: Request template
        A->>B: GET list template
        B-->>A: Template metadata
        A-->>C: Template items
        C->>C: Prepare empty associations
    end
    C-->>U: Display editor
```

Previously saved lists are opened from locally loaded data. New regular templates require the backend, but the template endpoint does not invoke AI. Template request identifiers help prevent obsolete responses from replacing a newer selection. The controller attempts to save pending changes before changing list destinations.

### 4.2 Optional AI-assisted generation

```mermaid
sequenceDiagram
    actor U as User
    participant C as Controller
    participant G as Generation service
    participant B as Express backend
    participant O as OpenAI API
    participant L as Local persistence
    U->>C: Generate all or unassigned items
    C->>G: Target items, categories and context
    G->>B: Generation request and exclusions
    loop Batches and bounded conflict retries
        B->>O: Structured generation request
        O-->>B: Candidate mnemonic words
        B->>B: Check structure and conflicts
    end
    B-->>G: Generated items and metadata
    G-->>C: Prepared items
    C->>C: Apply inheritance and pair workflows
    Note over C,B: Pair workflows may make further API calls
    C->>C: Check request identity and merge results
    C-->>U: Update editor
    C->>L: Debounced autosave
```

The generation service collects exclusions from current associations, saved lists and generation history. For numerical generation this can include existing Major words. The backend uses batched requests and bounded retries for rejected candidates. The controller applies inheritance and, where required, requests related pairs or missing pair partners before merging the results.

The external service receives generation inputs, including learning values and mnemonic exclusions. Local persistence therefore does not imply that all mnemonic data always remains on the device. A stale-request guard prevents selected obsolete results from being applied; it is not an end-to-end cancellation guarantee for network requests or external processing.

### 4.3 Local Major System

```mermaid
flowchart TD
    U[User opens Major editor] --> P[Load language profiles and saved entries]
    P --> I[Check one-time catalogue initialisation]
    I --> E[Editable Major entries]
    E --> D[Manual draft]
    D --> V[Phonetic assessment and conflict checks]
    V --> W[Local write queue]
    W --> L[(Language-specific Major storage)]
```

The German-oriented catalogue covers 0 to 999 and may use English fallback words. First-time provisioning respects the applicable default assignments, previously saved entries and blocked words. The seed marker is written after persistence so that a deliberate deletion is not silently reversed by repeated initialisation. An independent English default catalogue is not included in this milestone.

Manual entries undergo local assessment and conflict checks. A phonetic mismatch can be retained as a manual exception with a visible warning; it is not equivalent to a storage failure. No Major generation endpoint or external AI generation is involved. The regular and Major number systems nevertheless share a collision boundary: their storage and generation workflows consult existing numerical associations to reduce new overlaps.

Relevant implementation: [`majorDefaultInitialization.ts`](../mnemo_app/src/services/majorDefaultInitialization.ts), [`majorManualEntry.ts`](../mnemo_app/src/services/majorManualEntry.ts), [`majorListStorage.ts`](../mnemo_app/src/services/majorListStorage.ts) and [`majorPhonetics.ts`](../mnemo_app/src/utils/majorPhonetics.ts).

## 5. Persistence and consistency boundaries

| Data domain | Persistence strategy | Coordination |
|---|---|---|
| Regular lists | Shared JSON array in AsyncStorage | Controller autosave, save-before-switch and background handling; new numerical conflicts checked before writing |
| Application settings | JSON settings object | Context state with sequential persistence queue |
| Major assignment profiles | Separate profile per primary language | Profile revision and editor save coordination |
| Major lists | Separate entry dictionary per primary language | Per-language read-modify-write queue |
| Major initialisation | Separate seed marker | Recorded after catalogue persistence |

The regular editor uses a 500 ms debounce; the Major list and assignment editors use 700 ms debounces. These are implementation settings, not durability guarantees. Separate queues and revision checks address selected concurrency concerns but do not create an atomic transaction across all storage keys. The application does not provide cross-device synchronisation, user accounts or a general user-facing export and import mechanism in this version. Source repository backups do not back up personal AsyncStorage content.

## 6. Deployment and trust boundaries

For local development, Expo serves the application bundle and Express provides the API on port 3001 by default. The frontend obtains its API address from `EXPO_PUBLIC_API_URL`, with a development-only fallback to `http://localhost:3001`. A physical mobile device needs a reachable host address rather than its own localhost. Expo's development port is separate from the API port.

The server requires `OPENAI_API_KEY` only when AI is enabled. Templates and health checks work with AI disabled and without a key. Client environment variables prefixed with `EXPO_PUBLIC_` are public build-time values.

Phase E places request-size checks, exact browser-origin policy, safe proxy defaults and route-specific rate limits at the Express boundary. AI handlers validate against existing list definitions and share a provider wrapper that reserves in-process allowances and propagates deadlines and cancellation. The health endpoint responds independently of OpenAI. Application authentication and shared quotas remain future deployment work. See the [backend configuration](BACKEND.md#2-runtime-configuration).

| Operation | Backend needed | External AI request needed |
|---|---|---|
| Open or edit existing regular lists | No | No |
| Load a new regular template | Yes | No |
| Generate or regenerate regular mnemonics | Yes | Yes |
| Use the local Major System | No | No |
| Change settings or view informational content | No | No |

These distinctions assume the application itself is already available. They are not a guarantee that every feature of a development build is accessible without its development server.

### Phase F web demonstration

The public preview runs on a Render Static Site for route-specific Expo HTML and assets, with a separate Node.js Web Service for Express. The hosted build requires an explicit HTTPS API origin. The API listens on Render?s assigned port and restricts browser access to the configured frontend origin. The hosted demo disables AI and proxy trust. [Deployment guide](DEPLOYMENT.md) ? [Security status](SECURITY.md)

## 7. Architectural trade-offs and open verification areas

| Current choice | Benefit | Limitation or open question |
|---|---|---|
| Shared frontend codebase | Common implementation across web and mobile targets | Platform-specific rendering and device behaviour still require testing |
| Local personal data | No account infrastructure needed for current workflows | No cross-device recovery or synchronisation |
| Server-side templates | Central definition of regular learning domains | New templates require a reachable server |
| Optional AI assistance | Flexible suggestions while preserving manual editing | External availability, variable suggestion quality and usage costs |
| Local Major catalogue | Predictable initial content without external generation | Additional language combinations require curated catalogue data and validation |
| Central Mode 1 controller and server module | Workflows are coordinated in known locations | Growing responsibilities may justify further modularisation |

Static inspection identifies several areas for additional verification: overlapping regular list writes, parallel mnemonic or pair requests, and Major draft handling when navigating rapidly. These are potential risks, not reproduced defects in this document. The recorded v1.0.1 regression suite has 66 passing scripts and one intentionally skipped redundant runner. It does not establish full runtime coverage or scientific effectiveness.

## 8. Architectural direction

The intended expansion includes additional learning list types, mnemonic categories, interface and mnemonic languages, and dedicated Major default catalogues for each supported language combination. These extensions will involve the list definitions, metadata, navigation, data contracts and local catalogue services; they are not merely new UI labels.

Training uses local source adapters and isolated session models. Dreamscapes will require their own workflows and data model. Future user accounts and synchronisation will require explicit decisions concerning identity, persistent storage, migrations, conflict resolution and access control. Production hosting will require security, cost control, operational monitoring and privacy measures. No specific database, authentication provider or cloud platform is selected by this document.

A reproducible research version will also require stable workflows and clearly defined data collection appropriate to the study design. Technical reliability is a prerequisite for meaningful empirical evaluation, not evidence of learning effectiveness in itself.

## 9. Implementation references

The source paths above are relative to the intended location `docs/ARCHITECTURE.md`. The main server implementation is [`mnemo_server/index.js`](../mnemo_server/index.js); language instructions are in [`aiLanguage.js`](../mnemo_server/aiLanguage.js). Dependency requirements and resolved versions are recorded in the frontend and backend package definitions and lockfiles.

Detailed [frontend workflows](FRONTEND.md), [API contracts](BACKEND.md), [persistence schemas](DATA_MODEL.md), [phonetic rules](MAJOR_SYSTEM.md), [test procedures](TESTING.md) and [development instructions](DEVELOPMENT.md) belong in the corresponding specialist documentation. This overview deliberately does not duplicate those details.

### Local training boundary

Training source adapters read ordinary and Major lists, apply the existing inheritance rules and copy immutable session entries. Major default catalogues can be projected without seeding storage. A source is independent of the recall engine and future Dreamscape sources can supply equivalent practice entries.

The canonical letter metadata in `mnemo_server/letterPhonetics.json` is projected into the frontend by the offline alphabet generator. The files are checked against each other and the backend inventories. Greek and Hebrew cues use established traditional letter names, including Hebrew final forms. Modern sound approximations are recorded separately. For example, Beta stays in the traditional B group even though modern Greek commonly pronounces it as V. Latin generation follows the character’s Latin initial, while Greek and Hebrew generation use the first letter of the established name in the requested mnemonic language. The curated sound groups guide distractor choice without any runtime provider request.

Server generation and single-letter regeneration add the canonical character, localized name and permitted initial to the existing prompt. Initials are validated with locale-aware case comparison inside the existing bounded batch retry. The mnemonic language preference can follow the interface or explicitly choose German or English for new words. Existing saved associations are unaffected by language changes.

Pure recall and Survival transitions receive events and timestamps from the UI. The Survival UI owns the monotonic deadline, visibility and focus handling and applies the same engine to all three variants. An interrupted memorization round ends without revealing its target. Only explicitly selected summary fields cross the AsyncStorage boundary. Offline alphabets are generated from canonical backend templates by the local `generate-training-alphabets.mjs` script and verified for parity in regression tests. Training has no provider or backend dependency at runtime.
