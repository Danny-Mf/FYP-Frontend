import { Form } from "@/app/form";
import type { Branch, StaffMember } from "@/lib/data";
import { ROLE_NAMES } from "@/lib/roles";
import { saveStaff } from "../actions";

type StaffFormProps = { branches: Branch[]; person?: StaffMember };

export function StaffForm({ branches, person }: StaffFormProps) {
  const choices = branches.filter(
    (branch) => branch.is_active || branch.id === person?.branch_id,
  );
  return (
    <Form
      action={saveStaff.bind(null, person?.id ?? null)}
      submitLabel={person ? "Save changes" : "Add staff"}
      fields={[
        {
          name: "full_name",
          label: "Full name",
          defaultValue: person?.full_name,
          autoComplete: "off",
          maxLength: 200,
          required: true,
        },
        {
          name: "email",
          label: "Email (used to log in)",
          type: "email",
          defaultValue: person?.email,
          autoComplete: "off",
          required: true,
        },
        {
          name: "role",
          label: "Role",
          required: true,
          defaultValue: person?.role ?? "",
          options: [
            ...(person ? [] : [{ value: "", label: "Choose a role" }]),
            ...Object.entries(ROLE_NAMES).map(([value, label]) => ({ value, label })),
          ],
        },
        {
          name: "branch_id",
          label: "Branch",
          hint: "Stock keepers and cashiers need one branch. Managers can have one or all. Admins always have all.",
          defaultValue: person?.branch_id ? String(person.branch_id) : "",
          options: [
            { value: "", label: "All branches" },
            ...choices.map((branch) => ({
              value: String(branch.id),
              label: branch.is_active ? branch.name : `${branch.name} (inactive)`,
            })),
          ],
        },
        ...(person
          ? []
          : [
              {
                name: "password",
                label: "Temporary password",
                hint: "At least 8 characters. Give it to them; they must change it when they first log in.",
                autoComplete: "off",
                minLength: 8,
                maxLength: 128,
                required: true,
              },
            ]),
      ]}
    />
  );
}
