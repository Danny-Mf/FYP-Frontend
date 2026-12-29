import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { JsonForm } from "@/components/json-form";
import { Badge, ButtonLink, Card, DataTable, DetailList, Notice, PageHeader, StatusBadge } from "@/components/ui";
import { date, dateTime, money, words } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, MANAGERS, requireUser, STOCK_STAFF } from "@/lib/session";
import type { Batch, CellOption, Supplier } from "@/lib/types";
import { query } from "@/lib/session";

type Movement = { id: number; created_at: string; type: string; quantity: number; quantity_change: number; from_cell: string | null; to_cell: string | null; user_name: string; reference: string | null; reason: string | null };

export default async function BatchPage({ params }: PageProps<"/batches/[id]">) {
  const user = await requireUser(STOCK_STAFF);
  const t = await getT();
  const { id } = await params;
  const batch = await getAsUser<Batch & { movements: Movement[] }>(`/batches/${Number(id)}`);
  const [cells, suppliers] = await Promise.all([
    getAsUser<CellOption[]>(`/layout/cells${query({ branch_id: batch.branch_id })}`),
    getAsUser<Supplier[]>("/suppliers"),
  ]);
  const manager = MANAGERS.includes(user.role);
  const expired = batch.status === "expired";
  return (
    <>
      <PageHeader title={t("Batch #{id}: {name}", { id: batch.id, name: batch.product_name })}
        description={<Link href={`/products/${batch.product_id}`} className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">← {batch.product_name}</Link>}
        actions={batch.qty_remaining > 0 && <>
          <ButtonLink href={`/stock/transfer?batch=${batch.id}`} variant="secondary">{t("Move")}</ButtonLink>
          <ButtonLink href={`/losses/new?batch=${batch.id}`} variant="secondary">{t("Record damage, disposal or return")}</ButtonLink>
        </>} />
      {batch.acceptance === "pending" && (
        <Notice tone="amber">
          <p className="mb-2">{t("This batch has a short shelf life. It cannot be sold until a manager accepts it, or it is returned.")}</p>
          {manager && <span className="flex gap-2">
            <ActionButton path={`/batches/${batch.id}/acceptance`} body={{ accept: true }} label={t("Accept batch")} variant="primary" />
            <ActionButton path={`/batches/${batch.id}/acceptance`} body={{ accept: false }} label={t("Reject for return")} variant="danger" askReason={{ field: "note", prompt: t("Why is it rejected?") }} />
          </span>}
        </Notice>
      )}
      {expired && !batch.removal_confirmed_at && batch.qty_remaining > 0 && (
        <Notice tone="red">
          <p className="mb-2">{t("This batch has expired and must not be sold. Remove it from the shelf, then confirm.")}</p>
          <ActionButton path={`/batches/${batch.id}/confirm-removal`} label={t("Confirm removed from the shelf")} variant="primary" />
        </Notice>
      )}
      <Card title={t("Details")}>
        <DetailList items={[
          [t("Status"), <StatusBadge key="s" status={batch.status} t={t} />],
          [t("Units"), t("{left} left of {received} received", { left: batch.qty_remaining, received: batch.qty_received })],
          [t("Expiry date"), batch.expiry_date ? `${date(batch.expiry_date)} (${batch.days_left! >= 0 ? t("{days} days left", { days: batch.days_left! }) : t("expired")})` : t("No expiry")],
          [t("Received"), `${date(batch.received_date)}, ${batch.received_by_name}`],
          [t("Manufacture date"), date(batch.mfg_date)],
          [t("Cost / selling price"), `${money(batch.cost_price)} / ${money(batch.selling_price)}`],
          [t("Value at cost"), money(batch.value_at_cost)],
          [t("Supplier"), batch.supplier_name],
          [t("Supplier lot"), batch.supplier_lot],
          [t("Delivery note"), batch.delivery_note],
          [t("Branch"), batch.branch_name],
          [t("Removed from shelf"), batch.removal_confirmed_at ? dateTime(batch.removal_confirmed_at) : "-"],
        ]} />
      </Card>
      <Card title={t("Locations")} padded={false}>
        <DataTable empty={t("No units left.")} rows={batch.locations} columns={[
          { key: "cell_code", label: t("Cell"), className: "font-mono", render: (l) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/layout/cells/${l.cell_id}`}>{l.cell_code}</Link> },
          { key: "zone_name", label: t("Zone"), render: (l) => <>{l.zone_name} {l.is_sales_floor && <Badge tone="green">{t("Shop floor")}</Badge>}</> },
          { key: "quantity", label: t("Units"), align: "right" },
        ]} />
      </Card>
      <Card title={t("Movement history")} padded={false}>
        <DataTable empty={t("No movements.")} rows={batch.movements} columns={[
          { key: "created_at", label: t("When"), render: (m) => dateTime(m.created_at) },
          { key: "type", label: t("What"), render: (m) => t(words(m.type)) },
          { key: "quantity_change", label: t("Change"), align: "right", render: (m) => (m.quantity_change === 0 ? `${m.quantity} ${t("moved")}` : m.quantity_change > 0 ? `+${m.quantity_change}` : m.quantity_change) },
          { key: "cells", label: t("Cells"), className: "font-mono text-xs", render: (m) => [m.from_cell, m.to_cell].filter(Boolean).join(" → ") || "-" },
          { key: "user_name", label: t("By") },
          { key: "reason", label: t("Reason"), render: (m) => m.reason ?? m.reference ?? "-" },
        ]} />
      </Card>
      {batch.can_correct ? (
        <Card title={t("Correct this batch")}>
          <p className="mb-4 text-sm text-slate-600">{t("Stock keepers can correct a batch within 24 hours of receiving it; after that, only a manager. Every correction is logged.")}</p>
          <JsonForm method="PUT" path={`/batches/${batch.id}`} submitLabel={t("Save correction")} columns={2} fields={[
            { name: "qty_received", label: t("Quantity received"), type: "number", min: 1, required: true, defaultValue: batch.qty_received },
            { name: "cell_id", label: t("Cell for added or removed units"), type: "select", numeric: true, nullable: true, defaultValue: batch.locations[0]?.cell_id ?? "",
              options: [{ value: "", label: t("Only needed if the quantity changes") }, ...cells.map((c) => ({ value: c.id, label: c.code }))] },
            { name: "cost_price", label: t("Cost per unit (RWF)"), type: "number", min: 1, required: true, defaultValue: batch.cost_price },
            { name: "selling_price", label: t("Selling price at restock (RWF)"), type: "number", min: 1, required: true, defaultValue: batch.selling_price },
            ...(batch.is_perishable ? [{ name: "expiry_date", label: t("Expiry date"), type: "date" as const, required: true, defaultValue: batch.expiry_date }] : []),
            { name: "mfg_date", label: t("Manufacture date"), type: "date", nullable: true, defaultValue: batch.mfg_date },
            { name: "supplier_id", label: t("Supplier"), type: "select", numeric: true, nullable: true, defaultValue: batch.supplier_id ?? "",
              options: [{ value: "", label: t("None") }, ...suppliers.map((s) => ({ value: s.id, label: s.name }))] },
            { name: "supplier_lot", label: t("Supplier lot"), nullable: true, defaultValue: batch.supplier_lot },
            { name: "reason", label: t("Reason for the correction"), required: true, wide: true },
          ]} />
        </Card>
      ) : (
        <p className="text-sm text-slate-500">{t("Only a manager can correct this batch now: it was received more than 24 hours ago.")}</p>
      )}
    </>
  );
}
