import Link from "next/link";
import { ForecastChart } from "@/components/charts";
import { Badge, Card, DataTable, DetailList, Filters, FilterField, INPUT, PageHeader } from "@/components/ui";
import { date, number } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, MANAGERS, query, requireUser } from "@/lib/session";
import { CONFIDENCE } from "../page";

type Chart = { product_id: number; product_name: string; branch_id: number; model: string; mape: number | null; confidence: string; points: { day: string; actual: number | null; forecast: number | null; backtest: number | null }[]; weekly: { week_start: string; quantity: number }[] };

/** Actual against forecast sales for one product, with accuracy (FR-66, FR-67). */
export default async function ForecastPage({ params, searchParams }: PageProps<"/forecasts/[id]">) {
  await requireUser(MANAGERS);
  const t = await getT();
  const { id } = await params;
  const { days = "56" } = (await searchParams) as { days?: string };
  const branch = await currentBranch();
  const chart = await getAsUser<Chart>(`/forecasts/${Number(id)}${query({ branch_id: branch, days_back: days })}`);
  const [tone, label] = CONFIDENCE[chart.confidence];
  return (
    <>
      <PageHeader title={t("Forecast: {name}", { name: chart.product_name })} description={<Link href="/forecasts" className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">← {t("All forecasts")}</Link>} />
      <Card>
        <DetailList items={[
          [t("Model"), t(chart.model)],
          [t("Accuracy over the last 4 weeks (MAPE)"), chart.mape === null ? t("Not enough sales to measure") : `${number(chart.mape, 1)}%`],
          [t("Confidence"), <Badge key="c" tone={tone}>{t(label)}</Badge>],
        ]} />
      </Card>
      <Filters submit={t("Show")}>
        <FilterField label={t("History shown")}>
          <select name="days" defaultValue={days} className={INPUT}>
            <option value="28">{t("4 weeks")}</option><option value="56">{t("8 weeks")}</option><option value="91">{t("13 weeks")}</option><option value="182">{t("26 weeks")}</option>
          </select>
        </FilterField>
      </Filters>
      <Card title={t("Units sold per day: actual and forecast")}>
        <ForecastChart points={chart.points} />
      </Card>
      <Card title={t("Weekly forecast")} padded={false}>
        <DataTable empty={t("No forecast yet.")} rows={chart.weekly} columns={[
          { key: "week_start", label: t("Week starting"), render: (w) => date(w.week_start) },
          { key: "quantity", label: t("Units"), align: "right", render: (w) => number(w.quantity, 1) },
        ]} />
      </Card>
    </>
  );
}
