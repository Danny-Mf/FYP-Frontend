import { JsonForm } from "@/components/json-form";
import { Card, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { getAsUser, MANAGERS, requireUser } from "@/lib/session";
import type { Page, Product } from "@/lib/types";
import { supplierFields } from "../supplier-fields";

export default async function NewSupplierPage() {
  await requireUser(MANAGERS);
  const t = await getT();
  const products = await getAsUser<Page<Product>>("/products?page_size=500");
  return (
    <>
      <PageHeader title={t("Add supplier")} />
      <Card className="max-w-3xl">
        <JsonForm method="POST" path="/suppliers" submitLabel={t("Add supplier")} redirectTo="/suppliers/{id}" columns={2} fields={supplierFields(t, products.items)} />
      </Card>
    </>
  );
}
