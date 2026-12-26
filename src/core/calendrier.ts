/**
 * Calendrier du jeu : 12 mois de 30 jours (360 jours), quatre saisons de trois mois, pleine lune tous les 29,5 jours.
 * Logique pure (aucun dessin) : la carte et la frise lisent ces valeurs. Le jour est un nombre à virgule (0 = 1er janvier).
 */
export const JOURS_AN = 360;
/** Une partie dure 3 années (Thomas, 2026-12-16, après 4). Le jour de l'horloge compte depuis le début de la partie. */
// C332 (audit, 2026-12-19) : la partie ne boucle plus après 3 ans (la mission recommençait seule) ; 10 ans de calendrier
export const ANNEES = 10;
/** Nombre de lunes de sang par année : 1, 2, puis 4 la troisième année (Thomas, 2026-12-16). */
export const SANG_PAR_AN = [1, 2, 4];
export const JOURS_PARTIE = JOURS_AN * ANNEES;
export const JOURS_MOIS = 30;
export const CYCLE_LUNE = 29.53;
/** Jour de la première pleine lune de l'année. */
export const PREMIERE_LUNE = 12;
/** Durée d'une transition entre deux saisons, en jours (à cheval sur le changement de mois). */
export const TRANSITION = 30;

export const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
export type Saison = "printemps" | "ete" | "automne" | "hiver";
export const SAISONS: Saison[] = ["printemps", "ete", "automne", "hiver"];
export const SAISON_NOM: Record<Saison, string> = { printemps: "Printemps", ete: "Été", automne: "Automne", hiver: "Hiver" };
/** Premier jour de chaque saison : printemps en mars, été en juin, automne en septembre, hiver en décembre. */
export const DEBUT_SAISON: Record<Saison, number> = { printemps: 60, ete: 150, automne: 240, hiver: 330 };

/**
 * Réglages de la mission (prise en main, claude/PRISE_EN_MAIN.md, validée par Thomas le 2026-12-18) : la mission 1
 * fige l'été (ni hiver ni pleine lune) ; la pleine lune et les lunes de sang s'allument mission par mission.
 */
// variateurs des parties libres (src/data/variateurs.ts) : hiverLong = l'hiver garde mars ; sangEnPlus = lunes de sang en plus par an
export const REGLAGES = { eteFige: false, lunes: true, sang: true, hiverLong: false, sangEnPlus: 0 };
/** Premier jour après l'hiver (1er mars) ; un mois plus tard avec « Hiver long ». */
export const FIN_HIVER = 60;
export function finHiver(): number {
  return FIN_HIVER + (REGLAGES.hiverLong ? JOURS_MOIS : 0);
}
/** Mois d'hiver (0 = janvier ; tout entier accepté) : décembre, janvier, février, et mars avec « Hiver long ». */
export function moisHiver(m: number): boolean {
  const k = ((m % 12) + 12) % 12;
  return k === 11 || k < finHiver() / JOURS_MOIS;
}
/** Nombre de lunes de sang voulu pour l'année a. */
function nbSang(a: number, enPlus = REGLAGES.sangEnPlus): number {
  return (SANG_PAR_AN[a] ?? a + 1) + enPlus;
}
/**
 * s03 rév. 18 (Thomas, 2026-12-19 17 h 49) : lunes de sang datées par la mission (jours absolus) au lieu du calendrier.
 * null = calendrier ; [] = pas encore de date.
 */
/**
 * Lunes de sang écrites par le scénario. C462 (Thomas, 2026-12-21 15 h 05 : « Année 4, j'ai plus du tout de lune de
 * sang ») : avec `ajout`, elles s'AJOUTENT au calendrier, qui continue sauf à moins de `ecartMin` jours d'une lune écrite.
 */
