/**
 * Sablier d'objectif (Thomas, 2026-12-22 : « si la personne commence à traîner, on le voit » ; crânes seuls refusés,
 * sablier validé). Temps bon / moyen / mauvais en jours de jeu, comptés depuis le début de l'objectif (fil EQUILIBRAGE,
 * fiche « Temps attendu par objectif » : 1,2 / 1,7 / 2,5 × la médiane des robots, au moins 25 / 45 / 75).
 * La couleur suit le sable restant (D418, SABLE_COULEURS) ; au mauvais : crâne, « Le peuple
 * s'impatiente », +1 Peur tous les 15 jours, −1 étoile en tout, quel que soit le nombre d'objectifs en retard (D412).
 */
/** D418 : part du sable restant où il devient ambre, puis rouge ; la même pour le temps attendu et les délais. */
export const SABLE_COULEURS = { ambre: 0.5, rouge: 0.2 };

export type Temps = [bon: number, moyen: number, mauvais: number];

/** Campagne : « m<mission>:<objectif> ». */
export const TEMPS_CAMPAGNE: Record<string, Temps> = {
  // 0.0.421 (2026-12-23) : M1 à M3 remesurées au robot moyen (8 parties chacune, graines 51+) après le retrait des objectifs de remplissage
  "m1:explore2": [43, 61, 90], "m1:champs1": [31, 45, 75], "m1:scierie": [25, 45, 75], "m1:stock30": [76, 95, 125],
  "m1:maisons2": [25, 45, 75], "m1:relais": [31, 45, 75],
  "m1:camp": [25, 45, 75], "m1:final": [46, 65, 95],
  "m2:depot_vivres": [25, 45, 75], "m2:grenier50": [183, 259, 381], "m2:age2": [49, 70, 102],
  "m2:village": [50, 71, 104], "m2:argiliere": [25, 45, 75], "m2:briqueterie": [77, 110, 161], "m2:final": [25, 45, 75],
  "m3:escouade": [25, 45, 75], "m3:traces": [139, 197, 290], "m3:bande1": [28, 45, 75], "m3:bois_noir": [50, 71, 105],
  "m3:retour": [44, 63, 92], "m3:purifier": [150, 215, 315], "m3:braseros": [28, 45, 75], "m3:final": [77, 110, 161],
  // D229 (2027-01-01, robot moyen 0.0.471, 4 parties) : m1:stock30 : un mois de plus (robot 76 jours) ; m4:impot remesuré (40) ; bande1, bois_noir et braseros restent justes
  // M4 et M5 remesurés en 0.0.379 (fil EQUILIBRAGE, 2026-12-22 13 h 09)
  "m4:tour": [65, 90, 130], "m4:impot": [48, 68, 100], "m4:route": [40, 55, 80], "m4:age3": [130, 185, 275],
  "m4:carriere": [280, 400, 590], "m4:conseil": [125, 175, 260], "m4:final": [25, 45, 75],
  "m4:garder": [75, 110, 160], // D444 (2027-01-01) : 10 /f au lieu de 15, médiane 64 jours au robot
  "m4:garde_carriere": [45, 65, 90],
  "m5:pierre30": [125, 175, 260], "m5:age4": [155, 220, 325], "m5:mine_fer": [25, 45, 75], "m5:mine": [95, 130, 195],
  "m5:soldats2": [120, 170, 250], "m5:reprendre": [47, 66, 98], "m5:final": [200, 285, 420],
  // campagne 2 (D233, 2026-12-27) : première mesure, robot moyen, 4 parties par chapitre
  "m6:terres": [32, 45, 67], "m6:moulin": [22, 32, 48], "m6:recherche": [22, 32, 48], "m6:herboristerie": [40, 55, 80], "m6:remedes": [50, 70, 104], "m6:barriere": [70, 95, 135], "m6:malade": [100, 150, 210], "m6:sort_corvaux": [35, 50, 74], "m6:final": [133, 186, 275],
  "m7:cueillettes": [149, 211, 310], "m7:recolte": [45, 54, 75], "m7:routes": [44, 54, 78], "m7:age3": [45, 72, 110], "m7:sacrifice": [82, 106, 145], "m7:remedes": [25, 45, 75], "m7:final": [46, 72, 100],
  "m8:villages": [52, 73, 108], "m8:cueillettes": [30, 45, 75], "m8:champs2": [42, 60, 90], "m8:garder": [58, 81, 120], "m8:racine": [35, 50, 74], "m8:visions": [30, 45, 65], "m8:marche": [80, 115, 165], "m8:sauver": [30, 42, 62], "m8:ponts": [46, 52, 75], "m8:age4": [62, 92, 132], "m8:deplacer": [33, 48, 70], "m8:final": [70, 98, 145],
  "m9:maison": [48, 68, 100], "m9:lepreux": [45, 62, 95], "m9:foule": [45, 60, 90], "m9:remedes10": [115, 162, 238], "m9:elevages": [48, 68, 100], "m9:braseros5": [45, 64, 94], "m9:final": [54, 76, 112],
  "m10:age5": [60, 83, 120], "m10:peur30": [32, 48, 70], "m10:moulin": [22, 32, 48], "m10:reserve3": [42, 60, 88], "m10:cloche": [110, 160, 230], "m10:final": [62, 92, 132],
  // D326 (2026-12-30) : deux chapitres d'ouverture, robot moyen, 8 parties chacun
  // m11 remesuré avec sa suite à l'est (D441, 2027-01-01) : robot moyen, 3 parties gagnées
  "m11:choix_duc": [26, 45, 75], "m11:raid_duc": [82, 116, 170], "m11:camp_lande": [52, 73, 108], "m11:piege_pont": [150, 211, 310], "m11:piste_camp": [80, 114, 168], "m11:final": [95, 134, 198],
  "m12:escouade": [25, 45, 75], "m12:briqueterie_route": [80, 114, 168], "m12:purifier_route": [75, 105, 150], "m12:partage": [70, 95, 130], "m12:escorte": [95, 128, 190], "m12:final": [60, 88, 140],
};

