# GitHub Copilot Instructions — Rush47/SVL_Core (JYN_OS v4.2 / SVL Python OS)

This repository contains **JYN_OS v4.2 / SVL Python OS (SVL-364 Ebon Apex)** — a full-stack TypeScript (React 19 + Vite + Express) and Python 3 application with integrated multi-engine AI chat (Dual-Ollama `:11434` / `:11435`, Gemini API, OpenAI API), 23 Enterprise modules, 65 MCP tools, interactive A2UI widget library, and the **STAR_1 NEXUS** Alliance code & operations platform.

## 1. Repository Architecture

- `server.ts` — Express 5 server (port `3000`) mounting Vite middleware in dev (`NODE_ENV=development`) and static `dist/` in production, exposing `/api/jyn-os/*`, `/api/star1-nexus/*`, `/api/github/*`, `/api/svl/*`, WebSocket `/ws/svl`, and SSE `/api/events`.
- `src/App.tsx` — Root shell with 7 subsystem navigation tabs (`chat`, `star1_nexus`, `modules`, `ui_kit`, `services`, `telemetry`, `shell`).
- `src/components/JynOsWorkspace.tsx` — Primary workspace integrating multi-interlocutor AI chat (`Jyn Mitek`, `ChatGPT Business`, `OpenAI Codex`, `ChatGPT Work`), 23 AI channels, 40/41 interactive UI buttons, 4 AI engines (46 models), image upload/DALL-E 3 rendering, services/MCP panel, telemetry, and JynOSShell console.
- `src/components/Star1NexusPanel.tsx` — **STAR_1 NEXUS** UI (5 Alliance repos, Nexus-Edit Copilot+ Self-Healing & 3145 MW Context-Aware code audit, QKD-MCP commit replication across 4 UCL nodes, Neural-Sync insights, and Alliance Report dispatch).
- `src/server/jynOsRuntime.ts` — Runtime bridge managing Dual-Ollama (`127.0.0.1:11434` local and `127.0.0.1:11435` backup), `backend_rebuild` service action, chat history hydration (`data/jyn_os_chat_history.json`), and live service verification.
- `src/utils/jynOsEngineCatalog.ts` — Pure catalog & routing logic for AI engines, models, interlocutors, visual gallery assets, and Polish/English image generation triggers.
- `src/utils/star1NexusPlatform.ts` — Pure domain logic for `STAR_1 NEXUS` state initialization, `runNexusEditAnalysis`, `applyStar1FileCommit`, and `dispatchStar1AllianceReport`.
- `src/utils/svlLogic.ts` — Shared deterministic SVL helpers and `safeFetchJson<T>`.
- `JYN_OS/` — Python JYN_OS v4.2 subsystem (`main.py`, `shell.py`, `chat_engine.py`, `svl364_standalone_ollama.py`, `google_services_hub.py`, `openai_business_hub.py`, `interactive_ui_hub.py`, `test_jyn_os.py`).
- `backend/` — Python SVL Kernel, Real Vision engine, SQLite WAL memory, and `backend/tests/`.
- `src/mcp/` — Standalone Model Context Protocol (MCP) server (`npm run mcp`).

## 2. Build, Lint, and Test Commands

Always run these verification commands before opening or updating a pull request:

```bash
# TypeScript type-check (lint)
npm run lint

# TypeScript unit tests (node:test via tsx)
npm run test:unit

# Python backend unit tests
npm run test:python

# Python JYN_OS unit tests
python3 -m unittest JYN_OS.test_jyn_os -v

# Production frontend build
npm run build
```

To run the full dev server locally on port 3000:

```bash
npm run dev
```

## 3. Coding Conventions & Critical Pitfalls

- **`safeFetchJson<T>` wrapper**: `safeFetchJson` in `src/utils/svlLogic.ts` returns `{ ok: boolean; status: number; data: T | null; error?: string }`. Always unwrap the server JSON payload from `res.data` (e.g., `const payload = res.data; if (res.ok && payload?.ok)`), never directly from `res`.
- **Styling**: Use **Tailwind CSS v4** (`@import "tailwindcss";` in `src/index.css`). Keep the dark Apex-Glass aesthetic (`#050810` background, cyan/emerald/amber accents) and avoid inline styles or separate CSS files.
- **Language**: User-facing UI labels, notices, buttons, and chat copy are written in **Polish**. Keep code identifiers and technical comments clear and concise.
- **Pure logic & unit tests**: Keep domain/business logic in pure TypeScript modules under `src/utils/` or `src/server/` with matching `*.test.ts` files runnable via `npx tsx --test`.
- **No Express inside Vite config**: Keep backend routes in `server.ts` (never inside `vite.config.ts`).
- **Node & ESM**: `"type": "module"` is enabled in `package.json`; use Node 22+ and ESM imports.

## 4. Security & Repository Hygiene

- **Never commit secrets**: Never commit `.env`, API keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `GITHUB_TOKEN`), `data/*.secret`, `data/*.sqlite3*`, or credentials. Use `.env.example` for variable documentation only.
- **Validate all API inputs** in `server.ts` and keep GitHub admin operations scoped strictly to `Rush47/SVL_Core`.
- **Keep `package-lock.json` in sync** with `package.json` whenever changing dependencies so `npm ci` passes in GitHub Actions and Copilot environments.
