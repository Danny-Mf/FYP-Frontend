import { Card, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, query, requireUser, STOCK_STAFF } from "@/lib/session";
import type { Category, CellOption, Supplier } from "@/lib/types";
import { ProductForm } from "../product-form";
import { productFields } from "../product-fields";

export default async function NewProductPage({ searchParams }: PageProps<"/products/new">) {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const { code, back } = (await searchParams) as { code?: string; back?: string };
  const branch = await currentBranch();
  const [categories, cells, suppliers] = await Promise.all([
    getAsUser<Category[]>("/categories"),
    getAsUser<CellOption[]>(`/layout/cells${query({ branch_id: branch })}`),
    getAsUser<Supplier[]>("/suppliers"),
  ]);
  const fields = productFields(t, categories, cells, suppliers).map((f) => (f.name === "code" && code ? { ...f, defaultValue: code } : f));
  return (
    <>
      <PageHeader title={t("Add product")} description={t("A product is created once, then restocked many times as batches.")} />
      <Card className="max-w-3xl">
        <ProductForm method="POST" path="/products" fields={fields} submitLabel={t("Add product")} redirectTo={back === "restock" ? "/restock" : "/products/{id}"} />
      </Card>
    </>
  );
}
