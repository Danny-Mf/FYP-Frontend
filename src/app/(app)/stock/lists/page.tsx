import Link from "next/link";
import { ButtonLink, Card, DataTable, Notice, PageHeader } from "@/components/ui";
import { PrintButton } from "@/components/print-button";
import { date } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, getBranches, query, requireUser, STOCK_STAFF } from "@/lib/session";

type Refill = { product_id: number; product_name: string; product_code: string; shelf_min: number; on_shelf: number; to_move: number; batch_id: number; expiry_date: string | null; from_cell_id: number; from_cell: string; available: number; to_cell_id: number | null; to_cell: string | null };
type Pick = { product_id: number; product_name: string; batch_id: number; expiry_date: string | null; received_date: string; from_cell_id: number; from_cell: string; quantity: number; newer_batch_cell: string; to_cell_id: number | null; reason: string };

/** The daily shelf replenishment list (FR-38) and FEFO pick list (FR-39). */
export default async function ListsPage() {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const branch = await currentBranch();
  if (!branch && (await getBranches()).filter((b) => b.is_active).length > 1) {
    return <><PageHeader title={t("Shelf lists")} /><Notice>{t("Choose a branch in the top bar first.")}</Notice></>;
  }
  const [refill, picks] = await Promise.all([
    getAsUser<Refill[]>(`/stock/replenishment${query({ branch_id: branch })}`),
    getAsUser<Pick[]>(`/stock/pick-list${query({ branch_id: branch })}`),
  ]);
  const move = (batch: number, from: number) => `/stock/transfer?batch=${batch}&cell=${from}`;
  return (
    <>
      <PageHeader title={t("Shelf lists")} description={t("What to bring from the store room today, oldest batch first, and which older batches to bring forward.")} actions={<PrintButton />} />
      <Card title={t("Shelf replenishment list")} padded={false}>
        <DataTable empty={t("Every product is at or above its shelf minimum.")} rows={refill} rowKey={(r) => `${r.batch_id}-${r.from_cell_id}`} columns={[
          { key: "product_name", label: t("Product"), render: (r) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/products/${r.product_id}`}>{r.product_name}</Link> },
          { key: "on_shelf", label: t("On the shelf / minimum"), align: "right", render: (r) => `${r.on_shelf} / ${r.shelf_min}` },
          { key: "to_move", label: t("Bring"), align: "right", render: (r) => <b>{r.to_move}</b> },
          { key: "from_cell", label: t("From"), className: "font-mono" },
          { key: "to_cell", label: t("To"), className: "font-mono", render: (r) => r.to_cell ?? t("Shop floor") },
          { key: "expiry_date", label: t("Batch expiry"), render: (r) => date(r.expiry_date) },
          { key: "go", label: "", align: "right", render: (r) => <ButtonLink href={move(r.batch_id, r.from_cell_id)} size="sm" variant="secondary">{t("Move")}</ButtonLink> },
        ]} />
      </Card>
      <Card title={t("FEFO pick list: bring these forward first")} padded={false}>
        <DataTable empty={t("No older stock is hidden behind newer stock.")} rows={picks} rowKey={(r) => `${r.batch_id}-${r.from_cell_id}`} columns={[
          { key: "product_name", label: t("Product") },
          { key: "batch_id", label: t("Batch"), render: (r) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/batches/${r.batch_id}`}>#{r.batch_id}</Link> },
          { key: "from_cell", label: t("From"), className: "font-mono" },
          { key: "quantity", label: t("Units"), align: "right" },
          { key: "newer_batch_cell", label: t("Newer batch is in"), className: "font-mono" },
          { key: "reason", label: t("Why") },
          { key: "go", label: "", align: "right", render: (r) => <ButtonLink href={move(r.batch_id, r.from_cell_id)} size="sm" variant="secondary">{t("Move")}</ButtonLink> },
        ]} />
      </Card>
    </>
  );
}
