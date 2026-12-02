# Opream frontend ↔ backend integration

The UI is now connected to the endpoints in `Opream-Backend.postman_collection.json`.
No page reads the old demo data (`src/data/staticData.js`, `companyData.js`, `adminData.js`, `trainingData.js`, `localStore.js`) any more. Those files are kept only because the unit tests import them.

## Run

1. Start the backend (Postman `baseUrl`, default `http://localhost:5000`).
2. In this folder: `npm install`, then `npm run dev`.
3. In development, Vite forwards `/api` and `/health` to `VITE_PROXY_TARGET` (see `.env`), so no CORS setup is needed.
4. For a production build, set `VITE_API_BASE_URL` to the backend origin (e.g. `https://api.example.com`) and run `npm run build`.

## Where things live

| File | Purpose |
|---|---|
| `src/api/client.js` | `fetch` wrapper: base URL, Bearer token, one automatic `POST /api/auth/refresh` on 401, error messages, file downloads, response unwrapping (`asList`, `asItem`) |
| `src/api/endpoints.js` | One function per Postman request, grouped like the collection (authApi, seasonsApi, studentsApi, …) |
| `src/api/useApi.js` | `useApi(loader, deps)` hook → `{ data, loading, error, reload }` |
| `src/api/format.js` | Display helpers (dates, names, statuses, application pipeline step) |
| `src/api/training.js` | Student placement bundle (placement, attendance, tasks, submissions, sessions) for My Training / Schedule / Tasks / Results |
| `src/api/company.js`, `src/api/mentor.js`, `src/api/kpis.js` | Loaders for the company, mentor and dashboard screens |
| `src/Component/ApiState.jsx` | Shared loading / error / empty states |
| `src/data/roles.js` | Role → sidebar group and landing page |

## Session

- Login: `POST /api/auth/login` with `{ account, password, rememberMe }`, then `GET /api/auth/me`.
- Access token: `localStorage.userToken`. Refresh token: `localStorage` when "Remember me" is checked, otherwise `sessionStorage`.
- Logout calls `POST /api/auth/logout` and clears both.
- The sidebar only shows the portal for the signed-in role (student / mentor / company / college admin).
- Reset / activation emails should link to `/reset-password?token=…` and `/activate?token=…`.

## Page → endpoint map

| Page | Endpoints |
|---|---|
| Login, Forgot / Reset password | `auth/login`, `auth/me`, `auth/forgot-password`, `auth/reset-password`, `auth/activate`, `auth/logout` |
| Internships, details, apply | `GET opportunities`, `GET opportunities/:id`, `GET opportunities/:id/materials`, `POST opportunities/:id/apply` |
| My Applications, My Progress, Profile | `GET applications/mine`, `POST applications/:id/withdraw`, `GET offers/mine`, `POST offers/:id/accept\|decline`, `PUT notifications/preferences` |
| My Exams, Exam taking | `GET exams/:id`, `PUT exams/:id/answers` (autosave), `POST exams/:id/submit`, `GET exams/:id/result` |
| Notifications | `GET notifications`, `POST notifications/read` |
| My Training / Schedule / Tasks / Results | `GET placements`, `GET placements/:id`, `…/attendance`, `…/tasks`, `…/reports`, `GET sessions`, `GET tasks/:id/submissions`, `POST tasks/:id/submissions`, `POST attendance/check-in\|check-out`, `GET certificates/:id/pdf` |
| Verify certificate | `GET certificates/verify/:number` (public; also reads `?number=` from the URL) |
| College dashboard | `GET kpis`, `GET audit`, `GET seasons` |
| Training seasons | `GET/POST seasons`, `POST seasons/:id/publish\|close\|archive` |
| Students, Bulk import | `GET/POST students`, `POST students/:id/eligibility`, `POST students/:id/archive`, `POST students/import` |
| Company management | `GET/POST companies`, `POST companies/:id/submit\|approve\|contract` |
| Opportunity approval | `GET opportunities`, `POST opportunities/:id/approve\|return\|reject` |
| Student results | `GET placements`, `POST placements/:id/evaluation/compute`, `POST evaluations/:id/approve`, `POST placements/:id/certificate` |
| Placement approval | `GET placements`, `POST placements/:id/approve\|reject\|transfer`, `GET companies`, `GET mentors` |
| Company dashboard | `GET kpis?companyId`, `GET opportunities`, `GET opportunities/:id/applicants`, `GET interviews`, `GET notifications`, `GET admissions/monitor` |
| Branches | `GET/POST branches`, `PATCH branches/:id` |
| Mentors | `GET/POST mentors`, `POST mentors/:id/deactivate` |
| Opportunities wizard | `GET seasons`, `GET mentors`, `GET/POST/PATCH opportunities`, `POST opportunities/:id/submit\|pause\|resume\|close` |
| Applicant board, Decisions | `GET opportunities/:id/applicants`, `POST applications/:id/decision`, `POST applications/bulk-decision`, `POST applications/:id/note\|rating` |
| Question bank | `GET/POST question-bank`, `POST exams`, `POST exams/:id/publish` |
| Interviews | `GET/POST interviews`, `POST interviews/:id/confirm\|reschedule\|complete`, `GET interviews/:id/calendar.ics` |
| Mentor dashboard | `GET placements`, `GET sessions`, `GET sessions/:id/qr`, `GET sessions/:id/attendance`, `POST attendance/manual`, `POST threads` |
| Mentor tasks | `GET placements/:id/tasks`, `GET tasks/:id/submissions`, `POST submissions/:id/grade`, `POST placements/:id/tasks` |
| Mentor reports | `GET placements/:id/reports`, `POST reports/:id/review` |

## Assumptions to confirm with the backend

The collection lists body fields, not responses. Responses are read defensively (`data`, `items`, `<resource>`, `_id`/`id`), but these points should be checked:

1. **Exams list:** there is no "my exams" endpoint. Exam ids are read from the student's applications or opportunities (`exam`, `examId`, `exams`).
2. **Exam answers format:** answers are sent as `[{ questionId, answer }]`, where `answer` is the option text (or free text for short answers).
3. **Decision values:** `accept` / `reject` / `waitlist` / `revoke` for applications; `accept` / `return` for reports. The collection only shows `accept`.
4. **Company suspend / terminate / reinstate:** sent to `POST companies/:id/contract` as `{ action, reason, endDate }`.
5. **Task submissions:** `kind` is `link`, `file` (base64 data URL) or `text`.
6. **Apply:** only the track is sent. The CV and personal statement on the apply form are optional and not sent, because the endpoint has no fields for them.
7. **Change password:** there is no endpoint for it, so the profile page emails a reset link (`forgot-password`).
8. **Company / mentor scoping:** the company id is read from the logged-in user (`user.company` / `user.companyId`). Otherwise the backend is expected to scope lists by the token.
