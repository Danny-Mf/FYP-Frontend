import type { Metadata } from "next";
import { getBranches } from "@/lib/data";
import { requireAdmin } from "@/lib/session";
import { StaffForm } from "../staff-form";

export const metadata: Metadata = { title: "Add staff | Supermarket Expiry System" };

export default async function NewStaffPage() {
  await requireAdmin();
  return (
    <div className="max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">Add staff</h1>
      <StaffForm branches={await getBranches()} />
    </div>
  );
}
