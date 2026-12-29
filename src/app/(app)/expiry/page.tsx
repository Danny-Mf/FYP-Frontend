import Link from "next/link";
import { ButtonLink, Card, DataTable, DaysLeft, PageHeader, StatTile, StatusBadge, Tabs } from "@/components/ui";
import { date, money } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, query, requireUser, STOCK_STAFF } from "@/lib/session";

type Line = { batch_id: number; product_id: number; product_code: string; product_name: string; status: string; expiry_date: string; days_left: number; quantity: number; cost_price: number; value_at_cost: number; locations: string; removal_confirmed: boolean };
type Summary = { near_expiry: number; critical: number; expired: number; value_near_expiry: number; value_critical: number; value_expired: number };

/** Near-expiry, critical and expired batches with location, days left and value (FR-53). */
export default async function ExpiryPage({ searchParams }: PageProps<"/expiry">) {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const { status } = (await searchParams) as { status?: string };
  const branch = await currentBranch();
  const [lines, summary] = await Promise.all([
    getAsUser<Line[]>(`/expiry${query({ branch_id: branch, status })}`),
    getAsUser<Summary>(`/expiry/summary${query({ branch_id: branch })}`),
  ]);
  const active = status ? `/expiry?status=${status}` : "/expiry";
  return (
    <>
      <PageHeader title={t("Expiry")} description={t("Checked every morning at 06:00 and whenever this page opens. Alert windows come from each category, or the shop default.")}
        actions={<ButtonLink href="/expiry/shelf-check">{t("Shelf check list")}</ButtonLink>} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label={t("Expired")} value={summary.expired} hint={money(summary.value_expired)} tone={summary.expired ? "red" : "green"} href="/expiry?status=expired" />
        <StatTile label={t("Critical (7 days or fewer)")} value={summary.critical} hint={money(summary.value_critical)} tone={summary.critical ? "red" : "green"} href="/expiry?status=critical" />
        <StatTile label={t("Near expiry")} value={summary.near_expiry} hint={money(summary.value_near_expiry)} tone={summary.near_expiry ? "amber" : "green"} href="/expiry?status=near_expiry" />
      </div>
      <Tabs active={active} items={[
        { href: "/expiry", label: t("All") }, { href: "/expiry?status=expired", label: t("Expired") },
        { href: "/expiry?status=critical", label: t("Critical") }, { href: "/expiry?status=near_expiry", label: t("Near expiry") },
      ]} />
      <Card padded={false}>
        <DataTable empty={t("No batches in this list.")} rows={lines} columns={[
          { key: "product_name", label: t("Product"), render: (l) => <><Link className="font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/batches/${l.batch_id}`}>{l.product_name}</Link><p className="text-xs text-slate-500">#{l.batch_id}</p></> },
          { key: "status", label: t("Status"), render: (l) => <StatusBadge status={l.status} t={t} /> },
          { key: "expiry_date", label: t("Expiry"), render: (l) => date(l.expiry_date) },
          { key: "days_left", label: t("Days left"), render: (l) => <DaysLeft days={l.days_left} t={t} /> },
          { key: "locations", label: t("Location (row/cell)"), className: "font-mono text-xs" },
          { key: "quantity", label: t("Units"), align: "right" },
          { key: "value_at_cost", label: t("Value at cost"), align: "right", render: (l) => money(l.value_at_cost) },
        ]} />
      </Card>
    </>
  );
}
