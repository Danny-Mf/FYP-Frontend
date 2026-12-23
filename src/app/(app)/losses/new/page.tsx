import { Card, Notice, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, MANAGERS, query, requireUser, STOCK_STAFF } from "@/lib/session";
import type { Batch, Page, Supplier } from "@/lib/types";
import { RemovalForm } from "./removal-form";

export default async function NewRemovalPage({ searchParams }: PageProps<"/losses/new">) {
  const user = await requireUser(STOCK_STAFF);
  const t = await getT();
  const { batch, type, recommendation } = (await searchParams) as { batch?: string; type?: string; recommendation?: string };
  const branch = await currentBranch();
  const [batches, suppliers] = await Promise.all([
    getAsUser<Page<Batch>>(`/batches${query({ branch_id: branch, page_size: 500 })}`),
    getAsUser<Supplier[]>("/suppliers"),
  ]);
  return (
    <>
      <PageHeader title={t("Record damage, disposal or return")} />
      {!MANAGERS.includes(user.role) && <Notice>{t("Disposals wait for a manager's approval before stock changes. Damage and supplier returns are recorded at once.")}</Notice>}
      <Card className="max-w-3xl">
        <RemovalForm batches={batches.items.filter((b) => b.qty_remaining > 0)} suppliers={suppliers.filter((s) => s.is_active)}
          startBatch={batch ? Number(batch) : undefined} startType={type} recommendationId={recommendation ? Number(recommendation) : undefined} />
      </Card>
    </>
  );
}
