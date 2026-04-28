const DEFAULT_API = "http://localhost:8000";

export function getApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL;
  if (raw && raw.length > 0) {
    return raw.replace(/\/$/, "");
  }
  return DEFAULT_API;
}

export function getStoredToken(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem("axiom_token") || "";
}

export function jsonAuthHeaders(): Record<string, string> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export function bearerAuthHeaders(): Record<string, string> {
  const token = getStoredToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function withTokenQuery(url: string): string {
  const t = getStoredToken();
  if (!t) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}token=${encodeURIComponent(t)}`;
}

export type ProfileResponse = {
  id: string;
  email: string;
  role: string;
  full_name: string;
  company_name: string;
  avatar_url: string | null;
};

const PROFILE_NAME_KEY = "axiom_profile_full_name";
const PROFILE_COMPANY_KEY = "axiom_profile_company";
const PROFILE_AVATAR_KEY = "axiom_profile_avatar";

export const profileAPI = {
  async getMe(): Promise<ProfileResponse> {
    if (typeof window === "undefined") {
      throw new Error("Unauthorized");
    }
    const token = getStoredToken();
    const username = window.localStorage.getItem("axiom_username");
    const tenantId = window.localStorage.getItem("axiom_tenant_id");
    if (!token || !username || !tenantId) {
      throw new Error("Unauthorized");
    }
    const safeLocal = username.replace(/[^a-zA-Z0-9._-]/g, "_");
    return {
      id: tenantId,
      email: `${safeLocal}@axiom.operator`,
      role: "OPERATOR",
      full_name: window.localStorage.getItem(PROFILE_NAME_KEY) || "",
      company_name: window.localStorage.getItem(PROFILE_COMPANY_KEY) || "",
      avatar_url: window.localStorage.getItem(PROFILE_AVATAR_KEY),
    };
  },

  async updateProfile(data: { full_name: string; company_name: string }): Promise<void> {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(PROFILE_NAME_KEY, data.full_name);
    window.localStorage.setItem(PROFILE_COMPANY_KEY, data.company_name);
  },
};

export async function logout(): Promise<void> {
  const base = getApiBaseUrl();
  try {
    await fetch(`${base}/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: jsonAuthHeaders(),
    });
  } catch {
    // Ignore network/logout errors on client cleanup.
  }
  if (typeof window === "undefined") return;
  window.localStorage.removeItem("axiom_token");
  window.localStorage.removeItem("axiom_username");
  window.localStorage.removeItem("axiom_tenant_id");
  window.localStorage.removeItem(PROFILE_NAME_KEY);
  window.localStorage.removeItem(PROFILE_COMPANY_KEY);
  window.localStorage.removeItem(PROFILE_AVATAR_KEY);
}
