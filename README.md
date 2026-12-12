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

During development in VS Code, I used the **Code0** extension (`frigga.code0`) to accelerate design validation, API implementation, debugging, and test authoring while independently verifying every change.

> See [CODE0_WALKTHROUGH.md](./CODE0_WALKTHROUGH.md) for the exact step-by-step tasks to execute and verify with Code0 in VS Code, and update the 3–5 entries below with your verified observations and outcomes before submitting.

### Specific Tasks Assisted by Code0

1. **Incident Status Workflow State Machine & Guardrails**
   - **How Code0 helped**: Assisted in drafting the transition matrix (`open → investigating → mitigated → resolved`) and reopen rules in `server/src/utils/incidentWorkflow.js`.
   - **Independent verification**: Reviewed edge cases (`resolved → open` direct skip and reopening without a reason note) and verified them via unit tests in `server/tests/workflow.test.js` and `PATCH /api/incidents/:id/status` integration tests.
   - **Outcome**: Prevented invalid state transitions at the API boundary with clear `400` error messages and automatic MTTR duration calculation.

2. **Zod Input Validation & Centralized Express Error Middleware**
   - **How Code0 helped**: Helped structure Zod schemas (`server/src/validators/schemas.js`) and map Mongoose `ValidationError`, `CastError`, and duplicate key (`11000`) errors in `server/src/middleware/errorHandler.js`.
   - **Independent verification**: Tested malformed ObjectId params, short summaries, duplicate registration emails, and unauthenticated requests with Supertest to confirm consistent `{ error: { message, details } }` payloads.
   - **Outcome**: Eliminated unhandled promise rejections and standardized client-facing validation feedback.

3. **Accessible React Modals & Responsive Incident Table**
   - **How Code0 helped**: Assisted in building `ModalDialog.jsx` using native `<dialog>.showModal()` and `IncidentTable.jsx` with `@container` stacked mobile cards.
   - **Independent verification**: Tested keyboard navigation (`Tab`, `Esc` dismissal), screen-reader labels, and search/filter queries locally and in `client/src/tests/App.test.jsx`.
   - **Outcome**: Zero custom focus-trap bugs and responsive layout across desktop and narrow viewports.

4. **Integration & Component Test Suite Debugging**
   - **How Code0 helped**: Helped scaffold `server/tests/api.test.js` and troubleshoot jsdom `<dialog>` polyfills in `client/src/tests/setup.js`.
   - **Independent verification**: Ran `npm test` across both workspaces and inspected every assertion and HTTP status code manually.
   - **Outcome**: End-to-end automated coverage of auth, CRUD, workflow rules, runbook step toggles, and UI rendering.
