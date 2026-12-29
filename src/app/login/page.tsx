import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { Notice } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { login } from "../actions";
import { Form } from "../form";
import { RedirectIfLoggedIn } from "../redirect-if-logged-in";

export const metadata: Metadata = { title: "Log in" };

async function LoginContent({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const t = await getT();
  const { reset } = await searchParams;
  return (
    <AuthShell title={t("Welcome back")} subtitle={t("Log in to see what needs your attention today.")}>
      <RedirectIfLoggedIn />
      {reset && <Notice tone="green">{t("Your password was changed. Log in with the new one.")}</Notice>}
      <Form
        action={login}
        submitLabel={t("Log in")}
        fields={[
          { name: "login", label: t("Email, username or phone"), autoComplete: "username", required: true },
          { name: "password", label: t("Password"), type: "password", autoComplete: "current-password", required: true },
        ]}
      />
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <Link href="/forgot-password" className="font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">{t("Forgot your password?")}</Link>
        <span>{t("New shop?")} <Link href="/signup" className="font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">{t("Register")}</Link></span>
      </div>
      <p className="text-xs text-slate-500">{t("After 3 wrong passwords the account is locked for 15 minutes.")}</p>
    </AuthShell>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense>
      <LoginContent searchParams={searchParams as Promise<{ reset?: string }>} />
    </Suspense>
  );
}
