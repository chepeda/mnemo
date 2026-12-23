# Major System

[Back to project overview](../README.md) | [System architecture](ARCHITECTURE.md) | [Frontend](FRONTEND.md) | [Data model](DATA_MODEL.md)

**Application baseline:** `v1.0.1` (`8035534a6e938a66bdf37b094d76f708a37310bc`). This document describes the frozen local Major System implementation. Planned catalogue and language extensions are identified separately.

## 1. Scope and design

The Major System provides a phonetic approach to numerical mnemonic encoding. Instead of assigning an arbitrary mnemonic word to a number, users associate digits with consonant sound groups and select words whose counted sounds correspond to those digits. Mnemo combines configurable assignments, an editable starting catalogue and advisory pronunciation checks. A mnemonic word is textual material intended to evoke a mental image, not an image file or emoji.

The 1,000 regular positions from 0 to 999 keep their unpadded string keys in the ten catalogue blocks. The first block, chronological training and exports start with 0000, 000, 00 and 0 in that order. These supplemental keys are manual single entries in the same language-specific v1 map. They start empty, have no automated phonetic assessment and survive block restoration. The catalogue still assigns only regular positions. Duplicate validation uses the existing normalized symbol and reports the matching list languages and literal position keys. Survival filters out the supplements before padding regular keys to three digits. This is distinct from the regular numerical learning lists. The Major workflow does not use regular inheritance, the regular list controller, the AI generation pipeline or an external dictionary service. The application does not currently generate new Major suggestions dynamically. The local Major resources are bundled with the frontend.

The feature is disabled by default. Enabling it in settings makes the assignment and list screens available in the drawer. The screens also guard access when the feature is disabled. Disabling it changes availability, not the underlying saved data. Primary and optional secondary word languages are independent of the interface language. German (`de`) and English (`en`) are supported; the initial primary language is German, with no secondary language selected.

| Responsibility | Implementation |
|---|---|
| Assignment editor and sample word encoding | [`major/assignment.tsx`](../mnemo_app/src/app/major/assignment.tsx) |
| List editor, block selection and restoration | [`major/list.tsx`](../mnemo_app/src/app/major/list.tsx) |
| Profile defaults, validation and persistence | [`majorAssignmentStorage.ts`](../mnemo_app/src/services/majorAssignmentStorage.ts) |
| Local sound encoding and target validation | [`majorPhonetics.ts`](../mnemo_app/src/utils/majorPhonetics.ts) |
| Catalogue import planning | [`majorDefaultCatalog.ts`](../mnemo_app/src/services/majorDefaultCatalog.ts) |
| One-time provisioning | [`majorDefaultInitialization.ts`](../mnemo_app/src/services/majorDefaultInitialization.ts) |
| Manual entry construction | [`majorManualEntry.ts`](../mnemo_app/src/services/majorManualEntry.ts) |
| List persistence and collision checks | [`majorListStorage.ts`](../mnemo_app/src/services/majorListStorage.ts) |
| Reverse collision checks for regular lists | [`majorNumberCollisions.ts`](../mnemo_app/src/utils/majorNumberCollisions.ts) |

```mermaid
flowchart TD
    A[Assignment editor] --> P[Language profiles]
    L[Major list editor] --> M[Manual entry service]
    L --> C[Catalogue import planner]
    P --> V[Phonetic validator]
    M --> V
    X[Local pronunciation resources] --> V
    D[Bundled default catalogue] --> C
    M --> S[Major list storage and collision checks]
    C --> S
    R[Regular number lists] --> S
    P --> B[(Local AsyncStorage)]
    S --> B
```

The diagram represents responsibilities, not a direct import graph. No backend or AI call is needed for the Major editing path. Regular numerical generation can nevertheless include stored Major words in its exclusion inputs, as described in the [backend reference](BACKEND.md).

## 2. Assignment profiles and language selection

### 2.1 Default mappings

The following tables are the application's implemented defaults, rather than a claim that one mapping is universal across languages or dialects. Tokens represent sound groups using convenient spellings, not complete IPA transcriptions.

| Digit | German | English |
|---:|---|---|
| 0 | S, Z, ẞ | S, Z |
| 1 | T, D | T, D |
| 2 | N | N |
| 3 | M | M |
| 4 | R | R |
| 5 | L | L |
| 6 | SCH, CH, J | SH, CH, J |
| 7 | K, G, CK | K, G, CK, Q |
| 8 | F, V, W | F, V |
| 9 | P, B | P, B |

