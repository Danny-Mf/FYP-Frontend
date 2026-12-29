import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { Badge, Card, DataTable, PageHeader, Tabs } from "@/components/ui";
import { dateTime, money, words } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, MANAGERS, query, requireUser } from "@/lib/session";
import type { PriceChange } from "@/lib/types";

export default async function PricesPage({ searchParams }: PageProps<"/prices">) {
  await requireUser(MANAGERS);
  const t = await getT();
  const { status = "" } = (await searchParams) as { status?: string };
  const changes = await getAsUser<PriceChange[]>(`/price-changes${query({ status })}`);
  const tabs = [["", t("All")], ["scheduled", t("Scheduled")], ["pending_approval", t("Waiting for approval")], ["applied", t("Applied")]];
  return (
    <>
      <PageHeader title={t("Price changes")} description={t("Every selling price change, now or from a set date, with who made it. Change a price from the product's page.")} />
      <Tabs active={`/prices${status ? `?status=${status}` : ""}`} items={tabs.map(([value, label]) => ({ href: `/prices${value ? `?status=${value}` : ""}`, label }))} />
      <Card padded={false}>
        <DataTable
          empty={t("No price changes.")}
          rows={changes}
          columns={[
            { key: "product_name", label: t("Product"), render: (c) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/products/${c.product_id}`}>{c.product_name}</Link> },
            { key: "change", label: t("Change"), render: (c) => <span className="tabular-nums">{money(c.old_price)} → <b>{money(c.new_price)}</b></span> },
            { key: "effective_from", label: t("Effective"), render: (c) => dateTime(c.applied_at ?? c.effective_from) },
            { key: "status", label: t("Status"), render: (c) => <Badge tone={c.status === "applied" ? "green" : ["scheduled", "pending_approval"].includes(c.status) ? "amber" : "grey"}>{t(words(c.status))}</Badge> },
            { key: "reason", label: t("Reason"), render: (c) => c.reason ?? "-" },
            { key: "requested_by_name", label: t("By") },
            { key: "actions", label: "", align: "right", render: (c) => (
              <span className="flex justify-end gap-2">
                {c.status === "pending_approval" && <ActionButton path={`/price-changes/${c.id}/decision`} body={{ approve: true }} label={t("Approve")} variant="primary" />}
                {["scheduled", "pending_approval"].includes(c.status) && <ActionButton path={`/price-changes/${c.id}/cancel`} label={t("Cancel")} variant="danger" confirm={t("Cancel this price change?")} />}
              </span>
            ) },
          ]}
        />
      </Card>
    </>
  );
}
