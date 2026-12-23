"use client";

import { type FieldDef, JsonForm } from "@/components/json-form";

/** Turns the checkboxes back into the list the backend expects. */
export function PreferencesClient({ fields, kinds, label }: { fields: FieldDef[]; kinds: string[]; label: string }) {
  return (
    <JsonForm
      method="PUT"
      path="/notifications/preferences"
      submitLabel={label}
      columns={2}
      fields={fields}
      transform={(body) => ({
        preferences: kinds.map((kind) => ({
          kind,
          in_app: Boolean(body[`${kind}__in_app`]),
          email: Boolean(body[`${kind}__email`]),
          sms: Boolean(body[`${kind}__sms`]),
        })),
      })}
    />
  );
}
