/**
 * Campagne 2, « Le dernier village » : le premier malade de Corvaux se cache. Trois témoins savent chacun une chose ; une
 * seule région convient aux trois indices. Une escouade postée au bon endroit le trouve, même avant d'avoir tout entendu ;
 * ailleurs, hors de vos terres, elle réveille des squelettes. Rien ne dessine ici.
 */
export interface Cachette { region: number; indices: string[] }
export interface EtatMalade { objectif: string; cachette: number; /** Un indice par témoin, dans l'ordre des témoins. */ indices: string[]; entendus: number[]; fouillees: number[]; trouve?: boolean; /** Jour du dernier indice entendu. */ tousA?: number }
export interface ContexteMalade { temoins: number[]; /** Régions où une escouade vient de se poser, sans ennemi. */ postees: number[]; /** Une erreur n'y réveille personne. */ sure(region: number): boolean }
export type FaitMalade = { type: "indice" | "erreur" | "trouve"; region: number; indice?: string };

export function maladeNeuf(objectif: string, cachettes: Cachette[], libre: (r: number) => boolean, alea: () => number): EtatMalade {
  const l = cachettes.filter((c) => libre(c.region)), choix = l.length ? l : cachettes, c = choix[Math.floor(alea() * choix.length) % choix.length];
  const indices = [...c.indices];
  for (let i = indices.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)) % (i + 1); [indices[i], indices[j]] = [indices[j], indices[i]]; }
  return { objectif, cachette: c.region, indices, entendus: [], fouillees: [] };
}

export function avancerMalade(e: EtatMalade, jour: number, c: ContexteMalade): FaitMalade[] {
  const out: FaitMalade[] = [];
  if (e.trouve) return out;
  for (const r of c.postees) {
    const t = c.temoins.indexOf(r);
    if (t >= 0) {
      if (e.entendus.includes(t)) continue;
      e.entendus.push(t);
      if (e.entendus.length === c.temoins.length) e.tousA = jour;
      out.push({ type: "indice", region: r, indice: e.indices[t] });
    } else if (!e.entendus.length) continue; // avant le premier indice, on ne cherche pas encore
    else if (r === e.cachette) { e.trouve = true; out.push({ type: "trouve", region: r }); return out; }
    else if (!e.fouillees.includes(r) && !c.sure(r)) { e.fouillees.push(r); out.push({ type: "erreur", region: r }); }
  }
  return out;
}
