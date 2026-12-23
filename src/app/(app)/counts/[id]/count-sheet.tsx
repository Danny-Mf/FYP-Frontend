"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/i18n-provider";
import { buttonClass, Card, cx, INPUT, Notice } from "@/components/ui";
import { callBackend } from "@/lib/backend";
import { date, money } from "@/lib/format";
import type { Line } from "./page";

/** Enter counted quantities per batch and cell, then submit (UC-06). */
export function CountSheet({ countId, lines, open }: { countId: number; lines: Line[]; open: boolean }) {
  const t = useT();
  const router = useRouter();
  const [values, setValues] = useState(() => Object.fromEntries(lines.map((l) => [l.id, { counted: l.counted === null ? "" : String(l.counted), reason: l.reason ?? "" }])));
  const [message, setMessage] = useState<{ tone: "red" | "green"; text: string }>();
  const [pending, start] = useTransition();

  function save(submit: boolean) {
    start(async () => {
      const body = { lines: lines.map((l) => ({ line_id: l.id, counted: values[l.id].counted === "" ? null : Number(values[l.id].counted), reason: values[l.id].reason.trim() || null })) };
      const saved = await callBackend("PUT", `/counts/${countId}/lines`, body);
      if (!saved.ok) return setMessage({ tone: "red", text: t(saved.message ?? "Something went wrong. Please try again.") });
      if (submit) {
        const sent = await callBackend("POST", `/counts/${countId}/submit`);
        if (!sent.ok) return setMessage({ tone: "red", text: t(sent.message ?? "Something went wrong. Please try again.") });
      }
      setMessage({ tone: "green", text: submit ? t("Submitted for approval.") : t("Saved.") });
      router.refresh();
    });
  }

  return (
    <Card title={t("Count sheet")} padded={false}>
      {message && <div className="p-4"><Notice tone={message.tone}>{message.text}</Notice></div>}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs uppercase text-slate-500">
              <th className="px-3 py-2">{t("Cell")}</th><th className="px-3 py-2">{t("Product")}</th><th className="px-3 py-2">{t("Expiry")}</th>
              <th className="px-3 py-2 text-right">{t("Expected")}</th><th className="px-3 py-2">{t("Counted")}</th>
              <th className="px-3 py-2 text-right">{t("Variance")}</th><th className="px-3 py-2">{t("Reason")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lines.map((line, index) => {
              const value = values[line.id];
              const variance = value.counted === "" ? null : Number(value.counted) - line.expected;
              const newCell = index === 0 || lines[index - 1].cell_code !== line.cell_code;
              return (
                <tr key={line.id} className={newCell ? "border-t-2 border-slate-200" : ""}>
                  <td className="px-3 py-2 font-mono font-semibold">{newCell ? line.cell_code : ""}</td>
                  <td className="px-3 py-2">{line.product_name}<p className="font-mono text-xs text-slate-500">#{line.batch_id}</p></td>
                  <td className="px-3 py-2">{line.expiry_date ? date(line.expiry_date) : "-"}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{line.expected}</td>
                  <td className="px-3 py-2">
                    <input type="number" min={0} disabled={!open} value={value.counted} aria-label={t("Counted at {cell}: {product}", { cell: line.cell_code, product: line.product_name })}
                      onChange={(e) => setValues({ ...values, [line.id]: { ...value, counted: e.target.value } })} className={cx(INPUT, "w-24")} />
                  </td>
                  <td className={cx("px-3 py-2 text-right tabular-nums font-semibold", variance !== null && variance < 0 && "text-red-700", variance !== null && variance > 0 && "text-blue-700")}>
                    {variance === null ? "-" : variance > 0 ? `+${variance}` : variance}
                    {line.variance_value !== null && variance !== 0 && <p className="text-xs font-normal text-slate-500">{money(line.variance_value)}</p>}
                  </td>
                  <td className="px-3 py-2">
                    {variance !== null && variance !== 0 && (
                      <input disabled={!open} value={value.reason} placeholder={t("Why?")} aria-label={t("Reason")}
                        onChange={(e) => setValues({ ...values, [line.id]: { ...value, reason: e.target.value } })} className={cx(INPUT, "w-48")} />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {open && (
        <div className="no-print flex flex-wrap gap-3 border-t border-slate-100 p-4">
          <button type="button" disabled={pending} onClick={() => save(false)} className={buttonClass("secondary")}>{t("Save progress")}</button>
          <button type="button" disabled={pending} onClick={() => save(true)} className={buttonClass()}>{pending ? t("Please wait...") : t("Submit for approval")}</button>
        </div>
      )}
    </Card>
  );
}