For example, the explicitly reviewed German sound sequences for `Puppe`, `Nonne` and `Kamin` are respectively `P P`, `N N` and `K M N`. Their default codes are 99, 22 and 732. Doubled letters need not imply doubled sounds. `Kaminofen` has code 73282 under the German defaults and can match 732 by the three-digit prefix rule.

### 2.2 Editing and validation

The assignment editor maintains a draft for each language. `validateMajorAssignments` expects exactly ten comma-separated rows, one for each digit. It trims and NFC-normalises tokens, preserves sharp S as `ẞ` rather than expanding it to `SS`, and uppercases the remaining spelling. Empty rows or empty tokens are rejected. Tokens must match the consonant spelling pattern `^[BCDFGHJKLMNPQRSTVWXYZẞ]+$`. Duplicate canonical tokens are rejected even within the same digit row. Multi-letter tokens are supported, but this check is syntactic: it does not guarantee a linguistically complete or unambiguous assignment.

Profiles use schema version 1 and a non-negative integer revision. Missing profiles return a cloned default mapping with revision 0. Invalid saved profiles raise an error rather than being silently overwritten. `saveMajorAssignment` increments the revision supplied to it; the screen's write queue rereads the latest profile and skips a write if the formatted assignments are unchanged. Valid changed drafts are debounced by 700 ms. Language changes attempt to flush the preceding draft, and resetting a language queues the standard mapping. Unmounting cancels the pending timer and is not a general save guarantee.

The primary language selects the separately stored list and the first profile used for manual word evaluation. If a distinct secondary language is enabled, it is tried after the primary profile. Selecting the former secondary as primary swaps their roles in settings; it does not copy or merge profiles or lists. A secondary language is a fallback, not a separate combined-list identity in this baseline.

## 3. Local phonetic encoding

### 3.1 Pronunciation resources

The validator uses three sources in the following priority order:

| Source | Selection | Result status when encoding succeeds |
|---|---|---|
| `reviewed` | Explicit sound sequences in `REVIEWED_SOUNDS` | `verified` |
| `dictionary` | Word found in the bundled lexicon lookup | `needsReview` |
| `spellingEstimate` | Rule-based approximation for an unknown word | `needsReview` |

The base and extra datasets contain the following counts, measured directly from the frozen JavaScript data. The combined lookup is constructed from the base followed by the extra dataset.

| Language | Base rows | Extra rows | Combined distinct lower-case word keys |
|---|---:|---:|---:|
| German | 490 | 373 | 863 |
| English | 481 | 611 | 1,092 |
| Total | 971 | 984 | 1,955 |

These resources are not the default list. They contain word spellings and sound sequences, not fixed numerical codes. The validator calculates the code from the current assignment. Although dataset rows contain an additional boolean field, the current validator assigns `verified` only to its explicit reviewed sound table, not to all rows marked in the dataset.

English pronunciation data is based on the first listed US English pronunciation in the CMU Pronouncing Dictionary. German data largely uses spelling-based approximations. See the [local resource notes](../mnemo_app/src/data/MAJOR_LEXICON_NOTES.md), [base dataset](../mnemo_app/src/data/majorLexiconData.js), [extra dataset](../mnemo_app/src/data/majorLexiconExtraData.js) and [CMUdict licence notice](../mnemo_app/src/data/LICENSE_CMUdict.txt). The upstream resource is the [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict). The notice must be retained when redistributing the associated material; it is not a project-wide licence.

### 3.2 Encoding procedure

`encodeMajorWord` trims the input, NFC-normalises it and lowercases using the appropriate language locale. The single-word validator accepts only its defined alphabetic pattern, including German umlauts and sharp S. A short denylist excludes letter names and similar non-visual words such as `em` and `ess`; it is not a comprehensive quality filter. Spaces, hyphens and plus signs are not valid single-word input for this function.

