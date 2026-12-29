import { Bell, CircleUserRound, LogOut } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { I18nProvider } from "@/components/i18n-provider";
import { Sidebar } from "@/components/sidebar";
import { BranchSwitcher, LanguageSwitch } from "@/components/topbar-controls";
import { buttonClass } from "@/components/ui";
import { getLang, getT } from "@/lib/i18n-server";
import { navFor } from "@/lib/nav";
import { ROLE_NAMES } from "@/lib/roles";
import { callApiAsUser, currentBranch, getBranches, getCurrentUser } from "@/lib/session";

async function unreadCount(): Promise<number> {
  try {
    const response = await callApiAsUser("/notifications?unread_only=true&limit=1");
    return response.ok ? (await response.json()).unread : 0;
  } catch {
    return 0;
  }
}

async function Shell({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const t = await getT();
  // The page itself reports a problem, so the shell just stays minimal.
  const user = await getCurrentUser().catch(() => null);
  const ready = user && !user.must_change_password;
  const branches = ready ? (await getBranches().catch(() => [])).filter((b) => b.is_active) : [];
  const branch = ready ? await currentBranch().catch(() => null) : null;
  const unread = ready ? await unreadCount() : 0;
  const shopName = user?.organisation_name ?? (user?.role === "system_admin" ? t("Platform administration") : t("Expiry and stock system"));

  return (
    <I18nProvider lang={lang}>
      <div className="flex min-h-screen">
        {ready && <Sidebar groups={navFor(user.role)} shopName={shopName} />}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="no-print sticky top-0 z-20 flex min-h-16 flex-wrap items-center justify-end gap-3 border-b border-[#e7e1d5] bg-paper/85 px-4 py-2 pl-16 backdrop-blur lg:pl-6">
            {ready && !user.branch_id && branches.length > 1 && <BranchSwitcher branches={branches} current={branch} />}
            {ready && user.branch_id && <span className="text-sm text-slate-600">{user.branch_name}</span>}
            <LanguageSwitch />
            {ready && (
              <Link href="/notifications" className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label={t("Notifications ({count} unread)", { count: unread })}>
                <Bell className="size-5" />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-red-600 px-1 text-xs font-semibold text-white">
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </Link>
            )}
            {user && (
              <Link href="/account" className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-slate-100">
                <CircleUserRound className="size-5 text-slate-500" />
                <span className="hidden text-left leading-tight sm:block">
                  <span className="block font-medium text-slate-900">{user.full_name}</span>
                  <span className="block text-xs text-slate-500">{t(ROLE_NAMES[user.role])}</span>
                </span>
              </Link>
            )}
            {user && (
              <form action="/logout" method="post">
                <button type="submit" className={buttonClass("ghost", "sm")} aria-label={t("Log out")}>
                  <LogOut className="size-4" />
                  <span className="hidden md:inline">{t("Log out")}</span>
                </button>
              </form>
            )}
          </header>
          <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </I18nProvider>
  );
}

function Loading() {
  return <p className="p-8 text-slate-500">Loading...</p>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <Shell>
        <Suspense fallback={<Loading />}>{children}</Suspense>
      </Shell>
    </Suspense>
  );
}
