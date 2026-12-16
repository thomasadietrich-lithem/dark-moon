/**
 * Combat des escouades contre les bandes ennemies (fil troupes, validé par Thomas le 2026-12-16 : « implémente »).
 * Règles : claude/BRIEF_TROUPES.md §4 (chiffres d'exemple).
 * - Chaque camp frappe toutes les 0,6 à 1 jour avec un dé caché (dégâts × dé / 3,5) ; la jauge descend par à-coups.
 * - Le sort du combat (0,75 à 1,25 par camp) n'est jamais affiché.
 * - Renforts des deux camps : toute escouade ou bande qui arrive sur la case rejoint son camp ; les dégâts reçus se
 *   répartissent au prorata des PV.
 * - Un camp à 0 PV a perdu ; une escouade vaincue meurt (son grade avec elle).
 * - Grades : bronze 30 XP, argent 80, or 160 (dégâts +5 / +10 / +15 %, PV +0 / +5 / +10 %).
 * Tout le hasard passe par Rng (graine de partie).
 */
import { Rng } from "./rng";

export type Famille = "morts" | "betes" | "brigands" | "engeance";

/** Escouades du joueur par rang (0 Milice, 1 Soldats, 2 Chevaliers). */
export const STATS_RANG = [
  { hommes: 6, pvHomme: 10, degats: 1.0, marche: 4 },
  { hommes: 10, pvHomme: 14, degats: 1.4, marche: 3.5 },
  { hommes: 15, pvHomme: 20, degats: 2.0, marche: 3 },
];
/** Bandes ennemies : membres selon la force (crânes 1 à 5). */
export const MEMBRES_CRANES = [0, 4, 6, 9, 12, 18];
export const STATS_FAMILLE: Record<Famille, { pvMembre: number; degats: number; marche: number; nom: string }> = {
  morts: { pvMembre: 10, degats: 0.8, marche: 6, nom: "Morts-vivants" },
  betes: { pvMembre: 9, degats: 1.6, marche: 2, nom: "Bêtes" },
  brigands: { pvMembre: 11, degats: 1.1, marche: 3, nom: "Brigands" },
  engeance: { pvMembre: 20, degats: 2.2, marche: 5, nom: "Engeance de la brume" },
};
export const GRADES = [
  { xp: 0, degats: 1, pv: 1, nom: "Recrue" },
  { xp: 30, degats: 1.05, pv: 1, nom: "Bronze" },
  { xp: 80, degats: 1.1, pv: 1.05, nom: "Argent" },
  { xp: 160, degats: 1.15, pv: 1.1, nom: "Or" },
];
export function gradeDe(xp: number): number {
  let g = 0;
  for (let i = 0; i < GRADES.length; i++) if (xp >= GRADES[i].xp) g = i;
  return g;
}

export interface Bande {
  id: number;
  famille: Famille;
  cranes: number;
  tuile: number;
  pv: number;
  pvMax: number;
  vers?: number;
  depart?: number;
  arrivee?: number;
}

/** Un coup porté (pour l'affichage : la jauge descend, un chiffre s'envole). */
export interface Coup { tuile: number; camp: "allie" | "ennemi"; degats: number; six: boolean; jour: number }
/** Fin d'un combat (pour l'affichage : rayons d'or, étendard du vaincu, cercles dorés de grade). */
export interface FinCombat { tuile: number; vainqueur: "allie" | "ennemi"; jour: number; grade?: number; famille: Famille; rang: number }

export interface Combat {
  tuile: number;
  debut: number;
  prochainA: number;
  prochainE: number;
  sortA: number;
  sortE: number;
  /** Nombre de groupes arrivés (escouades + bandes) : plus il y en a, plus la mêlée devient chaos. */
  groupes: number;
}

export interface UniteAlliee { id: number; tuile: number; pv?: number; pvMax?: number; xp?: number; vers?: number }

/** PV maximum d'une escouade selon le rang et le grade. */
export function pvMaxEscouade(rang: number, xp: number): number {
  const s = STATS_RANG[Math.min(2, Math.max(0, rang))];
  return Math.round(s.hommes * s.pvHomme * GRADES[gradeDe(xp)].pv);
}

/** Hommes encore debout. */
export function hommesDebout(pv: number, pvHomme: number): number {
  return pv <= 0 ? 0 : Math.ceil(pv / pvHomme - 1e-6);
}

/** Multiplicateur des ennemis selon l'année (×1 / ×1,3 / ×1,6). */
export function multAnnee(jour: number): number {
  return [1, 1.3, 1.6][Math.min(2, Math.floor(jour / 360))];
}

export class Bataille {
  combats: Combat[] = [];
  bandes: Bande[] = [];
  coups: Coup[] = [];
  fins: FinCombat[] = [];
  rngEtat = 20261216;
  private prochaineBande = 1;
  dernier = -1;
  /** Jours écoulés au dernier pas (pour les soins et les ravages). */
  pasJours = 0;

