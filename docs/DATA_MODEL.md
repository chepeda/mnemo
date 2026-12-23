# Data Model and Local Persistence

[Back to project overview](../README.md) | [System architecture](ARCHITECTURE.md) | [Frontend](FRONTEND.md) | [Backend](BACKEND.md)

**Application baseline:** `v1.0.1` (`8035534a6e938a66bdf37b094d76f708a37310bc`). This document describes the frozen Mode 1 implementation. Future data models are identified explicitly as proposals rather than implemented contracts.

## 1. Scope and persistence boundaries

Mnemo uses typed application objects and JSON-encoded local records. AsyncStorage provides the client persistence interface; there is no application-managed relational database, remote user-list database or account service in this baseline. Regular Symbol Lists, Major System assignments, Major lists and application settings have separate storage responsibilities.

The TypeScript types describe expected in-memory shapes. They do not themselves enforce validation at runtime. The individual storage services implement different levels of normalisation, compatibility handling and validation. This distinction matters when handling earlier records, incomplete edits or corrupt data.

```mermaid
flowchart TD
    R[Regular list editor] --> RS[Regular list storage]
    A[Major assignment editor] --> AS[Assignment storage]
    M[Major list editor] --> MS[Major list storage]
    S[Settings provider] --> SS[Settings storage]
    RS --> K[(AsyncStorage key-value records)]
    AS --> K
    MS --> K
    SS --> K
    RS -. read Major symbols .-> MS
    MS -. read ordinary number symbols via editor .-> RS
    A -. assignment revision .-> M
```

The dashed paths represent logical dependencies, not foreign keys or database transactions. The regular list editor may request server templates and AI-generated words. Those HTTP contracts are described in [BACKEND.md](BACKEND.md), and are not equivalent to the persisted client records.

## 2. Regular learning lists

The principal contracts are declared in [`types/lists.ts`](../mnemo_app/src/types/lists.ts).

### 2.1 List classification

| `ListType` | Permitted `ListSubtype` values |
|---|---|
| `numbers` | `zeroToHundred`, `thousands` |
| `letters` | `latinUppercase`, `latinLowercase`, `greekUppercase`, `greekLowercase`, `hebrew`, `hiragana`, `katakana`, `specialCharacters` |
| `science` | `mathematicalSymbols`, `physicalSymbols`, `chemicalSymbols`, `itSymbols`, `bashCommands`, `gitBashCommands`, `pythonFunctions`, `codingSyntax` |

IT is part of the science list family in the data model, even though the interface has additional IT navigation levels. A list type and its subtype are separate fields, rather than a single hierarchical identifier. The frontend configuration and backend templates must remain consistent when extending this classification.

`SymbolCategory` is a separate union: `general`, `famousPeople`, `fictionalCharacters` and `superheroes`. It controls generation preferences rather than the classification of a learning value. Categories are not persisted as per-word provenance in `AssociationItem`. Future mnemonic categories and learning list types require coordinated changes to the relevant unions, configuration, templates, localisation and validation.

### 2.2 `AssociationItem`

| Field | Type | Meaning |
|---|---|---|
| `id` | `string` | Item identifier; a newly loaded template uses a deterministic type/subtype/value-based identifier |
| `value` | `string` | Learning value, including a number, character, operator or command |
| `mnemonics` | `string[]` | Ordered mnemonic words or phrases; an editor may contain empty strings |
| `transcription` | `string?` | Optional textual representation of a character or value |
| `meaning` | `string?` | Optional description of the learning value |
| `sharedOperatorKey` | `string?` | Logical link between equivalent operators in different lists |
| `sharedInheritanceEnabled` | `boolean?` | Individual inheritance preference |
| `groupId` | `string?` | Identifier for related learning items |
| `groupRole` | `"primary"` or `"related"` (optional) | Role within the related group |
| `pairId` | `string?` | Identifier for a pair of learning items |
| `pairRole` | `"opening"` or `"closing"` (optional) | Role within a pair |

Here and below a trailing `?` denotes an optional field, not a literal part of a stored key. Learning values are strings even for numbers. Converting every value to a number would lose non-numeric characters and potentially alter value identity.

An illustrative partial saved item is:

```json
{
  "id": "numbers:zeroToHundred:42",
  "value": "42",
  "mnemonics": ["Elephant"]
}
```

The words are examples, not a claim about the contents of any user's saved lists. A new editor row may use `[""]`, whereas a loaded record without usable mnemonics may contain `[]`. `prepareSavedListItemsForEditing` restores an empty editable slot. The number of mnemonics is not fixed at one. There is no independently persisted ID, creation date, language, category or review status for each mnemonic string.

