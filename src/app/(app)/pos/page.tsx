import { Notice, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { callApiAsUser, currentBranch, getAsUser, getBranches, query, requireUser, SALES_STAFF } from "@/lib/session";
import type { Page, Product } from "@/lib/types";
import { PointOfSale, type Shift } from "./point-of-sale";

export default async function PosPage() {
  const user = await requireUser(SALES_STAFF);
  const t = await getT();
  const branch = await currentBranch();
  const branches = (await getBranches()).filter((b) => b.is_active);
  if (!branch) {
    return <><PageHeader title={t("Point of sale")} /><Notice>{t("Choose the branch you are selling in, in the top bar.")}</Notice></>;
  }
  const shiftResponse = await callApiAsUser("/pos/shifts/current");
  const shift: Shift | null = shiftResponse.status === 200 ? await shiftResponse.json() : null;
  const products = await getAsUser<Page<Product>>(`/products${query({ branch_id: branch, page_size: 500 })}`);
  const settings = await getAsUser<{ name: string; receipt_text: string | null }>("/settings");
  return (
    <PointOfSale
      branchId={branch}
      branchName={branches.find((b) => b.id === branch)?.name ?? ""}
      cashierName={user.full_name}
      shopName={settings.name}
      shift={shift && shift.branch_id === branch ? shift : null}
      otherBranchShift={Boolean(shift && shift.branch_id !== branch)}
      products={products.items.filter((p) => p.is_active).map((p) => ({ id: p.id, code: p.code, name: p.name, price: p.selling_price, stock: p.stock, unit: p.unit }))}
    />
  );
}
