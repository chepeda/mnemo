# Mnemo web demonstration deployment

The `develop` branch of the GitHub repository supplies the Expo SDK 58 build to a Render Static Site. The site serves the browser application, which requests standard list templates over HTTPS from a separate Render Node/Express web service. Live AI is disabled. See the [security status and recorded checks](SECURITY.md).

## Prerequisites

Use Node.js 24.15.0 and each project's committed npm lockfile. In an authorized environment, run `npm ci` in both project directories. Review the intended GitHub repository, branch, history, assets, licensing and privacy before linking it to Render. A project owner needs access to a Render account and permission to connect the selected GitHub repository. Review current free-tier terms and quotas before provisioning.

## Local development

Use the Expo development server and the local Express API for source changes. The [development guide](DEVELOPMENT.md) covers local environment files, ports and physical devices.

## Local production preview

This workflow exercises the static export and production backend settings on loopback. The hosted demo uses its own HTTPS origins.

Run the production API in one PowerShell terminal from the repository root.

```powershell
cd mnemo_server
$env:NODE_ENV = 'production'
$env:AI_ENABLED = 'false'
$env:TRUSTED_PROXIES = 'false'
$env:BIND_HOST = '127.0.0.1'
$env:PORT = '3001'
$env:ALLOWED_ORIGINS = 'http://127.0.0.1:8081'
npm start
```

In another terminal, explicitly export for the loopback API and serve the output.

```powershell
cd mnemo_app
$env:EXPO_PUBLIC_API_URL = 'http://127.0.0.1:3001'
npm run build:web:local
npm run preview:web
```

Open `http://127.0.0.1:8081` and refresh each route listed below. Use the same hostname as the configured CORS origin. Stop both processes with Ctrl+C. Build scripts use the installed Expo CLI for `expo export --platform web` and verify `mnemo_app/dist/`. The guarded builds skip Expo dotenv loading and take the API origin from the process environment. A direct `npx --no-install expo export --platform web` uses Expo's normal environment handling and can be verified separately with `npm run verify:web:local` or `npm run verify:web`. Use the guarded hosted build for publication.

## Hosted production demo

