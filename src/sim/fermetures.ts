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
  /** D380 : la région sort de la brume quand son objectif commence. */
  montre?: boolean;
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
  // Audit 23/12 (M1, graine 62, bloquée sur « 12 régions ») : une fermeture se juge toujours sur la carte du
  // départ, toutes les fermetures en place. Refusée au départ, elle l'est pour toute la partie : une case restée
  // ouverte ne se ferme jamais en cours de route (avant, la 36 se fermait quand la 27 s'ouvrait et coupait la 17).
  const acceptee = new Set<FermetureJusqua>();
  const ferDepart = new Set(base);
  for (const f of jusqua) {
    const regs = f.regions.filter((r) => r !== carte.citadelle);
    if (!regs.length) continue;
    const essai = new Set([...ferDepart, ...regs]);
    const k = ordre.indexOf(f.objectif);
    const besoin = new Set<number>();
    for (let i = 0; i < (k < 0 ? ordre.length : k); i++) for (const r of requises(i)) if (!essai.has(r)) besoin.add(r);
    const vu = atteint(essai);
    if ([...besoin].every((r) => vu.has(r))) { acceptee.add(f); for (const r of regs) ferDepart.add(r); }
    else refusees.push(f);
  }
  for (const f of jusqua) {
    if (!acceptee.has(f) || commence(f.objectif)) continue;
    for (const r of f.regions) if (!aMoi(r) && r !== carte.citadelle) fermees.add(r);
  }
  return { fermees: [...fermees].sort((a, b) => a - b), refusees };
}
