import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { login } from "../actions";
import { Form } from "../form";
import { RedirectIfLoggedIn } from "../redirect-if-logged-in";

export const metadata: Metadata = { title: "Log in | Supermarket Expiry System" };

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-md space-y-6 p-8">
      <Suspense>
        <RedirectIfLoggedIn />
      </Suspense>
      <h1 className="text-2xl font-semibold">Log in</h1>
      <Form
        action={login}
        submitLabel="Log in"
        fields={[
          {
            name: "email",
            label: "Email",
            type: "email",
            autoComplete: "username",
            required: true,
          },
          {
            name: "password",
            label: "Password",
            type: "password",
            autoComplete: "current-password",
            required: true,
          },
        ]}
      />
      <p>
        New supermarket?{" "}
        <Link href="/signup" className="underline">
          Sign up
        </Link>
      </p>
    </main>
  );
}
