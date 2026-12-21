"use client";

import { useActionState, useId } from "react";
import type { FormState } from "./actions";

export type FieldProps = Omit<React.ComponentProps<"input">, "name"> & {
  name: string;
  label: string;
};

type FormProps = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  fields: FieldProps[];
  submitLabel: string;
};

export function Form({ action, fields, submitLabel }: FormProps) {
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
      {fields.map(({ name, label, ...input }) => {
        const id = `${formId}-${name}`;
        const error = state.errors?.[name];
        return (
          <div key={name} className="space-y-1">
            <label htmlFor={id} className="block font-medium">
              {label}
            </label>
            <input
              {...input}
              id={id}
              name={name}
              defaultValue={state.values?.[name]}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              className="w-full rounded border border-gray-500 px-3 py-2"
            />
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
        className="w-full rounded bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 disabled:opacity-60"
      >
        {pending ? "Please wait..." : submitLabel}
      </button>
    </form>
  );
}
