import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { PrintButton } from "@/components/print-button";
import { Badge, Card, DetailList, Notice, PageHeader } from "@/components/ui";
import { dateTime, money, words } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, MANAGERS, requireUser, STOCK_STAFF } from "@/lib/session";
import type { Count } from "../page";
import { CountSheet } from "./count-sheet";

export type Line = { id: number; batch_id: number; product_id: number; product_code: string; product_name: string; cell_id: number; cell_code: string; expiry_date: string | null; expected: number; counted: number | null; variance: number | null; variance_value: number | null; reason: string | null };

export default async function CountPage({ params }: PageProps<"/counts/[id]">) {
  const user = await requireUser(STOCK_STAFF);
  const t = await getT();
  const { id } = await params;
  const count = await getAsUser<Count & { lines: Line[] }>(`/counts/${Number(id)}`);
  const manager = MANAGERS.includes(user.role);
  return (
    <>
      <PageHeader title={t("Count #{id}: {scope}", { id: count.id, scope: count.scope_label })}
        description={<Link href="/counts" className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">← {t("All counts")}</Link>}
        actions={<PrintButton label={t("Print count sheet")} />} />
      <Card>
        <DetailList items={[
          [t("Status"), <Badge key="s" tone={count.status === "approved" ? "green" : count.status === "submitted" ? "amber" : "blue"}>{t(words(count.status))}</Badge>],
          [t("Started"), `${dateTime(count.created_at)}, ${count.started_by_name}`],
          [t("Counted"), `${count.lines_counted} / ${count.lines_total}`],
          [t("Variance"), `${count.variance_units} ${t("units")}, ${money(count.variance_value)}`],
          [t("Decision"), count.decided_at ? `${dateTime(count.decided_at)}${count.decision_note ? `: ${count.decision_note}` : ""}` : "-"],
        ]} />
      </Card>
      {count.status === "submitted" && (
        manager ? (
          <Notice tone="amber">
            <p className="mb-2">{t("Approving posts every difference as a stock adjustment. Each difference needs a reason: on its line, or in the note.")}</p>
            <span className="flex flex-wrap gap-2">
              <ActionButton path={`/counts/${count.id}/decision`} body={{ approve: true }} label={t("Approve and post adjustments")} variant="primary"
                askReason={{ field: "note", prompt: t("A note for the adjustments (used for lines without a reason):") }} />
              <ActionButton path={`/counts/${count.id}/decision`} body={{ approve: false }} label={t("Reject")} variant="danger" askReason={{ field: "note", prompt: t("Why is it rejected?"), required: true }} />
            </span>
          </Notice>
        ) : <Notice>{t("Submitted. A manager will review the differences.")}</Notice>
      )}
      <CountSheet countId={count.id} lines={count.lines} open={count.status === "counting"} />
    </>
  );
}
