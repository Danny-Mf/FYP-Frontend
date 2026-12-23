"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/i18n-provider";
import { CameraScanner } from "@/components/scanner";
import { buttonClass, cx, INPUT } from "@/components/ui";
import { callBackend } from "@/lib/backend";

/** Scan or type a cell's label code to open what it should hold (FR-40). */
export function CellFinder({ branchId }: { branchId: number | null }) {
  const t = useT();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function open(value: string) {
    const clean = value.trim();
    if (!clean) return;
    setError(undefined);
    start(async () => {
      const query = new URLSearchParams({ code: clean, ...(branchId ? { branch_id: String(branchId) } : {}) });
      const result = await callBackend<{ id: number }>("GET", `/layout/cells/lookup?${query}`);
      if (result.ok && result.data) router.push(`/layout/cells/${result.data.id}`);
      else setError(t(result.message ?? "No cell has that code."));
    });
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); open(code); }} className="no-print flex flex-wrap items-start gap-2">
      <div>
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="SF-R03-C12" aria-label={t("Scan or type a cell code")} className={cx(INPUT, "w-44 font-mono")} />
        {error && <p role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
      </div>
      <button type="submit" disabled={pending} className={buttonClass("secondary")}>{t("Find cell")}</button>
      <CameraScanner onCode={open} />
    </form>
  );
}
