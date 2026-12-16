/**
 * Calendrier du jeu : 12 mois de 30 jours (360 jours), quatre saisons de trois mois, pleine lune tous les 29,5 jours.
 * Logique pure (aucun dessin) : la carte et la frise lisent ces valeurs. Le jour est un nombre à virgule (0 = 1er janvier).
 */
export const JOURS_AN = 360;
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

export function norm(j: number): number {
  return ((j % JOURS_AN) + JOURS_AN) % JOURS_AN;
}

export function saisonDu(j: number): Saison {
  const d = norm(j);
  if (d >= 330 || d < 60) return "hiver";
  if (d < 150) return "printemps";
  if (d < 240) return "ete";
  return "automne";
}

/**
 * Mélange des saisons au jour j : la saison en cours, la suivante (ou la précédente) et le poids de la seconde
 * (0 à 0,5 de chaque côté du changement, pour une transition progressive et continue).
 */
export function melange(j: number): { a: Saison; b: Saison; t: number } {
  const d = norm(j);
  const a = saisonDu(d);
  const ia = SAISONS.indexOf(a);
  const debut = DEBUT_SAISON[a];
  const depuis = norm(d - debut);
  const duree = 90;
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

/** Jours de pleine lune dans l'année (entre 0 et 360). */
export function pleinesLunes(): number[] {
  const out: number[] = [];
  for (let d = PREMIERE_LUNE; d < JOURS_AN; d += CYCLE_LUNE) out.push(d);
  return out;
}

/**
 * Lunes de sang : une par saison, la pleine lune la plus proche du milieu de la saison (Thomas, 2026-12-16 :
 * « des lunes normales, et une fois par saison une lune de sang »).
 */
export function lunesDeSang(): number[] {
  const milieux = [15, 105, 195, 285];
  const lunes = pleinesLunes();
  return milieux.map((m) => lunes.reduce((best, d) => (Math.abs(d - m) < Math.abs(best - m) ? d : best), lunes[0]));
}

/** La pleine lune la plus proche du jour j est-elle une lune de sang ? */
export function estLuneDeSang(j: number): boolean {
  const k = Math.round((norm(j) - PREMIERE_LUNE) / CYCLE_LUNE);
  const d = PREMIERE_LUNE + k * CYCLE_LUNE;
  return lunesDeSang().some((s) => Math.abs(norm(d) - s) < 0.5);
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
  const e = ecartPleineLune(j);
  const t = Math.min(1, Math.max(0, (2.2 - e) / 1.4));
  return t * t * (3 - 2 * t);
}

export function moisDu(j: number): number {
  return Math.floor(norm(j) / JOURS_MOIS);
}

/** Le temps qui passe : vitesse en jours par seconde, avance rapide vers un jour visé (changement de saison animé). */
export class Horloge {
  jour = 165;
  /** Jours par seconde. ×1 = 0,5 jour par seconde, ×2 = 1, ×3 = 1,5 (Thomas, 2026-12-16). */
  vitesse = 0.5;
  enPause = false;
  private cible: number | null = null;

  avance(dt: number): void {
    if (this.cible !== null) {
      const reste = norm(this.cible - this.jour);
      const pas = Math.min(reste, Math.max(8, reste * 1.5) * dt);
      this.jour = norm(this.jour + pas);
      if (reste - pas < 0.01) this.cible = null;
      return;
    }
    // le temps ralentit autour de la pleine lune (jusqu'à quatre fois plus lent au cœur de la nuit)
    if (!this.enPause) this.jour = norm(this.jour + this.vitesse * dt * (1 - 0.75 * nuitDeLune(this.jour)));
  }

  /** Aller (en avance rapide, donc avec les transitions) au milieu d'une saison. */
  allerA(s: Saison): void {
    this.cible = norm(DEBUT_SAISON[s] + 45);
  }

  /** Aller à la prochaine pleine lune. */
  allerAPleineLune(): void {
    const k = Math.ceil((this.jour + 1 - PREMIERE_LUNE) / CYCLE_LUNE);
    this.cible = norm(PREMIERE_LUNE + k * CYCLE_LUNE);
  }

  get avanceRapide(): boolean {
    return this.cible !== null;
  }
}
