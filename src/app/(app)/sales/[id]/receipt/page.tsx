import { PrintButton } from "@/components/print-button";
import { ButtonLink } from "@/components/ui";
import { dateTime, money, words } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { getAsUser, requireUser, SALES_STAFF } from "@/lib/session";
import type { SaleDetail } from "../page";

/** A receipt for a 58 or 80 mm printer, or the screen (FR-46).
 * Official tax receipts remain the job of the RRA EBM. */
export default async function ReceiptPage({ params }: PageProps<"/sales/[id]/receipt">) {
  await requireUser(SALES_STAFF);
  const t = await getT();
  const { id } = await params;
  const sale = await getAsUser<SaleDetail>(`/sales/${Number(id)}`);
  return (
    <>
      <div className="no-print flex gap-2"><PrintButton label={t("Print receipt")} /><ButtonLink href="/pos" variant="secondary">{t("Back to the till")}</ButtonLink></div>
      <article className="mx-auto w-[80mm] max-w-full bg-white p-4 font-mono text-[12px] leading-snug text-black shadow print:w-full print:shadow-none">
        <header className="text-center">
          <p className="text-sm font-bold">{sale.shop_name}</p>
          <p>{sale.branch_name}</p>
          {sale.tin && <p>TIN {sale.tin}</p>}
          <p>{dateTime(sale.sold_at)} · #{sale.id}</p>
          <p>{t("Cashier")}: {sale.cashier_name}</p>
        </header>
        <hr className="my-2 border-dashed border-black" />
        {sale.items.map((item) => (
          <div key={item.id} className="mb-1">
            <p>{item.product_name}</p>
            <p className="flex justify-between"><span>{item.quantity} × {item.unit_price.toLocaleString("en-US")}</span><span>{(item.quantity * item.unit_price).toLocaleString("en-US")}</span></p>
            {item.discount > 0 && <p className="flex justify-between"><span>  {item.promotion ?? t("Discount")}</span><span>−{item.discount.toLocaleString("en-US")}</span></p>}
          </div>
        ))}
        <hr className="my-2 border-dashed border-black" />
        <p className="flex justify-between"><span>{t("Subtotal")}</span><span>{money(sale.subtotal)}</span></p>
        {sale.discount_total > 0 && <p className="flex justify-between"><span>{t("You saved")}</span><span>−{money(sale.discount_total)}</span></p>}
        <p className="flex justify-between text-sm font-bold"><span>{t("TOTAL")}</span><span>{money(sale.total)}</span></p>
        <p className="flex justify-between"><span>{t("VAT included (18%)")}</span><span>{money(sale.vat_total)}</span></p>
        <p className="flex justify-between"><span>{t(words(sale.payment_method))}</span><span>{money(sale.amount_received)}</span></p>
        <p className="flex justify-between"><span>{t("Change")}</span><span>{money(sale.change_given)}</span></p>
        {sale.status === "voided" && <p className="mt-2 text-center font-bold">*** {t("VOIDED")} ***</p>}
        <hr className="my-2 border-dashed border-black" />
        <footer className="text-center">
          {sale.receipt_text && <p>{sale.receipt_text}</p>}
          <p className="mt-1 text-[10px]">{t("This is not a tax invoice. The EBM receipt is the official receipt.")}</p>
        </footer>
      </article>
    </>
  );
}
