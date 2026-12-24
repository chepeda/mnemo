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

The default `AI_CLIENT_IP_SOURCE=trusted-proxy` requires the evidence and procedure below. For the optional CIDR-free alternative see [simplified Render verification](#simplified-render-verification).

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

### Simplified Render verification

The optional `render-forwarded` source assumes Render puts the actual client IP first in one X-Forwarded-For field. The [Render DDoS article](https://render.com/articles/how-render-handles-ddos-attacks) and [older Render statement](https://feedback.render.com/features/p/send-the-correct-x-forwarded-for) provide background. The older statement gives no current security guarantee for this deployment. Confirm that clients cannot control the first entry on any ingress path. A proxy that simply appends to caller-controlled input makes this mode unsafe.

The resolver validates the entire field before checking only the first address against the allowlist. It accepts 1–16 distinct numeric IPs in at most 1024 characters, rejects duplicate fields, malformed or empty entries and repeated addresses including the socket peer, and normalizes IPv4-mapped IPv6. Later entries cannot authorize a request. Forwarded, X-Real-IP and CF-Connecting-IP are ignored. The socket peer and intermediary networks are not authenticated in this mode. Keep AI disabled if the ingress contract is uncertain.

**Verification.** Use the backend service environment only. Preserve the existing HTTPS origin and cost controls. Remove OPENAI_API_KEY and AI_TRUSTED_PROXY_CIDRS. Start with these values and restart all instances.

```dotenv
NODE_ENV=production
AI_ENABLED=false
AI_ACCESS_MODE=verify
AI_CLIENT_IP_SOURCE=render-forwarded
AI_VERIFY_DIAGNOSTICS=false
AI_ALLOWED_IPS=
TRUSTED_PROXIES=false
```

For temporary troubleshooting, set `AI_VERIFY_DIAGNOSTICS=true` on the backend, explicitly set `AI_ENABLED=false` and `AI_ACCESS_MODE=verify`, then restart. Send one GET to `/api/health` from the intended network. Inspect the corresponding Render application log for `AI verification`. Platform health probes also generate entries. No diagnostic reason is added to the response.

| Reason | Interpretation |
|---|---|
| `missing_xff` | No X-Forwarded-For field reached the process. |
| `duplicate_xff` | More than one original X-Forwarded-For field reached Node. |
| `invalid_address` | An address is malformed, empty or exceeds the input limit. |
| `multi_address_chain` | The chain exceeds 16 entries. Ordinary multi-address fields now produce a match or a specific denial reason. |
| `not_allowed` | The normalized client address does not match the configured list. Check the actual egress network and IP family privately. |
| `match` | The client is eligible. Provider calls remain disabled. |
| `invalid_fields` or `repeated_address` | The raw fields are malformed or an address repeats, including the socket peer. |
| `untrusted_proxy` or `competing_header` | Strict mode rejected an unverified proxy or another identity header. Check which source is configured. |

Set `AI_VERIFY_DIAGNOSTICS=false` after troubleshooting and before activation. Keep AI disabled if the result is unexpected. Never share raw headers, addresses, credentials or allowlist values.

An explicitly empty string makes everyone ineligible. A missing variable is invalid. If the dashboard omits blank values, supply the intended exact address list before starting verification. Never store real values in the repository or Expo settings.

1. With an empty list confirm both flags are false. Then set AI_ALLOWED_IPS privately to the authorized network's exact public egress IPs, comma-separated without CIDRs, and restart. Keep the provider key absent.
2. On the owner's service only, GET `/api/health` from an authorized network, a separate denied network and the authorized network again. Use the same URL with ordinary caching. Require `Cache-Control: private, no-store`, `aiEnabled=false` throughout and `aiEligible` true, false, true. Repeat for IPv4 and IPv6 where applicable. Check that the editor stays manual and the disabled hosted smoke test passes.
3. With billing still disabled, have the owner repeat the health check from the denied network using controlled variations of the forwarding metadata. Include a single allowed test address, lists with that address in different positions, duplicate fields and conflicting identity headers. Require denial or ingress rejection for every variation. Repeat on each approved hostname. Record flags and status only. Keep test addresses and raw traffic private.
4. **Stop if any denied request becomes eligible**, if allowed traffic is ambiguous, if flags appear shared, or if ingress can be bypassed. Keep AI_ENABLED=false and report the failed case privately. Neither local tests nor a few successful hosted samples prove that every ingress path sanitizes headers.

**Activation after owner approval.** Both network checks and controlled spoofed-header checks on the hosted service are mandatory. Only after confirming the ingress contract and all checks, set the following together in the private Render backend environment. Keep AI_TRUSTED_PROXY_CIDRS unset. Restart, repeat the normal health checks and expect aiEnabled to reflect the caller. The verification flag disappears.

```dotenv
NODE_ENV=production
AI_ENABLED=true
AI_ACCESS_MODE=allowlist
AI_CLIENT_IP_SOURCE=render-forwarded
AI_VERIFY_DIAGNOSTICS=false
AI_ALLOWED_IPS=<verified-exact-client-addresses>
TRUSTED_PROXIES=false
OPENAI_API_KEY=<private-backend-key>
```

**Emergency disable.** Change only AI_ENABLED to false and restart every instance immediately. Revoke the provider key if necessary. Check that aiEnabled is false from both networks. For the permanent disabled configuration remove OPENAI_API_KEY, AI_ALLOWED_IPS and AI_TRUSTED_PROXY_CIDRS and apply these values together.

```dotenv
NODE_ENV=production
AI_ENABLED=false
AI_ACCESS_MODE=deny
AI_CLIENT_IP_SOURCE=trusted-proxy
TRUSTED_PROXIES=false
```
