import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { Badge, Card, DataTable, PageHeader, Tabs } from "@/components/ui";
import { dateTime, money, words } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, MANAGERS, query, requireUser, SALES_STAFF } from "@/lib/session";

type Return = { id: number; sale_id: number; product_name: string; quantity: number; refund_amount: number; reason: string; status: string; recorded_by_name: string; created_at: string };

/** Customer returns against their original sale (FR-80). */
export default async function ReturnsPage({ searchParams }: PageProps<"/returns">) {
  const user = await requireUser(SALES_STAFF);
  const t = await getT();
  const { status } = (await searchParams) as { status?: string };
  const branch = await currentBranch();
  const rows = await getAsUser<Return[]>(`/returns${query({ branch_id: branch, status })}`);
  const manager = MANAGERS.includes(user.role);
  return (
    <>
      <PageHeader title={t("Customer returns")} description={t("Record a return from the sale's page. A manager decides whether the item goes back to stock or to damage.")} />
      <Tabs active={status ? `/returns?status=${status}` : "/returns"} items={[{ href: "/returns", label: t("All") }, { href: "/returns?status=pending", label: t("Waiting for a decision") }]} />
      <Card padded={false}>
        <DataTable empty={t("No returns.")} rows={rows} columns={[
          { key: "created_at", label: t("When"), render: (r) => dateTime(r.created_at) },
          { key: "sale_id", label: t("Sale"), render: (r) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/sales/${r.sale_id}`}>#{r.sale_id}</Link> },
          { key: "product_name", label: t("Product") },
          { key: "quantity", label: t("Units"), align: "right" },
          { key: "refund_amount", label: t("Refund"), align: "right", render: (r) => money(r.refund_amount) },
          { key: "reason", label: t("Reason") },
          { key: "status", label: t("Decision"), render: (r) => <Badge tone={r.status === "pending" ? "amber" : r.status === "restocked" ? "green" : "red"}>{t(words(r.status))}</Badge> },
          { key: "act", label: "", align: "right", render: (r) => manager && r.status === "pending" && <span className="flex justify-end gap-2">
            <ActionButton path={`/returns/${r.id}/decision`} body={{ restock: true }} label={t("Back to stock")} variant="primary" />
            <ActionButton path={`/returns/${r.id}/decision`} body={{ restock: false }} label={t("Damaged")} variant="danger" />
          </span> },
        ]} />
      </Card>
    </>
  );
}