/**
 * Sans sablier : objectifs d'attente, objectifs à délai (le sable compte alors le délai), et les quatre objectifs trop
 * longs à raccourcir d'abord (fiche EQUILIBRAGE).
 */
// 0.0.411 (2026-12-23, robot moyen, 8 parties M3 et 7 M5) : m5:final a son sablier, bois_noir, meute et reprendre revus
export const SANS_SABLIER = new Set(["m5:tenir", "m5:reserve80", "m5:peur30"]);

/** Parties libres : par objectif de trame (« <trame>:final » pour la fin). Mesurés au robot (habile et moyen, 96 parties, D68, 2026-12-24). */
export const TEMPS_LIBRE: Record<string, Temps> = {
  // D243 (2026-12-28) : toutes les trames remesurées au robot moyen, 6 à 8 parties chacune
  rg_audiences: [195, 275, 405], rg_taxe: [25, 35, 50], rg_age: [145, 205, 300], rg_coffre: [105, 150, 220], rg_garenne: [70, 100, 150], "regence:final": [80, 110, 165],
  dm_route: [160, 225, 330], dm_embuscade: [65, 95, 140], dm_feux: [65, 95, 135], dm_champ: [40, 55, 80], dm_maisons: [35, 50, 75], "deux_moities:final": [65, 95, 140],
  in_cabane: [25, 35, 55], in_peur: [140, 200, 290], in_nids: [90, 130, 190], in_taxe: [25, 35, 50], in_bois: [75, 110, 160], "insomnie:final": [95, 135, 195],
  de_reserve: [75, 105, 155], de_taxe: [80, 115, 170], de_sacs: [195, 280, 410], de_moulin: [30, 45, 65], de_garder: [75, 105, 160], "dette:final": [120, 170, 250],
  vi_borne: [25, 35, 55], vi_suiveurs: [40, 60, 85], vi_relais: [55, 80, 115], vi_orsange: [30, 40, 60], vi_retour: [30, 45, 65], "village:final": [90, 125, 185],
  ct_armes: [25, 35, 50], ct_reserve: [65, 95, 140], ct_feux: [210, 300, 440], ct_reprendre: [30, 45, 65], ct_siege: [120, 175, 255], "cordeau:final": [80, 115, 170],
  qp_loge: [35, 50, 75], qp_n1: [160, 230, 335], qp_tombe: [80, 115, 165], qp_cle: [50, 75, 110], qp_n2: [45, 60, 90], "porte:final": [150, 210, 310],
  // D465 (2027-01-01) : histoires jusqu'à l'Âge V, robot moyen, 5 à 10 parties chacune ; braseros et réserves plus larges, car le robot les fait d'avance
  to_prise: [40, 55, 85], to_reserve: [55, 80, 115], to_etages: [150, 210, 310], to_age: [230, 325, 475], to_escouades: [50, 70, 105], to_feu: [70, 100, 145], "tour:final": [70, 100, 145],
  pa_borne: [25, 35, 50], pa_reserve: [55, 80, 115], pa_regions: [230, 325, 475], pa_age: [125, 175, 260], pa_pillards: [45, 65, 95], pa_taxe: [25, 35, 50], "partage:final": [85, 120, 175],
  tb_ble: [45, 65, 95], tb_reserve: [55, 80, 115], tb_camp: [25, 35, 50], tb_age: [160, 225, 330], tb_pop: [100, 140, 205], tb_garder: [70, 100, 145], "bouches:final": [90, 125, 185],
  pp_armes: [25, 35, 50], pp_ferme: [25, 35, 50], pp_village: [75, 105, 155], pp_feux: [60, 85, 125], pp_age: [240, 340, 495], pp_bourg: [40, 55, 85], "pays_perdu:final": [95, 135, 195],
  av_ferme: [25, 35, 50], av_puits: [45, 65, 95], av_feux: [60, 85, 125], av_age: [210, 295, 435], av_croisee: [40, 55, 85], av_bourg: [25, 35, 50], "course:final": [75, 105, 155],
  nc_filon: [55, 80, 115], nc_forge: [100, 140, 205], nc_garder: [70, 100, 145], nc_age: [135, 190, 280], nc_chevaliers: [250, 350, 520], "nouvelle_capitale:final": [60, 85, 125],
  fm_champs: [140, 195, 290], fm_feux: [60, 85, 125], fm_pop: [65, 90, 135], fm_age: [175, 245, 360], fm_chevaliers: [230, 325, 475], "fer_morts:final": [60, 85, 125],
};
/** Trames pas encore mesurées par le robot : pas de sablier tant qu'EQUILIBRAGE n'a pas donné leurs temps. */
export const TRAMES_A_MESURER = new Set<string>([]);

