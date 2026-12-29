import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { getT } from "@/lib/i18n-server";
import { signup } from "../actions";
import { Form } from "../form";
import { RedirectIfLoggedIn } from "../redirect-if-logged-in";

export const metadata: Metadata = { title: "Register your shop" };

async function SignupContent() {
  const t = await getT();
  return (
    <AuthShell title={t("Register your shop")}>
      <RedirectIfLoggedIn />
      <Form
        action={signup}
        submitLabel={t("Register")}
        fields={[
          { name: "organisation_name", label: t("Shop name"), autoComplete: "organization", maxLength: 200, required: true },
          { name: "contact_email", label: t("Shop contact email"), type: "email", required: true },
          { name: "phone", label: t("Shop phone (optional)"), type: "tel", maxLength: 30 },
          { name: "mall", label: t("Mall (optional)"), maxLength: 200 },
          { name: "floor_unit", label: t("Floor / unit number (optional)"), maxLength: 50 },
          { name: "tin", label: t("TIN (optional)"), maxLength: 20 },
          { name: "branch_name", label: t("First branch name"), maxLength: 200, required: true },
          { name: "full_name", label: t("Your full name"), autoComplete: "name", maxLength: 200, required: true },
          { name: "email", label: t("Your email (used to log in)"), type: "email", autoComplete: "username", required: true },
          { name: "username", label: t("Username (optional, can be used to log in)"), maxLength: 50 },
          { name: "user_phone", label: t("Your phone (optional, can be used to log in)"), type: "tel", maxLength: 30 },
          { name: "password", label: t("Password (at least 8 characters)"), type: "password", autoComplete: "new-password", minLength: 8, maxLength: 128, required: true },
        ]}
      />
      <p className="text-sm">{t("Already registered?")} <Link href="/login" className="font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">{t("Log in")}</Link></p>
    </AuthShell>
  );
}

export default function SignupPage() {
  return <Suspense><SignupContent /></Suspense>;
}
