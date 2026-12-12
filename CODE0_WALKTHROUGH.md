# Code0 VS Code Extension Walkthrough Guide

Your Frigga Cloud Labs assessment specifically evaluates **genuine usage of Code0 (`frigga.code0`)** (15% of score) and **independent understanding of your implementation** (5% of score + interview explanation).

Follow these steps in VS Code before pushing to GitHub so that every task documented in `README.md` reflects real hands-on work you ran, verified, and can explain confidently:

---

## Step 1: Open the Project in VS Code & Install Code0
1. Open VS Code (`code C:\Users\LENOVO BUSTAN\.gemini\antigravity\scratch\ops-pulse-incident-tracker`).
2. Install the **Code0** extension (`frigga.code0`) from the VS Code Marketplace if not already installed, and sign in.

---

## Step 2: Run 4–5 Real Tasks with Code0 & Verify Each One

### Task 1 — Architecture & Codebase Understanding
- **In Code0**: Ask Code0 to explain how `server/src/controllers/incidentController.js`, `server/src/utils/incidentWorkflow.js`, and `server/src/models/Incident.js` work together to generate `INC-101` keys and compute MTTR.
- **Verify**: Trace `generateNextIncidentKey()` and `computeDurationMinutes()` yourself so you can explain atomic MongoDB counters (`$inc` + `upsert`) in an interview.

### Task 2 — Feature Enhancement (Use Code0 to Build a Small Feature!)
Pick one concrete enhancement and implement it with Code0 so your git history shows authentic iterative work:
- **Idea A**: Add a **CSV Export** button on the Incident Queue (`client/src/components/IncidentTable.jsx`) that downloads currently filtered incidents as `incidents.csv`.
- **Idea B**: Add a **Service Health Breakdown** panel in `MetricsBar.jsx` or `App.jsx` showing open incident counts per service.
- **Verify**: Test the new feature in the running app and add a Vitest unit test for it.

### Task 3 — API / Database Edge-Case Hardening
- **In Code0**: Ask Code0 to review `server/src/controllers/incidentController.js` and `server/src/validators/schemas.js` for edge cases (e.g., search regex escaping, empty tags, or invalid `runbookId` on update).
- **Verify**: Run `npm run test:server` and verify all assertions pass.

### Task 4 — UI / Accessibility Review & Bug Fix
- **In Code0**: Ask Code0 to audit `client/src/components/IncidentDetailDialog.jsx` and `client/src/styles/global.css` for form validation, keyboard `Esc` closing, and light/dark contrast.
- **Verify**: Open `http://localhost:5173`, test keyboard-only `Tab` + `Esc`, toggle Light/Dark mode, and test on mobile viewport width in DevTools.

### Task 5 — Capture Screenshots & Update `README.md`
1. Start the app (`npm run dev:memory` or MongoDB Atlas + `npm run dev:client`).
2. Save 2–3 screenshots into `docs/screenshots/` (`dashboard.png`, `incident-detail.png`, `runbooks.png`) and embed them in `README.md`.
3. Update the **AI Development Experience** section in `README.md` with your real Code0 prompts, what you changed/verified, and the exact outcomes.

---

## Step 3: Connect MongoDB Atlas & Push to Public GitHub
1. Create a free M0 cluster on MongoDB Atlas, allow your IP (or `0.0.0.0/0` for demo evaluation), and copy the connection string into `server/.env` (never commit `.env` — `.gitignore` already excludes it).
2. Verify `npm test` and `npm run build` pass cleanly.
3. Initialize git and push to a **public** GitHub repository before the deadline (**Dec 14, 9:55 PM**):
   ```bash
   git init
   git add .
   git commit -m "feat: build OpsPulse MERN incident and runbook tracker"
   git branch -M main
   git remote add origin https://github.com/<your-username>/ops-pulse-incident-tracker.git
   git push -u origin main
   ```
