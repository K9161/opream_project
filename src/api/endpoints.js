// One function per request in "Opream Backend API" Postman collection.
import { http, request } from "./client";

const enc = encodeURIComponent;

export const authApi = {
  login: (account, password, rememberMe = false) =>
    http.post("/api/auth/login", { account, password, rememberMe }, { auth: false }),
  refresh: (refreshToken) => http.post("/api/auth/refresh", { refreshToken }, { auth: false }),
  logout: (refreshToken) => http.post("/api/auth/logout", { refreshToken }, { auth: false }),
  forgotPassword: (email) => http.post("/api/auth/forgot-password", { account: email, email }, { auth: false }),
  resetPassword: (token, password, confirmPassword) =>
    http.post("/api/auth/reset-password", { token, password, confirmPassword }, { auth: false }),
  activate: (token, password, confirmPassword) =>
    http.post("/api/auth/activate", { token, password, confirmPassword }, { auth: false }),
  me: () => http.get("/api/auth/me"),
};

export const seasonsApi = {
  list: (status) => http.get("/api/seasons", { status }),
  create: (body) => http.post("/api/seasons", body),
  get: (id) => http.get(`/api/seasons/${enc(id)}`),
  update: (id, body) => http.patch(`/api/seasons/${enc(id)}`, body),
  publish: (id) => http.post(`/api/seasons/${enc(id)}/publish`),
  close: (id, body = {}) => http.post(`/api/seasons/${enc(id)}/close`, body),
  archive: (id) => http.post(`/api/seasons/${enc(id)}/archive`),
};

export const studentsApi = {
  list: (query) => http.get("/api/students", query),
  create: (body) => http.post("/api/students", body),
  import: (rows, { dryRun = false, createLogins = true } = {}) =>
    http.post("/api/students/import", { rows, dryRun, createLogins }),
  get: (id) => http.get(`/api/students/${enc(id)}`),
  update: (id, body) => http.patch(`/api/students/${enc(id)}`, body),
  setEligibility: (id, eligible, reason) => http.post(`/api/students/${enc(id)}/eligibility`, { eligible, reason }),
  archive: (id, reason) => http.post(`/api/students/${enc(id)}/archive`, { reason }),
};

export const companiesApi = {
  list: (status) => http.get("/api/companies", { status }),
  create: (body) => http.post("/api/companies", body),
  get: (id) => http.get(`/api/companies/${enc(id)}`),
  update: (id, body) => http.patch(`/api/companies/${enc(id)}`, body),
  submit: (id) => http.post(`/api/companies/${enc(id)}/submit`),
  approve: (id, body) => http.post(`/api/companies/${enc(id)}/approve`, body),
  reject: (id, reason) => http.post(`/api/companies/${enc(id)}/reject`, { reason }),
  contract: (id, body) => http.post(`/api/companies/${enc(id)}/contract`, body),
};

export const branchesApi = {
  list: (companyId) => http.get("/api/branches", { companyId }),
  create: (body) => http.post("/api/branches", body),
  update: (id, body) => http.patch(`/api/branches/${enc(id)}`, body),
};

export const mentorsApi = {
  list: (companyId) => http.get("/api/mentors", { companyId }),
  invite: (body) => http.post("/api/mentors", body),
  update: (id, body) => http.patch(`/api/mentors/${enc(id)}`, body),
  deactivate: (id, replacementMentorId) =>
    http.post(`/api/mentors/${enc(id)}/deactivate`, replacementMentorId ? { replacementMentorId } : {}),
};

export const opportunitiesApi = {
  list: (query) => http.get("/api/opportunities", query),
  create: (body) => http.post("/api/opportunities", body),
  get: (id) => http.get(`/api/opportunities/${enc(id)}`),
  update: (id, body) => http.patch(`/api/opportunities/${enc(id)}`, body),
  submit: (id) => http.post(`/api/opportunities/${enc(id)}/submit`),
  approve: (id, notes) => http.post(`/api/opportunities/${enc(id)}/approve`, { notes }),
  return: (id, notes) => http.post(`/api/opportunities/${enc(id)}/return`, { notes }),
  reject: (id, notes) => http.post(`/api/opportunities/${enc(id)}/reject`, { notes }),
  pause: (id) => http.post(`/api/opportunities/${enc(id)}/pause`),
  resume: (id) => http.post(`/api/opportunities/${enc(id)}/resume`),
  close: (id) => http.post(`/api/opportunities/${enc(id)}/close`),
  seats: (id) => http.get(`/api/opportunities/${enc(id)}/seats`),
  applicants: (id, query) => http.get(`/api/opportunities/${enc(id)}/applicants`, query),
  apply: (id, trackId) => http.post(`/api/opportunities/${enc(id)}/apply`, { opportunityId: id, trackId }),
  materials: (id) => http.get(`/api/opportunities/${enc(id)}/materials`),
};

