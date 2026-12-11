/** Small fetch wrapper for the admin API. The session lives in an HttpOnly cookie. */

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fieldErrors: Record<string, string> = {},
    public code?: string
  ) {
    super(message);
  }
}

type Listener = (status: number, code?: string) => void;
const listeners = new Set<Listener>();
/** Lets the auth layer react when the server says the session is gone or a password change is required. */
export function onAuthProblem(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/admin${path}`, {
      method: init.method ?? 'GET',
      credentials: 'same-origin',
      headers: init.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: init.signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ApiError(0, 'Could not reach the server. Check your internet connection.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new ApiError(res.status, data.error || `Request failed (${res.status}).`, data.fieldErrors ?? {}, data.code);
    if (res.status === 401 || data.code === 'MUST_CHANGE_PASSWORD') listeners.forEach((l) => l(res.status, data.code));
    throw error;
  }
  return data as T;
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}
