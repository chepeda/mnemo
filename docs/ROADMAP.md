# Technical roadmap

**Reference implementation:** `v1.0.1` (`8035534a6e938a66bdf37b094d76f708a37310bc`)

This document describes the intended technical development of Mnemo beyond its first functional milestone. The [README](../README.md) introduces the project and its learning concept; this roadmap defines dependencies, proposed deliverables and acceptance criteria. It is a planning document, not a release schedule, a funding commitment or a statement of demonstrated learning effectiveness.

## 1. Baseline and planning principles

The first implemented mode, Symbol Lists, provides a reusable foundation for building personal mnemonic associations. It includes ordinary lists, optional AI-assisted suggestions, multiple mnemonic words per learning value, configurable inheritance, a local Major System, German and English interfaces, four visual themes and local persistence. Training and Dreamscapes are planned, not implemented. See the [architecture](ARCHITECTURE.md), [data model](DATA_MODEL.md) and [changelog](../CHANGELOG.md) for the baseline.

The development history includes `v0.1.0`, `v1.0.0` and the refined Major System milestone `v1.0.1`. These identifiers are development milestones rather than commercial releases. The frozen tag remains a reproducible reference while documentation and further implementation proceed on the development branch. The documented regression result for the baseline is 66 passing scripts, no failures and one deliberately skipped historical aggregate script under the compatible test configuration described in [Testing](TESTING.md). This result is not a measure of code coverage or of learning effectiveness.

The project is guided by Encode, Connect and Recall as complementary principles rather than a mandatory sequence. New features should preserve the learner's ability to choose, review and modify associations. AI is an optional source of suggestions, not a requirement for the underlying learning concept. The roadmap prioritises usable increments, preservation of personal data, reproducible verification and proportionate security before exposure to external users.

## 2. Milestones and dependencies

The letters identify the established project phases. A phase may contain smaller work packages, and findings from testing or research may justify revisiting earlier decisions. No future version number or release date is assigned here.

| Phase | Milestone | Status at the documented baseline and planning stage | Intended outcome |
|---|---|---|---|
| A and B | Symbol Lists development | Completed baseline | Functional first application mode. |
| C | Version freeze | Completed | Preserved `v1.0.1` reference, tests and backup. |
| D | Documentation | In progress | Coherent technical and scientific documentation. |
| E | Application hardening and SDK migration | Safeguards and Expo SDK 58 are in the baseline. | Validated inputs, controlled provider calls and a supported build toolchain. |
| F | Web deployment preparation | Completed. Public Render preview and historical hosted smoke verification recorded. | Reproducible static export, Render infrastructure and deployment verification. |
| Research design | Scientific study design | Planned | Defined questions, hypotheses, conditions and measurement plan. |
| G | Development milestone | Recorded | Documentation, hosted prototype and development baseline. |
| H | Document Export & Data Interoperability | Implementation available in part. Owner acceptance pending. | Local downloads, native sharing and versioned exchange data. |
| I | Mode 2: Training | Planned | Retrieval practice and application of established associations. |
| J | Research version freeze | Planned | Stable, identifiable implementation for the study protocol. |
| K | Pilot study | Planned | Feasibility and preliminary empirical observations. |
| L | Dreamscapes | Planned | Narrative and spatial mnemonic environments. |
| M | Accounts and synchronisation | Planned | Account-linked persistence and cross-device continuity. |
| N | Production readiness | Planned | Operational, security, privacy and reliability controls. |
| O | Beta testing | Planned | External usability and functionality evaluation. |
| P | Public launch | Planned | Broader distribution of the production application. |

```mermaid
flowchart TD
    AB["A/B: Symbol Lists"] --> C["C: Version freeze"]
    C --> D["D: Documentation"]
    D --> E["E: Hardening and SDK migration"]
    E --> F["F: Web deployment preparation"]
    F --> G["G: Development milestone"]
    G --> H["H: Document export and data interoperability"]
    H --> R["Scientific study design"]
    R --> I["I: Training"]
    I --> J["J: Research freeze"]
    J --> K["K: Pilot study"]
    K --> L["L: Dreamscapes"]
    L --> M["M: Accounts and synchronisation"]
    M --> N["N: Production readiness"]
    N --> O["O: Beta testing"]
    O --> P["P: Public launch"]
    K -. Findings inform later work .-> L
    O -. Feedback and fixes .-> N
```

