import { rw } from "./messages-rw";

/** The interface is in English and Kinyarwanda (NFR-14). Text is written in
 * English in the code; `translate` swaps in the Kinyarwanda version. */
export type Lang = "en" | "rw";

export type T = (text: string, values?: Record<string, string | number>) => string;

export function translate(
  lang: Lang,
  text: string,
  values?: Record<string, string | number>,
): string {
  let result = lang === "rw" ? (rw[text] ?? text) : text;
  if (values) {
    for (const [key, value] of Object.entries(values)) {
      result = result.replaceAll(`{${key}}`, String(value));
    }
  }
  return result;
}

export function translator(lang: Lang): T {
  return (text, values) => translate(lang, text, values);
}