### 2.3 `SavedList` and list order records

| Field | Type | Meaning |
|---|---|---|
| `id` | `string` | List identity; new records use `Date.now().toString()` |
| `name` | `string` | Stored list name |
| `listType` | `ListType` | Broad learning list family |
| `subtype` | `ListSubtype` | Specific learning list type |
| `createdAt` | `string` | Creation timestamp; new records use an ISO-formatted date |
| `items` | `AssociationItem[]` | Ordered learning positions and associated words |

A simplified example record (one item shown rather than a complete template):

```json
{
  "id": "1767225600000",
  "name": "0-100",
  "listType": "numbers",
  "subtype": "zeroToHundred",
  "createdAt": "2026-01-01T00:00:00.000Z",
  "items": [
    {"id": "numbers:zeroToHundred:42", "value": "42", "mnemonics": ["Elephant"]}
  ]
}
```

`SavedListOrder` contains `id`, `name` and `listIds: string[]`. `SavedListSortMode` defines `nameAsc`, `nameDesc`, `createdDesc`, `createdAsc` and `custom:${string}`. The ordering storage and helper contracts remain in the source, but are not a central part of the current drawer-based editing workflow. They should not be confused with future learning sequences.

The list ID and item ID together can identify an association within its parent list. Timestamp IDs are not a distributed uniqueness strategy, and deterministic item IDs can recur across different records of the same subtype. There is no `updatedAt`, owner identifier, record revision or deletion tombstone on `SavedList`.

```mermaid
classDiagram
    class SavedList {
        string id
        string name
        ListType listType
        ListSubtype subtype
        string createdAt
    }
    class AssociationItem {
        string id
        string value
        string[] mnemonics
        string sharedOperatorKey
        boolean sharedInheritanceEnabled
        string groupId
        string pairId
    }
    class SavedListOrder {
        string id
        string name
        string[] listIds
    }
    SavedList "1" *-- "0..*" AssociationItem : items
    SavedListOrder ..> SavedList : references list IDs
```

The diagram omits some optional metadata for readability. Relationships are embedded objects or string identifiers, not database-enforced constraints.

## 3. Related values, inheritance and duplicate rules

### 3.1 Shared operators

Inheritance is a mechanism for copying mnemonic arrays between equivalent learning items in regular lists. It is not class inheritance, and there is no independent canonical operator record. The `sharedOperatorKey` identifies related occurrences; the mnemonic arrays are stored separately.

| Global `inheritanceMode` | Effective preference for an item with a shared key |
|---|---|
| `custom` | Enabled unless `sharedInheritanceEnabled` is explicitly `false` |
| `allOn` | Enabled regardless of the stored individual preference |
| `allOff` | Disabled regardless of the stored individual preference |

The global setting does not overwrite the individual flag. Switching back to `custom` therefore restores the previous individual choices. An item without a shared key is not eligible for inheritance. When inheriting from saved lists, the first eligible non-empty mnemonic array is copied. During a save, non-empty eligible source arrays are propagated to eligible occurrences. Empty arrays are not propagated as deletions. Switching inheritance off does not itself erase words already copied.

See [`inheritanceMode.ts`](../mnemo_app/src/utils/inheritanceMode.ts) and [`mode1ListHelpers.ts`](../mnemo_app/src/utils/mode1ListHelpers.ts).

### 3.2 Groups and pairs

Group metadata links related values and distinguishes primary and related entries. Pair metadata additionally distinguishes opening and closing entries, such as paired programming syntax. These fields guide the editor and related generation workflows. They do not merge the underlying items into a single persistent object. Adding and removing mnemonic slots in paired rows is coordinated by the controller, while each row retains its own array. Manual editing does not automatically produce a new word for its partner. Pair and group identifiers do not enforce referential integrity at the storage layer.

### 3.3 Uniqueness and incomplete edits

The normal mnemonic validator trims words, lowercases using the German locale and collapses whitespace. It detects repeated non-empty words in the current list and across other saved regular lists. Across lists, equal non-empty shared operator keys are an exception, regardless of whether inheritance is currently enabled. There is no equivalent exception for duplicate words inside the current list.

Ordinary autosave deliberately does not call `validateMnemonics`, so an incomplete or conflicting intermediate edit can be retained. The editor may display validation errors while these values remain stored. Storage is not an unconditional guarantee of regular-list uniqueness. In contrast, the storage-level Major collision guard rejects newly introduced conflicts between normal number entries and saved Major words. Historic collisions are retained when the existing association identity and normalised word are unchanged.

