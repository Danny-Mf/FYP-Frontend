"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/i18n-provider";
import { buttonClass, cx, INPUT, Notice } from "@/components/ui";
import { callBackend } from "@/lib/backend";
import { money } from "@/lib/format";

type Item = { id: number; name: string; price: number; cost: number | null };

/** A promotion, with its margin shown before saving (FR-79). */
export function PromotionForm({ products, maxDiscount, branchId }: { products: Item[]; maxDiscount: number; branchId: number | null }) {
  const t = useT();
  const router = useRouter();
  const [type, setType] = useState("percent");
  const [name, setName] = useState("");
  const [productId, setProductId] = useState("");
  const [value, setValue] = useState("");
  const [buy, setBuy] = useState("2");
  const [free, setFree] = useState("1");
  const [bundle, setBundle] = useState<{ id: string; qty: string }[]>([{ id: "", qty: "1" }, { id: "", qty: "1" }]);
  const [starts, setStarts] = useState("");
  const [ends, setEnds] = useState("");
  const [override, setOverride] = useState("");
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();

  const product = products.find((p) => String(p.id) === productId);
  const off = !product || !value ? 0 : type === "percent" ? Math.floor((product.price * Number(value)) / 100) : type === "amount" ? Number(value) : 0;
  const after = product ? product.price - off : 0;
  const margin = product?.cost != null ? after - product.cost : null;
  const pct = product ? (off * 100) / product.price : 0;
  const bundleFull = bundle.reduce((sum, b) => sum + (products.find((p) => String(p.id) === b.id)?.price ?? 0) * Number(b.qty || 0), 0);
  const needsOverride = pct > maxDiscount || (margin !== null && margin < 0);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const body: Record<string, unknown> = {
      name, type, value: Number(value || 0),
      starts_at: starts ? new Date(starts).toISOString() : null,
      ends_at: ends ? new Date(ends).toISOString() : null,
      override_reason: override.trim() || null,
      branch_id: branchId,
    };
    if (type === "bundle") body.bundle = bundle.filter((b) => b.id).map((b) => [Number(b.id), Number(b.qty)]);
    else body.product_id = Number(productId) || null;
    if (type === "buy_x_get_y") Object.assign(body, { buy_quantity: Number(buy), free_quantity: Number(free) });
    start(async () => {
      const result = await callBackend("POST", "/promotions", body);
      if (!result.ok) return setMessage(t(result.message ?? "Something went wrong. Please try again."));
      setMessage(undefined);
      setName(""); setValue(""); setOverride("");
      router.refresh();
    });
  }

  const label = "block text-sm font-medium text-slate-800";
  return (
    <form onSubmit={submit} className="space-y-4">
      {message && <Notice tone="red">{message}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className={label}>{t("Name")} *<input required value={name} onChange={(e) => setName(e.target.value)} className={cx(INPUT, "mt-1 w-full")} placeholder={t("e.g. Weekend yoghurt deal")} /></label>
        <label className={label}>{t("Type")}
          <select value={type} onChange={(e) => setType(e.target.value)} className={cx(INPUT, "mt-1 w-full")}>
            <option value="percent">{t("Percentage off")}</option>
            <option value="amount">{t("Fixed amount off")}</option>
            <option value="buy_x_get_y">{t("Buy X get Y free")}</option>
            <option value="bundle">{t("Bundle price")}</option>
          </select>
        </label>
        {type !== "bundle" && (
          <label className={label}>{t("Product")} *
            <select required value={productId} onChange={(e) => setProductId(e.target.value)} className={cx(INPUT, "mt-1 w-full")}>
              <option value="">{t("Choose a product")}</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({money(p.price)})</option>)}
            </select>
          </label>
        )}
        {(type === "percent" || type === "amount") && (
          <label className={label}>{type === "percent" ? t("Percentage off") : t("Amount off (RWF)")} *
            <input required type="number" min={1} max={type === "percent" ? 100 : undefined} value={value} onChange={(e) => setValue(e.target.value)} className={cx(INPUT, "mt-1 w-full")} />
          </label>
        )}
        {type === "buy_x_get_y" && (
          <>
            <label className={label}>{t("Buy")}<input type="number" min={1} value={buy} onChange={(e) => setBuy(e.target.value)} className={cx(INPUT, "mt-1 w-full")} /></label>
            <label className={label}>{t("Get free")}<input type="number" min={1} value={free} onChange={(e) => setFree(e.target.value)} className={cx(INPUT, "mt-1 w-full")} /></label>
          </>
        )}
        <label className={label}>{t("Starts (optional)")}<input type="datetime-local" value={starts} onChange={(e) => setStarts(e.target.value)} className={cx(INPUT, "mt-1 w-full")} /></label>
        <label className={label}>{t("Ends (optional)")}<input type="datetime-local" value={ends} onChange={(e) => setEnds(e.target.value)} className={cx(INPUT, "mt-1 w-full")} /></label>
      </div>
      {type === "bundle" && (
        <fieldset className="space-y-2">
          <legend className={label}>{t("Products in the bundle")}</legend>
          {bundle.map((b, i) => (
            <div key={i} className="flex gap-2">
              <select value={b.id} onChange={(e) => setBundle(bundle.map((x, j) => (j === i ? { ...x, id: e.target.value } : x)))} className={cx(INPUT, "flex-1")} aria-label={t("Product")}>
                <option value="">{t("Choose a product")}</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({money(p.price)})</option>)}
              </select>
              <input type="number" min={1} value={b.qty} onChange={(e) => setBundle(bundle.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))} className={cx(INPUT, "w-20")} aria-label={t("Quantity")} />
            </div>
          ))}
          <button type="button" onClick={() => setBundle([...bundle, { id: "", qty: "1" }])} className={buttonClass("ghost", "sm")}>+ {t("Add product")}</button>
          <label className={label}>{t("Bundle price (RWF)")} *
            <input required type="number" min={1} value={value} onChange={(e) => setValue(e.target.value)} className={cx(INPUT, "mt-1 w-48")} />
          </label>
          {bundleFull > 0 && <p className="text-sm text-slate-600">{t("Bought separately: {full}. Saving: {saving}.", { full: money(bundleFull), saving: money(bundleFull - Number(value || 0)) })}</p>}
        </fieldset>
      )}
      {product && (type === "percent" || type === "amount") && value && (
        <div className={cx("rounded-lg border p-3 text-sm", margin !== null && margin < 0 ? "border-red-200 bg-red-50" : "border-slate-200 bg-slate-50")}>
          <p>{t("Price {from} → {to} ({pct}% off).", { from: money(product.price), to: money(after), pct: pct.toFixed(0) })}</p>
          <p className="font-semibold">{margin === null ? t("No cost recorded yet, so the margin is unknown.") : t("Margin per unit: {margin}", { margin: money(margin) })}</p>
        </div>
      )}
      {needsOverride && (
        <label className={label}>
          {pct > maxDiscount ? t("This is above the shop maximum of {max}%. Give an override reason:", { max: maxDiscount }) : t("This sells below cost. Give an override reason:")}
          <input required value={override} onChange={(e) => setOverride(e.target.value)} className={cx(INPUT, "mt-1 w-full")} />
        </label>
      )}
      <button type="submit" disabled={pending} className={buttonClass()}>{pending ? t("Please wait...") : t("Create promotion")}</button>
    </form>
  );
}