export const materialsApi = {
  create: (body) => http.post("/api/materials", body),
  downloadLink: (id) => http.get(`/api/materials/${enc(id)}/download-link`),
  scanResult: (id, status) => http.post(`/api/materials/${enc(id)}/scan-result`, { status }),
  archive: (id) => http.del(`/api/materials/${enc(id)}`),
};

export const applicationsApi = {
  mine: () => http.get("/api/applications/mine"),
  withdraw: (id) => http.post(`/api/applications/${enc(id)}/withdraw`),
  decide: (id, decision, { rejectionCode, note } = {}) =>
    http.post(`/api/applications/${enc(id)}/decision`, { decision, rejectionCode, note }),
  bulkDecide: (ids, decision, { rejectionCode, note } = {}) =>
    http.post("/api/applications/bulk-decision", { ids, decision, rejectionCode, note }),
  addNote: (id, text) => http.post(`/api/applications/${enc(id)}/note`, { text }),
  rate: (id, rating) => http.post(`/api/applications/${enc(id)}/rating`, { rating }),
  admissionsMonitor: (opportunityId) => http.get("/api/admissions/monitor", { opportunityId }),
};

export const offersApi = {
  mine: () => http.get("/api/offers/mine"),
  accept: (id) => http.post(`/api/offers/${enc(id)}/accept`),
  decline: (id) => http.post(`/api/offers/${enc(id)}/decline`),
};

export const interviewsApi = {
  list: (status) => http.get("/api/interviews", { status }),
  schedule: (body) => http.post("/api/interviews", body),
  confirm: (id) => http.post(`/api/interviews/${enc(id)}/confirm`),
  requestReschedule: (id, proposedAt, reason) =>
    http.post(`/api/interviews/${enc(id)}/reschedule-request`, { proposedAt, reason }),
  reschedule: (id, scheduledAt) => http.post(`/api/interviews/${enc(id)}/reschedule`, { scheduledAt }),
  complete: (id, score, notes) => http.post(`/api/interviews/${enc(id)}/complete`, { score, notes }),
  icsPath: (id) => `/api/interviews/${enc(id)}/calendar.ics`,
};

export const examsApi = {
  create: (body) => http.post("/api/exams", body),
  update: (id, body) => http.patch(`/api/exams/${enc(id)}`, body),
  publish: (id) => http.post(`/api/exams/${enc(id)}/publish`),
  get: (id) => http.get(`/api/exams/${enc(id)}`),
  autosave: (id, answers) => http.put(`/api/exams/${enc(id)}/answers`, { answers }),
  submit: (id, answers) => http.post(`/api/exams/${enc(id)}/submit`, { answers }),
  result: (id) => http.get(`/api/exams/${enc(id)}/result`),
  submissions: (id) => http.get(`/api/exams/${enc(id)}/submissions`),
  grade: (submissionId, scores) => http.patch(`/api/exams/submissions/${enc(submissionId)}/grade`, { scores }),
};

export const questionBankApi = {
  list: (subject) => http.get("/api/question-bank", { subject }),
  create: (body) => http.post("/api/question-bank", body),
};

export const placementsApi = {
  list: (status) => http.get("/api/placements", { status }),
  create: (body) => http.post("/api/placements", body),
  get: (id) => http.get(`/api/placements/${enc(id)}`),
  approve: (id) => http.post(`/api/placements/${enc(id)}/approve`),
  reject: (id, reason) => http.post(`/api/placements/${enc(id)}/reject`, { reason }),
  terminate: (id) => http.post(`/api/placements/${enc(id)}/terminate`),
  cancel: (id) => http.post(`/api/placements/${enc(id)}/cancel`),
  transfer: (id, body) => http.post(`/api/placements/${enc(id)}/transfer`, body),
  attendance: (id) => http.get(`/api/placements/${enc(id)}/attendance`),
  tasks: (id) => http.get(`/api/placements/${enc(id)}/tasks`),
  createTask: (id, body) => http.post(`/api/placements/${enc(id)}/tasks`, body),
  reports: (id) => http.get(`/api/placements/${enc(id)}/reports`),
  computeEvaluation: (id) => http.post(`/api/placements/${enc(id)}/evaluation/compute`),
  reportViolation: (id, severity, description) =>
    http.post(`/api/placements/${enc(id)}/violations`, { severity, description }),
  issueCertificate: (id) => http.post(`/api/placements/${enc(id)}/certificate`),
};

export const sessionsApi = {
  list: (query) => http.get("/api/sessions", query),
  create: (body) => http.post("/api/sessions", body),
  createRecurring: (body) => http.post("/api/sessions/recurring", body),
  update: (id, body) => http.patch(`/api/sessions/${enc(id)}`, body),
  cancel: (id, reason) => http.post(`/api/sessions/${enc(id)}/cancel`, { reason }),
  qr: (id) => http.get(`/api/sessions/${enc(id)}/qr`),
  roster: (id) => http.get(`/api/sessions/${enc(id)}/attendance`),
};

