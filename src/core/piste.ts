/**
 * D441 : « La piste » : un camp caché dans la brume, tiré entre plusieurs régions. Chaque région explorée dit à combien de
 * pas il se trouve ; l'objectif est tenu quand le camp est découvert. Rien ici ne dessine.
 */
export interface EtatPiste { objectif: string; camp: number; /** Pas jusqu'au camp, par région explorée, et la dernière lue. */ pas: Record<number, number>; derniere?: number }
export type TracePiste = "fraiche" | "ancienne" | "aucune";

/** Nombre de pas entre deux régions, par la terre et les ponts ; Infinity sans passage. */
export function pasEntre(de: number, a: number, voisins: (id: number) => number[]): number {
  const d = new Map([[de, 0]]), file = [de];
  while (file.length) {
    const x = file.shift()!;
    if (x === a) return d.get(x)!;
    for (const v of voisins(x)) if (!d.has(v)) { d.set(v, d.get(x)! + 1); file.push(v); }
  }
  return Infinity;
}
/** Le camp est à côté, à deux pas, ou plus loin. */
export const trace = (pas: number): TracePiste => (pas <= 1 ? "fraiche" : pas === 2 ? "ancienne" : "aucune");

/** Lit les régions de la piste qui viennent d'être explorées ; rend celles dont on apprend quelque chose. */
export function lirePiste(p: EtatPiste, regions: number[], vue: (id: number) => boolean, voisins: (id: number) => number[]): number[] {
  const neuves = regions.filter((r) => r !== p.camp && p.pas[r] === undefined && vue(r));
  for (const r of neuves) { p.pas[r] = pasEntre(r, p.camp, voisins); p.derniere = r; }
  return neuves;
}
