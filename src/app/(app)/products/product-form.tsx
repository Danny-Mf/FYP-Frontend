"use client";

import { type FieldDef, JsonForm } from "@/components/json-form";
import { toBody } from "./product-fields";

export function ProductForm({ fields, method, path, submitLabel, redirectTo }: { fields: FieldDef[]; method: "POST" | "PUT"; path: string; submitLabel: string; redirectTo?: string }) {
  return <JsonForm method={method} path={path} fields={fields} submitLabel={submitLabel} redirectTo={redirectTo} columns={2} transform={toBody} />;
}
