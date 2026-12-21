"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ApiOptions } from "@/lib/api";
import { callApiAsUser } from "@/lib/session";
import { type FormState, readErrors, readField, UNAVAILABLE } from "@/lib/submit";

const PASSWORD_ERROR = "Use between 8 and 128 characters.";

/** Send a change to the backend. Returns null when it worked. */
async function send(
  method: ApiOptions["method"],
  path: string,
  body: unknown,
  fieldErrors: Record<string, string> = {},
): Promise<FormState | null> {
  let response: Response;
  try {
    response = await callApiAsUser(path, { method, body });
  } catch {
    return { message: UNAVAILABLE };
  }
  if (response.status === 401) redirect("/login");
  if (!response.ok) return readErrors(response, fieldErrors);
  // Also refreshes the menu, which otherwise stays as it was between pages.
  revalidatePath("/", "layout");
  return null;
}

export async function saveBranch(
  id: number | null,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = {
    name: readField(formData, "name"),
    location: readField(formData, "location"),
  };
  const problem = await send(
    id === null ? "POST" : "PUT",
    id === null ? "/branches" : `/branches/${Number(id)}`,
    { name: values.name, location: values.location.trim() || null },
    {
      name: "Enter the branch name.",
      location: "Enter a location of up to 300 characters.",
    },
  );
  if (problem) return { values, ...problem };
  redirect("/branches");
}

export async function setBranchActive(
  id: number,
  isActive: boolean,
): Promise<FormState> {
  const problem = await send("PUT", `/branches/${Number(id)}/active`, {
    is_active: isActive,
  });
  if (problem) return problem;
  redirect("/branches");
}

export async function saveStaff(
  id: number | null,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = {
    full_name: readField(formData, "full_name"),
    email: readField(formData, "email"),
    role: readField(formData, "role"),
    branch_id: readField(formData, "branch_id"),
  };
  const body = {
    ...values,
    branch_id: values.branch_id === "" ? null : Number(values.branch_id),
  };
  const problem = await send(
    id === null ? "POST" : "PUT",
    id === null ? "/staff" : `/staff/${Number(id)}`,
    id === null ? { ...body, password: readField(formData, "password") } : body,
    {
      full_name: "Enter the full name.",
      email: "Enter a valid email address.",
      role: "Choose a role.",
      branch_id:
        "Choose one branch for a stock keeper or cashier, and all branches for an admin.",
      password: PASSWORD_ERROR,
    },
  );
  if (problem) return { values, ...problem };
  redirect("/staff");
}

export async function setStaffActive(
  id: number,
  isActive: boolean,
): Promise<FormState> {
  const problem = await send("PUT", `/staff/${Number(id)}/active`, {
    is_active: isActive,
  });
  if (problem) return problem;
  redirect("/staff");
}

export async function setTemporaryPassword(
  id: number,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const problem = await send(
    "PUT",
    `/staff/${Number(id)}/password`,
    { password: readField(formData, "password") },
    { password: PASSWORD_ERROR },
  );
  return (
    problem ?? {
      success:
        "Temporary password saved. They must change it the next time they log in.",
    }
  );
}

export async function changePassword(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const problem = await send(
    "POST",
    "/auth/change-password",
    {
      current_password: readField(formData, "current_password"),
      new_password: readField(formData, "new_password"),
    },
    {
      current_password: "Enter your current password.",
      new_password: PASSWORD_ERROR,
    },
  );
  if (problem) return problem;
  redirect("/");
}
