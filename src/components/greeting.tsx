import { connection } from "next/server";
import type { T } from "@/lib/i18n";
import { BrandMark } from "./brand";

/** A greeting in the language of the shop floor, and one thing to focus on. */
export async function Greeting({ name, focus, actions, t }: { name: string; focus: string; actions?: React.ReactNode; t: T }) {
  await connection(); // the time of day belongs to this request
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Kigali", hour: "2-digit", hourCycle: "h23" }).format(now));
  // Kinyarwanda says "Mwaramutse" until midday and "Mwiriwe" after; both read naturally to everyone in Kigali.
  const hello = hour < 12 ? "Mwaramutse" : "Mwiriwe";
  const english = hour < 12 ? t("Good morning") : hour < 18 ? t("Good afternoon") : t("Good evening");
  const today = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Kigali", weekday: "long", day: "numeric", month: "long" }).format(now);
  const first = name.split(" ")[0];
  return (
    <section className="relative overflow-hidden rounded-3xl bg-ink-900 px-6 py-7 text-white sm:px-8">
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 opacity-15"><BrandMark className="size-56" /></div>
      <div aria-hidden className="barcode-stripes absolute bottom-0 right-8 h-10 w-40 text-white/10" />
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-sm text-white/60">{today}</p>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">
            {hello}, {first}<span className="text-brand-600">.</span>
          </h1>
          <p className="text-sm text-white/60">{english}</p>
          <p className="pt-2 text-base text-white/90">{focus}</p>
        </div>
        {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
      </div>
    </section>
  );
}
