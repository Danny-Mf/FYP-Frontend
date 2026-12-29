"use client";

import { useEffect, useState } from "react";
import { useT } from "./i18n-provider";

/** The shop's time, always in view: expiry is about time (CAT, 24-hour clock). */
export function KigaliClock() {
  const t = useT();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(new Date()), 0);
    const timer = setInterval(() => setNow(new Date()), 20_000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, []);
  if (!now) return null;
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Kigali", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Kigali", weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }).format(now);
  return (
    <div className="mx-3 mb-4 rounded-xl bg-white/5 px-4 py-3 text-brand-50/85">
      <p className="font-display text-2xl font-bold tabular-nums text-white">{time}</p>
      <p className="text-xs">{day} · {t("Kigali time")}</p>
      <div aria-hidden className="barcode-stripes mt-3 h-5 text-white/15" />
    </div>
  );
}
