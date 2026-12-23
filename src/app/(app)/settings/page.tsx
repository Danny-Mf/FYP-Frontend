import { JsonForm } from "@/components/json-form";
import { ButtonLink, Card, Notice, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { getAsUser, MANAGERS, requireUser } from "@/lib/session";

type Settings = {
  name: string; contact_email: string; phone: string | null; mall: string | null; floor_unit: string | null; tin: string | null;
  default_alert_days: number; critical_days: number; slow_moving_days: number; max_discount_pct: number;
  opening_hours: string | null; receipt_text: string | null; language: string; summary_time: string;
};

/** Shop settings (FR-93). */
export default async function SettingsPage() {
  const user = await requireUser(MANAGERS);
  const t = await getT();
  const s = await getAsUser<Settings>("/settings");
  const canEdit = user.role === "admin" || !user.branch_id;
  return (
    <>
      <PageHeader title={t("Shop settings")} description={t("Thresholds that drive expiry alerts, strategies and discounts, and what customers see on receipts.")}
        actions={<><ButtonLink href="/settings/special-days" variant="secondary">{t("Special days")}</ButtonLink><ButtonLink href="/categories" variant="secondary">{t("Category alert windows")}</ButtonLink></>} />
      {!canEdit && <Notice tone="amber">{t("Only owners and managers who cover every branch can change shop settings.")}</Notice>}
      <Card>
        <JsonForm method="PUT" path="/settings" submitLabel={t("Save settings")} columns={2} fields={[
          { name: "name", label: t("Shop name"), required: true, defaultValue: s.name },
          { name: "contact_email", label: t("Contact email"), type: "email", required: true, defaultValue: s.contact_email },
          { name: "phone", label: t("Phone"), nullable: true, defaultValue: s.phone },
          { name: "tin", label: t("TIN"), nullable: true, defaultValue: s.tin },
          { name: "mall", label: t("Mall"), nullable: true, defaultValue: s.mall },
          { name: "floor_unit", label: t("Floor / unit number"), nullable: true, defaultValue: s.floor_unit },
          { name: "default_alert_days", label: t("Default alert window (days)"), type: "number", min: 1, max: 365, required: true, defaultValue: s.default_alert_days,
            hint: t("A batch becomes near-expiry this many days before its expiry date, unless its category says otherwise.") },
          { name: "critical_days", label: t("Critical threshold (days)"), type: "number", min: 0, max: 365, required: true, defaultValue: s.critical_days },
          { name: "slow_moving_days", label: t("Slow-moving threshold (days of stock)"), type: "number", min: 1, required: true, defaultValue: s.slow_moving_days },
          { name: "max_discount_pct", label: t("Maximum discount without override (%)"), type: "number", min: 0, max: 100, required: true, defaultValue: s.max_discount_pct },
          { name: "opening_hours", label: t("Opening hours"), nullable: true, defaultValue: s.opening_hours, placeholder: "07:00-22:00" },
          { name: "summary_time", label: t("Daily summary time"), type: "text", required: true, defaultValue: s.summary_time, hint: t("24-hour clock, e.g. 07:00.") },
          { name: "language", label: t("Shop language"), type: "select", defaultValue: s.language, options: [{ value: "en", label: "English" }, { value: "rw", label: "Kinyarwanda" }] },
          { name: "receipt_text", label: t("Text at the bottom of receipts"), type: "textarea", nullable: true, wide: true, defaultValue: s.receipt_text },
        ]} />
      </Card>
    </>
  );
}
