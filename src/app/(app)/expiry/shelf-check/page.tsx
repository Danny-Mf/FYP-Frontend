import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { PrintButton } from "@/components/print-button";
import { Badge, ButtonLink, Card, DataTable, DaysLeft, PageHeader, StatusBadge } from "@/components/ui";
import { date } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, query, requireUser, STOCK_STAFF } from "@/lib/session";

type Line = { cell_id: number; cell_code: string; zone_name: string; batch_id: number; product_name: string; status: string; expiry_date: string; days_left: number; quantity: number; action: string; removal_confirmed: boolean };

/** Cells holding critical or expired batches, to remove or re-price (FR-54, FR-55). */
export default async function ShelfCheckPage() {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const branch = await currentBranch();
  const lines = await getAsUser<Line[]>(`/expiry/shelf-check${query({ branch_id: branch })}`);
  return (
    <>
      <PageHeader title={t("Shelf check list")} description={t("Walk these cells today. Expired batches stay on the list until someone confirms they left the shelf.")} actions={<PrintButton />} />
      <Card padded={false}>
        <DataTable empty={t("No critical or expired stock on the shelves.")} rows={lines} rowKey={(l) => `${l.batch_id}-${l.cell_id}`} columns={[
          { key: "cell_code", label: t("Cell"), className: "font-mono font-semibold", render: (l) => <Link href={`/layout/cells/${l.cell_id}`} className="hover:underline">{l.cell_code}</Link> },
          { key: "product_name", label: t("Product"), render: (l) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/batches/${l.batch_id}`}>{l.product_name}</Link> },
          { key: "status", label: t("Status"), render: (l) => <StatusBadge status={l.status} t={t} /> },
          { key: "days_left", label: t("Days left"), render: (l) => <DaysLeft days={l.days_left} t={t} /> },
          { key: "expiry_date", label: t("Expiry"), render: (l) => date(l.expiry_date) },
          { key: "quantity", label: t("Units"), align: "right" },
          { key: "action", label: t("What to do"), render: (l) => <span className="text-xs">{t(l.action)}</span> },
          { key: "done", label: "", align: "right", render: (l) => l.status !== "expired" ? null : l.removal_confirmed
            ? <span className="flex flex-col items-end gap-1"><Badge tone="green">{t("Removed")}</Badge><ButtonLink href={`/losses/new?batch=${l.batch_id}&type=disposal`} size="sm" variant="secondary">{t("Record disposal")}</ButtonLink></span>
            : <ActionButton path={`/batches/${l.batch_id}/confirm-removal`} label={t("Confirm removed")} variant="primary" /> },
        ]} />
      </Card>
    </>
  );
}
