import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { Badge, ButtonLink, Card, DataTable, PageHeader, Tabs } from "@/components/ui";
import { date, money, words } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, getCurrentUser, MANAGERS, query, requireUser, STOCK_STAFF } from "@/lib/session";

type Removal = { id: number; type: string; batch_id: number; product_id: number; product_name: string; cell_code: string; quantity: number; reason: string; method: string | null; witness: string | null; supplier_name: string | null; credit_value: number; loss_value: number; removal_date: string; status: string; requested_by_name: string; decided_by_name: string | null; expiry_date: string | null };

/** Damage, disposals and supplier returns, each valued as a loss at cost (FR-81 to FR-84). */
export default async function LossesPage({ searchParams }: PageProps<"/losses">) {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const user = await getCurrentUser();
  const { type, status } = (await searchParams) as { type?: string; status?: string };
  const branch = await currentBranch();
  const rows = await getAsUser<Removal[]>(`/removals${query({ branch_id: branch, type, status })}`);
  const total = rows.filter((r) => r.status === "approved").reduce((s, r) => s + r.loss_value, 0);
  const manager = user && MANAGERS.includes(user.role);
  const active = `/losses${type ? `?type=${type}` : status ? `?status=${status}` : ""}`;
  return (
    <>
      <PageHeader title={t("Damage, disposal and returns")} description={t("Losses shown: {value} at cost.", { value: money(total) })}
        actions={<ButtonLink href="/losses/new">{t("Record")}</ButtonLink>} />
      <Tabs active={active} items={[
        { href: "/losses", label: t("All") }, { href: "/losses?status=pending", label: t("Waiting for approval") },
        { href: "/losses?type=damage", label: t("Damage") }, { href: "/losses?type=disposal", label: t("Disposal") },
        { href: "/losses?type=supplier_return", label: t("Supplier returns") },
      ]} />
      <Card padded={false}>
        <DataTable empty={t("Nothing recorded.")} rows={rows} columns={[
          { key: "removal_date", label: t("Date"), render: (r) => date(r.removal_date) },
          { key: "type", label: t("Type"), render: (r) => t(words(r.type)) },
          { key: "product_name", label: t("Product"), render: (r) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/batches/${r.batch_id}`}>{r.product_name}</Link> },
          { key: "quantity", label: t("Units"), align: "right" },
          { key: "details", label: t("Details"), render: (r) => <span className="text-xs">{r.reason}{r.method && ` · ${t(words(r.method))}`}{r.witness && ` · ${t("witness")}: ${r.witness}`}{r.supplier_name && ` · ${r.supplier_name}`}</span> },
          { key: "loss_value", label: t("Loss"), align: "right", render: (r) => <>{money(r.loss_value)}{r.credit_value > 0 && <p className="text-xs text-slate-500">{t("credit {value}", { value: money(r.credit_value) })}</p>}</> },
          { key: "status", label: t("Status"), render: (r) => <Badge tone={r.status === "approved" ? "green" : r.status === "pending" ? "amber" : "grey"}>{t(words(r.status))}</Badge> },
          { key: "act", label: "", align: "right", render: (r) => manager && r.status === "pending" && <span className="flex justify-end gap-2">
            <ActionButton path={`/removals/${r.id}/decision`} body={{ approve: true }} label={t("Approve")} variant="primary" confirm={t("Remove these units from stock and record the loss?")} />
            <ActionButton path={`/removals/${r.id}/decision`} body={{ approve: false }} label={t("Reject")} variant="danger" askReason={{ field: "note", prompt: t("Why is it rejected?") }} />
          </span> },
        ]} />
      </Card>
    </>
  );
}
