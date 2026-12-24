# Security status

Mnemo's public web demo is an early-stage preview. The [deployment guide](DEPLOYMENT.md) records the configured services, origins and response headers. The controls below come from source inspection. Hosted observations are recorded separately.

## Implemented controls

| Area | Behavior |
|---|---|
| Environment | The backend validates flags, bind and port settings, origins, proxy configuration and numeric limits. Production defaults to AI disabled. An OpenAI key is required only when AI is enabled. |
| Requests | Express limits JSON body size, rejects compressed request bodies and checks supported methods. Generation validation checks payload structure, list values and limits for values and supplied symbols. |
| CORS | The backend rejects browser origins outside the exact allowlist and checks preflight methods and headers. Credentialed CORS is disabled. Callers without an Origin header can reach the public API, so CORS cannot serve as authentication. |
| Rate limiting | Health and template limits use Express client addresses. Enabled AI uses normalized, independently authorized identities and a server-wide request limit. Bounds also apply to the number of tracked clients. |
| Upstream limits | Generation code bounds input size, values, output tokens, concurrent work and per-call and whole-request deadlines. Provider calls, including retries, count against per-request, per-minute and per-day limits. |
| Errors and logging | Each request gets a generated ID in X-Request-Id. API errors use controlled messages and codes, include the ID and set Cache-Control to no-store. Server-side 5xx logs record fields such as route, status, duration and provider call count without logging raw request bodies, secrets, stack traces or provider output through that handler. Platform logging is separate. |
| Demo credentials | The hosted API is configured with AI_ENABLED=false and can run without an OpenAI key. Any future key belongs in the backend environment. Expo embeds EXPO_PUBLIC_ values in the client bundle. |

See the [backend reference](BACKEND.md) for runtime defaults and API contracts.

## Selective AI boundary

The public site, list templates and manual workflows remain available. Health returns private, non-cacheable capability data. Only the server can authorize provider operations. All four generation routes enter the same guard before validation and provider work. One process admits at most 12 AI requests per minute by default in production. Provider retries and batch calls also consume separate call budgets. Restarts clear counters, fixed windows permit boundary bursts and replicas have independent counters. These controls cannot guarantee a spending cap.

The default trusted-proxy AI resolver ignores Express proxy trust and requires an explicitly trusted TCP peer plus one sanitized X-Forwarded-For field. It checks every hop from right to left, rejects duplicate fields, repeated addresses, competing forwarding headers, malformed literals and extra untrusted hops, then compares the sole client with an exact normalized allowlist. Mapped IPv4 and equivalent IPv6 spellings share one identity. No address class is implicitly trusted. Client and proxy sets must be disjoint. A trusted proxy that passes attacker-supplied identity through unchanged defeats this model. See [ingress requirements](DEPLOYMENT.md#selective-ai-access).

Hosted verification demonstrated that a caller could control the first X-Forwarded-For entry. The retired `render-forwarded` source always denies eligibility and rejects billable startup. `render-cloudflare` uses only a single numeric CF-Connecting-IP after checking the socket peer against exclusive, verified ingress networks. Public edge filtering cannot protect connections that bypass that edge. A private caller arriving through a trusted shared proxy could supply an indistinguishable field. Shared or unknown paths block activation. Verification logs use fixed reason codes only with AI_ENABLED=false, AI_ACCESS_MODE=verify and AI_VERIFY_DIAGNOSTICS=true. [Ingress isolation and verification](DEPLOYMENT.md#render-cloudflare-verification)

The explicit `render-cloudflare-free` exception omits socket-peer CIDRs only for an operator-confirmed Render Free production web service. It relies on Free blocking private inbound traffic and the public edge protecting CF-Connecting-IP. A direct caller who can supply that header could impersonate an allowed client. Render runtime indicators do not detect plan upgrades. [Disable AI before moving to paid compute](DEPLOYMENT.md#render-free-verification) and independently verify ingress before reactivation.

An allowed address can represent a shared NAT, VPN or changing subscriber. Everyone sharing that egress can submit requests outside the UI. Review ownership, expiry and provider costs periodically. Do not log request headers, addresses, lists or keys during verification.

## Build and deployment checks

The guarded web build reads an explicit API origin from the process environment, skips Expo dotenv loading and rejects common secret-like values in public settings. The output verifier checks expected static HTML, referenced assets and the embedded API origin. It flags targeted private filenames and common credential patterns in supported text files and checks for loopback API defaults in the hosted bundle.

The local HTTP smoke script starts a production-mode loopback API with a provider tripwire. The hosted script exercises static routes, a 404, API health, a standard template, CORS and the disabled-AI response. Check frontend headers separately. The deployed Static Site configures X-Frame-Options, Referrer-Policy, Permissions-Policy and Content-Security-Policy on all paths. [Exact values and commands](DEPLOYMENT.md)

## Previously recorded verification

The project owner supplied these point-in-time results from an earlier audit. Counts refer to that run and export.

- 71 regression suites passed, zero failed and one duplicate suite was intentionally skipped. The TypeScript check reported no errors.
- Local and hosted deployment smoke tests succeeded. Sampled frontend and backend responses returned HTTP 200, and all four custom frontend headers were observed.
- Basic Git credential-pattern and history checks passed. Ignore rules covered local environment files.
- The local production build verified eight static application pages and 23 referenced assets. The audited local output contained no typical credential patterns or targeted private file types.

## Extended Git history scan

On 2026-12-09, the project owner ran Gitleaks 8.30.1 against `C:\mnemo`.

```powershell
gitleaks git --redact=100 --log-opts="--all" C:\mnemo
```

The scan covered 11 commits and approximately 2.32 MB. Gitleaks reported no leaks and exited with code 0.

## Dependency audits

The last recorded frontend npm audit reported three moderate findings along the chain expo@58.1.1 → @expo/fingerprint@0.22.0 → minimatch@10.2.6. Two underlying advisories propagate through this dependency chain. [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) · [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4)

npm proposed a breaking downgrade to expo@52.0.49. The project retained SDK 58. The affected dependency is associated with Expo fingerprinting and build tooling, so direct exposure in the public static application appears limited. Its absence from all delivered browser code is unverified. These findings remain open and must be reassessed when compatible updates become available.

The last recorded backend npm audit reported zero known vulnerabilities at the time of the audit.

## Remaining limitations

- TRUSTED_PROXIES=false conservatively ignores forwarded client addresses. Different visitors may share rate-limit counters behind a proxy. Verify the actual ingress chain and client-IP isolation before a wider release or any live AI activation. Keep proxy trust restricted to verified addresses or ranges if the policy changes.
- In-memory counters and budgets can reset when the process restarts. High-load behavior and rate-limit isolation remain unverified.
- Basic patterns miss some secret types, and credentials outside the Gitleaks rules or scanned history may go undetected. Local history checks leave remote systems unexamined, and the audited local build covers only its own scanned output.
- A professional penetration test has not been performed. The frontend CSP deliberately covers framing, object loading and base URLs. Comprehensive XSS protection remains outside its scope. Backend HSTS was not observed in the sampled response.
- Application-wide empirical learning effectiveness remains unestablished. [Research review](RESEARCH.md)
