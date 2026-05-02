# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Nx 22 monorepo — an AI-powered document summarizer. Users upload a file; the API sends it to Claude and returns a `{ title, details }` summary. No shared `libs/` yet — all code lives in `apps/`.

- `apps/frontend` — Angular 20 SPA (Vite + Analog plugin, Vitest for unit tests)
- `apps/api` — Express 4 server (Webpack build, Jest for unit tests)
- `apps/frontend-e2e` — Cypress E2E tests for the frontend
- `apps/api-e2e` — Jest-based integration tests for the API (requires the API server running)

## Environment setup

Copy `.env.example` to `.env` in the repo root and fill in your key:

```
ANTHROPIC_API_KEY=your_api_key_here
```

The API loads this via `dotenv/config` at startup. Without it, all `/api/doc/ai` calls will fail with an Anthropic auth error.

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
nx e2e api-e2e             # requires api:serve running; uses port 3000 (not 3333)

# Open Cypress UI
nx open-cypress frontend-e2e

# Run targets across all projects
nx run-many --target=lint
nx run-many --target=test

# Visualise project graph
npx nx graph
```

## Architecture

### Request flow

```
Browser → POST /api/doc/ai (multipart, ≤10 MB)
        → multer (memory storage) → docController.summarize
        → ai.service.summarizeDocument
        → Anthropic SDK (claude-opus-4-7)
        → { title, details } JSON
```

### API structure (`apps/api/src/`)

- `main.ts` — Express bootstrap; mounts all routes under `/api`
- `routes/` — `index.ts` registers sub-routers; `doc.route.ts` owns `POST /doc/ai`
- `controllers/doc.controller.ts` — validates file presence and MIME type, delegates to service
- `services/ai.service.ts` — Anthropic SDK integration; PDFs are sent as base64 `document` blocks, text files as plain `text` blocks; response is streamed then parsed as JSON
- `middlewares/errorHandler.ts` — maps `Anthropic.APIError` (status forwarded), `SyntaxError` (malformed AI JSON → 500), and generic errors

Supported MIME types: `application/pdf`, `text/plain`, `text/markdown`, `text/csv`, `text/html`, `application/json`, `application/xml`, and any `text/*`.

### Frontend (`apps/frontend/src/app/`)

Single `App` component — no routing yet (`appRoutes` is empty). State is managed entirely with **Angular signals** (`selectedFile`, `loading`, `result`, `error`). File upload is sent via `HttpClient.post` with `FormData`. No Angular services layer; HTTP calls live directly in the component.

### Frontend → API communication

In development the Angular dev server proxies `/api/*` to `localhost:3333` (`apps/frontend/proxy.conf.json`). No CORS setup needed locally.

### Frontend build tooling

Uses **Vite + `@analogjs/vite-plugin-angular`**, not the Angular CLI's Webpack builder. Unit tests run with **Vitest**. Config: `apps/frontend/vite.config.mts`.

### API build tooling

Bundled with **Webpack** (tsc compiler mode) targeting Node. Config: `apps/api/webpack.config.js`. Build output at `dist/apps/api/` includes a pruned `package.json` for production deployment.

### Module boundaries

ESLint enforces Nx module boundaries (`@nx/enforce-module-boundaries`) via `eslint.config.mjs`. All tags are currently permissive. If a `libs/` layer is added, tighten tag constraints there to prevent cross-domain imports.

### TypeScript paths

No path aliases in `tsconfig.base.json`. Cross-app imports are not used; each app has its own `tsconfig.app.json` extending the root base.

## Key config files

| File | Purpose |
|---|---|
| `nx.json` | Nx plugins, task caching, default generator options |
| `tsconfig.base.json` | Root TS settings shared by all apps |
| `eslint.config.mjs` | Flat ESLint config (root + per-app overrides) |
| `jest.preset.js` | Shared Jest preset inherited by API and api-e2e |
| `apps/frontend/vite.config.mts` | Vite + Vitest config for the frontend |
| `apps/api/webpack.config.js` | Webpack config for the API bundle |
| `.env` | Local secrets — not committed; copy from `.env.example` |
