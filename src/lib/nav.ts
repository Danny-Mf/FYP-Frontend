import type { Role } from "./roles";

export type NavItem = { href: string; label: string; icon: string; roles: Role[] };
export type NavGroup = { label: string; items: NavItem[] };

const ALL: Role[] = ["admin", "manager", "stock_keeper", "cashier"];
const MANAGERS: Role[] = ["admin", "manager"];
const STOCK: Role[] = ["admin", "manager", "stock_keeper"];
const SALES: Role[] = ["admin", "manager", "cashier"];

/** The menu. Each person sees only what their role may use (FR-02). */
export const NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/", label: "Dashboard", icon: "dashboard", roles: STOCK },
      { href: "/approvals", label: "Approvals", icon: "approvals", roles: MANAGERS },
      { href: "/tasks", label: "Tasks", icon: "tasks", roles: STOCK },
    ],
  },
  {
    label: "Selling",
    items: [
      { href: "/pos", label: "Point of sale", icon: "pos", roles: SALES },
      { href: "/sales", label: "Sales", icon: "receipt", roles: SALES },
      { href: "/returns", label: "Customer returns", icon: "returns", roles: SALES },
      { href: "/promotions", label: "Promotions", icon: "tag", roles: MANAGERS },
    ],
  },
  {
    label: "Stock",
    items: [
      { href: "/restock", label: "Restock", icon: "truck", roles: STOCK },
      { href: "/stock", label: "Stock and batches", icon: "boxes", roles: STOCK },
      { href: "/expiry", label: "Expiry", icon: "clock", roles: STOCK },
      { href: "/stock/lists", label: "Shelf lists", icon: "list", roles: STOCK },
      { href: "/layout", label: "Store layout", icon: "grid", roles: STOCK },
      { href: "/counts", label: "Stock counts", icon: "clipboard", roles: STOCK },
      { href: "/losses", label: "Damage and disposal", icon: "trash", roles: STOCK },
    ],
  },
  {
    label: "Catalogue",
    items: [
      { href: "/products", label: "Products", icon: "package", roles: ALL },
      { href: "/categories", label: "Categories", icon: "folder", roles: STOCK },
      { href: "/suppliers", label: "Suppliers", icon: "factory", roles: STOCK },
      { href: "/prices", label: "Price changes", icon: "coins", roles: MANAGERS },
    ],
  },
  {
    label: "Insights",
    items: [
      { href: "/forecasts", label: "Forecasts", icon: "chart", roles: MANAGERS },
      { href: "/recommendations", label: "Selling strategies", icon: "bulb", roles: MANAGERS },
      { href: "/reports", label: "Reports", icon: "report", roles: STOCK },
    ],
  },
  {
    label: "Manage",
    items: [
      { href: "/staff", label: "Staff", icon: "users", roles: MANAGERS },
      { href: "/branches", label: "Branches", icon: "store", roles: ["admin"] },
      { href: "/import", label: "Excel import", icon: "upload", roles: STOCK },
      { href: "/settings", label: "Shop settings", icon: "settings", roles: MANAGERS },
      { href: "/audit", label: "Audit log", icon: "shield", roles: MANAGERS },
    ],
  },
  {
    label: "Platform",
    items: [
      { href: "/admin", label: "System overview", icon: "dashboard", roles: ["system_admin"] },
      { href: "/admin/shops", label: "Shops", icon: "store", roles: ["system_admin"] },
      { href: "/admin/jobs", label: "Jobs and backups", icon: "database", roles: ["system_admin"] },
      { href: "/admin/outbox", label: "Email and SMS", icon: "mail", roles: ["system_admin"] },
      { href: "/admin/audit", label: "Audit log", icon: "shield", roles: ["system_admin"] },
    ],
  },
];

export function navFor(role: Role): NavGroup[] {
  return NAV.map((group) => ({ ...group, items: group.items.filter((i) => i.roles.includes(role)) }))
    .filter((group) => group.items.length > 0);
}
