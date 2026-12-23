import { PrintButton } from "@/components/print-button";
import { Filters, FilterField, INPUT, PageHeader } from "@/components/ui";
import { productBarcode } from "@/lib/barcode";
import { money } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, query, requireUser, STOCK_STAFF } from "@/lib/session";
import type { Page, Product } from "@/lib/types";

/** Shelf price labels with barcodes (FR-17, FR-34). */
export default async function ProductLabelsPage({ searchParams }: PageProps<"/products/labels">) {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const params = (await searchParams) as { q?: string; category_id?: string; ids?: string; copies?: string };
  const copies = Math.min(50, Math.max(1, Number(params.copies) || 1));
  const result = await getAsUser<Page<Product>>(`/products${query({ q: params.q, category_id: params.category_id, page_size: 500 })}`);
  const wanted = params.ids?.split(",").map(Number);
  const products = wanted ? result.items.filter((p) => wanted.includes(p.id)) : result.items;
  return (
    <>
      <PageHeader title={t("Price labels")} description={t("Shelf labels with the price and barcode. Shop SKUs print as EAN-13 barcodes the till can scan.")} actions={<PrintButton />} />
      <Filters submit={t("Show")}>
        <FilterField label={t("Search")}><input name="q" defaultValue={params.q} className={INPUT} /></FilterField>
        <FilterField label={t("Copies of each")}><input name="copies" type="number" min={1} max={50} defaultValue={copies} className={INPUT} /></FilterField>
        {params.ids && <input type="hidden" name="ids" value={params.ids} />}
      </Filters>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-3">
        {products.flatMap((p) => Array.from({ length: copies }, (_, i) => (
          <div key={`${p.id}-${i}`} className="break-inside-avoid space-y-1 rounded-lg border-2 border-slate-800 bg-white p-3 text-center">
            <p className="line-clamp-2 text-sm font-semibold leading-tight">{p.name}</p>
            <p className="text-2xl font-bold">{money(p.selling_price)}</p>
            <p className="text-[10px] text-slate-500">{p.vat_applicable ? t("VAT included") : ""} {p.pack_size ?? ""}</p>
            <div className="mx-auto max-w-40 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: productBarcode(p.code) }} />
          </div>
        )))}
      </div>
    </>
  );
}
