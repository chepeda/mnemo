# Backend and HTTP API

[Project overview](../README.md) | [System architecture](ARCHITECTURE.md) | [Frontend](FRONTEND.md)

**Application baseline:** `v1.0.1` (`8035534a6e938a66bdf37b094d76f708a37310bc`). This document describes the frozen implementation, not a public production API. The examples use local development addresses and illustrative mnemonic responses rather than recorded model outputs.

## 1. Responsibilities and source organisation

The backend is a single Node.js application using Express. It supplies predefined regular learning list templates and generates text-based mnemonic suggestions through the OpenAI Responses API. It does not implement Training or Dreamscapes, maintain personal learning lists, authenticate users or provide a central database. The Major System is implemented on the client and has no dedicated server endpoint in this baseline.

| File | Responsibility |
|---|---|
| [`index.js`](../mnemo_server/index.js) | Initialisation, list definitions, category planning, AI instructions, validation, HTTP handlers |
| [`aiLanguage.js`](../mnemo_server/aiLanguage.js) | Output language normalisation and instructions for newly generated mnemonic words |
| [`test-api-routes.mjs`](../mnemo_server/test-api-routes.mjs) | Route registration and local template checks using mocked dependencies |
| [`package.json`](../mnemo_server/package.json) | ES module configuration and dependency declarations |
| [`package-lock.json`](../mnemo_server/package-lock.json) | Resolved dependency versions |

| Dependency | Resolved version | Purpose |
|---|---|---|
| Express | 5.2.1 | HTTP routing and JSON parsing |
| CORS | 2.8.6 | Cross-origin response headers |
| dotenv | 18.0.1 | Local environment configuration |
| OpenAI SDK | 7.20.0 | Server-side access to the Responses API |

The backend is separately managed from the Expo frontend. The client HTTP adapter is [`mnemonicApi.ts`](../mnemo_app/src/services/mnemonicApi.ts); the generation workflow is coordinated by [`mode1GenerationService.ts`](../mnemo_app/src/services/mode1GenerationService.ts) and [`useMode1Controller.ts`](../mnemo_app/src/hooks/useMode1Controller.ts).

## 2. Runtime configuration

From the repository root, install the backend dependencies with `cd mnemo_server && npm ci`. Create a local `mnemo_server/.env` file:

```dotenv
OPENAI_API_KEY=your_openai_api_key
PORT=3001
```

Start the server from `mnemo_server/`:

```bash
node index.js
```

`dotenv.config()` loads local environment configuration. The process throws at startup if `OPENAI_API_KEY` is absent or empty, even if only non-AI list templates are needed. A non-empty setting is not proof of valid credentials or model access. `PORT` defaults to 3001 when unset or empty. The server does not explicitly set a listen host or configure TLS. The existing backend npm test command is a placeholder, and there is no backend npm start script in this baseline.

The Express application installs `cors()` without an origin allowlist and `express.json({ limit: "1mb" })`. The JSON limit restricts request body size, not the number of model requests, token usage or cost. These middleware settings do not provide authentication or authorisation.

The frontend uses `EXPO_PUBLIC_API_URL`, defaulting to `http://localhost:3001` if the environment value is absent. On a physical device the base URL must be reachable from that device. The base URL is public client configuration, not a secret. The API key must remain on the server and must not be committed or included in a web bundle.

## 3. List definitions and metadata

`LIST_DEFINITIONS` defines the permitted learning values for each regular list subtype. The source stores learning values as strings, preserving case, spelling and Unicode notation. Numerical values such as `42` are represented as `"42"`. The range 0 to 100 has no separate entries for zero-padded representations such as `"07"`.

| Subtype identifier | Internal list type | Positions | Batch size |
|---|---|---:|---:|
| `zeroToHundred` | numbers | 101 | 20 |
| `thousands` | numbers | 20 | 20 |
| `latinUppercase` | letters | 26 | 13 |
| `latinLowercase` | letters | 26 | 13 |
| `greekUppercase` | letters | 24 | 12 |
| `greekLowercase` | letters | 24 | 12 |
| `hebrew` | letters | 27 | 14 |
| `mathematicalSymbols` | science | 25 | 13 |
| `physicalSymbols` | science | 15 | 15 |
| `chemicalSymbols` | science | 24 | 12 |
| `itSymbols` | science | 21 | 11 |
| `bashCommands` | science | 168 | 20 |
| `gitBashCommands` | science | 38 | 20 |
| `pythonFunctions` | science | 47 | 20 |
| `codingSyntax` | science | 61 | 20 |
| **Total** | | **647** | |

