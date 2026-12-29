"use client";

import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { useT } from "@/components/i18n-provider";
import { CameraScanner } from "@/components/scanner";
import { Badge, buttonClass, Card, cx, INPUT, Notice } from "@/components/ui";
import { callBackend } from "@/lib/backend";
import { addDaysIso, money, todayIso } from "@/lib/format";
import type { CellOption, Product, Supplier } from "@/lib/types";

type Placement = { cell_id: string; quantity: string };
type Line = {
  key: number; product: Product; quantity: string; cost_price: string; selling_price: string;
  expiry_date: string; mfg_date: string; supplier_lot: string; placements: Placement[];
  update_product_price: boolean; confirm_below_cost: boolean; confirm_short_shelf_life: boolean; confirm_over_capacity: boolean;
};
type Issue = { line: number; kind: "error" | "warning" | "advice"; code: string; message: string };

let nextKey = 1;

function newLine(product: Product, cells: CellOption[]): Line {
  const cell = cells.find((c) => c.id === product.default_cell_id) ?? cells.find((c) => c.is_sales_floor) ?? cells[0];
  return {
    key: nextKey++, product, quantity: "", cost_price: product.latest_cost ? String(product.latest_cost) : "",
    selling_price: String(product.selling_price), expiry_date: product.is_perishable ? addDaysIso(todayIso(), 30) : "",
    mfg_date: "", supplier_lot: "", placements: [{ cell_id: cell ? String(cell.id) : "", quantity: "" }],
    update_product_price: false, confirm_below_cost: false, confirm_short_shelf_life: false, confirm_over_capacity: false,
  };
}

