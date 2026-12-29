"use client";

import { Banknote, CreditCard, Minus, Pause, Play, Plus, Search, Smartphone, Trash2, Wifi, WifiOff, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useT } from "@/components/i18n-provider";
import { CameraScanner } from "@/components/scanner";
import { buttonClass, cx, INPUT, Notice } from "@/components/ui";
import { callBackend } from "@/lib/backend";
import { dateTime, money } from "@/lib/format";

type Item = { id: number; code: string; name: string; price: number; stock: number; unit: string };
type CartLine = { product: Item; quantity: number };
type QuoteLine = { product_id: number; unit_price: number; subtotal: number; discount: number; total: number; promotions: string[] };
type Quote = { lines: QuoteLine[]; subtotal: number; discount: number; total: number; vat: number };
export type Shift = { id: number; branch_id: number; opened_at: string; opening_float: number; sales_count: number; total: number; by_method: Record<string, number>; refunds: number; expected_cash: number; counted_cash: number | null; cash_difference: number | null; voided_count: number; closed_at: string | null; cashier_name: string };
type Queued = { client_id: string; body: Record<string, unknown>; saved_at: string };
type Held = { id: string; saved_at: string; lines: { id: number; quantity: number }[] };

const QUEUE = "pos-offline-sales";
const HELD = "pos-held-sales";
const METHODS = [
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "momo", label: "MoMo", icon: Smartphone },
  { value: "airtel", label: "Airtel Money", icon: Smartphone },
  { value: "card", label: "Card", icon: CreditCard },
] as const;

/** Whether the server answers. If not, sales are kept on this device (FR-50).
 * Calling the server while it is unreachable would make the page reload. */
async function reachable(): Promise<boolean> {
  if (!navigator.onLine) return false;
  try {
    const response = await fetch("/api/ping", { cache: "no-store", signal: AbortSignal.timeout(3000) });
    return response.ok;
  } catch {
    return false;
  }
}

function load<T>(key: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]");
  } catch {
    return [];
  }
}

