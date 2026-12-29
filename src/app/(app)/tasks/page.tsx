import { ActionButton } from "@/components/action-button";
import { Badge, Card, DataTable, PageHeader, Tabs } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, query, requireUser, STOCK_STAFF } from "@/lib/session";

type Task = { id: number; title: string; details: string | null; target_cell_code: string | null; batch_id: number | null; status: "open" | "done"; done_by_name: string | null; done_at: string | null; created_at: string };

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const { status = "open" } = (await searchParams) as { status?: string };
  const branch = await currentBranch();
  const tasks = await getAsUser<Task[]>(`/tasks${query({ branch_id: branch, status })}`);
  return (
    <>
      <PageHeader title={t("Tasks")} description={t("Work from approved selling strategies: re-pricing, moving stock to better cells, returns and donations.")} />
      <Tabs active={`/tasks?status=${status}`} items={[{ href: "/tasks?status=open", label: t("Open") }, { href: "/tasks?status=done", label: t("Done") }]} />
      <Card padded={false}>
        <DataTable
          empty={status === "open" ? t("No open tasks.") : t("No finished tasks yet.")}
          rows={tasks}
          columns={[
            { key: "title", label: t("Task"), render: (r) => <><p className="font-medium">{r.title}</p>{r.details && <p className="max-w-2xl text-xs text-slate-600">{r.details}</p>}</> },
            { key: "target_cell_code", label: t("Cell"), className: "font-mono", render: (r) => r.target_cell_code ?? "-" },
            { key: "batch_id", label: t("Batch"), render: (r) => (r.batch_id ? <a className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/batches/${r.batch_id}`}>#{r.batch_id}</a> : "-") },
            { key: "created_at", label: t("Created"), render: (r) => dateTime(r.created_at) },
            { key: "status", label: "", align: "right", render: (r) => r.status === "open"
              ? <ActionButton path={`/tasks/${r.id}/done`} label={t("Mark done")} variant="primary" />
              : <Badge tone="green">{t("Done by {name}", { name: r.done_by_name ?? "-" })}</Badge> },
          ]}
        />
      </Card>
    </>
  );
}
