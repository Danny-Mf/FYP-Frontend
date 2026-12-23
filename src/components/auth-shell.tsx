import { CalendarClock, ChartLine, ShieldCheck } from "lucide-react";
import { getLang, getT } from "@/lib/i18n-server";
import { I18nProvider } from "./i18n-provider";
import { LanguageSwitch } from "./topbar-controls";

/** The two-panel page around login, sign-up and password reset. */
export async function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  const lang = await getLang();
  const t = await getT();
  const points = [
    [CalendarClock, t("Know what expires, and where it is on the shelves.")],
    [ChartLine, t("Forecast sales and get ways to sell stock before it expires.")],
    [ShieldCheck, t("Expired goods are blocked at the till.")],
  ] as const;
  return (
    <I18nProvider lang={lang}>
      <div className="grid min-h-screen lg:grid-cols-2">
        <section className="hidden flex-col justify-between bg-brand-900 p-12 text-white lg:flex">
          <p className="text-lg font-semibold">{t("Expiry and stock system")}</p>
          <div className="space-y-8">
            <h2 className="max-w-md text-3xl font-semibold leading-tight">{t("Stop losing money to expired stock.")}</h2>
            <ul className="space-y-4">
              {points.map(([Icon, text]) => (
                <li key={text} className="flex items-start gap-3 text-brand-50/90"><Icon className="mt-0.5 size-5 shrink-0" />{text}</li>
              ))}
            </ul>
          </div>
          <p className="text-sm text-brand-100/70">{t("For supermarkets and shops in Kigali.")}</p>
        </section>
        <main className="flex flex-col bg-white">
          <div className="flex justify-end p-4"><LanguageSwitch /></div>
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center space-y-6 px-6 pb-12">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            {children}
          </div>
        </main>
      </div>
    </I18nProvider>
  );
}
