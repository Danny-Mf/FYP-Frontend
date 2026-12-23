"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Method } from "./api";
import { saveLang } from "./i18n-server";
import { BRANCH_COOKIE, callApiAsUser } from "./session";

export type BackendResult<T = unknown> = {
  ok: boolean;
  status: number;
  data?: T;
  message?: string;
  errors?: Record<string, string>;
};

const UNAVAILABLE = "Something went wrong. Please try again.";

function checkPath(path: string) {
  // Only the backend's own paths, never another server.
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("..") || path.includes("://")) {
    throw new Error("Invalid path");
  }
}

// Calls that change nothing: no need to refresh the pages afterwards.
const READ_ONLY = ["/pos/quote", "/products/lookup"];

async function read(response: Response, refresh = true): Promise<BackendResult> {
  if (response.status === 401) redirect("/login");
  const text = await response.text();
  let data: unknown = undefined;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = text;
  }
  if (response.ok) {
    if (refresh) revalidatePath("/", "layout");
    return { ok: true, status: response.status, data };
  }
  const detail = (data as { detail?: unknown })?.detail;
  if (response.status === 422 && Array.isArray(detail)) {
    // Pydantic problems: show each next to its field.
    const errors: Record<string, string> = {};
    for (const problem of detail as { loc: (string | number)[]; msg: string }[]) {
      const field = [...problem.loc].reverse().find((part) => typeof part === "string" && part !== "body");
      const message = problem.msg.replace(/^Value error, /, "");
      errors[String(field ?? "_")] = message;
    }
    return {
      ok: false,
      status: 422,
      errors,
      message: errors._ ?? "Some fields need attention.",
    };
  }
  if (typeof detail === "string") return { ok: false, status: response.status, message: detail };
  return { ok: false, status: response.status, message: UNAVAILABLE };
}

/** Send a change to the backend as the logged-in person. */
export async function callBackend<T = unknown>(
  method: Method,
  path: string,
  body?: unknown,
): Promise<BackendResult<T>> {
  checkPath(path);
  try {
    const refresh = method !== "GET" && !READ_ONLY.some((p) => path.startsWith(p));
    return (await read(await callApiAsUser(path, { method, body }), refresh)) as BackendResult<T>;
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error; // redirects
    return { ok: false, status: 0, message: UNAVAILABLE };
  }
}

/** Send an uploaded file (Excel import). */
export async function uploadToBackend(path: string, form: FormData): Promise<BackendResult> {
  checkPath(path);
  try {
    return await read(await callApiAsUser(path, { method: "POST", form, timeout: 120_000 }));
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    return { ok: false, status: 0, message: UNAVAILABLE };
  }
}

/** Choose the branch to work in, from the top bar. */
export async function chooseBranch(branchId: string) {
  const store = await cookies();
  if (branchId) store.set(BRANCH_COOKIE, branchId, { path: "/", sameSite: "lax" });
  else store.delete(BRANCH_COOKIE);
  revalidatePath("/", "layout");
}

/** Change the interface language and remember it for the account (FR-07). */
export async function chooseLanguage(lang: "en" | "rw") {
  await saveLang(lang);
  try {
    await callApiAsUser("/auth/me", { method: "PUT", body: { language: lang } });
  } catch {
    // Logged out or offline: the cookie still changes this browser.
  }
  revalidatePath("/", "layout");
}