export function PointOfSale({ branchId, branchName, cashierName, shopName, shift, otherBranchShift, products }: {
  branchId: number; branchName: string; cashierName: string; shopName: string; shift: Shift | null; otherBranchShift: boolean; products: Item[];
}) {
  const t = useT();
  const router = useRouter();
  const [cart, setCart] = useState<CartLine[]>([]);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [problem, setProblem] = useState<string>();
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState<(typeof METHODS)[number]["value"]>("cash");
  const [received, setReceived] = useState("");
  const [done, setDone] = useState<{ id?: number; total: number; change: number; offline?: boolean }>();
  const [online, setOnline] = useState(true);
  const [queued, setQueued] = useState(0);
  const [held, setHeld] = useState<Held[]>([]);
  const [closing, setClosing] = useState(false);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const byCode = useMemo(() => new Map(products.map((p) => [p.code.toLowerCase(), p])), [products]);
  const quick = useMemo(() => [...products].sort((a, b) => b.stock - a.stock).slice(0, 12), [products]);
  const matches = search.trim().length >= 2 ? products.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 8) : [];

  // ---------- offline queue (FR-50)
  const sync = useCallback(async () => {
    const waiting = load<Queued>(QUEUE);
    setQueued(waiting.length);
    if (!waiting.length || !(await reachable())) return;
    const left: Queued[] = [];
    for (const sale of waiting) {
      try {
        const result = await callBackend("POST", "/pos/sales", sale.body);
        if (!result.ok && result.status === 0) left.push(sale);
        else if (!result.ok) left.push({ ...sale, body: { ...sale.body, _error: result.message } });
      } catch {
        left.push(sale);
      }
    }
    localStorage.setItem(QUEUE, JSON.stringify(left));
    setQueued(left.length);
    if (left.length < waiting.length) router.refresh();
  }, [router]);

  useEffect(() => {
    // Read what this device stored, once the page is running in the browser.
    const first = setTimeout(() => {
      setOnline(navigator.onLine);
      setHeld(load<Held>(HELD));
      sync();
    }, 0);
    const up = () => { setOnline(true); sync(); };
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    const timer = setInterval(sync, 30_000);
    return () => { clearTimeout(first); window.removeEventListener("online", up); window.removeEventListener("offline", down); clearInterval(timer); };
  }, [sync]);

  // ---------- prices from the server, so discounts and blocks are exact (FR-44, FR-43)
  useEffect(() => {
    if (!cart.length) return;
    const timer = setTimeout(async () => {
      if (!(await reachable())) { setQuote(null); setOnline(false); return; }
      setOnline(true);
      try {
        const result = await callBackend<Quote>("POST", "/pos/quote", { branch_id: branchId, lines: cart.map((l) => ({ product_id: l.product.id, quantity: l.quantity })) });
        if (result.ok && result.data) { setQuote(result.data); setProblem(undefined); }
        else if (result.status === 0) { setQuote(null); setOnline(false); }
        else { setQuote(null); setProblem(t(result.message ?? "This cart cannot be sold.")); }
      } catch {
        setQuote(null);
        setOnline(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [cart, branchId, t]);

  function add(product: Item, quantity = 1) {
    setDone(undefined);
    setProblem(undefined);
    setCart((current) => {
      const existing = current.find((l) => l.product.id === product.id);
      return existing ? current.map((l) => (l.product.id === product.id ? { ...l, quantity: l.quantity + quantity } : l)) : [...current, { product, quantity }];
    });
    setSearch("");
    input.current?.focus();
  }

  function scan(code: string) {
    const product = byCode.get(code.trim().toLowerCase());
    if (product) add(product);
    else if (matches.length === 1) add(matches[0]);
    else setProblem(t("No product has the code \"{code}\". Search by name, or set the item aside for the manager.", { code: code.trim() }));
  }

  function setQuantity(id: number, quantity: number) {
    setProblem(undefined);
    setCart((current) => (quantity <= 0 ? current.filter((l) => l.product.id !== id) : current.map((l) => (l.product.id === id ? { ...l, quantity } : l))));
  }

  // An empty cart has no prices to show, whatever the last answer was.
  const priced = cart.length ? quote : null;
  const localTotal = cart.reduce((s, l) => s + l.product.price * l.quantity, 0);
  const total = priced?.total ?? localTotal;
  const paid = method === "cash" ? Number(received || 0) : total;
  const change = paid - total;

  function hold() {
    const next = [...held, { id: crypto.randomUUID(), saved_at: new Date().toISOString(), lines: cart.map((l) => ({ id: l.product.id, quantity: l.quantity })) }];
    localStorage.setItem(HELD, JSON.stringify(next));
    setHeld(next);
    setCart([]);
  }

  function resume(sale: Held) {
    setCart(sale.lines.flatMap((l) => { const p = products.find((x) => x.id === l.id); return p ? [{ product: p, quantity: l.quantity }] : []; }));
    const next = held.filter((h) => h.id !== sale.id);
    localStorage.setItem(HELD, JSON.stringify(next));
    setHeld(next);
  }

  function checkout() {
    if (!cart.length || (method === "cash" && paid < total)) return;
    const body = {
      client_id: crypto.randomUUID(), branch_id: branchId, payment_method: method, amount_received: paid,
      lines: cart.map((l) => ({ product_id: l.product.id, quantity: l.quantity })),
    };
    start(async () => {
      let result;
      try {
        result = (await reachable())
          ? await callBackend<{ id: number; total: number; change_given: number }>("POST", "/pos/sales", body)
          : ({ ok: false, status: 0 } as const);
      } catch {
        result = { ok: false, status: 0 } as const;
      }
      if (result.ok && result.data) {
        setDone({ id: result.data.id, total: result.data.total, change: result.data.change_given });
        router.refresh(); // the shift totals; only when the server can be reached
      } else if (result.status === 0) {
        // No connection: keep the sale on this device and send it later.
        const offline = { ...body, recorded_offline: true, sold_at: new Date().toISOString() };
        const next = [...load<Queued>(QUEUE), { client_id: body.client_id, body: offline, saved_at: offline.sold_at }];
        localStorage.setItem(QUEUE, JSON.stringify(next));
        setQueued(next.length);
        setOnline(false);
        setDone({ total, change, offline: true });
      } else {
        setProblem(t(result.message ?? "Something went wrong. Please try again."));
        return;
      }
      setCart([]);
      setReceived("");
      setMethod("cash");
    });
  }

  if (!shift) {
    return <OpenShift branchId={branchId} branchName={branchName} otherBranchShift={otherBranchShift} />;
  }

  const quoteFor = (id: number) => priced?.lines.find((l) => l.product_id === id);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink-900 px-5 py-4 text-white">
        <div>
          <h1 className="font-display text-2xl font-bold">{t("Point of sale")}</h1>
          <p className="text-sm text-white/60">{shopName} · {branchName} · {cashierName} · {t("Shift since {time}", { time: dateTime(shift.opened_at) })}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium", online ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800")}>
            {online ? <Wifi className="size-4" /> : <WifiOff className="size-4" />}{online ? t("Online") : t("Offline")}
          </span>
          {queued > 0 && <button type="button" onClick={sync} className={buttonClass("secondary", "sm")}>{t("{count} sale(s) waiting to send", { count: queued })}</button>}
          <span className="rounded-full bg-white/10 px-2.5 py-1">{t("{count} sales, {total}", { count: shift.sales_count, total: money(shift.total) })}</span>
          <button type="button" onClick={() => setClosing(true)} className="rounded-lg border border-white/25 px-3 py-1.5 text-sm font-medium hover:bg-white/10">{t("Close shift")}</button>
        </div>
      </div>

      {closing && <CloseShift shift={shift} onCancel={() => setClosing(false)} />}

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="space-y-4 lg:col-span-3" aria-label={t("Add items")}>
          <form onSubmit={(e) => { e.preventDefault(); if (search.trim()) scan(search); }} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
              <input ref={input} autoFocus value={search} onChange={(e) => setSearch(e.target.value)} aria-label={t("Scan or search")}
                placeholder={t("Scan a barcode, or type a name")} className={cx(INPUT, "w-full py-3 pl-10 text-base")} />
              {matches.length > 0 && (
                <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
                  {matches.map((p) => (
                    <li key={p.id}><button type="button" onClick={() => add(p)} className="flex w-full justify-between px-3 py-2 text-left hover:bg-slate-50">
                      <span>{p.name}</span><span className="tabular-nums text-slate-600">{money(p.price)}</span>
                    </button></li>
                  ))}
                </ul>
              )}
            </div>
            <CameraScanner onCode={scan} />
          </form>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
            {quick.map((p) => (
              <button key={p.id} type="button" onClick={() => add(p)} disabled={p.stock <= 0}
                className="group relative flex min-h-24 flex-col justify-between rounded-2xl border border-[#e7e1d5] bg-white p-3 pt-4 text-left shadow-[0_6px_16px_-12px_rgb(20_26_46/0.4)] transition hover:-translate-y-0.5 hover:border-brand-600 active:translate-y-0 disabled:opacity-40">
                <span aria-hidden className="absolute right-3 top-3 size-2.5 rounded-full border border-[#d9d2c4] bg-paper" />
                <span className="line-clamp-2 pr-4 text-sm font-medium leading-tight">{p.name}</span>
                <span className="mt-2 inline-flex w-fit rounded-md bg-brand-50 px-2 py-0.5 font-display text-sm font-bold tabular-nums text-brand-800">{money(p.price)}</span>
              </button>
            ))}
          </div>
          {held.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="mb-2 text-sm font-medium">{t("Held sales")}</p>
              <div className="flex flex-wrap gap-2">
                {held.map((h) => (
                  <button key={h.id} type="button" onClick={() => resume(h)} className={buttonClass("secondary", "sm")}>
                    <Play className="size-4" />{dateTime(h.saved_at).slice(11)} · {t("{count} items", { count: h.lines.reduce((s, l) => s + l.quantity, 0) })}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="receipt-edge mb-3 flex flex-col self-start rounded-t-2xl bg-white shadow-[0_10px_30px_-18px_rgb(20_26_46/0.45)] lg:col-span-2" aria-label={t("Cart")}>
          <div aria-hidden className="barcode-stripes h-2 rounded-t-2xl text-ink-900/80" />
          <div className="flex items-center justify-between border-b border-dashed border-[#d9d2c4] px-4 py-3">
            <h2 className="font-display text-lg font-bold">{t("Cart")}</h2>
            {cart.length > 0 && (
              <span className="flex gap-1">
                <button type="button" onClick={hold} className={buttonClass("ghost", "sm")}><Pause className="size-4" />{t("Hold")}</button>
                <button type="button" onClick={() => { if (window.confirm(t("Cancel this sale?"))) setCart([]); }} className={buttonClass("ghost", "sm")}><X className="size-4" />{t("Cancel")}</button>
              </span>
            )}
          </div>
          {done && (
            <div className="m-4">
              <Notice tone={done.offline ? "amber" : "green"}>
                <p className="text-base font-semibold">{done.offline ? t("Saved on this device: it will be sent when the connection returns.") : t("Sale recorded.")}</p>
                <p>{t("Total {total} · Change {change}", { total: money(done.total), change: money(done.change) })}</p>
                {done.id && <Link href={`/sales/${done.id}/receipt`} className="font-medium underline">{t("Print receipt")}</Link>}
              </Notice>
            </div>
          )}
          {problem && <div className="mx-4 mt-4"><Notice tone="red">{problem}</Notice></div>}
          <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto">
            {cart.length === 0 && !done && <li className="p-6 text-center text-sm text-slate-500">{t("Scan or tap a product to start.")}</li>}
            {cart.map((line) => {
              const priced = quoteFor(line.product.id);
              return (
                <li key={line.product.id} className="flex items-start gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-tight">{line.product.name}</p>
                    <p className="text-xs text-slate-500">{money(line.product.price)} × {line.quantity}</p>
                    {priced && priced.discount > 0 && <p className="text-xs font-medium text-green-700">{priced.promotions.join(", ")}: −{money(priced.discount)}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => setQuantity(line.product.id, line.quantity - 1)} className="rounded-lg border border-slate-300 p-1.5" aria-label={t("One less")}><Minus className="size-4" /></button>
                    <input type="number" min={0} value={line.quantity} onChange={(e) => setQuantity(line.product.id, Number(e.target.value))} className="w-14 rounded-lg border border-slate-300 py-1 text-center tabular-nums" aria-label={t("Quantity")} />
                    <button type="button" onClick={() => setQuantity(line.product.id, line.quantity + 1)} className="rounded-lg border border-slate-300 p-1.5" aria-label={t("One more")}><Plus className="size-4" /></button>
                  </div>
                  <div className="w-24 text-right tabular-nums">
                    {priced && priced.discount > 0 && <p className="text-xs text-slate-400 line-through">{money(priced.subtotal)}</p>}
                    <p className="font-semibold">{money(priced?.total ?? line.product.price * line.quantity)}</p>
                  </div>
                  <button type="button" onClick={() => setQuantity(line.product.id, 0)} className="p-1 text-slate-400 hover:text-red-600" aria-label={t("Remove")}><Trash2 className="size-4" /></button>
                </li>
              );
            })}
          </ul>
          {cart.length > 0 && (
            <div className="space-y-3 border-t border-dashed border-[#d9d2c4] p-4">
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between"><dt>{t("Subtotal")}</dt><dd className="tabular-nums">{money(priced?.subtotal ?? localTotal)}</dd></div>
                {priced && priced.discount > 0 && <div className="flex justify-between text-green-700"><dt>{t("You save")}</dt><dd className="tabular-nums">−{money(priced.discount)}</dd></div>}
                {priced && <div className="flex justify-between text-slate-500"><dt>{t("VAT included")}</dt><dd className="tabular-nums">{money(priced.vat)}</dd></div>}
                <div className="flex justify-between border-t border-dashed border-[#d9d2c4] pt-2 font-display text-3xl font-bold"><dt>{t("Total")}</dt><dd className="tabular-nums">{money(total)}</dd></div>
                {!priced && !problem && <p className="text-xs text-amber-700">{online ? t("Checking prices...") : t("Offline: list prices shown; discounts apply when the sale is sent.")}</p>}
              </dl>
              <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label={t("Payment method")}>
                {METHODS.map((m) => (
                  <button key={m.value} type="button" role="radio" aria-checked={method === m.value} onClick={() => setMethod(m.value)}
                    className={cx("flex flex-col items-center gap-1 rounded-lg border px-2 py-2 text-xs font-medium", method === m.value ? "border-brand-700 bg-brand-50 text-brand-800" : "border-slate-300")}>
                    <m.icon className="size-5" />{t(m.label)}
                  </button>
                ))}
              </div>
              {method === "cash" && (
                <div className="space-y-2">
                  <label className="block text-sm font-medium">{t("Amount received")}
                    <input type="number" min={0} value={received} onChange={(e) => setReceived(e.target.value)} className={cx(INPUT, "mt-1 w-full text-lg")} />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[total, Math.ceil(total / 1000) * 1000, Math.ceil(total / 5000) * 5000, Math.ceil(total / 10000) * 10000].filter((v, i, a) => v > 0 && a.indexOf(v) === i).map((v) => (
                      <button key={v} type="button" onClick={() => setReceived(String(v))} className={buttonClass("secondary", "sm")}>{v.toLocaleString("en-US")}</button>
                    ))}
                  </div>
                  {received && <p className={cx("text-lg font-semibold", change < 0 ? "text-red-700" : "text-slate-900")}>{change < 0 ? t("Short by {amount}", { amount: money(-change) }) : t("Change: {amount}", { amount: money(change) })}</p>}
                </div>
              )}
              <button type="button" onClick={checkout} disabled={pending || Boolean(problem) || (method === "cash" && paid < total)}
                className="w-full rounded-xl bg-brand-700 py-4 font-display text-xl font-bold text-white shadow-[0_8px_20px_-8px_rgb(194_65_28/0.7)] transition hover:bg-brand-800 active:translate-y-px disabled:opacity-50">
                {pending ? t("Please wait...") : t("Checkout {total}", { total: money(total) })}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function OpenShift({ branchId, branchName, otherBranchShift }: { branchId: number; branchName: string; otherBranchShift: boolean }) {
  const t = useT();
  const router = useRouter();
  const [float, setFloat] = useState("0");
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <div className="mx-auto max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold">{t("Open a shift")}</h1>
      <p className="text-sm text-slate-600">{t("Sales are recorded in your shift at {branch}. Count the cash in the drawer first.", { branch: branchName })}</p>
      {otherBranchShift && <Notice tone="amber">{t("You have an open shift in another branch. Close it there first.")}</Notice>}
      {message && <Notice tone="red">{message}</Notice>}
      <label className="block text-sm font-medium">{t("Opening cash (float, RWF)")}
        <input type="number" min={0} value={float} onChange={(e) => setFloat(e.target.value)} className={cx(INPUT, "mt-1 w-full")} />
      </label>
      <button type="button" disabled={pending} className={buttonClass()} onClick={() => start(async () => {
        const result = await callBackend("POST", "/pos/shifts/open", { branch_id: branchId, opening_float: Number(float || 0) });
        if (!result.ok) return setMessage(t(result.message ?? "Something went wrong. Please try again."));
        router.refresh();
      })}>{pending ? t("Please wait...") : t("Open shift")}</button>
    </div>
  );
}

function CloseShift({ shift, onCancel }: { shift: Shift; onCancel: () => void }) {
  const t = useT();
  const router = useRouter();
  const [counted, setCounted] = useState("");
  const [summary, setSummary] = useState<Shift>();
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();
  const shown = summary ?? shift;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4" role="dialog" aria-modal="true" aria-label={t("Close shift")}>
      <div className="w-full max-w-md space-y-4 rounded-xl bg-white p-6">
        <h2 className="text-lg font-semibold">{summary ? t("Shift closed") : t("Close shift")}</h2>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between"><dt>{t("Sales")}</dt><dd>{shown.sales_count}</dd></div>
          {Object.entries(shown.by_method).map(([m, v]) => <div key={m} className="flex justify-between"><dt>{t(METHODS.find((x) => x.value === m)?.label ?? m)}</dt><dd className="tabular-nums">{money(v)}</dd></div>)}
          <div className="flex justify-between"><dt>{t("Refunds")}</dt><dd className="tabular-nums">{money(shown.refunds)}</dd></div>
          <div className="flex justify-between font-semibold"><dt>{t("Expected cash in the drawer")}</dt><dd className="tabular-nums">{money(shown.expected_cash)}</dd></div>
          {summary && <div className={cx("flex justify-between font-semibold", (summary.cash_difference ?? 0) !== 0 && "text-red-700")}><dt>{t("Difference")}</dt><dd className="tabular-nums">{money(summary.cash_difference)}</dd></div>}
        </dl>
        {message && <Notice tone="red">{message}</Notice>}
        {summary ? (
          <div className="flex gap-2">
            <button type="button" onClick={() => window.print()} className={buttonClass("secondary")}>{t("Print")}</button>
            <button type="button" onClick={() => router.refresh()} className={buttonClass()}>{t("Done")}</button>
          </div>
        ) : (
          <>
            <label className="block text-sm font-medium">{t("Cash counted in the drawer (RWF)")}
              <input type="number" min={0} value={counted} onChange={(e) => setCounted(e.target.value)} className={cx(INPUT, "mt-1 w-full")} />
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={onCancel} className={buttonClass("secondary")}>{t("Back")}</button>
              <button type="button" disabled={pending || counted === ""} className={buttonClass()} onClick={() => start(async () => {
                const result = await callBackend<Shift>("POST", "/pos/shifts/close", { counted_cash: Number(counted) });
                if (!result.ok || !result.data) return setMessage(t(result.message ?? "Something went wrong. Please try again."));
                setSummary(result.data);
              })}>{pending ? t("Please wait...") : t("Close shift")}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