Major word comparison uses trimming, NFKC normalisation, locale-sensitive lowercasing and whitespace collapsing. It is not identical to the normal mnemonic normalisation. Major data is excluded from the ordinary cross-list duplicate check except where number/Major collision rules apply. See [`mnemonicValidation.ts`](../mnemo_app/src/utils/mnemonicValidation.ts) and [`majorNumberCollisions.ts`](../mnemo_app/src/utils/majorNumberCollisions.ts).

## 4. Application settings

[`types/settings.ts`](../mnemo_app/src/types/settings.ts) and [`settingsStorage.ts`](../mnemo_app/src/services/settingsStorage.ts) define six persisted settings.

| Field | Allowed values | Default |
|---|---|---|
| `inheritanceMode` | `custom`, `allOn`, `allOff` | `custom` |
| `language` | `de`, `en` | `de` |
| `theme` | `classic`, `classicInverted`, `nightBlue`, `warmBeige` | `nightBlue` |
| `majorSystemEnabled` | Boolean | `false` |
| `majorSystemLanguage` | `de`, `en` | `de` |
| `majorSystemSecondaryLanguage` | `de`, `en`, `null` | `null` |

```json
{
  "inheritanceMode": "custom",
  "language": "de",
  "theme": "nightBlue",
  "majorSystemEnabled": false,
  "majorSystemLanguage": "de",
  "majorSystemSecondaryLanguage": null
}
```

The interface language and the Major word language are independent. A secondary language must differ from the primary language; an invalid or identical secondary language becomes `null`. Unknown or invalid individual fields are replaced by defaults, and unrecognised properties are not preserved by the normaliser. Load errors return the default settings and produce a warning. The provider subsequently persists normalised settings, which may replace invalid records. There is no independent version field in the JSON settings object; the storage key contains a version suffix.

The [`AppSettingsContext`](../mnemo_app/src/context/AppSettingsContext.tsx) merges partial changes in React state after initial loading and queues complete settings snapshots for persistence. The active drawer destination, help state, generation request IDs and current editor history are not additional settings fields.

## 5. Major System data

Major data is independent of the regular-list structure and inheritance rules. Its persisted records are partitioned by primary language (`de` or `en`). The fallback word language does not introduce a separate key for each primary/secondary combination in this baseline.

### 5.1 Assignment profile

[`majorAssignmentStorage.ts`](../mnemo_app/src/services/majorAssignmentStorage.ts) defines `MajorAssignmentProfile`:

| Field | Type | Contract |
|---|---|---|
| `schemaVersion` | literal `1` | Current record format |
| `revision` | `number` | Non-negative safe integer; tracks changes to the assignment |
| `digits` | `string[][]` | Ten ordered rows, one for each digit 0 to 9 |

Example of the default German profile before any changes:

```json
{
  "schemaVersion": 1,
  "revision": 0,
  "digits": [["S", "Z", "ẞ"], ["T", "D"], ["N"], ["M"], ["R"], ["L"], ["SCH", "CH", "J"], ["K", "G", "CK"], ["F", "V", "W"], ["P", "B"]]
}
```

A missing profile is represented by the default mapping at revision zero. The editor checks that every row contains valid consonant tokens, with no duplicate token across the mapping. This is structural assignment validation, not complete linguistic validation. The save service increments the revision supplied by the caller; the screen's queue rereads the latest stored revision and avoids writing when the formatted mapping has not changed. Invalid saved records throw rather than silently replacing the user's mapping.

### 5.2 Major list entries

[`majorListStorage.ts`](../mnemo_app/src/services/majorListStorage.ts) stores a record of the form `{ schemaVersion: 1, entries: MajorListEntries }`, where `MajorListEntries` is `Record<string, MajorListEntry>`. Keys are canonical integer strings from `"0"` to `"999"`, without leading zeros. The map may be sparse. The key must equal the entry's `value` field.

| Field | Type | Meaning |
|---|---|---|
| `value` | `string` | Canonical numeric position |
| `symbol` | `string` | Non-empty mnemonic or joined reserve representation |
| `reviewed` | `boolean` | Review flag, not a scientific or linguistic certification |
| `assignmentRevision` | `number` | Revision of the assignment recorded when constructing the entry |
| `source` | `ai`, `manual`, `dictionary`, `default` | Origin marker; historical AI entries are still readable |
| `wordLanguage` | `de` or `en` (optional) | Language metadata for the word or entry |
| `kind` | `single` or `two_word_reserve` (optional) | Distinguishes the structured representation |
| `parts` | `[MajorListPart, MajorListPart]` (optional) | Exactly two parts for a reserve |
| `scene` | `string?` | Optional scene description |
| `catalogVersion` | `string?` | Optional identifier of the default catalogue version |

