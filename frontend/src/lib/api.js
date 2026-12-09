const BASE = "/api";

let sessionToken = null;

export function setSessionToken(token) {
  sessionToken = token ? String(token) : null;
}

export function getSessionToken() {
  return sessionToken;
}

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.detail || `Request failed with ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

async function request(method, path, body) {
  const headers = {
    "X-Requested-With": "KeeplyClient",
  };
  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: "include",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new ApiError(res.status, errBody);
  }

  if (res.status === 204) return undefined;
  return await res.json();
}

export function fileToInlinePayload(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No file selected."));
      return;
    }
    const allowed = new Set(["image/jpeg", "image/png", "application/pdf"]);
    if (!allowed.has(file.type)) {
      reject(new Error("Only JPG, PNG, or PDF files are supported."));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error("Files must be 10 MB or smaller."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const commaIdx = result.indexOf(",");
      const base64Data = commaIdx !== -1 ? result.slice(commaIdx + 1) : result;
      resolve({
        mimeType: file.type,
        base64Data,
        filename: file.name,
        size: file.size,
      });
    };
    reader.onerror = () => reject(new Error("Could not read file in browser."));
    reader.readAsDataURL(file);
  });
}

export const apiGet = (path) => request("GET", path);
export const apiPost = (path, body) => request("POST", path, body);
export const apiPut = (path, body) => request("PUT", path, body);
export const apiPatch = (path, body) => request("PATCH", path, body ?? null);
export const apiDelete = (path) => request("DELETE", path);
