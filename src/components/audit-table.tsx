import type { T } from "@/lib/i18n";
import { dateTime, words } from "@/lib/format";
import { Card, DataTable } from "./ui";

export type AuditRow = { id: number; created_at: string; organisation_id: number | null; user_name: string | null; action: string; entity_type: string; entity_id: string | null; old_values: Record<string, unknown> | null; new_values: Record<string, unknown> | null };

function show(values: Record<string, unknown> | null) {
  if (!values) return "";
  return Object.entries(values).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`).join("; ");
}

/** The read-only audit log (FR-94, FR-95). */
export function AuditTable({ rows, t }: { rows: AuditRow[]; t: T }) {
  return (
    <Card padded={false}>
      <DataTable empty={t("No entries.")} rows={rows} columns={[
        { key: "created_at", label: t("When"), render: (r) => <span className="whitespace-nowrap">{dateTime(r.created_at)}</span> },
        { key: "user_name", label: t("Who"), render: (r) => r.user_name ?? t("System") },
        { key: "action", label: t("What"), render: (r) => <>{t(words(r.action))}<p className="text-xs text-slate-500">{r.entity_type}{r.entity_id ? ` #${r.entity_id}` : ""}</p></> },
        { key: "old", label: t("Before"), render: (r) => <span className="break-all text-xs text-slate-600">{show(r.old_values)}</span> },
        { key: "new", label: t("After"), render: (r) => <span className="break-all text-xs">{show(r.new_values)}</span> },
      ]} />
    </Card>
  );
}
