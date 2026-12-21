import { Suspense } from "react";
import { connection } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

type Health = { backend: string; database: string };

async function getHealth(): Promise<Health | null> {
  await connection(); // check on every visit, never at build time
  try {
    const response = await fetch(`${BACKEND_URL}/health`, {
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

function StatusRow({ name, connected }: { name: string; connected: boolean }) {
  return (
    <li className="flex items-center gap-3">
      <span
        aria-hidden
        className={`size-3 rounded-full ${connected ? "bg-green-600" : "bg-red-600"}`}
      />
      {name} {connected ? "connected" : "not connected"}
    </li>
  );
}

async function SystemStatus() {
  const health = await getHealth();
  return (
    <ul className="space-y-2">
      <StatusRow name="Backend" connected={health?.backend === "connected"} />
      <StatusRow name="Database" connected={health?.database === "connected"} />
    </ul>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-md space-y-6 p-8">
      <h1 className="text-2xl font-semibold">Supermarket Expiry System</h1>
      <Suspense fallback={<p>Checking connections...</p>}>
        <SystemStatus />
      </Suspense>
    </main>
  );
}