IT is a separate knowledge area in the presentation but uses the internal `science` list type. The total counts list positions, not distinct values across every list. Both the subtype identifiers and the metadata are also relevant to the frontend contracts in [`lists.ts`](../mnemo_app/src/types/lists.ts).

`getListTemplate(subtype)` returns each learning value with its predefined metadata. The metadata can also be attached to generated items by `generateFullList`. It is not supplied by the AI model.

| Item field | Type | Meaning |
|---|---|---|
| `value` | string | Learning value, required |
| `transcription` | string, optional | Reading or transliteration |
| `meaning` | string, optional | Predefined description |
| `sharedOperatorKey` | string, optional | Identifier linking related operators |
| `groupId` | string, optional | Related-item group identifier |
| `groupRole` | `primary` or `related`, optional | Role within the group |
| `pairId` | string, optional | Identifier of an opening/closing pair |
| `pairRole` | `opening` or `closing`, optional | Role within the pair |
| `symbol` | string | Generated mnemonic word, present in generated items rather than templates |

The server does not return local editor IDs, arrays of multiple mnemonic words, inheritance flags or saved-list records. The frontend converts API items to its own association model. Predefined meanings and transcriptions are not translated by the generation endpoint; the client has separate localisation mechanisms for displayed metadata.

## 4. HTTP API reference

All paths below are relative to the backend base URL, normally `http://localhost:3001`. POST requests use `Content-Type: application/json`. The tables describe the intended input types used by the frontend, not a comprehensive runtime schema enforced by the server.

| Method | Path | Responsibility | Model call |
|---|---|---|---|
| GET | `/api/health` | Availability and supported subtypes | No |
| GET | `/api/lists/:subtype/template` | Retrieve an unassigned regular list | No |
| POST | `/api/symbols/generate` | Generate a full list or a selected subset | Normally yes |
| POST | `/api/symbols/regenerate` | Generate one new mnemonic word | Yes |
| POST | `/api/symbols/generate-pair` | Generate two related mnemonic words | Yes |
| POST | `/api/symbols/generate-pair-partner` | Generate a counterpart to an existing word | Yes |

There is no `/api/major/` route in this version. An explicit empty `values` array in the full-list endpoint returns an empty list without a model call.

### 4.1 GET /api/health

No request body is required.

```bash
curl http://localhost:3001/api/health
```

Successful response (200):

```json
{
  "ok": true,
  "supportedLists": [
    "zeroToHundred", "thousands", "latinUppercase", "latinLowercase",
    "greekUppercase", "greekLowercase", "hebrew", "mathematicalSymbols",
    "physicalSymbols", "chemicalSymbols", "itSymbols", "bashCommands",
    "gitBashCommands", "pythonFunctions", "codingSyntax"
  ]
}
```

This endpoint confirms that the application is responding and exposes the configured subtype identifiers. It does not contact OpenAI or verify credentials, model availability or remaining quota. The frontend does not use it as a prerequisite for every request.

### 4.2 GET /api/lists/:subtype/template

| Parameter | Type | Description |
|---|---|---|
| `subtype` | string, path parameter | One of the identifiers in section 3 |

```bash
curl http://localhost:3001/api/lists/mathematicalSymbols/template
```

Successful response (200), abbreviated to the first item for readability:

```json
{
  "subtype": "mathematicalSymbols",
  "items": [
    {"value": "+", "meaning": "Addition", "sharedOperatorKey": "addition"}
  ]
}
```

The actual response includes all 25 mathematical learning positions. The route does not generate mnemonic words. An unknown subtype returns 400 with `{"error":"Unbekannter Listentyp."}`. Unexpected handler errors return 500.

### 4.3 POST /api/symbols/generate