| Setting | Frontend | Backend |
|---|---|---|
| Render service | `mnemo` | `mnemo-backend` |
| Public origin | [mnemo-nx28.onrender.com](https://mnemo-nx28.onrender.com) | [mnemo-backend-8qj1.onrender.com](https://mnemo-backend-8qj1.onrender.com) |
| Hosting | Static Site | Node Web Service, Free instance |
| Branch | `develop` | `develop` |
| Root directory | `mnemo_app` | `mnemo_server` |
| Build command | `npm ci --include=dev && npm run build:web` | `npm ci` |
| Publish directory | `dist` | |
| Start command | | `npm start` |
| Health check | | `/api/health` |
| Auto-deploy | Off | Off |

| Service | Environment variables |
|---|---|
| Both | `NODE_VERSION=24.15.0` |
| Frontend | `EXPO_PUBLIC_API_URL=https://mnemo-backend-8qj1.onrender.com` |
| Backend | `NODE_ENV=production`, `BIND_HOST=0.0.0.0`, `AI_ENABLED=false`, `TRUSTED_PROXIES=false`, `ALLOWED_ORIGINS=https://mnemo-nx28.onrender.com` |

Render supplies `PORT`. The disabled-AI demo runs without `OPENAI_API_KEY`. The backend compares browser origins against the exact allowlist. Use the scheme and hostname without a trailing slash. Check backend availability at [the health endpoint](https://mnemo-backend-8qj1.onrender.com/api/health).

### Manual deployment

1. Confirm the reviewed revision on `develop` and compare the two Render dashboards with the settings on this page.
2. Deploy the affected services manually in Render. For changes affecting both services, verify backend health before deploying the frontend. Rebuild the frontend if its embedded API origin changes.
3. Run the hosted smoke command and complete the browser and security checks below. Record the deployed revision and the results.

The existing services were configured manually. Editing the [Blueprint](../render.yaml) leaves the dashboard settings unchanged until someone updates them separately. For a separate deployment, the Blueprint uses `sync: false` for `EXPO_PUBLIC_API_URL` and `ALLOWED_ORIGINS` so the operator can supply the corresponding HTTPS origins. If origins are not yet available, bring up the backend with an empty browser allowlist, configure the frontend with its API origin, then set the backend allowlist to the new frontend origin and redeploy the backend.

### Static routes

Serve `/` as `index.html`. In Render's Redirects/Rewrites settings, add the following **Rewrite** rules to serve the route-specific Expo export. Keep the original URL in the browser and leave asset paths alone. Verify the routes on direct navigation and hard refresh.

| Source | Destination |
|---|---|
| `/explore` | `/explore.html` |
| `/settings` | `/settings.html` |
| `/major/list` | `/major/list.html` |
| `/major/assignment` | `/major/assignment.html` |
| `/about/method` | `/about/method.html` |
| `/about/project` | `/about/project.html` |
| `/about/research` | `/about/research.html` |

Keep unknown routes as 404s and avoid a wildcard rewrite to the homepage. If a browser or host introduces trailing slashes, verify how Render handles them and add exact redirects to the canonical paths if needed.

### Frontend security headers

Apply all four headers on `/*` in the Static Site settings.

| Name | Value |
|---|---|
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `Content-Security-Policy` | `frame-ancestors 'none'; object-src 'none'; base-uri 'self'` |

## Build-time configuration and demo behavior

Expo embeds `EXPO_PUBLIC_API_URL` in the bundle. Rebuild and redeploy the frontend whenever its API URL changes. A CORS-only change requires a backend redeploy. If the frontend origin changes, replace the backend allowlist entry with the new origin and recheck CORS. Keep all private values out of the frontend environment and bundles.

Templates require a reachable backend. Manual symbol assignment, the Major System, navigation, themes, German and English, saved lists, help mode and scientific information remain available within their existing workflows. AI controls show a localised unavailable message if invoked. Free web services can sleep and take time to wake up. Allow a cold start to finish, then retry a failed template request. The frontend and browser-local workflows are served separately. Check Render's current instance and bandwidth allowances, build quotas and suspension behavior in the dashboard. Use normal requests and health checks.

Lists and settings are local to the browser profile and origin. They are isolated across browsers, devices and origins, and can be lost when site data is cleared. There is no cross-device synchronisation.

## Verification commands

For a hosted-target build, set `EXPO_PUBLIC_API_URL` to the live backend HTTPS origin in the process environment and run `npm run build:web` in `mnemo_app/`. The build verifies the output automatically. Run `npm run verify:web` with that same environment value to recheck an existing `dist/`. For a loopback export, use the matching `build:web:local` and `verify:web:local` commands and a loopback origin. See [what the verifier checks](SECURITY.md#build-and-deployment-checks).

From the repository root, run the real local HTTP smoke test with Node.js 24.15.0 and installed backend dependencies. It needs loopback networking and permission to spawn a child process. It starts a loopback-only production server on a temporary port, blanks application environment inheritance and substitutes a provider tripwire. It checks startup, health, templates, CORS, preflight, safe errors, body size, missing routes and disabled AI. It shuts the child process down afterwards.

```powershell
node scripts/smoke-deployment.mjs local
```

After hosting, use the two exact HTTPS origins from the Render dashboards.

```powershell
node scripts/smoke-deployment.mjs hosted https://mnemo-nx28.onrender.com https://mnemo-backend-8qj1.onrender.com
```

The hosted smoke test checks the static pages including nested routes, a 404, health, a template and CORS. The disabled-AI probe sends an empty JSON object. With AI disabled it gets `503 AI_DISABLED`; with AI enabled the payload fails required-field validation before generation. The script uses bounded timeouts and sends no usable generation request. Run it again after a cold start finishes if the first health request times out.

### Browser checklist

- Check initial load, fonts, icons, missing assets and console or network errors in mobile and desktop browsers.
- Open the drawer and navigate to each screen. Paste each URL directly and refresh, including the nested Major and About pages.
- Switch between German and English and exercise every existing theme. Check help mode and the scientific information pages.
- Open a standard symbol template, edit symbols manually, save it and confirm the list after reload. Repeat the persistence check with the Major System and manual assignment. Use synthetic data.
- Invoke an AI control and check the disabled message in each language. Cold-start the backend through ordinary use, check that template failures are understandable and retry after the backend recovers. Confirm that local workflows remain usable.

### Security checklist

- Verify HTTPS on both actual origins, an exact production CORS allowlist, allowed preflight, rejection of unlisted origins and absence of wildcard or credentialed CORS.
- Inspect the published assets and tracked files for secrets, private environment files, private user data and accidental development endpoints. Check the compiled API origin against the backend dashboard.
- Verify that AI remains disabled without a key and that logs show zero provider calls. Verify body limits, route rate limits and AI budgets locally with the existing regression suite. Exercise production settings without generating paid requests or load-testing the public service.
- Check that errors and platform logs avoid keys, request bodies, personal mnemonic data, paths and stack traces. Check the proxy chain and how Render supplies forwarding headers. Keep `TRUSTED_PROXIES=false` unless the actual ingress and narrow trusted addresses are verified. With proxy trust disabled, clients may share a rate bucket behind a common proxy. Confirm acceptable behavior for the demo.
- Inspect live frontend response headers separately and compare all four values above. Review [dependency findings and remaining limits](SECURITY.md#dependency-audits) before publication.

## Troubleshooting and rollback

If the frontend build rejects its API URL, copy the exact HTTPS origin again and rebuild. For missing nested pages, inspect the generated filenames, publish path and individual rewrite rules. For CORS, compare the actual browser Origin with the exact deployed allowlist and retest after backend redeploy. When health fails, check startup and Render logs for environment validation, the assigned port, bind address or service suspension. The Express root path is not a health probe.

On a bad release, redeploy the last verified revision of each affected service through Render, or use its rollback action if available. Restore the corresponding environment values, rewrite rules and frontend headers explicitly, keep AI disabled and rebuild the frontend if its embedded API origin needs to change. Re-run hosted checks and verify that the frontend still uses the expected origin for browser data. Pause sharing if no previously verified revision exists.

## Future controlled AI activation

Keep `AI_ENABLED=false` for the hosted preview. Any later activation requires project-owner approval, a reviewed access and provider-usage policy, and a private backend-only key. Confirm all controls with mocked tests first. The backend documentation lists [all runtime settings and limits](BACKEND.md#2-runtime-configuration).

| Control | Default in production |
|---|---|
| Provider calls per request, minute and day | `AI_CALLS_PER_REQUEST=8`, `AI_CALLS_PER_MINUTE=12`, `AI_CALLS_PER_DAY=100` |
| Concurrent requests and output tokens per call | `AI_MAX_CONCURRENT=2`, `AI_MAX_OUTPUT_TOKENS=3072` |
| Per-client rates per 60 seconds | `RATE_AI=4`, `RATE_TEMPLATE=60`, `RATE_HEALTH=120` |
| Body and upstream input size | `API_BODY_BYTES=65536`, `AI_MAX_INPUT_BYTES=32768` |
| Values and existing or excluded symbols | `AI_MAX_VALUES=24`, `API_MAX_SYMBOLS=512` |
| Provider and whole-request timeouts | `AI_CALL_TIMEOUT_MS=20000`, `AI_REQUEST_TIMEOUT_MS=75000` |

Large full-list requests or exclusion lists can exceed these limits. Use smaller subsets or manual editing. Retries for uniqueness also consume the provider budget. Rate limits and budgets are per process and reset on restarts, including free-tier sleep cycles. Multiple instances do not share counters. Token usage and provider charges vary, so these controls cannot guarantee an absolute monetary cap. CORS controls browser access; direct API callers can omit Origin.

### Training routes on Render

Add these rules to the frontend Static Site under Redirects/Rewrites as type **Rewrite**. Keep existing rules, headers and environment settings.

| Source | Destination |
|---|---|
| `/training` | `/training/index.html` |
| `/training/list-trainer` | `/training/list-trainer.html` |
| `/training/survival` | `/training/survival.html` |
| `/training/classic` | `/training/classic.html` |
| `/training/account-number` | `/training/account-number.html` |
| `/training/password` | `/training/password.html` |

The Blueprint records these rules. After an authorized deployment, refresh each route directly and run `node scripts/smoke-deployment.mjs hosted <frontend HTTPS origin> <backend HTTPS origin>`. The smoke command reads the same route inventory as the offline verifier.

## Selective AI access

**Keep the preview disabled.** The current Render ingress addresses and forwarding guarantees have not been independently established. The Blueprint pins `AI_ENABLED=false`, `AI_ACCESS_MODE=deny` and `TRUSTED_PROXIES=false`. No provider key or IP lists are required in that state. Leave `NODE_ENV=production` and the existing HTTPS browser origin in place. The backend treats `RENDER=true` as production too.

The default `AI_CLIENT_IP_SOURCE=trusted-proxy` requires the evidence and procedure below. Choose [Render Free verification](#render-free-verification) only for confirmed Free web compute. Other Cloudflare deployments require [CIDR-based verification](#render-cloudflare-verification). The first-address forwarding policy failed hosted testing and is retired.

### Required evidence for trusted proxies

1. Confirm with Render the exact, stable CIDRs of the immediate socket peers and every intermediary that can reach this service. Verify that other tenants, direct connections and alternate ingress paths cannot impersonate those proxies. Obtain a process for range changes. Do not infer trust from private addressing, observed samples, outbound ranges or DNS.
2. Confirm that the public edge removes inbound identity headers and writes the actual connecting client. Each verified inner proxy must preserve the correct chain. Require exactly one X-Forwarded-For field containing a bare client literal followed by zero or more verified proxies in order. The socket peer must be trusted separately. The resolver accepts at most 16 distinct header entries and 1024 characters, without ports, zones, repeated peers or competing Forwarded, X-Real-IP or CF-Connecting-IP fields. The hop count can vary.
3. Confirm that proxies and caches honor private, no-store responses. Test all paths and both address families in use. If any assumption cannot be confirmed, keep AI disabled. The checks below alone cannot establish trustworthy ingress.

References for the owner include [Express behind proxies](https://expressjs.com/en/guide/behind-proxies.html), [Express proxy security](https://expressjs.com/en/security/proxies/) and [Render inbound IP rules](https://render.com/docs/inbound-ip-rules). Service-wide IP restrictions would affect the public API and are outside this procedure.

### Non-billable verification

1. Use private backend environment settings only. Keep `AI_ENABLED=false`, remove any provider key and set `AI_ACCESS_MODE=verify`. Set `AI_ALLOWED_IPS` to comma-separated exact authorized public client addresses and `AI_TRUSTED_PROXY_CIDRS` to the verified narrow networks. For individual proxy hosts use /32 or /128. Each list permits 1–256 entries. Supply network bases without host bits. Leave `TRUSTED_PROXIES=false` unless the separate Express policy has been reviewed. Do not put these values in Expo, source control or shared logs.
2. After an owner-managed restart run `node scripts/smoke-deployment.mjs hosted <frontend-origin> <backend-origin>` with the actual HTTPS origins. The disabled smoke test expects 503 AI_DISABLED and checks the existing routes, template and CORS.
3. From an allowed network, then a different denied network, then the allowed network again, issue fresh GET requests to `/api/health`. Inspect only the response flags and cache policy. Require `Cache-Control: private, no-store`, `aiEnabled=false` throughout and `aiEligible` alternating true, false, true. This temporary field reveals only the caller's eligibility. Confirm the UI stays disabled. From a denied network check that injected forwarding headers cannot turn eligibility on. Do not share addresses or raw traces. Verify the provider dashboard shows no usage.
4. Only after these checks and explicit owner approval, set a private backend `OPENAI_API_KEY`, review project budgets and alerts, set `AI_ACCESS_MODE=allowlist` and `AI_ENABLED=true` together and restart. Recheck health from both networks. Only the allowed client should receive `aiEnabled=true`. The verification field disappears. Do not run the disabled smoke check while enabled. Any actual generation can incur cost.
5. To stop new calls, set `AI_ENABLED=false` and restart all instances. Check health and the disabled smoke procedure again. Revoke the provider key for emergency containment. To return to the Blueprint defaults remove both IP lists and the key and restore `AI_ACCESS_MODE=deny` together. Review Blueprint synchronization before applying it to an owner-managed configuration.

### Render Free verification

Use this procedure only for `render-cloudflare-free`. The [Free service limits](https://render.com/docs/free) and [private networking documentation](https://render.com/docs/private-network) identify Free web services as unable to receive private-network traffic. This mode relies on that isolation and on the public Cloudflare edge rejecting client-supplied CF-Connecting-IP as described in [Render's PocketBase guide](https://render.com/articles/host-pocketbase-on-render). The app cannot distinguish a forged single header reaching the process directly.

1. Check the **backend instance type** in the Render dashboard. Confirm Free compute for every serving instance, no direct or alternate ingress bypassing Cloudflare and no proxy or Worker rewriting client identity. The Blueprint declares Free, but the live instance type controls. Check the current provider restrictions before proceeding.
2. Confirm Render supplies `RENDER=true` and `RENDER_SERVICE_TYPE=web` using its [default environment variables](https://render.com/docs/environment-variables). Never set or override these manually. Neither value establishes the plan. `AI_RENDER_FREE_CONFIRMED` is a Mnemo operator acknowledgment.
3. In the private backend environment preserve existing browser origins, remove `AI_TRUSTED_PROXY_CIDRS` and `OPENAI_API_KEY`, and set the following. Substitute the exact authorized public egress addresses privately, separated by commas without CIDRs. Restart all instances.

```dotenv
NODE_ENV=production
AI_ENABLED=false
AI_ACCESS_MODE=verify
AI_CLIENT_IP_SOURCE=render-cloudflare-free
AI_RENDER_FREE_CONFIRMED=true
AI_ALLOWED_IPS=<exact-client-IPs>
AI_VERIFY_DIAGNOSTICS=true
TRUSTED_PROXIES=false
```

4. On every approved hostname, GET `/api/health` from an allowed network, a separate denied network, then the allowed network again. Use the same URL with ordinary caching. Require `Cache-Control: private, no-store`, `aiEnabled=false` throughout and `aiEligible` true, false, true. Repeat for IPv4 and IPv6 where applicable. Check the disabled smoke test with `node scripts/smoke-deployment.mjs hosted <frontend-origin> <backend-origin>`.
5. On the owner's deployment only, with billing still off, verify from the denied network that public requests carrying client-supplied CF-Connecting-IP are rejected by the edge. Include malformed and duplicate fields. Check that controlled changes to X-Forwarded-For, Forwarded and X-Real-IP cannot change denial. Confirm private ingress is unavailable. Stop if edge rejection, isolation or identity handling cannot be established. Retain only flags, status and fixed diagnostic codes.
6. Only after all checks pass and the owner approves, review provider spending controls and use this backend configuration. Leave `AI_TRUSTED_PROXY_CIDRS` unset. Restart and recheck health from both networks. Only the allowed network should see `aiEnabled=true`. The verification flag disappears.

```dotenv
NODE_ENV=production
AI_ENABLED=true
AI_ACCESS_MODE=allowlist
AI_CLIENT_IP_SOURCE=render-cloudflare-free
AI_RENDER_FREE_CONFIRMED=true
AI_ALLOWED_IPS=<same-verified-exact-client-IPs>
AI_VERIFY_DIAGNOSTICS=false
TRUSTED_PROXIES=false
OPENAI_API_KEY=<private-backend-key>
```

**Disable AI before upgrading to paid compute.** The operator flag will not detect an upgrade. Set `AI_ENABLED=false` and restart all instances first. Verify disabled health from both networks. Remove the key, client list and Free confirmation together with switching to `AI_ACCESS_MODE=deny` and `AI_CLIENT_IP_SOURCE=trusted-proxy`. Revoke the key for emergency containment. Paid compute must use independently verified ingress and repeat hosted checks before activation. Never carry the Free mode to paid compute.

### Render Cloudflare verification

This section applies to `render-cloudflare` with verified socket-peer CIDRs. For confirmed Free compute use the separate procedure above.

**Activation is blocked pending proof of ingress isolation.** The owner demonstrated that an unauthorized caller could become eligible through the first X-Forwarded-For address. The retired `render-forwarded` source rejects enabled startup and returns no eligible identity while disabled. Do not reuse the previous configuration.

[Render's PocketBase guide](https://render.com/articles/host-pocketbase-on-render) describes rejection of client-supplied CF-Connecting-IP on the public Cloudflare path and the private-network exception. [Cloudflare's header reference](https://developers.cloudflare.com/fundamentals/reference/http-headers/) describes the header and address rewriting. Neither establishes the actual path to this process.

#### Isolation gate

1. The Blueprint binds the API on all interfaces. It supplies no evidence of private-network isolation. Review permitted traffic with the Render owner and provider for every environment, region, replica, public hostname, private service address, alternate port, worker and internal caller. Include any service sharing the network or routing layer. Verify the policy after changes.
2. Obtain authoritative, stable CIDRs for the **immediate socket peers** dedicated to the sanitized public path. Confirm that all such traffic crosses Cloudflare, that the header cannot be supplied or rewritten by callers or intermediaries, and that direct and internal traffic is blocked or arrives from disjoint, untrusted peers. Do not substitute Cloudflare edge ranges for Render peers, trust broad private ranges or infer identity from sample addresses.
3. If internal and public requests can share a trusted peer, the application cannot tell who supplied the header. Require provider-enforced isolation or a dedicated trustworthy ingress before proceeding. Leave AI disabled if any path is unknown. A successful public check alone cannot prove isolation.

#### Disabled backend settings

Keep the existing browser origins. Remove the provider key. Set these values only in the private Render backend environment, substituting exact client addresses privately.

```dotenv
NODE_ENV=production
AI_ENABLED=false
AI_ACCESS_MODE=verify
AI_CLIENT_IP_SOURCE=render-cloudflare
AI_ALLOWED_IPS=<comma-separated-exact-client-IPs>
AI_VERIFY_DIAGNOSTICS=true
TRUSTED_PROXIES=false
```

Initially leave `AI_TRUSTED_PROXY_CIDRS` unset. Everyone must be ineligible with `ingress_unconfigured`. Once the isolation gate is satisfied, set `AI_TRUSTED_PROXY_CIDRS=<verified-exclusive-socket-peer-CIDRs>` and restart all instances with AI still off. Use canonical network bases, /32 or /128 for individual peers. Client and proxy sets must be disjoint. An explicitly empty client list denies everyone in verification.

The Cloudflare resolver ignores X-Forwarded-For, Forwarded and X-Real-IP. It requires one original CF-Connecting-IP field containing a bare numeric address. It normalizes equivalent IPv6 and mapped IPv4 and rejects ports, zones, lists, duplicate fields and the additional CF-Connecting-IPv6 field used by some rewriting configurations. Confirm that address rewriting is disabled for this path.

#### Hosted checks before any billing

1. On the owner's deployment run `node scripts/smoke-deployment.mjs hosted <frontend-origin> <backend-origin>` with the actual HTTPS origins. Expect the disabled AI guard and zero provider usage. Never test with a real provider key.
2. GET the same `/api/health` URL from an allowed network, a separate denied network, then the allowed network again. Use ordinary caching and repeat for each hostname and IP family in use. Require `Cache-Control: private, no-store`, `aiEnabled=false` throughout and `aiEligible` true, false, true. Confirm manual UI behavior. No public response should contain a reason, address or configuration.
3. Under owner control from the denied network, verify that client-supplied CF-Connecting-IP is rejected at the public edge, including duplicate and malformed variants. A normal app response for a supplied Cloudflare identity requires investigation even if denied. Repeat with controlled changes to X-Forwarded-For and other forwarding metadata. Require rejection or unchanged denial. Check that ordinary allowed requests retain their true identity.
4. From an approved internal test service, check every private or direct path both without identity headers and with a synthetic allowlisted Cloudflare identity reserved for this test. Require network isolation or an untrusted socket peer and false eligibility in both cases. Remove test entries afterward. A missing-header denial alone proves nothing about isolation. Stop on any unexpected eligibility, shared peer, cache leakage or uncertainty. Keep AI disabled and report only redacted results.
5. Inspect only fixed application reason codes. `missing_cf`, `duplicate_cf`, `ambiguous_cf`, `invalid_fields` and `invalid_address` deny malformed or missing identity. `untrusted_proxy` and `ingress_unconfigured` deny unverified paths. `not_allowed` and `match` describe exact client comparison. `retired_source` indicates the legacy setting. Never capture raw headers, addresses, keys or allowlist contents. Turn diagnostics off after testing.

#### Conditional activation and emergency stop

No activation is approved by this procedure. Only after independent proof, all checks and explicit owner approval, retain the verified source, peer CIDRs and client list, set `AI_VERIFY_DIAGNOSTICS=false`, supply a private backend key and change `AI_ACCESS_MODE=allowlist` and `AI_ENABLED=true` together. Review provider budgets first. Any enabled generation may incur charges.

For emergency disable set `AI_ENABLED=false` and restart all instances immediately. Revoke the provider key if necessary. Verify both networks report disabled. For permanent shutdown remove the key and both IP lists and apply the following together.

```dotenv
NODE_ENV=production
AI_ENABLED=false
AI_ACCESS_MODE=deny
AI_CLIENT_IP_SOURCE=trusted-proxy
AI_VERIFY_DIAGNOSTICS=false
TRUSTED_PROXIES=false
```
