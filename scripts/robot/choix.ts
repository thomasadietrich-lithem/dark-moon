/**
 * Peser les choix. Chaque envie reçoit un poids, et le robot suit la plus lourde. Il n'y a pas d'ordre fixe :
 * - un danger pèse selon sa taille (faim, froid, Peur, troupes en marche) ;
 * - un placement (case, Maisons) se compare au plan : combien de mois faut-il pour payer les prochains objectifs, et
 *   combien pour que le placement se rembourse ? S'il se rembourse avant, il passe devant l'objectif ;
 * - ce qui est long à réunir (briques, pierre, fer) se prépare avant d'en avoir besoin.
 */
import type { Prises, Profil } from "./prises";
import type { Domaine, Envie } from "./domaine";
import { STOCKS, type Prix, type Stock } from "../../src/data/batiments";

export interface Pesee extends Envie { poids: number }

/** Poids de référence : l'objectif en cours. Au-dessus, on retarde l'objectif ; au-dessous, on se sert du surplus. */
export const POIDS = { survie: 100, affaire: 95, lune: 85, defense: 80, passage: 66, objectif: 60, preparer: 55, suivant: 50, fonds: 42, confort: 30 };
/** Matières longues à réunir : on ne bloque pas l'or d'un achat tant qu'il en manque. */
export const RARES: Stock[] = ["argile", "pierre", "fer"];

/** Ce que demandent les prochains objectifs, et le temps qu'il faut pour le payer. */
export interface Plan { prix: Prix; mois: number }

/** Hasard du joueur (hésitations, erreurs), tiré de la graine : la même partie se rejoue à l'identique. */
export function hesitation(graine: number): () => number {
  let e = Math.imul(graine + 77, 2654435761) | 0;
  return () => {
    e = (e + 0x6d2b79f5) | 0;
    let x = Math.imul(e ^ (e >>> 15), 1 | e);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export class Balance {
  private hasard: () => number;

  constructor(private p: Prises, private d: Domaine, private profil: Profil, graine: number) {
    this.hasard = hesitation(graine);
  }

  /** Additionne les prix des prochains objectifs et compte les mois de revenus nécessaires. */
  plan(prix: Prix[]): Plan {
    const jeu = this.p.jeu(), total: Prix = {};
    for (const x of prix) for (const k of STOCKS) if (x[k]) total[k] = (total[k] ?? 0) + x[k]!;
    const revenu = Math.max(3, jeu.production().or - (jeu.consommation().or ?? 0));
    // chaque matière rare qui manque se paie en or (prospecteur ou bâtiment)
    const manque = RARES.reduce((s, k) => s + Math.max(0, (total[k] ?? 0) - jeu.stocks[k]) * 3.5, 0);
    return { prix: total, mois: Math.max(0, (total.or ?? 0) + manque - jeu.stocks.or) / revenu };
  }

  /**
   * Poids d'un placement qui rapporte `gain` or par mois. Remboursé pendant le temps du plan : il accélère tout, il passe
   * devant l'objectif. Sinon il attend un surplus, d'autant plus bas qu'il est long à rembourser.
   */
  placement(e: Envie | null, gain: number, plan: Plan): Pesee | null {
    if (!e || gain <= 0) return null;
    const retour = this.d.valeur(e.prix) / gain;
    if (this.profil.calcul && retour < plan.mois * 0.8) return { ...e, garder: true, poids: POIDS.objectif + 5 - (4 * retour) / Math.max(1, plan.mois) };
    return { ...e, garder: false, poids: POIDS.confort + 10 / (1 + retour / 6) };
  }

  /** La Peur pèse peu quand elle est basse, puis de plus en plus : à 60, elle passe devant l'objectif. */
  peur(v: number): number {
    return v < 20 ? 0 : Math.min(78, 12 + (v * v) / 72);
  }

  /** Range les envies, de la plus lourde à la plus légère ; un joueur moins sûr se trompe un peu dans ses pesées. */
  ranger(l: (Pesee | null)[]): Pesee[] {
    const b = this.profil.bruit;
    return l.filter((x): x is Pesee => !!x && x.poids > 0)
      .map((x, i) => ({ x, i, n: x.poids * (b ? 1 + (this.hasard() * 2 - 1) * b : 1) }))
      .sort((u, v) => v.n - u.n || u.i - v.i).map((o) => o.x);
  }
}
