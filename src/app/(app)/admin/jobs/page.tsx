import { ActionButton } from "@/components/action-button";
import { Badge, Card, DataTable, PageHeader } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, query, requireUser } from "@/lib/session";

type Job = { id: number; name: string; organisation_id: number | null; status: string; message: string | null; created_at: string; finished_at: string | null };
type Backup = { name: string; size_kb: number; created_at: string };

/** Scheduled jobs and backups (NFR-03, NFR-12, FR-96). */
export default async function JobsPage() {
  await requireUser(["system_admin"]);
  const t = await getT();
  const [jobs, backups] = await Promise.all([getAsUser<Job[]>("/platform/jobs"), getAsUser<Backup[]>("/platform/backups")]);
  const run = (name: string, label: string) => <ActionButton path={`/platform/jobs/${name}`} label={label} successMessage={t("Started. Refresh to see the result.")} />;
  return (
    <>
      <PageHeader title={t("Jobs and backups")} description={t("The 06:00 checks, the daily summaries, sending email and SMS, and the 02:00 backup run on their own. You can also start them here.")} />
      <Card title={t("Run now")}>
        <div className="flex flex-wrap gap-3">
          {run("nightly", t("Expiry checks, forecasts and strategies"))}
          {run("daily_summary", t("Daily summaries due"))}
          {run("outbox", t("Send waiting messages"))}
          {run("backup", t("Back up the database"))}
        </div>
      </Card>
      <Card title={t("Backups (kept 30 days)")} padded={false}>
        <DataTable empty={t("No backups yet.")} rows={backups} columns={[
          { key: "name", label: t("File"), className: "font-mono text-xs" },
          { key: "created_at", label: t("Made"), render: (b) => dateTime(b.created_at) },
          { key: "size_kb", label: t("Size"), align: "right", render: (b) => `${b.size_kb.toLocaleString("en-US")} KB` },
          { key: "dl", label: "", align: "right", render: (b) => <a className="font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/api/download${query({ path: `/platform/backups/${b.name}` })}`}>{t("Download")}</a> },
        ]} />
        <p className="px-5 pb-4 text-sm text-slate-600">{t("To restore, stop the backend and use pg_restore as described in the backend README.")}</p>
      </Card>
      <Card title={t("Recent runs")} padded={false}>
        <DataTable empty={t("No runs yet.")} rows={jobs} columns={[
          { key: "created_at", label: t("Started"), render: (j) => dateTime(j.created_at) },
          { key: "name", label: t("Job") },
          { key: "organisation_id", label: t("Shop"), render: (j) => j.organisation_id ?? t("All") },
          { key: "status", label: t("Result"), render: (j) => <Badge tone={j.status === "success" ? "green" : j.status === "running" ? "blue" : "red"}>{t(j.status)}</Badge> },
          { key: "message", label: t("Details"), render: (j) => <span className="text-xs">{j.message}</span> },
          { key: "finished_at", label: t("Took"), align: "right", render: (j) => j.finished_at ? `${Math.max(0, Math.round((Date.parse(j.finished_at) - Date.parse(j.created_at)) / 1000))} s` : "-" },
        ]} />
      </Card>
    </>
  );
}
