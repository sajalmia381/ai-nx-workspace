# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Nx 22 monorepo with an Angular 20 frontend and an Express 4 API. No shared `libs/` yet — all code lives in `apps/`.

- `apps/frontend` — Angular SPA (Vite + Analog plugin, Vitest for unit tests)
- `apps/api` — Express server (Webpack build, Jest for unit tests)
- `apps/frontend-e2e` — Cypress E2E tests for the frontend
- `apps/api-e2e` — Jest-based integration tests for the API

## Commands

```bash
# Start both apps together
npm start

# Serve individually
nx serve frontend          # Angular dev server → http://localhost:4200
nx serve api               # Express dev server → http://localhost:3333

# Build
nx build frontend
nx build api

# Lint
nx lint frontend
nx lint api

# Unit tests
nx test frontend           # Vitest
nx test api                # Jest

# Run a single test file
nx test frontend --testFile=apps/frontend/src/app/foo.spec.ts
nx test api -- --testPathPattern=apps/api/src/foo.spec.ts

# E2E
nx e2e frontend-e2e
nx e2e api-e2e

# Open Cypress UI
nx open-cypress frontend-e2e

# Run targets across all projects
nx run-many --target=lint
nx run-many --target=test
```

## Architecture

### Frontend → API communication

In development the Angular dev server proxies `/api/*` requests to `localhost:3333`. The proxy config is in `apps/frontend/proxy.conf.json`. No CORS setup is needed locally because of this proxy.

### Frontend build tooling

The Angular app uses **Vite + `@analogjs/vite-plugin-angular`**, not the Angular CLI's default Webpack builder. Unit tests run with **Vitest** (not Karma/Jest). The Vite config is at `apps/frontend/vite.config.mts`.

### API build tooling

The Express app is bundled with **Webpack** (tsc compiler mode) targeting Node. Config is at `apps/api/webpack.config.js`. The build output at `dist/apps/api/` includes a pruned `package.json` suitable for production deployment.

### Module boundaries

ESLint enforces Nx module boundaries (`@nx/enforce-module-boundaries`) via `eslint.config.mjs`. Currently all tags are permissive. If a `libs/` layer is added, tighten the tag constraints in `eslint.config.mjs` to prevent cross-domain imports.

### TypeScript paths

No path aliases are defined in `tsconfig.base.json` yet. Cross-app imports are not used; each app has its own `tsconfig.app.json` extending the root base.

## Key config files

| File | Purpose |
|---|---|
| `nx.json` | Nx plugins, task caching, default generator options |
| `tsconfig.base.json` | Root TS settings shared by all apps |
| `eslint.config.mjs` | Flat ESLint config (root + per-app overrides) |
| `jest.preset.js` | Shared Jest preset inherited by API and api-e2e |
| `apps/frontend/vite.config.mts` | Vite + Vitest config for the frontend |
| `apps/api/webpack.config.js` | Webpack config for the API bundle |
