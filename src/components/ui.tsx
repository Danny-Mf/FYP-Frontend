/** Building blocks for pages. These render on the server; text arrives translated. */

import Link from "next/link";
import type { T } from "@/lib/i18n";
import { EmptyShelf } from "./brand";

export function cx(...names: (string | false | null | undefined)[]) {
  return names.filter(Boolean).join(" ");
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-1.5">
        <span aria-hidden className="block h-1 w-10 rounded-full bg-brand-600" />
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">{title}</h1>
        {description && <p className="max-w-3xl text-sm text-slate-600">{description}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  actions,
  children,
  className,
  padded = true,
}: {
  title?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={cx("rounded-2xl border border-[#e7e1d5] bg-white shadow-[0_1px_0_rgb(20_26_46/0.04),0_8px_24px_-16px_rgb(20_26_46/0.25)]", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#e7e1d5] px-5 py-3">
          {title && <h2 className="font-display text-lg font-semibold text-ink-900">{title}</h2>}
          {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
        </header>
      )}
      <div className={padded ? "p-5" : undefined}>{children}</div>
    </section>
  );
}

const BUTTON = {
  primary: "bg-ink-900 text-white hover:bg-ink-700 border border-ink-900",
  accent: "bg-brand-700 text-white hover:bg-brand-800 border border-brand-700",
  secondary: "bg-white text-slate-800 hover:bg-slate-50 border border-slate-300",
  danger: "bg-white text-red-700 hover:bg-red-50 border border-red-300",
  ghost: "text-slate-700 hover:bg-slate-100 border border-transparent",
};
export type ButtonVariant = keyof typeof BUTTON;

export function buttonClass(variant: ButtonVariant = "primary", size: "sm" | "md" = "md") {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
    size === "sm" ? "px-3 py-1.5 text-sm" : "px-4 py-2 text-sm",
    BUTTON[variant],
  );
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
  size = "md",
  prefetch,
}: {
  href: string;
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: "sm" | "md";
  prefetch?: boolean;
}) {
  return (
    <Link href={href} className={buttonClass(variant, size)} prefetch={prefetch}>
      {children}
    </Link>
  );
}

const TONES = {
  green: "bg-green-50 text-green-800 ring-green-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/30",
  red: "bg-red-50 text-red-800 ring-red-600/20",
  grey: "bg-slate-100 text-slate-700 ring-slate-500/20",
  blue: "bg-blue-50 text-blue-800 ring-blue-600/20",
  violet: "bg-violet-50 text-violet-800 ring-violet-600/20",
};
export type Tone = keyof typeof TONES;

export function Badge({ tone = "grey", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap", TONES[tone])}>
      {children}
    </span>
  );
}

// SRS 5.1: green Safe, amber Near-expiry, red Critical, grey Expired, blue No expiry,
// always with the text label too.
const STATUS: Record<string, [Tone, string, string]> = {
  safe: ["green", "Safe", "●"],
  near_expiry: ["amber", "Near expiry", "▲"],
  critical: ["red", "Critical", "■"],
  expired: ["grey", "Expired", "✕"],
  no_expiry: ["blue", "No expiry", "○"],
  cleared: ["grey", "Cleared", "–"],
};

export function StatusBadge({ status, t }: { status: string | null | undefined; t: T }) {
  if (!status) return <Badge>{t("Empty")}</Badge>;
  const [tone, label, mark] = STATUS[status] ?? ["grey", status, ""];
  return (
    <Badge tone={tone}>
      <span aria-hidden>{mark}</span>
      {t(label)}
    </Badge>
  );
}

