import type { FieldDef } from "@/components/json-form";
import type { T } from "@/lib/i18n";
import type { Category, CellOption, Product, Supplier } from "@/lib/types";

export function productFields(t: T, categories: Category[], cells: CellOption[], suppliers: Supplier[], product?: Product, supplierIds: number[] = []): FieldDef[] {
  return [
    { name: "code", label: t("Product ID (barcode or SKU)"), hint: product ? undefined : t("Scan or type the manufacturer barcode. Leave empty to generate a shop SKU with a printable barcode."), defaultValue: product?.code, nullable: true },
    { name: "name", label: t("Name"), required: true, defaultValue: product?.name },
    { name: "brand", label: t("Brand"), defaultValue: product?.brand, nullable: true },
    { name: "category_id", label: t("Category"), type: "select", numeric: true, required: true, defaultValue: product?.category_id ?? "",
      options: [{ value: "", label: t("Choose a category") }, ...categories.filter((c) => c.is_active || c.id === product?.category_id).map((c) => ({ value: c.id, label: c.name }))] },
    { name: "is_perishable", label: t("Perishable"), type: "select", required: true,
      hint: t("Perishable products need an expiry date at every restock. Cannot change once the product has stock."),
      defaultValue: product ? String(product.is_perishable) : "",
      options: [{ value: "", label: t("Choose") }, { value: "true", label: t("Yes: it has an expiry date") }, { value: "false", label: t("No: it never expires") }] },
    { name: "unit", label: t("Unit of measure"), defaultValue: product?.unit ?? "piece", placeholder: "piece, kg, litre, pack" },
    { name: "pack_size", label: t("Pack size"), defaultValue: product?.pack_size, nullable: true, placeholder: "500 ml" },
    ...(product ? [] : [{ name: "selling_price", label: t("Selling price (RWF, VAT included)"), type: "number" as const, min: 1, required: true }]),
    { name: "vat_applicable", label: t("VAT applies (18%, included in the price)"), type: "checkbox", defaultValue: product?.vat_applicable ?? true },
    { name: "min_stock", label: t("Minimum stock"), type: "number", min: 0, defaultValue: product?.min_stock ?? 0, hint: t("An alert is sent when total stock falls below this.") },
    { name: "shelf_min", label: t("Shelf minimum"), type: "number", min: 0, defaultValue: product?.shelf_min ?? 0, hint: t("Units to keep on the shop floor; used for the replenishment list.") },
    { name: "default_cell_id", label: t("Usual location"), type: "select", numeric: true, nullable: true, defaultValue: product?.default_cell_id ?? "",
      options: [{ value: "", label: t("None") }, ...cells.filter((c) => c.is_active).map((c) => ({ value: c.id, label: `${c.code} (${c.zone_name})` }))] },
    { name: "supplier_ids", label: t("Suppliers"), type: "multiselect", numeric: true, defaultValue: supplierIds, wide: true,
      hint: t("Hold Ctrl to choose several."), options: suppliers.filter((s) => s.is_active).map((s) => ({ value: s.id, label: s.name })) },
  ];
}

export function toBody(body: Record<string, unknown>) {
  return { ...body, is_perishable: body.is_perishable === "true" ? true : body.is_perishable === "false" ? false : undefined };
}
