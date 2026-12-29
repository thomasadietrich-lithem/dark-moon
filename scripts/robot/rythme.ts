/**
 * Le rythme des ennemis (Thomas, 2026-12-22 : la mission 5 trop dure le matin, puis sans un seul ennemi jusqu'à l'an 3).
 * Un contact = une bande vivante sur une de nos cases ou sur une case voisine.
 */
import type { Prises } from "./prises";

/** Jours au plus avant le premier contact une fois la paix de l'an 1 finie, puis entre deux contacts. */
export const CONTACT_MAX = 90, CALME_MAX = 75;
const FIN_PAIX = 360;
/** Objectifs d'attente voulue : le calme n'y compte pas. */
const ATTENTE = new Set(["tenir", "reserve80"]);

export class Rythme {
  premier: number | null = null;
  calmeMax = 0;
  private dernier: number | null = null;
  private vu = -1;

  constructor(private p: Prises, private signaler: (regle: "contact_tardif" | "calme_trop_long", detail: string) => void) {}

  /** Une fois par jour de jeu, en campagne à partir de la mission 3. */
  jour(): void {
    const jeu = this.p.jeu(), jour = this.p.horloge().jour;
    if (jeu.mode !== "campagne" || (jeu.mission ?? 1) < 3 || Math.floor(jour) === this.vu) return;
    this.vu = Math.floor(jour);
    const map = this.p.map(), depart = Math.max(jeu.debutPartie, FIN_PAIX);
    const nous = (id: number): boolean => map.statuts.get(id) === "possede";
    const contact = jeu.bataille.bandes.some((b) => b.pv > 0 && (nous(b.tuile) || map.voisins(b.tuile).some(nous)));
    if (contact) {
      this.premier ??= Math.max(0, Math.round(jour - depart));
      this.dernier = jour;
      return;
    }
    if (this.dernier === null) {
      if (jour - depart > CONTACT_MAX) this.signaler("contact_tardif", `Aucune troupe ennemie près de vos terres ${CONTACT_MAX} jours après la fin de la paix.`);
      return;
    }
    // la paix de l'an 1 et l'attente de la Lune Noire ne comptent pas comme un temps mort
    if (jour < depart || ATTENTE.has(this.p.objectifs()[jeu.objectif]?.id ?? "")) { this.dernier = jour; return; }
    const calme = Math.round(jour - Math.max(this.dernier, depart));
    this.calmeMax = Math.max(this.calmeMax, calme);
    if (calme > CALME_MAX) this.signaler("calme_trop_long", `Plus aucune troupe ennemie près de vos terres depuis ${CALME_MAX} jours.`);
  }
}
