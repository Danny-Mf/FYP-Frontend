"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/i18n-provider";
import { buttonClass, cx, INPUT, Notice } from "@/components/ui";
import { callBackend } from "@/lib/backend";
import { date, money, todayIso } from "@/lib/format";
import type { Batch, Supplier } from "@/lib/types";

export function RemovalForm({ batches, suppliers, startBatch, startType, recommendationId }: {
  batches: Batch[]; suppliers: Supplier[]; startBatch?: number; startType?: string; recommendationId?: number;
}) {
  const t = useT();
  const router = useRouter();
  const first = batches.find((b) => b.id === startBatch);
  const [type, setType] = useState(startType ?? (first?.status === "expired" ? "disposal" : "damage"));
  const [batchId, setBatchId] = useState(first ? String(first.id) : "");
  const [cellId, setCellId] = useState(first?.locations[0] ? String(first.locations[0].cell_id) : "");
  const [quantity, setQuantity] = useState(first?.locations[0] ? String(first.locations[0].quantity) : "");
  const [reason, setReason] = useState(first?.status === "expired" ? t("Expired") : "");
  const [method, setMethod] = useState("destroyed");
  const [witness, setWitness] = useState("");
  const [supplierId, setSupplierId] = useState(first?.supplier_id ? String(first.supplier_id) : "");
  const [credit, setCredit] = useState("");
  const [day, setDay] = useState(todayIso());
  const [message, setMessage] = useState<{ tone: "red" | "green"; text: string }>();
  const [pending, start] = useTransition();
  const batch = batches.find((b) => String(b.id) === batchId);
  const location = batch?.locations.find((l) => String(l.cell_id) === cellId);
  const supplier = suppliers.find((s) => String(s.id) === supplierId);
  const loss = batch ? Math.max(0, Number(quantity || 0) * batch.cost_price - Number(credit || 0)) : 0;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    start(async () => {
      const result = await callBackend<{ status: string }>("POST", "/removals", {
        type, batch_id: Number(batchId), cell_id: Number(cellId), quantity: Number(quantity), reason,
        method: type === "disposal" ? method : null, witness: type === "disposal" ? witness : null,
        supplier_id: type === "supplier_return" ? Number(supplierId) || null : null,
        credit_value: type === "supplier_return" ? Number(credit || 0) : 0,
        removal_date: day, recommendation_id: recommendationId ?? null,
      });
      if (!result.ok) {
        const extra = result.errors ? Object.values(result.errors).join(" ") : "";
        return setMessage({ tone: "red", text: `${t(result.message ?? "Something went wrong. Please try again.")} ${extra}` });
      }
      router.push("/losses");
    });
  }

  const label = "block text-sm font-medium text-slate-800";
  return (
    <form onSubmit={submit} className="space-y-4">
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <fieldset className="flex flex-wrap gap-2">
        <legend className={cx(label, "mb-1")}>{t("What happened")}</legend>
        {[["damage", t("Damaged or spoiled")], ["disposal", t("Disposal (expired or unsellable)")], ["supplier_return", t("Return to supplier")]].map(([value, text]) => (
          <label key={value} className={cx("cursor-pointer rounded-lg border px-3 py-2 text-sm", type === value ? "border-brand-700 bg-brand-50 font-medium" : "border-slate-300")}>
            <input type="radio" name="type" value={value} checked={type === value} onChange={() => setType(value)} className="sr-only" />{text}
          </label>
        ))}
      </fieldset>
      <label className={label}>{t("Batch")} *
        <select required value={batchId} onChange={(e) => { setBatchId(e.target.value); setCellId(""); }} className={cx(INPUT, "mt-1 w-full")}>
          <option value="">{t("Choose a batch")}</option>
          {batches.map((b) => <option key={b.id} value={b.id}>{b.product_name} · #{b.id} · {b.expiry_date ? date(b.expiry_date) : t("No expiry")} · {t(b.status === "expired" ? "Expired" : "In date")}</option>)}
        </select>
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={label}>{t("Cell")} *
          <select required value={cellId} onChange={(e) => setCellId(e.target.value)} className={cx(INPUT, "mt-1 w-full")}>
            <option value="">{t("Choose")}</option>
            {batch?.locations.map((l) => <option key={l.cell_id} value={l.cell_id}>{l.cell_code} ({l.quantity})</option>)}
          </select>
        </label>
        <label className={label}>{t("Units")} *<input required type="number" min={1} max={location?.quantity} value={quantity} onChange={(e) => setQuantity(e.target.value)} className={cx(INPUT, "mt-1 w-full")} /></label>
        <label className={label}>{t("Date")}<input type="date" max={todayIso()} value={day} onChange={(e) => setDay(e.target.value)} className={cx(INPUT, "mt-1 w-full")} /></label>
      </div>
      <label className={label}>{t("Reason")} *<input required value={reason} onChange={(e) => setReason(e.target.value)} className={cx(INPUT, "mt-1 w-full")} /></label>
      {type === "disposal" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>{t("Method")} *
            <select value={method} onChange={(e) => setMethod(e.target.value)} className={cx(INPUT, "mt-1 w-full")}>
              <option value="destroyed">{t("Destroyed")}</option><option value="returned">{t("Returned")}</option>
              <option value="donated">{t("Donated (only before expiry)")}</option>
            </select>
          </label>
          <label className={label}>{t("Witness")} *<input required value={witness} onChange={(e) => setWitness(e.target.value)} className={cx(INPUT, "mt-1 w-full")} /></label>
        </div>
      )}
      {type === "supplier_return" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>{t("Supplier")} *
            <select required value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className={cx(INPUT, "mt-1 w-full")}>
              <option value="">{t("Choose")}</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}{s.accepts_returns ? "" : ` (${t("no returns")})`}</option>)}
            </select>
            {supplier && <span className="text-xs font-normal text-slate-500">{supplier.accepts_returns ? t("Accepts returns with {days} or more days left.", { days: supplier.min_return_days }) : t("This supplier does not accept returns.")}</span>}
          </label>
          <label className={label}>{t("Credit from the supplier (RWF)")}<input type="number" min={0} value={credit} onChange={(e) => setCredit(e.target.value)} className={cx(INPUT, "mt-1 w-full")} /></label>
        </div>
      )}
      {batch && <p className="text-sm text-slate-700">{t("Recorded loss at cost: {value}", { value: money(loss) })}</p>}
      <button type="submit" disabled={pending} className={buttonClass(type === "damage" ? "danger" : "primary")}>{pending ? t("Please wait...") : t("Record")}</button>
    </form>
  );
}
