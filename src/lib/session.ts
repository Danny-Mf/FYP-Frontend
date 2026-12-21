import "server-only";
import { cookies } from "next/headers";
import { callApi } from "./api";

const COOKIE_NAME = "session";

export type CurrentUser = {
  full_name: string;
  email: string;
  role: "admin" | "manager" | "stock_keeper" | "cashier";
  organisation_name: string;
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
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) await callApi("/auth/logout", { method: "POST", token });
  cookieStore.delete(COOKIE_NAME);
}

/**
 * Ask the backend who is logged in, or return null if nobody is.
 * Not cached, so deactivating a user takes effect on the next page load.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const response = await callApi("/auth/me", { token });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Backend answered ${response.status}`);
  return response.json();
}
