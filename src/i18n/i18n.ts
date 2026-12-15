/**
 * Deux langues dès le premier jour (socle §4) : les textes s'écrivent en français dans le code,
 * `tr()` donne leur version anglaise depuis `en.ts`. Le test « i18n » échoue si un texte n'a pas son anglais.
 */
import { EN } from "./en";

export type Lang = "fr" | "en";
let lang: Lang = "fr";

export function setLang(l: Lang): void {
  lang = l;
}

export function getLang(): Lang {
  return lang;
}

/** Le texte dans la langue choisie (le français tel quel). */
export function tr(s: string): string {
  if (lang === "fr") return s;
  return EN[s] ?? s;
}
