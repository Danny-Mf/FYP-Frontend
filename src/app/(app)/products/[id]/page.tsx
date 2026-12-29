import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { JsonForm } from "@/components/json-form";
import { Badge, ButtonLink, Card, DataTable, DetailList, PageHeader, StatusBadge } from "@/components/ui";
import { productBarcode } from "@/lib/barcode";
import { date, dateTime, money, words } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, MANAGERS, query, requireUser, SHOP_STAFF } from "@/lib/session";
import type { Category, CellOption, PriceChange, Product, Supplier } from "@/lib/types";
import { ProductForm } from "../product-form";
import { productFields } from "../product-fields";

type Detail = Product & {
  supplier_ids: number[];
  stock_by_branch: { branch_id: number; quantity: number; value_at_cost: number }[];
  batches: { batch_id: number; branch_id: number; cell_id: number; cell_code: string; quantity: number; expiry_date: string | null; received_date: string; status: string; cost_price: number; selling_price: number }[];
  price_history: PriceChange[];
};

export default async function ProductPage({ params }: PageProps<"/products/[id]">) {
  const user = await requireUser(SHOP_STAFF);
  const t = await getT();
  const { id } = await params;
  const branch = await currentBranch();
  const product = await getAsUser<Detail>(`/products/${Number(id)}${query({ branch_id: branch })}`);
  const manager = MANAGERS.includes(user.role);
  const [categories, cells, suppliers] = manager ? await Promise.all([
    getAsUser<Category[]>("/categories"), getAsUser<CellOption[]>(`/layout/cells${query({ branch_id: branch })}`), getAsUser<Supplier[]>("/suppliers"),
  ]) : [[], [], []];
  const margin = product.latest_cost ? product.selling_price - product.latest_cost : null;
  return (
    <>
      <PageHeader title={product.name}
        description={<Link href="/products" className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">← {t("All products")}</Link>}
        actions={user.role !== "cashier" && <ButtonLink href={`/restock?product=${product.id}`}>{t("Restock")}</ButtonLink>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={t("Details")} className="lg:col-span-2">
          <DetailList items={[
            [t("Product ID"), <span key="c" className="font-mono">{product.code}{product.code_is_generated && <> <Badge tone="violet">{t("Shop SKU")}</Badge></>}</span>],
            [t("Category"), product.category_name],
            [t("Type"), product.is_perishable ? t("Perishable") : t("Non-perishable")],
            [t("Brand"), product.brand],
            [t("Unit"), `${product.unit}${product.pack_size ? `, ${product.pack_size}` : ""}`],
            [t("Selling price"), money(product.selling_price)],
            [t("Latest cost"), money(product.latest_cost)],
            [t("Margin per unit"), margin === null ? "-" : `${money(margin)} (${Math.round((margin * 100) / product.selling_price)}%)`],
            [t("VAT"), product.vat_applicable ? t("18% included") : t("Not applicable")],
            [t("Stock"), `${product.stock} ${product.unit}`],
            [t("Minimum stock / shelf minimum"), `${product.min_stock} / ${product.shelf_min}`],
            [t("Usual location"), product.default_cell_code],
            [t("Status"), product.is_active ? <Badge key="s" tone="green">{t("Active")}</Badge> : <Badge key="s">{t("Deactivated")}</Badge>],
          ]} />
        </Card>
        <Card title={t("Barcode")}>
          <div className="mx-auto max-w-56 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: productBarcode(product.code) }} />
          <div className="mt-3 text-center"><ButtonLink href={`/products/labels?ids=${product.id}`} variant="secondary" size="sm">{t("Print labels")}</ButtonLink></div>
        </Card>
      </div>

      <Card title={t("Batches by location")} padded={false}>
        <DataTable
          empty={t("No stock of this product.")}
          rows={product.batches}
          rowKey={(r) => `${r.batch_id}-${r.cell_id}`}
          columns={[
            { key: "cell_code", label: t("Cell"), className: "font-mono", render: (r) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/layout/cells/${r.cell_id}`}>{r.cell_code}</Link> },
            { key: "batch_id", label: t("Batch"), render: (r) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/batches/${r.batch_id}`}>#{r.batch_id}</Link> },
            { key: "quantity", label: t("Units"), align: "right" },
            { key: "expiry_date", label: t("Expiry"), render: (r) => (r.expiry_date ? date(r.expiry_date) : t("No expiry")) },
            { key: "status", label: t("Status"), render: (r) => <StatusBadge status={r.status} t={t} /> },
            { key: "received_date", label: t("Received"), render: (r) => date(r.received_date) },
            { key: "cost_price", label: t("Cost"), align: "right", render: (r) => money(r.cost_price) },
          ]}
        />
      </Card>

      {manager && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title={t("Change the selling price")}>
            <JsonForm method="POST" path={`/products/${product.id}/price`} submitLabel={t("Save price")} resetOnSuccess
              successMessage={t("Price saved. Scheduled prices apply automatically on their date.")}
              fields={[
                { name: "new_price", label: t("New price (RWF)"), type: "number", min: 1, required: true,
                  hint: product.latest_cost ? t("Latest cost {cost}: keep the price above it.", { cost: money(product.latest_cost) }) : undefined },
                { name: "effective_from", label: t("Starting (optional)"), type: "datetime-local", hint: t("Empty: straight away.") },
                { name: "reason", label: t("Reason (optional)"), nullable: true },
              ]} />
          </Card>
          <Card title={t("Price history")} padded={false}>
            <DataTable
              empty={t("No price changes yet.")}
              rows={product.price_history}
              columns={[
                { key: "effective_from", label: t("From"), render: (r) => dateTime(r.applied_at ?? r.effective_from) },
                { key: "change", label: t("Change"), render: (r) => `${money(r.old_price)} → ${money(r.new_price)}` },
                { key: "status", label: t("Status"), render: (r) => <Badge tone={r.status === "applied" ? "green" : r.status === "scheduled" || r.status === "pending_approval" ? "amber" : "grey"}>{t(words(r.status))}</Badge> },
                { key: "requested_by_name", label: t("By") },
              ]}
            />
          </Card>
        </div>
      )}

      {manager && (
        <Card title={t("Edit product")}>
          <ProductForm method="PUT" path={`/products/${product.id}`} submitLabel={t("Save changes")}
            fields={productFields(t, categories, cells, suppliers, product, product.supplier_ids)} />
          <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-4">
            <ActionButton method="PUT" path={`/products/${product.id}/active?is_active=${!product.is_active}`}
              label={product.is_active ? t("Deactivate product") : t("Reactivate product")} variant={product.is_active ? "danger" : "secondary"}
              confirm={product.is_active ? t("Stop selling {name}? Its history is kept.", { name: product.name }) : undefined} />
            <ActionButton method="DELETE" path={`/products/${product.id}`} label={t("Delete")} variant="ghost" redirectTo="/products"
              confirm={t("Delete {name}? Only products that were never stocked, sold or priced can be deleted.", { name: product.name })} />
          </div>
        </Card>
      )}
    </>
  );
}