The selected sound sequence is mapped to digits. For unknown words, the estimator uses language-specific vowel and neutral-letter handling, recognises multi-letter groups (including custom groups) in longest-first order and generally collapses adjacent identical consonants. Common aliases include `PH` to `F`, `TH` to `T`, `NG` to `N`, `TCH` to `CH` and `DGE` to `J`. The estimator handles context-sensitive spellings such as C, Q, X and QU with simplified rules. For example, unassigned QU is estimated as K and V in German, and K in English. The estimator can report ambiguity but cannot establish correct pronunciation, particularly for compounds, silent letters and dialectal variation. A configured token does not necessarily override every special-case estimator branch.

Unknown sounds are not silently discarded at the mapping stage. An unassigned sound, invalid word or empty counted code produces `invalid`. The result contains the normalised word, code, sounds, source, status and issue identifiers. A partial code can be returned for an invalid encoding and must not be treated as a valid match merely because its digits coincide with the target.

### 3.3 Target validation

`validateMajorCandidate` requires an integer target from 0 to 999 and adds the target string, match, priority and decision fields to the encoding result.

| Match | Condition | Priority |
|---|---|---|
| `exact` | Code equals the complete target string | 1 |
| `prefix` | Target has three digits, code is longer than three digits and begins with the target | 2 |
| `none` | Neither condition applies | null |

| Example | Target | Computed code | Match |
|---|---:|---|---|
| Po (DE) | 9 | 9 | exact |
| Puppe (DE) | 99 | 99 | exact |
| Kamin (DE) | 732 | 732 | exact |
| Kaminofen (DE) | 732 | 73282 | prefix |
| Kamin (DE) | 73 | 732 | none |
| knight (EN) | 21 | 21 | exact |

The `decision` field is `rejected` for an invalid encoding, `review` for an encoding with status `needsReview` (even when the match is `none`), and otherwise `accepted` or `rejected` according to the match. Consumers must not interpret `review` alone as evidence of numerical correspondence. Manual entry construction uses both `status` and `match`. No automatic search ranks or proposes words using these priorities in the current application.

Neither the reviewed status nor a numerical match establishes that a word is memorable, semantically suitable or independently linguistically validated. Scientific evaluation of the learning approach is separate from technical verification.

## 4. Bundled default catalogue

### 4.1 Identity and composition

[`majorDefaultCatalogData.js`](../mnemo_app/src/data/majorDefaultCatalogData.js) contains a German-oriented V10 release candidate, with optional English fallback words. The code identifies it as follows:

| Property | Value |
|---|---|
| Catalogue ID | `mnemo-major-default-de-en` |
| Catalogue version | `de-en-v0.1.0-rc1` |
| Catalogue state | `QUALITY_REVIEW_ONLY_EDITABLE_DEFAULT` |
| Number range | 0 to 999 |
| Total positions | 1,000 |

The catalogue version is separate from the application version. It is an editable starting point, not an editorially approved or independently linguistically validated standard. Its stored phonetic codes originate from the catalogue preparation process and are not recalculated using the older spelling estimator at import time.

| Entry kind | Language composition | Positions |
|---|---|---:|
| Single | German | 644 |
| Single | English | 338 |
| Two-word reserve | German + German | 9 |
| Two-word reserve | English + German | 9 |
| Total | | 1,000 |

With default profiles, empty lists and no collisions, the catalogue planner can fill 653 positions without English fallback and all 1,000 with it. This is potential coverage, not a guarantee for existing user data. There is no complete independent English-only starting catalogue, nor a separately curated German-only catalogue in this version. German-only provisioning filters the existing German-oriented catalogue.

### 4.2 Single words and two-word reserves

A single catalogue row contains the number, kind, display word, language and recorded code. Example from the actual dataset:

```json
[99, "single", "Papa", "de", "99"]
```

A reserve row contains the target, kind, combined display, two independently coded parts and a scene description. Example from the actual dataset:

```json
[333, "two_word_reserve", "Mumie + Oma", [33, "Mumie", "de", "33"], [3, "Oma", "de", "3"], "Eine Mumie umarmt eine erstaunte Oma."]
```

For a three-digit number `n`, the left component has numeric value `Math.floor(n / 10)` and the right component `n % 10`. Each part must have its own exact code during catalogue import. The display string must join the two component words with ` + `. The optional scene records a possible mental-image relationship; it is not a generated Dreamscape or a separate training feature. The UI shows the constituent words, not an interactive scene renderer.

