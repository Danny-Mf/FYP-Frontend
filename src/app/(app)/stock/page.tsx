import Link from "next/link";
import { Badge, ButtonLink, Card, DataTable, Filters, FilterField, INPUT, PageHeader, Pager, StatusBadge } from "@/components/ui";
import { date, money } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, query, requireUser, STOCK_STAFF } from "@/lib/session";
import type { Batch, Page } from "@/lib/types";

const SIZE = 50;

/** Find any product's batches and exactly where each is kept (FR-35, UC-02). */
export default async function StockPage({ searchParams }: PageProps<"/stock">) {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const params = (await searchParams) as Record<string, string | undefined>;
  const page = Math.max(1, Number(params.page) || 1);
  const branch = await currentBranch();
  const result = await getAsUser<Page<Batch>>(`/batches${query({
    branch_id: branch, q: params.q, status: params.status, acceptance: params.acceptance, delivery_id: params.delivery_id,
    include_cleared: params.cleared, sort: params.sort ?? "expiry", page, page_size: SIZE,
  })}`);
  return (
    <>
      <PageHeader title={t("Stock and batches")} description={t("Every batch with its cells, quantity and expiry date, oldest expiry first.")}
        actions={<><ButtonLink href="/stock/transfer" variant="secondary">{t("Move stock")}</ButtonLink><ButtonLink href="/restock">{t("Restock")}</ButtonLink></>} />
      <Filters submit={t("Search")} reset={t("Clear")}>
        <FilterField label={t("Product")}><input name="q" defaultValue={params.q} className={INPUT} placeholder={t("Name or Product ID")} /></FilterField>
        <FilterField label={t("Status")}>
          <select name="status" defaultValue={params.status ?? ""} className={INPUT}>
            <option value="">{t("All with stock")}</option>
            <option value="safe">{t("Safe")}</option><option value="near_expiry">{t("Near expiry")}</option>
            <option value="critical">{t("Critical")}</option><option value="expired">{t("Expired")}</option>
            <option value="no_expiry">{t("No expiry")}</option><option value="cleared">{t("Cleared")}</option>
          </select>
        </FilterField>
        <FilterField label={t("Acceptance")}>
          <select name="acceptance" defaultValue={params.acceptance ?? ""} className={INPUT}>
            <option value="">{t("All")}</option><option value="pending">{t("Waiting for a manager")}</option><option value="rejected">{t("Rejected for return")}</option>
          </select>
        </FilterField>
        <FilterField label={t("Order")}>
          <select name="sort" defaultValue={params.sort ?? "expiry"} className={INPUT}>
            <option value="expiry">{t("Expiry date")}</option><option value="received">{t("Oldest received")}</option><option value="recent">{t("Newest first")}</option>
          </select>
        </FilterField>
        {params.delivery_id && <input type="hidden" name="delivery_id" value={params.delivery_id} />}
      </Filters>
      <Card padded={false}>
        <DataTable
          empty={t("No batches match.")}
          rows={result.items}
          columns={[
            { key: "id", label: t("Batch"), render: (b) => <Link className="font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/batches/${b.id}`}>#{b.id}</Link> },
            { key: "product_name", label: t("Product"), render: (b) => <><Link className="hover:underline" href={`/products/${b.product_id}`}>{b.product_name}</Link><p className="font-mono text-xs text-slate-500">{b.product_code}</p></> },
            { key: "locations", label: t("Cells"), render: (b) => <span className="font-mono text-xs">{b.locations.map((l) => `${l.cell_code} (${l.quantity})`).join(", ") || "-"}</span> },
            { key: "qty_remaining", label: t("Units"), align: "right", render: (b) => `${b.qty_remaining}/${b.qty_received}` },
            { key: "expiry_date", label: t("Expiry"), render: (b) => (b.expiry_date ? <>{date(b.expiry_date)}<p className="text-xs text-slate-500">{b.days_left! >= 0 ? t("{days} days left", { days: b.days_left! }) : t("{days} days ago", { days: -b.days_left! })}</p></> : t("No expiry")) },
            { key: "status", label: t("Status"), render: (b) => <span className="flex flex-wrap gap-1"><StatusBadge status={b.status} t={t} />{b.acceptance !== "accepted" && <Badge tone="amber">{t(b.acceptance === "pending" ? "Waiting for a manager" : "Rejected for return")}</Badge>}</span> },
            { key: "value_at_cost", label: t("Value"), align: "right", render: (b) => money(b.value_at_cost) },
            { key: "branch_name", label: t("Branch") },
          ]}
        />
      </Card>
      <Pager page={page} total={result.total} size={SIZE} params={params} t={t} />
    </>
  );
}
