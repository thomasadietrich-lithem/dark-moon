/** Onglet Population (D402, Thomas, 2026-12-31) : combien d'habitants sont morts, et de quoi. */
export interface MortDatee { j: number; c: string; n: number }
export type Cause = "faim" | "froid" | "maladie" | "autres";
export type BilanMorts = Record<Cause, { mois: number; total: number }>;
/** Fenêtre de la première colonne. */
export const JOURS_RECENTS = 30;

const causeDe = (c: string): Cause => (c === "faim" || c === "froid" || c === "maladie" ? c : "autres");

/** `recentes` : morts datés ; `causes` : total de la partie par cause. */
export function bilanMorts(recentes: readonly MortDatee[], causes: Readonly<Record<string, number>>, jour: number): BilanMorts {
  const b: BilanMorts = { faim: { mois: 0, total: 0 }, froid: { mois: 0, total: 0 }, maladie: { mois: 0, total: 0 }, autres: { mois: 0, total: 0 } };
  for (const [c, n] of Object.entries(causes)) b[causeDe(c)].total += n;
  for (const m of recentes) if (jour - m.j < JOURS_RECENTS) b[causeDe(m.c)].mois += m.n;
  return b;
}

/** D373 (Thomas, 2026-12-31) : habitants partis (Terreur, événements), sur les 30 derniers jours et sur la partie. */
export function bilanDeparts(recents: readonly MortDatee[], total: number, jour: number): { mois: number; total: number } {
  return { mois: recents.reduce((s, d) => s + (jour - d.j < JOURS_RECENTS ? d.n : 0), 0), total };
}
