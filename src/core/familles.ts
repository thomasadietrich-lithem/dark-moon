/**
 * Campagne 2, « Le dernier village », village brûlé : trois familles malades se sont enfuies. Elles marchent de région en
 * région vers vos terres ; là où l'une reste trop longtemps, la région tombe malade. Une escouade sur place la rattrape.
 * Rien ici ne dessine, et le hasard est celui de la partie.
 */
import { FAMILLES, POURSUITE } from "../data/maladie";

export interface Famille { region: number; depuis: number; avant?: number; vers?: number; depart?: number; arrivee?: number; prise?: boolean; /** Étapes déjà faites : à bout de forces, elle ne repart plus. */ etapes?: number; /** Rejointe par les squelettes. */ morte?: boolean; /** Bande qui la poursuit, et jour où elle l'a rejointe. */ poursuite?: number; rejointe?: number }
export interface EtatFamilles { liste: Famille[] }
export interface ContexteFamilles {
  voisins(id: number): number[];
  aNous(id: number): boolean;
  /** Une famille n'entre pas ici : citadelle, ennemis, escouade, région déjà malade. */
  evitee(id: number): boolean;
  distance(a: number, b: number): number;
  /** Une escouade est à l'arrêt dans cette région. */
  gardee(id: number): boolean;
  /** Vos régions, sans la citadelle. */
  terres: number[];
  alea(): number;
}
export interface FaitFamille { type: "prise" | "malade" | "morte"; region: number }

export const famillesNeuves = (departs: number[], jour: number): EtatFamilles => ({ liste: departs.map((region) => ({ region, depuis: jour })) });
export const enFuite = (e: EtatFamilles | undefined): Famille[] => (e?.liste ?? []).filter((f) => !f.prise && !f.morte);

export function avancerFamilles(e: EtatFamilles, jour: number, c: ContexteFamilles): FaitFamille[] {
  const faits: FaitFamille[] = [];
  for (const f of enFuite(e)) {
    if (f.vers !== undefined && jour >= (f.arrivee ?? 0)) Object.assign(f, { avant: f.region, region: f.vers, depuis: f.arrivee, vers: undefined, depart: undefined, arrivee: undefined, etapes: (f.etapes ?? 0) + 1 });
    if (f.vers === undefined && c.gardee(f.region)) { f.prise = true; faits.push({ type: "prise", region: f.region }); continue; }
    if (f.vers !== undefined || jour - f.depuis < FAMILLES.sejour) continue;
    if (c.aNous(f.region)) faits.push({ type: "malade", region: f.region });
    if ((f.etapes ?? 0) >= FAMILLES.etapes) { f.depuis = jour; continue; }
    const prises = enFuite(e).filter((x) => x !== f).map((x) => x.vers ?? x.region);
    const loin = (r: number): number => Math.min(Infinity, ...c.terres.filter((t) => t !== f.region).map((t) => c.distance(r, t)));
    const l = c.voisins(f.region).filter((r) => r !== f.avant && !prises.includes(r) && !c.evitee(r)).sort((a, b) => loin(a) - loin(b) || a - b).slice(0, 2);
    // nulle part où aller : elle reste, et la région reste menacée
    if (!l.length) { f.depuis = jour; f.avant = undefined; continue; }
    Object.assign(f, { vers: l[Math.floor(c.alea() * l.length)], depart: jour, arrivee: jour + FAMILLES.marche });
  }
  return faits;
}

/** Les squelettes suivent leur famille ; restés près d'elle sans combat, ils la tuent. Rend la région que vise la bande, ou rien quand c'est fini. */
export function poursuivre(f: Famille, bande: { tuile: number; marche: boolean } | undefined, combat: boolean, jour: number): { cible?: number; morte?: boolean } {
  if (!bande || f.prise || f.morte) return {};
  const la = !bande.marche && f.vers === undefined && bande.tuile === f.region;
  if (!la || combat) f.rejointe = undefined;
  else if (jour - (f.rejointe ??= jour) >= POURSUITE.jours) { f.morte = true; return { morte: true }; }
  return { cible: f.vers ?? f.region };
}
