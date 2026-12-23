import { Card, DataTable, Filters, FilterField, INPUT, PageHeader } from "@/components/ui";
import { dateTime, money } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, MANAGERS, query, requireUser } from "@/lib/session";

type Shift = { id: number; cashier_name: string; opened_at: string; closed_at: string | null; opening_float: number; counted_cash: number | null; sales_count: number; voided_count: number; total: number; by_method: Record<string, number>; refunds: number; expected_cash: number; cash_difference: number | null };

/** End-of-shift summaries per cashier (FR-49). */
export default async function ShiftsPage({ searchParams }: PageProps<"/sales/shifts">) {
  await requireUser(MANAGERS);
  const t = await getT();
  const { day } = (await searchParams) as { day?: string };
  const branch = await currentBranch();
  const shifts = await getAsUser<Shift[]>(`/pos/shifts${query({ branch_id: branch, day })}`);
  return (
    <>
      <PageHeader title={t("Shifts")} description={t("Each cashier's sales count, totals per payment method and cash difference.")} />
      <Filters submit={t("Show")} reset={t("Clear")}>
        <FilterField label={t("Day")}><input type="date" name="day" defaultValue={day} className={INPUT} /></FilterField>
      </Filters>
      <Card padded={false}>
        <DataTable empty={t("No shifts.")} rows={shifts} columns={[
          { key: "cashier_name", label: t("Cashier"), render: (s) => <span className="font-medium">{s.cashier_name}</span> },
          { key: "opened_at", label: t("Shift"), render: (s) => <span className="text-xs">{dateTime(s.opened_at)} → {s.closed_at ? dateTime(s.closed_at) : t("open")}</span> },
          { key: "sales_count", label: t("Sales"), align: "right", render: (s) => <>{s.sales_count}{s.voided_count > 0 && <p className="text-xs text-slate-500">{t("{n} voided", { n: s.voided_count })}</p>}</> },
          { key: "by_method", label: t("By method"), render: (s) => <span className="text-xs">{Object.entries(s.by_method).map(([m, v]) => `${m}: ${v.toLocaleString("en-US")}`).join(" · ") || "-"}</span> },
          { key: "total", label: t("Total"), align: "right", render: (s) => money(s.total) },
          { key: "expected_cash", label: t("Expected cash"), align: "right", render: (s) => money(s.expected_cash) },
          { key: "cash_difference", label: t("Difference"), align: "right", render: (s) => s.cash_difference === null ? "-" : <span className={s.cash_difference !== 0 ? "font-semibold text-red-700" : ""}>{money(s.cash_difference)}</span> },
        ]} />
      </Card>
    </>
  );
}
