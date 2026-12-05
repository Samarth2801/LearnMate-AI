const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function getToken(): string | null {
  return localStorage.getItem("learnmate_token");
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem("learnmate_token", token);
  } else {
    localStorage.removeItem("learnmate_token");
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }
  }

  if (!res.ok) {
    const errObj = data as { detail?: string } | null;
    if (res.status === 401 && !path.includes("/api/auth/")) {
      setToken(null);
      window.dispatchEvent(new Event("learnmate:unauthorized"));
    }
    throw new Error(errObj?.detail || `Request failed (${res.status})`);
  }

  return data as T;
}

export function filePreviewUrl(docId: string): string {
  const token = getToken();
  return `${API_BASE}/api/documents/${docId}/file${token ? "" : ""}`;
}
