import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JsonForm } from "@/components/json-form";
import { Card, Notice, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { getCurrentUser, startPage } from "@/lib/session";

export const metadata: Metadata = { title: "Change password" };

export default async function ChangePasswordPage() {
  // Not requireUser, because that sends people with a temporary password here.
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const t = await getT();
  return (
    <>
      <PageHeader title={t("Change password")} />
      {user.must_change_password && <Notice tone="amber">{t("You have a temporary password. Choose your own to continue.")}</Notice>}
      <Card className="max-w-md">
        <JsonForm
          method="POST"
          path="/auth/change-password"
          submitLabel={t("Change password")}
          redirectTo={startPage({ must_change_password: false, role: user.role })}
          fields={[
            { name: "current_password", label: user.must_change_password ? t("Temporary password") : t("Current password"), type: "password", required: true, autoComplete: "current-password" },
            { name: "new_password", label: t("New password"), type: "password", required: true, autoComplete: "new-password",
              hint: t("At least 8 characters. Your other devices will be logged out.") },
          ]}
        />
      </Card>
    </>
  );
}
