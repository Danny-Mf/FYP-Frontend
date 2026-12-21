import type { Metadata } from "next";
import { requireAdmin } from "@/lib/session";
import { BranchForm } from "../branch-form";

export const metadata: Metadata = { title: "Add branch | Supermarket Expiry System" };

export default async function NewBranchPage() {
  await requireAdmin();
  return (
    <div className="max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">Add branch</h1>
      <BranchForm />
    </div>
  );
}
