import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { Badge, Card, DataTable, PageHeader, Tabs } from "@/components/ui";
import { dateTime, money } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, MANAGERS, query, requireUser } from "@/lib/session";
import type { Page, Product } from "@/lib/types";
import { PromotionForm } from "./promotion-form";

type Promotion = {
  id: number; name: string; type: "percent" | "amount" | "buy_x_get_y" | "bundle"; branch_id: number | null; product_id: number | null;
  product_name: string | null; batch_id: number | null; value: number; buy_quantity: number | null; free_quantity: number | null;
  bundle: { product_id: number; product_name: string; quantity: number }[]; starts_at: string; ends_at: string | null; status: string;
  override_reason: string | null; created_by_name: string; recommendation_id: number | null; is_live: boolean; margin_per_unit: number | null;
};

export default async function PromotionsPage({ searchParams }: PageProps<"/promotions">) {
  const user = await requireUser(MANAGERS);
  const t = await getT();
  const { all } = (await searchParams) as { all?: string };
  const [promotions, products, settings] = await Promise.all([
    getAsUser<Promotion[]>(`/promotions${query({ include_ended: all ? "true" : undefined })}`),
    getAsUser<Page<Product>>("/products?page_size=500"),
    getAsUser<{ max_discount_pct: number }>("/settings"),
  ]);
  function describe(p: Promotion) {
    switch (p.type) {
      case "percent": return t("{value}% off", { value: p.value });
      case "amount": return t("{value} off", { value: money(p.value) });
      case "buy_x_get_y": return t("Buy {buy}, get {free} free", { buy: p.buy_quantity ?? 0, free: p.free_quantity ?? 0 });
      default: return t("{items} for {price}", { items: p.bundle.map((b) => `${b.quantity} × ${b.product_name}`).join(" + "), price: money(p.value) });
    }
  }
  return (
    <>
      <PageHeader title={t("Promotions")} description={t("Discounts the till applies automatically, showing customers the original price and the saving.")} />
      <Tabs active={all ? "/promotions?all=1" : "/promotions"} items={[{ href: "/promotions", label: t("Current and planned") }, { href: "/promotions?all=1", label: t("Including ended") }]} />
      <Card padded={false}>
        <DataTable
          empty={t("No promotions.")}
          rows={promotions}
          columns={[
            { key: "name", label: t("Promotion"), render: (p) => <><p className="font-medium">{p.name}</p><p className="text-xs text-slate-500">{describe(p)}</p></> },
            { key: "product_name", label: t("Applies to"), render: (p) => p.product_id ? <><Link className="text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/products/${p.product_id}`}>{p.product_name}</Link>{p.batch_id && <p className="text-xs text-slate-500">{t("Only batch #{id}", { id: p.batch_id })}</p>}</> : t("Bundle") },
            { key: "dates", label: t("Dates"), render: (p) => <span className="text-xs">{dateTime(p.starts_at)} → {p.ends_at ? dateTime(p.ends_at) : t("no end")}</span> },
            { key: "margin_per_unit", label: t("Margin per unit"), align: "right", render: (p) => p.margin_per_unit === null ? "-" : <span className={p.margin_per_unit < 0 ? "font-semibold text-red-700" : ""}>{money(p.margin_per_unit)}</span> },
            { key: "status", label: t("Status"), render: (p) => <span className="flex flex-wrap gap-1">{p.is_live ? <Badge tone="green">{t("Live")}</Badge> : <Badge>{t(p.status === "ended" ? "Ended" : "Planned")}</Badge>}{p.recommendation_id && <Badge tone="violet">{t("From a strategy")}</Badge>}{p.override_reason && <Badge tone="amber">{t("Override")}</Badge>}</span> },
            { key: "actions", label: "", align: "right", render: (p) => p.status === "active" && <ActionButton path={`/promotions/${p.id}/end`} label={t("End now")} variant="danger" confirm={t("End {name} now?", { name: p.name })} /> },
          ]}
        />
      </Card>
      <Card title={t("New promotion")}>
        <PromotionForm products={products.items.filter((p) => p.is_active).map((p) => ({ id: p.id, name: p.name, price: p.selling_price, cost: p.latest_cost }))} maxDiscount={settings.max_discount_pct} branchId={user.branch_id} />
      </Card>
    </>
  );
}
