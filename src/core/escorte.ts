/**
 * D432 : l'escorte d'une charrette. Elle avance si l'escouade est avec elle ou une région devant ; sinon elle attend. Une
 * bande qui la trouve sans escouade lui prend un sac tous les quelques jours. Sans sac, une autre part du début : jamais de
 * défaite. Rien ici ne dessine ; main.ts montre les nouvelles.
 */
import { ESCORTE } from "../data/escorte";

export type ArretCharrette = "attente" | "combat" | "barree" | "pillage";
/** État gardé dans la partie (et dans la sauvegarde). */
export interface EtatEscorte {
  objectif: string;
  route: number[];
  /** Dernière région atteinte (rang dans la route), et part du chemin vers la suivante. */
  rang: number;
  part: number;
  sacs: number;
  /** Jours de pillage vers le prochain sac perdu. */
  pillage: number;
  /** Jour du dernier calcul. */
  vu: number;
  /** Ce qui l'arrête (rien : elle roule). */
  arret?: ArretCharrette;
  /** Charrette perdue : jour où la suivante part. */
  repart?: number;
  finie?: boolean;
}
export interface TerrainEscorte {
  escouades: { tuile: number; vers?: number; pv?: number }[];
  bandes: { tuile: number; vers?: number; pv: number }[];
}
export type NouvelleEscorte = "sac" | "perdue" | "repart" | "arrivee";

export const departEscorte = (objectif: string, route: number[], jour: number): EtatEscorte =>
  ({ objectif, route: [...route], rang: 0, part: 0, sacs: ESCORTE.sacs, pillage: 0, vu: jour });

/** Région où se trouve la charrette : elle change à mi-chemin. */
export const regionCharrette = (e: EtatEscorte): number => e.route[Math.min(e.route.length - 1, e.rang + (e.part >= 0.5 ? 1 : 0))];
/** Région devant elle (la sienne au bout de la route). */
export const regionDevant = (e: EtatEscorte): number => e.route[Math.min(e.route.length - 1, e.rang + (e.part >= 0.5 ? 2 : 1))];

/** L'escouade protège-t-elle la charrette ? Avec elle ou une région devant, même en marche entre les deux. */
export function escortee(e: EtatEscorte, t: TerrainEscorte): boolean {
  const ok = [regionCharrette(e), regionDevant(e)];
  return t.escouades.some((x) => (x.pv ?? 1) > 0 && ok.includes(x.tuile) && (x.vers === undefined || ok.includes(x.vers)));
}

/** Avance l'escorte jusqu'à ce jour, et dit ce qui vient d'arriver. */
export function avancerEscorte(e: EtatEscorte, jour: number, t: TerrainEscorte): NouvelleEscorte[] {
  const dt = Math.max(0, jour - e.vu);
  e.vu = jour;
  if (e.finie) return [];
  if (e.repart !== undefined) {
    if (jour < e.repart) return [];
    Object.assign(e, departEscorte(e.objectif, e.route, jour));
    delete e.repart;
    delete e.arret;
    return ["repart"];
  }
  const ici = regionCharrette(e), devant = regionDevant(e);
  const bande = (r: number): boolean => t.bandes.some((b) => b.pv > 0 && b.tuile === r && b.vers === undefined);
  const garde = t.escouades.some((x) => (x.pv ?? 1) > 0 && x.tuile === ici && x.vers === undefined);
  delete e.arret;
  if (bande(ici)) {
    e.arret = garde ? "combat" : "pillage";
    if (garde) return [];
    e.pillage += dt;
    if (e.pillage < ESCORTE.joursParSac) return [];
    e.pillage -= ESCORTE.joursParSac;
    if (--e.sacs > 0) return ["sac"];
    e.repart = jour + ESCORTE.relance;
    return ["perdue"];
  }
  if (!escortee(e, t)) { e.arret = "attente"; return []; }
  if (bande(devant)) { e.arret = "barree"; return []; }
  e.part += dt / ESCORTE.joursParRegion;
  if (e.part < 1) return [];
  e.part = 0;
  if (++e.rang < e.route.length - 1) return [];
  e.finie = true;
  return ["arrivee"];
}
