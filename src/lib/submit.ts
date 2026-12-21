import "server-only";

export type FormState = {
  message?: string;
  success?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>; // never includes a password
};

export const UNAVAILABLE = "Something went wrong. Please try again.";

export function readField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/** Turn a failed backend answer into messages for the form. */
export async function readErrors(
  response: Response,
  fieldErrors: Record<string, string>,
): Promise<FormState> {
  if (response.status === 422) {
    const { detail } = (await response.json()) as { detail: { loc: string[] }[] };
    const names = detail.map((problem) => problem.loc[1]);
    return {
      errors: Object.fromEntries(
        names.map((name) => [name, fieldErrors[name] ?? "Check this field."]),
      ),
    };
  }
  // These answers carry a message written for the user.
  if ([403, 404, 409, 429].includes(response.status)) {
    return { message: (await response.json()).detail };
  }
  return { message: UNAVAILABLE };
}
