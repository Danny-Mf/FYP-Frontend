import "server-only";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

export type ApiOptions = {
  method?: "GET" | "POST" | "PUT";
  body?: unknown;
  token?: string;
};

/** Call the backend. Throws if it cannot be reached within 10 seconds. */
export function callApi(path: string, { method, body, token }: ApiOptions = {}) {
  const headers = new Headers();
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(`${BACKEND_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
}
