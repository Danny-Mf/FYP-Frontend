import { Notice, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, getBranches, MANAGERS, query, requireUser, STOCK_STAFF } from "@/lib/session";
import type { CellOption, Page, Product, Supplier } from "@/lib/types";
import { RestockForm } from "./restock-form";

export default async function RestockPage({ searchParams }: PageProps<"/restock">) {
  const user = await requireUser(STOCK_STAFF);
  const t = await getT();
  const { product } = (await searchParams) as { product?: string };
  const branch = await currentBranch();
  const branches = (await getBranches()).filter((b) => b.is_active);
  if (!branch && branches.length > 1) {
    return (
      <>
        <PageHeader title={t("Restock")} />
        <Notice>{t("Choose the branch receiving the delivery in the top bar.")}</Notice>
      </>
    );
  }
  const [products, cells, suppliers] = await Promise.all([
    getAsUser<Page<Product>>(`/products${query({ page_size: 500, branch_id: branch })}`),
    getAsUser<CellOption[]>(`/layout/cells${query({ branch_id: branch })}`),
    getAsUser<Supplier[]>("/suppliers"),
  ]);
  return (
    <>
      <PageHeader title={t("Restock")} description={t("Record a delivery. Each product becomes a batch with its location, prices and, for perishable products, its expiry date.")} />
      <RestockForm
        branchId={branch ?? branches[0]?.id}
        products={products.items}
        cells={cells.filter((c) => c.is_active)}
        suppliers={suppliers.filter((s) => s.is_active)}
        isManager={MANAGERS.includes(user.role)}
        startWith={product ? Number(product) : undefined}
      />
    </>
  );
}