export const SANG_DATE: { force: number[] | null; ajout?: boolean; ecartMin?: number } = { force: null };
/** Lunes de sang du calendrier seul, en jours absolus, pour l'année a. */
function sangCalendrier(a: number, enPlus = REGLAGES.sangEnPlus): number[] {
  const lunes: number[] = [];
  const k0 = Math.ceil((a * JOURS_AN - PREMIERE_LUNE) / CYCLE_LUNE);
  for (let k = Math.max(0, k0); PREMIERE_LUNE + k * CYCLE_LUNE < (a + 1) * JOURS_AN; k++) lunes.push(PREMIERE_LUNE + k * CYCLE_LUNE);
  const n = Math.min(lunes.length, nbSang(a, enPlus));
  const out: number[] = [];
  for (let k = 1; k <= n; k++) out.push(lunes[Math.round((k * lunes.length) / n) - 1]);
  return out;
}
/** Jours (absolus, deux premières années) des lunes de sang qu'ajoute « Lunes de sang rapprochées ». */
export function lunesEnPlus(): number[] {
  return [0, 1].flatMap((a) => { const base = sangCalendrier(a, 0); return sangCalendrier(a, 1).filter((d) => !base.includes(d)); });
}
/** Lunes de sang écrites + celles du calendrier qui ne tombent pas trop près d'elles (C462), jours absolus, année a. */
function sangMelange(a: number): number[] {
  const f = SANG_DATE.force ?? [];
  const e = SANG_DATE.ecartMin ?? 60;
  const cal = sangCalendrier(a).filter((d) => !f.some((x) => Math.abs(x - d) < e));
  return [...f.filter((d) => d >= a * JOURS_AN && d < (a + 1) * JOURS_AN), ...cal].sort((x, y) => x - y);
}
/** Première pleine lune à partir du jour j. */
export function pleineLuneDes(j: number): number {
  return PREMIERE_LUNE + Math.max(0, Math.ceil((j - PREMIERE_LUNE) / CYCLE_LUNE)) * CYCLE_LUNE;
}

export function norm(j: number): number {
  return ((j % JOURS_AN) + JOURS_AN) % JOURS_AN;
}

export function saisonDu(j: number): Saison {
  if (REGLAGES.eteFige) return "ete";
  const d = norm(j);
  if (d >= 330 || d < finHiver()) return "hiver";
  if (d < 150) return "printemps";
  if (d < 240) return "ete";
  return "automne";
}

/**
 * Mélange des saisons au jour j : la saison en cours, la suivante (ou la précédente) et le poids de la seconde
 * (0 à 0,5 de chaque côté du changement, pour une transition progressive et continue).
 */
export function melange(j: number): { a: Saison; b: Saison; t: number } {
  if (REGLAGES.eteFige) return { a: "ete", b: "ete", t: 0 };
  const d = norm(j);
  const a = saisonDu(d);
  const ia = SAISONS.indexOf(a);
  const ecart = finHiver() - FIN_HIVER; // « Hiver long » : le printemps commence plus tard, et dure moins
  const debut = DEBUT_SAISON[a] + (a === "printemps" ? ecart : 0);
  const depuis = norm(d - debut);
  const duree = 90 + (a === "hiver" ? ecart : a === "printemps" ? -ecart : 0);
  const h = TRANSITION / 2;
  if (depuis < h) return { a, b: SAISONS[(ia + 3) % 4], t: 0.5 * (1 - depuis / h) };
  if (depuis > duree - h) return { a, b: SAISONS[(ia + 1) % 4], t: 0.5 * (1 - (duree - depuis) / h) };
  return { a, b: a, t: 0 };
}

/** Poids de chaque saison au jour j (la somme fait 1). */
export function poids(j: number): Record<Saison, number> {
  const m = melange(j);
  const p: Record<Saison, number> = { printemps: 0, ete: 0, automne: 0, hiver: 0 };
  p[m.a] += 1 - m.t;
  p[m.b] += m.t;
  return p;
}

/** Année de la partie (0 à 3) du jour j (compté depuis le début de la partie). */
export function anneeDu(j: number): number {
  return Math.min(ANNEES - 1, Math.max(0, Math.floor(j / JOURS_AN)));
}

