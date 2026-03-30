/**
 * GTN Admin → main backend `/api/admin/*`.
 * NEXT_PUBLIC_API_URL: origin only (e.g. http://localhost:5000) or already including /api.
 */

export const ADMIN_TOKEN_KEY = "gtn_admin_token";

export function getApiBase(): string {
  const raw = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").trim().replace(/\/+$/, "");
  if (raw.endsWith("/api")) return raw;
  return `${raw}/api`;
}

function adminUrl(path: string): string {
  const base = getApiBase();
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}/admin${p}`;
}

/** Parses `{ error: string }` or nested `{ error: { message } }` from admin API. */
export function adminErrorMessage(data: unknown): string {
  if (!data || typeof data !== "object") return "Request failed";
  const d = data as Record<string, unknown>;
  if (typeof d.error === "string" && d.error) return d.error;
  const nested = d.error;
  if (nested && typeof nested === "object" && nested !== null && "message" in nested) {
    const m = (nested as { message?: unknown }).message;
    if (typeof m === "string" && m) return m;
  }
  return "Request failed";
}

async function readJsonBody(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export async function adminLogin(email: string, password: string) {
  const res = await fetch(adminUrl("/auth/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await readJsonBody(res);
  if (!res.ok) {
    throw new Error(adminErrorMessage(data) || `Login failed (${res.status})`);
  }
  return data as { ok?: boolean; token?: string; admin?: unknown };
}

export async function adminMe(): Promise<{ ok: boolean; admin?: { id: number; email: string; name: string | null; role: string } }> {
  const token = typeof window !== "undefined" ? localStorage.getItem(ADMIN_TOKEN_KEY) : null;
  const res = await fetch(adminUrl("/auth/me"), {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  return res.json() as Promise<{ ok: boolean; admin?: { id: number; email: string; name: string | null; role: string } }>;
}

/** Authenticated JSON request (Phase 1+). */
export async function adminFetch(path: string, init: RequestInit = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem(ADMIN_TOKEN_KEY) : null;
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(adminUrl(path), { ...init, headers });
}

export type AdminListMeta = { page: number; limit: number; total: number; totalPages: number };

export async function adminGetJson<T>(path: string): Promise<T> {
  const res = await adminFetch(path);
  const data = await readJsonBody(res);
  if (!res.ok) {
    throw new Error(adminErrorMessage(data) || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function adminPatchJson<T>(path: string, body: unknown): Promise<T> {
  const res = await adminFetch(path, { method: "PATCH", body: JSON.stringify(body) });
  const data = await readJsonBody(res);
  if (!res.ok) {
    throw new Error(adminErrorMessage(data) || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function adminPostJson<T>(path: string, body: unknown): Promise<T> {
  const res = await adminFetch(path, { method: "POST", body: JSON.stringify(body) });
  const data = await readJsonBody(res);
  if (!res.ok) {
    throw new Error(adminErrorMessage(data) || `Request failed (${res.status})`);
  }
  return data as T;
}