This is the current planning order, not a prohibition on preparatory work in parallel. Security and privacy are cross-cutting responsibilities: controls required for the demo or research must be established before those activities, rather than deferred until Phase N.

## 3. Documentation and public project preparation

Phase D converts the existing implementation into a maintainable technical reference. The technical documents explain [frontend organisation](FRONTEND.md), [backend and API behaviour](BACKEND.md), [persistence](DATA_MODEL.md), the [Major System](MAJOR_SYSTEM.md), [verification](TESTING.md) and [development procedures](DEVELOPMENT.md). Scientific documentation will distinguish supporting evidence for individual learning techniques from hypotheses about Mnemo itself. Internal learning and code reference material is maintained separately from the intended public documentation.

The acceptance criteria for Phase D are consistent descriptions of the frozen implementation, valid source references, clearly labelled planned functionality and no unsupported performance, security or scientific claims. The documentation should help future developers, potential research collaborators and technical reviewers assess the project. It does not replace a study protocol, grant application, investment proposal or business plan.

## 4. Public repository and portfolio web demonstration

The first public demonstration is a distinct milestone from the production launch. Its purpose is to let interested readers explore the implemented application without installing a development toolchain. It should identify itself as a development prototype and describe which features are available. Publication must be based on a verified build and a reviewed repository, not merely on a successful local Expo session.

Phase E supplied production safety controls and the Expo SDK 58 migration. Phase F added guarded static builds, a loopback preview and smoke tooling. The public Render preview runs with live AI disabled. The English-default interface also supports German, and About Mnemo now explains the optional Major System in Learning Method, Research and Project. [Deployment guide](DEPLOYMENT.md) ? [Security status](SECURITY.md)

### Phase G development milestone

| Phase | Work | Status |
|---|---|---|
| G1 | Final Documentation & Deployment | Completed |
| G2 | Extended Secret Scanning | Completed |
| G3 | Development Milestone | Current final step |

