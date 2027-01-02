/** Campagne 2, « La route du seigle » (D441, Thomas, 01/01/2027, « Oui, les deux ») : partage du seigle et nuit des charrettes. */
export const PARTAGE = {
  /** Sacs donnés par le duc, et ce que Corvaux attend au moins. */
  sacs: 20, corvaux: 8,
  /** Ce qu'un hameau demande, et la moitié qui le calme. */
  plein: 6, moitie: 3,
  /** Jours avant qu'un hameau jamais visité se croie oublié. */
  attente: 110,
  /** Or du duc pour chaque sac livré à Corvaux au-delà du minimum. */
  orParSac: 2,
  /** Un hameau nourri : part des forces qu'une bande perd chaque jour sur son bout de route, jamais en dessous du reste. */
  harcele: 0.1, reste: 0.4,
  /** Un hameau oublié : crânes de ses affamés. */
  cranes: 1,
};
/** Hameau : sa région, son nom, les régions de la route qu'il garde, et le rang de la charrette où ses affamés sortent. */
export interface Hameau { region: number; nom: string; garde: number[]; rang: number }

export const NUIT_CHARRETTES = {
  charrettes: 4,
  /** Jours entre la fin du choix (ou la lune) et la première bande. */
  delai: 3,
  /** Jours de pillage, sans escouade, pour perdre une charrette. */
  joursParCharrette: 4,
  /** Jours d'arrêt en chemin avant qu'une bande passe malgré celle qui lui barre la route. */
  coincee: 12,
  /** Toutes perdues : Peur, et jours avant que le duc en envoie d'autres. */
  peur: 6, relance: 12,
};
/** Où ranger les charrettes : la région, et les bandes qui viendront. */
export interface Camp { region: number; nom: string; note: string; hameau: number; bandes: { de: number; cranes: number; jour: number; vise: "camp" | "champs" }[] }
