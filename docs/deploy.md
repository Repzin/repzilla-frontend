# Deploying the portal and the console

Two static sites are built from this repository: `apps/portal/dist` and `apps/console/dist`. Both are single-page apps; the host serves `index.html` for every path.

All names below are placeholders. Real domains and ids belong in the host's settings, never in this repository.

## 1. Environments

| | Portal | Console | API | WorkOS environment |
| --- | --- | --- | --- | --- |
| dev | `http://localhost:5173` | `http://localhost:5174` | `http://localhost:5044` (Vite proxies `/api`) | staging |
| staging | `https://app.staging.example.com` | `https://console.staging.example.com` | `https://api.staging.example.com` | staging |
| production | `https://app.example.com` | `https://console.example.com` | `https://api.example.com` | production |

## 2. Build variables

Every `VITE_*` value is **public**: it is compiled into the browser bundle.

| Variable | Apps | Notes |
| --- | --- | --- |
| `VITE_API_ORIGIN` | both | `https://api.example.com`. Must be `https://` for a release build. |
| `VITE_WORKOS_CLIENT_ID` | both | `client_` followed by letters and digits. |
| `VITE_WORKOS_API_HOSTNAME` | both | The custom auth domain, host only (`auth.example.com`). Required in production so the refresh token is an httpOnly cookie. |
| `VITE_SUPPORT_EMAIL` | portal | Shown to applicants. |
| `VITE_IDLE_MINUTES` | console | Dev only. Production is fixed at 30. |

`CI_PREVIEW=1` lets the build accept `http://localhost` as the API origin. Use it only for CI and local previews; never for a release.

For a temporary HTTP deployment, `ALLOW_HTTP_API=1` also permits an `http://`
API URL on other hosts. Supply it as a shell variable for `npm run build`, or as
`--build-arg ALLOW_HTTP_API=1` for Docker. HTTPS remains the default requirement.
The WorkOS auth hostname is still required; this option only changes API URL
validation. The frontend container itself serves HTTP on ports `8080` and `8081`.

## 3. Build and deploy

```powershell
npm ci
npm run verify
```

`verify` runs format, lint, boundaries, theme, API checks, typecheck, unit tests, both builds, the dist check, the bundle budget and the endpoint coverage check.

Deploy `apps/portal/dist` and `apps/console/dist` as two separate sites. Each build writes `_headers` (security headers and caching), `_redirects` (SPA fallback) and `robots.txt` into `dist`. They use the Cloudflare Pages / Netlify format; on another host, translate `_headers` into its equivalent.

- Set `HOSTING_HSTS=1` for the build only once HTTPS works on the final domain. HSTS is hard to undo.
- Source maps are moved to `apps/<app>/dist-sourcemaps/` and must never be deployed.
- `index.html` is `no-cache`; files in `assets/` are immutable and cached for a year.

## 4. WorkOS dashboard (per environment)

- Redirect URIs: `https://<portal>/callback` and `https://<console>/callback`.
- Sign-out redirect URIs and allowed origins for both apps.
- The custom auth domain (the value of `VITE_WORKOS_API_HOSTNAME`).
- MFA required for the console's environment.
- JWT template claims (CFG-2 in the backend requests).

## 5. Backend configuration (per environment)

Set `Cors:AllowedOrigins` to the portal **and** console origins, for example `Cors__AllowedOrigins__0=https://app.example.com` and `Cors__AllowedOrigins__1=https://console.example.com`.

- Each entry is an absolute `http(s)` origin with no path and no trailing slash. The backend refuses to start on a bad entry.
- The base `appsettings.json` list is empty on purpose. Staging and production must set it, or every browser call fails with a CORS error.
- Preview deployments on their own hostnames need their origin added. Wildcards are not supported.
- Origins match exactly: scheme, host and port.

## 6. Console access gate

Put the console behind Cloudflare Access or an IP allow-list. The app works with or without it.

## 7. Smoke test after a deploy

1. Open both apps, sign in, and check that `/me` returns 200.
2. Check the response headers of `/` (CSP, `X-Frame-Options`, `X-Content-Type-Options`) and that the console has no CSP or CORS errors.
3. Check CORS for each app origin (no token is sent):

```powershell
curl.exe -si -X OPTIONS https://api.example.com/api/v1/me -H "Origin: https://app.example.com" -H "Access-Control-Request-Method: GET" -H "Access-Control-Request-Headers: authorization"
```

The response must include `Access-Control-Allow-Origin: https://app.example.com`. Repeat with the console origin, and once with an unlisted origin such as `https://not-listed.example.com`: it must not get that header.

`Access-Control-Expose-Headers` is not set by the backend, so a browser app on another origin cannot read `Retry-After` from a 429. The UI then says "Please wait a moment".

## 8. Rollback

Redeploy the previous build. `index.html` is `no-cache`, so users get it on their next load. A tab that is still open and asks for a chunk that no longer exists reloads once automatically.
