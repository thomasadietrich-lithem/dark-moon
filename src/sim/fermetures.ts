/**
 * C514 (Thomas, 2026-12-21 21 h 53 : « ajoute ces règles d'inaccessibilité dans le moteur, à condition que ça ne bloque pas
 * les itinéraires logiques nécessaires au bon fonctionnement du jeu ») : cases fermées jusqu'au début d'un objectif.
 * Une fermeture qui couperait la route de la citadelle vers une case dont un objectif d'avant a besoin est refusée.
 */
export interface FermetureJusqua {
  /** Cases fermées tant que l'objectif n'a pas commencé. */
  regions: number[];
  /** Id de l'objectif qui les ouvre (à son début). */
  objectif: string;
}

export interface CarteFermetures {
  voisins(id: number): number[];
  citadelle: number;
}

/**
 * Cases à fermer maintenant. `ordre` = ids des objectifs dans l'ordre ; `commence(id)` = l'objectif a commencé ;
 * `requises(i)` = cases dont l'objectif n° i a besoin ; `aMoi(id)` = case déjà au joueur (jamais refermée).
 */
export function fermeturesActives(
  base: number[], jusqua: FermetureJusqua[], ordre: string[], commence: (id: string) => boolean,
  requises: (i: number) => number[], aMoi: (id: number) => boolean, carte: CarteFermetures,
): { fermees: number[]; refusees: FermetureJusqua[] } {
  const fermees = new Set(base);
  const refusees: FermetureJusqua[] = [];
  const atteint = (bloque: Set<number>): Set<number> => {
    const vu = new Set([carte.citadelle]), file = [carte.citadelle];
    while (file.length) {
      const a = file.shift()!;
      for (const v of carte.voisins(a)) if (!vu.has(v) && !bloque.has(v)) { vu.add(v); file.push(v); }
    }
    return vu;
  };
  for (const f of jusqua) {
    if (commence(f.objectif)) continue;
    const regs = f.regions.filter((r) => !aMoi(r) && r !== carte.citadelle);
    if (!regs.length) continue;
    const essai = new Set([...fermees, ...regs]);
    const k = ordre.indexOf(f.objectif);
    const besoin = new Set<number>();
    for (let i = 0; i < (k < 0 ? ordre.length : k); i++) for (const r of requises(i)) if (!essai.has(r)) besoin.add(r);
    const vu = atteint(essai);
    if ([...besoin].every((r) => vu.has(r))) for (const r of regs) fermees.add(r);
    else refusees.push(f);
  }
  return { fermees: [...fermees].sort((a, b) => a - b), refusees };
}
