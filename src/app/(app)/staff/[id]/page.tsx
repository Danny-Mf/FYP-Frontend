import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Form } from "@/app/form";
import { getBranches, getStaff } from "@/lib/data";
import { requireAdmin } from "@/lib/session";
import { setStaffActive, setTemporaryPassword } from "../../actions";
import { StaffForm } from "../staff-form";

export const metadata: Metadata = { title: "Edit staff | Supermarket Expiry System" };

const SECTION_STYLE = "space-y-3 border-t border-gray-300 pt-6 dark:border-gray-700";

export default async function EditStaffPage({ params }: PageProps<"/staff/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  const [staff, branches] = await Promise.all([getStaff(), getBranches()]);
  const person = staff.find((item) => String(item.id) === id);
  if (!person) notFound();
  return (
    <div className="max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">Edit staff</h1>
      <StaffForm branches={branches} person={person} />

      <section className={SECTION_STYLE}>
        <h2 className="text-lg font-semibold">Reset password</h2>
        {person.id === admin.id ? (
          <p>
            This is your account.{" "}
            <Link href="/change-password" className="underline">
              Change your password
            </Link>
          </p>
        ) : (
          <Form
            action={setTemporaryPassword.bind(null, person.id)}
            submitLabel="Save temporary password"
            secondary
            fields={[
              {
                name: "password",
                label: "Temporary password",
                hint: "At least 8 characters. This logs them out everywhere.",
                autoComplete: "off",
                minLength: 8,
                maxLength: 128,
                required: true,
              },
            ]}
          />
        )}
      </section>

      <section className={SECTION_STYLE}>
        <h2 className="text-lg font-semibold">
          {person.is_active ? "Deactivate account" : "Reactivate account"}
        </h2>
        <p>
          {person.is_active
            ? "They are logged out and cannot log in. Their records are kept."
            : "They can log in again with their password."}
        </p>
        <Form
          action={setStaffActive.bind(null, person.id, !person.is_active)}
          submitLabel={person.is_active ? "Deactivate" : "Reactivate"}
          secondary
        />
      </section>
    </div>
  );
}
