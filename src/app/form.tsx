"use client";

import { useActionState, useId } from "react";
import { useT } from "@/components/i18n-provider";
import { PasswordInput } from "@/components/password-input";
import { buttonClass, cx, INPUT, Notice } from "@/components/ui";
import type { FormState } from "@/lib/submit";

type SharedProps = { name: string; label: string; hint?: string };
type InputProps = SharedProps &
  Omit<React.ComponentProps<"input">, "name"> & { options?: undefined };
type SelectProps = SharedProps & {
  options: { value: string; label: string }[];
  defaultValue?: string;
  required?: boolean;
};

type FormProps = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  fields?: (InputProps | SelectProps)[];
  submitLabel: string;
  secondary?: boolean;
};

const CONTROL_STYLE = cx(INPUT, "w-full");

export function Form({ action, fields = [], submitLabel, secondary }: FormProps) {
  const t = useT();
  const [state, formAction, pending] = useActionState(action, {});
  // Next.js keeps the previous page hidden, so two forms can exist at once.
  const formId = useId();
  return (
    <form action={formAction} className="space-y-4">
      {state.message && <Notice tone="red">{t(state.message)}</Notice>}
      {state.success && <Notice tone="green">{t(state.success)}</Notice>}
      {fields.map(({ name, label, hint, ...field }) => {
        const id = `${formId}-${name}`;
        const error = state.errors?.[name];
        const value = state.values?.[name] ?? field.defaultValue;
        const shared = {
          id,
          name,
          defaultValue: value,
          "aria-invalid": error ? true : undefined,
          "aria-describedby":
            [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") ||
            undefined,
          className: CONTROL_STYLE,
        };
        return (
          <div key={name} className="space-y-1">
            <label htmlFor={id} className="block text-sm font-medium text-slate-800">
              {label}
            </label>
            {field.options ? (
              // A new key makes React keep the choice after an error.
              <select key={String(value)} {...shared} required={field.required}>
                {field.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : field.type === "password" ? (
              <PasswordInput {...field} {...shared} />
            ) : (
              <input {...field} {...shared} />
            )}
            {hint && (
              <p id={`${id}-hint`} className="text-xs text-slate-500">
                {hint}
              </p>
            )}
            {error && (
              <p
                id={`${id}-error`}
                role="alert"
                className="text-sm text-red-700"
              >
                {t(error)}
              </p>
            )}
          </div>
        );
      })}
      <button type="submit" disabled={pending} className={cx(buttonClass(secondary ? "secondary" : "primary"), !secondary && "w-full py-2.5")}>
        {pending ? t("Please wait...") : submitLabel}
      </button>
    </form>
  );
}
