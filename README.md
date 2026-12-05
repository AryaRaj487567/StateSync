
# StateSync — Never Lose Your Flow

**Your work. Your flow. Every device.**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?logo=socket.io&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Enabled-5A0FC8)
![Tests](https://img.shields.io/badge/Integration_Tests-7%2F7_Passed-brightgreen)
![Security](https://img.shields.io/badge/npm_Audit-0_Reported_Vulnerabilities-brightgreen)
![CI](https://github.com/AryaRaj487567/StateSync/actions/workflows/ci.yml/badge.svg)

**Challenge ID:** SNH-WD-01  
**Challenge Name:** StateSync Web: Websites That Resume Themselves

StateSync is a local-first, intelligent workspace platform that reconstructs your working environment across devices, interruptions, and connectivity changes — allowing you to continue exactly where you left off.

## Live Demo

| Resource | Link |
|---|---|
| Live Application | [Launch StateSync](https://statesync-ten.vercel.app) |
| Backend API | [API Server](https://statesync-api-izux.onrender.com) |
| API Health | [Health Check](https://statesync-api-izux.onrender.com/api/health) |
| Source Code | [GitHub Repository](https://github.com/AryaRaj487567/StateSync) |

> Open StateSync on two devices, sign in using the same account, and experience real-time workspace synchronization.

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Our Solution](#our-solution)
- [Key Features](#key-features)
- [How StateSync Works](#how-statesync-works)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Security](#security)
- [Testing and Quality Assurance](#testing-and-quality-assurance)
- [Deployment](#deployment)
- [Demo Walkthrough](#demo-walkthrough)
- [Known Limitations](#known-limitations)
- [Future Roadmap](#future-roadmap)

---

## Problem Statement

Modern web applications frequently lose user context when users:

- Switch between desktop and mobile devices.
- Experience unstable internet connectivity.
- Close or refresh their browser.
- Encounter unexpected interruptions.
- Resume incomplete workflows.

Traditional autosave systems primarily preserve data. They rarely reconstruct the complete working environment, including navigation, selected widgets, scroll positions, temporary calculations, unsaved drafts, and workflow progress.

This creates unnecessary friction, repeated work, and reduced productivity.

## Our Solution

StateSync goes beyond traditional autosave by synchronizing the user's operational environment.

Its modular StateSync Engine captures meaningful interactions, persists them locally using IndexedDB, queues state mutations, and synchronizes them with a centralized backend whenever connectivity is available.

StateSync combines:

- Local-first persistence.
- Real-time cross-device synchronization.
- Revision-based state management.
- Idempotent mutation processing.
- Field-level conflict detection.
- Non-destructive snapshot restoration.

The result is a workspace designed to resume rather than restart.

### Traditional Autosave vs StateSync

| Capability | Basic Autosave | StateSync |
|---|---|---|
| Save application data | Yes | Yes |
| Restore navigation context | Limited | Yes |
| Restore widget layouts | Limited | Yes |
| Restore incomplete workflows | Limited | Yes |
| Persistent offline mutation queue | Not typical | Yes |
| Cross-device real-time synchronization | Not typical | Yes |
| Field-level conflict resolution | Not typical | Yes |
| Non-destructive state restoration | Not typical | Yes |
| Synchronization diagnostics | Not typical | Yes |

---

## Key Features

### 1. Intelligent State Capture

StateSync captures 18 categories of application state, including:

- Active routes and workspaces.
- Selected widgets.
- Unsaved drafts.
- Widget positions and properties.
- Scroll offsets and semantic anchors.
- Sidebar and panel visibility.
- Workflow progress.
- Temporary calculations.
- Undo and redo history.
- Theme preferences.
- Active filters.

Sensitive keys such as passwords, tokens, and API keys are filtered before state synchronization.

### 2. Real-Time Cross-Device Synchronization

Changes made on one connected device are synchronized with other connected devices through REST APIs and Socket.IO.

Users can resume the same workspace across desktop and mobile browsers.

### 3. Local-First Offline Recovery

StateSync uses IndexedDB through Dexie.js to persist application state and queued mutations.

Features include:

- Persistent offline mutation queue.
- Exponential backoff retry.
- Automatic synchronization after reconnection.
- PWA service worker caching.
- Recovery of locally persisted changes after browser refresh.

### 4. Intelligent Conflict Resolution

StateSync distinguishes between conflicting and non-conflicting concurrent changes.

**Non-conflicting changes**

If Device A changes a widget title while Device B changes its color, the changes can be automatically merged.

**Conflicting changes**

If both devices modify the same field concurrently, StateSync preserves the competing versions in the Conflict Resolution Center.

Users can choose:

- Keep Local.
- Keep Remote.
- Manual Merge.

### 5. Interactive Dashboard Builder

StateSync provides ten widget types:

| Widget | Purpose |
|---|---|
| Line Chart | Visualize trends |
| Bar Chart | Compare values |
| Pie Chart | Visualize distributions |
| KPI Card | Track important metrics |
| Text Editor | Create and edit text |
| Notes | Capture ideas and reminders |
| Task Checklist | Manage tasks |
| Data Table | Organize structured information |
| Calculator | Perform temporary calculations |
| Progress Tracker | Monitor completion |

Widgets support interactive positioning and workspace customization.

### 6. Multi-Stage Workflow Restoration

A five-stage dashboard creation wizard preserves workflow progress and unsaved inputs, enabling users to resume incomplete workflows across devices.

### 7. Device and Session Management

Users can inspect connected devices, acknowledged revisions, and active sessions.

Remote sessions can be revoked through the device management interface.

### 8. State Timeline and Time Travel

Users can inspect historical snapshots and restore previous workspace states.

Restoration is non-destructive and creates a new revision rather than deleting existing history.

### 9. Synchronization Diagnostics

StateSync provides measured synchronization information, including:

- Local revision.
- Server revision.
- Pending mutations.
- Acknowledged mutations.
- WebSocket connection status.
- Synchronization latency.
- Payload size.
- IndexedDB usage.
- Conflict information.

---

## How StateSync Works

1. The user performs an interaction inside a workspace.
2. The interaction updates the local Zustand store.
3. Application state is persisted to IndexedDB.
4. A state mutation is added to the persistent synchronization queue.
5. When connectivity is available, the mutation is submitted to the backend.
6. The StateSync Engine processes the mutation using revision and conflict information.
7. Non-conflicting changes are merged into the canonical state.
8. Conflicting changes are preserved for explicit resolution.
9. Accepted changes are persisted in MongoDB.
10. Connected devices receive updated state through Socket.IO.

Duplicate mutation identifiers are handled idempotently to prevent repeated application of the same mutation.

## System Architecture

```mermaid
flowchart TD
    subgraph CLIENT["Client Application"]
        UI["React Workspace UI"]
        STORE["Zustand State Store"]
        LOCAL[("IndexedDB / Dexie.js")]
        QUEUE["Persistent Mutation Queue"]
        PWA["PWA Service Worker"]

        UI --> STORE
        STORE --> LOCAL
        STORE --> QUEUE
        PWA --> UI
    end

    subgraph SERVER["Backend Services"]
        API["Express REST API"]
        AUTH["Authentication and Authorization"]
        SOCKET["Socket.IO Server"]
        ENGINE["Shared StateSync Engine"]
        CONFLICT["Conflict Resolution"]
    end

    subgraph DATA["Persistence Layer"]
        DB[("MongoDB Atlas")]
    end

    QUEUE -->|"Submit mutations"| API
    API --> AUTH
    AUTH --> ENGINE
    ENGINE --> DB
    ENGINE --> CONFLICT
    CONFLICT --> DB
    ENGINE --> SOCKET
    SOCKET -->|"State updates"| STORE
    SOCKET -->|"Real-time synchronization"| DEVICE["Other Connected Devices"]
```

### Architectural Principles

- **Local-first:** Preserve meaningful changes locally before synchronization.
- **Modular:** Share synchronization logic through a dedicated workspace package.
- **Resilient:** Maintain queued changes during connectivity interruptions.
- **Conflict-aware:** Detect concurrent edits instead of silently overwriting them.
- **Revision-based:** Track accepted state changes through revisions.
- **Security-conscious:** Enforce user isolation and filter sensitive state keys.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4, Framer Motion |
| State Management | Zustand |
| Local Persistence | IndexedDB, Dexie.js |
| Visualization | Recharts |
| Drag and Drop | dnd-kit |
| Routing | React Router |
| Backend | Node.js, Express.js, TypeScript |
| Real-Time Communication | Socket.IO |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| Validation | Zod 4 |
| Security Middleware | Helmet, express-rate-limit |
| Offline Support | Vite PWA, Workbox |
| Testing | Vitest, Supertest, Playwright |
| CI | GitHub Actions |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |

## Project Structure

StateSync uses an npm workspace monorepo.

```text
StateSync/
├── client/                 # React frontend
├── server/                 # Express and Socket.IO backend
├── shared/                 # Shared state engine and schemas
├── tests/
│   └── integration/        # Engine and API integration tests
├── .github/
│   └── workflows/          # GitHub Actions CI
├── package.json            # Workspace configuration
├── package-lock.json       # Dependency lockfile
├── vitest.config.ts        # Test configuration
├── render.yaml             # Render deployment configuration
├── .env.example            # Environment configuration template
└── README.md               # Project documentation
```

The shared package is available internally as `@statesync/shared`.

---

## Getting Started

### Prerequisites

- Node.js 24.11.1 recommended.
- npm 10 or newer.
- Git.
- MongoDB Atlas or a local MongoDB instance, optional for supported development fallback mode.

Node.js 20 is not sufficient for the current Vitest 5 test toolchain.

### 1. Clone the Repository

```bash
git clone https://github.com/AryaRaj487567/StateSync.git
cd StateSync
```

### 2. Configure Environment Variables

Linux or macOS:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the required environment variables before starting the application.

### 3. Install Dependencies

```bash
npm ci --include=dev
```

### 4. Build the Shared Package

```bash
npm run build --workspace=shared
```

### 5. Start Development Servers

```bash
npm run dev
```

| Service | Local URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:5000 |

For supported local development configurations, the backend can fall back to an in-memory MongoDB instance.

### 6. Optional Demo Data

```bash
npm run seed
```

Alternatively, use the **Launch Interactive Demo** option on the landing page.

Use dedicated test accounts when evaluating synchronization and conflict resolution.

---

## Environment Variables

Refer to `.env.example` for the complete supported configuration.

| Variable | Description |
|---|---|
| PORT | Backend port, default 5000 |
| CLIENT_ORIGIN | Allowed frontend CORS origin |
| MONGODB_URI | MongoDB connection string |
| USE_IN_MEMORY_DB | Enable embedded MongoDB for supported local development |
| JWT_SECRET | Secret used to sign JWT session tokens |
| COOKIE_SECURE | Enable secure cookies for HTTPS production |

### Security Notice

- Never commit actual `.env` files.
- Never expose MongoDB connection credentials.
- Use a strong, randomly generated JWT secret.
- Use a database account with only the permissions required by the application.
- Rotate credentials immediately if they are exposed.

---

## API Documentation

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register a user |
| POST | /api/auth/login | Authenticate a user |
| POST | /api/auth/demo | Launch demo authentication |
| POST | /api/auth/logout | Revoke current session |
| GET | /api/auth/me | Retrieve authenticated user |

### Workspaces

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/workspaces | List owned workspaces |
| POST | /api/workspaces | Create workspace |
| GET | /api/workspaces/:id | Retrieve canonical state |
| POST | /api/workspaces/:id/mutations | Submit state mutation |

### History and Snapshots

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/workspaces/:id/history | Retrieve state history |
| POST | /api/workspaces/:id/snapshots | Create checkpoint |
| POST | /api/workspaces/:id/restore/:snapshotId | Restore snapshot |

### Conflict Resolution

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/workspaces/:id/conflicts | List conflicts |
| POST | /api/workspaces/:id/conflicts/:conflictId/resolve | Resolve conflict |

Supported resolution types:

- `resolved_local`
- `resolved_remote`
- `resolved_merged`

### Device Management

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/devices | List devices and sessions |
| DELETE | /api/devices/sessions/:sessionId | Revoke remote session |

### Service Health

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | Backend health check |

---

## Security

StateSync incorporates multiple application-level security mechanisms:

- Password hashing using bcryptjs.
- HTTP-only JWT authentication cookies.
- Workspace ownership enforcement.
- Cross-user access protection.
- Zod schema validation.
- Helmet security middleware.
- Request rate limiting.
- Sensitive state-key filtering.
- Remote session revocation.
- Restricted application database permissions.

### Dependency Security Remediation

A dedicated dependency security remediation process was completed through pull request #1.

| Severity | Before | After |
|---|---:|---:|
| Critical | 2 | 0 |
| High | 4 | 0 |
| Moderate | 4 | 0 |
| Total | 10 | 0 |

Remediation included:

- Upgrading Zod to 4.6.7.
- Migrating validation error handling to the Zod 4 API.
- Upgrading Vitest to 5.1.2.
- Removing vulnerable Tinypool dependencies.
- Applying dependency overrides for ws, Glob, and Minimatch.
- Regenerating the dependency lockfile.
- Running integration and runtime regression tests.
- Passing GitHub pull request checks.

Security pull request:

[View Dependency Security Remediation](https://github.com/AryaRaj487567/StateSync/pull/1)

The npm audit results represent known dependency advisories at the time of verification. They do not constitute an independent or comprehensive application security audit.

---

## Testing and Quality Assurance

### Integration Test Results

| Test | Result |
|---|---|
| Sensitive state-key filtering | Passed |
| User registration and default workspace creation | Passed |
| Cross-user workspace isolation | Passed |
| Duplicate mutation idempotency | Passed |
| Automatic merging of non-conflicting edits | Passed |
| Same-field conflict detection and resolution | Passed |
| Workflow persistence and snapshot restoration | Passed |

**Result: 7/7 integration tests passed.**

### Additional Verification

| Verification | Result |
|---|---|
| Production build | Passed |
| TypeScript checks | Passed |
| Full npm dependency audit | 0 reported vulnerabilities |
| Production dependency audit | 0 reported vulnerabilities |
| Local real-time synchronization | Passed |
| Local offline recovery | Passed |
| PWA service worker generation | Passed |
| GitHub pull request checks | 3/3 passed |
| Vercel production deployment | Succeeded |
| Render production deployment | Succeeded |

### Run Tests Locally

```bash
npm run build --workspace=shared
npm run typecheck
npm run build
npm test
```

### Browser End-to-End Tests

```bash
npx playwright install chromium
npm run test:e2e
```

### Dependency Security Checks

```bash
npm audit
npm audit --omit=dev
```

### Continuous Integration

GitHub Actions verifies the project using Node.js 24.11.1.

The CI workflow includes:

1. Dependency installation using npm ci.
2. Shared package compilation.
3. TypeScript verification.
4. Application build.
5. Integration testing.

---

## Deployment

StateSync is deployed using a distributed cloud architecture.

```mermaid
flowchart LR
    DESKTOP["Desktop Browser"] --> FRONTEND
    MOBILE["Mobile Browser"] --> FRONTEND

    FRONTEND["Vercel Frontend"]
    BACKEND["Render Backend"]
    DATABASE[("MongoDB Atlas")]

    FRONTEND <-->|"REST / Socket.IO"| BACKEND
    BACKEND <-->|"Database Operations"| DATABASE

    GITHUB["GitHub Repository"] --> CI["GitHub Actions"]
    GITHUB --> FRONTEND
    GITHUB --> BACKEND
```

### Frontend — Vercel

- Root directory: `client`
- Build command:

```bash
npm run build --workspace=shared && npm run build --workspace=client
```

- Output directory: `dist`
- SPA rewrites configured through `client/vercel.json`.

### Backend — Render

The backend is deployed using the project's Render configuration.

Production environment variables must include the appropriate MongoDB URI, frontend origin, and JWT secret.

### Docker Compose

For supported containerized local development:

```bash
docker compose up --build
```

---

## Demo Walkthrough

### Scenario 1: Cross-Device Continuity

1. Open StateSync on a desktop browser.
2. Sign in and create a workspace.
3. Add and arrange dashboard widgets.
4. Open StateSync on a second device.
5. Sign in using the same account.
6. Open the same workspace.
7. Observe synchronized workspace state.

### Scenario 2: Offline Recovery

1. Open a workspace while connected.
2. Disconnect the device from the network.
3. Add or modify a widget.
4. Refresh the cached application.
5. Reconnect to the network.
6. Observe queued changes being synchronized.

### Scenario 3: Conflict Resolution

1. Open the same workspace on two devices.
2. Temporarily disconnect one device.
3. Modify the same state field independently.
4. Reconnect the disconnected device.
5. Inspect the conflict in the Conflict Resolution Center.
6. Select the preferred resolution.

### Scenario 4: Workflow Restoration

1. Start the dashboard creation wizard.
2. Complete several stages.
3. Open the application on another connected device.
4. Resume the saved workflow.

### Scenario 5: State Time Travel

1. Create a workspace checkpoint.
2. Modify the workspace.
3. Open the state timeline.
4. Restore the earlier snapshot.
5. Observe the restored state and preserved revision history.

---

## Known Limitations

- Offline changes cannot reach other devices until the originating device reconnects.
- Concurrent edits to the same text field require explicit conflict resolution rather than character-level CRDT merging.
- The ws 8.23.1 and Glob 14.0.6 dependency overrides exceed upstream declared compatibility ranges. Local build, integration, synchronization, and offline tests passed, but upstream compatibility is not guaranteed.
- Recharts 2 remains a deprecated dependency and is a candidate for future migration.
- Production bundle size optimization remains future work.
- Final post-security-update production functionality testing was not performed.
- Playwright end-to-end test results are not included in the verified results above.
- No independent security penetration test has been performed.

## Future Roadmap

- Publish the StateSync Engine as a standalone npm SDK.
- Introduce CRDT-based collaborative text editing using Yjs.
- Support multi-user workspaces and role-based access control.
- Expand automated browser regression testing.
- Optimize frontend bundle size through code splitting.
- Improve synchronization observability.
- Migrate deprecated dependencies.
- Replace temporary dependency overrides when compatible upstream releases become available.

---

## Project Vision

StateSync demonstrates a web experience where interruptions do not have to mean starting over.

By combining local-first persistence, intelligent synchronization, conflict resolution, and workflow restoration, StateSync aims to make web applications more resilient and continuous across devices.

**Never lose your work. Never lose your context. Never lose your flow.**

---

Built for Challenge SNH-WD-01 — StateSync Web: Websites That Resume Themselves.
