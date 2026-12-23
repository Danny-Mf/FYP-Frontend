"use client";

import { Printer } from "lucide-react";
import { useT } from "./i18n-provider";
import { buttonClass } from "./ui";

export function PrintButton({ label }: { label?: string }) {
  const t = useT();
  return (
    <button type="button" onClick={() => window.print()} className={buttonClass("primary")}>
      <Printer className="size-4" />
      {label ?? t("Print")}
    </button>
  );
}
