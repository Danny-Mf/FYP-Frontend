import { endSession } from "@/lib/session";

/**
 * A normal form post instead of a Server Action, because it makes the browser
 * load a new page. That clears the previous person's pages from the tab, which
 * matters on a shared computer.
 */
export async function POST() {
  await endSession();
  return new Response(null, { status: 303, headers: { Location: "/login" } });
}