/**
 * Étoiles de fin (audit du 2026-12-23, choix de Thomas « Tout, avec tes conseils ») : chaque mission a sa durée de
 * référence en jours de jeu, au lieu de 540 pour toutes. Référence = 1,1 × la médiane des victoires du robot moyen
 * (campagne 0.0.379 / 0.0.392, parties libres 0.0.363). Au-delà, −1 étoile par tranche de PAS_ETOILE × la référence.
 */
export const JOURS_REFERENCE_CAMPAGNE: Record<number, number> = { 1: 370, 2: 420, 3: 385, 4: 740, 5: 1230, 6: 590, 7: 515, 8: 790, 10: 510, 11: 475, 12: 650 };
// D68 (2026-12-24) : remesurées après les nouveaux objectifs 
// D96 (Thomas, 2026-12-25 : « l'objectif 30 pop est extrêmement long ») : 25 habitants, 3 par région ; bouches remesurée
export const JOURS_REFERENCE_LIBRE: Record<string, number> = { regence: 580, deux_moities: 410, bouches: 495, pays_perdu: 510, insomnie: 430, course: 490, partage: 615, tour: 670, dette: 530, village: 340, cordeau: 510, porte: 455, fer_morts: 740, nouvelle_capitale: 735 };
export const JOURS_REFERENCE_DEFAUT = 540;
export const PAS_ETOILE = 0.2;
/** D412 (Thomas, 2026-12-31) : la durée retire 2 étoiles au plus, et ne s'ajoute pas aux sabliers écoulés. */
export const DUREE_ETOILES_MAX = 2;
/** D412 : −1 étoile à partir de ce nombre de morts évitables (avant : dès le premier). */
export const MORTS_ETOILE = 5;
/** D412 : −1 étoile par seuil de Peur atteint à la fin (avant : 30, 50, 70). */
export const PEUR_ETOILES = [40, 60, 80];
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
