import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signup } from "../actions";
import { Form } from "../form";
import { RedirectIfLoggedIn } from "../redirect-if-logged-in";

export const metadata: Metadata = { title: "Sign up | Supermarket Expiry System" };

export default function SignupPage() {
  return (
    <main className="mx-auto w-full max-w-md space-y-6 p-8">
      <Suspense>
        <RedirectIfLoggedIn />
      </Suspense>
      <h1 className="text-2xl font-semibold">Register your supermarket</h1>
      <Form
        action={signup}
        submitLabel="Sign up"
        fields={[
          {
            name: "organisation_name",
            label: "Supermarket name",
            autoComplete: "organization",
            maxLength: 200,
            required: true,
          },
          {
            name: "contact_email",
            label: "Supermarket contact email",
            type: "email",
            required: true,
          },
          {
            name: "phone",
            label: "Phone (optional)",
            type: "tel",
            autoComplete: "tel",
            maxLength: 30,
          },
          {
            name: "branch_name",
            label: "First branch name",
            maxLength: 200,
            required: true,
          },
          {
            name: "full_name",
            label: "Your full name",
            autoComplete: "name",
            maxLength: 200,
            required: true,
          },
          {
            name: "email",
            label: "Your email (used to log in)",
            type: "email",
            autoComplete: "username",
            required: true,
          },
          {
            name: "password",
            label: "Password (at least 8 characters)",
            type: "password",
            autoComplete: "new-password",
            minLength: 8,
            maxLength: 128,
            required: true,
          },
        ]}
      />
      <p>
        Already registered?{" "}
        <Link href="/login" className="underline">
          Log in
        </Link>
      </p>
    </main>
  );
}
