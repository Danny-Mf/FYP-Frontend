import type { Metadata } from "next";
import { getBranches } from "@/lib/data";
import { requireAdmin } from "@/lib/session";
import { Table } from "../table";

export const metadata: Metadata = { title: "Branches | Supermarket Expiry System" };

export default async function BranchesPage() {
  await requireAdmin();
  const branches = await getBranches();
  return (
    <Table
      title="Branches"
      addHref="/branches/new"
      addLabel="Add branch"
      columns={["Name", "Location", "Status"]}
      rows={branches.map((branch) => ({
        id: branch.id,
        href: `/branches/${branch.id}`,
        cells: [
          branch.name,
          branch.location ?? "-",
          branch.is_active ? "Active" : "Inactive",
        ],
      }))}
    />
  );
}
