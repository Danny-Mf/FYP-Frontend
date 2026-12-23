"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/i18n-provider";
import { buttonClass, cx, INPUT, Notice } from "@/components/ui";
import { callBackend } from "@/lib/backend";
import { money, todayIso } from "@/lib/format";
import type { Recommendation } from "./page";

/** Approve (optionally editing the discount and dates) or reject with a reason (FR-73). */
export function Decide({ recommendation: r }: { recommendation: Recommendation }) {
  const t = useT();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pct, setPct] = useState(String(r.discount_pct ?? ""));
  const [startDate, setStart] = useState(todayIso());
  const [endDate, setEnd] = useState(r.expiry_date ?? "");
  const [override, setOverride] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const newPrice = r.discount_pct !== null && pct ? r.selling_price - Math.floor((r.selling_price * Number(pct)) / 100) : null;
  const belowCost = newPrice !== null && r.cost_price !== null && newPrice < r.cost_price;

  function send(body: Record<string, unknown>) {
    setError(undefined);
    start(async () => {
      const result = await callBackend("POST", `/recommendations/${r.id}/decision`, body);
      if (!result.ok) return setError(t(result.message ?? "Something went wrong. Please try again."));
      router.refresh();
    });
  }

  function approve() {
    send({
      approve: true,
      discount_pct: r.discount_pct !== null && pct ? Number(pct) : null,
      start_date: startDate || null,
      end_date: endDate || null,
      override_below_cost: belowCost,
      override_reason: override.trim() || null,
    });
  }

  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      {error && <Notice tone="red">{error}</Notice>}
      {editing && (
        <div className="space-y-2 rounded-lg bg-slate-50 p-3 text-sm">
          {r.discount_pct !== null && (
            <label className="block">{t("Discount %")}
              <input type="number" min={1} max={100} value={pct} onChange={(e) => setPct(e.target.value)} className={cx(INPUT, "mt-1 w-full")} />
              {newPrice !== null && <span className={cx("text-xs", belowCost ? "text-red-700" : "text-slate-600")}>{t("New price {price}", { price: money(newPrice) })}</span>}
            </label>
          )}
          <label className="block">{t("Start")}<input type="date" value={startDate} onChange={(e) => setStart(e.target.value)} className={cx(INPUT, "mt-1 w-full")} /></label>
          <label className="block">{t("End")}<input type="date" value={endDate} onChange={(e) => setEnd(e.target.value)} className={cx(INPUT, "mt-1 w-full")} /></label>
          {(belowCost || Number(pct) > 50) && (
            <label className="block text-red-800">{t("Override reason (below cost or above the shop maximum)")}
              <input value={override} onChange={(e) => setOverride(e.target.value)} className={cx(INPUT, "mt-1 w-full")} />
            </label>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={approve} className={buttonClass("primary", "sm")}>{pending ? t("Please wait...") : t("Approve")}</button>
        <button type="button" disabled={pending} onClick={() => setEditing(!editing)} className={buttonClass("secondary", "sm")}>{editing ? t("Hide edit") : t("Edit")}</button>
        <button type="button" disabled={pending} className={buttonClass("danger", "sm")} onClick={() => {
          const reason = window.prompt(t("Why is it rejected?"));
          if (reason?.trim()) send({ approve: false, note: reason.trim() });
        }}>{t("Reject")}</button>
      </div>
    </div>
  );
}