The importer also permits two explicitly documented boundary exceptions: `Handschuh` at 216 (recorded code 26) and `Radschraube` at 416 (recorded code 4649). These are exact word-specific exceptions in the import planner, not a general expansion of the phonetic matching rule. The presence of such exceptions is another reason not to describe the catalogue as fully phonetic or universally verified. A later manual replacement is assessed using the manual validator, not the catalogue exception mechanism.

### 4.3 Import planning and eligibility

`planMajorDefaultImport` is a pure function working on one 100-position block. The start must be a multiple of 100 between 0 and 900. The function checks the catalogue state, retains existing entries, excludes normalised blocked display words, filters languages, and validates recorded codes and reserve structure. It returns new entries and the counters `added`, `reserved`, `skippedExisting`, `skippedLanguage`, `skippedConflict` and `skippedInvalid`. `planMajorDefaultImportAll` repeats this procedure for all ten blocks, accumulating results and avoiding duplicates across the imported blocks.

Callers are responsible for ensuring that the applicable profiles are identical to the defaults before importing. `isDefaultMajorAssignment` compares all ten rows and the order of their tokens, not merely the revision or their effective set of groups. Changing the profile and restoring exactly the same ordered defaults remains eligible even if the revision is higher. A custom profile cannot be automatically remapped from the stored catalogue codes. Default entries carry `source: "default"`, `reviewed: false` and `catalogVersion`. Single entries retain the revision of their word language; imported reserves retain the German revision and the two component languages.

## 5. Initialisation and restoration

### 5.1 One-time provisioning

`initializeMajorDefaultsOnce` supplies the initial editable list on opening the German Major screen. It returns the stored list immediately for English, or when the German seed marker already exists. Otherwise it loads both assignment profiles, ordinary saved lists and the separate English Major list. It verifies the German defaults and, when English fallback is enabled, the English defaults. Ineligible profiles do not set the seed marker.

```mermaid
flowchart TD
    A[Open Major list] --> B{German primary?}
    B -->|No| L[Load stored language list]
    B -->|Yes| C{Seed marker exists?}
    C -->|Yes| L
    C -->|No| D[Read profiles and occupied words]
    D --> E{Required profiles match defaults?}
    E -->|No| L
    E -->|Yes| F[Plan import of all ten blocks]
    F --> G[Preserve existing entries and skip conflicts]
    G --> H[Persist updated German list]
    H --> I[Write seed marker]
```

The blocked set includes all regular numerical mnemonic words and all saved display words in the separate English list. The planner adds only missing, eligible positions. The marker `@mnemo_major_v10_seeded_v1_de` is written as `done` only after the list write succeeds. This ordering reduces the risk of marking failed provisioning complete, but the list and marker are still separate writes, not a transaction. A successful seed may be incomplete, for example because fallback was disabled or conflicts existed.

Subsequent openings do not automatically refill intentionally deleted words. Enabling English fallback after the first successful seed does not automatically import missing English positions. Disabling fallback does not remove existing English words. These are consequences of the single persistent seed marker and separate list storage, not a multi-catalogue language switch.

### 5.2 Explicit block restoration

The German list editor offers restoration of the currently selected block after confirmation. The action is disabled while loading, saving or busy, when the block has pending drafts, or when the required profile is customised. The operation rereads the relevant data and checks profile compatibility. It removes the existing entries for the selected 100-number block from the in-memory record before calling the planner with the remaining entries and blocked words. Other blocks are retained.

Unlike one-time provisioning, restoration can replace personal entries in that block. Positions skipped because of conflicts, language filtering or invalid data may remain blank. The UI reports the number restored; it does not promise that all 100 positions are populated. There is no general undo or backup facility for this action in the baseline. Restoration is not available for the separate English list.

## 6. Manual editing and advisory warnings

`assessManualMajorEntry` builds a proposed entry and returns a separate `soundMatches` boolean. The primary language is tried first, then the distinct enabled secondary language if its profile is available. A match requires a non-invalid encoding and `exact` or permitted `prefix` correspondence. Thus an unconfirmed dictionary or spelling-estimate match can satisfy the manual correspondence check without being linguistically verified.

