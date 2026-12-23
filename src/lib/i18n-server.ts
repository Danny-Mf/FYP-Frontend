import "server-only";
import { cookies } from "next/headers";
import { type Lang, type T, translator } from "./i18n";

export const LANG_COOKIE = "lang";

export async function getLang(): Promise<Lang> {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  return value === "rw" ? "rw" : "en";
}

export async function getT(): Promise<T> {
  return translator(await getLang());
}

export async function saveLang(lang: string) {
  (await cookies()).set(LANG_COOKIE, lang === "rw" ? "rw" : "en", {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
}
