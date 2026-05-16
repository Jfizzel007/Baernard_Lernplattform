"use client";

import de, { type Dictionary } from "./de";
import en from "./en";
import { useUserStore } from "@/lib/store";

export const LANGUAGES = ["de", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

export const LANGUAGE_LABELS: Record<Language, string> = {
  de: "Deutsch",
  en: "English",
};

export const LANGUAGE_SHORT: Record<Language, string> = {
  de: "DE",
  en: "EN",
};

const DICTIONARIES: Record<Language, Dictionary> = { de, en };

export function getDictionary(lang: Language): Dictionary {
  return DICTIONARIES[lang] ?? DICTIONARIES.de;
}

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);
}

/** Hook returning the current dictionary, reactive to language changes. */
export function useT(): Dictionary {
  const language = useUserStore((s) => s.language);
  return getDictionary(language);
}
