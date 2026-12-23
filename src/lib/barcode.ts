import "server-only";
import bwipjs from "bwip-js/node";

/** An SVG barcode or QR code, drawn on the server (FR-12, FR-17, FR-34). */
export function barcodeSvg(text: string, kind: "qrcode" | "ean13" | "code128" = "code128", height = 10): string {
  try {
    return bwipjs.toSVG({
      bcid: kind,
      text,
      scale: 2,
      height: kind === "qrcode" ? undefined : height,
      includetext: kind !== "qrcode",
      textxalign: "center",
    });
  } catch {
    // A code that is not a valid EAN-13 still prints, as Code 128.
    return kind === "ean13" ? barcodeSvg(text, "code128", height) : "";
  }
}

export function productBarcode(code: string): string {
  return barcodeSvg(code, /^\d{13}$/.test(code) ? "ean13" : "code128");
}