/** Jours de pleine lune dans l'année a de la partie (entre 0 et 360, comptés depuis le début de cette année). */
export function pleinesLunes(a = 0): number[] {
  if (!REGLAGES.lunes) return [];
  const out: number[] = [];
  const k0 = Math.ceil((a * JOURS_AN - PREMIERE_LUNE) / CYCLE_LUNE);
  for (let k = Math.max(0, k0); PREMIERE_LUNE + k * CYCLE_LUNE < (a + 1) * JOURS_AN; k++) out.push(PREMIERE_LUNE + k * CYCLE_LUNE - a * JOURS_AN);
  return out;
}

/**
 * Lunes de sang de l'année a (Thomas, 2026-12-16) : « Année 1, une lune de sang à la fin de l'année ; année 2, 2 ;
 * année 3, 3 ; année 4, 4. » Elles sont réparties dans l'année, la dernière étant toujours la dernière pleine lune.
 */
export function lunesDeSang(a = 0): number[] {
  if (!REGLAGES.sang || !REGLAGES.lunes) return [];
  if (SANG_DATE.force && SANG_DATE.ajout) return sangMelange(a).map((d) => d - a * JOURS_AN);
  if (SANG_DATE.force) return SANG_DATE.force.filter((d) => d >= a * JOURS_AN && d < (a + 1) * JOURS_AN).map((d) => d - a * JOURS_AN);
  const lunes = pleinesLunes(a);
  const n = Math.min(lunes.length, nbSang(a));
  const out: number[] = [];
  for (let k = 1; k <= n; k++) out.push(lunes[Math.round((k * lunes.length) / n) - 1]);
  return out;
}

/**
 * Jour de la prochaine lune de sang après j, d'après le calendrier seul (même avant que la mission allume les lunes
 * de sang) : sert à annoncer la lune de sang à temps (s03, ou_avant_lune_de_sang_jours). null s'il n'y en a plus.
 */
export function prochaineLuneDeSang(j: number): number | null {
  if (SANG_DATE.force && SANG_DATE.ajout) {
    for (let a = Math.max(0, Math.floor(j / JOURS_AN)); a < ANNEES + 2; a++) {
      const d = sangMelange(a).find((x) => x > j);
      if (d !== undefined) return d;
    }
    return null;
  }
  if (SANG_DATE.force) return SANG_DATE.force.find((d) => d > j) ?? null;
  for (let a = Math.max(0, Math.floor(j / JOURS_AN)); a < ANNEES; a++) {
    const lunes: number[] = [];
    const k0 = Math.ceil((a * JOURS_AN - PREMIERE_LUNE) / CYCLE_LUNE);
    for (let k = Math.max(0, k0); PREMIERE_LUNE + k * CYCLE_LUNE < (a + 1) * JOURS_AN; k++) lunes.push(PREMIERE_LUNE + k * CYCLE_LUNE);
    const n = Math.min(lunes.length, nbSang(a));
    for (let k = 1; k <= n; k++) {
      const d = lunes[Math.round((k * lunes.length) / n) - 1];
      if (d > j) return d;
    }
  }
  return null;
}

/** La pleine lune la plus proche du jour j (compté depuis le début de la partie) est-elle une lune de sang ? */
export function estLuneDeSang(j: number): boolean {
  if (!REGLAGES.sang || !REGLAGES.lunes) return false;
  const k = Math.round((j - PREMIERE_LUNE) / CYCLE_LUNE);
  const d = PREMIERE_LUNE + k * CYCLE_LUNE;
  const a = Math.floor(d / JOURS_AN);
  if (a < 0 || a >= ANNEES) return false;
  return lunesDeSang(a).some((s) => Math.abs(d - a * JOURS_AN - s) < 0.5);
}

/** Jours avant la prochaine pleine lune. */
export function joursAvantPleineLune(j: number): number {
  const p = ((((j - PREMIERE_LUNE) / CYCLE_LUNE) % 1) + 1) % 1;
  return (1 - p) * CYCLE_LUNE;
}

/** Phase de la lune au jour j : 0 = nouvelle lune, 0,5 = pleine lune. */
export function phaseLune(j: number): number {
  const p = ((j - PREMIERE_LUNE) / CYCLE_LUNE + 0.5) % 1;
  return (p + 1) % 1;
}

