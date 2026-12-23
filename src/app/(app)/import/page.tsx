import { Download } from "lucide-react";
import { buttonClass, Card, Notice, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getBranches, MANAGERS, query, requireUser, STOCK_STAFF } from "@/lib/session";
import { Uploader } from "./uploader";

/** Upload products, stock and past sales from Excel. */
export default async function ImportPage() {
  const user = await requireUser(STOCK_STAFF);
  const t = await getT();
  const branch = await currentBranch();
  const multi = !branch && (await getBranches()).filter((b) => b.is_active).length > 1;
  const kinds = [
    { kind: "products", title: t("Products"), text: t("Add many products at once. Categories that do not exist yet are created (managers only).") },
    { kind: "stock", title: t("Stock (restock)"), text: t("Record deliveries: each row becomes a batch in a cell of this branch. The same checks as the restock screen apply.") },
    ...(MANAGERS.includes(user.role) ? [{ kind: "sales_history", title: t("Past sales"), text: t("Daily units sold before you used this system. Forecasts use them, so they are accurate from the start.") }] : []),
  ];
  return (
    <>
      <PageHeader title={t("Excel import")} description={t("Download a template, fill it in, then upload it. Every row is checked first, and nothing is saved unless every row is valid.")} />
      {multi && <Notice>{t("Choose a branch in the top bar before importing stock or past sales.")}</Notice>}
      <div className="grid gap-6 lg:grid-cols-3">
        {kinds.map((k) => (
          <Card key={k.kind} title={k.title}>
            <p className="mb-4 text-sm text-slate-600">{k.text}</p>
            <a href={`/api/download${query({ path: `/imports/templates/${k.kind}` })}`} className={buttonClass("secondary", "sm")}><Download className="size-4" />{t("Download template")}</a>
            <div className="mt-4"><Uploader kind={k.kind} branchId={branch} /></div>
          </Card>
        ))}
      </div>
    </>
  );
}
