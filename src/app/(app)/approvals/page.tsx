import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { Badge, ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, MANAGERS, query, requireUser } from "@/lib/session";

type Approval = { kind: string; id: number; branch_id: number; title: string; details: string; requested_by: string; created_at: string; link: string };

const KINDS: Record<string, string> = {
  price_change: "Price change",
  batch_acceptance: "Short shelf life",
  void: "Void sale",
  customer_return: "Customer return",
  disposal: "Disposal",
  stock_count: "Stock count",
};

export default async function ApprovalsPage() {
  await requireUser(MANAGERS);
  const t = await getT();
  const branch = await currentBranch();
  const approvals = await getAsUser<Approval[]>(`/approvals${query({ branch_id: branch })}`);

  function actions(a: Approval) {
    switch (a.kind) {
      case "price_change":
        return <>
          <ActionButton path={`/price-changes/${a.id}/decision`} body={{ approve: true }} label={t("Approve")} variant="primary" />
          <ActionButton path={`/price-changes/${a.id}/decision`} body={{ approve: false }} label={t("Reject")} variant="danger" askReason={{ field: "note", prompt: t("Why is it rejected?") }} />
        </>;
      case "batch_acceptance":
        return <>
          <ActionButton path={`/batches/${a.id}/acceptance`} body={{ accept: true }} label={t("Accept batch")} variant="primary" />
          <ActionButton path={`/batches/${a.id}/acceptance`} body={{ accept: false }} label={t("Reject for return")} variant="danger" askReason={{ field: "note", prompt: t("Why is it rejected?") }} />
        </>;
      case "void":
        return <>
          <ActionButton path={`/sales/${a.id}/void-decision`} body={{ approve: true }} label={t("Approve void")} variant="primary" confirm={t("Void this sale and put its units back into stock?")} />
          <ActionButton path={`/sales/${a.id}/void-decision`} body={{ approve: false }} label={t("Keep the sale")} />
        </>;
      case "customer_return":
        return <>
          <ActionButton path={`/returns/${a.id}/decision`} body={{ restock: true }} label={t("Back to stock")} variant="primary" />
          <ActionButton path={`/returns/${a.id}/decision`} body={{ restock: false }} label={t("Record as damaged")} variant="danger" />
        </>;
      case "disposal":
        return <>
          <ActionButton path={`/removals/${a.id}/decision`} body={{ approve: true }} label={t("Approve disposal")} variant="primary" confirm={t("Remove these units from stock and record the loss?")} />
          <ActionButton path={`/removals/${a.id}/decision`} body={{ approve: false }} label={t("Reject")} variant="danger" askReason={{ field: "note", prompt: t("Why is it rejected?") }} />
        </>;
      default:
        return <ButtonLink href={a.link} size="sm">{t("Review")}</ButtonLink>;
    }
  }

  return (
    <>
      <PageHeader title={t("Approvals")} description={t("Everything that needs a manager's decision: prices below cost, short shelf life, voids, returns, disposals and stock counts.")}
        actions={<ButtonLink href="/recommendations" variant="secondary">{t("Selling strategies")}</ButtonLink>} />
      {approvals.length === 0 ? <EmptyState text={t("Nothing is waiting for your approval.")} /> : (
        <div className="space-y-3">
          {approvals.map((a) => (
            <Card key={`${a.kind}-${a.id}`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <p className="flex flex-wrap items-center gap-2"><Badge tone="amber">{t(KINDS[a.kind] ?? a.kind)}</Badge><span className="font-semibold">{a.title}</span></p>
                  <p className="text-sm text-slate-700">{a.details}</p>
                  <p className="text-xs text-slate-500">{t("Requested by {name}, {when}", { name: a.requested_by || "-", when: dateTime(a.created_at) })} · <Link href={a.link} className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">{t("Details")}</Link></p>
                </div>
                <div className="flex flex-wrap gap-2">{actions(a)}</div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
