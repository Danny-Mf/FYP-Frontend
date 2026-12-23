import { PrintButton } from "@/components/print-button";
import { Filters, FilterField, INPUT, PageHeader } from "@/components/ui";
import { barcodeSvg } from "@/lib/barcode";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, query, requireUser, STOCK_STAFF } from "@/lib/session";

type Zone = { id: number; name: string; code: string; rows: { id: number; code: string; cells: { id: number; code: string }[] }[] };

/** Location labels with a QR code for every row and cell (FR-12, FR-40). */
export default async function LabelsPage({ searchParams }: PageProps<"/layout/labels">) {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const { zone: zoneFilter } = (await searchParams) as { zone?: string };
  const branch = await currentBranch();
  const zones = await getAsUser<Zone[]>(`/layout/grid${query({ branch_id: branch })}`);
  const shown = zones.filter((z) => !zoneFilter || String(z.id) === zoneFilter);
  return (
    <>
      <PageHeader title={t("Location labels")} description={t("Print and stick these on the shelves. Scanning a cell's code opens what it should hold.")}
        actions={<PrintButton />} />
      <Filters submit={t("Show")}>
        <FilterField label={t("Zone")}>
          <select name="zone" defaultValue={zoneFilter ?? ""} className={INPUT}>
            <option value="">{t("All zones")}</option>
            {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
          </select>
        </FilterField>
      </Filters>
      {shown.map((zone) => (
        <section key={zone.id} className="space-y-3 break-inside-avoid">
          <h2 className="font-semibold">{zone.name}</h2>
          {zone.rows.map((row) => (
            <div key={row.id} className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6 print:grid-cols-5">
              <Label code={row.code} title={t("Row")} />
              {row.cells.map((cell) => <Label key={cell.id} code={cell.code} title={t("Cell")} />)}
            </div>
          ))}
        </section>
      ))}
    </>
  );
}

function Label({ code, title }: { code: string; title: string }) {
  return (
    <div className="flex break-inside-avoid items-center gap-2 rounded-lg border-2 border-slate-800 bg-white p-2">
      <div className="size-16 shrink-0 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: barcodeSvg(code, "qrcode") }} />
      <div className="min-w-0">
        <p className="text-[10px] uppercase text-slate-500">{title}</p>
        <p className="font-mono text-sm font-bold">{code}</p>
      </div>
    </div>
  );
}
