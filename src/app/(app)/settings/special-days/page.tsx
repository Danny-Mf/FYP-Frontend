import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { JsonForm } from "@/components/json-form";
import { Card, DataTable, PageHeader } from "@/components/ui";
import { date } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, MANAGERS, requireUser } from "@/lib/session";

/** Holidays and salary days that forecasts take into account (FR-68). */
export default async function SpecialDaysPage() {
  await requireUser(MANAGERS);
  const t = await getT();
  const days = await getAsUser<{ id: number; day: string; name: string }[]>("/special-days");
  return (
    <>
      <PageHeader title={t("Special days")} description={<><Link href="/settings" className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">← {t("Shop settings")}</Link> · {t("Holidays such as Umuganura or Christmas, and month-end salary days. Forecasts expect different sales on them.")}</>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card padded={false} className="lg:col-span-2">
          <DataTable empty={t("No special days yet.")} rows={days} columns={[
            { key: "day", label: t("Date"), render: (d) => date(d.day) },
            { key: "name", label: t("Name") },
            { key: "x", label: "", align: "right", render: (d) => <ActionButton method="DELETE" path={`/special-days/${d.id}`} label={t("Remove")} variant="ghost" confirm={t("Remove {name}?", { name: d.name })} /> },
          ]} />
        </Card>
        <Card title={t("Add a special day")}>
          <JsonForm method="POST" path="/special-days" submitLabel={t("Add")} resetOnSuccess fields={[
            { name: "day", label: t("Date"), type: "date", required: true },
            { name: "name", label: t("Name"), required: true, placeholder: "Umuganura" },
          ]} />
        </Card>
      </div>
    </>
  );
}
