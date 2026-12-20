import { clientAuth, firebaseReady } from "@/lib/firebase";
import { mobileEnv } from "@/lib/env";

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;
  constructor(status: number, message: string, code?: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function isAllowedDevHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return (
    h === "localhost" ||
    h === "127.0.0.1" ||
    h === "10.0.2.2" ||
    /^192\.168\.\d+\.\d+$/.test(h) ||
    /^10\.\d+\.\d+\.\d+$/.test(h)
  );
}

/**
 * Hardened mobile API client targeting the HACKSYRA Next.js backend.
 * Security guarantees:
 * 1) Enforces HTTPS in production (allows localhost/LAN HTTP only in __DEV__).
 * 2) ONLY attaches Authorization: Bearer <Firebase ID token> when request origin
 *    strictly matches mobileEnv.apiUrl's origin (prevents token exfiltration!).
 * 3) Handles both string and nested `{ error: { code, message } }` server error shapes.
 */
export async function api<T = unknown>(
  path: string,
  options: Omit<RequestInit, "body"> & { body?: unknown; timeoutMs?: number } = {}
): Promise<T> {
  const { body, headers: extraHeaders, timeoutMs = 20_000, ...rest } = options;

  const base = new URL(mobileEnv.apiUrl);
  const rawUrl = /^https?:\/\//i.test(path)
    ? path
    : `${mobileEnv.apiUrl}${path.startsWith("/") ? path : `/${path}`}`;
  const parsedUrl = new URL(rawUrl);

  const isSecure = parsedUrl.protocol === "https:";
  const isDevHttp = __DEV__ && parsedUrl.protocol === "http:" && isAllowedDevHost(parsedUrl.hostname);
  if (!isSecure && !isDevHttp) {
    throw new ApiError(400, "Insecure API URL blocked.");
  }

  const isSameApiOrigin = parsedUrl.origin === base.origin;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(extraHeaders as Record<string, string> | undefined),
  };

  let payload: BodyInit | undefined;
  if (body !== undefined) {
    if (body instanceof FormData) {
      payload = body;
    } else {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
  }

  // Strictly scope Bearer ID token to our own API origin only!
  if (isSameApiOrigin && firebaseReady()) {
    try {
      const user = clientAuth().currentUser;
      if (user) {
        const token = await user.getIdToken();
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Allow public unauthenticated endpoints to proceed
    }
  } else {
    delete headers.Authorization;
    delete headers.authorization;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(parsedUrl.toString(), {
      ...rest,
      headers,
      body: payload,
      signal: rest.signal ?? controller.signal,
    });

    const contentType = res.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await res.json().catch(() => null)
      : await res.text().catch(() => null);

    if (!res.ok) {
      const errObj = (data && typeof data === "object" ? data : {}) as {
        error?: string | { code?: string; message?: string };
        message?: string;
        code?: string;
        details?: unknown;
      };
      const nestedMsg =
        typeof errObj.error === "string"
          ? errObj.error
          : errObj.error && typeof errObj.error === "object"
            ? errObj.error.message
            : undefined;
      const nestedCode =
        errObj.error && typeof errObj.error === "object"
          ? errObj.error.code
          : errObj.code;

      throw new ApiError(
        res.status,
        nestedMsg || errObj.message || `Request failed (${res.status})`,
        nestedCode,
        errObj.details
      );
    }

    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new ApiError(408, "Connection timed out. Please try again.");
    }
    throw new ApiError(0, "Network error. Please check your internet connection.");
  } finally {
    clearTimeout(timer);
  }
}
