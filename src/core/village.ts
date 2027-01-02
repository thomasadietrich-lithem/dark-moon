/**
 * Campagne 2 : le village que le joueur installe ailleurs (« Le jour des rechutes ») et les familles que Colin cherche avec
 * sa cloche (« La cloche de Colin »). Règles seules ; l'écran est dans src/ui/village.ts.
 */
import { CLOCHE, DEPLACER } from "../data/village";

export interface EtatDemenagement {
  objectif: string;
  /** L'ancien village. */
  de: number;
  vers?: number;
  depuis?: number;
  arrive?: boolean;
  /** Jours gardés sans ennemi. */
  garde: number;
  vu: number;
  bandes?: number[];
  finie?: boolean;
}
export type FaitDemenagement = "arrive" | "attaque" | "perdu" | "fini";
export const demenagementNeuf = (objectif: string, de: number, jour: number): EtatDemenagement => ({ objectif, de, garde: 0, vu: jour });

export function avancerDemenagement(e: EtatDemenagement, jour: number, c: { possede(r: number): boolean; ennemi(r: number): boolean }): FaitDemenagement[] {
  const dt = Math.max(0, jour - e.vu);
  e.vu = jour;
  if (e.finie || e.vers === undefined) return [];
  // la région choisie est tombée : le village revient, et il faut lui trouver une autre place
  if (!c.possede(e.vers)) { Object.assign(e, { vers: undefined, depuis: undefined, arrive: undefined, garde: 0, bandes: undefined }); return ["perdu"]; }
  if (!e.arrive) {
    if (jour - e.depuis! < DEPLACER.marche) return [];
    e.arrive = true;
    return ["arrive"];
  }
  if (!c.ennemi(e.vers)) e.garde += dt;
  if (!e.bandes && e.garde >= DEPLACER.attaque) return ["attaque"];
  if (e.garde < DEPLACER.garde) return [];
  e.finie = true;
  return ["fini"];
}

export interface FamilleCachee { region: number; malades: number; fuites: number; trouvee?: boolean; perdu: number }
export type Son = "loin" | "pres" | "tout_pres";
export interface EtatCloche { objectif: string; familles: FamilleCachee[]; /** Ce que la cloche a dit, région par région. */ sons: Record<number, Son>; dernier: number }
export interface ContexteCloche {
  /** Nombre de régions entre deux régions qui se touchent, eau comprise. */
  distance(a: number, b: number): number;
  /** Escouades posées : leur région, et si elles y sont entrées par un pont. */
  postees: { region: number; pont: boolean }[];
  /** Une famille peut se cacher ici. */
  libre(r: number): boolean;
  alea(): number;
}
export type FaitCloche = { type: "son"; region: number; son: Son } | { type: "trouvee" | "fuite" | "mort"; region: number; malades: number };

const tirer = (cachettes: number[], prises: number[], c: ContexteCloche, loinDe: number[] = []): number | undefined => {
  const l = cachettes.filter((r) => c.libre(r) && !prises.includes(r)), ecart = (r: number): number => Math.min(9, ...[...prises, ...loinDe].map((p) => c.distance(r, p)));
  const bons = l.filter((r) => ecart(r) >= 3), choix = bons.length ? bons : l;
  return choix.length ? choix[Math.floor(c.alea() * choix.length) % choix.length] : undefined;
};
export function clocheNeuve(objectif: string, cachettes: number[], but: number, jour: number, c: ContexteCloche): EtatCloche {
  const prises: number[] = [];
  for (let i = 0; i < but; i++) { const r = tirer(cachettes, prises, c) ?? cachettes.find((x) => !prises.includes(x)); if (r !== undefined) prises.push(r); }
  return { objectif, familles: prises.map((region) => ({ region, malades: CLOCHE.malades, fuites: 0, perdu: jour })), sons: {}, dernier: jour };
}
export const cachees = (e: EtatCloche): FamilleCachee[] => e.familles.filter((f) => !f.trouvee);
export function ecouter(e: EtatCloche, region: number, c: Pick<ContexteCloche, "distance">): Son {
  const d = Math.min(99, ...cachees(e).map((f) => c.distance(region, f.region)));
  return d <= CLOCHE.toutPres ? "tout_pres" : d <= CLOCHE.pres ? "pres" : "loin";
}
/** Cachettes que rien de ce qu'on a entendu n'exclut. */
export function cachettesPossibles(e: EtatCloche, cachettes: number[], c: Pick<ContexteCloche, "distance">): number[] {
  const accord = (r: number): boolean => Object.entries(e.sons).every(([k, s]) => { const d = c.distance(Number(k), r); return s === "loin" ? d > CLOCHE.pres : s === "pres" ? d > CLOCHE.toutPres : d !== 0; });
  const note = (r: number): number => Object.entries(e.sons).filter(([k, s]) => { const d = c.distance(Number(k), r); return (s === "tout_pres" && d <= CLOCHE.toutPres) || (s === "pres" && d <= CLOCHE.pres); }).length;
  return cachettes.filter((r) => e.sons[r] === undefined && accord(r)).sort((a, b) => note(b) - note(a) || a - b);
}
export function avancerCloche(e: EtatCloche, jour: number, cachettes: number[], c: ContexteCloche): FaitCloche[] {
  const out: FaitCloche[] = [];
  for (const f of cachees(e)) if (f.malades > 1 && jour - f.perdu >= CLOCHE.mort) { f.perdu = jour; f.malades--; out.push({ type: "mort", region: f.region, malades: f.malades }); }
  for (const p of c.postees) {
    const f = cachees(e).find((x) => x.region === p.region);
    if (f) {
      e.dernier = jour;
      const ailleurs = p.pont && e.familles.every((x) => x.fuites < CLOCHE.fuites) ? tirer(cachettes, cachees(e).map((x) => x.region), c, [p.region]) : undefined;
      if (ailleurs !== undefined) { e.sons = {}; f.region = ailleurs; f.fuites++; out.push({ type: "fuite", region: p.region, malades: f.malades }); }
      else { f.trouvee = true; /* « loin » l'était de toutes les familles : cela reste vrai pour les autres */ e.sons = Object.fromEntries(Object.entries(e.sons).filter(([, s]) => s === "loin")); out.push({ type: "trouvee", region: p.region, malades: f.malades }); }
      continue;
    }
    if (e.sons[p.region] !== undefined || !cachees(e).length) continue;
    out.push({ type: "son", region: p.region, son: (e.sons[p.region] = ecouter(e, p.region, c)) });
  }
  return out;
}
