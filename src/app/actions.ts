"use server";

import { redirect } from "next/navigation";
import { callApi } from "@/lib/api";
import { saveSession, startPage } from "@/lib/session";
import { type FormState, readErrors, readField, UNAVAILABLE } from "@/lib/submit";

const SIGNUP_ERRORS: Record<string, string> = {
  organisation_name: "Enter the shop name.",
  contact_email: "Enter a valid email address.",
  phone: "Enter a phone number of up to 30 characters.",
  mall: "Enter up to 200 characters.",
  floor_unit: "Enter up to 50 characters.",
  tin: "Enter up to 20 characters.",
  branch_name: "Enter the branch name.",
  full_name: "Enter your full name.",
  email: "Enter a valid email address.",
  username: "Use 3 to 50 letters, digits, dots, dashes or underscores, starting with a letter.",
  user_phone: "Enter a valid phone number.",
  password: "Use between 8 and 128 characters.",
};

async function post(path: string, body: unknown): Promise<Response | null> {
  try {
    return await callApi(path, { method: "POST", body });
  } catch {
    return null;
  }
}

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const fields = Object.fromEntries(Object.keys(SIGNUP_ERRORS).map((name) => [name, readField(formData, name)]));
  const { password, ...values } = fields;
  const optional = ["phone", "mall", "floor_unit", "tin", "username", "user_phone"];
  const body: Record<string, string | null> = { ...values, password };
  for (const name of optional) body[name] = values[name].trim() || null;
  const response = await post("/auth/signup", body);

  if (!response) return { values, message: UNAVAILABLE };
  if (!response.ok) return { values, ...(await readErrors(response, SIGNUP_ERRORS)) };

  await saveSession(await response.json());
  redirect("/");
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const values = { login: readField(formData, "login") };
  const response = await post("/auth/login", { ...values, password: readField(formData, "password") });

  if (!response) return { values, message: UNAVAILABLE };
  if (response.status === 401 || response.status === 422) {
    return { values, message: "The login or password is incorrect." };
  }
  if (!response.ok) return { values, ...(await readErrors(response, {})) };

  const session = await response.json();
  await saveSession(session);
  redirect(startPage(session));
}

/** Send a one-time code for a forgotten password (FR-06). */
export async function requestCode(_: FormState, formData: FormData): Promise<FormState> {
  const values = { login: readField(formData, "login") };
  const response = await post("/auth/forgot-password", values);
  if (!response) return { values, message: UNAVAILABLE };
  if (!response.ok) return { values, ...(await readErrors(response, {})) };
  return { values, success: "If the account exists, a 6-digit code has been sent by email and SMS. It works for 15 minutes." };
}

export async function resetPassword(_: FormState, formData: FormData): Promise<FormState> {
  const values = { login: readField(formData, "login") };
  const response = await post("/auth/reset-password", {
    ...values, code: readField(formData, "code").trim(), new_password: readField(formData, "new_password"),
  });
  if (!response) return { values, message: UNAVAILABLE };
  if (!response.ok) {
    return { values, ...(await readErrors(response, { code: "Enter the 6-digit code.", new_password: "Use between 8 and 128 characters." })) };
  }
  redirect("/login?reset=1");
}
