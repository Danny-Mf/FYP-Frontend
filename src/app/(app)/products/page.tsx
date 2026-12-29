import Link from "next/link";
import { Badge, ButtonLink, Card, DataTable, Filters, FilterField, INPUT, PageHeader, Pager } from "@/components/ui";
import { money } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, query, requireUser, SHOP_STAFF, STOCK_STAFF } from "@/lib/session";
import type { Category, Page, Product } from "@/lib/types";

const SIZE = 50;

export default async function ProductsPage({ searchParams }: PageProps<"/products">) {
  const user = await requireUser(SHOP_STAFF);
  const t = await getT();
  const params = (await searchParams) as Record<string, string | undefined>;
  const page = Math.max(1, Number(params.page) || 1);
  const branch = await currentBranch();
  const [result, categories] = await Promise.all([
    getAsUser<Page<Product>>(`/products${query({
      q: params.q, category_id: params.category_id, perishable: params.perishable, stock_status: params.stock_status,
      active: params.active ?? "true", branch_id: branch, page, page_size: SIZE,
    })}`),
    getAsUser<Category[]>("/categories"),
  ]);
  const canAdd = STOCK_STAFF.includes(user.role);
  const level = { out: ["red", t("Out of stock")], low: ["amber", t("Low")], ok: ["green", t("In stock")] } as const;
  return (
    <>
      <PageHeader title={t("Products")} description={t("Search by name, Product ID or brand, and filter by category, perishable status or stock level.")}
        actions={canAdd && <>
          <ButtonLink href={`/products/labels${query({ q: params.q, category_id: params.category_id })}`} variant="secondary">{t("Print labels")}</ButtonLink>
          <ButtonLink href="/products/new">{t("Add product")}</ButtonLink>
        </>} />
      <Filters submit={t("Search")} reset={t("Clear")}>
        <FilterField label={t("Search")}><input name="q" defaultValue={params.q} className={INPUT} placeholder={t("Name, ID or brand")} /></FilterField>
        <FilterField label={t("Category")}>
          <select name="category_id" defaultValue={params.category_id ?? ""} className={INPUT}>
            <option value="">{t("All")}</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </FilterField>
        <FilterField label={t("Perishable")}>
          <select name="perishable" defaultValue={params.perishable ?? ""} className={INPUT}>
            <option value="">{t("All")}</option><option value="true">{t("Perishable")}</option><option value="false">{t("Non-perishable")}</option>
          </select>
        </FilterField>
        <FilterField label={t("Stock")}>
          <select name="stock_status" defaultValue={params.stock_status ?? ""} className={INPUT}>
            <option value="">{t("All")}</option><option value="low">{t("Low")}</option><option value="out">{t("Out of stock")}</option><option value="ok">{t("In stock")}</option>
          </select>
        </FilterField>
        <FilterField label={t("Status")}>
          <select name="active" defaultValue={params.active ?? "true"} className={INPUT}>
            <option value="true">{t("Active")}</option><option value="false">{t("Deactivated")}</option>
          </select>
        </FilterField>
      </Filters>
      <Card padded={false}>
        <DataTable
          empty={t("No products match.")}
          rows={result.items}
          columns={[
            { key: "name", label: t("Product"), render: (p) => <><Link className="font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/products/${p.id}`}>{p.name}</Link><p className="font-mono text-xs text-slate-500">{p.code}</p></> },
            { key: "category_name", label: t("Category") },
            { key: "is_perishable", label: t("Type"), render: (p) => (p.is_perishable ? <Badge tone="amber">{t("Perishable")}</Badge> : <Badge tone="blue">{t("Non-perishable")}</Badge>) },
            { key: "default_cell_code", label: t("Location"), className: "font-mono", render: (p) => p.default_cell_code ?? "-" },
            { key: "selling_price", label: t("Price"), align: "right", render: (p) => money(p.selling_price) },
            { key: "stock", label: t("Stock"), align: "right", render: (p) => <span className="inline-flex items-center gap-2">{p.stock} {p.unit}<Badge tone={level[p.stock_status][0]}>{level[p.stock_status][1]}</Badge></span> },
          ]}
        />
      </Card>
      <Pager page={page} total={result.total} size={SIZE} params={params} t={t} />
    </>
  );
}