The milestone records implemented Mode 1 (Symbolic Encoding), optional Major System integration, the public prototype web demo, technical and scientific documentation, and the verified development and deployment baseline. [Recorded verification and scan results](SECURITY.md#previously-recorded-verification)

G4 versioning and GitHub release, G5 portfolio presentation and publication, and G6 final release verification are deferred until a future formal product release. Training and Dreamscapes remain planned. Training continues in Phase I.

### 4.1 Publication work packages for a future formal release

| Package | Deliverable and acceptance condition |
|---|---|
| Repository and history review | Inspect tracked files, reachable history, assets and generated output for secrets, personal data and unintended content. Resolve any exposure before publication; revoke compromised credentials where applicable. |
| Licensing | Establish the project licensing decision and review third-party code, dictionaries, fonts and assets. Preserve required attribution and notices. Public visibility alone is not permission to reuse the code. |
| Targeted clean-up | Review historical Expo examples, obsolete scripts and package identities. Remove only verified unused material; preserve existing storage keys or implement and test migration. |
| Reproducible development and CI | Select a compatible Node runtime, document sanitised environment templates, install locked dependencies and establish automatic regression, type-check and export jobs. Keep standard CI independent of real AI credentials. |
| Web export | Produce the Expo static output and verify it locally. Check direct navigation, resource paths and the intended hosting base path. |
| Demo feature scope and safeguards | Keep the preview scoped to templates with AI disabled. Recheck validation, CORS and in-process limits before widening access. Approve an access and provider-usage policy before enabling live AI. |
| Hosting | Maintain the deployed Static Site and separate free backend service. Verify both HTTPS origins after updates. |
| Acceptance | Run the demo-specific checks in [Testing](TESTING.md), including browser persistence, mobile layout, failure handling, resource loading and security checks. |
| Documentation and presentation | Follow the [deployment guide](DEPLOYMENT.md). Keep the live URL and demo scope in sync with the deployed preview. |
| Publication | Review the public-facing branch and repository configuration, confirm the live URL and publish the approved repository and portfolio presentation. |

The order is indicative; build verification and implementation changes may need iteration before the final acceptance check. The source repository is currently intended to remain private until the publication review is complete. Preserve the frozen milestone tag; create a separately identifiable demo revision if the implementation changes.

### 4.2 Demonstration scope and deployment choices

The existing frontend supports local Major System editing, phonetic validation and persistence, settings and informational pages without a live AI service. New ordinary list templates currently require the Express API. AI-assisted generation additionally requires external model access. A static Expo export alone does not supply either server function.

| Option | Intended scope | Requirements and trade-offs |
|---|---|---|
| Local-functionality demonstration | Major System, settings, informational pages and selected ordinary list functionality | Provide local templates or explicitly labelled synthetic examples if ordinary lists are included; adapt unavailable actions and ensure clear messaging. No exposed AI route is required. |
| Hosted templates without live AI | Ordinary templates as well as local functionality | The current Render preview uses this option. The API serves templates with AI disabled. |
| Controlled live AI demonstration | Ordinary templates and selected AI generation alongside local functionality | Hosted API, server-side credentials, input and concurrency limits, access controls, enforceable usage quotas and cost ceilings, monitoring and abuse response. |

A controlled live AI demo remains a separate decision. The hosted preview uses the hosted-template option on Render and serves templates without a provider key. The current origins and free-instance cold-start behavior are recorded in the [deployment guide](DEPLOYMENT.md).

```mermaid
flowchart TD
    S[Verified web export] --> A[Hosted templates with AI disabled]
    A --> T[Browser and security acceptance]
    T --> P{Acceptance passed?}
    P -->|No| R[Correct and retest]
    R --> T
    P -->|Yes| L[Publish actual demo link]
```

### 4.3 Minimum release gate for the web demonstration

The demonstration must be independently usable within its stated scope, not silently fail because it points to a visitor's localhost, and not contain a real API credential or private learning data. Verify reload, narrow and wide browser layouts, language changes, local data recovery and unavailable network states. Check generated assets and public source history. Review privacy information, including what leaves the browser if generation is enabled. For live AI, a CORS allowlist is useful but does not replace authentication or abuse controls. Set enforceable request and usage limits and define a way to disable the generation service if necessary. Provider budget alerts alone should not be assumed to prevent further charges.

Record the actual tested revision, environment and scope. Repeat acceptance checks before sharing a new deployment or widening access. Describe the demo as an early-stage preview. Keep the public portfolio data separate from any later study data. See [Backend](BACKEND.md), [Development](DEVELOPMENT.md) and [Testing](TESTING.md) for the related implementation and verification boundaries.

## 5. Continuous expansion of Symbol Lists

The existing 15 ordinary list subtypes and four mnemonic categories are an initial selection, not a fixed product boundary. Mode 1 will continue to evolve alongside other phases. Expansion priorities should be selected according to learning needs, content quality and technical dependencies rather than a promise to implement every category before Training.

| Workstream | Technical direction | Verification condition |
|---|---|---|
| Additional learning list types | Extend list classification, templates, navigation, metadata, translations and validation. | Correct and complete learning values; regression tests for existing lists and inheritance. |
| Additional mnemonic categories | Extend category options and generation instructions while maintaining manual choice. | Correct request formats, predictable selection behaviour and suitable example outputs. |
| Additional languages | Extend interface localisation, mnemonic generation language and relevant metadata separately. | Complete translations, suitable language-specific display and tested fallbacks. |
| Major catalogues | Provide a dedicated default catalogue for each supported language combination, with catalogue identity, version, appropriate pronunciation data and profile compatibility. | Explicit coverage and exceptions, collision checks and preservation of personal associations. |
| Catalogue quality and manual editing | Improve phonetic rules, review vocabulary and manage intentional exceptions. | Distinguish dictionary evidence, reviewed entries and estimated pronunciation; avoid unqualified linguistic claims. |
| Persistence and maintainability | Address overlapping writes, draft preservation, historic identifiers and controller complexity. | Targeted regression tests, recovery behaviour and explicit migration policy. |

The existing German-oriented Major catalogue with optional English fallback is not equivalent to independently maintained complete catalogues for all language combinations. A complete separate English catalogue and further language combinations remain future work. The supported combinations, catalogue selection mechanism and migration policy must be defined when this extension is implemented. See [Major System](MAJOR_SYSTEM.md).

## 6. Phase H: Document export and subsequent research

Phase H adds local web exports and native sharing. Word and Noto PDF artifact checks passed. Completing Phase H still requires owner acceptance of rendered documents, PDF reader extraction and native sharing on devices. The font attribution records both copyright statements where the supplied notice and embedded metadata differ. Exact upstream release provenance remains unverified. File import remains a future extension. [Export verification](TESTING.md#list-export-verification)

### 6.1 Scientific study design

Define the research questions, hypotheses, comparator or control conditions, eligible participants, learning material, outcome measures, retention intervals and analysis plan before selecting the study implementation. Sample size, recruitment, feasibility and any required approvals must be determined with appropriate methodological and institutional input. The study should distinguish evidence about established mnemonic techniques from questions concerning the particular Mnemo implementation.

The technical output is a research requirements specification: which application features must be available, what events or scores need to be captured, how versions and conditions are identified, and how research data is separated from normal user data. No trial design, sample size or institutional partnership is considered final in this roadmap.

### 6.2 Phase I: Mode 2 training

Training is intended to support active retrieval and application of previously created associations, not merely review of visible answers. Planned capabilities include retrieval in both directions, sequence practice, distributed practice and application tasks. The precise exercise design, scoring rules and repetition algorithm remain open.

Technical work should define stable references to the underlying learning values and mnemonic associations, distinguish practice events from list edits, specify session state and error recovery, and provide testable scheduling and scoring logic. Learners should retain control over their own associations. Changes to an association must have defined consequences for previously recorded progress. Study-specific requirements should be implemented explicitly.

Acceptance requires documented exercise rules, functional tests of progress and scheduling logic, regression checks against Symbol Lists and a practical usability check. Where a feature is outside the study scope, it need not be completed before the research freeze.

### 6.3 Phase J: Research version freeze

Establish an identifiable research build with fixed application and catalogue versions, relevant configuration, study-specific tasks and reproducible setup instructions. Record the commit, locked dependencies, permitted conditions, test results and known limitations. Verify the measurement pipeline with synthetic sessions, including missing data, repeated submissions and recovery from interruptions. Any live AI or other external dependency used in study tasks must be controlled or documented in a way that supports the study design.

A research freeze is a separate milestone from the portfolio demo. The research build must satisfy the selected protocol, applicable ethical and data-protection requirements, and the technical checks needed for data collection. Changes after the freeze should be controlled, recorded and reviewed for their impact on the study.

### 6.4 Phase K: Pilot study

The pilot is intended to assess study feasibility and investigate selected aspects of the learning concept. Collect only the data required by the approved design, with suitable participant information, access controls, retention rules and a defined process for handling withdrawal and incidents where applicable. Record deviations and technical problems as well as results. A pilot is not a guarantee of a positive effect or definitive evidence for the whole application.

The intended outputs are an evaluation of feasibility, a transparent account of observed outcomes and limitations, and prioritised improvements for subsequent research and product development. Findings may require revisiting Training or the study design. Dreamscapes should not be described as evaluated by a pilot that only investigates Symbol Lists or Training.

## 7. Phases L and M: Dreamscapes and connected persistence

### 7.1 Phase L: Dreamscapes

Dreamscapes are intended to connect familiar mnemonic images in learner-defined narrative and spatial environments. The concept draws inspiration from story and linking methods and the method of loci, without requiring a fixed real-world route. The intended functionality is not yet implemented and its effectiveness requires separate investigation.

The implementation should define how scenes, locations, sequences and associations refer to one another; how learners edit, revisit and recall them; and how changes to underlying mnemonic words are handled. A scene description need not imply a rendered 3D world, AI image generation or any particular visual technology. Those design decisions should follow usability and implementation requirements. Acceptance includes preservation of existing associations, reliable editing and recovery, and functional tests of the selected representation and retrieval workflows.

### 7.2 Phase M: Accounts and synchronisation

Introduce identity, ownership and central persistence when required for the connected application. The frozen client currently stores its personal lists, settings and Major profiles locally. A future service should support authorised access, migration of local data, cross-device synchronisation, consistent identifiers and conflict resolution without silently discarding personal associations.

The database, identity provider and synchronisation protocol remain undecided. Evaluate data portability, deletion, backup and recovery, concurrent modifications, interrupted connections and offline behaviour. Establish server-side access controls for every account-linked data operation. Research data must not automatically become part of general account records. Acceptance requires migration tests, isolation between accounts, recovery testing and practical multi-device verification.

## 8. Phases N to P: Production, beta and launch

| Phase | Intended work | Proposed release gate |
|---|---|---|
| N: Production readiness | Harden public interfaces, establish deployment and monitoring, manage secrets and budgets, address privacy, accessibility, resilience, dependency maintenance and backup recovery. | Operational controls verified; risks assessed; documented support and incident procedures; production candidate identified. |
| O: Beta testing | Recruit external testers under an appropriate distribution and feedback process. Assess core workflows, device compatibility, usability, reliability and unresolved defects. | Critical issues addressed or release blocked; known limitations documented; regression and practical acceptance checks repeated. |
| P: Public launch | Prepare broader web and native app distribution, support, legal and privacy information and any selected commercial model. | Approved release candidate, operational readiness and distribution requirements verified. |

The production phase must extend rather than postpone the safety controls needed for the earlier demo. Commercial pricing, subscriptions, launch markets and app-store distribution details are not final. Hosting scalability and operating costs should be evaluated against actual usage and the chosen business model. No production service-level guarantee is made by this roadmap.

## 9. Cross-cutting risks and decision points

| Risk or open question | Response and decision point |
|---|---|
| Public AI costs or abuse | Decide the demo scope in E; require enforceable limits before public live generation; retain a no-live-AI alternative. |
| Licences and historical content | Review before future repository publication. Retain third-party notices and avoid distributing private data. |
| Local write races or data loss | Review before expanding persistent features; use targeted consistency and migration tests, especially before M. |
| Pronunciation and catalogue gaps | Version and review catalogues as part of Mode 1 expansion; avoid implying linguistic validation from passing software tests. |
| Browser and native platform differences | Verify actual builds and devices in E and before relevant research and production releases. |
| Research feasibility and evidence | Define the protocol in F, freeze the study implementation in J, and interpret findings with limitations in K. |
| Personal and research data protection | Establish appropriate controls before collection or exposure; revisit at J, M and N. |
| Scope and resource constraints | Prioritise usable milestones and revise later work according to actual capacity and evidence. |

The roadmap intentionally avoids prescribing a database, cloud vendor, research design, commercial model, training algorithm or release calendar before their requirements are established. Incubator or university collaboration may influence those choices, but no funding, partnership or approval is implied.

## 10. Roadmap maintenance and verification

Maintain the roadmap alongside the application rather than allowing planned functionality to appear as implemented in public materials. Record completed milestones in the [changelog](../CHANGELOG.md), update the [README](../README.md) and relevant technical documentation, and retain reproducible references for important application and research versions. Use the [development workflow](DEVELOPMENT.md) for scoped changes and the [test strategy](TESTING.md) for verification. Do not move historical tags to incorporate later documentation or features.

A phase is ready to close when its relevant deliverables and checks have been reviewed, open blockers are visible and the next phase has the required inputs. Not every future feature needs a separate formal freeze, but portfolio, research and production releases must each have their own explicit acceptance criteria. This document records intended direction and proposed gates; none of the future milestones is claimed to have passed them.
