/**
 * Où poser le dessin d'un lieu autour du centre de sa région (parties libres, campagne, lieux secrets). Code pur.
 * D368 (Thomas, 2026-12-31 : « Sur la route d'Hautecombe, l'objectif final est légèrement en dehors de la carte, faudra
 * le recentrer sur la tuile ») : la région va plus loin que la terre peinte, qui s'efface dans la brume au bord de la
 * carte. Le dessin garde donc une marge avec ce bord, et ne se pose plus sur la rivière.
 */
export interface CarteDessin {
  fiches: { x: number; y: number }[];
  regionAt: (x: number, y: number) => number | null;
  surEau: (x: number, y: number) => boolean;
}
export interface Boite { x: number; y: number; w: number; h: number }

/** Place du fil BÂTIMENTS (en bas à gauche du picto) d'abord, puis les autres, puis les mêmes plus près du centre. */
const PLACES: [number, number][] = [
  [-28, 20], [28, 20], [-28, -20], [28, -20], [-38, 0], [38, 0], [0, 34], [0, -34],
  [-20, 14], [20, 14], [-20, -14], [20, -14], [-27, 0], [27, 0], [0, 24], [0, -24],
];
export const RAYON_LIEU = 27;
/** Largeur de terre peinte qui s'efface au bord de la carte, en unités de carte. */
export const MARGE_BORD = 16;

/** `boite` : bâtiment peint de la région. `brasero` : son emplacement fixe. */
export function placeLieu(c: CarteDessin, id: number, boite: Boite | null, brasero?: [number, number]): [number, number] {
  const f = c.fiches[id];
  let mieux = -Infinity, p = PLACES[0];
  for (const [dx, dy] of PLACES) {
    let note = 0;
    for (const q of [0.5, 1]) for (let a = 0; a < 12; a++) {
      const u = Math.cos((a * Math.PI) / 6), v = Math.sin((a * Math.PI) / 6), r = RAYON_LIEU * q;
      const x = f.x + dx + u * r, y = f.y + dy + v * r;
      if (c.regionAt(x, y) === id) note += 1;
      if (c.surEau(x, y)) note -= 1;
      if (q === 1 && c.regionAt(x + u * MARGE_BORD, y + v * MARGE_BORD) === null) note -= 1;
      if (boite && x > boite.x && x < boite.x + boite.w && y > boite.y && y < boite.y + boite.h) note -= 0.5;
    }
    if (brasero && Math.hypot(brasero[0] - f.x - dx, brasero[1] - f.y - dy) < RAYON_LIEU) note -= 6;
    if (note > mieux + 0.99) { mieux = note; p = [dx, dy]; } // à peu près égal : la première place gagne
  }
  return p;
}
