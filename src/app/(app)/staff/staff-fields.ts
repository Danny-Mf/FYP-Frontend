import type { FieldDef } from "@/components/json-form";
import type { T } from "@/lib/i18n";
import { ROLE_NAMES } from "@/lib/roles";
import type { Branch, CurrentUser } from "@/lib/session";
import type { StaffMember } from "./page";

export function staffFields(t: T, branches: Branch[], me: CurrentUser, person?: StaffMember): FieldDef[] {
  const roles = Object.entries(ROLE_NAMES)
    .filter(([role]) => role !== "system_admin" && (me.role === "admin" || role !== "admin"))
    .map(([value, label]) => ({ value, label: t(label) }));
  const choices = branches.filter((b) => (b.is_active || b.id === person?.branch_id) && (!me.branch_id || b.id === me.branch_id));
  return [
    { name: "full_name", label: t("Full name"), required: true, defaultValue: person?.full_name },
    { name: "email", label: t("Email"), type: "email", required: true, defaultValue: person?.email },
    { name: "username", label: t("Username (optional)"), hint: t("Letters, digits, dots or dashes. Can be used to log in."), defaultValue: person?.username, nullable: true },
    { name: "phone", label: t("Phone (optional)"), type: "tel", hint: t("Can be used to log in and to receive SMS alerts."), defaultValue: person?.phone ? `+${person.phone}` : "", nullable: true },
    { name: "role", label: t("Role"), type: "select", required: true, options: [...(person ? [] : [{ value: "", label: t("Choose a role") }]), ...roles], defaultValue: person?.role ?? "" },
    {
      name: "branch_id", label: t("Branch"), type: "select", numeric: true, nullable: true,
      hint: t("Stock keepers and cashiers need one branch. Managers can have one or all. Owners always have all."),
      defaultValue: person?.branch_id ?? (me.branch_id ?? ""),
      options: [...(me.branch_id ? [] : [{ value: "", label: t("All branches") }]), ...choices.map((b) => ({ value: b.id, label: b.is_active ? b.name : `${b.name} (${t("inactive")})` }))],
    },
  ];
}
