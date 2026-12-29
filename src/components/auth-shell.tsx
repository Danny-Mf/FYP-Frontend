import { getLang, getT } from "@/lib/i18n-server";
import { BrandMark } from "./brand";
import { I18nProvider } from "./i18n-provider";
import { ShelfLife } from "./shelf-life";
import { LanguageSwitch } from "./topbar-controls";

/** The two-panel page around login, sign-up and password reset. */
export async function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const lang = await getLang();
  const t = await getT();
  return (
    <I18nProvider lang={lang}>
      <div className="grid min-h-screen lg:grid-cols-2">
        <section className="sticky top-0 hidden h-screen flex-col justify-between gap-6 overflow-x-hidden overflow-y-auto bg-ink-900 p-10 text-white lg:flex">
          <div className="relative flex items-center gap-3">
            <BrandMark className="size-11" animated />
            <p className="font-display text-lg font-bold">{t("Expiry and stock system")}</p>
          </div>
          <div className="relative space-y-10">
            <div className="space-y-4">
              <h2 className="max-w-2xl font-display text-4xl font-bold leading-tight text-balance xl:text-5xl">
                {t("Every product on the shelf has a clock.")}{" "}
                <span className="text-brand-600">{t("We help you beat it.")}</span>
              </h2>
              <p className="text-lg text-white/75">{t("Know what expires, and where it is on the shelves.")}</p>
            </div>
            <ShelfLife t={t} />
          </div>
          <div className="relative hidden space-y-3 [@media(min-height:850px)]:block">
            <div aria-hidden className="barcode-stripes h-8 w-56 text-white/20" />
            <p className="text-sm text-white/50">{t("For supermarkets and shops in Kigali.")}</p>
          </div>
        </section>
        <main className="flex flex-col bg-paper">
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-2.5 lg:invisible">
              <BrandMark className="size-9" />
              <p className="font-display font-bold text-ink-900">{t("Expiry and stock system")}</p>
            </div>
            <LanguageSwitch />
          </div>
          <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 pb-12 sm:px-6">
            <div className="receipt-edge space-y-6 bg-white p-6 [&_input]:py-2.5 shadow-[0_8px_24px_-16px_rgb(20_26_46/0.25)] sm:p-8">
              <div className="space-y-1.5">
                <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">{title}</h1>
                {subtitle && <p className="text-slate-600">{subtitle}</p>}
              </div>
              {children}
            </div>
          </div>
        </main>
      </div>
    </I18nProvider>
  );
}
