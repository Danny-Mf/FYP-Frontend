import Link from "next/link";
import { FileBarChart } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { getAsUser, requireUser, STOCK_STAFF } from "@/lib/session";

type Info = { key: string; title: string; description: string; uses_dates: boolean };

/** Every report for any date range, exportable to PDF and Excel (FR-91, FR-92). */
export default async function ReportsPage() {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const reports = await getAsUser<Info[]>("/reports");
  return (
    <>
      <PageHeader title={t("Reports")} description={t("Choose a report, a date range and a branch. Every report can be printed or exported to PDF and Excel.")} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {reports.map((r) => (
          <Link key={r.key} href={`/reports/${r.key}`} className="group flex gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand-600 hover:shadow-md">
            <FileBarChart className="mt-0.5 size-5 shrink-0 text-brand-700" />
            <span>
              <span className="block font-semibold text-slate-900 group-hover:text-brand-800">{t(r.title)}</span>
              <span className="block text-sm text-slate-600">{t(r.description)}</span>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
