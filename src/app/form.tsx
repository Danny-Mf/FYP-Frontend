"use client";

import { useActionState, useId } from "react";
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

const CONTROL_STYLE =
  "w-full rounded border border-gray-500 bg-background px-3 py-2";

export function Form({ action, fields = [], submitLabel, secondary }: FormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  // Next.js keeps the previous page hidden, so two forms can exist at once.
  const formId = useId();
  return (
    <form action={formAction} className="space-y-4">
      {state.message && (
        <p role="alert" className="text-red-700 dark:text-red-400">
          {state.message}
        </p>
      )}
      {state.success && (
        <p role="status" className="text-green-700 dark:text-green-400">
          {state.success}
        </p>
      )}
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
            <label htmlFor={id} className="block font-medium">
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
            ) : (
              <input {...field} {...shared} />
            )}
            {hint && (
              <p id={`${id}-hint`} className="text-sm opacity-75">
                {hint}
              </p>
            )}
            {error && (
              <p
                id={`${id}-error`}
                role="alert"
                className="text-sm text-red-700 dark:text-red-400"
              >
                {error}
              </p>
            )}
          </div>
        );
      })}
      <button
        type="submit"
        disabled={pending}
        className={`rounded px-4 py-2 font-medium disabled:opacity-60 ${
          secondary
            ? "border border-gray-500"
            : "w-full bg-green-700 text-white hover:bg-green-800"
        }`}
      >
        {pending ? "Please wait..." : submitLabel}
      </button>
    </form>
  );
}