Each `MajorListPart` contains `value: number`, `symbol: string` and `wordLanguage: MajorSystemLanguage`. Note the numeric part value, distinct from the string key of a full entry.

An illustrative single-word record:

```json
{
  "schemaVersion": 1,
  "entries": {
    "99": {
      "value": "99",
      "symbol": "Puppe",
      "reviewed": true,
      "assignmentRevision": 0,
      "wordLanguage": "de",
      "source": "manual",
      "kind": "single"
    }
  }
}
```

A separate illustrative two-word entry:

```json
{
  "value": "999",
  "symbol": "Puppe + Biene",
  "reviewed": true,
  "assignmentRevision": 0,
  "wordLanguage": "de",
  "source": "manual",
  "kind": "two_word_reserve",
  "parts": [
    {"value": 99, "symbol": "Puppe", "wordLanguage": "de"},
    {"value": 9, "symbol": "Biene", "wordLanguage": "de"}
  ]
}
```

The reserve illustrates the implemented 2+1 numeric partition (`floor(value / 10)` and `value % 10`); it is intentionally not presented as a phonetically correct example. A mismatch is permissible for a manual entry. Stored reserves require a three-digit value, two structurally valid parts and an exact joined symbol with ` + ` as separator. Their sources must be `default` or `manual`. A single-word record cannot carry reserve parts. The joined representation is not passed to the single-word phonetic validator as a single word.

The reader validates the record format, entry fields, key consistency, source, revision, reserve structure and duplicate normalised symbols within that language. It is not a comprehensive schema validator of every optional field: for instance, it does not validate the type of `scene`. `saveMajorList` serialises its argument without repeating all read-time validation. Higher-level editing and import operations are responsible for producing valid records. A malformed entry or duplicate can cause the entire language list to fail loading.

### 5.3 Phonetic validity and revision semantics

[`majorManualEntry.ts`](../mnemo_app/src/services/majorManualEntry.ts) separates entry construction from the phonetic result. Non-empty input at a valid position can be stored even when it does not match the current sound assignment. The interface displays a warning. `reviewed: true` on a manual entry identifies the user's own choice, not proof of a correct sound code. Duplicate and structural constraints still apply.

A single entry may record the matching secondary language's revision. A two-word manual reserve records the primary revision and language metadata for each part; individual part revisions are not stored. The existing fields therefore cannot be treated as a comprehensive version history of every language involved in a mixed-language entry. Detailed phonetic matching and catalogue selection are covered in the Major System documentation.

### 5.4 Cross-list collision boundaries

| Comparison | Implemented scope |
|---|---|
| Major entry against another entry in the same primary-language list | Reject duplicate normalised full symbols |
| Major manual edit against ordinary number lists | Reject matching normalised symbols |
| New ordinary number association against Major entries | Check both German and English Major stores; preserve historic collisions |
| Major against ordinary non-number lists | No Major-specific collision guard |
| Major manual edit against the other primary-language Major list | Not a general cross-language restriction |
| German default import against the separate English list | Include English stored words in the blocked set |

These comparisons use the full stored symbol, not a uniqueness index over every individual word in a reserve. The checks are performed at different stages and do not constitute a single atomic cross-store constraint.

## 6. Storage key inventory

All keys are implemented by the client storage services. The table expands the two language prefixes into their concrete possible keys; not all keys must exist on every installation.

| Key | Stored value | Owner |
|---|---|---|
| `@methusalem_saved_lists` | JSON array of `SavedList` | `listStorage.ts` |
| `@methusalem_saved_list_orders` | JSON array of `SavedListOrder` | `listStorage.ts` |
| `@mnemo_app_settings_v1` | JSON settings object | `settingsStorage.ts` |
| `@mnemo_major_assignment_v1_de` | German assignment profile | `majorAssignmentStorage.ts` |
| `@mnemo_major_assignment_v1_en` | English assignment profile | `majorAssignmentStorage.ts` |
| `@mnemo_major_list_v1_de` | German-primary Major record | `majorListStorage.ts` |
| `@mnemo_major_list_v1_en` | English-primary Major record | `majorListStorage.ts` |
| `@mnemo_major_v10_seeded_v1_de` | Plain string `done` after successful initial provisioning | `majorDefaultInitialization.ts` |

The historical Methusalem prefix is part of the persistence contract. Renaming it for branding without a migration could make previous lists inaccessible. The seed marker is not a list record, an application version or an indication of phonetic review. Source files: [`listStorage.ts`](../mnemo_app/src/services/listStorage.ts), [`majorDefaultInitialization.ts`](../mnemo_app/src/services/majorDefaultInitialization.ts).

## 7. Save lifecycle and consistency

