import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/action-button";
import { JsonForm } from "@/components/json-form";
import { Card, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { getAsUser, getBranches, MANAGERS, requireUser } from "@/lib/session";
import type { StaffMember } from "../page";
import { staffFields } from "../staff-fields";

export default async function EditStaffPage({ params }: PageProps<"/staff/[id]">) {
  const me = await requireUser(MANAGERS);
  const t = await getT();
  const { id } = await params;
  const [staff, branches] = await Promise.all([getAsUser<StaffMember[]>("/staff"), getBranches()]);
  const person = staff.find((s) => String(s.id) === id);
  if (!person) notFound();
  return (
    <>
      <PageHeader title={person.full_name} description={<Link href="/staff" className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">← {t("All staff")}</Link>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={t("Details")} className="lg:col-span-2">
          <JsonForm method="PUT" path={`/staff/${person.id}`} submitLabel={t("Save changes")} columns={2} fields={staffFields(t, branches, me, person)} />
        </Card>
        <div className="space-y-6">
          <Card title={t("Reset password")}>
            {person.id === me.id ? (
              <p className="text-sm">{t("This is your account.")} <Link href="/account" className="text-brand-700 underline">{t("Change your password")}</Link></p>
            ) : (
              <JsonForm method="PUT" path={`/staff/${person.id}/password`} submitLabel={t("Save temporary password")} variant="secondary" resetOnSuccess
                successMessage={t("Temporary password saved. They must change it the next time they log in.")}
                fields={[{ name: "password", label: t("Temporary password"), hint: t("At least 8 characters. This logs them out everywhere and unlocks the account."), required: true }]} />
            )}
          </Card>
          <Card title={person.is_active ? t("Deactivate account") : t("Reactivate account")}>
            <p className="mb-3 text-sm text-slate-600">
              {person.is_active ? t("They are logged out and cannot log in. Their records are kept.") : t("They can log in again with their password.")}
            </p>
            <ActionButton method="PUT" path={`/staff/${person.id}/active`} body={{ is_active: !person.is_active }}
              label={person.is_active ? t("Deactivate") : t("Reactivate")} variant={person.is_active ? "danger" : "secondary"}
              confirm={person.is_active ? t("Deactivate {name}?", { name: person.full_name }) : undefined} />
          </Card>
        </div>
      </div>
    </>
  );
}