For a non-empty trimmed input containing exactly two non-empty parts separated by `+`, and a target of at least 100, the service constructs a structured `two_word_reserve` with the two numeric parts. It assesses each part against its target and permitted languages. Other input is preserved as `single`, including input that fails the single-word phonetic check. A mismatched part falls back to the primary language metadata. `buildManualMajorEntry` returns the entry regardless of the sound match. Empty input or an invalid numeric position prevents entry construction.

```json
{
  "value": "99",
  "symbol": "Puppe",
  "kind": "single",
  "wordLanguage": "de",
  "assignmentRevision": 0,
  "source": "manual",
  "reviewed": true
}
```

This example uses the initial German profile. `reviewed: true` for manual entries signifies the manual entry path, not a verified pronunciation. A manually entered pair stores the primary revision and primary entry language plus the separately selected languages of its parts. It does not carry a catalogue scene unless separately present in stored catalogue data. The detailed record contract is documented in [Data model](DATA_MODEL.md).

| Condition | Editing and saving behaviour |
|---|---|
| Valid non-duplicate word with matching code | Can be saved without a sound mismatch warning |
| Non-duplicate word with non-matching or invalid code | Can be saved; red inline warning |
| Duplicate display word in the same Major list or an ordinary number list | Conflict warning; conflicting draft is not committed |
| Empty draft | Removes the saved entry |
| Default entry with non-default applicable profile | Warning for catalogue compatibility; existing entry retained |

The screen reassesses saved manual entries as well as active drafts, so a mismatch warning can remain after autosave or reloading. Catalogue entries are checked for assignment compatibility rather than passed through the spelling estimator on every render. The interface does not separately display every pronunciation uncertainty or `decision: review` state as a warning. Historical `ai` and `dictionary` source values remain readable, but are not generated by the current local workflow.

### 6.1 Save lifecycle

The list uses a FlatList for the selected block. Counters reflect persisted entries for the block and the complete list, rather than a count of phonetic matches. Drafts are tracked separately. Edits trigger a 700 ms debounce and a commit attempt on input blur. The screen filters usable drafts, checks the latest primary profile revision and ordinary numerical words, and invokes `updateMajorList`. That service serialises writes per primary language and rereads the latest list before modifying it. Successful saves remove only drafts that still match the submitted snapshot. The revision check does not independently refresh every secondary profile used in a manual assessment.

A mismatched word can be saved under the structural contract, but collisions still prevent a new conflicting entry. A blank draft deletes its position. A pending timer is cleared on unmount, and the language-dependent load effect resets drafts; rapid navigation or language changes may therefore lose unsaved edits. Cross-language and cross-store operations are not transactions. These are implementation risks for practical testing, not claims that a specific failure has been reproduced.

## 7. Uniqueness and interaction with ordinary lists

`majorWordKey` trims, NFKC-normalises, lowercases and collapses whitespace. Comparison is based on the complete normalised display string. It does not compare semantic similarity, phonetic equivalence or the individual words of reserve pairs. For example, two different complete reserve displays may share a component without triggering this check.

| Operation | Collision scope |
|---|---|
| Manual Major edit | Other positions in the same primary-language list and ordinary numerical lists |
| German catalogue seed or restoration | Ordinary numerical lists, separate English Major list and retained or imported German entries |
| Ordinary numerical save | Both saved Major lists, regardless of enabled setting; newly introduced associations only |
| Ordinary numerical AI generation | Major display words can be included in exclusions from both lists |
| Non-numerical ordinary lists | No Major-specific cross-list collision restriction |

A manual Major edit does not impose global uniqueness across the separate German and English Major lists. This differs deliberately from the German import planner's cross-language exclusion. The reverse guard preserves previously existing ordinary number conflicts and prevents newly introduced ones rather than deleting historical data. Same-list duplicate checks exclude the position being edited. No atomic reservation spans ordinary and Major storage, and a stale concurrent operation can weaken a check.

The persistent profiles and lists use `@mnemo_major_assignment_v1_de`, `@mnemo_major_assignment_v1_en`, `@mnemo_major_list_v1_de` and `@mnemo_major_list_v1_en`, with the separate German seed marker. The list storage validates record structure, numeric keys, required fields, reserve parts and duplicate display words when loading. It does not impose a phonetic match as a condition of successful loading. `saveMajorList` writes the record directly; its callers must enforce applicable invariants. See [Data model](DATA_MODEL.md) for the full persistence boundary and migration considerations.

## 8. Verification and limitations