| Area | Save trigger | Coordination |
|---|---|---|
| Regular lists | Dirty edits after 500 ms; attempted flush before a regular list switch and on inactive/background AppState | Revision check for clean status, no general serial write queue |
| Major assignments | Valid changed draft after 700 ms; flush on assignment language change | Screen-level promise queue, latest revision reread |
| Major list | Draft changes after 700 ms or focus loss; explicit catalogue restore | Screen lock, draft snapshots, primary assignment revision check, per-language write queue |
| Settings | Changes after initial load | Provider-level promise queue |

### 7.1 Regular lists

The controller builds a new list or updates an existing list (preferring the current editing ID, otherwise a matching type and subtype). It copies the editor arrays, retains incomplete intermediate values and applies relevant inheritance updates. `saveStoredLists` checks newly introduced number/Major collisions, then writes the entire list array. A failed save is reported and an attempted regular list switch is blocked when the required flush fails.

```mermaid
sequenceDiagram
    participant E as Regular editor
    participant C as Controller
    participant S as Save service
    participant P as List storage
    participant K as AsyncStorage
    E->>C: Change mnemonic
    Note over C: Dirty revision and 500 ms debounce
    C->>S: Copy items and build updated lists
    S->>S: Synchronise eligible shared operators
    S-->>C: Updated list array
    C->>P: Save array
    P->>K: Read prior lists and Major records if needed
    P->>P: Check new number/Major conflicts
    P->>K: Write list array
    P-->>C: Result
    C->>C: Mark clean only if revision still matches
```

The save revision protects the dirty flag, not the ordering of all underlying writes. Multiple asynchronous saves can operate on stale snapshots. Moreover, `loadStoredLists` rewrites migrated data during reading. This should be considered when introducing concurrent editors or multi-tab usage. `prepareItemsForSave` trims and filters words, but the ordinary silent autosave path intentionally copies editor contents directly rather than using that preparation step.

Clearing the active list resets every mnemonic array to `[""]`, resets editor history and marks the list dirty, while retaining learning values and metadata. It is not a deletion of the list record, and empty inherited values are not propagated to other lists. Deleting a saved list filters its ID out of the stored list array. There is no undo history or tombstone at the persistence layer.

### 7.2 Major writes

`updateMajorList` serialises read-modify-write operations within each primary language and rereads the latest stored entries before applying an updater. It is not a shared transaction with ordinary lists, assignments or the other language. The Major screen checks the primary assignment revision and ordinary number symbols before a queued operation; those checks are snapshots, not a lock over all stores. It clears only draft values that still match a successfully saved snapshot. Empty draft values delete the corresponding entry from the map.

Pending timers can be cancelled when screens unmount or settings change. A cancelled timer is not proof that unsaved edits were flushed. Browser close, refresh, rapid navigation, interrupted writes and multiple tabs require practical verification. AsyncStorage writes are not a substitute for cross-record transactions or a durable backup policy.

## 8. Compatibility and initial catalogue provisioning

### 8.1 Regular legacy records

The reader in `listStorage.ts` supports selected historical formats. A record with truthy `listType` and `subtype`, an item array, string item values and mnemonic arrays follows the newer-format path: item identifiers and values become strings, mnemonic elements are converted to trimmed strings and empty values are removed. Other properties are preserved through object spreads. For IT symbol `=`, historical shared operator metadata is removed.

The fallback path interprets older number-list records using `mode`, `items[].number` and `items[].symbol`. A mode equal to `thousands` becomes that subtype, otherwise `zeroToHundred` is used. Missing IDs, names and dates receive defaults. New item IDs are derived from the number and subtype. The migrated array is written back during loading.

This compatibility mechanism does not cover every possible malformed record. Invalid JSON may throw; a non-array top-level value returns an empty array. Some incomplete modern records can be misinterpreted as legacy records because the distinction is heuristic. The function does not perform exhaustive enum, timestamp, uniqueness or relationship validation. Before extending migrations, preserve original data and test both current and old record shapes, including malformed cases.

### 8.2 Initial Major catalogue

The German-primary default catalogue can be provisioned once with optional English fallback. The initialisation service checks the seed marker, verifies the relevant default sound mappings, blocks occupied ordinary number symbols and words in the separate English Major list, and imports available entries without overwriting existing entries. Only after list persistence succeeds does it write the seed marker. The marker prevents intentionally deleted entries from being silently reintroduced on later openings. A crash between the list write and marker write can cause a later provisioning attempt; the operation retains existing entries.

English-primary lists do not currently receive a separate automatic default catalogue. Enabling English fallback after the initial marker exists does not automatically fill every missing entry. Restoring a German block is a separate operation that replaces the selected 100-position range with available catalogue entries, subject to mapping compatibility, existing words outside the range and blocked symbols. Personal entries in that block may be lost, and blocked positions may remain empty. This is not a backup restore.

