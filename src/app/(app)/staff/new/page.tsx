import { JsonForm } from "@/components/json-form";
import { Card, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { getBranches, MANAGERS, requireUser } from "@/lib/session";
import { staffFields } from "../staff-fields";

export default async function NewStaffPage() {
  const me = await requireUser(MANAGERS);
  const t = await getT();
  const branches = await getBranches();
  return (
    <>
      <PageHeader title={t("Add staff")} description={t("Give the person a temporary password. They must choose their own when they first log in.")} />
      <Card className="max-w-2xl">
        <JsonForm
          method="POST"
          path="/staff"
          submitLabel={t("Add staff")}
          redirectTo="/staff"
          columns={2}
          fields={[
            ...staffFields(t, branches, me),
            { name: "password", label: t("Temporary password"), hint: t("At least 8 characters."), required: true, min: 8, wide: true },
          ]}
        />
      </Card>
    </>
  );
}