| Request field | Intended type | Behaviour |
|---|---|---|
| `subtype` | string | Preferred list identifier, takes precedence over `mode` unless nullish |
| `mode` | string | Legacy alias currently sent by the frontend |
| `values` | string array, optional | Requested subset; omitted or non-array input selects all configured values |
| `excludedSymbols` | string array, optional | Previously used words; defaults to an empty array |
| `enabledCategories` | string array, optional | Allowed category identifiers; defaults to `general` if no recognised entries remain |
| `language` | `de` or `en`, optional | New word language; defaults to German unless exactly `en` |

Either `subtype` or `mode` must identify a configured list. Array values are converted to strings, deduplicated in insertion order and checked against the subtype's allowed set. An invalid requested learning value currently causes a 500 response rather than a 400 response. An empty array is not equivalent to omitting `values`.

Example request body:

```json
{
  "mode": "zeroToHundred",
  "values": ["7", "42", "8"],
  "enabledCategories": ["general"],
  "excludedSymbols": ["piano"],
  "language": "en"
}
```

Illustrative successful response (200):

```json
{
  "mode": "zeroToHundred",
  "subtype": "zeroToHundred",
  "items": [
    {"value": "7", "symbol": "lighthouse"},
    {"value": "42", "symbol": "elephant"},
    {"value": "8", "symbol": "rocket"}
  ]
}
```

Both identifier fields are returned for compatibility. Results follow the selected value order and receive the corresponding predefined metadata. The endpoint returns a single completed response, not streamed intermediate batches. If a later batch fails, the handler returns an error instead of a partial list, although earlier model calls may already have incurred costs.

### 4.4 POST /api/symbols/regenerate

| Request field | Intended type | Behaviour |
|---|---|---|
| `value` | string | Learning value to regenerate |
| `existingSymbols` | string array, optional | Words to exclude; defaults to an empty array |
| `enabledCategories` | string array, optional | Category selection |
| `language` | `de` or `en`, optional | New word language |

Example request:

```json
{
  "value": "42",
  "existingSymbols": ["elephant", "piano"],
  "enabledCategories": ["general"],
  "language": "en"
}
```

Illustrative response (200):

```json
{"value": "42", "symbol": "compass"}
```

The route checks for an undefined value or an empty string after coercion and trimming. It does not accept a subtype parameter or validate membership in a particular list. Consequently, the intended string contract is narrower than the actual accepted input. For example, `null` is coerced to `"null"` instead of being explicitly rejected. The route invokes `generateUniqueBatch` for a single value.

### 4.5 POST /api/symbols/generate-pair

| Request field | Intended type | Behaviour |
|---|---|---|
| `openingValue` | string | First learning value |
| `closingValue` | string | Second learning value |
| `existingSymbols` | string array, optional | Words to exclude |
| `enabledCategories` | string array, optional | Category selection |
| `language` | `de` or `en`, optional | New word language |

Example request:

```json
{
  "openingValue": "(",
  "closingValue": ")",
  "existingSymbols": ["piano"],
  "enabledCategories": ["general"],
  "language": "en"
}
```

Illustrative response (200):

```json
{"openingSymbol": "lock", "closingSymbol": "key"}
```

The prompt asks for different but meaningfully related concrete images, without deriving their meaning from the bracket characters. The route rejects undefined or blank values, but does not check that the two values form a supported pair or are distinct. Like regeneration, it does not explicitly reject `null`. The frontend determines eligible pairs through predefined pair metadata. The server checks that the returned words are non-empty, mutually distinct after normalisation and absent from the exclusion set.

### 4.6 POST /api/symbols/generate-pair-partner

| Request field | Intended type | Behaviour |
|---|---|---|
| `fixedSymbol` | string | Existing mnemonic word to retain |
| `missingValue` | string | Learning value requiring its counterpart |
| `existingSymbols` | string array, optional | Words to exclude |
| `enabledCategories` | string array, optional | Category selection |
| `language` | `de` or `en`, optional | Language of the new word only |

Example request:

```json
{
  "fixedSymbol": "lock",
  "missingValue": ")",
  "existingSymbols": ["lock", "piano"],
  "enabledCategories": ["general"],
  "language": "en"
}
```

Illustrative response (200):

```json
{"symbol": "key"}
```

The handler rejects nullish or blank required fields and coerces other provided values to strings. It does not validate list membership. The original fixed symbol is not regenerated. The new word must be non-empty after normalisation, differ from the fixed symbol and not match an excluded word.

