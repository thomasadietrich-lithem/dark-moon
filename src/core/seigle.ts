/**
 * Campagne 2, « La route du seigle » : vingt sacs à partager entre trois hameaux et Corvaux, puis la nuit où les charrettes
 * dorment là où le joueur les a rangées. Rien ici ne dessine ; les fenêtres sont dans src/ui/seigle.ts.
 */
import { NUIT_CHARRETTES, PARTAGE, type Camp, type Hameau } from "../data/seigle";

export interface EtatPartage { objectif: string; debut: number; /** Sacs donnés, par région de hameau. */ dons: Record<number, number>; /** Hameaux dont les affamés sont déjà sortis. */ sortis: number[]; /** L'or du duc est payé. */ paye?: boolean; vu?: number }
export type Accueil = "nourri" | "calme" | "oublie";

export const partageNeuf = (objectif: string, jour: number): EtatPartage => ({ objectif, debut: jour, dons: {}, sortis: [] });
export const sacsRestants = (e: EtatPartage): number => PARTAGE.sacs - Object.values(e.dons).reduce((a, b) => a + b, 0);
export const peutDonner = (e: EtatPartage, n: number): boolean => sacsRestants(e) - n >= PARTAGE.corvaux;
export const accueil = (n: number): Accueil => (n >= PARTAGE.plein ? "nourri" : n >= PARTAGE.moitie ? "calme" : "oublie");
export const aVisiter = (e: EtatPartage | undefined, h: Hameau[]): Hameau[] => h.filter((x) => e?.dons[x.region] === undefined);
export const nourri = (e: EtatPartage | undefined, region: number): boolean => accueil(e?.dons[region] ?? 0) === "nourri";

/** Hameau où une escouade est arrivée, et qui n'a pas encore eu de réponse. */
export function hameauAtteint(e: EtatPartage, h: Hameau[], postees: number[], ennemi: (r: number) => boolean): Hameau | undefined {
  return aVisiter(e, h).find((x) => postees.includes(x.region) && !ennemi(x.region));
}
/** Trop longtemps sans nouvelles : les hameaux qui restent n'auront rien. */
export function oublier(e: EtatPartage, h: Hameau[], jour: number): Hameau[] {
  if (jour - e.debut < PARTAGE.attente) return [];
  const l = aVisiter(e, h);
  for (const x of l) e.dons[x.region] = 0;
  return l;
}
/** Hameaux oubliés dont les affamés sortent maintenant : la charrette est arrivée à leur hauteur. */
export function affamesQuiSortent(e: EtatPartage | undefined, h: Hameau[], rang: number): Hameau[] {
  if (!e) return [];
  const l = h.filter((x) => accueil(e.dons[x.region] ?? 0) === "oublie" && rang >= x.rang && !e.sortis.includes(x.region));
  e.sortis.push(...l.map((x) => x.region));
  return l;
}
/** Forces d'une bande après `dt` jours sur le bout de route d'un hameau nourri. */
export function harceler(pv: number, pvMax: number, dt: number): number {
  const plancher = pvMax * PARTAGE.reste;
  return pv <= plancher ? pv : Math.max(plancher, pv - pvMax * PARTAGE.harcele * dt);
}

