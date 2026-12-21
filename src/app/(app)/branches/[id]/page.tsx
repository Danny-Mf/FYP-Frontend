import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Form } from "@/app/form";
import { getBranches } from "@/lib/data";
import { requireAdmin } from "@/lib/session";
import { setBranchActive } from "../../actions";
import { BranchForm } from "../branch-form";

export const metadata: Metadata = { title: "Edit branch | Supermarket Expiry System" };

export default async function EditBranchPage({ params }: PageProps<"/branches/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const branch = (await getBranches()).find((item) => String(item.id) === id);
  if (!branch) notFound();
  return (
    <div className="max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">Edit branch</h1>
      <BranchForm branch={branch} />
      <section className="space-y-3 border-t border-gray-300 pt-6 dark:border-gray-700">
        <h2 className="text-lg font-semibold">
          {branch.is_active ? "Deactivate branch" : "Reactivate branch"}
        </h2>
        <p>
          {branch.is_active
            ? "Its records are kept. Move or deactivate its staff first."
            : "Staff can be assigned to this branch again."}
        </p>
        <Form
          action={setBranchActive.bind(null, branch.id, !branch.is_active)}
          submitLabel={branch.is_active ? "Deactivate" : "Reactivate"}
          secondary
        />
      </section>
    </div>
  );
}
