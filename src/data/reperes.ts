/**
 * Repères du robot habile (onglet Statistiques de l'écran de fin, Thomas, 2026-12-22) : valeurs médianes de ses parties
 * gagnées, version 0.0.363, 5 à 8 parties par mission, 2 ou 3 par intrigue. Clé : id de la mission, ou de l'intrigue en
 * partie libre. `etapes` : jour (depuis le début) où il a rempli son 1er, 2e, 3e objectif… À refaire avec
 * `npm run robot` quand l'équilibrage d'une mission change.
 */
export interface Repere { jours: number; morts: number; peurMax: number; etapes: number[] }

export const REPERES: Record<string, Repere> = {
  s01: { jours: 304, morts: 0, peurMax: 8, etapes: [36, 54, 72, 201, 219, 246, 247, 291] },
  s02: { jours: 377, morts: 0, peurMax: 11, etapes: [18, 188, 227, 245, 346, 364] },
  s03: { jours: 314, morts: 1, peurMax: 25, etapes: [21, 107, 141, 159, 250, 302] },
  s04: { jours: 564, morts: 2, peurMax: 26, etapes: [67, 95, 154, 257, 433, 533, 551] },
  s05: { jours: 959, morts: 6, peurMax: 57, etapes: [18, 122, 333, 354, 542, 584, 622, 742, 948] },
  pays_perdu: { jours: 171, morts: 0, peurMax: 40, etapes: [86, 105, 124, 141, 159] },
  bouches: { jours: 315, morts: 0, peurMax: 25, etapes: [18, 37, 114, 133, 186, 204, 267, 302] },
  deux_moities: { jours: 142, morts: 0, peurMax: 20, etapes: [18, 58, 82, 100, 129] },
  regence: { jours: 526, morts: 8, peurMax: 45, etapes: [239, 269, 331, 513] },
  porte: { jours: 396, morts: 5, peurMax: 28, etapes: [22, 103, 171, 189, 208, 255, 306, 387] },
  cordeau: { jours: 211, morts: 1, peurMax: 30, etapes: [20, 39, 68, 198] },
};
