/**
 * Règles de la maquette 0.0.10 : réserves, chantiers chronométrés (découverte, prise d'une case, construction),
 * niveaux des bâtiments, influence des trois factions. Logique pure, sans dessin ni hasard.
 * Le temps est celui de l'horloge (jours de jeu) : un chantier se termine quand le jour atteint sa fin.
 */
import { STOCKS, productionNiveau, type Prix, type Stock } from "../data/batiments";

export type Faction = "aristocrates" | "miliciens" | "clerge";
export const FACTIONS: Faction[] = ["aristocrates", "miliciens", "clerge"];

export type TypeChantier = "decouverte" | "prise" | "construction";
export interface Chantier { tuile: number; type: TypeChantier; debut: number; duree: number; batiment?: string; niveau?: number }

export class Jeu {
  stocks: Record<Stock, number> = { or: 60, population: 20, nourriture: 40, bois: 30, argile: 10, pierre: 0, fer: 0 };
  /** Réserves à la fin de chaque mois (mini graphiques du menu économique). */
  historique: Record<Stock, number>[] = [];
  influence: Record<Faction, number> = { aristocrates: 30, miliciens: 22, clerge: 38 };
  /** Peur (0 à 100) : elle dépend des événements (Thomas, 2026-12-16), pas du temps qui passe. */
  peur = 8;
  chantiers: Chantier[] = [];
  /** Bâtiment et niveau de chaque case possédée qui en a un. */
  batiments = new Map<number, { id: string; niveau: number; produit: Stock | null }>();
  /** Niveaux des bâtiments de base de la citadelle (caserne 0 à 3, maisons 0 à 5). */
  base: Record<string, number> = { caserne: 0, maisons: 0 };
  private dernierMois = 0;

  /** Atelier : ressources infinies (on peut tout payer, rien n'est retiré). */
  infini = false;

  /** Un événement fait monter la peur (valeurs d'exemple) : pour l'instant, la nuit d'une lune de sang. */
  subir(evt: "luneDeSang"): void {
    const hausse = { luneDeSang: 8 }[evt];
    this.peur = Math.min(100, this.peur + hausse);
  }

  peutPayer(p: Prix): boolean {
    if (this.infini) return true;
    return STOCKS.every((k) => (p[k] ?? 0) <= this.stocks[k]);
  }

  payer(p: Prix): boolean {
    if (!this.peutPayer(p)) return false;
    if (this.infini) return true;
    for (const k of STOCKS) this.stocks[k] -= p[k] ?? 0;
    return true;
  }

  chantierSur(tuile: number): Chantier | undefined {
    return this.chantiers.find((c) => c.tuile === tuile);
  }

  lancer(c: Chantier, prix: Prix): boolean {
    if (this.chantierSur(c.tuile) || !this.payer(prix)) return false;
    this.chantiers.push(c);
    return true;
  }

  /** Avancement d'un chantier (0 à 1) au jour donné. */
  progres(c: Chantier, jour: number): number {
    return Math.min(1, Math.max(0, (jour - c.debut) / c.duree));
  }

  /** Fait avancer la partie au jour donné ; rend les chantiers terminés. Chaque mois : production et impôt. */
  avance(jour: number): Chantier[] {
    const finis = this.chantiers.filter((c) => jour >= c.debut + c.duree);
    this.chantiers = this.chantiers.filter((c) => jour < c.debut + c.duree);
    for (const c of finis) {
      if (c.type === "construction" && c.batiment && c.batiment in this.base) {
        this.base[c.batiment] = c.niveau ?? 1;
        this.influence[c.batiment === "caserne" ? "miliciens" : "aristocrates"] += 2;
      } else if (c.type === "construction" && c.batiment) {
        const prod = this.batiments.get(c.tuile)?.produit ?? null;
        this.batiments.set(c.tuile, { id: c.batiment, niveau: c.niveau ?? 1, produit: prod });
        this.influence.aristocrates = Math.min(100, this.influence.aristocrates + 2);
      }
      if (c.type === "prise") this.influence.miliciens = Math.min(100, this.influence.miliciens + 3);
    }
    const mois = Math.floor(jour / 30);
    if (mois > this.dernierMois) {
      for (let m = this.dernierMois; m < mois; m++) {
        for (const b of this.batiments.values()) if (b.produit) this.stocks[b.produit] += productionNiveau(b, b.niveau);
        this.stocks.population += 10 * this.base.maisons;
        // impôt : un peu d'or par habitant
        this.stocks.or += Math.floor(this.stocks.population / 5);
        this.historique.push({ ...this.stocks });
        if (this.historique.length > 36) this.historique.shift();
      }
      this.dernierMois = mois;
    } else if (mois < this.dernierMois) this.dernierMois = mois;
    return finis;
  }

  /** Fixe le produit d'un bâtiment au moment de lancer sa construction (pour la production une fois fini). */
  prevoir(tuile: number, produit: Stock | null): void {
    const b = this.batiments.get(tuile);
    this.batiments.set(tuile, { id: b?.id ?? "", niveau: b?.niveau ?? 0, produit });
  }
}