Future language-combination-specific catalogues should have distinct catalogue identities and compatibility rules. The current language-partitioned keys and single German seed marker must not be assumed to be sufficient for every future combination.

## 9. Data protection and the hosted web demonstration

The application uses local JSON storage, not a user account or a synchronised database. The source does not implement application-level encryption, an export/import interface, an automated personal-data backup system or a complete recovery workflow. Do not treat client storage as appropriate for secrets. The OpenAI API key belongs to the backend configuration and must never be embedded in a public web export or saved as a client setting.

Verify deployment changes on the [hosted demo?s HTTPS origin](DEPLOYMENT.md). Web persistence must be considered browser- and origin-specific: changing the scheme, host or port may create a different storage context. Local development data should not be assumed to appear in a hosted demo. Clearing site data, private browsing, storage restrictions and browser policies can affect availability. Test reload, separate sessions, updates, storage failure and multi-tab behaviour with synthetic data. Provide clear information about what is stored locally and what may be sent to the backend for generation; individual personal mnemonic words can be included in exclusions or pair-generation inputs.

A public demo does not require exposing personal lists from the development environment. A static or restricted demo can use clearly labelled synthetic examples if live generation is unavailable. The deployment origin, data retention policy and live generation access remain future decisions. See [BACKEND.md](BACKEND.md) for server-side boundaries.

## 10. Future data model evolution

The following are design requirements for future work, not existing schemas or promises of a particular technology.

| Planned capability | Data design implications |
|---|---|
| More learning list types and mnemonic categories | Stable identifiers, extension of classification and templates, decision on per-word metadata |
| Language-combination-specific Major catalogues | Explicit catalogue identity, mapping compatibility, version and provenance; preservation of personal overrides |
| Training | Defined study items, recall attempts, timestamps and review state; distinguish a mnemonic from performance data |
| Dreamscapes | Structured narrative and spatial relationships, ordered elements and references to learned associations |
| Accounts and synchronisation | Ownership, globally unique identities, record revisions, conflict handling and deletion semantics |
| Research version and pilot study | Versioned instruments and outcome definitions, consent and pseudonymous participant identifiers where appropriate, controlled collection and access |

Before adding a remote database, define how locally stored user data is identified, migrated and recovered. A future migration strategy should separate app version from record schema versions, preserve original records until conversion succeeds, validate referential relationships and support repeatable migration tests. Do not silently reinterpret existing language profiles or overwrite previously personalised symbols. Future research data should be clearly separated from ordinary learning data, with a study-specific collection plan and appropriate privacy and ethical review.

## 11. Verification and implementation references

The baseline was recovered from the verified release backup. Both archive SHA-256 checksums matched, `git fsck --full` succeeded and the checked-out commit matched `v1.0.1`. Four existing scripts were rerun in an isolated source checkout with Node.js 22.16.0 using `node --experimental-strip-types scripts/<filename>`:

| Script | Result and scope |
|---|---|
| [`test-major-integration.cjs`](../mnemo_app/scripts/test-major-integration.cjs) | Pass: new number/Major collision rules and custom sound mappings |
| [`test-major-manual-defaults.cjs`](../mnemo_app/scripts/test-major-manual-defaults.cjs) | Pass: manual entries, default initialisation and reserve behaviour, including source checks |
| [`test-pre-c-clear.cjs`](../mnemo_app/scripts/test-pre-c-clear.cjs) | Pass: eight source-level checks of clear-list behaviour |
| [`test-pre-c-keep-list.cjs`](../mnemo_app/scripts/test-pre-c-keep-list.cjs) | Pass: eleven checks of navigation and saved-list reopening behaviour |

These checks do not constitute a device-level persistence test, a migration fuzz test, a concurrent-write stress test or a fresh full regression run. That documentation audit used no real user records, live backend or deployed demo.

Further source references: [`useMode1Controller.ts`](../mnemo_app/src/hooks/useMode1Controller.ts), [`mode1SaveService.ts`](../mnemo_app/src/services/mode1SaveService.ts), [`major/assignment.tsx`](../mnemo_app/src/app/major/assignment.tsx), [`major/list.tsx`](../mnemo_app/src/app/major/list.tsx), [`majorDefaultCatalog.ts`](../mnemo_app/src/services/majorDefaultCatalog.ts). See the [frontend document](FRONTEND.md) for UI coordination and the [architecture document](ARCHITECTURE.md) for system boundaries.

## 12. List export and exchange

