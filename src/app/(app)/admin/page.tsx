import { ButtonLink, Card, DetailList, PageHeader, StatTile } from "@/components/ui";
import { getT } from "@/lib/i18n-server";
import { getAsUser, requireUser } from "@/lib/session";

type Status = { email_configured: boolean; sms_configured: boolean; scheduler_enabled: boolean; backup_folder: string; shops: number; users: number; database_size_mb: number };

export default async function AdminPage() {
  await requireUser(["system_admin"]);
  const t = await getT();
  const s = await getAsUser<Status>("/platform/status");
  const yes = (v: boolean) => (v ? t("Yes") : t("No: messages stay in the outbox"));
  return (
    <>
      <PageHeader title={t("System overview")} description={t("You run the platform: register shops, watch the scheduled jobs and keep backups. Shops' own data is managed by their owners.")}
        actions={<ButtonLink href="/admin/shops">{t("Shops")}</ButtonLink>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label={t("Shops")} value={s.shops} href="/admin/shops" />
        <StatTile label={t("User accounts")} value={s.users} />
        <StatTile label={t("Database size")} value={`${s.database_size_mb} MB`} />
        <StatTile label={t("Scheduler")} value={s.scheduler_enabled ? t("Running") : t("Off")} tone={s.scheduler_enabled ? "green" : "red"} href="/admin/jobs" />
      </div>
      <Card title={t("Configuration")}>
        <DetailList items={[
          [t("Email (SMTP) configured"), yes(s.email_configured)],
          [t("SMS gateway configured"), yes(s.sms_configured)],
          [t("Backup folder"), <span key="b" className="font-mono text-xs">{s.backup_folder}</span>],
        ]} />
        <p className="mt-4 text-sm text-slate-600">{t("These are set in the backend's .env file. See the backend README.")}</p>
      </Card>
    </>
  );
}
