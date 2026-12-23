/** Lets the till check the server can be reached before it sends a sale. */
export function GET() {
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
