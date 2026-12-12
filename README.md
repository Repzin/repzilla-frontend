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