## 5. Generation pipeline

```mermaid
flowchart TD
    R[Full list or selected values] --> V[Resolve subtype and requested values]
    V --> C[Resolve categories and language]
    C --> B[Split values into sequential batches]
    B --> P[Create randomised category plan]
    P --> A[Request structured model output]
    A --> X[Parse and map output to requested values]
    X --> D{All candidates accepted?}
    D -->|No and attempts remain| P
    D -->|No and attempts exhausted| E[Return generation error]
    D -->|Yes| N{More batches?}
    N -->|Yes, extend exclusions| B
    N -->|No| M[Attach predefined metadata]
    M --> S[Return complete JSON result]
```

The diagram describes normal control flow. Model or parsing exceptions can terminate the operation before the duplicate retry loop completes. On retry, only rejected values are requested and accepted words remain excluded.

### 5.1 Category planning

| Category identifier | Intended mnemonic content |
|---|---|
| `general` | Concrete objects, animals, plants, professions and other visualisable concepts |
| `famousPeople` | Recognisable real people |
| `fictionalCharacters` | Recognisable fictional characters |
| `superheroes` | Recognisable superheroes |

`resolveEnabledCategories` filters requested categories against `SYMBOL_CATEGORIES` and falls back to `general` when the input is not an array or no recognised entries remain. It does not deduplicate category requests. `createCategoryPlan` uses a Fisher-Yates shuffle of the enabled entries and assigns categories in shuffled cycles. The plan is regenerated for each ordinary model call, including retries, rather than maintained across the entire list. This encourages variety but does not guarantee exact balance across batches or verified category membership. Pair and partner prompts receive permitted categories without a per-value category plan.

### 5.2 Model and output schemas

The three model request functions use `openai.responses.create` with the model identifier `gpt-5.6-luna` hard-coded in each function. This is a record of the frozen source configuration, not a claim of current model availability. The model is not selected through an environment variable in this version.

Developer instructions specify concrete, visually distinct words, discourage abstract concepts, emojis, singular/plural variants and closely related duplicates, and ask that ordinary associations not be determined by the learning value itself. User-role inputs contain serialised request data, exclusion lists and, where applicable, category assignments. In the partner prompt, `fixedSymbol` and `missingValue` are additionally interpolated into developer instructions. This is an input trust boundary that should be reviewed before external access is enabled.

| Function | Structured output schema name | Required response fields |
|---|---|---|
| `askAIForSymbols` | `value_symbols` | `items`, each with string `value` and `symbol` |
| `askAIForMnemonicPair` | `mnemonic_pair` | String `openingSymbol` and `closingSymbol` |
| `askAIForMnemonicPartner` | `mnemonic_partner` | String `symbol` |

All three schemas specify strict structured output and disallow additional properties at the defined object levels. The implementation parses `response.output_text` as JSON. For ordinary generation it maps returned values to symbols and reconstructs the requested order. Missing or empty requested symbols cause an exception before the outer duplicate retry stage. Extra unrequested values are not returned to the caller; repeated model output keys are collapsed by the map, with the last entry for a value taking precedence. No separate complete runtime schema validator is used.

Structured output constrains format, not linguistic suitability, semantic distinctiveness, category correctness or learning effectiveness. The generation instructions are goals, not verified properties of every returned word.

### 5.3 Duplicate checks and retry behaviour

`normalizeSymbol` converts its input to a string, trims whitespace, lowercases it with the `de-DE` locale and collapses consecutive whitespace. It does not apply Unicode normalisation, stemming, translation or semantic similarity checks.

`generateUniqueBatch` maintains a set of forbidden normalised symbols and a map of accepted values. It accepts non-empty candidates that do not match the exclusion set, adds accepted words to that set and retries only values that have not been accepted. The maximum is four attempts per batch, including the initial attempt. Earlier accepted words remain in the exclusion list for the subsequent model call. `generateFullList` also carries accepted symbols forward across batches within one request.

`generateUniqueMnemonicPair` and `generateUniqueMnemonicPartner` each use a separate four-attempt loop. They extend exclusions with rejected suggestions before retrying. The pair checks both words against each other and the forbidden set; the partner also compares its candidate against the fixed word.

