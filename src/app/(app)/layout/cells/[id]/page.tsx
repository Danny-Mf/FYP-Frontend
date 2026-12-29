import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { JsonForm } from "@/components/json-form";
import { Badge, ButtonLink, Card, DataTable, DetailList, PageHeader, StatusBadge } from "@/components/ui";
import { date } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, requireUser, SHOP_STAFF, STOCK_STAFF } from "@/lib/session";

type CellDetail = {
  id: number; code: string; zone_name: string; branch_id: number; capacity: number | null; is_prime: boolean; is_active: boolean; quantity: number;
  contents: { batch_id: number; product_id: number; product_code: string; product_name: string; quantity: number; expiry_date: string | null; received_date: string; status: string }[];
  default_for: string[];
};

export default async function CellPage({ params }: PageProps<"/layout/cells/[id]">) {
  const user = await requireUser(SHOP_STAFF);
  const t = await getT();
  const { id } = await params;
  const cell = await getAsUser<CellDetail>(`/layout/cells/${Number(id)}`);
  const canManage = STOCK_STAFF.includes(user.role);
  return (
    <>
      <PageHeader title={<span className="font-mono">{cell.code}</span>}
        description={<Link href="/layout" className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">← {t("Store layout")}</Link>}
        actions={canManage && <ButtonLink href={`/stock/transfer?cell=${cell.id}`} variant="secondary">{t("Move stock")}</ButtonLink>} />
      <Card>
        <DetailList items={[
          [t("Zone"), cell.zone_name],
          [t("Units held"), `${cell.quantity}${cell.capacity ? ` / ${cell.capacity}` : ""}`],
          [t("Status"), cell.is_active ? <Badge tone="green">{t("Active")}</Badge> : <Badge>{t("Inactive")}</Badge>],
          [t("Prime cell"), cell.is_prime ? t("Yes") : t("No")],
          [t("Usual place for"), cell.default_for.join(", ") || "-"],
        ]} />
      </Card>
      <Card title={t("What this cell holds")} padded={false}>
        <DataTable
          empty={t("This cell is empty.")}
          rows={cell.contents}
          columns={[
            { key: "product_name", label: t("Product"), render: (r) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/products/${r.product_id}`}>{r.product_name}</Link> },
            { key: "batch_id", label: t("Batch"), render: (r) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/batches/${r.batch_id}`}>#{r.batch_id}</Link> },
            { key: "quantity", label: t("Units"), align: "right" },
            { key: "expiry_date", label: t("Expiry"), render: (r) => (r.expiry_date ? date(r.expiry_date) : t("No expiry")) },
            { key: "status", label: t("Status"), render: (r) => <StatusBadge status={r.status} t={t} /> },
          ]}
        />
      </Card>
      {canManage && (
        <Card title={t("Cell settings")}>
          <div className="grid gap-6 md:grid-cols-2">
            <JsonForm method="PUT" path={`/layout/cells/${cell.id}`} submitLabel={t("Save cell")}
              fields={[
                { name: "capacity", label: t("Capacity (units, optional)"), type: "number", min: 1, nullable: true, defaultValue: cell.capacity },
                { name: "is_prime", label: t("Prime cell: eye level or near the entrance"), type: "checkbox", defaultValue: cell.is_prime },
                { name: "is_active", label: t("Active"), type: "checkbox", defaultValue: cell.is_active, hint: t("A cell that holds stock cannot be deactivated.") },
              ]} />
            <div className="space-y-2 text-sm text-slate-600">
              <p>{t("Delete a cell only if it was never used. Cells with history can be deactivated instead.")}</p>
              <ActionButton method="DELETE" path={`/layout/cells/${cell.id}`} label={t("Delete cell")} variant="danger" redirectTo="/layout"
                confirm={t("Delete cell {code}? This cannot be undone.", { code: cell.code })} />
            </div>
          </div>
        </Card>
      )}
    </>
  );
}
