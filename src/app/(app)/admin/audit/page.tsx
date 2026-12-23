import { type AuditRow, AuditTable } from "@/components/audit-table";
import { Filters, FilterField, INPUT, PageHeader, Pager } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { getAsUser, query, requireUser } from "@/lib/session";

export default async function PlatformAuditPage({ searchParams }: PageProps<"/admin/audit">) {
  await requireUser(["system_admin"]);
  const t = await getT();
  const params = (await searchParams) as Record<string, string | undefined>;
  const page = Math.max(1, Number(params.page) || 1);
  const result = await getAsUser<{ items: AuditRow[]; total: number }>(`/platform/audit${query({ organisation_id: params.shop, action: params.action, date_from: params.from, date_to: params.to, page })}`);
  return (
    <>
      <PageHeader title={t("Audit log")} description={t("Every shop's audit log, read-only.")} />
      <Filters submit={t("Search")} reset={t("Clear")}>
        <FilterField label={t("Shop number")}><input name="shop" type="number" min={1} defaultValue={params.shop} className={INPUT} /></FilterField>
        <FilterField label={t("Action contains")}><input name="action" defaultValue={params.action} className={INPUT} /></FilterField>
        <FilterField label={t("From")}><input type="date" name="from" defaultValue={params.from} className={INPUT} /></FilterField>
        <FilterField label={t("To")}><input type="date" name="to" defaultValue={params.to} className={INPUT} /></FilterField>
      </Filters>
      <AuditTable rows={result.items} t={t} />
      <Pager page={page} total={result.total} size={100} params={params} t={t} />
    </>
  );
}