  private rng(): Rng {
    return Rng.fromState(this.rngEtat);
  }

  /** Fait apparaître une bande sur une case. */
  ajouterBande(famille: Famille, cranes: number, tuile: number, jour: number): Bande {
    const c = Math.min(5, Math.max(1, cranes));
    const pvMax = Math.round(MEMBRES_CRANES[c] * STATS_FAMILLE[famille].pvMembre * multAnnee(jour));
    const b: Bande = { id: this.prochaineBande++, famille, cranes: c, tuile, pv: pvMax, pvMax };
    this.bandes.push(b);
    return b;
  }

  /** Un tirage (0 à 1) sur la graine de la partie. */
  hasard(): number {
    const r = this.rng();
    const v = r.next();
    this.rngEtat = r.getState();
    return v;
  }

  combatSur(tuile: number): Combat | undefined {
    return this.combats.find((c) => c.tuile === tuile);
  }

  /**
   * Un pas de temps : déplacements des bandes, ouverture des combats, coups, fins de combat.
   * `allies` = escouades du joueur (modifiées : pv, xp) ; rend les ids des escouades mortes.
   */
  avance(
    jour: number,
    allies: UniteAlliee[],
    rang: number,
    carte: { voisins(id: number): number[]; possede(id: number): boolean; distance(a: number, b: number): number },
  ): number[] {
    const rng = this.rng();
    const morts: number[] = [];
    this.pasJours = this.dernier < 0 ? 0 : Math.max(0, Math.min(5, jour - this.dernier));
    this.dernier = jour;
    // escouades : PV pleins à la construction, soins hors combat (+10 % par jour sur une case à soi, +5 % ailleurs)
    for (const e of allies) {
      const max = pvMaxEscouade(rang, e.xp ?? 0);
      if (e.pvMax === undefined || e.pv === undefined) {
        e.pv = e.pvMax = max;
      } else if (max !== e.pvMax) {
        e.pv = Math.round((e.pv / e.pvMax) * max);
        e.pvMax = max;
      }
    }
    // bandes : avancent d'une case voisine vers la case possédée la plus proche, et s'arrêtent sur le territoire
    for (const b of this.bandes) {
      if (this.combatSur(b.tuile)) continue;
      if (b.vers !== undefined && b.arrivee !== undefined) {
        if (jour >= b.arrivee) {
          b.tuile = b.vers;
          b.vers = b.depart = b.arrivee = undefined;
        }
        continue;
      }
      if (carte.possede(b.tuile)) continue;
      const pas = this.versTerritoire(b.tuile, carte);
      if (pas !== null) {
        b.vers = pas;
        b.depart = jour;
        b.arrivee = jour + STATS_FAMILLE[b.famille].marche;
      }
    }
    // ouverture des combats : une escouade (arrivée) et une bande (arrivée) sur la même case
    for (const b of this.bandes) {
      if (b.vers !== undefined) continue;
      const ici = allies.filter((e) => e.tuile === b.tuile && e.vers === undefined);
      if (!ici.length) continue;
      let c = this.combatSur(b.tuile);
      if (!c) {
        c = {
          tuile: b.tuile, debut: jour, prochainA: jour + 0.3, prochainE: jour + 0.5,
          sortA: 0.75 + rng.next() * 0.5, sortE: 0.75 + rng.next() * 0.5, groupes: 0,
        };
        this.combats.push(c);
      }
    }
    for (const c of this.combats) {
      const A = allies.filter((e) => e.tuile === c.tuile && e.vers === undefined && (e.pv ?? 0) > 0);
      const E = this.bandes.filter((b) => b.tuile === c.tuile && b.vers === undefined && b.pv > 0);
      c.groupes = A.length + E.length;
      if (!A.length || !E.length) continue;
      const sR = STATS_RANG[Math.min(2, Math.max(0, rang))];
      const defense = carte.possede(c.tuile) ? 0.8 : 1;
      // le camp allié frappe
      let garde = 0;
      while (jour >= c.prochainA && garde++ < 20) {
        const de = rng.int(1, 6);
        const dpj = A.reduce((s, e) => s + hommesDebout(e.pv!, sR.pvHomme) * sR.degats * GRADES[gradeDe(e.xp ?? 0)].degats, 0);
        const pas = 0.6 + rng.next() * 0.4;
        const deg = dpj * pas * (de / 3.5) * c.sortA;
        this.repartir(E, deg);
        this.coups.push({ tuile: c.tuile, camp: "ennemi", degats: Math.round(deg), six: de === 6, jour: c.prochainA });
        c.prochainA += pas;
      }
      garde = 0;
      while (jour >= c.prochainE && garde++ < 20) {
        const de = rng.int(1, 6);
        const mult = multAnnee(jour);
        const dpj = E.reduce((s, b) => s + hommesDebout(b.pv, STATS_FAMILLE[b.famille].pvMembre * mult) * STATS_FAMILLE[b.famille].degats * mult, 0);
        const pas = 0.6 + rng.next() * 0.4;
        const deg = dpj * pas * (de / 3.5) * c.sortE * defense;
        this.repartirA(A, deg);
        this.coups.push({ tuile: c.tuile, camp: "allie", degats: Math.round(deg), six: de === 6, jour: c.prochainE });
        c.prochainE += pas;
      }
    }
    // fins de combat
    for (const c of [...this.combats]) {
      const A = allies.filter((e) => e.tuile === c.tuile && e.vers === undefined);
      const E = this.bandes.filter((b) => b.tuile === c.tuile && b.vers === undefined);
      const aVivants = A.filter((e) => (e.pv ?? 0) > 0);
      const eVivants = E.filter((b) => b.pv > 0);
      if (aVivants.length && eVivants.length) continue;
      if (!A.length && !E.length) {
        this.combats.splice(this.combats.indexOf(c), 1);
        continue;
      }
      const fam = (E[0] ?? this.bandes[0])?.famille ?? "brigands";
      if (!eVivants.length && aVivants.length) {
        // victoire : 10 XP par crâne, partagés ; +50 % si la bande était plus forte
        const cranes = E.reduce((s, b) => s + b.cranes, 0);
        const fort = E.reduce((s, b) => s + b.pvMax, 0) > A.reduce((s, e) => s + (e.pvMax ?? 0), 0);
        const xp = Math.round((10 * cranes * (fort ? 1.5 : 1)) / aVivants.length);
        let monte: number | undefined;
        for (const e of aVivants) {
          const g0 = gradeDe(e.xp ?? 0);
          e.xp = (e.xp ?? 0) + xp;
          if (gradeDe(e.xp) > g0) monte = gradeDe(e.xp);
        }
        this.fins.push({ tuile: c.tuile, vainqueur: "allie", jour, grade: monte, famille: fam, rang });
      } else {
        this.fins.push({ tuile: c.tuile, vainqueur: "ennemi", jour, famille: fam, rang });
      }
      for (const e of A) if ((e.pv ?? 0) <= 0) morts.push(e.id);
      this.bandes = this.bandes.filter((b) => !(b.tuile === c.tuile && b.pv <= 0));
      this.combats.splice(this.combats.indexOf(c), 1);
    }
    // soins hors combat
    for (const e of allies) {
      if (this.combatSur(e.tuile) || e.pv === undefined || e.pvMax === undefined || e.pv <= 0) continue;
      const k = carte.possede(e.tuile) ? 0.1 : 0.05;
      e.pv = Math.min(e.pvMax, e.pv + e.pvMax * k * this.pasJours);
    }
    if (this.coups.length > 200) this.coups.splice(0, this.coups.length - 200);
    if (this.fins.length > 20) this.fins.splice(0, this.fins.length - 20);
    this.rngEtat = rng.getState();
    return morts;
  }

