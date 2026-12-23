import { ActionButton } from "@/components/action-button";
import { JsonForm } from "@/components/json-form";
import { Badge, Card, DataTable, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { getBranches, requireUser } from "@/lib/session";

export default async function BranchesPage() {
  await requireUser(["admin"]);
  const t = await getT();
  const branches = await getBranches();
  return (
    <>
      <PageHeader title={t("Branches")} description={t("Each branch has its own layout, stock and staff. Products and prices are shared.")} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card padded={false} className="lg:col-span-2">
          <DataTable
            empty={t("No branches yet.")}
            rows={branches}
            columns={[
              { key: "name", label: t("Name"), render: (b) => <span className="font-medium">{b.name}</span> },
              { key: "location", label: t("Location"), render: (b) => b.location ?? "-" },
              { key: "is_active", label: t("Status"), render: (b) => (b.is_active ? <Badge tone="green">{t("Active")}</Badge> : <Badge>{t("Inactive")}</Badge>) },
              { key: "actions", label: "", align: "right", render: (b) => (
                <ActionButton method="PUT" path={`/branches/${b.id}/active`} body={{ is_active: !b.is_active }}
                  label={b.is_active ? t("Deactivate") : t("Reactivate")} variant={b.is_active ? "danger" : "secondary"}
                  confirm={b.is_active ? t("Deactivate {name}? It must have no active staff and no stock.", { name: b.name }) : undefined} />
              ) },
            ]}
          />
        </Card>
        <div className="space-y-6">
          <Card title={t("Add branch")}>
            <JsonForm method="POST" path="/branches" submitLabel={t("Add branch")} resetOnSuccess
              successMessage={t("Branch added, with a shop floor and a store room.")}
              fields={[
                { name: "name", label: t("Branch name"), required: true },
                { name: "location", label: t("Location (optional)"), nullable: true },
              ]} />
          </Card>
          {branches.map((b) => (
            <details key={b.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <summary className="cursor-pointer font-medium">{t("Edit {name}", { name: b.name })}</summary>
              <div className="mt-3">
                <JsonForm method="PUT" path={`/branches/${b.id}`} submitLabel={t("Save changes")}
                  fields={[
                    { name: "name", label: t("Branch name"), required: true, defaultValue: b.name },
                    { name: "location", label: t("Location (optional)"), nullable: true, defaultValue: b.location },
                  ]} />
              </div>
            </details>
          ))}
        </div>
      </div>
    </>
  );
}