An API exception, missing requested word or invalid JSON is not caught and retried by these application-level loops. It propagates to the route handler. SDK-level retry behaviour is separate and is not explicitly configured by this application. There is no request-wide application deadline, maximum model token budget or cancellation propagation configured in these functions. A four-attempt batch limit is therefore not a request-wide cost or network retry limit.

For example, the 168-position Bash list uses nine sequential batches at a batch size of 20, allowing up to 36 application-level model invocations for a full list before considering client-side follow-up pair requests or SDK retry behaviour. The ordinary single-value endpoint uses just one batch. There is no shared server-side uniqueness registry across separate or concurrent requests.

### 5.4 Language selection

`normalizeMnemonicLanguage` returns `en` only for an exact `en` input and `de` otherwise. The language helper appends output-language instructions to the developer prompt, while preserving learning values, commands, property names, existing words and exclusion values. Recognisable proper names may remain unchanged. Changing interface language does not translate personal lists. The server does not independently verify that a generated word belongs to the selected language.

## 6. Frontend integration and data boundaries

```mermaid
sequenceDiagram
    participant C as Mode 1 controller
    participant S as Generation service
    participant B as Express backend
    participant O as OpenAI API
    C->>S: Selected values and local state
    S->>B: Generate with exclusions and categories
    loop Sequential batches and required retries
        B->>O: Structured generation request
        O-->>B: Candidate words
        B->>B: Validate and accumulate accepted words
    end
    B-->>S: Items and predefined metadata
    S-->>C: Association items
    C->>C: Apply inheritance and eligible pair processing
    opt Additional pair or partner required
        C->>S: Pair processing request
        S->>B: Generate pair or counterpart
        B->>O: Structured generation request
        O-->>B: Candidate pair or word
        B-->>S: Accepted response
        S-->>C: Updated associations
    end
    C->>C: Merge into editor and schedule local save
```

The client sends `mode`, values, categories, exclusions and language for ordinary generation. The exclusion field is named `excludedSymbols` for the full-list endpoint and `existingSymbols` for the other POST endpoints. The backend uses both as input to its exclusion checks.

For ordinary list generation and individual regeneration, the frontend assembles exclusions from current mnemonic words, symbol history and saved-list words. For regular numerical lists it also includes words obtained from both local Major language lists. Thus, the Major System itself operates locally, but some of its stored words may be transmitted as exclusions during ordinary numerical AI generation. Pair operations assemble exclusions from the relevant current or generated items, saved lists and history. The precise source set depends on the client workflow.

The server does not receive a full saved-list record as its ordinary API contract, but individual words from personal learning data may be included in generation inputs and sent to the external service. A future privacy notice should explain this distinction. There is no application-managed server-side persistence of user lists in the frozen code; this does not imply an absence of hosting logs or external provider retention.

After generation, client-side inheritance and pair logic can replace initial words. Some initial model work may therefore be unused. Local save and collision policies remain client responsibilities. Cancellation of a frontend generation workflow is not a guarantee of server or model cancellation. Concurrent operations may use overlapping exclusion snapshots and accept the same word independently.

## 7. Errors and validation limits

| Endpoint | Explicit 400 condition | Handler 500 condition |
|---|---|---|
| Health | None | No explicit route-specific error handler |
| Template | Unknown subtype | Unexpected template failure |
| Generate | Unknown subtype | Invalid requested values, malformed inputs, model failures or exhausted generation |
| Regenerate | Undefined or blank value | Generation or processing failure |
| Generate pair | Undefined or blank opening/closing value | Generation or processing failure |
| Generate partner | Nullish or blank fixed symbol/missing value | Generation or processing failure |

Explicit handler failures use a JSON object with an `error` string. Error messages are currently German, including for English generation requests. Errors from JSON parsing middleware, including malformed JSON and oversized payloads, are handled separately by Express; the backend does not define a uniform JSON error middleware. Unknown routes also use Express's default handling. Do not assume every unsuccessful HTTP response has the same JSON structure.

The client currently calls `response.json()` before checking `response.ok`. Non-JSON responses or network failures can therefore produce parsing or fetch errors instead of the route-specific message. The client adapter checks that list responses contain an array but does not validate every returned item against a runtime schema; the single and pair adapters coerce response properties to strings.

