"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { chooseBranch, chooseLanguage } from "@/lib/backend";
import { useLang, useT } from "./i18n-provider";
import { cx, INPUT } from "./ui";

export function BranchSwitcher({ branches, current }: { branches: { id: number; name: string }[]; current: number | null }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className="flex items-center gap-2 text-sm text-slate-600">
      <span className="hidden sm:inline">{t("Branch")}</span>
      <select
        className={cx(INPUT, "py-1.5")}
        value={current ?? ""}
        disabled={pending}
        onChange={(e) => start(async () => {
          await chooseBranch(e.target.value);
          router.refresh();
        })}
      >
        <option value="">{t("All branches")}</option>
        {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
    </label>
  );
}

export function LanguageSwitch() {
  const lang = useLang();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="flex overflow-hidden rounded-lg border border-slate-300 text-xs font-semibold" role="group" aria-label="Language / Ururimi">
      {(["en", "rw"] as const).map((code) => (
        <button
          key={code}
          type="button"
          disabled={pending}
          aria-pressed={lang === code}
          onClick={() => start(async () => {
            await chooseLanguage(code);
            router.refresh();
          })}
          className={cx("px-2.5 py-1.5", lang === code ? "bg-brand-700 text-white" : "bg-white text-slate-700 hover:bg-slate-50")}
        >
          {code === "en" ? "EN" : "RW"}
        </button>
      ))}
    </div>
  );
}
