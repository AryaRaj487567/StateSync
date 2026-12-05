# StateSync — Never Lose Your Flow

**Challenge ID:** `SNH-WD-01` | **Challenge Name:** StateSync Web: Websites That Resume Themselves

> **Your work. Your flow. Every device.**
> StateSync reconstructs your working environment across devices, interruptions, and connectivity changes — so you can continue exactly where you left off.

---

## 1. Problem Statement

Modern web applications lose user context whenever users change devices, lose internet connectivity, close browsers, switch tabs, or encounter crashes. Traditional autosave restores *data*, but fails to reconstruct the user's **complete operational environment** (selected widgets, unsaved drafts, scroll anchors, workflow stage, temporary calculations, and active filters).

## 2. Proposed Solution

StateSync is a local-first, cross-device intelligent workspace platform powered by a modular **StateSync Engine** (`@statesync/shared`). Every meaningful interaction is immediately persisted to **IndexedDB** (Dexie.js), queued as an idempotent **StateMutation**, synchronized over **REST + Socket.IO** to **MongoDB**, and reconstructed seamlessly across devices with field-level **auto-merging** and a **Conflict Resolution Center**.

## 3. Core Features

- **18-Category State Capture:** Captures active route, workspace/dashboard, selected widgets, unsaved drafts, widget positions & properties, scroll offsets & semantic anchors, sidebar/panel state, multi-stage workflow progress, temporary calculations, undo/redo stacks, theme preferences, and active filters — while strictly stripping secrets (`password`, `token`, `apiKey`, etc.).
- **Local-First Offline Mode:** Works offline with Dexie.js IndexedDB persistence, persistent mutation queue, exponential backoff retry, and PWA service worker caching.
- **Field-Level Conflict Resolution:** Disjoint concurrent edits (e.g., Device A edits title while Device B edits color) auto-merge cleanly. Same-field collisions preserve both versions in the **Conflict Resolution Center** (Keep Local, Keep Remote, Manual Merge).
- **Interactive Drag-and-Drop Dashboard Builder:** 10 live widget types (Line Chart, Bar Chart, Pie Chart, KPI Card, Text Editor, Notes, Task Checklist, Data Table, Calculator, Progress Tracker) powered by `dnd-kit` and `Recharts`.
- **Multi-Stage Workflow Restoration:** 5-stage dashboard creation wizard that resumes at the exact stage and unsaved inputs across devices.
- **Cross-Device Session Management:** View active devices, acknowledged revisions, and revoke remote sessions.
- **State Timeline & Time Travel:** Inspect snapshots and restore any previous version non-destructively (creates a new revision).
- **Synchronization Diagnostics:** Real measured metrics (local vs. server revision, latency, payload bytes, IndexedDB usage, and dev failure simulation).

## 4. System Architecture

```mermaid
flowchart LR
    U[User Interaction] --> Z[Zustand Store]
    Z --> IDB[(IndexedDB / Dexie.js)]
    Z --> Q[Persistent Mutation Queue]
    Q -->|Online: REST / Socket.IO| API[Express + Socket.IO Server]
    API --> ENG[Shared StateSync Engine]
    ENG -->|Idempotent + Atomic Revision| DB[(MongoDB / Mongoose)]
    ENG -->|Conflict Detected| CONF[SyncConflict Collection]
    API -->|Broadcast state:updated| WS2[Other Connected Devices]
```

## 5. Technology Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, Zustand, React Router, Framer Motion, Lucide React, Recharts, dnd-kit, Dexie.js, Vite PWA
- **Backend:** Node.js, Express.js, TypeScript, Socket.IO, Zod, bcryptjs, jsonwebtoken, Helmet, express-rate-limit
- **Database:** MongoDB with Mongoose (plus `mongodb-memory-server` fallback for zero-config local/test runs)
- **Testing:** Vitest, Supertest, Playwright

## 6. Installation & Local Development

### Prerequisites
- Node.js `>= 20`
- npm `>= 10`
- MongoDB Atlas URI or local MongoDB (optional in dev: if `MONGODB_URI` is unset or unreachable in development, the server automatically falls back to `mongodb-memory-server`)

### Setup
```bash
git clone <your-repo-url>
cd statesync
cp .env.example .env
npm install
```

### Run Development Servers
```bash
# Starts Express/Socket.IO server (port 5000) and Vite client (port 5173)
npm run dev
```

### Seed Demo Data
```bash
npm run seed
```
Demo credentials: `demo@statesync.dev` / `StateSyncDemo2026!` (or click **Launch Interactive Demo** on the landing page).

## 7. Environment Variables

See `.env.example` for all supported variables:
- `PORT`: Backend port (default `5000`)
- `CLIENT_ORIGIN`: Allowed CORS origin (default `http://localhost:5173`)
- `MONGODB_URI`: MongoDB connection string
- `USE_IN_MEMORY_DB`: Set `true` to force embedded `mongodb-memory-server`
- `JWT_SECRET`: Secret key for signing JWT session tokens
- `COOKIE_SECURE`: Set `true` in HTTPS production

## 8. Testing

```bash
# Typecheck all workspaces
npm run typecheck

# Production build (shared + server + client)
npm run build

# Run Vitest + Supertest integration & engine tests
npm test

# Run Playwright end-to-end browser tests
npx playwright install chromium
npm run test:e2e
```

## 9. API Documentation

- `POST /api/auth/register` — Register user, create session & default workspace
- `POST /api/auth/login` — Authenticate user and issue HTTP-only JWT cookie
- `POST /api/auth/demo` — 1-click demo account sign-in
- `POST /api/auth/logout` — Revoke current session and clear cookie
- `GET /api/auth/me` — Get current authenticated user & device/session IDs
- `GET /api/workspaces` — List user-owned workspaces
- `POST /api/workspaces` — Create workspace
- `GET /api/workspaces/:id` — Get canonical workspace state & revision
- `POST /api/workspaces/:id/mutations` — Submit idempotent state mutation
- `GET /api/workspaces/:id/history` — Retrieve snapshots and mutation log
- `POST /api/workspaces/:id/snapshots` — Create manual checkpoint snapshot
- `POST /api/workspaces/:id/restore/:snapshotId` — Non-destructive version restore
- `GET /api/workspaces/:id/conflicts` — List sync conflicts
- `POST /api/workspaces/:id/conflicts/:conflictId/resolve` — Resolve conflict (`resolved_local`, `resolved_remote`, `resolved_merged`)
- `GET /api/devices` — List devices, active sessions, and activity logs
- `DELETE /api/devices/sessions/:sessionId` — Revoke remote device session
- `GET /api/health` — Service health check

## 10. Deployment

- **Frontend (Vercel):** Set root directory to `client`, build command `npm run build --workspace=shared && npm run build --workspace=client`, output directory `dist`. `client/vercel.json` handles SPA rewrites.
- **Backend (Render):** Use `render.yaml` blueprint with `MONGODB_URI`, `CLIENT_ORIGIN`, and `JWT_SECRET`.
- **Docker Compose:** `docker compose up --build` starts MongoDB, backend, and nginx-served frontend locally.

## 11. Known Limitations & Future Scope

- **Known Limitations:** Offline edits made on a completely disconnected device cannot appear on another device until the original device reconnects and transmits its queued mutations. Concurrent edits to the exact same text field require explicit resolution in the Conflict Resolution Center rather than character-level CRDT merging.
- **Future Scope:** Publish `@statesync/engine` as a standalone npm SDK, add Yjs-based CRDT collaborative text editing, and support multi-user team RBAC sharing.
