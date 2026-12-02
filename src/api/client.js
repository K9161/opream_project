// Low-level HTTP client for the Opream backend.
// - Base URL comes from VITE_API_BASE_URL (empty = same origin, used with the Vite dev proxy).
// - Every request carries the access token as a Bearer token.
// - A 401 triggers one refresh attempt (POST /api/auth/refresh); if that fails the session is cleared.

const BASE_URL = String(import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

const ACCESS_KEY = "userToken";
const REFRESH_KEY = "opream_refresh_token";
const USER_KEY = "opream_user";

export const SESSION_EXPIRED_EVENT = "opream:session-expired";

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    // Shape kept compatible with the axios-style checks already used in the UI.
    this.response = status ? { status, data } : undefined;
  }
}

// ---------- token storage ----------

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY) || sessionStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY) || sessionStorage.getItem(REFRESH_KEY);
}

export function setTokens({ accessToken, refreshToken, remember }) {
  if (accessToken) localStorage.setItem(ACCESS_KEY, accessToken);
  if (refreshToken) {
    const store = remember ? localStorage : sessionStorage;
    localStorage.removeItem(REFRESH_KEY);
    sessionStorage.removeItem(REFRESH_KEY);
    store.setItem(REFRESH_KEY, refreshToken);
  }
}

export function setStoredUser(user) {
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}

export function clearSession() {
  [ACCESS_KEY, REFRESH_KEY, USER_KEY].forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
  // Legacy keys from the earlier demo build.
  sessionStorage.removeItem("uip_access_token");
  sessionStorage.removeItem("uip_refresh_token");
}

// ---------- helpers ----------

export function buildUrl(path, query) {
  const url = `${BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  if (!query) return url;
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    params.append(key, String(value));
  });
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

function extractMessage(data, status) {
  if (!data) return `Request failed (${status})`;
  if (typeof data === "string") return data;
  const first = Array.isArray(data.errors) ? data.errors[0] : null;
  return (
    data.message ||
    data.error?.message ||
    (typeof data.error === "string" ? data.error : "") ||
    first?.message ||
    first?.msg ||
    `Request failed (${status})`
  );
}

async function parseBody(response) {
  if (response.status === 204) return null;
  const type = response.headers.get("content-type") || "";
  if (type.includes("application/json")) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }
  const text = await response.text();
  return text || null;
}

// ---------- refresh ----------

let refreshPromise = null;

async function refreshAccessToken() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(buildUrl("/api/auth/refresh"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
        if (!response.ok) return false;
        const data = (await parseBody(response)) || {};
        const payload = data.data || data;
        const accessToken = payload.accessToken || payload.token || payload.access_token;
        if (!accessToken) return false;
        setTokens({
          accessToken,
          refreshToken: payload.refreshToken || payload.refresh_token,
          remember: Boolean(localStorage.getItem(REFRESH_KEY)),
        });
        return true;
      } catch {
        return false;
      } finally {
        setTimeout(() => {
          refreshPromise = null;
        }, 0);
      }
    })();
  }
  return refreshPromise;
}

// ---------- main request ----------

export async function request(method, path, { body, query, auth = true, signal, raw = false, retry = true } = {}) {
  const headers = { Accept: "application/json" };
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  const token = auth ? getAccessToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new ApiError("Unable to reach the server. Check that the backend is running.", 0, null);
  }

  if (response.status === 401 && auth && retry) {
    const refreshed = await refreshAccessToken();
    if (refreshed) return request(method, path, { body, query, auth, signal, raw, retry: false });
    clearSession();
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }

  if (raw && response.ok) return response;

  const data = await parseBody(response);
  if (!response.ok) throw new ApiError(extractMessage(data, response.status), response.status, data);
  return data;
}

export const http = {
  get: (path, query, options) => request("GET", path, { ...options, query }),
  post: (path, body = {}, options) => request("POST", path, { ...options, body }),
  patch: (path, body = {}, options) => request("PATCH", path, { ...options, body }),
  put: (path, body = {}, options) => request("PUT", path, { ...options, body }),
  del: (path, options) => request("DELETE", path, options),
};

// Downloads a protected file (PDF, ICS, export) and saves it in the browser.
export async function downloadFile(path, fallbackName = "download") {
  const response = await request("GET", path, { raw: true });
  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  const name = match ? decodeURIComponent(match[1]) : fallbackName;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- response unwrapping ----------
// The backend may answer with a bare array, { data: [...] }, { items: [...] } or { <resource>: [...] }.

export function asList(response, ...keys) {
  if (Array.isArray(response)) return response;
  if (!response || typeof response !== "object") return [];
  for (const key of [...keys, "data", "items", "results", "docs", "rows", "list"]) {
    const value = response[key];
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object") {
      const nested = asList(value, ...keys);
      if (nested.length) return nested;
    }
  }
  return [];
}

export function asItem(response, ...keys) {
  if (!response || typeof response !== "object" || Array.isArray(response)) return response || null;
  for (const key of keys) {
    if (response[key] && typeof response[key] === "object") return response[key];
  }
  if (response.data && typeof response.data === "object" && !Array.isArray(response.data)) {
    return asItem(response.data, ...keys);
  }
  return response;
}

export const idOf = (item) => (item ? String(item._id ?? item.id ?? "") : "");

export function errorMessage(error, fallback = "Something went wrong.") {
  if (!error) return "";
  return error.message || fallback;
}
