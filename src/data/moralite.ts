/**
 * D339 (Thomas, 2026-12-30 18 h 45) : valeur morale des choix, pour l'onglet « Vos choix » de l'écran de fin. Un choix
 * marqué `role` dans son événement est classé par ce rôle (src/core/moralite.ts) ; cette table donne les autres, une valeur
 * par option : 1 juste, -1 dur, -2 impitoyable, 0 sans jugement (le choix ne compte pas).
 */
export const MORALE: Record<string, number[]> = {
  // campagne 1, chapitres 1 et 2
  chien_rive: [1, -1], cendres_camp: [-1, 1],
  voyageurs: [1, -2], premierhiver: [0, 0, -1], solstice: [1, 1, -1], rats: [0, 0, -1], village_barre: [1, -2, -1], part_meunier: [0, 1, -1],
  // campagne 2, chapitres d'ouverture (missions 11 et 12)
  c2_grenier_interdit: [-2, 1, 1], c2_camp_parole: [1, -1, 0], c2_camp_pierre: [1, 0, -2], c2_sacs_vides: [0, 1, -2], c2_nuit_moisson: [-1, 1, 1], c2_sac_vole: [-2, 1, -1], c2_charrette_neige: [1, 1, -2],
  c2_mains_charretier: [-1, -1, 1], c2_lune_route: [1, 1, -2],
  // campagne 2, la maladie
  c2_charrettes: [0, 1, 0], c2_aveux: [-2, 1, -1], c2_sage_femme: [-2, 1, 0], c2_porte_clouee: [-2, 1, -1],
  c2_flacons: [-1, 1, -1], c2_maison_lande: [-1, 1, 1], c2_remedes_intendant: [-2, 1, -1],
  c2_bonne_dose: [-2, 1, -1], c2_sacs: [-1, 1, 0], c2_mort_grange: [-2, 1, -1],
  c2_registre: [-1, 1, 0], c2_beau_champ: [-2, 1, -1], c2_puits: [-2, 1, 1],
  c2_recompense: [-1, 1, 1], c2_colin: [-2, 1, -1], c2_meneurs: [-2, 1, 0],
};
