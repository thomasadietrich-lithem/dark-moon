/**
 * D362 (Thomas, 30/12 : « progression, accélération et diminution de la maladie sur la tuile qui se fait petit à petit ») et
 * D348 (« une animation qui vienne disperser la maladie ») : réglages d'affichage seulement, les règles ne changent pas.
 */
export const MALADIE_VISUEL = {
  /** jours pour que la tache s'installe (de quelques taches à près de la moitié de la région) */
  installation: 40,
  /** gravité atteinte à la fin de l'installation, puis aggravation jusqu'à 1 */
  palier: 0.45,
  /** jours d'aggravation après l'installation (chaque mort et chaque contagion l'avancent aussi) */
  aggravation: 90,
  /** part de gravité ajoutée par habitant tué ici et par voisine contaminée */
  parMort: 0.06,
  parContagion: 0.08,
  /** jours pour que la tache recule après le soin */
  recul: 24,
  /** seuils du bruit : peu de gravité = seulement les taches les plus fortes */
  seuilLeger: 0.64,
  seuilGrave: 0.44,
  /** nombre de dessins gardés par région (la tache change par paliers, pas à chaque image) */
  paliers: 14,
  /** soin : bouffées de spores qui s'élèvent et s'éteignent, et onde claire, en secondes */
  dispersion: 4.5,
};
