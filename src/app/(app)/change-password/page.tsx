import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Form } from "@/app/form";
import { getCurrentUser } from "@/lib/session";
import { changePassword } from "../actions";

export const metadata: Metadata = {
  title: "Change password | Supermarket Expiry System",
};

export default async function ChangePasswordPage() {
  // Not requireUser, because that sends people with a temporary password here.
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <div className="max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">Change password</h1>
      {user.must_change_password && (
        <p>You have a temporary password. Choose your own to continue.</p>
      )}
      <Form
        action={changePassword}
        submitLabel="Change password"
        fields={[
          {
            name: "current_password",
            label: user.must_change_password ? "Temporary password" : "Current password",
            type: "password",
            autoComplete: "current-password",
            required: true,
          },
          {
            name: "new_password",
            label: "New password",
            hint: "At least 8 characters. Your other devices will be logged out.",
            type: "password",
            autoComplete: "new-password",
            minLength: 8,
            maxLength: 128,
            required: true,
          },
        ]}
      />
    </div>
  );
}
