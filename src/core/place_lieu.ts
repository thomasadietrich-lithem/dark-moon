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
// D397 : deux couronnes de plus, pour trouver une place hors des bâtiments
for (const r of [30, 44]) for (let a = 0; a < 12; a++) PLACES.push([Math.round(Math.cos((a * Math.PI) / 6) * r * 1.2), Math.round(Math.sin((a * Math.PI) / 6) * r)]);
export const RAYON_LIEU = 27;
/** D397 : rayon du cœur opaque d'un dessin de lieu, pour les chevauchements avec les bâtiments peints. */
export const RAYON_TOUCHE = 16;
/** Peint en (x, y) : vrai si un bâtiment peint de la région y passe, undefined si son dessin n'est pas encore chargé. */
export type Peint = (x: number, y: number) => boolean | undefined;
export interface Place { p: [number, number]; /** aucun point du cœur du dessin ne touche un bâtiment peint */ libre: boolean; /** tous les dessins étaient chargés */ pret: boolean }
/** Largeur de terre peinte qui s'efface au bord de la carte, en unités de carte. */
export const MARGE_BORD = 16;

/** Le cœur du dessin posé en (dx, dy) touche-t-il un bâtiment peint ? */
export function touchePeint(c: CarteDessin, id: number, [dx, dy]: [number, number], peint: Peint): boolean | undefined {
  const f = c.fiches[id];
  let pret = true;
  for (const q of [0, 0.5, 1]) for (let a = 0; a < (q ? 12 : 1); a++) {
    const v = peint(f.x + dx + Math.cos((a * Math.PI) / 6) * RAYON_TOUCHE * q, f.y + dy + Math.sin((a * Math.PI) / 6) * RAYON_TOUCHE * q);
    if (v) return true;
    if (v === undefined) pret = false;
  }
  return pret ? false : undefined;
}

/**
 * `boite` : bâtiment peint de la région. `brasero` : son emplacement fixe.
 * D396, D397 (Thomas, 2026-12-31 : « collision entre les éléments esthétiques supplémentaires sur les tuiles et les
 * bâtiments de production ») : `peint` dit où passent les bâtiments peints de la région, à tous leurs niveaux ; une place
 * qui en touche perd beaucoup, et `libre` dit si une place sans aucun chevauchement existe.
 */
export function placeLieu(c: CarteDessin, id: number, boite: Boite | null, brasero?: [number, number], peint?: Peint): Place {
  const f = c.fiches[id];
  let mieux = -Infinity, p = PLACES[0], libre = !peint, pret = true;
  for (const [dx, dy] of PLACES) {
    let note = 0, touche = 0;
    if (peint) for (const q of [0, 0.5, 1]) for (let a = 0; a < (q ? 12 : 1); a++) {
      const v = peint(f.x + dx + Math.cos((a * Math.PI) / 6) * RAYON_TOUCHE * q, f.y + dy + Math.sin((a * Math.PI) / 6) * RAYON_TOUCHE * q);
      if (v === undefined) pret = false;
      else if (v) touche++;
    }
    note -= touche * 3;
    for (const q of [0.5, 1]) for (let a = 0; a < 12; a++) {
      const u = Math.cos((a * Math.PI) / 6), v = Math.sin((a * Math.PI) / 6), r = RAYON_LIEU * q;
      const x = f.x + dx + u * r, y = f.y + dy + v * r;
      if (c.regionAt(x, y) === id) note += 1;
      if (c.surEau(x, y)) note -= 1;
      if (q === 1 && c.regionAt(x + u * MARGE_BORD, y + v * MARGE_BORD) === null) note -= 1;
      if (boite && x > boite.x && x < boite.x + boite.w && y > boite.y && y < boite.y + boite.h) note -= 0.5;
    }
    if (brasero && Math.hypot(brasero[0] - f.x - dx, brasero[1] - f.y - dy) < RAYON_LIEU) note -= 6;
    if (note > mieux + 0.99) { mieux = note; p = [dx, dy]; libre = touche === 0; } // à peu près égal : la première place gagne
  }
  return { p, libre, pret };
}
