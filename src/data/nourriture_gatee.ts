/**
 * La nourriture qui se gâte (C1) et l'événement « Le grain des réserves » (C2) : fil « Concevoir la santé et les
 * maladies », Thomas, 2026-12-20 : « Pour l'instant, on implémente C1 et C2. On mettra la santé dans la campagne 2. »
 * Fiche : claude/sante/BRIEF_SANTE.md. La maladie (C3), les remèdes (C4) et l'Herboristerie (C5) viendront plus tard.
 * Chiffres de départ, à régler.
 */
import type { Evenement } from "./scenarios/s01";

/** La nourriture se gâte à partir de la mission 3 (mission 1 : été tout du long, apprentissage) ; partie libre : toujours. */
export const GATEE_DES_MISSION = 3;
/** Au-delà de cette part de la place de la réserve, la nourriture commence à se gâter. */
export const GATEE_SEUIL = 0.8;
/** Part de ce qui dépasse le seuil qui se gâte chaque mois (arrondi vers le haut). */
export const GATEE_PART = 0.2;
/** Un mois avec au moins un jour de forte pluie : cette part de toute la réserve se gâte en plus (arrondi vers le haut). */
export const GATEE_PLUIE = 0.05;
/**
 * Le bois pourrit aussi (Thomas, 2026-12-20 : « le stock de bois doit pouvoir se dégrader et pourrir ») : même règle,
 * plus lente (le bois se garde mieux que le grain, et il chauffe la citadelle l'hiver).
 */
export const POURRI_BOIS_PART = 0.1;
export const POURRI_BOIS_PLUIE = 0.05;
/** Nourriture gâtée depuis le début de la partie à partir de laquelle l'événement « Le grain des réserves » se lève (une fois par partie). */
export const GATEE_EVENEMENT = 6;

/** C2 : brûler (perte sûre), trier (or), ou faire manger quand même (gratuit, le plus pénalisant). */
export const EV_GATEE: Evenement = {
  id: "grain_gate",
  t: "Le grain des réserves",
  th: "eco",
  ty: "F",
  tx: "Le meunier ouvre un sac de la réserve : la farine est verte sur deux doigts. Le tiers des sacs a la même odeur.",
  // C487 (Thomas, 2026-12-21 18 h 37 : « raisonner en % de dégât ») : pertes en pourcentage du stock
  o: [
    ["Brûler les sacs gâtés", {}, {}, { perte_pct: { nourriture: 30 } }],
    ["Trier sac par sac", { or: 4 }, {}, { perte_pct: { nourriture: 10 } }],
    ["Faire manger le grain quand même", {}, { p: 2, c: 1 }],
  ],
  usure: 1,
};