/** Écart en jours à la pleine lune la plus proche. */
export function ecartPleineLune(j: number): number {
  const p = (((j - PREMIERE_LUNE) / CYCLE_LUNE) % 1 + 1) % 1;
  return Math.min(p, 1 - p) * CYCLE_LUNE;
}

/** Nuit de pleine lune : 1 au cœur (moins d'un jour de la pleine lune), 0 au-delà de 2,2 jours, fondu entre les deux. */
export function nuitDeLune(j: number): number {
  if (!REGLAGES.lunes) return 0;
  const e = ecartPleineLune(j);
  const t = Math.min(1, Math.max(0, (2.2 - e) / 1.4));
  return t * t * (3 - 2 * t);
}

export function moisDu(j: number): number {
  return Math.floor(norm(j) / JOURS_MOIS);
}

/** Le temps qui passe : vitesse en jours par seconde, avance rapide vers un jour visé (changement de saison animé). */
export const VITESSE_X1 = 1.1;
export const VITESSES = [VITESSE_X1, VITESSE_X1 * 2, VITESSE_X1 * 3];

/** Le jour suivant (après j) où le jour de l'année vaut d. */
function prochain(j: number, d: number): number {
  return j + norm(d - j) + (norm(d - j) < 0.01 ? JOURS_AN : 0);
}

export class Horloge {
  jour = 165;
  /** Jours par seconde. ×1 = 1,1 jour par seconde : 3 années en 20 minutes environ, ralentis de pleine lune compris. */
  vitesse = VITESSE_X1;
  /**
   * Pause : celle du joueur (bouton), plus une par fenêtre ouverte (événement, menu, arbre, économie).
   * Chaque fenêtre lève la sienne en se fermant, sans toucher à celle des autres : avant, chaque fenêtre
   * remettait « l'état d'avant », et deux fenêtres l'une sur l'autre relançaient le temps (Thomas, 2026-12-17).
   */
  pauseJoueur = false;
  /** C366 : ralenti de la nuit de lune de sang (1 = normal). */
  ralenti = 1;
  /** D173 : jours que le ralenti a retenus à la dernière image (les troupes, elles, ne ralentissent pas). */
  rattrape = 0;
  private bloqueurs = new Set<string>();
  get enPause(): boolean {
    return this.pauseJoueur || this.bloqueurs.size > 0;
  }
  set enPause(v: boolean) {
    this.pauseJoueur = v;
  }
  bloquer(cle: string, oui: boolean): void {
    if (oui) this.bloqueurs.add(cle);
    else this.bloqueurs.delete(cle);
  }
  /** Nouvelle partie : plus aucune fenêtre ne retient le temps, sauf celles qui se rouvrent. */
  debloquerTout(): void {
    for (const k of [...this.bloqueurs]) if (k !== "menu") this.bloqueurs.delete(k);
  }
  private cible: number | null = null;

  avance(dt: number): void {
    this.rattrape = 0;
    if (this.cible !== null) {
      const reste = this.cible - this.jour;
      const pas = Math.min(reste, Math.max(8, reste * 1.5) * dt);
      this.jour += pas;
      if (reste - pas < 0.01) this.cible = null;
      return;
    }
    // après 4 années, la démo recommence à la première (la fin de partie viendra plus tard)
    // C299 (Thomas, 2026-12-19 18 h 14) : plus de ralenti à la pleine lune, rien ne doit sembler freiné sans raison
    if (!this.enPause) {
      this.jour = this.jour + this.vitesse * this.ralenti * dt;
      this.rattrape = this.vitesse * (1 - this.ralenti) * dt;
    }
  }

  /** Aller (en avance rapide, donc avec les transitions) au milieu d'une saison. */
  allerA(s: Saison): void {
    this.cible = prochain(this.jour, DEBUT_SAISON[s] + 45);
  }

  /** Aller à la prochaine pleine lune. */
  allerAPleineLune(): void {
    const k = Math.ceil((this.jour + 1 - PREMIERE_LUNE) / CYCLE_LUNE);
    this.cible = PREMIERE_LUNE + k * CYCLE_LUNE;
  }

  get avanceRapide(): boolean {
    return this.cible !== null;
  }
}
