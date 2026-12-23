"use client";

import { createContext, use } from "react";
import { type Lang, translator } from "@/lib/i18n";

const LangContext = createContext<Lang>("en");

export function I18nProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext value={lang}>{children}</LangContext>;
}

/** Translate text in client components. */
export function useT() {
  return translator(use(LangContext));
}

export function useLang(): Lang {
  return use(LangContext);
}
