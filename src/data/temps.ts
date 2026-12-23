/**
 * Sablier d'objectif (Thomas, 2026-12-22 : « si la personne commence à traîner, on le voit » ; crânes seuls refusés,
 * sablier validé). Temps bon / moyen / mauvais en jours de jeu, comptés depuis le début de l'objectif (fil EQUILIBRAGE,
 * fiche « Temps attendu par objectif » : 1,2 / 1,7 / 2,5 × la médiane des robots, au moins 25 / 45 / 75).
 * Sable clair jusqu'au bon, ambre jusqu'au moyen, rouge jusqu'au mauvais ; au mauvais : crâne, « Le peuple
 * s'impatiente », +1 Peur tous les 15 jours, −1 étoile.
 */
export type Temps = [bon: number, moyen: number, mauvais: number];

/** Campagne : « m<mission>:<objectif> ». */
export const TEMPS_CAMPAGNE: Record<string, Temps> = {
  // M1 à M3 remesurés en 0.0.392 (fil EQUILIBRAGE, 2026-12-23 11 h 36)
  "m1:explore2": [45, 60, 90], "m1:champs1": [25, 45, 75], "m1:scierie": [25, 45, 75], "m1:stock30": [155, 220, 320],
  "m1:maisons2": [25, 45, 75], "m1:champs2": [25, 45, 75], "m1:relais": [30, 45, 75], "m1:rive": [25, 45, 75],
  "m1:reg12": [100, 140, 205], "m1:camp": [25, 45, 75], "m1:final": [25, 45, 75],
  "m2:depot_vivres": [25, 45, 75], "m2:grenier50": [205, 285, 420], "m2:age2": [45, 65, 100], "m2:scierie2": [25, 45, 75],
  "m2:village": [60, 80, 120], "m2:argiliere": [25, 45, 75], "m2:briqueterie": [45, 65, 95], "m2:maisons3": [45, 65, 95],
  "m2:moulin": [25, 45, 75], "m2:pecheurs": [40, 55, 80], "m2:final": [25, 45, 75],
  "m3:escouade": [25, 45, 75], "m3:traces": [105, 145, 215], "m3:bande1": [35, 50, 75], "m3:poste": [25, 45, 75],
  "m3:cairn_pris": [65, 95, 140], "m3:elevage": [25, 45, 75], "m3:bois_noir": [31, 45, 75], "m3:retour": [45, 60, 90],
  "m3:reprise_bois": [30, 55, 110], "m3:glaisiere": [45, 60, 90], "m3:meute": [47, 67, 100], "m3:braseros": [25, 45, 75],
  "m3:final": [25, 45, 75],
  // M4 et M5 remesurés en 0.0.379 (fil EQUILIBRAGE, 2026-12-22 13 h 09)
  "m4:tour": [65, 90, 130], "m4:impot": [30, 45, 75], "m4:route": [40, 55, 80], "m4:age3": [130, 185, 275],
  "m4:carriere": [280, 400, 590], "m4:conseil": [125, 175, 260], "m4:final": [25, 45, 75],
  "m4:garde_carriere": [45, 65, 90],
  "m5:pierre30": [125, 175, 260], "m5:age4": [340, 485, 710], "m5:mine_fer": [25, 45, 75], "m5:mine": [250, 350, 520],
  "m5:soldats2": [40, 60, 110], "m5:reprendre": [47, 66, 98], "m5:final": [200, 285, 420],
};

/**
 * Sans sablier : objectifs d'attente, objectifs à délai (le sable compte alors le délai), et les quatre objectifs trop
 * longs à raccourcir d'abord (fiche EQUILIBRAGE).
 */
// 0.0.411 (2026-12-23, robot moyen, 8 parties M3 et 7 M5) : m5:final a son sablier, bois_noir, meute et reprendre revus
export const SANS_SABLIER = new Set(["m5:tenir", "m5:peur30"]);

/** Parties libres : par objectif de trame (« <trame>:final » pour la fin). Mesures du robot habile, 0.0.362. */
export const TEMPS_LIBRE: Record<string, Temps> = {
  rg_audiences: [170, 245, 360], rg_impot: [35, 50, 75], rg_borne: [25, 45, 75], "regence:final": [135, 190, 280],
  dm_relais: [25, 45, 75], dm_route: [60, 90, 130], dm_feux: [70, 100, 150], dm_champ: [35, 50, 75], "deux_moities:final": [25, 45, 75],
  tb_ble: [25, 45, 75], tb_camp: [130, 185, 275], tb_v1: [135, 190, 280], tb_foret: [25, 45, 75], tb_feux: [25, 45, 75],
  tb_garde: [25, 45, 75], tb_v2: [130, 185, 270], "bouches:final": [125, 180, 265],
  pp_ferme: [85, 120, 180], pp_garde: [25, 45, 75], pp_village: [25, 45, 75], pp_peur: [30, 45, 75], "pays_perdu:final": [35, 50, 75],
  qp_loge: [25, 45, 75], qp_feux: [25, 45, 75], qp_n1: [135, 195, 285], qp_tombe: [25, 45, 75], qp_cle: [40, 55, 85],
  qp_n2: [95, 135, 195], qp_poste: [30, 45, 75], "porte:final": [145, 205, 300],
  ct_feux: [25, 45, 75], ct_poste: [30, 45, 75], ct_reprendre: [40, 55, 80], "cordeau:final": [200, 285, 420],
};
/** Trames pas encore mesurées par le robot : pas de sablier tant qu'EQUILIBRAGE n'a pas donné leurs temps. */
export const TRAMES_A_MESURER = new Set<string>([]);

/**
 * Étoiles de fin (audit du 2026-12-23, choix de Thomas « Tout, avec tes conseils ») : chaque mission a sa durée de
 * référence en jours de jeu, au lieu de 540 pour toutes. Référence = 1,1 × la médiane des victoires du robot moyen
 * (campagne 0.0.379 / 0.0.392, parties libres 0.0.363). Au-delà, −1 étoile par tranche de PAS_ETOILE × la référence.
 */
export const JOURS_REFERENCE_CAMPAGNE: Record<number, number> = { 1: 400, 2: 520, 3: 530, 4: 740, 5: 1230 };
export const JOURS_REFERENCE_LIBRE: Record<string, number> = { pays_perdu: 210, bouches: 365, deux_moities: 175, regence: 590, porte: 400, cordeau: 240 };
export const JOURS_REFERENCE_DEFAUT = 540;
export const PAS_ETOILE = 0.2;
/**
 * Peur qui s'emballe (Thomas, 2026-12-23 : « On retire du jeu cette condition de défaite > La peur doit monter de manière
 * incontrôlable au bout d'un moment », fiche EQUILIBRAGE) : plus de défaite par le temps. Passé EMBALLEMENT_COEF fois la
 * durée de référence, la Peur monte seule tous les EMBALLEMENT_PAS jours, d'un point de plus chaque mois (+3, +6, +9… par mois).
 * Missions où la Peur est allumée (3 et plus) et parties libres.
 */
export const EMBALLEMENT_COEF = 1.5;
export const EMBALLEMENT_PAS = 10;
export const EMBALLEMENT_MISSION_MIN = 3;

/** Tous les 15 jours après le temps mauvais : +1 de Peur (cause « Impatience »). */
export const IMPATIENCE_JOURS = 15;
