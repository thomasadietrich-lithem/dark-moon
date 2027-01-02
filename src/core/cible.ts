/**
 * Case que montre le chevron de l'objectif en cours (Thomas, 2026-12-22 10 h 39 : « il faut montrer l'objectif avec le
 * chevron »). Règle des parties libres : tout objectif qui vise une case la montre, même sous la brume. Code pur : le jeu
 * passe ce qu'il sait de la carte, les tests aussi.
 */
export interface CarteCible {
  citadelle: number;
  /** À vous, et pas tenue par l'ennemi. */
  possede: (id: number) => boolean;
  fermee: (id: number) => boolean;
  /** « landes » ne se revendique jamais, « lac » ne relie rien. */
  biome: (id: number) => string;
  /** Cases voisines par la terre ou un pont. */
  voisins: (id: number) => number[];
  /** Cases à vous coupées de la citadelle. */
  isolees: number[];
  /** Région que l'objectif demande de relier, tant qu'elle ne l'est pas (à vous ou perdue). */
  aRelier?: number;
  /** Case de la bande d'une attaque écrite, si le joueur peut la voir. */
  bande: (attaque: string) => number | undefined;
  /** D263 : région déjà purifiée. */
  purifiee?: (id: number) => boolean;
}

export interface MesureCible { type?: string; region?: number; attaque?: string; relier?: number; regions?: number[] }

export function caseCible(m: MesureCible | undefined, c: CarteCible): number | undefined {
  if (!m) return undefined;
  if (typeof m.region === "number") return m.region;
  // D241 : plusieurs lieux, dans l'ordre du joueur : tous s'éclairent (guide.ts), le chevron en montre un qui reste
  if (m.type === "possede_tous") return m.regions?.find((r) => !c.possede(r));
  // D263 : pareil pour les régions infestées
  if (m.type === "purifier") return m.regions?.find((r) => !c.purifiee?.(r));
  // D251 : chemin au choix du joueur, le chevron montre la région à rejoindre, pas la prochaine région d'un tracé
  if (m.type === "aucune_case_isolee") return m.relier !== undefined ? c.aRelier : maillonManquant(c) ?? c.bande("coupe_route");
  if (m.type === "attaque_detruite" && m.attaque) return c.bande(m.attaque);
  return undefined;
}

/** Première case à prendre (ou à libérer) sur la route la moins longue à rouvrir entre la citadelle et une case isolée. */
export function maillonManquant(c: CarteCible): number | undefined {
  const cout = new Map<number, number>([[c.citadelle, 0]]);
  const venu = new Map<number, number>();
  const faits = new Set<number>();
  for (;;) {
    let a: number | undefined;
    for (const [i, v] of cout) if (!faits.has(i) && (a === undefined || v < cout.get(a)!)) a = i;
    if (a === undefined) return undefined;
    faits.add(a);
    if (c.aRelier === undefined ? c.isolees.includes(a) : a === c.aRelier) {
      let premier: number | undefined;
      for (let i: number | undefined = a; i !== undefined; i = venu.get(i)) if (i !== c.citadelle && !c.possede(i)) premier = i;
      return premier;
    }
    for (const v of c.voisins(a)) {
      if (c.fermee(v) || c.biome(v) === "landes" || c.biome(v) === "lac") continue;
      const n = cout.get(a)! + (c.possede(v) ? 0.001 : 1);
      if (n < (cout.get(v) ?? Infinity)) { cout.set(v, n); venu.set(v, a); }
    }
  }
}

/**
 * D460, n° 2 (Thomas, 2027-01-02) : en campagne, ce que la flèche demande de faire sur sa région. Chaîne vide : la mesure
 * n'a pas de geste simple à dire ici, la flèche reste seule (mieux vaut rien qu'un mauvais conseil). `null` : le texte
 * habituel des régions à explorer ou à revendiquer convient.
 */
export function gesteCampagne(type: string | undefined, e: { cachee: boolean; escouade: boolean }): string | null {
  switch (type) {
    case "purifier": return e.cachee ? null : e.escouade ? "Touchez cette région pour la purifier" : "Envoyez une escouade purifier cette région";
    case "attaque_detruite": case "bandes_detruites": case "ennemis_elimines": case "raids_chasses": case "tenir_lune": return e.cachee ? "" : "Battez cette bande";
    case "camp_vide": return e.cachee ? null : "Envoyez une escouade battre ce camp";
    case "lieu": case "explorations": case "piste": return e.cachee ? null : "";
    case "possede": case "possede_tous": case "regions": case "construit": case "aucune_case_isolee": case "renover_lieu": case "etages": return null;
    case undefined: return e.cachee ? null : "";
    default: return "";
  }
}
