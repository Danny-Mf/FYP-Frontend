"use server";

import { redirect } from "next/navigation";
import { callApi } from "@/lib/api";
import { saveSession, startPage } from "@/lib/session";
import { type FormState, readErrors, readField, UNAVAILABLE } from "@/lib/submit";

const SIGNUP_ERRORS: Record<string, string> = {
  organisation_name: "Enter the supermarket name.",
  contact_email: "Enter a valid email address.",
  phone: "Enter a phone number of up to 30 characters.",
  branch_name: "Enter the branch name.",
  full_name: "Enter your full name.",
  email: "Enter a valid email address.",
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
  const fields = Object.fromEntries(
    Object.keys(SIGNUP_ERRORS).map((name) => [name, readField(formData, name)]),
  );
  const { password, ...values } = fields;
  const response = await post("/auth/signup", {
    ...values,
    phone: values.phone.trim() || null,
    password,
  });

  if (!response) return { values, message: UNAVAILABLE };
  if (!response.ok) return { values, ...(await readErrors(response, SIGNUP_ERRORS)) };

  await saveSession(await response.json());
  redirect("/");
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const values = { email: readField(formData, "email") };
  const response = await post("/auth/login", {
    ...values,
    password: readField(formData, "password"),
  });

  if (!response) return { values, message: UNAVAILABLE };
  if (response.status === 401 || response.status === 422) {
    return { values, message: "Email or password is incorrect." };
  }
  if (!response.ok) return { values, ...(await readErrors(response, {})) };

  const session = await response.json();
  await saveSession(session);
  redirect(startPage(session));
}
