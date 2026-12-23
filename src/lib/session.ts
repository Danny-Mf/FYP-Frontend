import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { type ApiOptions, callApi } from "./api";
import { saveLang } from "./i18n-server";
import type { Role } from "./roles";

const COOKIE_NAME = "session";
export const BRANCH_COOKIE = "branch";

export type CurrentUser = {
  id: number;
  full_name: string;
  email: string;
  username: string | null;
  phone: string | null;
  role: Role;
  language: "en" | "rw";
  organisation_id: number | null;
  organisation_name: string | null;
  branch_id: number | null;
  branch_name: string | null;
  must_change_password: boolean;
  has_open_shift: boolean;
};

export type Branch = {
  id: number;
  name: string;
  location: string | null;
  is_active: boolean;
};

export async function saveSession(login: { token: string; expires_at: string }) {
  (await cookies()).set(COOKIE_NAME, login.token, {
    httpOnly: true, // page scripts cannot read it
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(login.expires_at),
  });
  // The person's preferred language follows them to every device (FR-07).
  const me = await callApiAsUser("/auth/me").catch(() => null);
  if (me?.ok) await saveLang((await me.json()).language);
}

export async function endSession() {
  try {
    await callApiAsUser("/auth/logout", { method: "POST" });
  } catch (error) {
    // Still forget the login in this browser. The backend ends it within 30 minutes.
    console.error("Could not reach the backend to log out:", error);
  }
  const store = await cookies();
  store.delete(COOKIE_NAME);
  store.delete(BRANCH_COOKIE);
}

/** Call the backend as the person who is logged in. */
export async function callApiAsUser(path: string, options?: Omit<ApiOptions, "token">) {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  return callApi(path, { ...options, token });
}

export function query(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) value.forEach((v) => search.append(key, String(v)));
    else search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

/** Load data for a page. Sends people without a valid login to the login page. */
export async function getAsUser<T>(path: string): Promise<T> {
  const response = await callApiAsUser(path);
  if (response.status === 401) redirect("/login");
  if (response.status === 403) redirect("/");
  if (response.status === 404) {
    const { notFound } = await import("next/navigation");
    notFound();
  }
  if (!response.ok) throw new Error(`Backend answered ${response.status} for ${path}`);
  return response.json();
}

/**
 * Ask the backend who is logged in, or return null if nobody is.
 * Asked once per page load and never kept longer, so deactivating a user takes
 * effect on the next page load.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!(await cookies()).has(COOKIE_NAME)) return null;
  const response = await callApiAsUser("/auth/me");
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Backend answered ${response.status}`);
  return response.json();
});

/**
 * Where to go after logging in. Going to "/" and being sent on from there would
 * make Next.js repeat that redirect after the password has been changed.
 */
export function startPage(login: { must_change_password: boolean; role?: string }) {
  if (login.must_change_password) return "/change-password";
  if (login.role === "system_admin") return "/admin";
  if (login.role === "cashier") return "/pos";
  return "/";
}

/** For pages that need a login, optionally limited to some roles. */
export async function requireUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.must_change_password) redirect("/change-password");
  if (roles && !roles.includes(user.role)) redirect(startPage(user));
  return user;
}

export const MANAGERS: Role[] = ["admin", "manager"];
export const STOCK_STAFF: Role[] = ["admin", "manager", "stock_keeper"];
export const SALES_STAFF: Role[] = ["admin", "manager", "cashier"];
export const SHOP_STAFF: Role[] = ["admin", "manager", "stock_keeper", "cashier"];

/** The branches this person works in (owners: every branch). */
export const getBranches = cache(async (): Promise<Branch[]> => {
  const user = await getCurrentUser();
  if (!user || user.role === "system_admin") return [];
  return getAsUser<Branch[]>("/branches");
});

/**
 * The branch the person is working in: their own, or the one chosen in the
 * top bar. Null means "all branches" for people who cover several.
 */
export const currentBranch = cache(async (): Promise<number | null> => {
  const user = await getCurrentUser();
  if (user?.branch_id) return user.branch_id;
  const branches = (await getBranches()).filter((b) => b.is_active);
  if (branches.length === 1) return branches[0].id;
  const chosen = Number((await cookies()).get(BRANCH_COOKIE)?.value);
  return branches.some((b) => b.id === chosen) ? chosen : null;
});
