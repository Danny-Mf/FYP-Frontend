"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { callBackend } from "@/lib/backend";
import type { Method } from "@/lib/api";
import { useT } from "./i18n-provider";
import { buttonClass, cx, INPUT, Notice } from "./ui";

export type Option = { value: string | number; label: string };

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "number" | "email" | "tel" | "password" | "date" | "datetime-local" | "select" | "textarea" | "checkbox" | "multiselect";
  options?: Option[];
  required?: boolean;
  hint?: string;
  defaultValue?: string | number | boolean | (string | number)[] | null;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  autoComplete?: string;
  /** Number fields and selects with numeric values send numbers. */
  numeric?: boolean;
  /** Send empty values as null instead of leaving them out. */
  nullable?: boolean;
  wide?: boolean;
  /** Show the field only when another field has this value (or any value, with true). */
  showWhen?: { field: string; equals: string | true };
};

type Props = {
  method: Method;
  path: string;
  fields: FieldDef[];
  submitLabel: string;
  /** Fixed values added to every request, such as a branch. */
  extra?: Record<string, unknown>;
  /** Where to go afterwards. "{id}" is replaced with the new record's id. */
  redirectTo?: string;
  successMessage?: string;
  variant?: "primary" | "secondary" | "danger";
  confirm?: string;
  columns?: 1 | 2;
  resetOnSuccess?: boolean;
  transform?: (body: Record<string, unknown>) => Record<string, unknown>;
};

function visible(field: FieldDef, values: Record<string, unknown>) {
  if (!field.showWhen) return true;
  const value = values[field.showWhen.field];
  return field.showWhen.equals === true ? Boolean(value) : String(value) === field.showWhen.equals;
}

function initial(fields: FieldDef[]) {
  const values: Record<string, unknown> = {};
  for (const field of fields) {
    if (field.type === "checkbox") values[field.name] = Boolean(field.defaultValue);
    else if (field.type === "multiselect") values[field.name] = (field.defaultValue as unknown[]) ?? [];
    else values[field.name] = field.defaultValue ?? "";
  }
  return values;
}

/** A form that sends JSON to the backend and shows its answer next to each field. */
export function JsonForm({ method, path, fields, submitLabel, extra, redirectTo, successMessage, variant = "primary", confirm, columns = 1, resetOnSuccess, transform }: Props) {
  const t = useT();
  const router = useRouter();
  const formId = useId();
  const [values, setValues] = useState(() => initial(fields));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string>();
  const [success, setSuccess] = useState<string>();
  const [pending, start] = useTransition();

  function set(name: string, value: unknown) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function body() {
    const result: Record<string, unknown> = { ...extra };
    for (const field of fields) {
      if (!visible(field, values)) continue;
      const value = values[field.name];
      if (field.type === "checkbox") result[field.name] = Boolean(value);
      else if (field.type === "multiselect") result[field.name] = (value as unknown[]).map((v) => (field.numeric ? Number(v) : v));
      else if (value === "" || value === null) {
        if (field.nullable) result[field.name] = null;
      } else if (field.type === "number" || field.numeric) result[field.name] = Number(value);
      else if (field.type === "datetime-local") result[field.name] = new Date(String(value)).toISOString();
      else result[field.name] = typeof value === "string" ? value.trim() : value;
    }
    return transform ? transform(result) : result;
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (confirm && !window.confirm(confirm)) return;
    setMessage(undefined);
    setSuccess(undefined);
    start(async () => {
      const result = await callBackend<{ id?: number }>(method, path, body());
      if (!result.ok) {
        setErrors(result.errors ?? {});
        setMessage(result.message ? t(result.message) : undefined);
        return;
      }
      setErrors({});
      if (redirectTo) {
        router.push(redirectTo.replace("{id}", String(result.data?.id ?? "")));
        return;
      }
      if (resetOnSuccess) setValues(initial(fields));
      setSuccess(successMessage ?? t("Saved."));
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate={false}>
      {message && <Notice tone="red">{message}</Notice>}
      {success && <Notice tone="green">{success}</Notice>}
      <div className={cx("grid gap-4", columns === 2 && "sm:grid-cols-2")}>
        {fields.map((field) => {
          if (!visible(field, values)) return null;
          const id = `${formId}-${field.name}`;
          const error = errors[field.name];
          const describedBy = [field.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
          const common = {
            id,
            name: field.name,
            required: field.required,
            "aria-invalid": error ? true : undefined,
            "aria-describedby": describedBy,
          };
          return (
            <div key={field.name} className={cx("space-y-1", field.wide && columns === 2 && "sm:col-span-2", field.type === "checkbox" && "flex items-start gap-2 space-y-0")}>
              {field.type === "checkbox" ? (
                <>
                  <input {...common} type="checkbox" checked={Boolean(values[field.name])} onChange={(e) => set(field.name, e.target.checked)} className="mt-1 size-4 rounded border-slate-300 accent-brand-700" />
                  <label htmlFor={id} className="text-sm text-slate-800">
                    {field.label}
                    {field.hint && <span id={`${id}-hint`} className="block text-xs text-slate-500">{field.hint}</span>}
                  </label>
                </>
              ) : (
                <>
                  <label htmlFor={id} className="block text-sm font-medium text-slate-800">
                    {field.label}
                    {field.required && <span className="text-red-600" aria-hidden> *</span>}
                  </label>
                  {field.type === "select" ? (
                    <select {...common} value={String(values[field.name] ?? "")} onChange={(e) => set(field.name, e.target.value)} className={cx(INPUT, "w-full")}>
                      {field.options?.map((option) => (
                        <option key={String(option.value)} value={String(option.value)}>{option.label}</option>
                      ))}
                    </select>
                  ) : field.type === "multiselect" ? (
                    <select {...common} multiple size={Math.min(8, field.options?.length ?? 4)} value={(values[field.name] as unknown[]).map(String)}
                      onChange={(e) => set(field.name, Array.from(e.target.selectedOptions).map((o) => o.value))} className={cx(INPUT, "w-full")}>
                      {field.options?.map((option) => (
                        <option key={String(option.value)} value={String(option.value)}>{option.label}</option>
                      ))}
                    </select>
                  ) : field.type === "textarea" ? (
                    <textarea {...common} value={String(values[field.name] ?? "")} onChange={(e) => set(field.name, e.target.value)} rows={3} placeholder={field.placeholder} className={cx(INPUT, "w-full")} />
                  ) : (
                    <input {...common} type={field.type ?? "text"} value={String(values[field.name] ?? "")} onChange={(e) => set(field.name, e.target.value)}
                      min={field.min} max={field.max} step={field.step} placeholder={field.placeholder} autoComplete={field.autoComplete ?? "off"} className={cx(INPUT, "w-full")} />
                  )}
                  {field.hint && <p id={`${id}-hint`} className="text-xs text-slate-500">{field.hint}</p>}
                </>
              )}
              {error && <p id={`${id}-error`} role="alert" className="text-sm text-red-700">{t(error)}</p>}
            </div>
          );
        })}
      </div>
      <button type="submit" disabled={pending} className={buttonClass(variant)}>
        {pending ? t("Please wait...") : submitLabel}
      </button>
    </form>
  );
}
