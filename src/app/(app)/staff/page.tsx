import type { Metadata } from "next";
import { getBranches, getStaff } from "@/lib/data";
import { ROLE_NAMES } from "@/lib/roles";
import { requireAdmin } from "@/lib/session";
import { Table } from "../table";

export const metadata: Metadata = { title: "Staff | Supermarket Expiry System" };

export default async function StaffPage() {
  await requireAdmin();
  const [staff, branches] = await Promise.all([getStaff(), getBranches()]);
  const branchNames = new Map(branches.map((branch) => [branch.id, branch.name]));
  return (
    <Table
      title="Staff"
      addHref="/staff/new"
      addLabel="Add staff"
      columns={["Name", "Email", "Role", "Branch", "Status"]}
      rows={staff.map((person) => ({
        id: person.id,
        href: `/staff/${person.id}`,
        cells: [
          person.full_name,
          person.email,
          ROLE_NAMES[person.role],
          person.branch_id === null
            ? "All branches"
            : (branchNames.get(person.branch_id) ?? "-"),
          person.is_active ? "Active" : "Inactive",
        ],
      }))}
    />
  );
}
