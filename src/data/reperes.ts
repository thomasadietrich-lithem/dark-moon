/**
 * Repères du robot habile (onglet Statistiques de l'écran de fin, Thomas, 2026-12-22) : valeurs médianes de ses parties
 * gagnées : missions en 0.0.379 (6 parties chacune), intrigues en 0.0.363 (2 ou 3 parties chacune). Clé : id de la mission, ou de l'intrigue en
 * partie libre. `etapes` : jour (depuis le début) où il a rempli son 1er, 2e, 3e objectif… À refaire avec
 * `npm run robot` quand l'équilibrage d'une mission change.
 */
export interface Repere { jours: number; morts: number; peurMax: number; etapes: number[] }

export const REPERES: Record<string, Repere> = {
  s01: { jours: 328, morts: 0, peurMax: 8, etapes: [36, 54, 72, 201, 219, 237, 259, 278, 278, 315] },
  s02: { jours: 452, morts: 0, peurMax: 10, etapes: [18, 155, 173, 286, 304, 352, 416, 439] },
  s03: { jours: 400, morts: 2, peurMax: 22, etapes: [34, 135, 170, 187, 202, 255, 273, 352, 367, 387] },
  s04: { jours: 796, morts: 2, peurMax: 24, etapes: [32, 67, 99, 227, 641, 667, 720, 783] },
  s05: { jours: 1231, morts: 3, peurMax: 69, etapes: [18, 213, 530, 548, 839, 857, 890, 993, 1218] },
  pays_perdu: { jours: 171, morts: 0, peurMax: 40, etapes: [86, 105, 124, 141, 159] },
  bouches: { jours: 315, morts: 0, peurMax: 25, etapes: [18, 37, 114, 133, 186, 204, 267, 302] },
  deux_moities: { jours: 142, morts: 0, peurMax: 20, etapes: [18, 58, 82, 100, 129] },
  regence: { jours: 526, morts: 8, peurMax: 45, etapes: [239, 269, 331, 513] },
  porte: { jours: 396, morts: 5, peurMax: 28, etapes: [22, 103, 171, 189, 208, 255, 306, 387] },
  cordeau: { jours: 211, morts: 1, peurMax: 30, etapes: [20, 39, 68, 198] },
};