The regular and Major list editors create a local snapshot when the user selects a download format. Regular lists use the live editor entries, including visible inherited associations. Major System export starts with the manual keys 0000, 000 and 00 before the regular strings 0 through 999 in the active language. TXT, CSV, JSON, PDF and DOCX share this 1,003-row snapshot. Numbers 0–100 starts with the same three keys before 0 through 100. Distinct ordinary number keys may share a mnemonic. Each key may have several answers. Major retains its separate conflict checks. Loading older lists adds only absent positions and keeps existing IDs and assignments. The local generation endpoint validates those strings against its canonical template. Thousands is unchanged. Unsaved Major drafts take precedence over their stored values. Export does not write to storage or contact the backend.

| Format | Representation |
|---|---|
| TXT | Localized title and headings, followed by the original value, display description where available, and mnemonics. Source line breaks are kept, with two spaces added before continuation text. Additional mnemonics start on indented lines. Use TXT for reading and JSON for reconstruction. |
| CSV | UTF-8 with BOM, quoted fields and CRLF record separators. Each mnemonic gets a row, ordered by entry and mnemonic position. Entries with no mnemonic have a blank mnemonic index. |
| JSON | UTF-8 canonical snapshot with `format: "mnemo-list"` and `schemaVersion: 1`. The entries array preserves order, original string values, mnemonic arrays and empty positions. |

CSV prefixes an apostrophe to fields that begin with formula markers (including common fullwidth variants), markers after leading whitespace or control characters, or leading tab, carriage return or newline. This reduces formula execution risk. Spreadsheet behavior varies. Excel and similar tools may coerce numeric-looking text even when the CSV bytes preserve leading zeros. Import those columns as text when the spreadsheet offers that option.

JSON keeps stored and localized names separate. For regular lists it keeps the category, subtype, original descriptions, display descriptions, entry identifiers and group, pair and inheritance metadata. For an existing saved list it also keeps the list identifier and creation timestamp. For Major lists it keeps the active and fallback languages, assignment mappings with revisions, and available provenance and reserve-word metadata. A Major draft is explicitly marked and carries the current text. It has no stored-entry provenance until the editor saves it. Global settings outside the list context and storage bookkeeping stay outside this exchange format. An import can reconstruct supported list data through the existing storage model once validation and conflict handling are implemented.

### Printable documents

Word and PDF use the same presentation model. It applies the A4 document standard with 20 mm margins, a white page, fixed Mnemo colors, localized headings, and a count of populated positions separate from the number of available learning positions. Web actions download a generated file through a temporary browser URL. Native Android and iOS actions write TXT, CSV or JSON to a unique app cache directory and open the system share sheet. The receiving app can still read the file after the sheet closes. Mnemo attempts to remove its share directories after seven days on a later export, and the OS can clear its cache sooner. Word packs editable OOXML locally.

| Layout | Subtypes | Arrangement |
|---|---|---|
| Compact portrait | Number lists, Major System, Latin, Greek, Hebrew and Japanese letter lists | Two tables with 25/75 percent value and mnemonic columns. Page order is left table top to bottom, then right table top to bottom. |
| Standard portrait | Math, physics, chemistry, IT operators, and unrecognized subtypes | One table with 40/60 percent columns. The original symbol precedes its display description. |
| Wide landscape | Bash, Git Bash, Python built-ins and coding syntax | One table with 60/40 percent columns. Commands use a monospace font, with descriptions and mnemonics set in the standard font. |

The compact planner budgets the two columns using estimated Word font widths and available page height. More than four estimated lines in an association row or three in the title switches the entire document to the standard portrait layout. Word receives paragraphs and runs with source line breaks and tabs, native wrapping, repeated headings, and keep-together rows. An oversized full-page row can continue under Word's table pagination rules. Font substitution and pagination can differ across document readers. JSON remains the exchange format for exact source content and ordering.

Word requests Noto Sans, Noto Sans Mono, Noto Sans Hebrew and Noto Sans Math. These fonts are reader-side fonts for Word export. Open the resulting documents with the intended fonts installed when verifying pagination and glyphs.

The web menu offers PDF only when the five required static Noto TrueType faces are bundled. The production build verifies those faces and Noto Sans JP Variable byte for byte and copies the five supplied SIL Open Font License 1.1 notices and the supplementary font attribution. The loader reads cached font bytes from same-origin static app assets. Native has a local asset reader, while both PDF and Word remain out of the native menu pending device and runtime verification.

