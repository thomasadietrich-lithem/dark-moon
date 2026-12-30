/**
 * Campagne 2 : ordre et ouverture des dix chapitres (D297, D325, D326). Deux chapitres sans maladie, puis le mal des
 * ardents ; après le chapitre 7, les chapitres 8 et 9 s'ouvrent ensemble, et le 10 dès que l'un des deux est fini.
 * Le numéro d'une mission ne change jamais, même si son chapitre change de place : parties enregistrées, statistiques et
 * progression restent justes. Un nouveau chapitre prend un numéro neuf, et se range ici.
 */
export const ORDRE_C2 = [11, 12, 6, 7, 8, 9, 10, 13, 14, 15];
/** Chapitres joués à la suite avant le choix. */
export const TRONC = 7;
export const AVANT: number[][] = [[], [0], [1], [2], [3], [4], [5], [6], [6], [7, 8]];
/** Chapitre ouvert (0 à 9) : le premier, un chapitre déjà gagné, ou celui dont au moins un chapitre d'avant est gagné. */
export const chapitreOuvert = (i: number, gagne: (i: number) => boolean): boolean => gagne(i) || !AVANT[i].length || AVANT[i].some(gagne);

/**
 * Missions gagnées. Avant la 0.0.468, la progression était un nombre de chapitres (« dm_campagne2 »), comptés depuis la
 * mission 6 : il est relu ici, pour que personne ne perde un chapitre fini.
 */
export function gagneesC2(liste: string | null, ancienNombre: string | null): number[] {
  const n = Math.min(5, Math.max(0, Number(ancienNombre) || 0));
  const l = new Set(Array.from({ length: n }, (_, i) => 6 + i));
  try {
    for (const m of JSON.parse(liste ?? "[]") as number[]) if (ORDRE_C2.includes(m)) l.add(m);
  } catch { /* liste abîmée : on garde l'ancien nombre */ }
  return [...l];
}
