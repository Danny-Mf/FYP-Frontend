/** Formatting the SRS asks for: RWF, DD/MM/YYYY and the 24-hour clock in CAT. */

const ZONE = "Africa/Kigali";

export function money(value: number | null | undefined): string {
  if (value === null || value === undefined) return "-";
  return `${Math.round(value).toLocaleString("en-US")} RWF`;
}

export function number(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined) return "-";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function parts(value: string | Date, withTime: boolean) {
  // Plain dates ("2026-12-23") are calendar days: show them as they are.
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-");
    return `${d}/${m}/${y}`;
  }
  const date = typeof value === "string" ? new Date(value) : value;
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } : {}),
  });
  return format.format(date).replace(",", "");
}

export function date(value: string | Date | null | undefined): string {
  return value ? parts(value, false) : "-";
}

export function dateTime(value: string | Date | null | undefined): string {
  return value ? parts(value, true) : "-";
}

/** Today in Kigali as YYYY-MM-DD, for date inputs. */
export function todayIso(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date());
}

export function addDaysIso(iso: string, days: number): string {
  const day = new Date(`${iso}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

export function words(value: string): string {
  return value.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
}
