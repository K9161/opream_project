# Opream Portal (Frontend only)

A static React + Vite prototype of the Opream internship portal. **There is no backend and no
API calls** — all data comes from `src/data/staticData.js`, and demo changes are kept in
`localStorage` via `src/data/localStore.js`.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173` and log in with:

```
student@nub.edu.eg
Student@12345
```

## Main screens

| Route | Screen |
|---|---|
| `/login`, `/forgot-password`, `/reset-password` | Authentication |
| `/college-admin` | College Admin workspace (KPIs, charts, audit table) |
| `/students`, `/import-students` | Student management (filters, pagination, add/import/export) |
| `/training-seasons` | Training seasons |
| `/internship`, `/internship/:id`, `/internship/:id/apply` | Internships and applications |
| `/exams`, `/exams/:id/take` | Exams |
| `/applications`, `/notifications`, `/profile` | Student area |
| `/my-progress` | Follow The Progress (placement timeline + withdraw) |
| `/my-training` | Placement overview, attendance, curriculum, mentor feedback |
| `/my-schedule` | Weekly training calendar, live check-in QR, agenda |
| `/my-tasks` | Assignments table + Submit Deliverable modal |
| `/my-results` | Transcript, weighted grade breakdown, certificate + sign-offs |
| `/college/companies` | Partner companies registry + suspend/terminate modal |
| `/college/approvals` | Opportunity accreditation + return-with-notes panel |
| `/college/results` | Final results ledger + certificate issuance |
| `/college/placements` | Placement approvals, transfers, bulk quick-sign |
| `/verify` | Public certificate verification (no login required) |
| `/company/*` | Company dashboard, branches, mentors, opportunities wizard, question bank, interviews, decisions, applicants |
| `/mentor/*` | Mentor dashboard, task grading, daily report review |

The sidebar is grouped as in the supplied design: **Mentor Portal**, **Company Admin**,
**College Admin**, **Student Workspace**, then Notifications / Profile & Settings / Log Out.
Grouped links without a dedicated screen open a prepared module workspace page.

## Data

- `src/data/staticData.js` — seed data (students, opportunities, exams, questions, KPIs, audit).
- `src/data/localStore.js` — local demo state (applications, notifications, exam results,
  added students/seasons, eligibility history). Clear the `opream_frontend_state_v1` localStorage key to reset.
- `src/data/validation.js` — student validation rules (Arabic/English names, 14-digit National ID,
  11-digit mobile, GPA 0–4, levels 1–4, duplicate University ID / National ID / Academic Email).
- Student management (`/students`) includes search/filters, Add Student, export CSV, per-student
  eligibility changes with a reason, and a tabbed detail view.
- Bulk import (`/import-students`) is a 3-step wizard: Upload (CSV/XLSX + template download) →
  Preview & Errors (row-level validation + downloadable error report) → Confirm (create or upsert).

## Tests

`src/tests/` contains 31 Vitest tests covering the quality-critical rules:

- Student validation: Arabic/English names, 14-digit National ID, 11-digit mobile, GPA 0–4,
  levels 1–4, unique University ID / National ID / Academic Email, and upsert behaviour.
- CSV parsing and localStorage persistence/migration.
- Render smoke tests for the main screens plus interaction checks (duplicate student error,
  Submit Task modal, invalid certificate verification).
- Authentication is simulated locally; the token stored in `localStorage` is generated in the
  browser and is never sent anywhere.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build into `dist/` |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit + component smoke tests |
| `npm run preview` | Serve the built app |
