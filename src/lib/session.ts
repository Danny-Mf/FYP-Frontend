import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { type ApiOptions, callApi } from "./api";
import type { Role } from "./roles";

const COOKIE_NAME = "session";

export type CurrentUser = {
  id: number;
  full_name: string;
  email: string;
  role: Role;
  organisation_name: string;
  must_change_password: boolean;
};

export async function saveSession(login: { token: string; expires_at: string }) {
  (await cookies()).set(COOKIE_NAME, login.token, {
    httpOnly: true, // page scripts cannot read it
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(login.expires_at),
  });
}

export async function endSession() {
  try {
    await callApiAsUser("/auth/logout", { method: "POST" });
  } catch (error) {
    // Still forget the login in this browser. The backend ends it within 12 hours.
    console.error("Could not reach the backend to log out:", error);
  }
  (await cookies()).delete(COOKIE_NAME);
}

/** Call the backend as the person who is logged in. */
export async function callApiAsUser(
  path: string,
  options?: Omit<ApiOptions, "token">,
) {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  return callApi(path, { ...options, token });
}

/** Load data for a page. Sends people without a valid login to the login page. */
export async function getAsUser<T>(path: string): Promise<T> {
  const response = await callApiAsUser(path);
  if (response.status === 401) redirect("/login");
  if (!response.ok) throw new Error(`Backend answered ${response.status}`);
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
export function startPage(login: { must_change_password: boolean }) {
  return login.must_change_password ? "/change-password" : "/";
}

/** For pages that need a login. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.must_change_password) redirect("/change-password");
  return user;
}

/** For pages that only admins may open. The backend checks this too. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");
  return user;
}
