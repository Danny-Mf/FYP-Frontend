import type { T } from "@/lib/i18n";
import { cx } from "./ui";

/** What the system does as a product gets older. These are its rules, not
 * stock figures: nobody is logged in where this is shown. */
const STAGES = [
  { label: "Safe", note: "Full price", left: 0.85, color: "#22c55e", bar: "bg-green-500" },
  { label: "Near expiry", note: "On the watch list", left: 0.45, color: "#fbbf24", bar: "bg-amber-400" },
  { label: "Critical", note: "Price cut suggested", left: 0.15, color: "#ef4444", bar: "bg-red-500" },
  { label: "Expired", note: "Blocked at the till", left: 0, color: "#94a3b8", bar: "bg-slate-400" },
];
const ROUND = 2 * Math.PI * 15; // length of the clock's ring

/** A carton with a clock on it: the ring is the time left. */
function Carton({ left, color }: { left: number; color: string }) {
  const expired = left === 0;
  return (
    <svg viewBox="0 0 80 112" className={cx("mx-auto h-28 xl:h-32", expired && "opacity-55")} aria-hidden>
      <path d="M22 4h36v10H22Z" fill="#d9d2c4" />
      <path d="M22 14h36l14 20H8Z" fill="#ece6d9" />
      <path d="M8 34h64v78H8Z" fill="#f6f3ec" />
      <path d="M58 14l14 20v78H60V34Z" fill="#141a2e" opacity="0.1" />
      <circle cx="40" cy="70" r="21" fill="#141a2e" />
      <circle cx="40" cy="70" r="15" fill="none" stroke="#fff" strokeOpacity="0.18" strokeWidth="5" />
      {expired ? (
        <path d="M34 64l12 12m0-12-12 12" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      ) : (
        <circle cx="40" cy="70" r="15" fill="none" stroke={color} strokeWidth="5"
          strokeDasharray={`${ROUND * left} ${ROUND}`} transform="rotate(-90 40 70)" />
      )}
    </svg>
  );
}

/** One product at four ages, standing on a shelf with price-tag labels. */
export function ShelfLife({ t }: { t: T }) {
  return (
    <ol className="grid max-w-2xl grid-cols-4">
      {STAGES.map(({ label, note, left, color, bar }) => (
        <li key={label}>
          <Carton left={left} color={color} />
          <div className="border-t-4 border-[#d9d2c4] bg-ink-700 px-1.5 py-2">
            <p className="overflow-hidden rounded bg-white text-center text-xs font-bold text-ink-900 xl:text-sm">
              <span aria-hidden className={cx("block h-1.5", bar)} />
              <span className="block px-1 py-1.5">{t(label)}</span>
            </p>
          </div>
          <p className="px-2 pt-3 text-center text-sm leading-snug text-white/75">{t(note)}</p>
        </li>
      ))}
    </ol>
  );
}
