import { Form } from "@/app/form";
import type { Branch } from "@/lib/data";
import { saveBranch } from "../actions";

export function BranchForm({ branch }: { branch?: Branch }) {
  return (
    <Form
      action={saveBranch.bind(null, branch?.id ?? null)}
      submitLabel={branch ? "Save changes" : "Add branch"}
      fields={[
        {
          name: "name",
          label: "Branch name",
          defaultValue: branch?.name,
          maxLength: 200,
          required: true,
        },
        {
          name: "location",
          label: "Location (optional)",
          defaultValue: branch?.location ?? undefined,
          maxLength: 300,
        },
      ]}
    />
  );
}
