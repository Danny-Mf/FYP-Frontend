import Link from "next/link";
import { Badge, ButtonLink, Card, DataTable, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { ROLE_NAMES, type Role } from "@/lib/roles";
import { getAsUser, getBranches, MANAGERS, requireUser } from "@/lib/session";

export type StaffMember = {
  id: number; full_name: string; email: string; username: string | null; phone: string | null;
  role: Role; branch_id: number | null; is_active: boolean; must_change_password: boolean;
};

export default async function StaffPage() {
  await requireUser(MANAGERS);
  const t = await getT();
  const [staff, branches] = await Promise.all([getAsUser<StaffMember[]>("/staff"), getBranches()]);
  const names = new Map(branches.map((b) => [b.id, b.name]));
  return (
    <>
      <PageHeader title={t("Staff")} description={t("Accounts for owners, managers, stock keepers and cashiers. Each person sees only what their role allows.")}
        actions={<ButtonLink href="/staff/new">{t("Add staff")}</ButtonLink>} />
      <Card padded={false}>
        <DataTable
          empty={t("No staff yet.")}
          rows={staff}
          columns={[
            { key: "full_name", label: t("Name"), render: (p) => <Link className="font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/staff/${p.id}`}>{p.full_name}</Link> },
            { key: "login", label: t("Login"), render: (p) => <><p>{p.email}</p><p className="text-xs text-slate-500">{[p.username, p.phone && `+${p.phone}`].filter(Boolean).join(" · ")}</p></> },
            { key: "role", label: t("Role"), render: (p) => t(ROLE_NAMES[p.role]) },
            { key: "branch_id", label: t("Branch"), render: (p) => (p.branch_id ? names.get(p.branch_id) ?? "-" : t("All branches")) },
            { key: "is_active", label: t("Status"), render: (p) => (
              <span className="flex flex-wrap gap-1">
                {p.is_active ? <Badge tone="green">{t("Active")}</Badge> : <Badge>{t("Inactive")}</Badge>}
                {p.must_change_password && <Badge tone="amber">{t("Temporary password")}</Badge>}
              </span>
            ) },
          ]}
        />
      </Card>
    </>
  );
}
