import "server-only";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

export type Method = "GET" | "POST" | "PUT" | "DELETE";

export type ApiOptions = {
  method?: Method;
  body?: unknown;
  form?: FormData;
  token?: string;
  timeout?: number;
};

/** Call the backend. Throws if it cannot be reached in time. */
export function callApi(
  path: string,
  { method, body, form, token, timeout = 30_000 }: ApiOptions = {},
) {
  const headers = new Headers();
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(`${BACKEND_URL}${path}`, {
    method,
    headers,
    body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
    signal: AbortSignal.timeout(timeout),
  });
}