PDF emits embedded selectable text. It uses per-run fonts and reorders mixed Hebrew and Latin glyphs visually while retaining logical line text in PDF marked content. PDF readers can differ in extraction order, particularly between compact columns. Missing glyphs, unsupported code points and input requiring unimplemented text shaping produce a localized error with TXT, CSV, JSON and DOCX as alternatives. Noto Sans JP covers all 92 basic kana. The loader checks snapshot content including the mnemonic text before fetching the same-origin Japanese asset. jsPDF 4.2.1 embeds glyphs from the default Thin outlines (weight 100) and writes Unicode mappings. The source variable font is unchanged. Japanese coverage outside the tested characters depends on glyph availability and shaping requirements. DOCX preserves the characters and needs Japanese font support on the reader. Phase H verified the supplied Noto fonts against the original 15 built-in list types in English and German and for all 1,000 Major positions. Visual checks in a document reader remain pending.

For the PDF bundle and verification fixtures, place the five static TrueType builds and NotoSansJP-Variable.ttf in `mnemo_app/assets/document-fonts/`. Obtain them from the official Noto project and retain each supplied SIL Open Font License notice and attribution with its assets. Use Noto Sans Regular and Bold and Noto Sans Mono Regular from the Latin/Greek/Cyrillic releases, Noto Sans Hebrew Regular from the Hebrew release, and Noto Sans Math Regular from the Math release. The Hebrew notice names the Noto Project Authors (2022), while the face names the Noto Project Authors (2024). The Math notice names the Noto Project Authors (2022), while the face names Google LLC (2022). The supplementary attribution records the exact embedded statements, versions, source references and SHA-256 hashes. The supplied notice texts are preserved verbatim. Exact upstream release tags and download provenance remain unverified. [Bundled font attribution](../mnemo_app/assets/document-fonts/FONT-ATTRIBUTION.txt) [Noto Latin, Greek and Cyrillic](https://github.com/notofonts/latin-greek-cyrillic/releases) · [Noto Hebrew](https://github.com/notofonts/hebrew/releases) · [Noto Math](https://github.com/notofonts/math/releases) · [SIL Open Font License](https://openfontlicense.org/)

Special Characters uses category `letters` and subtype `specialCharacters`. The backend template owns the ASCII punctuation inventory in semantic order. Moving the drawer item leaves the storage key unchanged. Loading sorts whole entries by literal character, retaining unknown values at the end. Repeated loads are stable.

~~~text
.,:;!?'"`()[]{}<>+-*/=%&|^~\_@#$
~~~

Survival history can include aggregate `memorizationMs` and `recallMs`. Missing fields are valid on older records. Round details, targets and submissions stay in memory. Version 2 best identities are unchanged.

The drawer change preserves inheritance. Mode 1 and Survival reuse the checked-in offline projection. Special Characters reuses existing inheritance keys for exact addition, equality, comparisons and bracket characters where the meanings are compatible. Physics and Coding Syntax currently have no compatible standalone punctuation entries. IT assignment, Unicode lookalikes and compound operators remain distinct. A populated local mnemonic takes precedence across the Special Characters boundary, and saving one list leaves populated lists on the other side intact. The global Custom, All enabled and All disabled settings still control participation.

### Training sessions and local summaries

A session snapshot freezes each included source identity, category, subtype when applicable, display language, learning positions, descriptions and all nonblank effective mnemonics. Forward group identity combines the canonical source ID and original entry ID. Ordinary reverse groups retain all contributing source IDs and the literal cue. Original ordering follows Mode 1 drawer order and then entry order. Random ordering shuffles the combined pool before applying the scope. The active Major language and fallback are represented separately. Snapshots, sequence targets and recall input are in-memory session data.

AsyncStorage key `@mnemo_training_history_v1` stores a versioned envelope with up to 150 recent summaries and up to 40 Survival best records. Recall stores source ID, original question count, first-attempt correct count, repeat count, date and duration. Survival stores mode, profile version, configuration identity, successful levels, successful-round character count, final attempted length, date and duration. New summaries store a hint count. Recall also stores the number of groups completed with help, including retries and repetitions. Survival resets its round hint counter at each new level. Bests compare completed levels within the same variant, profile version, configuration and assistance category. Missing hint counts on older records stay unknown and have their own category. The separate `@mnemo_training_password_tutorial_v1` key records tutorial completion. Raw sequences, answers and individual prompt responses are omitted from persistent history.

The app stores validated Recall and Survival settings under `@mnemo_training_preferences_v1_<mode>`. General retains the existing `recall` key, and each specialized trainer has its own key. General stores its selected canonical IDs separately under `@mnemo_training_recall_sources_v1`. The version-2 Survival best identity includes the variant, the sequence system or available Major alphabet, and all six timing settings. Version-1 summaries and bests remain in local history under their original identities.

Recall summaries can include retry attempts and successful retries as optional counters. Previous summaries remain readable. A successful retry leaves first-attempt and later repetition scores separate.
