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
  // 0.0.421 (2026-12-23) : M1 à M3 remesurées au robot moyen (8 parties chacune, graines 51+) après le retrait des objectifs de remplissage
  "m1:explore2": [43, 61, 90], "m1:champs1": [31, 45, 75], "m1:scierie": [25, 45, 75], "m1:stock30": [46, 65, 95],
  "m1:maisons2": [25, 45, 75], "m1:relais": [31, 45, 75],
  "m1:camp": [25, 45, 75], "m1:final": [46, 65, 95],
  "m2:depot_vivres": [25, 45, 75], "m2:grenier50": [183, 259, 381], "m2:age2": [49, 70, 102],
  "m2:village": [50, 71, 104], "m2:argiliere": [25, 45, 75], "m2:briqueterie": [77, 110, 161], "m2:final": [25, 45, 75],
  "m3:escouade": [25, 45, 75], "m3:traces": [139, 197, 290], "m3:bande1": [28, 45, 75], "m3:bois_noir": [50, 71, 105],
  "m3:retour": [44, 63, 92], "m3:braseros": [28, 45, 75], "m3:final": [77, 110, 161],
  // M4 et M5 remesurés en 0.0.379 (fil EQUILIBRAGE, 2026-12-22 13 h 09)
  "m4:tour": [65, 90, 130], "m4:impot": [30, 45, 75], "m4:route": [40, 55, 80], "m4:age3": [130, 185, 275],
  "m4:carriere": [280, 400, 590], "m4:conseil": [125, 175, 260], "m4:final": [25, 45, 75],
  "m4:garder": [115, 165, 240], // D239 : essai du robot, 64 à 160 jours
  "m4:garde_carriere": [45, 65, 90],
  "m5:pierre30": [125, 175, 260], "m5:age4": [340, 485, 710], "m5:mine_fer": [25, 45, 75], "m5:mine": [250, 350, 520],
  "m5:soldats2": [40, 60, 110], "m5:reprendre": [47, 66, 98], "m5:final": [200, 285, 420],
  // campagne 2 (D233, 2026-12-27) : première mesure, robot moyen, 4 parties par chapitre
  "m6:terres": [32, 45, 67], "m6:herboristerie": [32, 45, 67], "m6:cueillette": [79, 110, 163], "m6:sains": [288, 400, 592], "m6:final": [32, 45, 67],
  "m7:cueillettes": [86, 120, 178], "m7:remedes": [173, 240, 355], "m7:final": [43, 60, 89],
  "m8:villages": [72, 100, 148], "m8:cueillettes": [151, 210, 311], "m8:age3": [101, 140, 207], "m8:final": [79, 110, 163],
  "m9:maison": [48, 68, 100], "m9:remedes10": [145, 205, 300], "m9:braseros5": [42, 60, 88], "m9:final": [100, 145, 210],
  "m10:peur30": [85, 120, 175], "m10:sains20": [460, 655, 960], "m10:final": [180, 255, 375],
};

/**
 * Sans sablier : objectifs d'attente, objectifs à délai (le sable compte alors le délai), et les quatre objectifs trop
 * longs à raccourcir d'abord (fiche EQUILIBRAGE).
 */
// 0.0.411 (2026-12-23, robot moyen, 8 parties M3 et 7 M5) : m5:final a son sablier, bois_noir, meute et reprendre revus
export const SANS_SABLIER = new Set(["m5:tenir", "m5:peur30"]);

/** Parties libres : par objectif de trame (« <trame>:final » pour la fin). Mesurés au robot (habile et moyen, 96 parties, D68, 2026-12-24). */
export const TEMPS_LIBRE: Record<string, Temps> = {
  rg_audiences: [135, 190, 280], rg_age: [165, 235, 340], "regence:final": [100, 140, 205],
  dm_route: [255, 360, 530], dm_champ: [35, 50, 75], "deux_moities:final": [90, 130, 190],
  tb_ble: [25, 45, 75], tb_camp: [25, 45, 75], tb_pop: [135, 190, 280], tb_garder: [100, 140, 205], "bouches:final": [140, 195, 290],
  // D97 et D94 (2026-12-25) : mesurés au robot, habile et moyen, 13 parties par trame
  pp_ferme: [85, 120, 180], pp_village: [35, 50, 75], pp_bourg: [40, 55, 80], "pays_perdu:final": [160, 230, 340],
  in_cabane: [30, 45, 75], in_peur: [110, 155, 225], in_frappeurs: [65, 95, 140], "insomnie:final": [95, 135, 200],
  av_ferme: [35, 50, 75], av_puits: [40, 60, 85], av_croisee: [50, 70, 100], av_bourg: [70, 100, 150], "course:final": [80, 115, 170],
  pa_borne: [25, 45, 75], pa_regions: [95, 135, 195], pa_pillards: [80, 115, 170], "partage:final": [100, 145, 210],
  // D97, trois dernières trames : robot habile et moyen, 13 parties par trame
  to_prise: [45, 65, 95], to_etages: [210, 300, 440], "tour:final": [115, 160, 240],
  de_sacs: [145, 205, 300], de_moulin: [35, 50, 75], "dette:final": [135, 195, 285],
  vi_borne: [30, 45, 75], vi_suiveurs: [50, 75, 110], vi_relais: [80, 110, 165], vi_orsange: [50, 70, 100], vi_retour: [35, 50, 75], "village:final": [110, 155, 230],
  ct_feux: [120, 170, 250], ct_reprendre: [35, 50, 75], ct_vague: [70, 100, 150], "cordeau:final": [75, 105, 150],
  qp_loge: [30, 45, 75], qp_n1: [100, 145, 210], qp_tombe: [60, 85, 120], qp_cle: [60, 85, 125], qp_n2: [85, 120, 180], "porte:final": [90, 130, 190],
};
/** Trames pas encore mesurées par le robot : pas de sablier tant qu'EQUILIBRAGE n'a pas donné leurs temps. */
export const TRAMES_A_MESURER = new Set<string>([]);

/**
 * Étoiles de fin (audit du 2026-12-23, choix de Thomas « Tout, avec tes conseils ») : chaque mission a sa durée de
 * référence en jours de jeu, au lieu de 540 pour toutes. Référence = 1,1 × la médiane des victoires du robot moyen
 * (campagne 0.0.379 / 0.0.392, parties libres 0.0.363). Au-delà, −1 étoile par tranche de PAS_ETOILE × la référence.
 */
export const JOURS_REFERENCE_CAMPAGNE: Record<number, number> = { 1: 370, 2: 420, 3: 385, 4: 740, 5: 1230, 6: 650, 7: 380, 8: 480 };
// D68 (2026-12-24) : remesurées après les nouveaux objectifs 
// D96 (Thomas, 2026-12-25 : « l'objectif 30 pop est extrêmement long ») : 25 habitants, 3 par région ; bouches remesurée
export const JOURS_REFERENCE_LIBRE: Record<string, number> = { tour: 350, dette: 330, village: 365, pays_perdu: 295, insomnie: 275, course: 350, partage: 300, bouches: 330, deux_moities: 365, regence: 395, porte: 455, cordeau: 370 };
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
