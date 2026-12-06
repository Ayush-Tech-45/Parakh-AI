# PARAKH AI

**Intelligence That Tests Intelligence.**

PARAKH AI is a coding benchmark generation and validation workspace. The current prototype includes a React + Vite frontend and demo workflows. Some repository analysis and validation experiences are simulated and are clearly presented as such in the UI.

## Deploy on Render (Web Service)

This repository is configured to run as a single Render Web Service:

- **Runtime:** Node
- **Build command:** `bun install --frozen-lockfile && bun run build`
- **Start command:** `bun run start`
- **Health check path:** `/health`

The Express server serves the production Vite bundle from `dist/` and provides a health endpoint. It binds to `0.0.0.0` and uses Render's `PORT` environment variable.

## Local development

```bash
bun install
bun run dev
```

## Production

```bash
bun run build
bun run start
```

## Environment variables

The frontend prototype does not require a server-side secret for the current demo flows. Future backend integrations should use server-side environment variables configured in Render's Environment dashboard. Never put private API keys in `VITE_*` variables or commit real secrets.

## Current scope

- React + TypeScript + Vite client
- Express production server
- React SPA route fallback
- `GET /health` health check
- Demo state persisted in browser local storage

The GitHub connection, benchmark synthesis, and validation paths currently include simulated/demo behavior. Live GitHub analysis, secure AI API proxying, persistent database storage, and isolated Docker execution should be implemented as backend modules before being represented as production capabilities.
