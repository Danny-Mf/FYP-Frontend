import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { JsonForm } from "@/components/json-form";
import { Badge, ButtonLink, Card, cx, EmptyState, Notice, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { CellFinder } from "./cell-finder";
import { currentBranch, getAsUser, getBranches, query, requireUser, STOCK_STAFF } from "@/lib/session";

type Cell = { id: number; code: string; number: number; capacity: number | null; is_prime: boolean; is_active: boolean; quantity: number; worst_status: string | null };
type Row = { id: number; number: number; code: string; description: string | null; is_active: boolean; cells: Cell[] };
type Zone = { id: number; branch_id: number; name: string; code: string; storage_type: string; is_sales_floor: boolean; is_active: boolean; rows: Row[] };

// Status colours with a letter, so colour is never the only signal (NFR-15).
const CELL_STYLE: Record<string, [string, string]> = {
  expired: ["bg-slate-500 text-white", "X"],
  critical: ["bg-red-600 text-white", "C"],
  near_expiry: ["bg-amber-400 text-slate-900", "N"],
  safe: ["bg-green-600 text-white", "S"],
  no_expiry: ["bg-blue-600 text-white", "O"],
};

export default async function LayoutPage() {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const branch = await currentBranch();
  const branches = await getBranches();
  if (!branch && branches.filter((b) => b.is_active).length > 1) {
    return (
      <>
        <PageHeader title={t("Store layout")} />
        <Notice>{t("Choose a branch in the top bar to see its layout.")}</Notice>
      </>
    );
  }
  const zones = await getAsUser<Zone[]>(`/layout/grid${query({ branch_id: branch })}`);
  const storage = { ambient: t("Ambient"), chilled: t("Chilled"), frozen: t("Frozen") } as Record<string, string>;
  return (
    <>
      <PageHeader
        title={t("Store layout")}
        description={t("Zones, rows and cells, coloured by the worst expiry status of the stock they hold. Select a cell to see what it holds.")}
        actions={<><CellFinder branchId={branch} /><ButtonLink href={`/layout/labels${query({ branch_id: branch })}`} variant="secondary">{t("Print location labels")}</ButtonLink></>}
      />
      <Card>
        <ul className="flex flex-wrap gap-4 text-sm" aria-label={t("Legend")}>
          {Object.entries({ expired: t("Expired"), critical: t("Critical"), near_expiry: t("Near expiry"), safe: t("Safe"), no_expiry: t("No expiry") }).map(([key, label]) => (
            <li key={key} className="flex items-center gap-2">
              <span className={cx("grid size-6 place-items-center rounded text-xs font-bold", CELL_STYLE[key][0])} aria-hidden>{CELL_STYLE[key][1]}</span>{label}
            </li>
          ))}
          <li className="flex items-center gap-2"><span className="size-6 rounded border border-dashed border-slate-300 bg-white" aria-hidden />{t("Empty")}</li>
          <li className="flex items-center gap-2"><span className="size-6 rounded bg-white ring-2 ring-violet-500" aria-hidden />{t("Prime cell (eye level or entrance)")}</li>
        </ul>
      </Card>

      {zones.length === 0 && <EmptyState text={t("No zones yet. Add one below.")} />}
      {zones.map((zone) => (
        <Card key={zone.id}
          title={<span className="flex flex-wrap items-center gap-2">{zone.name} <span className="font-mono text-sm text-slate-500">{zone.code}</span>
            <Badge tone="blue">{storage[zone.storage_type]}</Badge>{zone.is_sales_floor && <Badge tone="green">{t("Shop floor")}</Badge>}{!zone.is_active && <Badge>{t("Inactive")}</Badge>}</span>}
          actions={<ActionButton method="PUT" path={`/layout/zones/${zone.id}/active?is_active=${!zone.is_active}`} label={zone.is_active ? t("Deactivate zone") : t("Reactivate zone")} variant="ghost"
            confirm={zone.is_active ? t("Deactivate this zone? It must hold no stock.") : undefined} />}
        >
          <div className="space-y-4">
            {zone.rows.length === 0 && <p className="text-sm text-slate-500">{t("No rows yet.")}</p>}
            {zone.rows.map((row) => (
              <div key={row.id} className="flex flex-col gap-2 sm:flex-row sm:items-start">
                <div className="w-28 shrink-0">
                  <p className="font-mono font-semibold">{row.code}</p>
                  {row.description && <p className="text-xs text-slate-500">{row.description}</p>}
                  {!row.is_active && <Badge>{t("Inactive")}</Badge>}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {row.cells.map((cell) => {
                    const [style, letter] = cell.worst_status ? CELL_STYLE[cell.worst_status] ?? ["bg-slate-200", "?"] : ["border border-dashed border-slate-300 bg-white text-slate-500", ""];
                    return (
                      <Link key={cell.id} href={`/layout/cells/${cell.id}`}
                        title={`${cell.code}: ${cell.quantity} ${t("units")}${cell.capacity ? ` / ${cell.capacity}` : ""}`}
                        className={cx("flex h-14 w-16 flex-col items-center justify-center rounded-md text-xs transition hover:scale-105", style, cell.is_prime && "ring-2 ring-violet-500 ring-offset-1", !cell.is_active && "opacity-40")}
                      >
                        <span className="font-mono font-semibold">C{String(cell.number).padStart(2, "0")}</span>
                        <span className="tabular-nums">{cell.quantity || ""}{letter && <span className="sr-only"> {letter}</span>}</span>
                        {letter && <span aria-hidden className="text-[10px] font-bold opacity-80">{letter}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
            <details className="no-print rounded-lg bg-slate-50 p-3">
              <summary className="cursor-pointer text-sm font-medium text-brand-800">{t("Add a row to {zone}", { zone: zone.name })}</summary>
              <div className="mt-3 max-w-xl">
                <JsonForm method="POST" path={`/layout/zones/${zone.id}/rows`} submitLabel={t("Add row and cells")} columns={2} resetOnSuccess
                  successMessage={t("Row added. Its cells are numbered automatically.")}
                  fields={[
                    { name: "cells", label: t("Number of cells"), type: "number", required: true, min: 1, max: 200, defaultValue: 10 },
                    { name: "number", label: t("Row number (optional)"), type: "number", min: 1, max: 999, hint: t("Empty: the next number.") },
                    { name: "capacity", label: t("Capacity per cell (optional)"), type: "number", min: 1, hint: t("In units.") },
                    { name: "description", label: t("Description (optional)"), placeholder: t("e.g. Dairy fridge, eye level") },
                  ]} />
              </div>
            </details>
          </div>
        </Card>
      ))}

      <Card title={t("Add a zone")}>
        <div className="max-w-2xl">
          <JsonForm method="POST" path="/layout/zones" extra={{ branch_id: branch }} submitLabel={t("Add zone")} columns={2} resetOnSuccess
            fields={[
              { name: "name", label: t("Name"), required: true, placeholder: t("e.g. Cold room") },
              { name: "code", label: t("Code"), required: true, hint: t("1 to 6 letters or digits, used in cell codes such as CR-R01-C02.") },
              { name: "storage_type", label: t("Storage type"), type: "select", defaultValue: "ambient",
                options: [{ value: "ambient", label: t("Ambient") }, { value: "chilled", label: t("Chilled") }, { value: "frozen", label: t("Frozen") }] },
              { name: "is_sales_floor", label: t("Customers buy from this zone (shop floor)"), type: "checkbox" },
            ]} />
        </div>
      </Card>
    </>
  );
}
