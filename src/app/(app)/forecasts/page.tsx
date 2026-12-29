import Link from "next/link";
import { Badge, ButtonLink, Card, DataTable, PageHeader, Tabs } from "@/components/ui";
import { date, money, number } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, MANAGERS, query, requireUser } from "@/lib/session";

type Row = { product_id: number; product_code: string; product_name: string; category_name: string; is_perishable: boolean; branch_id: number; model: string; history_days: number; mape: number | null; confidence: string; daily_average: number; weekly_forecast: number; stock: number; days_of_stock: number | null; sell_out_date: string | null; slow_moving: boolean; low_stock: boolean };
type Reorder = { product_id: number; product_name: string; stock: number; daily_average: number; lead_time_days: number; supplier_name: string | null; demand_until_next_delivery: number; suggested_quantity: number; capped_for_shelf_life: boolean; reason: string };
type Risk = { batch_id: number; product_id: number; product_name: string; expiry_date: string; days_left: number; quantity: number; expected_sales: number; older_units: number; quantity_at_risk: number; value_at_risk: number };

export const CONFIDENCE: Record<string, ["green" | "amber" | "red" | "grey", string]> = {
  high: ["green", "High"], medium: ["amber", "Medium"], low: ["red", "Low"], not_enough_data: ["grey", "Not enough data"],
};

export default async function ForecastsPage({ searchParams }: PageProps<"/forecasts">) {
  await requireUser(MANAGERS);
  const t = await getT();
  const { flag, view: tab = "products" } = (await searchParams) as { flag?: string; view?: string };
  const branch = await currentBranch();
  const tabs = [
    { href: "/forecasts", label: t("All products") },
    { href: "/forecasts?flag=low_stock", label: t("Low stock") },
    { href: "/forecasts?flag=slow_moving", label: t("Slow-moving") },
    { href: "/forecasts?view=at_risk", label: t("Stock at risk") },
    { href: "/forecasts?view=reorder", label: t("Reorder suggestions") },
  ];
  const active = tab === "at_risk" ? "/forecasts?view=at_risk" : tab === "reorder" ? "/forecasts?view=reorder" : flag ? `/forecasts?flag=${flag}` : "/forecasts";
  return (
    <>
      <PageHeader title={t("Forecasts")}
        description={t("Units each product is expected to sell over the next 4 weeks, updated every night. The model depends on how much sales history a product has (Appendix A).")}
        actions={<ButtonLink href="/settings/special-days" variant="secondary">{t("Special days")}</ButtonLink>} />
      <Tabs active={active} items={tabs} />
      {tab === "at_risk" ? <AtRisk branch={branch} t={t} /> : tab === "reorder" ? <ReorderList branch={branch} t={t} /> : <Products branch={branch} flag={flag} t={t} />}
    </>
  );
}

async function Products({ branch, flag, t }: { branch: number | null; flag?: string; t: Awaited<ReturnType<typeof getT>> }) {
  const rows = await getAsUser<Row[]>(`/forecasts${query({ branch_id: branch, flag })}`);
  return (
    <Card padded={false}>
      <DataTable empty={t("No forecasts yet. They are made every morning at 06:00, or use \"Run today's checks now\" on the dashboard.")} rows={rows} rowKey={(r) => `${r.branch_id}-${r.product_id}`} columns={[
        { key: "product_name", label: t("Product"), render: (r) => <Link className="font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/forecasts/${r.product_id}`}>{r.product_name}</Link> },
        { key: "weekly_forecast", label: t("Next 7 days"), align: "right", render: (r) => number(r.weekly_forecast, 1) },
        { key: "daily_average", label: t("Per day"), align: "right", render: (r) => number(r.daily_average, 1) },
        { key: "stock", label: t("Stock"), align: "right", render: (r) => <>{r.stock}{r.low_stock && <> <Badge tone="amber">{t("Low")}</Badge></>}</> },
        { key: "sell_out_date", label: t("Sold out by"), render: (r) => r.sell_out_date ? <>{date(r.sell_out_date)}<p className="text-xs text-slate-500">{t("{days} days", { days: Math.floor(r.days_of_stock ?? 0) })}</p></> : r.stock ? t("Not selling") : "-" },
        { key: "confidence", label: t("Confidence (MAPE)"), render: (r) => <span className="flex items-center gap-1"><Badge tone={CONFIDENCE[r.confidence][0]}>{t(CONFIDENCE[r.confidence][1])}</Badge><span className="text-xs text-slate-500">{r.mape === null ? "" : `${number(r.mape, 1)}%`}</span></span> },
        { key: "model", label: t("Model"), render: (r) => <span className="text-xs">{t(r.model)}<br /><span className="text-slate-500">{t("{days} days of history", { days: r.history_days })}</span></span> },
        { key: "slow_moving", label: "", render: (r) => r.slow_moving && <Badge tone="violet">{t("Slow-moving")}</Badge> },
      ]} />
    </Card>
  );
}

async function AtRisk({ branch, t }: { branch: number | null; t: Awaited<ReturnType<typeof getT>> }) {
  const rows = await getAsUser<Risk[]>(`/forecasts/at-risk${query({ branch_id: branch })}`);
  return (
    <Card title={t("Units expected to be unsold at expiry")} padded={false}>
      <p className="px-5 pt-3 text-sm text-slate-600">{t("Quantity at risk = units left − (forecast sales until the expiry date − units in batches that expire earlier). Ranked by value.")}</p>
      <DataTable empty={t("No perishable stock is expected to expire unsold.")} rows={rows} columns={[
        { key: "product_name", label: t("Product"), render: (r) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/batches/${r.batch_id}`}>{r.product_name} #{r.batch_id}</Link> },
        { key: "expiry_date", label: t("Expiry"), render: (r) => <>{date(r.expiry_date)}<p className="text-xs text-slate-500">{t("{days} days left", { days: r.days_left })}</p></> },
        { key: "quantity", label: t("Units left"), align: "right" },
        { key: "expected_sales", label: t("Forecast sales to expiry"), align: "right", render: (r) => number(r.expected_sales, 1) },
        { key: "older_units", label: t("Older units first"), align: "right" },
        { key: "quantity_at_risk", label: t("At risk"), align: "right", render: (r) => <b>{r.quantity_at_risk}</b> },
        { key: "value_at_risk", label: t("Value at risk"), align: "right", render: (r) => money(r.value_at_risk) },
      ]} />
    </Card>
  );
}

async function ReorderList({ branch, t }: { branch: number | null; t: Awaited<ReturnType<typeof getT>> }) {
  const rows = await getAsUser<Reorder[]>(`/forecasts/reorder${query({ branch_id: branch })}`);
  return (
    <Card title={t("What to order")} padded={false}>
      <DataTable empty={t("Nothing needs ordering now.")} rows={rows} columns={[
        { key: "product_name", label: t("Product"), render: (r) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/forecasts/${r.product_id}`}>{r.product_name}</Link> },
        { key: "supplier_name", label: t("Supplier"), render: (r) => r.supplier_name ?? "-" },
        { key: "stock", label: t("In stock"), align: "right" },
        { key: "demand_until_next_delivery", label: t("Expected demand"), align: "right", render: (r) => number(r.demand_until_next_delivery, 0) },
        { key: "suggested_quantity", label: t("Order"), align: "right", render: (r) => <><b>{r.suggested_quantity}</b>{r.capped_for_shelf_life && <p><Badge tone="amber">{t("Limited by shelf life")}</Badge></p>}</> },
        { key: "reason", label: t("Why"), render: (r) => <span className="text-xs">{r.reason}</span> },
      ]} />
    </Card>
  );
}
