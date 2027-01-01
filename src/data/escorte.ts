/** D432 (« Ok » de Thomas, 2027-01-01) : escorter une charrette d'une région à l'autre, avec l'escouade à côté. */
export const ESCORTE = {
  /** Sacs au départ : plus aucun sac, et la charrette est perdue. */
  sacs: 3,
  /** Jours pour passer d'une région à la suivante. */
  joursParRegion: 8,
  /** Jours de pillage, sans l'escouade, pour perdre un sac. */
  joursParSac: 4,
  /** Jours avant qu'une nouvelle charrette parte du début. */
  relance: 6,
};
