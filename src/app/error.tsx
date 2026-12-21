"use client";

export default function ErrorPage() {
  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-8">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p>The system could not be reached. Please try again in a moment.</p>
      {/* A full reload, so the page asks the backend again. */}
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="rounded border border-gray-500 px-4 py-2"
      >
        Try again
      </button>
    </main>
  );
}
