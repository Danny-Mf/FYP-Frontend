import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionButton } from "@/components/action-button";
import { SalesChart } from "@/components/charts";
import { Greeting } from "@/components/greeting";
import { ButtonLink, Card, DataTable, DaysLeft, StatTile, StatusBadge } from "@/components/ui";
import { date, dateTime, money, number } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { currentBranch, getAsUser, query, requireUser } from "@/lib/session";

type ManagerBoard = {
  today_sales: number; today_transactions: number; today_average_basket: number;
  stock_value_cost: number; stock_value_retail: number; near_expiry: number; critical: number;
  expired: number; value_at_risk: number; expiry_loss_this_month: number; losses_this_month: number;
  low_stock: { product_id: number; product_name: string; stock: number; min_stock: number }[];
  low_stock_count: number; pending_approvals: number; pending_recommendations: number;
  sales_last_30_days: { day: string; total: number; transactions: number }[];
  top_products: { name: string; quantity: number; revenue: number }[];
};

type KeeperBoard = {
  shelf_check: { cell_code: string; product_name: string; status: string; expiry_date: string; days_left: number; quantity: number; action: string; removal_confirmed: boolean; batch_id: number }[];
  replenishment: { product_name: string; to_move: number; from_cell: string; to_cell: string | null; on_shelf: number; shelf_min: number }[];
  tasks: { id: number; title: string; details: string | null; created_at: string }[];
  pending_acceptance: { batch_id: number; product_name: string; quantity: number; expiry_date: string }[];
  recent_restocks: { delivery_id: number; note_number: string | null; created_at: string; lines: number; value: number }[];
  expired_unconfirmed: number;
};

export default async function DashboardPage() {
  const user = await requireUser();
  if (user.role === "system_admin") redirect("/admin");
  if (user.role === "cashier") redirect("/pos");
  return user.role === "stock_keeper" ? <KeeperDashboard name={user.full_name} /> : <ManagerDashboard name={user.full_name} />;
}

