# Mnemo

**A personalised mnemonic learning system**

*Encode. Connect. Recall.*

**Development milestone:** `v1.0.1` | **Status:** Functional development prototype | **Implemented:** Mode 1: Symbol Lists

**Portfolio web demonstration:** Planned for Phase E; no public demo URL is available yet.

## Contents

- [Overview](#overview)
- [Mission](#mission)
- [Learning Concept](#learning-concept)
- [Application Modes](#application-modes)
- [Features](#features)
- [Example Use Case](#example-use-case)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Repository Structure](#repository-structure)
- [Technical Documentation](#technical-documentation)
- [Getting Started](#getting-started)
- [Testing and Quality Assurance](#testing-and-quality-assurance)
- [Scientific Foundations](#scientific-foundations)
- [Development Status and Roadmap](#development-status-and-roadmap)
- [Current Limitations](#current-limitations)
- [Licence and Third-Party Resources](#licence-and-third-party-resources)

## Overview

Mnemo is a cross-platform mnemonic learning application designed to make established memory techniques accessible through a personalised and practical approach.

Its central concept is the transformation of abstract information into familiar mental images. By assigning concrete mnemonic words to numbers, letters, scientific notation and other symbolic information, learners can develop a personal repertoire of associations to practise, recall and apply to more complex learning material.

The application is designed around three complementary principles: **Encode, Connect and Recall**. The current development milestone implements Symbol Lists, the first of three planned application modes. Training and Dreamscapes are intended to extend this foundation through retrieval practice and narrative and spatial memory environments.

Artificial intelligence serves as an optional tool for generating mnemonic suggestions. Users retain control over their associations and can create and modify them manually. Mnemonic symbols are words representing mental images, not generated image files or emojis.

## Mission

Mnemo seeks to bridge the gap between learning science and everyday learning practice by making mnemonic techniques accessible through a structured, adaptable digital environment.

At the heart of Mnemo lies imagination. Rather than prescribing a single set of associations, the application encourages learners to develop their own mental images, connections and strategies according to their individual preferences and interests. The aim is to reduce practical barriers to using memory techniques so learners can focus on building, practising and applying their associations.

The project also aims to provide a foundation for future empirical research into mnemonic techniques in digital learning environments. Its underlying methods draw on existing research, but the effectiveness of Mnemo as an integrated learning system remains to be evaluated.

## Learning Concept

| Principle | Description |
|---|---|
| **Encode** | Transform abstract information into familiar mental images. |
| **Connect** | Establish relationships between images through associations, stories and spatial environments. |
| **Recall** | Actively retrieve associations and strengthen them through practice. |

These principles complement one another rather than defining a mandatory sequence. Learners can combine them according to their learning material, preferences and objectives.

The concept draws on associative learning, paired-associate learning, visual encoding, peg systems, the Major System, chunking, story and linking methods, the method of loci, active recall and spaced repetition. The approaches have been investigated to varying extents; their specific combination within Mnemo is a project concept, not an independently validated learning method.

## Application Modes

| Mode | Primary focus | Status |
|---|---|---|
| Mode 1: Symbol Lists | Building personal mnemonic associations | Implemented |
| Mode 2: Training | Strengthening and applying associations | Planned |
| Mode 3: Dreamscapes | Connecting information through narratives and spatial environments | Planned |

### Mode 1: Symbol Lists

Users assign concrete mnemonic words to abstract learning items. These associations can be created manually or with optional AI assistance, modified individually and reused across related lists where supported. A local Major System provides an alternative, phonetically structured approach to numerical encoding.

### Mode 2: Training (planned)

The intended training mode will focus on active retrieval in both directions, distributed practice, recall of sequences and application of established associations to new learning tasks. The objective is to move beyond passive review. The exact training and repetition algorithms remain to be designed.

### Mode 3: Dreamscapes (planned)

Dreamscapes are intended as customisable mental memory environments inspired by story and linking methods and the method of loci. Familiar images from Mode 1 may be arranged in stories, rooms, landscapes or along routes.

Unlike the classical method of loci, which commonly uses fixed locations along a familiar route, Dreamscapes are intended to accommodate imagined environments of the learner's own design. This is a related but distinct approach whose effectiveness requires separate investigation.

## Features

The following features are implemented in `v1.0.1`.

### Personalised Symbol Lists

| Learning domain | Predefined lists | Learning positions |
|---|---:|---:|
| Numbers (0 to 100; multiples of 1,000 up to 20,000) | 2 | 121 |
| Letters (Latin, Greek and Hebrew) | 5 | 127 |
| Scientific notation (mathematics, physics and chemistry) | 3 | 64 |
| Information technology (IT symbols, Bash, Git, Python and coding syntax) | 5 | 335 |
| **Total** | **15** | **647** |

These counts describe available positions in predefined templates, not the number of unique or populated personal associations. Information technology lists are grouped separately in the interface, although their internal list type is `science`.

- Create and edit personal associations, with multiple mnemonic words per supported learning item.
- Generate complete regular lists, fill unassigned learning items or regenerate individual suggestions using optional AI assistance.
- Select mnemonic categories: General, Famous People, Fictional Characters and Superheroes.
- Generate related mnemonic pairs for supported items and use exclusion lists to reduce repeated suggestions.
- Reuse associations for shared operators across related lists through configurable inheritance rules. Global settings allow custom, all enabled or all disabled inheritance.

### Major System

- Editable predefined catalogue covering the numbers 0 to 999, with 982 single-word positions and 18 structured two-word reserve positions.
- Configurable phonetic assignments and separate German and English assignment profiles.
- German-oriented default catalogue with optional English fallback words. A complete English-only default catalogue is not yet available.
- Local phonetic validation, duplicate checks and manual sound-code exceptions with visible warnings.
- Local editing, saving and catalogue initialisation without backend communication or AI generation.

The predefined catalogue is an editable starting point, not a mandatory or independently linguistically validated list. Actual populated positions may depend on language settings, phonetic profiles and existing associations.

### Interface and Persistence

- Shared frontend for web and mobile target platforms, with responsive layouts.
- German and English interfaces, four selectable visual themes and collapsible drawer navigation.
- Contextual help and information pages about learning methods, research and the project.
- Automatic local saving of mnemonic lists, Major System profiles and application settings.

Further mnemonic categories, learning list types and dedicated Major System catalogues for each supported language combination are planned.

## Example Use Case

Consider the sequence `074208`. A learner who has previously established personal numerical associations could use the following approach:

| Number pair | Personal mnemonic association |
|---|---|
| 07 | Lighthouse |
| 42 | Elephant |
| 08 | Rocket |

1. **Segment:** Divide the digits into `07 | 42 | 08`.
2. **Encode:** Retrieve the familiar mental image for each pair.
3. **Connect:** Imagine an elephant standing on top of a lighthouse and launching a rocket into the sky. Alternatively, place the images along a familiar or imagined route.
4. **Recall:** Reconstruct the scene without looking at the original sequence, translate the images back into numbers and recover `074208`.

The associations are illustrative, not fixed assignments or Major System encodings. The pairs `07` and `08` use the ordinary learning values 7 and 8 with leading zeroes for this example.

Segmentation alone is not necessarily chunking. A chunking effect may emerge as the pairs become familiar and are processed as unified representations. Mnemo currently supports creating and managing the underlying associations. Dedicated training exercises and Dreamscape environments are planned.

<!--
Screenshot integration: add a visible Screenshots section here after obtaining approved, genuine images of the documented version. Suggested paths: docs/screenshots/desktop-symbol-lists.png, docs/screenshots/major-system.png, docs/screenshots/mobile-symbol-lists.png. Check language, version and absence of sensitive data before publishing. Do not activate links until files exist.
-->

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, React Native, Expo SDK 57, React Native Web |
| Navigation | Expo Router |
| Programming languages | TypeScript (frontend), JavaScript ES modules (backend) |
| State management | React Hooks and React Context |
| Backend | Node.js, Express |
| AI integration | OpenAI SDK and Responses API |
| Persistence | AsyncStorage, JSON |
| Styling | React Native StyleSheet, CSS, custom theme system |
| Testing | Custom Node.js regression runner, assertions and mocked dependencies |
| Development | npm, Git, GitHub, Expo CLI |

The frontend uses TypeScript with strict type checking. Frontend and backend dependencies are managed separately. Their version requirements and resolved versions are recorded in the respective `package.json` and `package-lock.json` files.

## Architecture

Mnemo follows a component-based client-server architecture with local data persistence. Presentation, application control, data processing and external communication are separated into components, hooks, contexts, services and utilities.

```mermaid
flowchart TD
    U[User on web or mobile] --> UI[React Native and Expo frontend]
    UI --> R[Regular Symbol Lists]
    UI --> M[Local Major System]
    UI --> S[Application settings]
    R --> C[Controller and application services]
    M --> P[Local catalogue and phonetic validation]
    C --> V[Local storage and collision checks]
    P --> V
    V --> A[(AsyncStorage)]
    S --> A
    C <-->|HTTP and JSON| B[Node.js and Express backend]
    B --> T[Predefined list templates]
    B <-->|Optional generation| O[OpenAI API]
```

**Frontend:** Expo Router manages navigation. React components present the interface, hooks coordinate application workflows, and contexts manage shared state. Services and utilities handle generation requests, inheritance, validation and persistence.

**Backend:** Express provides six HTTP endpoints for server availability, list templates, normal mnemonic generation and regeneration, and related mnemonic pairs. AI requests use structured responses, exclusion lists and batching. The backend checks selected structural and duplication requirements; it cannot guarantee the semantic suitability of every suggestion. The OpenAI API key is configured on the server, not in the client.

**Local Major System:** Catalogue initialisation, phonetic evaluation and manual editing run locally. There is no Major System generation endpoint. Existing Major words may be included in exclusion lists sent during normal numerical AI generation to reduce collisions.

**Data persistence:** Lists and settings are stored locally using AsyncStorage and JSON, with compatibility mechanisms for selected earlier stored formats. There is currently no central database or cross-device synchronisation.

The architecture is a foundation for future extensions, not a fully generic framework. Additional learning domains, languages, catalogues, training, Dreamscapes and synchronisation will require further development.

## Repository Structure

The repository contains two separately managed npm projects. The tree below shows the main directories and selected files.

```text
mnemo/
  README.md
  CHANGELOG.md
  .gitignore
  docs/                       Technical and scientific documentation
  mnemo_app/
    assets/                   Visual resources
    scripts/                  Test runner and regression scripts
    src/
      app/                    Screens and routing
      components/             User interface components
      config/                 Configuration and navigation structure
      constants/              Shared constants
      context/                Shared application state
      data/                   Major catalogue and pronunciation data
      hooks/                  Application control and React logic
      i18n/                   Translations and localisation
      services/               Generation, processing and persistence
      styles/                 Typography and styling
      theme/                  Colour palettes and visual themes
      types/                  TypeScript data models
      utils/                  Validation and utility functions
      global.css              Web styling
    app.json
    package.json
    package-lock.json
  mnemo_server/
    index.js                  Server, API routes and generation logic
    aiLanguage.js             Language-specific generation instructions
    test-api-routes.mjs       API route and template checks
    package.json
    package-lock.json
```

## Technical Documentation

The following technical references describe the application source frozen at `v1.0.1` (`8035534a6e938a66bdf37b094d76f708a37310bc`). They were prepared after that tag and are maintained on the documentation and development branch. Planned extensions are identified separately from existing functionality.

| Document | Purpose |
|---|---|
| [System Architecture](docs/ARCHITECTURE.md) | System boundaries, workflows and architectural trade-offs |
| [Frontend](docs/FRONTEND.md) | Routing, interface components, shared state and editor workflows |
| [Backend and HTTP API](docs/BACKEND.md) | Server responsibilities, request and response contracts and AI processing |
| [Data Model and Local Persistence](docs/DATA_MODEL.md) | Record structures, storage keys, consistency and migration boundaries |
| [Major System](docs/MAJOR_SYSTEM.md) | Phonetic encoding, language profiles, catalogue and manual editing |
| [Testing and Quality Assurance](docs/TESTING.md) | Test inventory, reproducibility, limitations and release checks |
| [Development Guide](docs/DEVELOPMENT.md) | Setup, configuration, contribution workflow and troubleshooting |
| [Technical Roadmap](docs/ROADMAP.md) | Planned milestones, public demo and technical acceptance criteria |

Start with the architecture for a system overview or the development guide to work on the source. For the conceptual foundations and evidence review, see the [scientific documentation](#scientific-foundations) below.

## Getting Started

The current milestone is intended for trusted local development and evaluation, not public hosting. The planned portfolio web demonstration will require separate build, deployment and acceptance work.

### Prerequisites

- Node.js 24 LTS (24.3.0 or later within the 24.x release line is recommended), npm and Git.
- A web browser for web development.
- An OpenAI API key when backend AI is enabled. AI generation may incur API costs.
- For native development, an Expo SDK 57-compatible Expo Go installation or an appropriate development build. Android Studio and Xcode may be used for emulator and simulator development; the iOS simulator requires macOS.

A global Expo CLI installation is not required. Compatibility with the current distribution of Expo Go and availability of the configured OpenAI model should be checked when setting up the environment.

### 1. Clone and Install

```bash
git clone https://github.com/chepeda/mnemo.git
cd mnemo
cd mnemo_server
npm ci
cd ../mnemo_app
npm ci
cd ..
```

Repository access is required while the repository remains private. To work with the current development documentation, use `git switch develop` after cloning. To reproduce the frozen application source, use `git checkout --detach v1.0.1` instead, before installing dependencies. The root README and the technical documentation were prepared after that tag and are not included in the frozen source tree. Save or commit local changes before switching branches.

### 2. Configure Environment Variables

Copy [the backend template](mnemo_server/.env.example) to `mnemo_server/.env` and set your OpenAI key there for local AI generation. Set `AI_ENABLED=false` for template-only development without a key. Copy [the frontend template](mnemo_app/.env.example) to `mnemo_app/.env.local`. The template URL works for local browser development. For Expo Go on a physical device, use your computer's reachable LAN address. For a public build, set the backend's HTTPS URL before building.

Keep all secrets on the server. Expo includes `EXPO_PUBLIC_` variables in the client bundle. See [environment setup](docs/DEVELOPMENT.md#3-configure-local-environments) for device addresses and configuration errors.

### 3. Start the Backend

Open a terminal in `mnemo_server/`:

```bash
node index.js
```

Check server availability from another terminal or a browser:

```bash
curl http://localhost:3001/api/health
```

A successful response contains `ok: true` and `supportedLists`. The health check does not verify OpenAI credentials or model access. The root path `/` is not a health endpoint.

### 4. Start the Frontend

Open a second terminal in `mnemo_app/`:

```bash
npm start
```

Use the Expo development menu or the following commands to launch the relevant platform:

| Command | Purpose |
|---|---|
| `npm run web` | Web application |
| `npm run android` | Android development |
| `npm run ios` | iOS development on a compatible macOS environment |

For physical devices, ensure the computer and device can communicate on a trusted local network. The Expo development server typically uses port 8081, while the backend defaults to port 3001. These are separate connections. An Expo tunnel alone does not make the backend reachable. Test `http://<computer-ip>:3001/api/health` on the device, substituting the actual IP address.

For the standard Android Studio emulator, the host address is typically `10.0.2.2`. For the iOS simulator on the development computer, `localhost` can normally be used.

If an environment change is not reflected after reloading, stop Expo and restart it with:

```bash
npx expo start --clear
```

### Local Functionality and Safety

Previously saved regular lists, manual editing of existing associations, settings and the Major System do not require external AI requests. New regular list templates require the backend. AI generation additionally requires valid credentials, access to the configured model and internet connectivity.

The backend has no production authentication or usage controls. Do not expose it directly to the public internet. Do not run the inherited Expo `reset-project` script, as it can remove or relocate existing project files.

## Testing and Quality Assurance

Mnemo includes a custom Node.js regression suite combining unit tests, simulated integration tests and static source code checks. External dependencies are mocked where required, so the suite does not need real OpenAI requests or personal API credentials.

### Documented Results for v1.0.1

| Test group | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Frontend | 65 | 0 | 1 |
| Backend | 1 | 0 | 0 |
| **Total** | **66** | **0** | **1** |

One historical test runner (`test-b7-all.cjs`) is intentionally skipped because its constituent scripts are executed individually. These figures count scripts, not individual assertions or code coverage. The recorded repeat run used Node.js 22.16.0, TypeScript 5.8.3 and experimental TypeScript type stripping, rather than a fresh installation of the committed TypeScript 6.0.3 environment. It does not replace project-wide type checking.

Tests address inheritance, persistence, internationalisation, Major System phonetics and catalogue handling, simulated AI interactions, navigation, responsive layout, visual themes and contextual help. The Phase E checks also exercise all six API routes, validation, throttling, quotas, cancellation and bilingual failure messages with mocked dependencies. See [current Phase E verification](docs/TESTING.md#phase-e-verification) for the separate workspace results.

### Running the Tests

After installing dependencies, run the following commands from `mnemo_app/`:

```bash
npm test
```

When reproducing the documented run on Node.js 22.16.0, enable type stripping with `NODE_OPTIONS=--experimental-strip-types npm test` in Git Bash. Without that option, four Major scripts fail while loading TypeScript syntax. Newer compatible runtimes may not require the flag. See [Testing and Quality Assurance](docs/TESTING.md) for the runtime details, both recorded results and PowerShell instructions.

To run groups separately:

```bash
npm run test:frontend
npm run test:backend
```

The central runner (`mnemo_app/scripts/run-tests.cjs`) discovers scripts, executes them in separate Node.js processes and writes individual logs to a temporary directory. Neither the Expo application nor the regular HTTP server needs to be running. The standalone backend package's `npm test` script is still a placeholder; use the frontend runner for backend tests.

Run the separate TypeScript check from the same directory:

```bash
npx --no-install tsc --noEmit
```

Static source checks do not necessarily verify observable runtime behaviour. Full automated end-to-end testing, systematic coverage measurement, concurrency and device testing, performance evaluation and production security testing remain outstanding. Continuous integration is planned.

## Scientific Foundations

Mnemo is a research-informed application. Its design draws on cognitive psychology, memory research and mnemonic practice, rather than on a claim of demonstrated effectiveness for the application itself.

| Research area | Relevance to Mnemo |
|---|---|
| Paired-associate learning and imagery | Building associations between learning items and concrete mental representations. |
| Peg and phonetic mnemonic systems | Reusing established memory anchors and providing structured numerical encodings. |
| Chunking and numerical memory training | Organising familiar representations into meaningful units. |
| Retrieval practice and distributed learning | Informing the planned Training mode. |
| Narrative and spatial memory | Informing the planned Dreamscapes mode. |

Research supports retrieval practice and distributed practice across a range of learning conditions. Studies of imagery, peg systems, phonetic mnemonics and narrative or spatial strategies provide more task-specific findings. Research on supplied phonetic code words is particularly relevant to the planned language-combination-specific Major System catalogues, but does not validate Mnemo's actual catalogue contents. The classical method of loci provides a relevant research foundation for Dreamscapes; a recent meta-analysis also highlights limitations in the quality of existing evidence.

### Scientific Documentation

| Document | Purpose |
|---|---|
| [Learning Methods](docs/LEARNING_METHODS.md) | Scientific terminology, mnemonic encoding, application modes and worked learning examples |
| [Research](docs/RESEARCH.md) | Narrative evidence review, methodological limitations, reference register and candidate research questions |

The documents distinguish existing functionality from planned training and Dreamscapes, and research on constituent methods from untested Mnemo outcomes. They include a proposed research direction using a defined scientific learning list. The pilot protocol remains to be determined in Phase F.

### Selected Scientific References

| Publication | Research area |
|---|---|
| [Paivio (1965)](https://doi.org/10.1016/S0022-5371(65)80064-0) | Imagery and paired-associate learning |
| [Bower (1970)](https://doi.org/10.1016/S0022-5371(70)80096-2) | Relational imagery and associative learning |
| [Roediger (1980)](https://doi.org/10.1037/0278-7393.6.5.558) | Peg systems, linking methods and ordered recall |
| [Patton et al. (1991)](https://doi.org/10.1002/acp.2350050207) | Supplied and self-generated phonetic mnemonic words |
| [Pan et al. (2023)](https://doi.org/10.1038/s41539-023-00177-8) | Intensive digit-image mnemonic training and limited transfer |
| [Ericsson et al. (1980)](https://doi.org/10.1126/science.7375930) | Numerical memory training and encoding strategies |
| [Bower and Clark (1969)](https://doi.org/10.3758/BF03332778) | Narrative organisation and serial recall |
| [Dresler et al. (2017)](https://doi.org/10.1016/j.neuron.2017.02.003) | Mnemonic training and spatial memory |
| [Ondřej (2025)](https://doi.org/10.1111/bjop.12799) | Systematic review and meta-analysis of the method of loci |
| [Roediger and Karpicke (2006)](https://doi.org/10.1111/j.1467-9280.2006.01693.x) | Retrieval practice and long-term retention |
| [Cepeda et al. (2006)](https://doi.org/10.1037/0033-2909.132.3.354) | Distributed practice and retention intervals |
| [Dunlosky et al. (2013)](https://doi.org/10.1177/1529100612453266) | Comparative review of learning techniques |
| [Latimier et al. (2021)](https://doi.org/10.1007/s10648-020-09572-8) | Spacing retrieval practice and comparing schedules |
| [Tullis and Zhang (2026)](https://doi.org/10.1037/xap0000544) | Retrieval practice and mnemonic generation in chemistry learning |

This selection is illustrative, not a systematic literature review. Mnemo has not yet undergone controlled empirical evaluation. Future research aims to investigate the acquisition, retention and application of personal mnemonic associations and the benefits and limitations of integrating these approaches in a digital environment. Automated software tests do not establish learning effectiveness.

## Development Status and Roadmap

Version numbers refer to development milestones, not public app-store releases.

| Version | Milestone |
|---|---|
| `v0.1.0` | Initial development baseline |
| `v1.0.0` | First Symbol Lists milestone |
| `v1.0.1` | Major System refinement and manual sound-code exceptions |

See the [Changelog](CHANGELOG.md) for version details.

### Continued Expansion of Symbol Lists

Mode 1 is an initial functional milestone, not the final scope of the application. Planned expansion includes additional mnemonic categories, additional learning list types and knowledge domains, further interface and mnemonic languages, and a dedicated Major System default catalogue for each supported language combination. Catalogue quality, phonetic validation and personalisation will continue to be refined alongside other development work.

### Planned Milestones

| Milestone | Objective |
|---|---|
| Documentation | Prepare technical and scientific documentation. |
| Public repository and portfolio web demonstration (Phase E) | Review the repository and publish a verified, appropriately secured web demo. |
| Scientific study design | Define research questions, hypotheses, conditions and outcome measures. |
| Mode 2: Training | Implement retrieval exercises, distributed practice and application tasks. |
| Research version preparation | Establish a stable, reproducible version for research. |
| Pilot study | Investigate selected aspects of the learning concept and study feasibility. |
| Mode 3: Dreamscapes | Develop narrative and spatial memory environments. |
| Accounts and synchronisation | Introduce user accounts, central persistence and cross-device synchronisation. |
| Production readiness | Address security, privacy, reliability, hosting, scalability and costs. |
| Beta testing | Evaluate usability and functionality with external users. |
| Public launch | Prepare broader availability and distribution. |

The roadmap is a development direction, not a commitment to release dates. Research findings, technical requirements and user needs may change its scope or sequence. See the [technical roadmap](docs/ROADMAP.md) for dependencies and proposed acceptance criteria.

### Planned Portfolio Web Demonstration

Phase E aims to make the implemented application accessible in a browser without local installation, for portfolio readers and potential technical or research collaborators. This is a prototype demonstration, distinct from the later research version and production release. A static Expo web export can provide local Major System functionality and settings, but new ordinary templates currently require the backend. Live AI generation, if enabled, will require a separately verified and protected service with enforceable usage and cost controls. A restricted demonstration without live AI is an acceptable alternative.

The conservative hosted configuration serves regular templates with AI disabled. Production uses an exact browser-origin allowlist and explicit opt-in for AI. The hosting provider, demo scope and URL remain undecided. Web export and deployment verification are pending. See the [backend configuration](docs/BACKEND.md#2-runtime-configuration), [development guide](docs/DEVELOPMENT.md) and [demo verification criteria](docs/TESTING.md).

## Current Limitations

- Only Symbol Lists is implemented. The available lists, mnemonic categories and languages represent an initial selection.
- Local data is not synchronised across devices. User accounts, central persistence and a general user-facing export and import system are not yet available.
- Offline functionality is partial. New regular templates require the backend and AI generation requires external service access.
- AI suggestions vary in suitability and distinctiveness. Users can review and edit them.
- The Major catalogue is not independently linguistically validated. Phonetic rules and pronunciation data do not cover every word or dialect; manual review remains important.
- Production security, automated device testing and systematic performance and coverage measurements are outstanding. The current application is not production-ready. The public portfolio demo has not yet been deployed or accepted.
- The effectiveness of Mnemo itself has not yet been established through controlled research. The planned pilot study is a first investigation, not a guarantee of positive findings or definitive validation.

## Licence and Third-Party Resources

A project-wide licence for Mnemo has not yet been established. Its licensing status and third-party obligations are to be reviewed before public repository publication. This README does not grant an additional licence to the project source code.

Existing notices include:

- [Expo template MIT licence](mnemo_app/LICENSE), retained from the original frontend template.
- [CMU Pronouncing Dictionary licence notice](mnemo_app/src/data/LICENSE_CMUdict.txt) for the English pronunciation data. See the [local lexicon notes](mnemo_app/src/data/MAJOR_LEXICON_NOTES.md) and the [CMUdict project](https://github.com/cmusphinx/cmudict).
- The backend package currently contains an ISC licence field; this is not a project-wide licensing decision.

Other dependencies, fonts and assets may be subject to their own licence terms. A full third-party licence review remains outstanding.
