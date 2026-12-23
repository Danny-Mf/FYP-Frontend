"use client";

import { useRef, useState, useTransition } from "react";
import { useT } from "@/components/i18n-provider";
import { buttonClass, INPUT, Notice } from "@/components/ui";
import { uploadToBackend } from "@/lib/backend";

type Result = { saved: boolean; rows: number; created: number; errors: { row: number; message: string }[]; warnings: { row: number; message: string }[] };

export function Uploader({ kind, branchId }: { kind: string; branchId: number | null }) {
  const t = useT();
  const file = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<Result>();
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();

  function send(dryRun: boolean) {
    const chosen = file.current?.files?.[0];
    if (!chosen) return setMessage(t("Choose an Excel file first."));
    const form = new FormData();
    form.set("file", chosen);
    form.set("dry_run", String(dryRun));
    if (branchId) form.set("branch_id", String(branchId));
    setMessage(undefined);
    start(async () => {
      const response = await uploadToBackend(`/imports/${kind}`, form);
      if (!response.ok) { setResult(undefined); return setMessage(t(response.message ?? "Something went wrong. Please try again.")); }
      setResult(response.data as Result);
    });
  }

  return (
    <div className="space-y-3">
      <input ref={file} type="file" accept=".xlsx" aria-label={t("Excel file")} className={INPUT} onChange={() => setResult(undefined)} />
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={() => send(true)} className={buttonClass("secondary", "sm")}>{t("Check file")}</button>
        <button type="button" disabled={pending || !result || result.errors.length > 0 || result.saved} onClick={() => send(false)} className={buttonClass("primary", "sm")}>{pending ? t("Please wait...") : t("Import")}</button>
      </div>
      {message && <Notice tone="red">{message}</Notice>}
      {result && (
        result.saved ? <Notice tone="green">{t("Imported {n} of {rows} rows.", { n: result.created, rows: result.rows })}</Notice>
          : result.errors.length ? (
            <Notice tone="red">
              <p className="font-medium">{t("{n} problem(s) found. Fix them and check again:", { n: result.errors.length })}</p>
              <ul className="mt-1 max-h-48 list-disc overflow-y-auto pl-5">{result.errors.map((e, i) => <li key={i}>{t("Row {row}", { row: e.row })}: {e.message}</li>)}</ul>
            </Notice>
          ) : <Notice tone="green">{t("All {rows} rows are valid. Select Import to save them.", { rows: result.rows })}</Notice>
      )}
      {result && result.warnings.length > 0 && (
        <Notice tone="amber"><ul className="max-h-40 list-disc overflow-y-auto pl-5">{result.warnings.map((w, i) => <li key={i}>{t("Row {row}", { row: w.row })}: {w.message}</li>)}</ul></Notice>
      )}
    </div>
  );
}