async function ManagerDashboard({ name }: { name: string }) {
  const t = await getT();
  const branch = await currentBranch();
  const board = await getAsUser<ManagerBoard>(`/dashboard/manager${query({ branch_id: branch })}`);
  const keeper = await getAsUser<KeeperBoard>(`/dashboard/stock-keeper${query({ branch_id: branch })}`);
  return (
    <>
      <Greeting
        name={name}
        t={t}
        focus={
          board.expired > 0 ? t("{n} expired batches must leave the shelves before anything else.", { n: board.expired })
            : board.critical > 0 ? t("{n} batches expire within a week. The selling strategies show how to clear them.", { n: board.critical })
            : board.pending_approvals > 0 ? t("{n} decisions are waiting for you in Approvals.", { n: board.pending_approvals })
            : t("Nothing urgent today. A good moment to look at the forecasts.")
        }
        actions={
          <ActionButton path="/jobs/nightly" label={t("Run today's checks now")} size="md" variant="accent"
            successMessage={t("Expiry statuses, forecasts and recommendations are up to date.")} />
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label={t("Sales today")} value={money(board.today_sales)} hint={t("{count} transactions, average {avg}", { count: board.today_transactions, avg: money(board.today_average_basket) })} href="/sales" />
        <StatTile label={t("Stock value at cost")} value={money(board.stock_value_cost)} hint={t("{value} at selling price", { value: money(board.stock_value_retail) })} href="/reports/stock_value" />
        <StatTile label={t("Waiting for approval")} value={number(board.pending_approvals)} tone={board.pending_approvals ? "amber" : undefined} hint={t("{count} selling strategies to review", { count: board.pending_recommendations })} href="/approvals" />
        <StatTile label={t("Expiry losses this month")} value={money(board.expiry_loss_this_month)} tone={board.expiry_loss_this_month ? "red" : "green"} hint={t("All losses: {value}", { value: money(board.losses_this_month) })} href="/reports/losses" />
        <StatTile label={t("Expired batches")} value={number(board.expired)} tone={board.expired ? "red" : "green"} hint={t("Must not be sold")} href="/expiry?status=expired" />
        <StatTile label={t("Critical batches")} value={number(board.critical)} tone={board.critical ? "red" : "green"} hint={t("7 days or fewer left")} href="/expiry?status=critical" />
        <StatTile label={t("Near-expiry batches")} value={number(board.near_expiry)} tone={board.near_expiry ? "amber" : "green"} hint={t("Within the alert window")} href="/expiry?status=near_expiry" />
        <StatTile label={t("Value at risk")} value={money(board.value_at_risk)} tone={board.value_at_risk ? "amber" : "green"} hint={t("Expected to expire unsold, at cost")} href="/recommendations" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title={t("Sales, last 30 days")} className="xl:col-span-2">
          <SalesChart data={board.sales_last_30_days} />
        </Card>
        <Card title={t("Top products, last 30 days")}>
          <DataTable
            empty={t("No sales yet.")}
            rows={board.top_products}
            columns={[
              { key: "name", label: t("Product") },
              { key: "quantity", label: t("Units"), align: "right", render: (r) => number(r.quantity) },
              { key: "revenue", label: t("Revenue"), align: "right", render: (r) => money(r.revenue) },
            ]}
          />
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={t("Low stock ({count})", { count: board.low_stock_count })} actions={<ButtonLink href="/forecasts?flag=low_stock" variant="secondary" size="sm">{t("Reorder suggestions")}</ButtonLink>}>
          <DataTable
            empty={t("Every product is above its minimum stock.")}
            rows={board.low_stock}
            columns={[
              { key: "product_name", label: t("Product"), render: (r) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/products/${r.product_id}`}>{r.product_name}</Link> },
              { key: "stock", label: t("In stock"), align: "right" },
              { key: "min_stock", label: t("Minimum"), align: "right" },
            ]}
          />
        </Card>
        <Card title={t("Shelf check today")} actions={<ButtonLink href="/expiry/shelf-check" variant="secondary" size="sm">{t("Open shelf check")}</ButtonLink>}>
          <ShelfCheck rows={keeper.shelf_check.slice(0, 8)} t={t} />
        </Card>
      </div>
    </>
  );
}

function ShelfCheck({ rows, t }: { rows: KeeperBoard["shelf_check"]; t: Awaited<ReturnType<typeof getT>> }) {
  return (
    <DataTable
      empty={t("No critical or expired stock on the shelves.")}
      rows={rows}
      columns={[
        { key: "cell_code", label: t("Cell"), className: "font-mono" },
        { key: "product_name", label: t("Product") },
        { key: "status", label: t("Status"), render: (r) => <StatusBadge status={r.status} t={t} /> },
        { key: "days_left", label: t("Days left"), render: (r) => <DaysLeft days={r.days_left} t={t} /> },
        { key: "expiry_date", label: t("Expiry"), render: (r) => date(r.expiry_date) },
        { key: "quantity", label: t("Units"), align: "right" },
      ]}
    />
  );
}

async function KeeperDashboard({ name }: { name: string }) {
  const t = await getT();
  const branch = await currentBranch();
  const board = await getAsUser<KeeperBoard>(`/dashboard/stock-keeper${query({ branch_id: branch })}`);
  return (
    <>
      <Greeting
        name={name}
        t={t}
        focus={
          board.expired_unconfirmed > 0 ? t("{n} expired batches are still on the shelves. Start with the shelf check.", { n: board.expired_unconfirmed })
            : board.replenishment.length > 0 ? t("{n} products need bringing out from the store room.", { n: board.replenishment.length })
            : t("The shelves look good. Record deliveries as they arrive.")
        }
        actions={<ButtonLink href="/restock" variant="accent">{t("Record a delivery")}</ButtonLink>}
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label={t("Shelf check items")} value={board.shelf_check.length} tone={board.shelf_check.length ? "red" : "green"} href="/expiry/shelf-check" />
        <StatTile label={t("Expired, not yet removed")} value={board.expired_unconfirmed} tone={board.expired_unconfirmed ? "red" : "green"} href="/expiry/shelf-check" />
        <StatTile label={t("To bring to the shelves")} value={board.replenishment.length} tone={board.replenishment.length ? "amber" : "green"} href="/stock/lists" />
        <StatTile label={t("Open tasks")} value={board.tasks.length} tone={board.tasks.length ? "amber" : "green"} href="/tasks" />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={t("Shelf check list")}>
          <ShelfCheck rows={board.shelf_check} t={t} />
        </Card>
        <Card title={t("Shelf replenishment")}>
          <DataTable
            empty={t("Every shelf is above its minimum.")}
            rows={board.replenishment}
            columns={[
              { key: "product_name", label: t("Product") },
              { key: "to_move", label: t("Move"), align: "right" },
              { key: "from_cell", label: t("From"), className: "font-mono" },
              { key: "to_cell", label: t("To"), className: "font-mono", render: (r) => r.to_cell ?? "-" },
            ]}
          />
        </Card>
        <Card title={t("Tasks")}>
          <DataTable
            empty={t("No open tasks.")}
            rows={board.tasks}
            columns={[
              { key: "title", label: t("Task"), render: (r) => <><p className="font-medium">{r.title}</p>{r.details && <p className="text-xs text-slate-500">{r.details}</p>}</> },
              { key: "created_at", label: t("Since"), render: (r) => dateTime(r.created_at) },
            ]}
          />
        </Card>
        <Card title={t("Recent deliveries")}>
          <DataTable
            empty={t("No deliveries yet.")}
            rows={board.recent_restocks}
            columns={[
              { key: "created_at", label: t("Received"), render: (r) => dateTime(r.created_at) },
              { key: "note_number", label: t("Delivery note"), render: (r) => <Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/stock?delivery_id=${r.delivery_id}`}>{r.note_number ?? `#${r.delivery_id}`}</Link> },
              { key: "lines", label: t("Products"), align: "right" },
              { key: "value", label: t("Value"), align: "right", render: (r) => money(r.value) },
            ]}
          />
        </Card>
      </div>
      {board.pending_acceptance.length > 0 && (
        <Card title={t("Waiting for a manager: short shelf life")}>
          <DataTable
            empty=""
            rows={board.pending_acceptance}
            columns={[
              { key: "product_name", label: t("Product") },
              { key: "quantity", label: t("Units"), align: "right" },
              { key: "expiry_date", label: t("Expiry"), render: (r) => date(r.expiry_date) },
            ]}
          />
        </Card>
      )}
    </>
  );
}
