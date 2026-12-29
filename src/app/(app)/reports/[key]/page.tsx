import Link from "next/link";
import { Download } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import { buttonClass, Card, Filters, FilterField, INPUT, PageHeader } from "@/components/ui";
import { date, dateTime, money, number, todayIso, addDaysIso } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, query, requireUser, STOCK_STAFF } from "@/lib/session";

type Column = { key: string; label: string; type: "text" | "int" | "money" | "date" | "pct" | "number" };
type Report = { key: string; title: string; description: string; date_from: string | null; date_to: string | null; columns: Column[]; rows: Record<string, unknown>[]; totals: Record<string, number> | null; generated_at: string };

function cell(value: unknown, type: Column["type"]) {
  if (value === null || value === undefined || value === "") return "-";
  if (type === "money") return money(Number(value));
  if (type === "int") return number(Number(value));
  if (type === "number") return number(Number(value), 2);
  if (type === "pct") return `${value}%`;
  if (type === "date") return date(String(value));
  return String(value);
}

export default async function ReportPage({ params, searchParams }: PageProps<"/reports/[key]">) {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const { key } = await params;
  const search = (await searchParams) as { from?: string; to?: string };
  const to = search.to ?? todayIso();
  const from = search.from ?? addDaysIso(to, -29);
  const branch = await currentBranch();
  const filters = { date_from: from, date_to: to, branch_id: branch };
  const report = await getAsUser<Report>(`/reports/${encodeURIComponent(key)}${query(filters)}`);
  const download = (format: string) => `/api/download${query({ path: `/reports/${key}/export`, format, ...filters })}`;
  const numeric = (c: Column) => ["money", "int", "number", "pct"].includes(c.type);
  return (
    <>
      <PageHeader title={t(report.title)} description={<><Link href="/reports" className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">← {t("All reports")}</Link> · {t(report.description)}</>}
        actions={<>
          <a href={download("xlsx")} className={buttonClass("secondary")}><Download className="size-4" />Excel</a>
          <a href={download("pdf")} className={buttonClass("secondary")}><Download className="size-4" />PDF</a>
          <PrintButton />
        </>} />
      {report.date_from && (
        <Filters submit={t("Show")}>
          <FilterField label={t("From")}><input type="date" name="from" defaultValue={from} className={INPUT} /></FilterField>
          <FilterField label={t("To")}><input type="date" name="to" defaultValue={to} className={INPUT} /></FilterField>
        </Filters>
      )}
      <p className="text-sm text-slate-600">
        {report.date_from ? t("{from} to {to}", { from: date(report.date_from), to: date(report.date_to) }) : t("As of {when}", { when: dateTime(report.generated_at) })}
        {" · "}{t("{n} rows", { n: report.rows.length })}
      </p>
      <Card padded={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                {report.columns.map((c) => <th key={c.key} scope="col" className={`whitespace-nowrap px-3 py-2.5 font-medium ${numeric(c) ? "text-right" : ""}`}>{t(c.label)}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.rows.length === 0 && <tr><td colSpan={report.columns.length} className="px-3 py-8 text-center text-slate-500">{t("No data for this period.")}</td></tr>}
              {report.rows.map((row, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  {report.columns.map((c) => <td key={c.key} className={`px-3 py-2 ${numeric(c) ? "text-right tabular-nums" : ""}`}>{cell(row[c.key], c.type)}</td>)}
                </tr>
              ))}
            </tbody>
            {report.totals && report.rows.length > 0 && (
              <tfoot className="border-t-2 border-slate-300 font-semibold">
                <tr>
                  {report.columns.map((c, i) => <td key={c.key} className={`px-3 py-2 ${numeric(c) ? "text-right tabular-nums" : ""}`}>{i === 0 ? t("Total") : c.key in report.totals! ? cell(report.totals![c.key], c.type) : ""}</td>)}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Card>
    </>
  );
}
