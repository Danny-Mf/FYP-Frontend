import Link from "next/link";
import { JsonForm } from "@/components/json-form";
import { Badge, Card, DataTable, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { getAsUser, getCurrentUser, MANAGERS, requireUser, STOCK_STAFF } from "@/lib/session";
import type { Category } from "@/lib/types";

export default async function CategoriesPage() {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const user = await getCurrentUser();
  const manager = user && MANAGERS.includes(user.role);
  const [categories, settings] = await Promise.all([getAsUser<Category[]>("/categories"), getAsUser<{ default_alert_days: number }>("/settings")]);
  const storage = (s: string) => ({ ambient: t("Ambient"), chilled: t("Chilled"), frozen: t("Frozen") })[s] ?? s;
  const fields = (c?: Category) => [
    { name: "name", label: t("Name"), required: true, defaultValue: c?.name },
    { name: "alert_days", label: t("Alert window (days before expiry)"), type: "number" as const, min: 1, max: 365, nullable: true, defaultValue: c?.alert_days,
      hint: t("Empty: the shop default of {days} days. E.g. dairy 7, bread 3, canned food 90.", { days: settings.default_alert_days }) },
    { name: "storage_type", label: t("Storage type"), type: "select" as const, defaultValue: c?.storage_type ?? "ambient",
      options: [{ value: "ambient", label: t("Ambient") }, { value: "chilled", label: t("Chilled") }, { value: "frozen", label: t("Frozen") }] },
    { name: "is_active", label: t("Active"), type: "checkbox" as const, defaultValue: c?.is_active ?? true },
  ];
  return (
    <>
      <PageHeader title={t("Categories")} description={t("Each category can have its own alert window, which decides when its batches become near-expiry.")} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card padded={false} className="lg:col-span-2">
          <DataTable
            empty={t("No categories yet.")}
            rows={categories}
            columns={[
              { key: "name", label: t("Name"), render: (c) => <Link className="font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/products?category_id=${c.id}`}>{c.name}</Link> },
              { key: "alert_days", label: t("Alert window"), render: (c) => (c.alert_days ? t("{days} days", { days: c.alert_days }) : t("Shop default ({days} days)", { days: settings.default_alert_days })) },
              { key: "storage_type", label: t("Storage"), render: (c) => storage(c.storage_type) },
              { key: "product_count", label: t("Products"), align: "right" },
              { key: "is_active", label: t("Status"), render: (c) => (c.is_active ? <Badge tone="green">{t("Active")}</Badge> : <Badge>{t("Inactive")}</Badge>) },
            ]}
          />
        </Card>
        {manager && (
          <div className="space-y-4">
            <Card title={t("Add category")}>
              <JsonForm method="POST" path="/categories" submitLabel={t("Add category")} resetOnSuccess fields={fields()} />
            </Card>
            {categories.map((c) => (
              <details key={c.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <summary className="cursor-pointer font-medium">{t("Edit {name}", { name: c.name })}</summary>
                <div className="mt-3"><JsonForm method="PUT" path={`/categories/${c.id}`} submitLabel={t("Save changes")} fields={fields(c)} /></div>
              </details>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
