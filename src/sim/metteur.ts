/**
 * C507 : le metteur en scène (spec « Le metteur en scène », fil ÉVÉNEMENTS, feu vert de Thomas le 2026-12-21 21 h 25).
 * Code pur et déterministe : au lancement, il bâtit avec la graine un calendrier fixe (créneaux des fenêtres, jours des
 * attaques et des lunes écrites, délai de chaque suite). Pendant la partie, `prochaine` choisit l'événement à ouvrir
 * selon l'ordre : ouverture d'objectif, suite d'un choix, histoire, aide, fond. Même graine + même version = même partie.
 */
import { Rng } from "../core/rng";
import { METTEUR, DIFFICULTE_SEUIL, type Difficulte } from "../data/metteur";

export type Reserve = "ouverture" | "suite" | "histoire" | "aide" | "fond";
export type Saison = "printemps" | "ete" | "automne" | "hiver";

/** Étiquette d'un événement dans le champ `metteur` du scénario. */
export interface PieceMetteur {
  id: string;
  reserve: Reserve;
  /** ouverture : objectif ouvert par l'événement ; histoire/aide/fond : seulement pendant cet objectif. */
  objectif?: string;
  /** ouverture : si l'objectif est passé avant qu'elle s'ouvre (déjà rempli, ou fini très vite), elle vient plus tard, à un créneau d'histoire. */
  rattrape?: boolean;
  /** suite : l'événement réglé qui l'appelle ; options : seulement si le joueur a pris l'une d'elles. */
  apres?: string;
  options?: number[];
  /** Seulement une fois cette région à vous (« @role » dans une trame). */
  region?: number;
  /** N'arrive que pendant cette saison. */
  saison?: Saison;
  /** aide : seuil fixe et connu (Peur au-dessus de N, à partir du mois M de la partie). */
  seuil?: { peur_au_dessus?: number; mois_min?: number };
}

/** Champ `metteur` d'un scénario. */
export interface MetteurScenario {
  note?: string;
  /** Cadence propre à ce scénario. */
  reglages?: Partial<ReglagesMetteur>;
  evenements: PieceMetteur[];
  /** Attaques et lunes de sang écrites : jour tiré dans [a, b] (jours depuis le début de la partie). */
  attaques?: { id: string; entre_jours: [number, number] }[];
  lunes?: { entre_jours: [number, number] }[];
}

export interface ReglagesMetteur { ecartMin: number; ecart: [number, number]; fondApres: number; suite: [number, number]; aidesMax: number; horizon: number; corpsRepos?: number; fondMax?: number }
export const reglagesDe = (m?: MetteurScenario): ReglagesMetteur => ({ ...METTEUR, ...(m?.reglages ?? {}) });

export interface Calendrier {
  graine: number;
  /** Jours (depuis le début de la partie) où une fenêtre peut s'ouvrir. */
  creneaux: number[];
  /** Jour de chaque attaque écrite. */
  attaques: Record<string, number>;
  /** Jours des lunes de sang écrites. */
  lunes: number[];
  /** Délai de chaque suite après l'événement qui l'appelle. */
  delaisSuite: Record<string, number>;
  /** Ordre des événements de fond. */
  ordreFond: string[];
}

/** Ce que le jeu sait à un instant donné (jours comptés depuis le début de la partie). */
export interface EtatMetteur {
  jour: number;
  saison: Saison;
  /** Dernière fenêtre comptée dans l'écart (hors lunes, fiches, annonces). */
  derniere?: number;
  /** Réserve de la dernière fenêtre ouverte par le metteur. */
  derniereReserve?: Reserve;
  faits: Set<string>;
  /** Jour de règlement de chaque événement fait. */
  jourFait: Record<string, number>;
  /** Option choisie à chaque événement réglé. */
  options: Record<string, number>;
  objectif?: string;
  /** Objectifs déjà terminés : une histoire liée à l'un d'eux est passée, elle ne retient plus les suivantes. */
  objectifsPasses?: Set<string>;
  objectifFinal: boolean;
  possede?: (region: number) => boolean;
  peur: number;
  aides: string[];
  classee: boolean;
  difficulte: Difficulte;
}

/** Graine stable d'un texte (scénario de campagne) : FNV-1a 32 bits. */
export function graineTexte(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h >>> 0;
}

