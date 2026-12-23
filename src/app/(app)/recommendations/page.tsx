import Link from "next/link";
import { Badge, ButtonLink, Card, DataTable, EmptyState, PageHeader, Tabs } from "@/components/ui";
import { date, dateTime, money, words } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, MANAGERS, query, requireUser } from "@/lib/session";
import { Decide } from "./decide";

export type Recommendation = {
  id: number; branch_name: string; product_id: number; product_name: string; category_name: string; batch_id: number | null; expiry_date: string | null;
  locations: string; type: string; status: string; days_left: number | null; quantity_at_risk: number; value_at_risk: number; expected_units_sold: number;
  expected_loss_avoided: number; discount_pct: number | null; cost_price: number | null; selling_price: number; discounted_price: number | null; below_cost: boolean;
  target_cell_code: string | null; bundle_product_name: string | null; target_branch_name: string | null; reason: string; start_date: string | null; end_date: string | null;
  decided_by_name: string | null; decided_at: string | null; decision_note: string | null; outcome_units_sold: number | null; outcome_loss_avoided: number | null;
};
type Effect = { category_name: string; type: string; approved: number; completed: number; units_sold: number; loss_avoided: number };

export const STRATEGY: Record<string, string> = {
  discount: "Price discount", bundle: "Bundle with a fast seller", move: "Move to a better shelf", feature_at_checkout: "Feature at checkout",
  return_to_supplier: "Return to supplier", transfer_branch: "Transfer to another branch", donate: "Donate before expiry",
  dispose: "Dispose", reduce_order: "Reduce the next order",
};

/** Ranked by value at risk; approve, edit or reject each (FR-69 to FR-75, UC-05). */
export default async function RecommendationsPage({ searchParams }: PageProps<"/recommendations">) {
  await requireUser(MANAGERS);
  const t = await getT();
  const { status = "pending" } = (await searchParams) as { status?: string };
  const branch = await currentBranch();
  const items = status === "results" ? [] : await getAsUser<Recommendation[]>(`/recommendations${query({ branch_id: branch, status: status === "decided" ? ["approved", "rejected", "completed", "expired"] : status })}`);
  const effects = status === "results" ? await getAsUser<Effect[]>(`/recommendations/effectiveness${query({ branch_id: branch })}`) : [];
  return (
    <>
      <PageHeader title={t("Selling strategies")} description={t("Made every night from expiry dates and forecasts: how to sell stock before it expires. Most costly problems first.")}
        actions={<ButtonLink href="/forecasts?view=at_risk" variant="secondary">{t("Stock at risk")}</ButtonLink>} />
      <Tabs active={`/recommendations?status=${status}`} items={[
        { href: "/recommendations?status=pending", label: t("To review") }, { href: "/recommendations?status=approved", label: t("Running") },
        { href: "/recommendations?status=decided", label: t("History") }, { href: "/recommendations?status=results", label: t("What works best") },
      ]} />
      {status === "results" ? (
        <Card padded={false}>
          <DataTable empty={t("No finished strategies yet.")} rows={effects} columns={[
            { key: "category_name", label: t("Category") },
            { key: "type", label: t("Strategy"), render: (e) => t(STRATEGY[e.type] ?? words(e.type)) },
            { key: "approved", label: t("Used"), align: "right" },
            { key: "completed", label: t("Finished"), align: "right" },
            { key: "units_sold", label: t("Units sold"), align: "right" },
            { key: "loss_avoided", label: t("Loss avoided"), align: "right", render: (e) => money(e.loss_avoided) },
          ]} />
        </Card>
      ) : items.length === 0 ? <EmptyState text={t("Nothing here. Recommendations appear when stock is at risk of expiring unsold.")} /> : (
        <div className="space-y-3">
          {items.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 max-w-3xl space-y-2">
                  <p className="flex flex-wrap items-center gap-2">
                    <Badge tone="violet">{t(STRATEGY[r.type] ?? words(r.type))}{r.discount_pct ? ` ${r.discount_pct}%` : ""}</Badge>
                    <Link href={r.batch_id ? `/batches/${r.batch_id}` : `/products/${r.product_id}`} className="font-semibold text-brand-800 hover:underline">{r.product_name}</Link>
                    <span className="text-sm text-slate-500">{r.category_name} · {r.branch_name}</span>
                    {r.status !== "pending" && <Badge tone={r.status === "approved" || r.status === "completed" ? "green" : "grey"}>{t(words(r.status))}</Badge>}
                  </p>
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
                    <div><dt className="text-slate-500">{t("Days left")}</dt><dd className="font-medium">{r.days_left ?? "-"}{r.expiry_date && ` (${date(r.expiry_date)})`}</dd></div>
                    <div><dt className="text-slate-500">{t("Units at risk")}</dt><dd className="font-medium">{r.quantity_at_risk}</dd></div>
                    <div><dt className="text-slate-500">{t("Value at risk")}</dt><dd className="font-medium">{money(r.value_at_risk)}</dd></div>
                    <div><dt className="text-slate-500">{t("Expected loss avoided")}</dt><dd className="font-medium text-green-700">{money(r.expected_loss_avoided)}</dd></div>
                    {r.discount_pct && <div><dt className="text-slate-500">{t("New price")}</dt><dd className={r.below_cost ? "font-medium text-red-700" : "font-medium"}>{money(r.discounted_price)} <span className="text-xs text-slate-500">({t("cost")} {money(r.cost_price)})</span></dd></div>}
                    <div><dt className="text-slate-500">{t("Expected units sold")}</dt><dd className="font-medium">{r.expected_units_sold}</dd></div>
                    {r.locations && <div><dt className="text-slate-500">{t("Location")}</dt><dd className="font-mono text-xs">{r.locations}</dd></div>}
                    {r.target_cell_code && <div><dt className="text-slate-500">{t("Move to")}</dt><dd className="font-mono">{r.target_cell_code}</dd></div>}
                    {r.bundle_product_name && <div><dt className="text-slate-500">{t("Bundle with")}</dt><dd>{r.bundle_product_name}</dd></div>}
                    {r.target_branch_name && <div><dt className="text-slate-500">{t("Transfer to")}</dt><dd>{r.target_branch_name}</dd></div>}
                  </dl>
                  <p className="text-sm text-slate-700">{r.reason}</p>
                  {r.decided_at && <p className="text-xs text-slate-500">{t("Decided by {name}, {when}", { name: r.decided_by_name ?? "-", when: dateTime(r.decided_at) })}{r.decision_note ? `: ${r.decision_note}` : ""}{r.start_date && ` · ${date(r.start_date)} → ${date(r.end_date)}`}</p>}
                  {r.outcome_units_sold !== null && <p className="text-sm font-medium text-green-800">{t("Result: {units} units sold, {value} loss avoided.", { units: r.outcome_units_sold, value: money(r.outcome_loss_avoided) })}</p>}
                </div>
                {r.status === "pending" && <Decide recommendation={r} />}
                {r.status === "approved" && ["return_to_supplier", "donate", "dispose"].includes(r.type) && r.batch_id && (
                  <ButtonLink href={`/losses/new?batch=${r.batch_id}&type=${r.type === "return_to_supplier" ? "supplier_return" : "disposal"}&recommendation=${r.id}`} size="sm">{t("Record it")}</ButtonLink>
                )}
                {r.status === "approved" && r.type === "transfer_branch" && r.batch_id && <ButtonLink href={`/stock/transfer?batch=${r.batch_id}`} size="sm">{t("Transfer now")}</ButtonLink>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