export function RestockForm({ branchId, products, cells, suppliers, isManager, startWith }: {
  branchId: number; products: Product[]; cells: CellOption[]; suppliers: Supplier[]; isManager: boolean; startWith?: number;
}) {
  const t = useT();
  const router = useRouter();
  const [supplierId, setSupplierId] = useState("");
  const [note, setNote] = useState("");
  // A "Restock" link from a product page starts with that product.
  const [lines, setLines] = useState<Line[]>(() => {
    const product = products.find((p) => p.id === startWith);
    return product ? [newLine(product, cells)] : [];
  });
  const [search, setSearch] = useState("");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [message, setMessage] = useState<{ tone: "red" | "green" | "amber"; text: React.ReactNode }>();
  const [unknownCode, setUnknownCode] = useState<string>();
  const [pending, start] = useTransition();
  const active = useMemo(() => products.filter((p) => p.is_active), [products]);

  function add(product: Product) {
    setLines((current) => [...current, newLine(product, cells)]);
    setIssues([]);
    setSearch("");
    setUnknownCode(undefined);
  }

  function findByCode(code: string) {
    const value = code.trim();
    if (!value) return;
    const exact = products.find((p) => p.code.toLowerCase() === value.toLowerCase());
    if (exact) return add(exact);
    const byName = active.filter((p) => p.name.toLowerCase().includes(value.toLowerCase()));
    if (byName.length === 1) return add(byName[0]);
    if (byName.length === 0) setUnknownCode(value);
  }

  function update(key: number, change: Partial<Line>) {
    setLines((current) => current.map((l) => (l.key === key ? { ...l, ...change } : l)));
    setIssues([]);
  }

  /** Ticking a confirmation keeps the warnings on screen, so the box stays visible. */
  function confirm(key: number, change: Partial<Line>) {
    setLines((current) => current.map((l) => (l.key === key ? { ...l, ...change } : l)));
  }

  function body(checkOnly: boolean) {
    return {
      branch_id: branchId, supplier_id: supplierId ? Number(supplierId) : null, note_number: note.trim() || null, check_only: checkOnly,
      lines: lines.map((l) => {
        // One cell with no quantity typed: the whole delivery goes there.
        const placements = l.placements.length === 1 && !l.placements[0].quantity
          ? [{ cell_id: Number(l.placements[0].cell_id), quantity: Number(l.quantity) }]
          : l.placements.map((p) => ({ cell_id: Number(p.cell_id), quantity: Number(p.quantity) }));
        return {
          product_id: l.product.id, quantity: Number(l.quantity), cost_price: Number(l.cost_price), selling_price: Number(l.selling_price),
          expiry_date: l.product.is_perishable ? l.expiry_date || null : null, mfg_date: l.mfg_date || null,
          supplier_lot: l.supplier_lot.trim() || null, placements,
          update_product_price: l.update_product_price, confirm_below_cost: l.confirm_below_cost,
          confirm_short_shelf_life: l.confirm_short_shelf_life, confirm_over_capacity: l.confirm_over_capacity,
        };
      }),
    };
  }

  function send(checkOnly: boolean) {
    setMessage(undefined);
    start(async () => {
      const result = await callBackend<{ saved: boolean; issues: Issue[]; delivery_id: number | null; batch_ids: number[] }>("POST", "/restock", body(checkOnly));
      if (!result.ok || !result.data) {
        const fieldProblems = result.errors ? Object.entries(result.errors).map(([k, v]) => `${k}: ${v}`).join("; ") : "";
        setMessage({ tone: "red", text: `${t(result.message ?? "Something went wrong. Please try again.")} ${fieldProblems}` });
        return;
      }
      setIssues(result.data.issues);
      if (result.data.saved) {
        const ids = result.data.batch_ids;
        setMessage({ tone: "green", text: <>{t("Delivery saved: {count} batch(es) created.", { count: ids.length })} {ids.map((id) => <Link key={id} href={`/batches/${id}`} className="mx-1 underline">#{id}</Link>)}</> });
        setLines([]); setNote(""); setIssues([]);
        router.refresh();
      } else if (!result.data.issues.some((i) => i.kind === "error")) {
        setMessage({ tone: "green", text: t("Everything checks out. Read any advice below, then save.") });
      } else {
        setMessage({ tone: "red", text: t("Fix the problems marked below, then check again.") });
      }
    });
  }

  const label = "block text-xs font-medium text-slate-600";
  const total = lines.reduce((sum, l) => sum + Number(l.quantity || 0) * Number(l.cost_price || 0), 0);

  return (
    <div className="space-y-6">
      <Card title={t("Delivery")}>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className={label}>{t("Supplier (optional)")}
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className={cx(INPUT, "mt-1 w-full")}>
              <option value="">{t("None")}</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label className={label}>{t("Delivery note / invoice no. (optional)")}
            <input value={note} onChange={(e) => setNote(e.target.value)} className={cx(INPUT, "mt-1 w-full")} />
          </label>
          <div className="text-sm text-slate-600 sm:text-right">
            <p>{t("Received today, by you.")}</p>
            <p className="text-lg font-semibold text-slate-900">{money(total)}</p>
            <p className="text-xs">{t("Value at cost")}</p>
          </div>
        </div>
      </Card>

      <Card title={t("Add a product")}>
        <form onSubmit={(e) => { e.preventDefault(); findByCode(search); }} className="flex flex-wrap gap-2">
          <input list="restock-products" value={search} onChange={(e) => setSearch(e.target.value)} autoFocus
            placeholder={t("Scan a barcode, or type a name or Product ID")} aria-label={t("Product")} className={cx(INPUT, "min-w-64 flex-1")}
            onInput={(e) => {
              const value = (e.target as HTMLInputElement).value;
              const chosen = active.find((p) => `${p.name} · ${p.code}` === value);
              if (chosen) add(chosen);
            }} />
          <datalist id="restock-products">
            {active.map((p) => <option key={p.id} value={`${p.name} · ${p.code}`} />)}
          </datalist>
          <button type="submit" className={buttonClass("secondary")}>{t("Add")}</button>
          <CameraScanner onCode={findByCode} />
        </form>
        {unknownCode && (
          <div className="mt-3"><Notice tone="amber">
            {t("No product has the code or name \"{code}\".", { code: unknownCode })}{" "}
            <Link className="font-medium underline" href={`/products/new?code=${encodeURIComponent(unknownCode)}&back=restock`}>{t("Add it to the catalogue")}</Link>
          </Notice></div>
        )}
      </Card>

      {lines.map((line, index) => {
        const mine = issues.filter((i) => i.line === index);
        const codes = new Set(mine.map((i) => i.code));
        const placed = line.placements.reduce((s, p) => s + Number(p.quantity || 0), 0);
        return (
          <Card key={line.key}
            title={<span className="flex flex-wrap items-center gap-2">{line.product.name} <span className="font-mono text-xs text-slate-500">{line.product.code}</span>
              {line.product.is_perishable ? <Badge tone="amber">{t("Perishable")}</Badge> : <Badge tone="blue">{t("No expiry")}</Badge>}</span>}
            actions={<button type="button" onClick={() => setLines(lines.filter((l) => l.key !== line.key))} className={buttonClass("ghost", "sm")} aria-label={t("Remove line")}><Trash2 className="size-4" /></button>}
          >
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <label className={label}>{t("Quantity received")} *<input type="number" min={1} required value={line.quantity} onChange={(e) => update(line.key, { quantity: e.target.value })} className={cx(INPUT, "mt-1 w-full")} /></label>
              <label className={label}>{t("Cost per unit (RWF)")} *<input type="number" min={1} value={line.cost_price} onChange={(e) => update(line.key, { cost_price: e.target.value })} className={cx(INPUT, "mt-1 w-full")} /></label>
              <label className={label}>{t("Selling price (RWF)")} *<input type="number" min={1} value={line.selling_price} onChange={(e) => update(line.key, { selling_price: e.target.value })} className={cx(INPUT, "mt-1 w-full")} /></label>
              {line.product.is_perishable && (
                <label className={label}>{t("Expiry date")} *<input type="date" required min={addDaysIso(todayIso(), 1)} value={line.expiry_date} onChange={(e) => update(line.key, { expiry_date: e.target.value })} className={cx(INPUT, "mt-1 w-full")} /></label>
              )}
              <label className={label}>{t("Manufacture date")}<input type="date" max={todayIso()} value={line.mfg_date} onChange={(e) => update(line.key, { mfg_date: e.target.value })} className={cx(INPUT, "mt-1 w-full")} /></label>
              <label className={label}>{t("Supplier lot no.")}<input value={line.supplier_lot} onChange={(e) => update(line.key, { supplier_lot: e.target.value })} className={cx(INPUT, "mt-1 w-full")} /></label>
            </div>
            <fieldset className="mt-4 space-y-2">
              <legend className="text-xs font-medium text-slate-600">{t("Where it is placed")} {line.placements.length > 1 && <span className={placed === Number(line.quantity) ? "text-green-700" : "text-red-700"}>({placed}/{line.quantity || 0})</span>}</legend>
              {line.placements.map((p, i) => (
                <div key={i} className="flex flex-wrap gap-2">
                  <select value={p.cell_id} onChange={(e) => update(line.key, { placements: line.placements.map((x, j) => (j === i ? { ...x, cell_id: e.target.value } : x)) })} className={cx(INPUT, "min-w-56")} aria-label={t("Cell")}>
                    <option value="">{t("Choose a cell")}</option>
                    {cells.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.zone_name}{c.capacity ? ` (${c.quantity}/${c.capacity})` : ` (${c.quantity})`}</option>)}
                  </select>
                  {line.placements.length > 1 && (
                    <>
                      <input type="number" min={1} value={p.quantity} placeholder={t("Units")} onChange={(e) => update(line.key, { placements: line.placements.map((x, j) => (j === i ? { ...x, quantity: e.target.value } : x)) })} className={cx(INPUT, "w-24")} aria-label={t("Units")} />
                      <button type="button" onClick={() => update(line.key, { placements: line.placements.filter((_, j) => j !== i) })} className={buttonClass("ghost", "sm")} aria-label={t("Remove")}><Trash2 className="size-4" /></button>
                    </>
                  )}
                </div>
              ))}
              <button type="button" onClick={() => update(line.key, { placements: [...line.placements, { cell_id: "", quantity: "" }] })} className={buttonClass("ghost", "sm")}><Plus className="size-4" />{t("Split across another cell")}</button>
            </fieldset>
            {Number(line.selling_price) !== line.product.selling_price && (
              <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-700" checked={line.update_product_price} onChange={(e) => update(line.key, { update_product_price: e.target.checked })} />
                {isManager ? t("Update the product's price to {price}", { price: money(Number(line.selling_price)) }) : t("Ask a manager to change the price to {price}", { price: money(Number(line.selling_price)) })}</label>
            )}
            {mine.length > 0 && (
              <ul className="mt-4 space-y-2">
                {mine.map((issue, i) => (
                  <li key={i}><Notice tone={issue.kind === "error" ? "red" : issue.kind === "warning" ? "amber" : "blue"}>{issue.message}</Notice></li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex flex-wrap gap-4 text-sm">
              {codes.has("below_cost") && isManager && <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand-700" checked={line.confirm_below_cost} onChange={(e) => confirm(line.key, { confirm_below_cost: e.target.checked })} />{t("I approve selling below cost")}</label>}
              {codes.has("short_shelf_life") && isManager && <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand-700" checked={line.confirm_short_shelf_life} onChange={(e) => confirm(line.key, { confirm_short_shelf_life: e.target.checked })} />{t("I accept the short shelf life")}</label>}
              {(codes.has("over_capacity") || codes.has("confirm_capacity")) && <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand-700" checked={line.confirm_over_capacity} onChange={(e) => confirm(line.key, { confirm_over_capacity: e.target.checked })} />{t("The cell may go over its capacity")}</label>}
            </div>
          </Card>
        );
      })}

      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      {lines.length > 0 && (
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={pending} onClick={() => send(true)} className={buttonClass("secondary")}>{t("Check delivery")}</button>
          <button type="button" disabled={pending} onClick={() => send(false)} className={buttonClass("accent")}>{pending ? t("Please wait...") : t("Save delivery ({count} products)", { count: lines.length })}</button>
        </div>
      )}
    </div>
  );
}
