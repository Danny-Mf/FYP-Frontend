"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/i18n-provider";
import { buttonClass, cx, INPUT, Notice } from "@/components/ui";
import { callBackend } from "@/lib/backend";
import { date } from "@/lib/format";
import type { Batch, CellOption } from "@/lib/types";

export function TransferForm({ batches, cells, startBatch, startCell, branches }: {
  batches: Batch[]; cells: CellOption[]; startBatch?: number; startCell?: number;
  branches: { id: number; name: string; cells: CellOption[] }[];
}) {
  const t = useT();
  const router = useRouter();
  const initial = batches.find((b) => b.id === startBatch) ?? batches.find((b) => b.locations.some((l) => l.cell_id === startCell));
  const [batchId, setBatchId] = useState(initial ? String(initial.id) : "");
  const [from, setFrom] = useState(startCell ? String(startCell) : initial?.locations[0] ? String(initial.locations[0].cell_id) : "");
  const [target, setTarget] = useState("here");
  const [to, setTo] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<{ tone: "red" | "green"; text: string }>();
  const [pending, start] = useTransition();
  const batch = batches.find((b) => String(b.id) === batchId);
  const source = batch?.locations.find((l) => String(l.cell_id) === from);
  const targetCells = target === "here" ? cells.filter((c) => String(c.id) !== from) : branches.find((b) => String(b.id) === target)?.cells ?? [];

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = target === "here"
      ? { batch_id: Number(batchId), from_cell_id: Number(from), to_cell_id: Number(to), quantity: Number(quantity), reason: reason || null }
      : { batch_id: Number(batchId), from_cell_id: Number(from), to_branch_id: Number(target), to_cell_id: Number(to), quantity: Number(quantity), reason: reason || null };
    start(async () => {
      const result = await callBackend(target === "here" ? "POST" : "POST", target === "here" ? "/stock/transfer" : "/stock/branch-transfer", body);
      if (!result.ok) return setMessage({ tone: "red", text: t(result.message ?? "Something went wrong. Please try again.") });
      setMessage({ tone: "green", text: t("Moved {qty} units.", { qty: quantity }) });
      setQuantity("");
      router.refresh();
    });
  }

  const label = "block text-sm font-medium text-slate-800";
  return (
    <form onSubmit={submit} className="space-y-4">
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <label className={label}>{t("Batch")} *
        <select required value={batchId} onChange={(e) => { setBatchId(e.target.value); setFrom(""); }} className={cx(INPUT, "mt-1 w-full")}>
          <option value="">{t("Choose a batch")}</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>{b.product_name} · #{b.id} · {b.expiry_date ? t("expires {date}", { date: date(b.expiry_date) }) : t("No expiry")} · {b.qty_remaining} {t("units")}</option>
          ))}
        </select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>{t("From cell")} *
          <select required value={from} onChange={(e) => setFrom(e.target.value)} className={cx(INPUT, "mt-1 w-full")}>
            <option value="">{t("Choose")}</option>
            {batch?.locations.map((l) => <option key={l.cell_id} value={l.cell_id}>{l.cell_code} ({l.quantity})</option>)}
          </select>
        </label>
        {branches.length > 0 && (
          <label className={label}>{t("To")}
            <select value={target} onChange={(e) => { setTarget(e.target.value); setTo(""); }} className={cx(INPUT, "mt-1 w-full")}>
              <option value="here">{t("A cell in this branch")}</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{t("Branch {name}", { name: b.name })}</option>)}
            </select>
          </label>
        )}
        <label className={label}>{t("To cell")} *
          <select required value={to} onChange={(e) => setTo(e.target.value)} className={cx(INPUT, "mt-1 w-full")}>
            <option value="">{t("Choose")}</option>
            {targetCells.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.zone_name}{c.is_prime ? ` ★` : ""} ({c.quantity}{c.capacity ? `/${c.capacity}` : ""})</option>)}
          </select>
        </label>
        <label className={label}>{t("Units to move")} *
          <input required type="number" min={1} max={source?.quantity} value={quantity} onChange={(e) => setQuantity(e.target.value)} className={cx(INPUT, "mt-1 w-full")} />
          {source && <span className="text-xs font-normal text-slate-500">{t("{qty} available in that cell", { qty: source.quantity })}</span>}
        </label>
      </div>
      <label className={label}>{t("Reason (optional)")}<input value={reason} onChange={(e) => setReason(e.target.value)} className={cx(INPUT, "mt-1 w-full")} /></label>
      <button type="submit" disabled={pending} className={buttonClass()}>{pending ? t("Please wait...") : t("Move stock")}</button>
    </form>
  );
}
