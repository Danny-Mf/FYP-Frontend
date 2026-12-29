import Link from "next/link";
import { Badge, ButtonLink, Card, DataTable, PageHeader } from "@/components/ui";
import { money } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, getCurrentUser, MANAGERS, requireUser, STOCK_STAFF } from "@/lib/session";
import type { Supplier } from "@/lib/types";

export default async function SuppliersPage() {
  await requireUser(STOCK_STAFF);
  const t = await getT();
  const user = await getCurrentUser();
  const suppliers = await getAsUser<Supplier[]>("/suppliers");
  return (
    <>
      <PageHeader title={t("Suppliers")} description={t("Contacts, lead times and whether they take back near-expiry goods.")}
        actions={user && MANAGERS.includes(user.role) && <ButtonLink href="/suppliers/new">{t("Add supplier")}</ButtonLink>} />
      <Card padded={false}>
        <DataTable
          empty={t("No suppliers yet.")}
          rows={suppliers}
          columns={[
            { key: "name", label: t("Supplier"), render: (s) => <Link className="font-medium text-ink-900 underline decoration-brand-600/40 underline-offset-2 hover:decoration-brand-600" href={`/suppliers/${s.id}`}>{s.name}</Link> },
            { key: "contact", label: t("Contact"), render: (s) => <><p>{s.contact_person ?? "-"}</p><p className="text-xs text-slate-500">{[s.phone && `+${s.phone}`, s.email].filter(Boolean).join(" · ")}</p></> },
            { key: "returns", label: t("Returns"), render: (s) => (s.accepts_returns ? <Badge tone="green">{t("Yes, {days}+ days left", { days: s.min_return_days })}</Badge> : <Badge>{t("No")}</Badge>) },
            { key: "lead_time_days", label: t("Lead time"), align: "right", render: (s) => t("{days} days", { days: s.lead_time_days }) },
            { key: "products", label: t("Products"), align: "right", render: (s) => s.product_ids.length },
            { key: "total_bought", label: t("Bought"), align: "right", render: (s) => money(s.total_bought) },
            { key: "is_active", label: t("Status"), render: (s) => (s.is_active ? <Badge tone="green">{t("Active")}</Badge> : <Badge>{t("Inactive")}</Badge>) },
          ]}
        />
      </Card>
    </>
  );
}
