# Repzin Frontend

Monorepo for the Repzin frontend applications and shared packages (npm workspaces).

## Structure

- **Apps (`apps/`)**
  - `@repzin/portal` (`apps/portal`): Gym owners and staff web app (dev port `5173`, preview `4173`)
  - `@repzin/console` (`apps/console`): Repzin platform operators web app (dev port `5174`, preview `4174`)
- **Packages (`packages/`)**
  - `@repzin/lib`: Shared utilities, env validation, and store helpers
  - `@repzin/api`: OpenAPI types, typed axios client, errors, and query hooks
  - `@repzin/auth`: AuthKit wiring, session model, and permissions
  - `@repzin/ui`: Design tokens and shared UI components
  - `@repzin/business-admin`: Settings, branches and staff screens shared by the portal (owner) and the console (support mode)
  - `@repzin/test-utils`: MSW server, builders, and test helpers

## Requirements

- Node.js `24.x` (see `.nvmrc`) and npm `11+`

## Getting Started

```bash
npm install
```

Copy each app's environment template if you need custom local settings:

- `apps/portal/.env.example` → `apps/portal/.env.local`
- `apps/console/.env.example` → `apps/console/.env.local`

`VITE_*` variables are bundled into browser code—never put secrets there. `API_PROXY_TARGET` (default `http://localhost:5044`) stays server-side for the Vite `/api` proxy.

## Common Commands

- `npm run dev` — Run both portal (`:5173`) and console (`:5174`) dev servers
- `npm run dev:portal` / `npm run dev:console` — Run a single app
- `npm run verify` — Run formatting check, lint, boundary checks, theme check, typecheck, tests, and production builds
- `npm run format` — Format code with Prettier
- `npm run theme:build` / `npm run theme:check` — Regenerate or verify `packages/ui/src/styles/theme.css`

## Documentation

See the implementation plans in [docs/local/plans/README.md](docs/local/plans/README.md).

## Release

See [docs/deploy.md](docs/deploy.md) for environments, variables and the deploy checklist, and [docs/endpoint-coverage.md](docs/endpoint-coverage.md) for which screen calls which endpoint.

## Docker

The Dockerfile builds both apps with Node.js, then copies their static files into
one Nginx image. A single Nginx process serves the portal on port `8080` and the
console on port `8081`, with SPA fallbacks, security headers and asset caching.
The two Vite development servers are only needed during development.

From this directory, build and run when ready:

```bash
docker build -t repzin-frontend \
  --build-arg VITE_API_ORIGIN=https://api.example.com \
  --build-arg VITE_WORKOS_CLIENT_ID=client_REPLACEWITHYOURID \
  --build-arg VITE_WORKOS_API_HOSTNAME=auth.example.com \
  .

docker run --rm -p 8080:8080 -p 8081:8081 repzin-frontend
```

Replace the placeholder values before building. `VITE_SUPPORT_EMAIL` is an
optional build argument. Environment files are excluded from the build context;
`VITE_*` values are public and must be supplied at build time. Changing runtime
environment variables with `docker run -e` does not change the compiled apps.

For production, put an HTTPS reverse proxy or load balancer in front: route the
portal hostname to container port `8080` and the console hostname to port `8081`.
Both apps stay at `/` on their own origins. Configure both origins in backend CORS
and their `/callback` URLs in WorkOS, as described in the deployment guide. Browser
API calls go directly to `VITE_API_ORIGIN`; the Vite `/api` proxy is development
only. The API URL must be reachable by the user's browser.

`HOSTING_HSTS=1` can be passed as a build argument once HTTPS is configured.
For local previews only, `CI_PREVIEW=1` permits an `http://localhost` API origin.

For a temporary deployment with an HTTP API, add
`--build-arg ALLOW_HTTP_API=1` and set `VITE_API_ORIGIN` to your actual
`http://` API URL. The WorkOS auth hostname is still required. Keep
`HOSTING_HSTS=0` while serving the frontend over HTTP.
