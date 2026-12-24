# Backend and HTTP API

[Project overview](../README.md) | [System architecture](ARCHITECTURE.md) | [Frontend](FRONTEND.md)

**Application baseline:** `v1.0.1` (`8035534a6e938a66bdf37b094d76f708a37310bc`). This document includes the Phase E backend safeguards. Examples use local addresses and illustrative mnemonic responses. See the [deployment guide](DEPLOYMENT.md) for the hosted API and [security status](SECURITY.md) for the recorded verification and open limits.

## 1. Responsibilities and source organisation

The backend is a single Node.js application using Express. It supplies predefined regular learning list templates and generates text-based mnemonic suggestions through the OpenAI Responses API. It does not implement Training or Dreamscapes, maintain personal learning lists, authenticate users or provide a central database. The Major System is implemented on the client and has no dedicated server endpoint in this baseline.

| File | Responsibility |
|---|---|
| [`index.js`](../mnemo_server/index.js) | Initialisation, list definitions, category planning, AI instructions and HTTP handlers |
| [`aiLanguage.js`](../mnemo_server/aiLanguage.js) | Output language normalisation and instructions for newly generated mnemonic words |
| [`runtimeConfig.js`](../mnemo_server/runtimeConfig.js) | Environment validation and development and production defaults |
| [`requestValidation.js`](../mnemo_server/requestValidation.js) | Route-specific input validation against the existing definitions |
| [`httpProtection.js`](../mnemo_server/httpProtection.js) | CORS, parser and rate-limit middleware, proxy trust and HTTP fallbacks |
| [`aiProtection.js`](../mnemo_server/aiProtection.js) | Concurrency, call allowances, input and output limits, provider timeouts and cancellation |
| [`apiErrors.js`](../mnemo_server/apiErrors.js) | JSON error responses, request identifiers and safe diagnostic fields |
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

