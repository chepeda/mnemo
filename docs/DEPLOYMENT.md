# Mnemo web demonstration deployment

Phase F prepares a Render Static Site for the Expo SDK 58 export and a separate Render Node.js Web Service for Express. Visitors use the frontend HTTPS origin. It requests standard list templates from the backend HTTPS origin. The first demonstration runs with live AI disabled and without an OpenAI key. Render setup, publication and hosted verification are pending.

## Prerequisites

Use Node.js 24.15.0 and each project's committed npm lockfile. In an authorized environment, run `npm ci` in both project directories. Review the intended GitHub repository, branch, history, assets, licensing and privacy before linking it to Render. A project owner needs access to a Render account and permission to connect the selected GitHub repository. Review current free-tier terms and quotas before provisioning.

## Local production preview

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

## Manual Render setup

1. Sign in to Render, authorize the GitHub connection for the intended repository and choose the reviewed branch for both services. Keep automatic deploys off during setup if the dashboard offers that option.
2. Create the backend as a **Web Service** with the settings below. Leave `ALLOWED_ORIGINS` unset for this initial deploy. Production starts with an empty browser allowlist, and health works without an Origin header. Wait for health to pass, then copy the actual backend HTTPS origin from the service dashboard.
3. Create the frontend as a **Static Site** with the settings below. Set `EXPO_PUBLIC_API_URL` to the backend HTTPS origin copied in step 2. Add the exact rewrites below. Copy the actual frontend HTTPS origin from the site dashboard.
4. On the backend, set `ALLOWED_ORIGINS` to the frontend HTTPS origin copied in step 3. Use scheme and hostname, with a port only if non-default. Omit the trailing slash. Redeploy the backend and confirm health. Verify the frontend deployment and the completed CORS configuration together.
5. Run the hosted smoke command and complete the browser and security checks below. Record the deployed revision, URLs and outcomes before sharing the frontend link.

| Backend setting | Value |
|---|---|
| Type and runtime | Web Service, Node |
| Service root | `mnemo_server` |
| Plan | Free |
| Build and start | `npm ci` and `npm start` |
| Health | `/api/health` |
| Environment | `NODE_VERSION=24.15.0`, `NODE_ENV=production`, `BIND_HOST=0.0.0.0`, `AI_ENABLED=false`, `TRUSTED_PROXIES=false`, `ALLOWED_ORIGINS` set in step 4 |

Render supplies `PORT`. Leave `OPENAI_API_KEY` unset. Keep the existing request, rate and AI limits at their production defaults.

| Frontend setting | Value |
|---|---|
| Type and runtime | Static Site |
| Service root | `mnemo_app` |
| Build | `npm ci --include=dev && npm run build:web` |
| Publish path | `dist` relative to the service root |
| Environment | `NODE_VERSION=24.15.0`, `EXPO_PUBLIC_API_URL` set in step 3 |

The [Blueprint](../render.yaml) records the same settings. Its two `sync: false` values are deployment-specific. If both origins are already known, supply them during Blueprint setup. For first-time creation, use the manual sequence above to obtain the origins without placeholders. The Blueprint selects the backend's free plan and the static hosting runtime.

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

## Build-time configuration and demo behavior

Expo embeds `EXPO_PUBLIC_API_URL` in the bundle. Rebuild and redeploy the frontend whenever its API URL changes. A CORS-only change requires a backend redeploy. If the frontend origin changes, replace the backend allowlist entry with the new origin and recheck CORS. Keep all private values out of the frontend environment and bundles.

Templates require a reachable backend. Manual symbol assignment, the Major System, navigation, themes, German and English, saved lists, help mode and scientific information remain available within their existing workflows. AI controls show a localised unavailable message if invoked. Free web services can sleep and take time to wake up. Allow a cold start to finish, then retry a failed template request. The frontend and browser-local workflows are served separately. Check Render's current instance and bandwidth allowances, build quotas and suspension behavior in the dashboard. Use normal requests and health checks.

Lists and settings are local to the browser profile and origin. They are isolated across browsers, devices and origins, and can be lost when site data is cleared. There is no cross-device synchronisation.

## Verification commands

From the repository root, run the real local HTTP smoke test with installed backend dependencies. It starts a loopback-only production server on a temporary port, blanks application environment inheritance and substitutes a provider tripwire. It checks startup, health, templates, CORS, preflight, safe errors, body size, missing routes and disabled AI. It shuts the child process down afterwards.

```powershell
node scripts/smoke-deployment.mjs local
```

After hosting, use the two exact HTTPS origins from the Render dashboards.

```powershell
$frontend = Read-Host 'Frontend HTTPS origin'
$backend = Read-Host 'Backend HTTPS origin'
node scripts/smoke-deployment.mjs hosted $frontend $backend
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
- Review the three unresolved moderate frontend audit findings in the Expo fingerprint/minimatch chain for deployment relevance. Keep the locked SDK versions and record the disposition before publishing.

## Troubleshooting and rollback

If the frontend build rejects its API URL, copy the exact HTTPS origin again and rebuild. For missing nested pages, inspect the generated filenames, publish path and individual rewrite rules. For CORS, compare the actual browser Origin with the exact deployed allowlist and retest after backend redeploy. When health fails, check startup and Render logs for environment validation, the assigned port, bind address or service suspension. The Express root path is not a health probe.

On a bad release, redeploy the last verified revision of each affected service through Render, or use its rollback action if available. Restore the corresponding environment values and rewrite rules explicitly, keep AI disabled and rebuild the frontend if its embedded API origin needs to change. Re-run hosted checks and verify that the frontend still uses the expected origin for browser data. Pause sharing if no previously verified revision exists.

## Future controlled AI activation

Keep `AI_ENABLED=false` for the first demonstration. Any later activation requires project-owner approval, a reviewed access and provider-usage policy, and a private backend-only key. Confirm all controls with mocked tests first. The backend documentation lists [all runtime settings and limits](BACKEND.md#2-runtime-configuration).

| Control | Default in production |
|---|---|
| Provider calls per request, minute and day | `AI_CALLS_PER_REQUEST=8`, `AI_CALLS_PER_MINUTE=12`, `AI_CALLS_PER_DAY=100` |
| Concurrent requests and output tokens per call | `AI_MAX_CONCURRENT=2`, `AI_MAX_OUTPUT_TOKENS=3072` |
| Per-client rates per 60 seconds | `RATE_AI=4`, `RATE_TEMPLATE=60`, `RATE_HEALTH=120` |
| Body and upstream input size | `API_BODY_BYTES=65536`, `AI_MAX_INPUT_BYTES=32768` |
| Values and existing or excluded symbols | `AI_MAX_VALUES=24`, `API_MAX_SYMBOLS=512` |
| Provider and whole-request timeouts | `AI_CALL_TIMEOUT_MS=20000`, `AI_REQUEST_TIMEOUT_MS=75000` |

Large full-list requests or exclusion lists can exceed these limits. Use smaller subsets or manual editing. Retries for uniqueness also consume the provider budget. Rate limits and budgets are per process and reset on restarts, including free-tier sleep cycles. Multiple instances do not share counters. Token usage and provider charges vary, so these controls cannot guarantee an absolute monetary cap. CORS controls browser access; direct API callers can omit Origin.
