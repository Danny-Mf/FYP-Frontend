import { ROLE_NAMES } from "@/lib/roles";
import { requireUser } from "@/lib/session";

export default async function HomePage() {
  const user = await requireUser();
  return (
    <>
      <h1 className="text-2xl font-semibold">{user.organisation_name}</h1>
      <p>
        Logged in as {user.full_name} ({ROLE_NAMES[user.role]})
      </p>
    </>
  );
}
