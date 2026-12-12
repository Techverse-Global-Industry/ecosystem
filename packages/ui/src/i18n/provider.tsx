"use client";
import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LOCALE, type Locale } from "./locale.ts";
import { UI_TEXT } from "./ui-text.ts";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Set once in each app's root layout from the request; client components read it with useLocale(). */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export const useLocale = () => useContext(LocaleContext);

/** Strings for the shared components in this package. */
export const useUiText = () => UI_TEXT[useLocale()];
