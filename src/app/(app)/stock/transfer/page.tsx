import { Card, Notice, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, getBranches, MANAGERS, query, requireUser, STOCK_STAFF } from "@/lib/session";
import type { Batch, CellOption, Page } from "@/lib/types";
import { TransferForm } from "./transfer-form";

/** Move units of a batch between cells (FR-37) or to another branch. */
export default async function TransferPage({ searchParams }: PageProps<"/stock/transfer">) {
  const user = await requireUser(STOCK_STAFF);
  const t = await getT();
  const { batch, cell } = (await searchParams) as { batch?: string; cell?: string };
  const branch = await currentBranch();
  const branches = (await getBranches()).filter((b) => b.is_active);
  if (!branch && branches.length > 1) {
    return <><PageHeader title={t("Move stock")} /><Notice>{t("Choose a branch in the top bar first.")}</Notice></>;
  }
  const [batches, cells] = await Promise.all([
    getAsUser<Page<Batch>>(`/batches${query({ branch_id: branch, page_size: 500 })}`),
    getAsUser<CellOption[]>(`/layout/cells${query({ branch_id: branch })}`),
  ]);
  const otherBranches = MANAGERS.includes(user.role) && !user.branch_id ? branches.filter((b) => b.id !== branch) : [];
  const otherCells = otherBranches.length
    ? Object.fromEntries(await Promise.all(otherBranches.map(async (b) => [b.id, await getAsUser<CellOption[]>(`/layout/cells?branch_id=${b.id}`)] as const)))
    : {};
  return (
    <>
      <PageHeader title={t("Move stock")} description={t("Batches are listed oldest expiry first. Bring older stock forward so it sells first.")} />
      <Card className="max-w-3xl">
        <TransferForm
          batches={batches.items.filter((b) => b.qty_remaining > 0)}
          cells={cells.filter((c) => c.is_active)}
          startBatch={batch ? Number(batch) : undefined}
          startCell={cell ? Number(cell) : undefined}
          branches={otherBranches.map((b) => ({ id: b.id, name: b.name, cells: (otherCells[b.id] ?? []).filter((c) => c.is_active) }))}
        />
      </Card>
    </>
  );
}
