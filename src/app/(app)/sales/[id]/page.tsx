import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { JsonForm } from "@/components/json-form";
import { Badge, ButtonLink, Card, DataTable, DetailList, Notice, PageHeader } from "@/components/ui";
import { dateTime, money, words } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, MANAGERS, requireUser, SALES_STAFF } from "@/lib/session";

export type SaleDetail = {
  id: number; branch_name: string; shop_name: string; receipt_text: string | null; tin: string | null; cashier_name: string; sold_at: string;
  status: string; subtotal: number; discount_total: number; total: number; vat_total: number; payment_method: string; amount_received: number;
  change_given: number; recorded_offline: boolean; void_reason: string | null;
  items: { id: number; product_id: number; product_name: string; batch_id: number; cell_code: string; quantity: number; unit_price: number; discount: number; line_total: number; returned_quantity: number; promotion: string | null }[];
};

export default async function SalePage({ params }: PageProps<"/sales/[id]">) {
  const user = await requireUser(SALES_STAFF);
  const t = await getT();
  const { id } = await params;
  const sale = await getAsUser<SaleDetail>(`/sales/${Number(id)}`);
  const manager = MANAGERS.includes(user.role);
  const returnable = sale.items.filter((i) => i.quantity > i.returned_quantity);
  return (
    <>
      <PageHeader title={t("Sale #{id}", { id: sale.id })} description={<Link href="/sales" className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">← {t("All sales")}</Link>}
        actions={<ButtonLink href={`/sales/${sale.id}/receipt`}>{t("Receipt")}</ButtonLink>} />
      {sale.status === "void_pending" && (
        <Notice tone="amber">
          <p className="mb-2">{t("A void was requested: {reason}", { reason: sale.void_reason ?? "" })}</p>
          {manager && <span className="flex gap-2">
            <ActionButton path={`/sales/${sale.id}/void-decision`} body={{ approve: true }} label={t("Approve void")} variant="primary" confirm={t("Void this sale and put its units back into stock?")} />
            <ActionButton path={`/sales/${sale.id}/void-decision`} body={{ approve: false }} label={t("Keep the sale")} />
          </span>}
        </Notice>
      )}
      <Card>
        <DetailList items={[
          [t("Status"), <Badge key="s" tone={sale.status === "completed" ? "green" : sale.status === "voided" ? "grey" : "amber"}>{t(words(sale.status))}</Badge>],
          [t("When"), `${dateTime(sale.sold_at)}${sale.recorded_offline ? ` (${t("recorded offline")})` : ""}`],
          [t("Cashier"), sale.cashier_name], [t("Branch"), sale.branch_name],
          [t("Paid by"), t(words(sale.payment_method))],
          [t("Received / change"), `${money(sale.amount_received)} / ${money(sale.change_given)}`],
          [t("Subtotal"), money(sale.subtotal)], [t("Discounts"), money(sale.discount_total)],
          [t("Total"), <b key="t">{money(sale.total)}</b>], [t("VAT included"), money(sale.vat_total)],
          ...(sale.void_reason && sale.status === "voided" ? [[t("Void reason"), sale.void_reason] as [string, string]] : []),
        ]} />
      </Card>
      <Card title={t("Items")} padded={false}>
        <DataTable empty="" rows={sale.items} columns={[
          { key: "product_name", label: t("Product"), render: (i) => <>{i.product_name}{i.promotion && <p className="text-xs text-green-700">{i.promotion}</p>}</> },
          { key: "batch", label: t("Batch / cell"), className: "text-xs", render: (i) => <><Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/batches/${i.batch_id}`}>#{i.batch_id}</Link> <span className="font-mono">{i.cell_code}</span></> },
          { key: "quantity", label: t("Units"), align: "right", render: (i) => <>{i.quantity}{i.returned_quantity > 0 && <p className="text-xs text-amber-700">{t("{n} returned", { n: i.returned_quantity })}</p>}</> },
          { key: "unit_price", label: t("Price"), align: "right", render: (i) => money(i.unit_price) },
          { key: "discount", label: t("Discount"), align: "right", render: (i) => (i.discount ? `−${money(i.discount)}` : "-") },
          { key: "line_total", label: t("Total"), align: "right", render: (i) => money(i.line_total) },
        ]} />
      </Card>
      {sale.status === "completed" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {returnable.length > 0 && (
            <Card title={t("Customer return")}>
              <p className="mb-3 text-sm text-slate-600">{t("Record what the customer brought back. A manager decides whether it goes back to stock or is recorded as damaged.")}</p>
              <JsonForm method="POST" path={`/sales/${sale.id}/returns`} submitLabel={t("Record return")} resetOnSuccess
                successMessage={t("Return recorded. A manager will decide where it goes.")}
                fields={[
                  { name: "sale_item_id", label: t("Item"), type: "select", numeric: true, required: true,
                    options: returnable.map((i) => ({ value: i.id, label: `${i.product_name} (${t("up to {n}", { n: i.quantity - i.returned_quantity })})` })), defaultValue: returnable[0].id },
                  { name: "quantity", label: t("Units returned"), type: "number", min: 1, required: true, defaultValue: 1 },
                  { name: "reason", label: t("Reason"), required: true },
                ]} />
            </Card>
          )}
          <Card title={t("Void this sale")}>
            <p className="mb-3 text-sm text-slate-600">{manager ? t("Voiding puts every unit back into its original batch and cell.") : t("A manager must approve the void. The units then go back into stock.")}</p>
            <ActionButton path={`/sales/${sale.id}/void`} label={manager ? t("Void sale") : t("Ask for a void")} variant="danger"
              askReason={{ field: "reason", prompt: t("Why should this sale be voided?"), required: true }} />
          </Card>
        </div>
      )}
    </>
  );
}
