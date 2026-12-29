import Link from "next/link";
import { JsonForm } from "@/components/json-form";
import { Card, DataTable, DetailList, PageHeader, StatTile } from "@/components/ui";
import { date, money } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, MANAGERS, requireUser, STOCK_STAFF } from "@/lib/session";
import type { Page, Product, Supplier } from "@/lib/types";
import { supplierFields } from "../supplier-fields";

type Detail = Supplier & { purchases: { batch_id: number; received_date: string; product_name: string; quantity: number; cost_price: number; value: number; delivery_note: string | null }[] };

export default async function SupplierPage({ params }: PageProps<"/suppliers/[id]">) {
  const user = await requireUser(STOCK_STAFF);
  const t = await getT();
  const { id } = await params;
  const [supplier, products] = await Promise.all([getAsUser<Detail>(`/suppliers/${Number(id)}`), getAsUser<Page<Product>>("/products?page_size=500")]);
  const names = new Map(products.items.map((p) => [p.id, p.name]));
  return (
    <>
      <PageHeader title={supplier.name} description={<Link href="/suppliers" className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">← {t("All suppliers")}</Link>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label={t("Total bought")} value={money(supplier.total_bought)} />
        <StatTile label={t("Deliveries")} value={supplier.deliveries} />
        <StatTile label={t("Lead time")} value={t("{days} days", { days: supplier.lead_time_days })} />
        <StatTile label={t("Returns")} value={supplier.accepts_returns ? t("Accepted") : t("Not accepted")} hint={supplier.accepts_returns ? t("With {days} or more days left", { days: supplier.min_return_days }) : undefined} />
      </div>
      <Card title={t("Details")}>
        <DetailList items={[
          [t("Contact person"), supplier.contact_person], [t("Phone"), supplier.phone ? `+${supplier.phone}` : "-"],
          [t("Email"), supplier.email], [t("TIN"), supplier.tin],
          [t("Products"), supplier.product_ids.map((p) => names.get(p)).filter(Boolean).join(", ") || "-"],
          [t("Notes"), supplier.notes],
        ]} />
      </Card>
      <Card title={t("Purchase history")} padded={false}>
        <DataTable
          empty={t("Nothing bought from this supplier yet.")}
          rows={supplier.purchases}
          columns={[
            { key: "received_date", label: t("Received"), render: (r) => date(r.received_date) },
            { key: "delivery_note", label: t("Delivery note"), render: (r) => r.delivery_note ?? "-" },
            { key: "product_name", label: t("Product"), render: (r) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/batches/${r.batch_id}`}>{r.product_name}</Link> },
            { key: "quantity", label: t("Units"), align: "right" },
            { key: "cost_price", label: t("Unit cost"), align: "right", render: (r) => money(r.cost_price) },
            { key: "value", label: t("Value"), align: "right", render: (r) => money(r.value) },
          ]}
        />
      </Card>
      {MANAGERS.includes(user.role) && (
        <Card title={t("Edit supplier")}>
          <JsonForm method="PUT" path={`/suppliers/${supplier.id}`} submitLabel={t("Save changes")} columns={2} fields={supplierFields(t, products.items, supplier)} />
        </Card>
      )}
    </>
  );
}
