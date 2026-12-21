import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/session";
import { logout } from "./actions";

const ROLE_NAMES = {
  admin: "Admin",
  manager: "Manager",
  stock_keeper: "Stock keeper",
  cashier: "Cashier",
};

async function Welcome() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <>
      <h1 className="text-2xl font-semibold">{user.organisation_name}</h1>
      <p>
        Logged in as {user.full_name} ({ROLE_NAMES[user.role]})
      </p>
      <form action={logout}>
        <button type="submit" className="rounded border border-gray-500 px-4 py-2">
          Log out
        </button>
      </form>
    </>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-md space-y-6 p-8">
      <Suspense fallback={<p>Loading...</p>}>
        <Welcome />
      </Suspense>
    </main>
  );
}
