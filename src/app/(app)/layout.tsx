import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/session";

async function Menu() {
  // The page itself reports a problem, so the menu just stays empty.
  const user = await getCurrentUser().catch(() => null);
  if (!user) return null;

  const links = user.must_change_password
    ? []
    : [
        { href: "/", label: "Home" },
        ...(user.role === "admin"
          ? [
              { href: "/branches", label: "Branches" },
              { href: "/staff", label: "Staff" },
            ]
          : []),
        { href: "/change-password", label: "Change password" },
      ];
  return (
    <nav
      aria-label="Main menu"
      className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-6 gap-y-2 px-8 py-3"
    >
      {links.map(({ href, label }) => (
        <Link key={href} href={href} className="hover:underline">
          {label}
        </Link>
      ))}
      <form action="/logout" method="post" className="ml-auto">
        <button type="submit" className="rounded border border-gray-500 px-3 py-1">
          Log out
        </button>
      </form>
    </nav>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="min-h-14 border-b border-gray-300 dark:border-gray-700">
        <Suspense>
          <Menu />
        </Suspense>
      </header>
      <main className="mx-auto w-full max-w-4xl space-y-6 p-8">
        <Suspense fallback={<p>Loading...</p>}>{children}</Suspense>
      </main>
    </>
  );
}