export interface EtatCamp {
  objectif: string;
  region?: number;
  /** Jour où la première bande sort (absent : la lune n'est pas encore levée). */
  nuit?: number;
  sorties: number;
  bandes: number[];
  charrettes: number;
  /** Jour où chaque bande s'est arrêtée en chemin. */
  arrets?: Record<number, number>;
  /** D446 : la bande qui passe au travers d'une autre, et la région d'où elle part. */
  passe?: { id: number; de: number };
  pillage: number;
  vu: number;
  /** Tout est perdu : jour où d'autres charrettes arrivent. */
  repart?: number;
}
export const campNeuf = (objectif: string, jour: number): EtatCamp => ({ objectif, sorties: 0, bandes: [], charrettes: NUIT_CHARRETTES.charrettes, pillage: 0, vu: jour });
/** Bandes qui viendront à cet endroit ; le hameau voisin, s'il est nourri, affaiblit la première d'un crâne. */
export function bandesDuCamp(c: Camp, e: EtatPartage | undefined): Camp["bandes"] {
  return c.bandes.map((b, i) => (i === 0 && nourri(e, c.hameau) ? { ...b, cranes: Math.max(1, b.cranes - 1) } : b));
}
/** Avance la nuit : ce qui sort maintenant, ce qui est pillé. */
export function avancerCamp(e: EtatCamp, jour: number, bandes: Camp["bandes"], o: { lune: boolean; pille: boolean }): { sortir: Camp["bandes"]; nouvelle?: "charrette" | "perdu" | "repart" } {
  const dt = Math.max(0, jour - e.vu);
  e.vu = jour;
  if (e.repart !== undefined) {
    if (jour < e.repart) return { sortir: [] };
    Object.assign(e, campNeuf(e.objectif, jour));
    delete e.repart; delete e.region; delete e.nuit;
    return { sortir: [], nouvelle: "repart" };
  }
  if (e.region === undefined || (e.nuit === undefined && !o.lune)) return { sortir: [] };
  e.nuit ??= jour + NUIT_CHARRETTES.delai;
  const sortir = bandes.slice(e.sorties).filter((b) => jour >= e.nuit! + b.jour);
  e.sorties += sortir.length;
  if (!o.pille) return { sortir };
  e.pillage += dt;
  if (e.pillage < NUIT_CHARRETTES.joursParCharrette) return { sortir };
  e.pillage = 0;
  if (--e.charrettes > 0) return { sortir, nouvelle: "charrette" };
  e.repart = jour + NUIT_CHARRETTES.relance;
  return { sortir, nouvelle: "perdu" };
}
/**
 * Une bande du camp arrêtée depuis trop longtemps derrière une autre (un gardien ne bouge jamais) : elle passera au travers.
 * D446 : une seule à la fois. Deux bandes qui passent au travers s'arrêtaient dans la même région, l'une sur l'autre.
 */
export function coincees(e: EtatCamp, jour: number, bandes: { id: number; tuile: number; vers?: number; pv: number }[], auCombat: (r: number) => boolean): number[] {
  const l: number[] = [], vu = (e.arrets ??= {});
  let passe = e.passe !== undefined;
  for (const b of bandes) {
    if (!e.bandes.includes(b.id) || b.pv <= 0) continue;
    if (b.vers !== undefined || b.tuile === e.region || auCombat(b.tuile)) { delete vu[b.id]; continue; }
    if (jour - (vu[b.id] ??= jour) < NUIT_CHARRETTES.coincee || passe) continue;
    passe = true;
    e.passe = { id: b.id, de: b.tuile };
    l.push(b.id);
  }
  return l;
}
/** La bande qui passait au travers est seule plus loin, au camp, ou battue : elle redevient une bande ordinaire. Rend son numéro. */
export function passee(e: EtatCamp, bandes: { id: number; tuile: number; vers?: number; pv: number }[]): number | undefined {
  if (!e.passe) return undefined;
  const { id, de } = e.passe, b = bandes.find((q) => q.id === id && q.pv > 0);
  const seule = b && b.vers === undefined && b.tuile !== de && !bandes.some((o) => o !== b && o.pv > 0 && o.vers === undefined && o.tuile === b.tuile);
  if (b && !seule && !(b.vers === undefined && b.tuile === e.region)) return undefined;
  e.passe = undefined;
  if (e.arrets) delete e.arrets[id];
  return id;
}
/** Le matin : toutes les bandes sont sorties et battues, et il reste une charrette. */
export const nuitFinie = (e: EtatCamp | undefined, n: number, vivante: (id: number) => boolean): boolean => !!e && e.repart === undefined && e.charrettes > 0 && n > 0 && e.sorties >= n && !e.bandes.some(vivante);
