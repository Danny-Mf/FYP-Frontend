import { ActionButton } from "@/components/action-button";
import { JsonForm } from "@/components/json-form";
import { Badge, Card, DataTable, PageHeader } from "@/components/ui";
import { date } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, query, requireUser } from "@/lib/session";

type Shop = { id: number; name: string; mall: string | null; floor_unit: string | null; tin: string | null; phone: string | null; contact_email: string; is_active: boolean; branches: number; users: number; sales: number; created_at: string };

/** Register shops with name, mall, floor/unit, TIN, phone and email (FR-03). */
export default async function ShopsPage() {
  await requireUser(["system_admin"]);
  const t = await getT();
  const shops = await getAsUser<Shop[]>("/platform/shops");
  return (
    <>
      <PageHeader title={t("Shops")} description={t("Each shop sees only its own data. Suspending a shop logs out its staff and stops them logging in.")} />
      <Card padded={false}>
        <DataTable empty={t("No shops yet.")} rows={shops} columns={[
          { key: "name", label: t("Shop"), render: (s) => <><p className="font-medium">{s.name}</p><p className="text-xs text-slate-500">{[s.mall, s.floor_unit].filter(Boolean).join(", ")}</p></> },
          { key: "contact", label: t("Contact"), render: (s) => <><p>{s.contact_email}</p><p className="text-xs text-slate-500">{s.phone ?? ""}{s.tin ? ` · TIN ${s.tin}` : ""}</p></> },
          { key: "size", label: t("Branches / users / sales"), render: (s) => `${s.branches} / ${s.users} / ${s.sales.toLocaleString("en-US")}` },
          { key: "created_at", label: t("Registered"), render: (s) => date(s.created_at.slice(0, 10)) },
          { key: "is_active", label: t("Status"), render: (s) => (s.is_active ? <Badge tone="green">{t("Active")}</Badge> : <Badge tone="red">{t("Suspended")}</Badge>) },
          { key: "act", label: "", align: "right", render: (s) => <span className="flex justify-end gap-2">
            <a className="text-sm font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/api/download${query({ path: `/platform/shops/${s.id}/export` })}`}>{t("Export data")}</a>
            <ActionButton method="PUT" path={`/platform/shops/${s.id}/active?is_active=${!s.is_active}`} label={s.is_active ? t("Suspend") : t("Reactivate")}
              variant={s.is_active ? "danger" : "secondary"} confirm={s.is_active ? t("Suspend {name}? Its staff will be logged out.", { name: s.name }) : undefined} />
          </span> },
        ]} />
      </Card>
      <Card title={t("Register a shop")}>
        <p className="mb-4 text-sm text-slate-600">{t("The owner logs in with the temporary password and must change it.")}</p>
        <JsonForm method="POST" path="/platform/shops" submitLabel={t("Register shop")} columns={2} resetOnSuccess successMessage={t("Shop registered.")} fields={[
          { name: "organisation_name", label: t("Shop name"), required: true },
          { name: "contact_email", label: t("Shop email"), type: "email", required: true },
          { name: "mall", label: t("Mall"), nullable: true },
          { name: "floor_unit", label: t("Floor / unit number"), nullable: true },
          { name: "tin", label: t("TIN"), nullable: true },
          { name: "phone", label: t("Shop phone"), nullable: true },
          { name: "branch_name", label: t("First branch name"), required: true, defaultValue: t("Main") },
          { name: "full_name", label: t("Owner's full name"), required: true },
          { name: "email", label: t("Owner's email (login)"), type: "email", required: true },
          { name: "username", label: t("Owner's username (optional)"), nullable: true },
          { name: "user_phone", label: t("Owner's phone (optional)"), nullable: true },
          { name: "password", label: t("Temporary password"), required: true, hint: t("At least 8 characters.") },
        ]} />
      </Card>
    </>
  );
}
