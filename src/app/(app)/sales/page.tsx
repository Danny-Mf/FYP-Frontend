import Link from "next/link";
import { Badge, ButtonLink, Card, DataTable, Filters, FilterField, INPUT, PageHeader, Pager } from "@/components/ui";
import { dateTime, money, words } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, MANAGERS, query, requireUser, SALES_STAFF } from "@/lib/session";

type Row = { id: number; sold_at: string; cashier_name: string; status: string; total: number; payment_method: string; item_count: number };
const SIZE = 50;

export default async function SalesPage({ searchParams }: PageProps<"/sales">) {
  const user = await requireUser(SALES_STAFF);
  const t = await getT();
  const params = (await searchParams) as Record<string, string | undefined>;
  const page = Math.max(1, Number(params.page) || 1);
  const branch = await currentBranch();
  const result = await getAsUser<{ items: Row[]; total: number }>(`/sales${query({
    branch_id: branch, date_from: params.from, date_to: params.to, status: params.status, sale_id: params.id, page, page_size: SIZE,
  })}`);
  const manager = MANAGERS.includes(user.role);
  return (
    <>
      <PageHeader title={t("Sales")} description={user.role === "cashier" ? t("Your sales. Open one to print its receipt, record a return or ask for a void.") : t("All sales. Open one for its receipt, returns or voids.")}
        actions={<>{manager && <ButtonLink href="/sales/shifts" variant="secondary">{t("Shifts")}</ButtonLink>}<ButtonLink href="/pos">{t("Point of sale")}</ButtonLink></>} />
      <Filters submit={t("Search")} reset={t("Clear")}>
        <FilterField label={t("Sale number")}><input name="id" type="number" min={1} defaultValue={params.id} className={INPUT} /></FilterField>
        <FilterField label={t("From")}><input name="from" type="date" defaultValue={params.from} className={INPUT} /></FilterField>
        <FilterField label={t("To")}><input name="to" type="date" defaultValue={params.to} className={INPUT} /></FilterField>
        <FilterField label={t("Status")}>
          <select name="status" defaultValue={params.status ?? ""} className={INPUT}>
            <option value="">{t("All")}</option><option value="completed">{t("Completed")}</option>
            <option value="void_pending">{t("Void waiting")}</option><option value="voided">{t("Voided")}</option>
          </select>
        </FilterField>
      </Filters>
      <Card padded={false}>
        <DataTable empty={t("No sales match.")} rows={result.items} columns={[
          { key: "id", label: t("Sale"), render: (s) => <Link className="font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/sales/${s.id}`}>#{s.id}</Link> },
          { key: "sold_at", label: t("When"), render: (s) => dateTime(s.sold_at) },
          { key: "cashier_name", label: t("Cashier") },
          { key: "item_count", label: t("Items"), align: "right" },
          { key: "payment_method", label: t("Paid by"), render: (s) => t(words(s.payment_method)) },
          { key: "total", label: t("Total"), align: "right", render: (s) => money(s.total) },
          { key: "status", label: t("Status"), render: (s) => <Badge tone={s.status === "completed" ? "green" : s.status === "voided" ? "grey" : "amber"}>{t(words(s.status))}</Badge> },
        ]} />
      </Card>
      <Pager page={page} total={result.total} size={SIZE} params={params} t={t} />
    </>
  );
}