Local generation requires explicit server-side `AI_ENABLED=true` and a private backend `OPENAI_API_KEY`. Local dotenv fills settings absent from the process environment. The startup banner reports the server switch. The uncached `/api/health` field `aiEnabled` reports current client eligibility with that switch applied. Production reads its configuration from the process environment. [Local startup commands](DEVELOPMENT.md#4-run-the-application-locally)

Start the server from `mnemo_server/`:

```bash
npm start
```

Startup errors identify the setting and omit its value. E1 key validation applies when AI is enabled. With AI disabled, the server starts without a key or OpenAI client and continues to serve health and regular templates. The server listens over HTTP. Configure HTTPS at the hosting edge and set the frontend's public HTTPS backend URL. Keep the key out of client bundles and source control. See [frontend API configuration](FRONTEND.md#api-integration).

### 2.1 Environment reference

`test` uses the development defaults. An explicitly empty value is invalid for all configured numeric fields, booleans and allowlists. Set overrides only for the feature set you intend to expose.

| Variable | Purpose | Development default | Production default | Valid values |
|---|---|---|---|---|
| `NODE_ENV` | Select runtime defaults | `development` when unset | Set explicitly by the host | `development`, `test`, `production` |
| `PORT` | HTTP listen port | 3001 | 3001 | 1–65535 |
| `BIND_HOST` | HTTP listen address | Node's default wildcard bind | Render sets `0.0.0.0` | IPv4 or IPv6 address |
| `OPENAI_API_KEY` | Private provider key | Required with AI enabled | Required only when enabled | Nonblank server-side value |
| `AI_ENABLED` | Enable the four generation routes | `false` | `false` | `true`, `false` |
| `AI_ACCESS_MODE` | AI admission policy | `development` | `deny` | `development` outside production only, `deny`, `verify` with AI off, `allowlist` |
| `AI_VERIFY_DIAGNOSTICS` | Fixed reason codes in backend health logs | `false` | `false` | `true` or `false`. Requires explicit `AI_ENABLED=false` and `AI_ACCESS_MODE=verify` for output. |
| `AI_CLIENT_IP_SOURCE` | AI client resolution | `trusted-proxy` | `trusted-proxy` | `trusted-proxy`, `render-cloudflare` or `render-cloudflare-free`. Retired `render-forwarded` cannot enable AI. |
| `AI_RENDER_FREE_CONFIRMED` | Operator confirmation of Free web compute | unset | unset | Exactly `true` required for `render-cloudflare-free` alongside production and Render web runtime indicators. No automatic plan detection. |
| `AI_ALLOWED_IPS` | Exact clients | unset | unset | Comma-separated IPv4 or IPv6. Only Render verification permits an explicitly empty list, which matches nobody. |
| `AI_TRUSTED_PROXY_CIDRS` | Ingress networks | unset | unset | Disjoint canonical peer networks with nonzero prefix. Required for strict mode and CIDR-based Cloudflare activation. Omit for `render-cloudflare-free`. |
| `AI_REQUESTS_PER_MINUTE` | Process-wide admitted AI requests per minute | 120 | 12 | 1–500 |
| `ALLOWED_ORIGINS` | Browser origin allowlist | HTTP on `localhost`, `127.0.0.1`, `[::1]`, ports 8081 and 19006 | Empty allowlist when unset | Comma-separated HTTP(S) origins with optional ports. Production public origins require HTTPS. Explicit HTTP loopback is allowed. No paths, userinfo, queries, fragments, duplicates or wildcards. |
| `TRUSTED_PROXIES` | Express proxy trust | `false` | `false` | `false` or comma-separated IP addresses and CIDRs with nonzero prefixes |
| `API_BODY_BYTES` | Aggregate uncompressed JSON body size | 262144 | 65536 | 1024–1048576 bytes |
| `API_MAX_VALUE_LENGTH` | Learning value length | 4096 | 2048 | 1–8192 UTF-16 code units |
| `API_MAX_SYMBOL_LENGTH` | User symbol length | 512 | 256 | 1–2048 UTF-16 code units |
| `API_MAX_SYMBOLS` | Entries in an exclusion array | 4096 | 512 | 1–8192 entries |
| `AI_MAX_VALUES` | Distinct requested generation values | Largest configured list (168) | 24 | 1 through the largest configured list |
| `RATE_WINDOW_MS` | Fixed rate-limit window | 60000 | 60000 | 1000–3600000 ms |
| `RATE_MAX_CLIENTS` | Client records per route group | 4096 | 2048 | 1–16384 |
| `RATE_HEALTH` | Health requests per client and window | 240 | 120 | 1–2000 |
| `RATE_TEMPLATE` | Template requests per client and window | 180 | 60 | 1–2000 |
| `RATE_AI` | Generation requests across all AI routes per client and window | 60 | 4 | 1–300. With production AI enabled, at most half of each non-AI limit. |
| `AI_MAX_CONCURRENT` | Simultaneous AI requests per process | 4 | 2 | 1–16 |
| `AI_CALLS_PER_REQUEST` | Upstream attempts per HTTP request | 64 | 8 | 1–128 |
| `AI_CALLS_PER_MINUTE` | Attempts per process per fixed minute | 180 | 12 | 1–500 |
| `AI_CALLS_PER_DAY` | Attempts per process per UTC day | 2000 | 100 | 1–10000 |
| `AI_MAX_INPUT_BYTES` | Serialised provider input, including instructions and exclusions | 196608 | 32768 | 4096–262144 bytes |
| `AI_MAX_OUTPUT_TOKENS` | Responses API output token limit per call | 4096 | 3072 | 256–8192 tokens |
| `AI_CALL_TIMEOUT_MS` | Per-provider-attempt timeout | 30000 | 20000 | 10–60000 ms and at most the request deadline |
| `AI_REQUEST_TIMEOUT_MS` | Whole AI request deadline | 240000 | 75000 | 10–300000 ms |

### 2.2 Ingress and usage controls

The browser allowlist matches exact origins and supports OPTIONS preflight for registered route methods and `Content-Type`. CORS credentials are disabled. The development defaults cover the documented local web workflow. For another Expo port or a browser on the LAN, add its exact origin. Expo Go, other native clients and server-to-server callers may omit `Origin`. They remain unauthenticated and subject to rate and AI limits. Configure `TRUSTED_PROXIES` only after verifying the hosting topology and header sanitisation. By default health and template limits use the socket peer. Enabled AI limits use the independently validated client identity. Denied clients share a separate bucket.

Rate counters use fixed windows with separate health, template and AI groups. A fresh window expires the previous records. Once a group is full, it rejects new client identifiers until the window changes. Time-based limits provide `Retry-After`. The lighter health and template budgets leave room for ordinary navigation and monitoring. The production AI limits aim to limit authorized traffic to short interactions. A 24-value request may still need multiple batches and uniqueness attempts. Development supports whole configured lists, including 104 number strings (0–100 plus 00, 000 and 0000) and 168 Bash positions, with more room for accumulated exclusions and multiple batches. An enabled backend may reject a whole list or a large exclusion set with 413. Use smaller requests where the client workflow supports them, or set a reviewed override. Requests are never silently truncated.

Every upstream attempt reserves a per-request, per-minute and daily call slot before invoking the SDK. Batches, uniqueness retries and failed responses all count. Automatic SDK retries are disabled. A server-wide concurrency limit bounds active generation requests. Request cancellation and whole-request or call deadlines propagate an abort signal. The input-byte limit includes fixed instructions and accumulated exclusions. Output tokens are capped per call. The byte counts are input bounds, and call counters measure attempts. Actual token consumption and provider charges vary. Mocked tests cover these controls. Model performance under the selected output and time limits remains to be verified.

The in-memory limits reset on process restart and apply to one process. Multiple instances do not share counters. Fixed windows allow bursts around window boundaries. They provide no guaranteed monetary spending cap. Before enabling selective AI, review provider usage restrictions, monitoring and alerts. A multi-instance deployment needs a persistent shared quota mechanism for aggregate limits.

## 3. List definitions and metadata

`LIST_DEFINITIONS` defines the permitted learning values for each regular list subtype. The source stores learning values as strings, preserving case, spelling and Unicode notation. Numerical values such as `42` are represented as `"42"`. The range 0 to 100 has no separate entries for zero-padded representations such as `"07"`.

| Subtype identifier | Internal list type | Positions | Batch size |
|---|---|---:|---:|
| `zeroToHundred` | numbers | 104 | 20 |
| `thousands` | numbers | 20 | 20 |
| `latinUppercase` | letters | 26 | 13 |
| `latinLowercase` | letters | 26 | 13 |
| `greekUppercase` | letters | 24 | 12 |
| `greekLowercase` | letters | 24 | 12 |
| `hebrew` | letters | 27 | 14 |
| `hiragana` | letters | 46 | 14 |
| `katakana` | letters | 46 | 14 |
| `specialCharacters` | letters | 32 | 20 |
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

All paths below are relative to the backend base URL, normally `http://localhost:3001`. POST requests accept uncompressed UTF-8 `application/json` objects. Required values must be nonblank strings or legacy finite numbers where indicated. Nulls, nested objects, unknown fields and oversize inputs are rejected.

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
  "aiEnabled": false,
  "supportedLists": [
    "zeroToHundred", "thousands", "latinUppercase", "latinLowercase",
    "greekUppercase", "greekLowercase", "hebrew", "hiragana", "katakana",
    "specialCharacters", "mathematicalSymbols",
    "physicalSymbols", "chemicalSymbols", "itSymbols", "bashCommands",
    "gitBashCommands", "pythonFunctions", "codingSyntax"
  ]
}
```

This endpoint confirms that the application is responding and exposes the configured subtype identifiers. It does not contact OpenAI or verify credentials, model availability or remaining quota. The editor uses `aiEnabled` for generation controls. Responses carry `Cache-Control: private, no-store`. Only disabled verification mode adds `aiEligible` to report the caller’s individual match without enabling generation.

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

The actual response includes all 25 mathematical learning positions. The route does not generate mnemonic words. Unsupported identifiers, including inherited object properties, return 400 with `INVALID_REQUEST`.

### 4.3 POST /api/symbols/generate

| Request field | Intended type | Behaviour |
|---|---|---|
| `subtype` | string | Preferred list identifier. When supplied with `mode`, both must agree. |
| `mode` | string | Legacy alias currently sent by the frontend |
| `values` | array of strings or finite numbers, optional | Omission selects all configured values. An empty array selects none. |
| `excludedSymbols` | string array, optional | Previously used words; defaults to an empty array |
| `enabledCategories` | string array, optional | Distinct allowed category identifiers. Omission or an empty array selects `general`. |
| `language` | `de` or `en`, optional | New word language; defaults to German unless exactly `en` |

Either `subtype` or `mode` must identify a configured list. The raw `values` array is bounded by the subtype's number of positions. Values are converted to strings, deduplicated in insertion order and checked against the subtype definition. Unsupported values return 400. Exceeding a size limit returns 413.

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

Japanese lists use explicit romanized readings in gojūon order, including shi, chi, tsu, fu, wo and n. Japanese, Latin, Greek and Hebrew requests use the canonical letter metadata to supply the original glyph, localized traditional name and allowed initial for the requested mnemonic language. Initial or uniqueness failures are retried within the existing maximum of four batch attempts and the existing request budgets. The other subtypes retain their current prompts and validation.

### 4.4 POST /api/symbols/regenerate

| Request field | Intended type | Behaviour |
|---|---|---|
| `value` | string | Learning value to regenerate |
| `subtype` | string, optional | Canonical list type. If supplied, the value must belong to that list. Phonetic initials apply to the Japanese, Latin, Greek and Hebrew subtypes. |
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

The route accepts a nonblank string or legacy finite number and invokes `generateUniqueBatch` for a single value. Its contract has no subtype, so list membership is established by the client.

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

The prompt asks for different but meaningfully related concrete images, without deriving their meaning from the bracket characters. The request requires distinct, nonblank learning values. The frontend determines eligible predefined pairs through list metadata. The server checks that the returned words are non-empty, mutually distinct after normalisation and absent from the exclusion set.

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

The fixed symbol must be a nonblank string. The missing value must be a nonblank string or a legacy finite number. The original fixed symbol is retained. The new word must be non-empty after normalisation, differ from the fixed symbol and avoid excluded words.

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

Request validation accepts distinct own keys of `SYMBOL_CATEGORIES`. Omission or an empty array uses `general`. `createCategoryPlan` uses a Fisher-Yates shuffle of the enabled entries and assigns categories in shuffled cycles. Each ordinary model call creates its own plan, including retries. This encourages variety but does not guarantee exact balance across batches or verified category membership. Pair and partner prompts receive permitted categories without a per-value category plan.

### 5.2 Model and output schemas

The three model request functions use the shared provider wrapper around `openai.responses.create` with the existing model identifier `gpt-5.6-luna`. Model availability still requires verification.

Developer instructions specify concrete, visually distinct words, discourage abstract concepts, emojis, singular/plural variants and closely related duplicates, and ask that ordinary associations not be determined by the learning value itself. User-role inputs contain serialised request data, exclusion lists and, where applicable, category assignments. Partner instructions refer to the `fixedSymbol` and `missingValue` user-role fields without interpolating their values into the developer message.

| Function | Structured output schema name | Required response fields |
|---|---|---|
| `askAIForSymbols` | `value_symbols` | `items`, each with string `value` and `symbol` |
| `askAIForMnemonicPair` | `mnemonic_pair` | String `openingSymbol` and `closingSymbol` |
| `askAIForMnemonicPartner` | `mnemonic_partner` | String `symbol` |

All three schemas specify strict structured output and disallow additional properties at the defined object levels. The server parses JSON, checks the expected item count and requested values, and validates nonblank symbols up to 256 code units. Invalid or incomplete output fails before the outer uniqueness retry stage.

Structured output constrains format, not linguistic suitability, semantic distinctiveness, category correctness or learning effectiveness. The generation instructions are goals, not verified properties of every returned word.

### 5.3 Duplicate checks and retry behaviour

`normalizeSymbol` converts its input to a string, trims whitespace, lowercases it with the `de-DE` locale and collapses consecutive whitespace. It does not apply Unicode normalisation, stemming, translation or semantic similarity checks.

`generateUniqueBatch` maintains a set of forbidden normalised symbols and a map of accepted values. It accepts non-empty candidates that do not match the exclusion set, adds accepted words to that set and retries only values that have not been accepted. The maximum is four attempts per batch, including the initial attempt. Earlier accepted words remain in the exclusion list for the subsequent model call. `generateFullList` also carries accepted symbols forward across batches within one request.

`generateUniqueMnemonicPair` and `generateUniqueMnemonicPartner` each use a separate four-attempt loop. They extend exclusions with rejected suggestions before retrying. The pair checks both words against each other and the forbidden set; the partner also compares its candidate against the fixed word.

Application retries are limited to uniqueness checks. Provider errors, invalid output, timeouts, cancellation and exhausted budgets stop generation. SDK retries are disabled. The application reserves shared quota before every upstream attempt and applies the configured request and provider deadlines, input bytes and output tokens.

For example, the 168-position Bash list uses nine sequential batches at a batch size of 20, allowing up to 36 model attempts within the development call allowance, subject to quotas and deadlines. The production default rejects this full list before sending a provider request. Follow-up pair calls count as separate HTTP requests against the same global allowances. Symbol uniqueness is checked per operation against its exclusions.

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

After generation, client-side inheritance and pair logic can replace initial words. Some initial model work may therefore be unused. Local save and collision policies remain client responsibilities. Closing the HTTP response aborts active provider work when the server detects the disconnect. A cancelled client workflow or a provider abort does not guarantee that upstream work already submitted will be unbilled. Concurrent operations may still accept the same word from overlapping exclusion snapshots.

## 7. Errors and validation limits

Errors carry `error`, `code` and a server-generated `requestId`. The client maps error codes to German and English messages. Successful response shapes are preserved.

| HTTP status | Error codes |
|---|---|
| 400 | `INVALID_REQUEST` for malformed JSON, field validation and unknown subtypes |
| 403 | `ORIGIN_DENIED` |
| 404 / 405 | `NOT_FOUND` / `METHOD_NOT_ALLOWED` |
| 413 | `PAYLOAD_TOO_LARGE`, `AI_INPUT_TOO_LARGE` |
| 415 | `UNSUPPORTED_MEDIA_TYPE` |
| 429 | `RATE_LIMITED`, `AI_BUSY`, `AI_QUOTA`, `AI_REQUEST_BUDGET` |
| 499 | `REQUEST_CANCELLED` when a response remains writable after cancellation |
| 500 | `INTERNAL_ERROR` |
| 502 | `AI_UPSTREAM_ERROR`, `AI_INVALID_RESPONSE` |
| 503 | `AI_DISABLED`, `AI_UPSTREAM_BUSY` |
| 504 | `AI_TIMEOUT` |

Time-based throttling includes `Retry-After`. An exhausted per-request budget requires changing the requested work. AI responses and errors set `Cache-Control: no-store`. Server error logs include controlled fields such as request ID, route pattern, status, code, duration and call count. They omit raw request data, prompts, IPs, provider errors and credentials.

## 8. Verification and existing test scope

Run the backend checks from `mnemo_app/` after installing the dependencies:

```bash
npm run test:backend
```

For the standalone route test, from the repository root:

```bash
node mnemo_server/test-api-routes.mjs
```

The route test uses an in-memory router and a mock OpenAI client that rejects any attempted invocation. It checks all six registrations, both GET handlers, non-empty templates for advertised subtypes, an unknown subtype response, removal of legacy Major endpoints and zero external calls. The [production-readiness test](../mnemo_server/test-production-readiness.mjs) exercises the actual Mnemo protection middleware and all four POST handlers against mocked Express parsing, CORS and provider behavior. The [environment test](../mnemo_server/test-environment.mjs) checks startup and credential redaction.

The frontend scripts [`test-b6-ai-language.cjs`](../mnemo_app/scripts/test-b6-ai-language.cjs) and [`test-b7-language-e2e.cjs`](../mnemo_app/scripts/test-b7-language-e2e.cjs) provide additional simulated client/server checks with predefined model responses. They are not live HTTP or real model tests. The full suite's documented baseline is 66 passed, zero failed and one deliberately skipped redundant runner, not measured code coverage.

During preparation of this document, the standalone backend test was executed successfully with Node.js 22.16.0. An additional temporary in-memory probe retrieved all 15 templates (647 positions) and exercised nine selected POST cases, including the legacy alias, duplicate requested values, empty subset, invalid value, unknown subtype, single regeneration and pair operations. The probes used deterministic mock model responses; neither a real server nor a real API call was used. The temporary probe is not part of the committed test suite. The complete regression suite was not rerun for this documentation step.

## 9. Public web demonstration and production boundaries

The prepared Render Web Service runs `npm start` with `NODE_ENV=production`, `BIND_HOST=0.0.0.0` and Render's assigned `PORT`. Production uses the supplied process environment and skips dotenv loading. Local development still loads dotenv and supports LAN clients. `BIND_HOST` accepts an IPv4 or IPv6 address and can be set to loopback for local HTTP tests. On termination the service stops accepting connections and gives active requests up to ten seconds before closing remaining HTTP connections.

The initial demo uses `AI_ENABLED=false`, `TRUSTED_PROXIES=false` and the exact hosted HTTPS frontend origin in `ALLOWED_ORIGINS`. Regular templates and `/api/health` work without a provider key. Verify proxy behavior, HTTPS, preflight, error handling and browser workflows before publication. [Deployment guide](DEPLOYMENT.md)

Follow the [selective AI procedure](DEPLOYMENT.md#selective-ai-access) before any hosted activation. All four symbol routes authorize before generation. A disabled server returns 503 AI_DISABLED for valid JSON submissions. An enabled server rejects unauthorized clients with 403 AI_DENIED. Middleware may first reject an invalid origin, request body or exceeded rate limit.

## 10. Maintenance and extension priorities

Additional regular list types will require coordinated changes to list definitions, allowed values, metadata, batch configuration, frontend type declarations, navigation and localisation. New mnemonic categories require aligned identifiers and generation instructions on both sides. Dedicated Major catalogues for individual language combinations belong to the local Major implementation unless a future distribution architecture explicitly changes that boundary.

Future work includes real HTTP and hosting integration checks, shared quotas for multiple instances and a reviewed access policy for public AI. Account management, synchronisation and production hosting remain planned work.
