import type { FieldDef } from "@/components/json-form";
import type { T } from "@/lib/i18n";
import type { Product, Supplier } from "@/lib/types";

export function supplierFields(t: T, products: Product[], supplier?: Supplier): FieldDef[] {
  return [
    { name: "name", label: t("Name"), required: true, defaultValue: supplier?.name },
    { name: "contact_person", label: t("Contact person"), nullable: true, defaultValue: supplier?.contact_person },
    { name: "phone", label: t("Phone"), type: "tel", nullable: true, defaultValue: supplier?.phone ? `+${supplier.phone}` : "" },
    { name: "email", label: t("Email"), type: "email", nullable: true, defaultValue: supplier?.email },
    { name: "tin", label: t("TIN"), nullable: true, defaultValue: supplier?.tin },
    { name: "lead_time_days", label: t("Lead time (days)"), type: "number", min: 0, max: 365, defaultValue: supplier?.lead_time_days ?? 7, hint: t("Days from order to delivery; used for reorder suggestions.") },
    { name: "accepts_returns", label: t("Accepts returns of near-expiry goods"), type: "checkbox", defaultValue: supplier?.accepts_returns ?? false },
    { name: "min_return_days", label: t("Minimum days before expiry for a return"), type: "number", min: 0, defaultValue: supplier?.min_return_days ?? 0,
      showWhen: { field: "accepts_returns", equals: true } },
    { name: "notes", label: t("Notes"), type: "textarea", nullable: true, wide: true, defaultValue: supplier?.notes },
    { name: "product_ids", label: t("Products they supply"), type: "multiselect", numeric: true, wide: true, defaultValue: supplier?.product_ids ?? [],
      hint: t("Hold Ctrl to choose several."), options: products.map((p) => ({ value: p.id, label: p.name })) },
    { name: "is_active", label: t("Active"), type: "checkbox", defaultValue: supplier?.is_active ?? true },
  ];
}
