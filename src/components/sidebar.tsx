"use client";

import {
  BadgeCheck, Bell, Boxes, ChartLine, ClipboardList, Clock, Coins, Database, Factory, Folder,
  LayoutDashboard, LayoutGrid, Lightbulb, List, ListChecks, Mail, Menu, Package, ReceiptText,
  ShieldCheck, ShoppingCart, Store, Tag, Trash2, Truck, Undo2, Upload, Users, Settings, FileBarChart, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { NavGroup } from "@/lib/nav";
import { BrandMark } from "./brand";
import { KigaliClock } from "./kigali-clock";
import { useT } from "./i18n-provider";
import { cx } from "./ui";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard, approvals: BadgeCheck, tasks: ListChecks, pos: ShoppingCart,
  receipt: ReceiptText, returns: Undo2, tag: Tag, truck: Truck, boxes: Boxes, clock: Clock,
  list: List, grid: LayoutGrid, clipboard: ClipboardList, trash: Trash2, package: Package,
  folder: Folder, factory: Factory, coins: Coins, chart: ChartLine, bulb: Lightbulb,
  report: FileBarChart, users: Users, store: Store, upload: Upload, settings: Settings,
  shield: ShieldCheck, database: Database, mail: Mail, bell: Bell,
};

function active(pathname: string, href: string, all: string[]) {
  if (href === "/") return pathname === "/";
  if (pathname !== href && !pathname.startsWith(`${href}/`)) return false;
  // A longer menu entry that also matches wins (Shelf lists inside Stock).
  return !all.some((other) => other.length > href.length && (pathname === other || pathname.startsWith(`${other}/`)));
}

export function Sidebar({ groups, shopName }: { groups: NavGroup[]; shopName: string }) {
  const t = useT();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const all = groups.flatMap((g) => g.items.map((i) => i.href));

  const menu = (
    <nav aria-label={t("Main menu")} className="space-y-5 px-3 py-4">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">{t(group.label)}</p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = ICONS[item.icon] ?? Package;
              const current = active(pathname, item.href, all);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={current ? "page" : undefined}
                    className={cx(
                      "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      current
                        ? "bg-white/10 text-white before:absolute before:-left-3 before:top-1.5 before:bottom-1.5 before:w-1 before:rounded-r-full before:bg-brand-600"
                        : "text-white/70 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <Icon className={cx("size-4 shrink-0", current && "text-brand-600")} />
                    {t(item.label)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-3 px-5 py-5">
      <BrandMark className="size-10 shrink-0" animated />
      <div className="min-w-0">
        <p className="truncate font-display text-base font-bold leading-tight text-white">{shopName}</p>
        <p className="text-xs text-white/50">{t("Expiry and stock system")}</p>
      </div>
    </div>
  );

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="no-print fixed left-3 top-3 z-30 rounded-lg bg-ink-900 p-2 text-white shadow lg:hidden" aria-label={t("Open menu")}>
        <Menu className="size-5" />
      </button>
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto bg-ink-900 lg:flex">
        {brand}
        <div className="flex-1">{menu}</div>
        <KigaliClock />
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={t("Main menu")}>
          <button type="button" className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} aria-label={t("Close menu")} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto bg-ink-900">
            <div className="flex items-center justify-between pr-3">
              {brand}
              <button type="button" onClick={() => setOpen(false)} className="rounded p-2 text-white" aria-label={t("Close menu")}>
                <X className="size-5" />
              </button>
            </div>
            {menu}
          </aside>
        </div>
      )}
    </>
  );
}
