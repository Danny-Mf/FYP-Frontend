import { LanguageSwitch } from "@/components/topbar-controls";
import { PreferencesClient } from "./preferences-client";
import { ButtonLink, Card, DetailList, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { ROLE_NAMES } from "@/lib/roles";
import { getAsUser, requireUser } from "@/lib/session";

type Preference = { kind: string; label: string; in_app: boolean; email: boolean; sms: boolean };

export default async function AccountPage() {
  const user = await requireUser();
  const t = await getT();
  const preferences = user.role === "system_admin" ? [] : await getAsUser<Preference[]>("/notifications/preferences");
  return (
    <>
      <PageHeader title={t("My account")} actions={<ButtonLink href="/change-password" variant="secondary">{t("Change password")}</ButtonLink>} />
      <Card title={t("Profile")}>
        <DetailList items={[
          [t("Name"), user.full_name],
          [t("Role"), t(ROLE_NAMES[user.role])],
          [t("Shop"), user.organisation_name ?? "-"],
          [t("Branch"), user.branch_name ?? t("All branches")],
          [t("Email"), user.email],
          [t("Username"), user.username ?? "-"],
          [t("Phone"), user.phone ? `+${user.phone}` : "-"],
        ]} />
        <p className="mt-4 text-sm text-slate-500">{t("To change these details, ask your manager.")}</p>
      </Card>
      <Card title={t("Language")}>
        <p className="mb-3 text-sm text-slate-600">{t("The language is also saved to your account, so it follows you to other devices.")}</p>
        <LanguageSwitch />
      </Card>
      {preferences.length > 0 && (
        <Card title={t("Notifications")}>
          <p className="mb-4 text-sm text-slate-600">{t("Choose which alerts you receive and how. SMS needs a phone number on your account.")}</p>
          <PreferencesForm preferences={preferences} t={t} />
        </Card>
      )}
    </>
  );
}

function PreferencesForm({ preferences, t }: { preferences: Preference[]; t: Awaited<ReturnType<typeof getT>> }) {
  const fields = preferences.flatMap((p) => [
    { name: `${p.kind}__in_app`, label: `${t(p.label)}: ${t("in the app")}`, type: "checkbox" as const, defaultValue: p.in_app },
    { name: `${p.kind}__email`, label: `${t(p.label)}: ${t("by email")}`, type: "checkbox" as const, defaultValue: p.email },
    { name: `${p.kind}__sms`, label: `${t(p.label)}: ${t("by SMS")}`, type: "checkbox" as const, defaultValue: p.sms },
  ]);
  return <PreferencesClient fields={fields} kinds={preferences.map((p) => p.kind)} label={t("Save notification choices")} />;
}