The following existing scripts were executed against the frozen application source during preparation of this document. All eleven completed successfully using Node.js 22.16.0, the experimental TypeScript stripping flag and, where required, globally available TypeScript 5.8.3 for test transpilation. This is a targeted verification run, not a fresh installation using the locked frontend dependencies.

| Script | Main area |
|---|---|
| [`test-major-phonetics.cjs`](../mnemo_app/scripts/test-major-phonetics.cjs) | Sound codes, custom mappings and matching |
| [`test-major-lexicon.cjs`](../mnemo_app/scripts/test-major-lexicon.cjs) | Local pronunciation inventory and mapping dependence |
| [`test-major-default-catalog.cjs`](../mnemo_app/scripts/test-major-default-catalog.cjs) | Catalogue coverage, import and reserve constraints |
| [`test-major-manual-defaults.cjs`](../mnemo_app/scripts/test-major-manual-defaults.cjs) | Seed marker, user precedence and manual entries |
| [`test-major-integration.cjs`](../mnemo_app/scripts/test-major-integration.cjs) | Major settings, storage and numerical integration |
| [`test-major-no-ai.cjs`](../mnemo_app/scripts/test-major-no-ai.cjs) | Local implementation and historical entry compatibility |
| [`test-major-secondary-language.cjs`](../mnemo_app/scripts/test-major-secondary-language.cjs) | Secondary language integration |
| [`test-major-counter.cjs`](../mnemo_app/scripts/test-major-counter.cjs) | List counters |
| [`test-major-return-navigation.cjs`](../mnemo_app/scripts/test-major-return-navigation.cjs) | Return navigation |
| [`test-major-root-category.cjs`](../mnemo_app/scripts/test-major-root-category.cjs) | Drawer organisation |
| [`test-major-ux.cjs`](../mnemo_app/scripts/test-major-ux.cjs) | Selected editor behaviour and UI contracts |

The scripts combine pure-function assertions, mocked persistence and source-based checks. They do not demonstrate real-device behaviour, full linguistic accuracy, complete code coverage, browser persistence across updates or educational effectiveness. No live AI request, new web build, complete regression suite or linguistic review was performed for this document.

| Limitation | Consequence |
|---|---|
| Simplified German pronunciation data and unknown-word estimation | Human review remains necessary |
| English data mainly based on US pronunciation | Other pronunciations may require distinct handling |
| Catalogue exceptions and prefix rules | Not every position is an exact three-sound encoding |
| Whole-display duplicate checks | Repeated reserve components and similar imagery remain possible |
| No independent catalogue for every language combination | Coverage depends on the current German-oriented resource |
| Single seed marker and primary-language storage | Changing fallback does not select a new independent catalogue |
| No general transaction or draft flush on every transition | Consistency and navigation need further testing |

## 9. Planned extension and public web demonstration

The project intends to provide dedicated default catalogues for each supported language combination, rather than relying permanently on one German-oriented resource with optional English fallback. This is a future requirement. It includes separate editorial work on catalogue quality and explicit phonetic mappings for the relevant languages. The exact future language inventory, catalogue identifiers, storage partitioning and migration strategy have not yet been decided.

A possible implementation direction is to distinguish catalogue identity, primary and secondary language configuration, mapping identity, catalogue version and personalised entries. Existing user choices must be preserved across catalogue updates. Provisioning markers must not cause new catalogues to be silently skipped or intentionally deleted words to reappear. Revised phonetic profiles may require explicit compatibility checks, not automatic destructive remapping. Future tests should cover every supported combination, full coverage, component reuse policies, manual exceptions, language switching and update behaviour. These are proposed requirements, not implemented schema changes.

In the hosted portfolio preview, the Major System supports catalogue initialisation, editing and saving locally with live AI disabled. Browser data is associated with its origin and storage context. Verify route access, bundled resources, language switching, block restoration and persistence after reload when checking a new deployment. Regular list templates use the separate Express service. [Deployment guide](DEPLOYMENT.md)

Training and Dreamscapes remain planned modes. The Major catalogue may later serve as a source of numerical associations for those workflows, but no learning schedule, spatial scene system or study measurement is implemented here. Future research should distinguish the effect of phonetic encoding, supplied mnemonic words, personal choice and repeated practice; the technical catalogue tests cannot establish a learning advantage.
