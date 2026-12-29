import Link from "next/link";
import { JsonForm } from "@/components/json-form";
import { Badge, Card, DataTable, Notice, PageHeader } from "@/components/ui";
import { dateTime, money, words } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, getBranches, query, requireUser, STOCK_STAFF } from "@/lib/session";
import type { Category } from "@/lib/types";

export type Count = { id: number; branch_id: number; scope: string; scope_label: string; status: string; started_by_name: string; created_at: string; decided_at: string | null; decision_note: string | null; lines_total: number; lines_counted: number; variance_units: number; variance_value: number };

/** Stock counts by zone, row or category (FR-60, UC-06). */
export default async function CountsPage() {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const branch = await currentBranch();
  const multi = !branch && (await getBranches()).filter((b) => b.is_active).length > 1;
  const [counts, zones, categories] = await Promise.all([
    getAsUser<Count[]>(`/counts${query({ branch_id: branch })}`),
    multi ? Promise.resolve([]) : getAsUser<{ id: number; name: string; code: string }[]>(`/layout/zones${query({ branch_id: branch })}`),
    getAsUser<Category[]>("/categories"),
  ]);
  const grid = multi ? [] : await getAsUser<{ id: number; rows: { id: number; code: string }[] }[]>(`/layout/grid${query({ branch_id: branch })}`);
  const rows = grid.flatMap((z) => z.rows);
  const tone = (s: string) => (s === "approved" ? "green" : s === "rejected" ? "grey" : s === "submitted" ? "amber" : "blue");
  return (
    <>
      <PageHeader title={t("Stock counts")} description={t("Count part of the store, compare with the system, and post the differences after a manager approves them.")} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card padded={false} className="lg:col-span-2">
          <DataTable empty={t("No counts yet.")} rows={counts} columns={[
            { key: "id", label: t("Count"), render: (c) => <Link className="font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/counts/${c.id}`}>#{c.id} {c.scope_label}</Link> },
            { key: "created_at", label: t("Started"), render: (c) => <>{dateTime(c.created_at)}<p className="text-xs text-slate-500">{c.started_by_name}</p></> },
            { key: "progress", label: t("Counted"), align: "right", render: (c) => `${c.lines_counted}/${c.lines_total}` },
            { key: "variance_value", label: t("Variance"), align: "right", render: (c) => <>{c.variance_units} {t("units")}<p className="text-xs">{money(c.variance_value)}</p></> },
            { key: "status", label: t("Status"), render: (c) => <Badge tone={tone(c.status)}>{t(words(c.status))}</Badge> },
          ]} />
        </Card>
        <Card title={t("Start a count")}>
          {multi ? <Notice>{t("Choose a branch in the top bar first.")}</Notice> : (
            <JsonForm method="POST" path="/counts" extra={{ branch_id: branch }} submitLabel={t("Start count")} redirectTo="/counts/{id}" fields={[
              { name: "scope", label: t("Count"), type: "select", defaultValue: "zone",
                options: [{ value: "zone", label: t("One zone") }, { value: "row", label: t("One row") }, { value: "category", label: t("One category") }, { value: "branch", label: t("The whole branch") }] },
              { name: "zone_id", label: t("Zone"), type: "select", numeric: true, nullable: true, options: zones.map((z) => ({ value: z.id, label: z.name })), defaultValue: zones[0]?.id, showWhen: { field: "scope", equals: "zone" } },
              { name: "row_id", label: t("Row"), type: "select", numeric: true, nullable: true, options: rows.map((r) => ({ value: r.id, label: r.code })), defaultValue: rows[0]?.id, showWhen: { field: "scope", equals: "row" } },
              { name: "category_id", label: t("Category"), type: "select", numeric: true, nullable: true, options: categories.map((c) => ({ value: c.id, label: c.name })), defaultValue: categories[0]?.id, showWhen: { field: "scope", equals: "category" } },
            ]} />
          )}
        </Card>
      </div>
    </>
  );
}
