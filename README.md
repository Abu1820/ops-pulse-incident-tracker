# OpsPulse — DevOps Incident & Runbook Tracker

**OpsPulse** is a full-stack MERN (`MongoDB`, `Express.js`, `React.js`, `Node.js`) operational command center for engineering and SRE teams to triage production incidents, enforce structured resolution workflows, execute standardized remediation runbooks, and track Mean Time To Resolve (MTTR).

---

## Problem Statement

During production outages, engineering teams often lose critical minutes jumping between chat threads, static wiki runbooks, and spreadsheets. **OpsPulse** unifies incident triage and remediation into one lightweight workflow:

- Enforces valid incident lifecycle transitions (`open → investigating → mitigated → resolved`, with mandatory reason notes when reopening a resolved incident).
- Attaches reusable **Runbooks** with CLI commands and interactive step checklists directly to active incidents.
- Maintains a chronological **Investigation Timeline** with author attribution and automatically computes **MTTR** upon resolution.

---

## Features & Functionality

- **Operational Metrics Dashboard**: Live summary of Active Incidents, Critical P1 Open count, Average MTTR, and Runbook Coverage %.
- **Incident Queue, Filtering & CSV Export**: Search across incident keys, titles, summaries, services, and tags; filter by status, severity (`P1`–`P4`), or service; sort by newest, oldest, or severity; and export filtered incidents to RFC-4180 CSV.
- **Incident Lifecycle & Timeline**:
  - Open, edit, and delete incidents with Zod schema validation and confirmation dialogs.
  - Transition statuses via a guarded state machine (`open`, `investigating`, `mitigated`, `resolved`).
  - Record root cause, resolution notes, and timestamped investigation notes.
- **Runbook Library & Interactive Execution**:
  - Create, edit, and delete reusable runbooks with ordered steps, CLI commands, expected outcomes, and rollback plans.
  - Link a runbook to an incident and check off remediation steps directly inside the incident detail modal.
- **JWT Authentication & Demo SRE Mode**:
  - Register/login with bcrypt-hashed passwords and JWT Bearer tokens.
  - Includes a seeded Demo SRE account (`demo@opspulse.dev` / `OpsPulse!2026`) and a one-click demo login banner for rapid evaluation.
- **Accessibility & Adaptive Theme**:
  - Built with native `<dialog>` modals, semantic landmarks and tables (`@container` responsive stacked cards), `:user-invalid` post-interaction form validation, and system-aware light/dark mode toggle.

---

## Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Database** | MongoDB (Mongoose ODM), `mongodb-memory-server` (for isolated tests & zero-DB demo mode) |
| **Backend** | Node.js, Express.js, Zod (input validation), JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, Morgan |
| **Frontend** | React 19, Vite, Lucide Icons, Modern CSS (`light-dark()`, `@container`, native `<dialog>`, `:user-invalid`) |
| **Testing** | Vitest, Supertest, React Testing Library, JSDOM |

---

## Application Architecture

```text
ops-pulse-incident-tracker/
├── client/                     # React + Vite frontend
│   ├── index.html              # Color-scheme FOUC prevention + metadata
│   ├── vite.config.js          # Vite dev proxy (/api -> localhost:5000) & Vitest config
│   └── src/
│       ├── api/client.js       # Centralized fetch wrapper + JWT storage
│       ├── context/AuthContext.jsx
│       ├── components/         # MetricsBar, IncidentTable, IncidentDetailDialog, RunbooksView, etc.
│       ├── styles/global.css   # Tokenized light/dark theme + responsive container-query table
│       ├── utils/formatters.js
│       └── tests/              # React Testing Library unit/UI tests
└── server/                     # Node.js + Express backend
    ├── src/
    │   ├── config/             # env.js, db.js (Atlas/local + optional in-memory mode)
    │   ├── models/             # User, Incident (+ atomic Counter), Runbook
    │   ├── validators/         # Zod request & query validation schemas
    │   ├── middleware/         # auth.js, validate.js, errorHandler.js
    │   ├── controllers/        # authController, incidentController, runbookController
    │   ├── routes/             # /api/auth, /api/incidents, /api/runbooks
    │   ├── services/           # seedService.js (idempotent demo data)
    │   └── utils/              # AppError, asyncHandler, incidentWorkflow state machine
    └── tests/                  # Supertest + mongodb-memory-server integration & workflow tests
```

---

## Setup & Installation

### Prerequisites
- **Node.js** `v20+` (verified on `v24.18.0`) and **npm**
- **MongoDB** (a free **MongoDB Atlas** cluster URI, a local `mongod` instance, or use the built-in in-memory demo mode)

### 1. Clone & Install Dependencies

```bash
git clone <your-public-github-repo-url>
cd ops-pulse-incident-tracker
npm run install:all
```

### 2. Configure Environment Variables

