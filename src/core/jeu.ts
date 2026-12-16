/**
 * Règles de la maquette 0.0.10 : réserves, chantiers chronométrés (découverte, prise d'une case, construction),
 * niveaux des bâtiments, influence des trois factions. Logique pure, sans dessin ni hasard.
 * Le temps est celui de l'horloge (jours de jeu) : un chantier se termine quand le jour atteint sa fin.
 */
import { STOCKS, type Prix, type Stock } from "../data/batiments";

export type Faction = "aristocrates" | "miliciens" | "clerge";
export const FACTIONS: Faction[] = ["aristocrates", "miliciens", "clerge"];

export type TypeChantier = "decouverte" | "prise" | "construction";
export interface Chantier { tuile: number; type: TypeChantier; debut: number; duree: number; batiment?: string; niveau?: number }

export class Jeu {
  stocks: Record<Stock, number> = { or: 60, nourriture: 40, bois: 30, argile: 10, pierre: 0, fer: 0 };
  influence: Record<Faction, number> = { aristocrates: 30, miliciens: 22, clerge: 38 };
  /** Peur (0 à 100) : monte doucement chaque mois (valeurs d'exemple). */
  peur = 8;
  chantiers: Chantier[] = [];
  /** Bâtiment et niveau de chaque case possédée qui en a un. */
  batiments = new Map<number, { id: string; niveau: number; produit: Stock | null }>();
  private dernierMois = 0;

  peutPayer(p: Prix): boolean {
    return STOCKS.every((k) => (p[k] ?? 0) <= this.stocks[k]);
  }

  payer(p: Prix): boolean {
    if (!this.peutPayer(p)) return false;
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
      if (c.type === "construction" && c.batiment) {
        const prod = this.batiments.get(c.tuile)?.produit ?? null;
        this.batiments.set(c.tuile, { id: c.batiment, niveau: c.niveau ?? 1, produit: prod });
        this.influence.aristocrates = Math.min(100, this.influence.aristocrates + 2);
      }
      if (c.type === "prise") this.influence.miliciens = Math.min(100, this.influence.miliciens + 3);
    }
    const mois = Math.floor(jour / 30);
    if (mois > this.dernierMois) {
      for (let m = this.dernierMois; m < mois; m++) {
        for (const b of this.batiments.values()) if (b.produit) this.stocks[b.produit] += 6 * b.niveau;
        this.stocks.or += 5;
        this.peur = Math.min(100, this.peur + 1.5);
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
