import { ActionButton } from "@/components/action-button";
import { Badge, Card, DataTable, PageHeader, Tabs } from "@/components/ui";
import { dateTime, words } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, query, requireUser } from "@/lib/session";

type Message = { id: number; organisation_id: number | null; channel: string; recipient: string; subject: string; body: string; status: string; error: string | null; created_at: string; sent_at: string | null };

/** Every email and SMS, sent or not (FR-86, FR-87, FR-06). */
export default async function OutboxPage({ searchParams }: PageProps<"/admin/outbox">) {
  await requireUser(["system_admin"]);
  const t = await getT();
  const { status } = (await searchParams) as { status?: string };
  const messages = await getAsUser<Message[]>(`/platform/outbox${query({ status, limit: 300 })}`);
  return (
    <>
      <PageHeader title={t("Email and SMS")} description={t("Without an email server or SMS gateway, messages wait here with the status \"not configured\".")} />
      <Tabs active={status ? `/admin/outbox?status=${status}` : "/admin/outbox"} items={[
        { href: "/admin/outbox", label: t("All") }, { href: "/admin/outbox?status=failed", label: t("Failed") },
        { href: "/admin/outbox?status=not_configured", label: t("Not configured") }, { href: "/admin/outbox?status=sent", label: t("Sent") },
      ]} />
      <Card padded={false}>
        <DataTable empty={t("No messages.")} rows={messages} columns={[
          { key: "created_at", label: t("When"), render: (m) => dateTime(m.created_at) },
          { key: "channel", label: t("Channel"), render: (m) => <Badge tone="blue">{m.channel.toUpperCase()}</Badge> },
          { key: "recipient", label: t("To"), className: "font-mono text-xs" },
          { key: "subject", label: t("Message"), render: (m) => <><p className="font-medium">{m.subject}</p><p className="max-w-xl whitespace-pre-line text-xs text-slate-600">{m.body}</p></> },
          { key: "status", label: t("Status"), render: (m) => <><Badge tone={m.status === "sent" ? "green" : m.status === "failed" ? "red" : "amber"}>{t(words(m.status))}</Badge>{m.error && <p className="text-xs text-red-700">{m.error}</p>}</> },
          { key: "r", label: "", align: "right", render: (m) => m.status === "failed" && <ActionButton path={`/platform/outbox/${m.id}/retry`} label={t("Retry")} /> },
        ]} />
      </Card>
    </>
  );
}
