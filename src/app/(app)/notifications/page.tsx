import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, requireUser } from "@/lib/session";

type Notification = { id: number; kind: string; severity: "info" | "warning" | "critical"; title: string; body: string; link: string | null; read_at: string | null; created_at: string };

export default async function NotificationsPage() {
  await requireUser();
  const t = await getT();
  const page = await getAsUser<{ items: Notification[]; unread: number }>("/notifications?limit=200");
  const tone = { info: "blue", warning: "amber", critical: "red" } as const;
  return (
    <>
      <PageHeader title={t("Notifications")} description={t("{count} unread", { count: page.unread })}
        actions={page.unread > 0 && <ActionButton path="/notifications/read-all" label={t("Mark all as read")} size="md" />} />
      <Card padded={false}>
        {page.items.length === 0 ? <div className="p-5"><EmptyState text={t("No notifications yet.")} /></div> : (
          <ul className="divide-y divide-slate-100">
            {page.items.map((n) => (
              <li key={n.id} className={n.read_at ? "px-5 py-4" : "bg-brand-50/40 px-5 py-4"}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                      <Badge tone={tone[n.severity]}>{t(n.severity === "critical" ? "Critical" : n.severity === "warning" ? "Warning" : "Info")}</Badge>
                      {n.title}
                    </p>
                    <p className="whitespace-pre-line text-sm text-slate-600">{n.body}</p>
                    <p className="text-xs text-slate-500">{dateTime(n.created_at)}</p>
                  </div>
                  <div className="flex gap-2">
                    {n.link && <Link href={n.link} className="text-sm font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600">{t("Open")}</Link>}
                    {!n.read_at && <ActionButton path={`/notifications/${n.id}/read`} label={t("Mark as read")} variant="ghost" />}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
