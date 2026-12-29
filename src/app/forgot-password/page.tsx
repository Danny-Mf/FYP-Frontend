import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { getT } from "@/lib/i18n-server";
import { requestCode, resetPassword } from "../actions";
import { Form } from "../form";

export const metadata: Metadata = { title: "Forgot password" };

/** Reset a forgotten password with a one-time code by SMS or email (FR-06). */
async function ForgotContent() {
  const t = await getT();
  return (
    <AuthShell title={t("Forgot your password?")}>
      <section className="space-y-3">
        <h2 className="font-semibold">{t("1. Get a code")}</h2>
        <Form action={requestCode} submitLabel={t("Send code")} fields={[
          { name: "login", label: t("Email, username or phone"), autoComplete: "username", required: true },
        ]} />
      </section>
      <section className="space-y-3 border-t border-slate-200 pt-6">
        <h2 className="font-semibold">{t("2. Choose a new password")}</h2>
        <Form action={resetPassword} submitLabel={t("Change password")} fields={[
          { name: "login", label: t("Email, username or phone"), autoComplete: "username", required: true },
          { name: "code", label: t("6-digit code"), inputMode: "numeric", pattern: "\\d{6}", maxLength: 6, required: true, autoComplete: "one-time-code" },
          { name: "new_password", label: t("New password (at least 8 characters)"), type: "password", autoComplete: "new-password", minLength: 8, required: true },
        ]} />
      </section>
      <Link href="/login" className="text-sm font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">← {t("Back to log in")}</Link>
    </AuthShell>
  );
}

export default function ForgotPasswordPage() {
  return <Suspense><ForgotContent /></Suspense>;
}
