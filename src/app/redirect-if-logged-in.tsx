import { redirect } from "next/navigation";
import { getCurrentUser, startPage } from "@/lib/session";

/** Skips the login and sign-up pages for people who are already logged in. */
export async function RedirectIfLoggedIn() {
  // If the backend is down, still show the form.
  const user = await getCurrentUser().catch(() => null);
  if (user) redirect(startPage(user));
  return null;
}