  /** Dégâts répartis entre les bandes au prorata de leurs PV. */
  private repartir(E: Bande[], deg: number): void {
    const tot = E.reduce((s, b) => s + b.pv, 0);
    if (tot <= 0) return;
    for (const b of E) b.pv = Math.max(0, b.pv - (deg * b.pv) / tot);
  }

  private repartirA(A: UniteAlliee[], deg: number): void {
    const tot = A.reduce((s, e) => s + (e.pv ?? 0), 0);
    if (tot <= 0) return;
    for (const e of A) e.pv = Math.max(0, (e.pv ?? 0) - (deg * (e.pv ?? 0)) / tot);
  }

  /** Prochaine case vers le territoire (parcours en largeur sur les cases reliées). */
  private versTerritoire(depart: number, carte: { voisins(id: number): number[]; possede(id: number): boolean }): number | null {
    const prec = new Map<number, number>([[depart, -1]]);
    const file = [depart];
    while (file.length) {
      const a = file.shift()!;
      if (carte.possede(a) && a !== depart) {
        let x = a;
        while (prec.get(x) !== depart) x = prec.get(x)!;
        return x;
      }
      for (const v of carte.voisins(a)) {
        if (prec.has(v)) continue;
        prec.set(v, a);
        file.push(v);
      }
    }
    return null;
  }

  /** Dégâts que la bande fait chaque jour sur une case possédée, sans escouade pour la chasser. */
  ravages(jour: number, possede: (id: number) => boolean): { or: number; population: number; peur: number } {
    const r = { or: 0, population: 0, peur: 0 };
    for (const b of this.bandes) {
      if (b.vers !== undefined || !possede(b.tuile) || this.combatSur(b.tuile)) continue;
      if (b.famille === "brigands") r.or += 1 * b.cranes;
      if (b.famille === "betes") r.population += 0.15 * b.cranes;
      if (b.famille === "morts") r.peur += 0.08 * b.cranes;
      if (b.famille === "engeance") r.peur += 0.15 * b.cranes;
    }
    void jour;
    return r;
  }
}
