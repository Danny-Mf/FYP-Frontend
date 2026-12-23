"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Method } from "@/lib/api";
import { callBackend } from "@/lib/backend";
import { useT } from "./i18n-provider";
import { type ButtonVariant, buttonClass } from "./ui";

/** One button that calls the backend: approve, reject, deactivate and so on.
 * Destructive actions ask for confirmation first (SRS 5.1). */
export function ActionButton({
  method = "POST",
  path,
  body,
  label,
  confirm,
  askReason,
  variant = "secondary",
  size = "sm",
  redirectTo,
  successMessage,
}: {
  method?: Method;
  path: string;
  body?: Record<string, unknown>;
  label: string;
  confirm?: string;
  /** Ask for a note first; it is sent as this field. */
  askReason?: { field: string; prompt: string; required?: boolean };
  variant?: ButtonVariant;
  size?: "sm" | "md";
  redirectTo?: string;
  successMessage?: string;
}) {
  const t = useT();
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<string>();
  const [pending, start] = useTransition();

  function run() {
    let payload = body;
    if (askReason) {
      const reason = window.prompt(askReason.prompt);
      if (reason === null) return;
      if (askReason.required && !reason.trim()) {
        setError(t("A reason is required."));
        return;
      }
      payload = { ...body, [askReason.field]: reason.trim() || null };
    } else if (confirm && !window.confirm(confirm)) {
      return;
    }
    setError(undefined);
    start(async () => {
      const result = await callBackend(method, path, payload);
      if (!result.ok) {
        setError(t(result.message ?? "Something went wrong. Please try again."));
        return;
      }
      if (successMessage) setDone(successMessage);
      if (redirectTo) router.push(redirectTo);
      else router.refresh();
    });
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button type="button" onClick={run} disabled={pending} className={buttonClass(variant, size)}>
        {pending ? t("Please wait...") : label}
      </button>
      {error && <span role="alert" className="max-w-xs text-xs text-red-700">{error}</span>}
      {done && <span role="status" className="text-xs text-green-700">{done}</span>}
    </span>
  );
}
