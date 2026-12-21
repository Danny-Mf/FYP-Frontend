"use server";

import { redirect } from "next/navigation";
import { callApi } from "@/lib/api";
import { endSession, saveSession } from "@/lib/session";

export type FormState = {
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>; // never includes the password
};

const UNAVAILABLE = "Something went wrong. Please try again.";

const SIGNUP_ERRORS: Record<string, string> = {
  organisation_name: "Enter the supermarket name.",
  contact_email: "Enter a valid email address.",
  phone: "Enter a phone number of up to 30 characters.",
  branch_name: "Enter the branch name.",
  full_name: "Enter your full name.",
  email: "Enter a valid email address.",
  password: "Use between 8 and 128 characters.",
};

function read(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

async function post(path: string, body: unknown): Promise<Response | null> {
  try {
    return await callApi(path, { method: "POST", body });
  } catch {
    return null;
  }
}

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const fields = Object.fromEntries(
    Object.keys(SIGNUP_ERRORS).map((name) => [name, read(formData, name)]),
  );
  const { password, ...values } = fields;
  const response = await post("/auth/signup", {
    ...values,
    phone: values.phone.trim() || null,
    password,
  });

  if (response?.status === 409) {
    return { values, errors: { email: "An account with this email already exists." } };
  }
  if (response?.status === 422) {
    const { detail } = (await response.json()) as { detail: { loc: string[] }[] };
    const names = detail.map((problem) => problem.loc[1]);
    return {
      values,
      errors: Object.fromEntries(
        names.map((name) => [name, SIGNUP_ERRORS[name] ?? "Check this field."]),
      ),
    };
  }
  if (!response?.ok) return { values, message: UNAVAILABLE };

  await saveSession(await response.json());
  redirect("/");
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const values = { email: read(formData, "email") };
  const response = await post("/auth/login", {
    ...values,
    password: read(formData, "password"),
  });

  if (response?.status === 401 || response?.status === 422) {
    return { values, message: "Email or password is incorrect." };
  }
  if (response?.status === 429) {
    return { values, message: "Too many failed logins. Try again in 15 minutes." };
  }
  if (!response?.ok) return { values, message: UNAVAILABLE };

  await saveSession(await response.json());
  redirect("/");
}

export async function logout() {
  await endSession();
  redirect("/login");
}