Copy `server/.env.example` to `server/.env` and set your MongoDB connection string and JWT secret:

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/opspulse?retryWrites=true&w=majority
USE_IN_MEMORY_DB=false
JWT_SECRET=replace-with-a-strong-random-secret-at-least-32-chars
CLIENT_ORIGIN=http://localhost:5173
SEED_DEMO_DATA=true
```

---

## Running the Application

### Option A: With MongoDB Atlas / Local MongoDB
Open two terminals from the repository root:

```bash
# Terminal 1 — Express API (http://localhost:5000)
npm run dev:server

# Terminal 2 — React + Vite UI (http://localhost:5173)
npm run dev:client
```

### Option B: Zero-Setup Local Demo (In-Memory MongoDB)
If you want to run the full stack without an external MongoDB instance:

```bash
# Terminal 1 — Express API backed by mongodb-memory-server
npm run dev:memory

# Terminal 2 — React + Vite UI
npm run dev:client
```

Open `http://localhost:5173` and click **One-Click Demo SRE Login** (or sign in with `demo@opspulse.dev` / `OpsPulse!2026`).

---

## Testing & Verification

Run the automated backend integration tests (`Vitest` + `Supertest` + `mongodb-memory-server`) and frontend UI tests (`Vitest` + `React Testing Library`):

```bash
npm test
```

Build the production frontend bundle:

```bash
npm run build
```

### Known Limitations
- **In-memory demo mode (`USE_IN_MEMORY_DB=true`)** does not persist data across server restarts; use `MONGODB_URI` (MongoDB Atlas or local `mongod`) for persistent storage.
- **Real-time updates**: The UI refreshes data after user mutations rather than maintaining a WebSocket/SSE stream across concurrent browser tabs.
- **Role permissions**: All authenticated engineers (`engineer`, `sre`, `lead`) share the same write permissions on incidents and runbooks; fine-grained RBAC can be layered onto `requireAuth`.

---

## Screenshots

### Incident Queue & Operational Metrics
![OpsPulse Incident Queue Dashboard](docs/screenshots/dashboard.png)

### Incident Workflow & Runbook Execution Modal
![OpsPulse Incident Detail and Runbook Checklist](docs/screenshots/incident-detail.png)

### Runbook Library
![OpsPulse Runbook Library](docs/screenshots/runbooks.png)

---

## AI Development Experience (Code0 VS Code Extension)

During development in VS Code, I used the **Code0 / CodeZero** extension (`frigga.code0`) to understand repository flows, review backend validation and edge cases, add a high-priority metrics card, and audit UI accessibility—while independently verifying and correcting every output.

### Specific Tasks Assisted by Code0

1. **Incident Lifecycle & MTTR Architecture Analysis**
   - **How Code0 helped**: Explained how `server/src/models/Incident.js`, `server/src/utils/incidentWorkflow.js`, and `server/src/controllers/incidentController.js` collaborate to generate sequential `INC-101+` keys, enforce valid state transitions, and compute resolution duration.
   - **Independent verification**: Traced `generateNextIncidentKey()`, `validateStatusTransition()`, and `computeDurationMinutes()` directly and confirmed edge cases (`resolved → open` rejection and reopen reason enforcement) in `server/tests/workflow.test.js` and `server/tests/api.test.js`.
   - **Outcome**: Confirmed atomic MongoDB `$inc` key generation and accurate MTTR calculation across all lifecycle transitions.

2. **Backend Validation & Query Edge-Case Review**
   - **How Code0 helped**: Audited `server/src/validators/schemas.js` and `server/src/controllers/incidentController.js` for search regex escaping, lowercase tag normalization, and `runbookId` reassignment behavior.
   - **Independent verification**: Inspected `escapeRegex()` and `completedRunbookSteps` reset logic on runbook changes, then verified via Supertest integration tests for invalid ObjectIds, malformed payloads (`400`), and runbook deletion unlinking.
   - **Outcome**: Hardened API boundaries with consistent Zod validation errors and clean MongoDB reference integrity.

3. **High-Priority (P1 + P2) Open Metric Card & Aggregation Fix**
   - **How Code0 helped**: Generated the initial `High-Priority (P1 + P2) Open` metric card in `client/src/components/MetricsBar.jsx`.
   - **Independent verification**: Caught a calculation bug in the initial generated expression (`byStatus.open + bySeverity.P1 + bySeverity.P2`, which double-counted open P1/P2 items and included resolved P1/P2 items). Fixed the aggregation accurately on the backend (`highPriorityOpen` in `server/src/controllers/incidentController.js`) and added assertions in both `server/tests/api.test.js` and `client/src/tests/App.test.jsx`.
   - **Outcome**: Accurate active P1+P2 incident KPI backed by automated server and client tests.

4. **Modal Accessibility & Form Validation Audit**
   - **How Code0 helped**: Reviewed `client/src/components/ModalDialog.jsx` and `client/src/components/IncidentDetailDialog.jsx` for native `<dialog>` keyboard behavior, `Esc` dismissal, and post-interaction validation.
   - **Independent verification**: Tested keyboard navigation (`Tab`, `Esc`), `dialog.returnValue` reset on close, `:user-invalid` styling, and live browser interactions via `npm test` and local dev servers.
   - **Outcome**: Verified accessible modal focus handling and clean form validation without custom focus-trap bugs.
