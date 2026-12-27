/**
 * D201 (Thomas, 2026-12-27 11 h 19 : « ça obligerait le joueur à cliquer sur l'ensemble de son territoire », puis « si je
 * n'arrive pas à déclencher l'événement sur un pré, alors je le déclenche sur la citadelle ») : chaque événement a un
 * terrain voulu (src/data/lieux_evenements.json : bâtiment, biome ou numéro de région, essayés dans l'ordre), cherché dans
 * les frontières du joueur ; aucun trouvé = la citadelle. Code pur : la carte lui donne les régions tenues.
 */
import DONNEES from "../data/lieux_evenements.json";

export interface RegionTenue {
  id: number; biome: string; batiment?: string;
  /** Un chantier, une escouade, une pastille ou le repère de l'objectif y est déjà : prise seulement s'il n'y a pas mieux. */
  occupee?: boolean;
}

const LIEUX = DONNEES.lieux as Record<string, string[]>;
export const terrainsVoulus = (id: string): string[] => LIEUX[id] ?? [];

/** Région où poser l'événement, ou undefined pour la citadelle. Même graine, même région : le hasard de la partie n'avance pas. */
export function regionEvenement(id: string, tenues: RegionTenue[], graine: number, derniere?: number): number | undefined {
  for (const voulu of terrainsVoulus(id)) {
    const ok = tenues.filter((r) => String(r.id) === voulu || r.biome === voulu || r.batiment === voulu);
    if (!ok.length) continue;
    const libres = ok.filter((r) => !r.occupee), choix = libres.length ? libres : ok;
    // jamais deux fois de suite la même région quand il y en a une autre
    const autres = choix.filter((r) => r.id !== derniere), l = (autres.length ? autres : choix).map((r) => r.id).sort((a, b) => a - b);
    let h = graine >>> 0;
    for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    return l[h % l.length];
  }
  return undefined;
}