/** Calendrier bâti une fois au lancement : la même graine redonne exactement le même. */
export function batirCalendrier(graine: number, m: MetteurScenario, reglages: ReglagesMetteur = METTEUR): Calendrier {
  const rng = new Rng(graine ^ 0x5eed1234);
  const tire = ([a, b]: [number, number]) => a + Math.floor(rng.next() * (b - a + 1));
  const creneaux: number[] = [];
  for (let j = tire(reglages.ecart); j <= reglages.horizon; j += tire(reglages.ecart)) creneaux.push(j);
  const attaques: Record<string, number> = {};
  for (const a of m.attaques ?? []) attaques[a.id] = tire(a.entre_jours);
  const lunes = (m.lunes ?? []).map((l) => tire(l.entre_jours)).sort((x, y) => x - y);
  const delaisSuite: Record<string, number> = {};
  for (const e of m.evenements) if (e.reserve === "suite") delaisSuite[e.id] = tire(reglages.suite);
  const ordreFond = m.evenements.filter((e) => e.reserve === "fond").map((e) => e.id);
  for (let i = ordreFond.length - 1; i > 0; i--) {
    const k = Math.floor(rng.next() * (i + 1));
    [ordreFond[i], ordreFond[k]] = [ordreFond[k], ordreFond[i]];
  }
  return { graine, creneaux, attaques, lunes, delaisSuite, ordreFond };
}

/**
 * L'événement à ouvrir maintenant, ou null. N'a aucun effet : le jeu l'ouvre, puis note le jour (`derniere`), la réserve
 * et, pour une aide, son id dans `aides`.
 */
export function prochaine(cal: Calendrier, m: MetteurScenario, e: EtatMetteur, reglages: ReglagesMetteur = METTEUR): { id: string; reserve: Reserve } | null {
  if (e.derniere !== undefined && e.jour < e.derniere + reglages.ecartMin) return null;
  const libre = (p: PieceMetteur) => !e.faits.has(p.id) && (!p.saison || p.saison === e.saison) && (p.region === undefined || !!e.possede?.(p.region));
  // 1. ouverture de l'objectif en cours, dès que l'écart le permet
  const ouv = m.evenements.find((p) => p.reserve === "ouverture" && p.objectif === e.objectif && libre(p));
  if (ouv) return { id: ouv.id, reserve: "ouverture" };
  // le reste attend un créneau du calendrier : le premier créneau après la dernière fenêtre
  const apres = e.derniere ?? -Infinity;
  const creneau = cal.creneaux.find((c) => c > apres);
  if (creneau === undefined || e.jour < creneau) return null;
  // 2. suite d'un choix
  for (const p of m.evenements) {
    if (p.reserve !== "suite" || !libre(p) || !p.apres) continue;
    const t = e.jourFait[p.apres];
    if (t === undefined) continue;
    if (p.options && !p.options.includes(e.options[p.apres] ?? -1)) continue;
    if (e.jour >= t + (cal.delaisSuite[p.id] ?? reglages.suite[0])) return { id: p.id, reserve: "suite" };
  }
  // une ouverture à rattraper passe avant l'histoire
  const manquee = m.evenements.find((p) => p.reserve === "ouverture" && p.rattrape && !!p.objectif && e.objectifsPasses?.has(p.objectif) && libre(p));
  if (manquee) return { id: manquee.id, reserve: "histoire" };
  // 3. histoire, dans l'ordre, une à la fois (une pièce liée à un objectif attend cet objectif, et passe son tour s'il est terminé)
  const hist = m.evenements.find((p) => p.reserve === "histoire" && !e.faits.has(p.id) && !(p.objectif && e.objectifsPasses?.has(p.objectif)));
  if (hist && libre(hist) && (!hist.objectif || hist.objectif === e.objectif)) return { id: hist.id, reserve: "histoire" };
  // 4. aide : seuils fixes, au plus N par partie, jamais deux de suite, jamais pendant l'objectif final, jamais classée
  if (!e.classee && !e.objectifFinal && e.aides.length < reglages.aidesMax && e.derniereReserve !== "aide") {
    const d = DIFFICULTE_SEUIL[e.difficulte];
    const aide = m.evenements.find((p) => {
      if (p.reserve !== "aide" || !libre(p) || (p.objectif && p.objectif !== e.objectif)) return false;
      const s = p.seuil ?? {};
      if (s.mois_min !== undefined && e.jour < (s.mois_min - 1) * 30) return false;
      return s.peur_au_dessus === undefined || e.peur > s.peur_au_dessus + d;
    });
    if (aide) return { id: aide.id, reserve: "aide" };
  }
  // 5. fond : seulement après N jours sans fenêtre
  if (e.jour >= (e.derniere ?? 0) + reglages.fondApres && cal.ordreFond.filter((x) => e.faits.has(x)).length < (reglages.fondMax ?? Infinity)) {
    const id = cal.ordreFond.find((x) => {
      const p = m.evenements.find((q) => q.id === x)!;
      return libre(p) && (!p.objectif || p.objectif === e.objectif);
    });
    if (id) return { id, reserve: "fond" };
  }
  return null;
}

/** Étiquette d'une partie, envoyée avec les stats de fin, l'avis et le bug. */
export function etiquette(graine: number, version: string, revision: number | undefined, difficulte: Difficulte, aides: string[]): Record<string, string | number> {
  return { graine, v: version, rev: revision ?? 0, diff: difficulte, aides: aides.join("+") || "-" };
}