export function StatTile({
  label,
  value,
  hint,
  tone,
  href,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: "red" | "amber" | "green";
  href?: string;
}) {
  const strip = tone === "red" ? "bg-red-500" : tone === "amber" ? "bg-amber-400" : tone === "green" ? "bg-green-600" : "bg-[#d9d2c4]";
  const body = (
    <div className={cx("relative h-full overflow-hidden rounded-2xl border border-[#e7e1d5] bg-white p-4 pt-5 shadow-[0_8px_24px_-18px_rgb(20_26_46/0.35)]", href && "transition hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-18px_rgb(20_26_46/0.45)]")}>
      <span aria-hidden className={cx("absolute inset-x-0 top-0 h-1.5", strip)} />
      {/* the punched hole of a shelf price tag */}
      <span aria-hidden className="absolute right-4 top-4 size-3 rounded-full border border-[#d9d2c4] bg-paper" />
      <p className="pr-6 text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-2 font-display text-[1.35rem] font-bold leading-none tabular-nums text-ink-900 sm:text-[1.7rem]">{value}</p>
      {hint && <p className="mt-3 border-t border-dashed border-[#e7e1d5] pt-2 text-xs text-slate-500">{hint}</p>}
    </div>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}

export type Column<Row> = {
  key: string;
  label: string;
  align?: "left" | "right" | "center";
  render?: (row: Row) => React.ReactNode;
  className?: string;
};

export function DataTable<Row extends Record<string, unknown>>({
  columns,
  rows,
  empty,
  rowKey,
  footer,
}: {
  columns: Column<Row>[];
  rows: Row[];
  empty: string;
  rowKey?: (row: Row, index: number) => string | number;
  footer?: React.ReactNode;
}) {
  if (rows.length === 0) return <EmptyState text={empty} />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            {columns.map((column) => (
              <th key={column.key} scope="col" className={cx("px-3 py-2.5 font-medium whitespace-nowrap", column.align === "right" && "text-right", column.align === "center" && "text-center")}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, index) => (
            <tr key={rowKey ? rowKey(row, index) : index} className="hover:bg-slate-50/70">
              {columns.map((column) => (
                <td key={column.key} className={cx("px-3 py-2.5 align-top", column.align === "right" && "text-right tabular-nums", column.align === "center" && "text-center", column.className)}>
                  {column.render ? column.render(row) : String(row[column.key] ?? "-")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && <tfoot className="border-t-2 border-slate-200 font-semibold">{footer}</tfoot>}
      </table>
    </div>
  );
}

export function EmptyState({ text, action }: { text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#d9d2c4] bg-white/60 px-6 py-10 text-center text-sm text-slate-500">
      <EmptyShelf />
      <p className="max-w-md">{text}</p>
      {action}
    </div>
  );
}

export function Notice({ tone = "blue", children }: { tone?: "blue" | "amber" | "red" | "green"; children: React.ReactNode }) {
  const styles = {
    blue: "border-blue-200 bg-blue-50 text-blue-900",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    red: "border-red-200 bg-red-50 text-red-900",
    green: "border-green-200 bg-green-50 text-green-900",
  };
  return <div role={tone === "red" ? "alert" : "status"} className={cx("rounded-lg border px-4 py-3 text-sm", styles[tone])}>{children}</div>;
}

export function Tabs({ items, active }: { items: { href: string; label: string }[]; active: string }) {
  return (
    <nav className="no-print flex gap-1 overflow-x-auto border-b border-slate-200" aria-label="Sections">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.href === active ? "page" : undefined}
          className={cx(
            "-mb-px whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium",
            item.href === active ? "border-brand-700 text-brand-800" : "border-transparent text-slate-600 hover:text-slate-900",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function DetailList({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-slate-500">{label}</dt>
          <dd className="font-medium text-slate-900">{value ?? "-"}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A filter bar: a plain GET form, so filters live in the address. */
export function Filters({ children, submit, reset }: { children: React.ReactNode; submit: string; reset?: string }) {
  return (
    <form method="get" className="no-print flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      {children}
      <button type="submit" className={buttonClass("secondary", "sm")}>{submit}</button>
      {reset && <Link href="?" className={buttonClass("ghost", "sm")}>{reset}</Link>}
    </form>
  );
}

export function FilterField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
      {label}
      {children}
    </label>
  );
}

export const INPUT = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:bg-slate-50";

export function Pager({ page, total, size, params, t }: { page: number; total: number; size: number; params: Record<string, string | undefined>; t: T }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  const link = (p: number) => {
    const search = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
    search.set("page", String(p));
    return `?${search}`;
  };
  return (
    <nav className="no-print flex items-center justify-between text-sm text-slate-600" aria-label={t("Pages")}>
      <span>{t("Page {page} of {pages} ({total} results)", { page, pages, total })}</span>
      <span className="flex gap-2">
        {page > 1 && <Link className={buttonClass("secondary", "sm")} href={link(page - 1)}>{t("Previous")}</Link>}
        {page < pages && <Link className={buttonClass("secondary", "sm")} href={link(page + 1)}>{t("Next")}</Link>}
      </span>
    </nav>
  );
}

/** Days left before expiry, drawn as a tear-off calendar page. */
export function DaysLeft({ days, t }: { days: number | null | undefined; t: T }) {
  if (days === null || days === undefined) return <span className="text-slate-400">-</span>;
  const top = days < 0 ? "bg-slate-500" : days <= 7 ? "bg-red-600" : days <= 30 ? "bg-amber-500" : "bg-green-600";
  return (
    <span className="inline-flex w-12 flex-col overflow-hidden rounded-md border border-[#d9d2c4] bg-white text-center leading-none shadow-sm"
      title={days < 0 ? t("{days} days ago", { days: -days }) : t("{days} days left", { days })}>
      <span className={cx("h-1.5", top)} aria-hidden />
      {days === 0 ? (
        <span className="py-1.5 text-[10px] font-bold uppercase tracking-wide text-red-700">{t("today")}</span>
      ) : (
        <>
          <span className="pt-1 font-display text-base font-bold tabular-nums text-ink-900">{Math.abs(days)}</span>
          <span className="pb-1 text-[9px] uppercase tracking-wide text-slate-500">{days < 0 ? t("ago") : t("days")}</span>
        </>
      )}
    </span>
  );
}