The existing route checks are intentionally described as limited validation, not a hardened public API contract. Exclusion arrays, string lengths, permitted category identifiers, request object shapes, subtype membership for individual requests and allowed pairs should be validated explicitly before public hosting. An empty request or incorrect type can currently produce a generic server error rather than a structured client error. Logging is limited to server startup, batch progress and errors through the console.

## 8. Verification and existing test scope

Run the backend checks from `mnemo_app/` after installing the dependencies:

```bash
npm run test:backend
```

For the standalone route test, from the repository root:

```bash
node mnemo_server/test-api-routes.mjs
```

The route test uses an in-memory route registry, a mocked Express application and a mock OpenAI client that rejects any attempted invocation. It checks all six registrations, both GET handlers, non-empty templates for advertised subtypes, an unknown subtype response, removal of legacy Major endpoints and zero external calls. It does not open a socket, execute Express middleware or exercise the four POST handlers.

The frontend scripts [`test-b6-ai-language.cjs`](../mnemo_app/scripts/test-b6-ai-language.cjs) and [`test-b7-language-e2e.cjs`](../mnemo_app/scripts/test-b7-language-e2e.cjs) provide additional simulated client/server checks with predefined model responses. They are not live HTTP or real model tests. The full suite's documented baseline is 66 passed, zero failed and one deliberately skipped redundant runner, not measured code coverage.

During preparation of this document, the standalone backend test was executed successfully with Node.js 22.16.0. An additional temporary in-memory probe retrieved all 15 templates (647 positions) and exercised nine selected POST cases, including the legacy alias, duplicate requested values, empty subset, invalid value, unknown subtype, single regeneration and pair operations. The probes used deterministic mock model responses; neither a real server nor a real API call was used. The temporary probe is not part of the committed test suite. The complete regression suite was not rerun for this documentation step.

## 9. Planned public web demonstration and production boundaries

The public portfolio demonstration is planned for Phase E, before the full production application. The current Expo web export can form the frontend basis, but a static build does not host the Express process or provide the regular list template endpoint by itself. A hosted client cannot use its visitor's localhost as a shared backend.

Two possible demonstration configurations remain open:

| Configuration | Scope | Backend implications |
|---|---|---|
| Static demonstration | Local Major functions and UI, with clearly labelled examples and locally bundled regular templates if implemented | No public generation API or server-side model key required |
| Server-assisted demonstration | Regular templates and optionally live generation | Hosted HTTPS backend and explicit restrictions on generation access and cost |

The first option would require changes to the regular template loading workflow and handling of unavailable generation controls. The second option must not expose the current unprotected backend unchanged. Hosting provider, demo budget, access policy and exact feature set have not been selected.

Before enabling publicly accessible model calls, implement server-side request validation, access controls appropriate to the demonstration, per-client and global rate limits, generation size limits, concurrent request limits, application deadlines and enforced budget or usage ceilings. Rate limiting alone does not guarantee a spending cap. Apply a restrictive CORS policy for the intended frontend origin, but do not treat CORS as authentication, since non-browser callers can bypass browser-origin restrictions. Use HTTPS, keep credentials outside the client bundle and version control, and review logging and data handling. Test normal and rejected requests over real HTTP, including exhaustion of usage limits, before public access. If effective cost controls cannot be established, disable public live generation or restrict it to authorised demonstration users.

The backend's current startup key requirement also applies when only templates are served. Separating non-AI template access from AI client initialisation is a possible future improvement, not an implemented feature. The hard-coded model configuration and monolithic server organisation can be revisited when the API expands.

## 10. Maintenance and extension priorities

Additional regular list types will require coordinated changes to list definitions, allowed values, metadata, batch configuration, frontend type declarations, navigation and localisation. New mnemonic categories require aligned identifiers and generation instructions on both sides. Dedicated Major catalogues for individual language combinations belong to the local Major implementation unless a future distribution architecture explicitly changes that boundary.

Further server development may separate route handlers, list definitions, prompt construction and generation validation into modules, introduce a consistent error contract and configurable model selection, and add actual HTTP integration tests. Account management, synchronisation and production hosting remain planned work. The current structure is a functional baseline, not a commitment to a particular future cloud platform or database.
