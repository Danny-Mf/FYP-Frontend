import type { NextRequest } from "next/server";
import { callApiAsUser } from "@/lib/session";

// Files the browser may download through this route: reports, templates,
// backups and shop exports. Everything is still checked by the backend.
const ALLOWED = [/^\/reports\/[a-z_]+\/export$/, /^\/imports\/templates\/[a-z_]+$/,
  /^\/platform\/backups\/[\w.-]+$/, /^\/platform\/shops\/\d+\/export$/];

export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path") ?? "";
  if (!ALLOWED.some((pattern) => pattern.test(path))) {
    return new Response("Not found", { status: 404 });
  }
  const params = new URLSearchParams(request.nextUrl.searchParams);
  params.delete("path");
  const suffix = params.toString() ? `?${params}` : "";
  const response = await callApiAsUser(`${path}${suffix}`, { timeout: 120_000 });
  if (!response.ok) {
    return new Response(response.status === 401 ? "Please log in again." : "The file could not be made.", {
      status: response.status,
    });
  }
  return new Response(response.body, {
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "application/octet-stream",
      "Content-Disposition": response.headers.get("Content-Disposition") ?? "attachment",
    },
  });
}