export const attendanceApi = {
  checkIn: (body) => http.post("/api/attendance/check-in", body),
  checkOut: (body) => http.post("/api/attendance/check-out", body),
  manual: (sessionId, studentId, status, reason) =>
    http.post("/api/attendance/manual", { sessionId, studentId, status, reason }),
  submitExcuse: (sessionId, reason) => http.post("/api/attendance/excuses", { sessionId, reason }),
  decideExcuse: (id, decision) => http.post(`/api/attendance/${enc(id)}/excuse/decision`, { decision }),
  requestCorrection: (body) => http.post("/api/attendance/corrections", body),
  decideCorrection: (id, decision) => http.post(`/api/attendance/${enc(id)}/correction/decision`, { decision }),
};

export const tasksApi = {
  submit: (taskId, kind, value) => http.post(`/api/tasks/${enc(taskId)}/submissions`, { kind, value }),
  submissions: (taskId) => http.get(`/api/tasks/${enc(taskId)}/submissions`),
  grade: (submissionId, score, feedback, reason) =>
    http.post(`/api/submissions/${enc(submissionId)}/grade`, { score, feedback, reason }),
};

export const reportsApi = {
  submit: (body) => http.post("/api/reports", body),
  review: (id, decision, feedback) => http.post(`/api/reports/${enc(id)}/review`, { decision, feedback }),
};

export const evaluationsApi = {
  adjust: (id, adjustment, reason) => http.post(`/api/evaluations/${enc(id)}/adjust`, { adjustment, reason }),
  approve: (id) => http.post(`/api/evaluations/${enc(id)}/approve`),
};

export const finalsApi = {
  verifyCertificate: (number) => http.get(`/api/certificates/verify/${enc(number)}`, undefined, { auth: false }),
  createProject: (body) => http.post("/api/final-projects", body),
  createTeam: (projectId, body) => http.post(`/api/final-projects/${enc(projectId)}/teams`, body),
  lockTeam: (teamId) => http.post(`/api/teams/${enc(teamId)}/lock`),
  submitProject: (teamId, kind, value) => http.post(`/api/teams/${enc(teamId)}/submission`, { kind, value }),
  gradeTeam: (teamId, body) => http.post(`/api/teams/${enc(teamId)}/grade`, body),
  changeMembers: (teamId, memberStudentIds, reason) =>
    http.patch(`/api/teams/${enc(teamId)}/members`, { memberStudentIds, reason }),
  adjustMember: (teamId, studentId, adjustmentPct, reason) =>
    http.post(`/api/teams/${enc(teamId)}/members/${enc(studentId)}/adjustment`, { adjustmentPct, reason }),
  completeMilestone: (projectId, index) =>
    http.post(`/api/final-projects/${enc(projectId)}/milestones/${enc(index)}/complete`),
  certificatePdfPath: (id) => `/api/certificates/${enc(id)}/pdf`,
  revokeCertificate: (id, reason) => http.post(`/api/certificates/${enc(id)}/revoke`, { reason }),
};

export const chatApi = {
  createThread: (body) => http.post("/api/threads", body),
  threads: () => http.get("/api/threads"),
  send: (threadId, body) => http.post(`/api/threads/${enc(threadId)}/messages`, { body }),
  messages: (threadId) => http.get(`/api/threads/${enc(threadId)}/messages`),
  retract: (messageId) => http.post(`/api/messages/${enc(messageId)}/retract`),
  convertToTicket: (threadId) => http.post(`/api/threads/${enc(threadId)}/convert-to-ticket`),
  setTicketStatus: (threadId, status) => http.post(`/api/threads/${enc(threadId)}/ticket-status`, { status }),
};

export const notificationsApi = {
  list: (unread) => http.get("/api/notifications", { unread }),
  markRead: (ids) => http.post("/api/notifications/read", ids ? { ids } : {}),
  updatePreferences: (body) => http.put("/api/notifications/preferences", body),
};

export const announcementsApi = {
  list: () => http.get("/api/announcements"),
  create: (body) => http.post("/api/announcements", body),
};

export const devicesApi = {
  register: (token, platform = "web") => http.post("/api/devices", { token, platform }),
  remove: (token) => http.del(`/api/devices/${enc(token)}`),
};

export const platformApi = {
  kpis: (companyId) => http.get("/api/kpis", { companyId }),
  createExport: (type) => http.post("/api/exports", { type }),
  getExport: (id) => http.get(`/api/exports/${enc(id)}`),
  exportDownloadPath: (id) => `/api/exports/${enc(id)}/download`,
  audit: (query) => http.get("/api/audit", query),
  health: () => request("GET", "/health", { auth: false }),
};
