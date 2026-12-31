/** Campagne 2, chapitre 1, « La récolte du duc » (D326, Thomas, 30/12 : « deux scénarios normaux, exigeants, juste pour remettre le joueur dans le bain »). Sans maladie. */
import type { Scenario } from "./s01";
import { CAMPAGNE, TOUT_OUVERT, citadelle } from "./c2";

const GRENIER = 9;

export const S11: Scenario = {
  id: "s11", revision: 1, campagne: CAMPAGNE, mission: 11, ile: "plaine_3",
  titre: "La récolte du duc",
  tuile: "Remplissez les greniers du duc avant que l'hiver n'arrive.",
  recit: "La lettre du duc porte le sceau de messire Aymeric, et rien n'explique pourquoi. Elle vous envoie dans la plaine, remplir les greniers du duc avant l'hiver.",
  fin_texte: "Le seigle du grenier fermé part le premier, avant votre blé. L'intendant du duc note chaque sac, et une seule destination : Corvaux.",
  depart: { or: 50, bois: 25, nourriture: 22, population: 14, argile: 0 },
  age_depart: 2, base_depart: { maisons: 2, depot_nourriture: 1 }, recherches_depart: ["elevage1"], peur_depart: 20, influence_depart: { a: 35, m: 25, c: 25 },
  defaites: ["citadelle", "famine_totale", "peur", "faction"],
  saisons: { mode: "normal", debut_jour: 108 },
  carte: citadelle("plaine_3", 10),
  regions_visibles: [10, 0, 1, 2, 9, 11, 8, 19, 21],
  regions_fermees: [4, 5, 6, 7, 14, 15, 16, 17, 18, 26, 27, 28, 29, 30, 31, 32, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48],
  lieux: [{ id: "grenier_nord", nom: "Grenier du duc", region: GRENIER }],
  cases_depart: [{ region: 2, niveau: 1 }, { region: 1 }, { region: 9 }, { region: 0, niveau: 1 }],
  paix_jours: 90, contact_jours: 50, bandes_max: [[0, 2], [2, 3]], plafond_cranes: [[0, 1], [2, 2], [4, 3]], surprises_max: 2, replis_brigands: 1, foyers: [33],
  recherches_bloquees: { ids: ["age4"] },
  cadence: { corps_max: 1 },
  objectifs: [
    { id: "moulin_duc", texte: "Rechercher le Moulin pour moudre plus de grain", categorie: "eco", mesure: { type: "recherche", id: "moulin1" }, action_attendue: "construction" },
    { id: "huit_regions", texte: "Tenir huit régions dans la plaine", categorie: "ter", mesure: { type: "regions", but: 8 }, action_attendue: "construction" },
    // D354 (Thomas, 30/12) : améliorer plutôt que s'étendre
    { id: "reserve_duc", texte: "Agrandir la Réserve de nourriture au niveau II", categorie: "eco", mesure: { type: "batiment", id: "depot_nourriture", niveau: 2 }, action_attendue: "construction" },
    // les charrettes du duc passent pendant ce temps : céder sa part fait descendre la réserve et arrête le compte
    { id: "grain_duc", texte: "Garder 40 /f ou plus pendant deux mois pour le duc", categorie: "eco", mesure: { type: "garder", ressource: "nourriture", but: 40, jours: 60 }, action_attendue: "construction" },
  ],
  objectif_final: "Éliminer les deux bandes venues voler le grain",
  objectif_final_mesure: { type: "attaque_detruite", attaque: "voleurs_grain", attaques: ["voleurs_grain", "voleurs_ouest"] },
  objectif_final_action: "combat",
  attaques: [
    { id: "eclaireurs_brigands", quand: "objectif", objectif: "reserve_duc", delai_jours: 15, famille: "brigands", cranes: 1, tuile: 23, but: "case_ressource" },
    { id: "pillards_champs", quand: "objectif", objectif: "grain_duc", delai_jours: 20, famille: "brigands", cranes: 2, tuile: 19, but: "case_ressource" },
    { id: "voleurs_grain", quand: "apres_evenement", evenement: "c2_brigands_grain", delai_jours: 2, famille: "brigands", cranes: 2, tuile: 20, but: "case_ressource", prioritaire: true },
    { id: "voleurs_ouest", quand: "apres_evenement", evenement: "c2_brigands_grain", delai_jours: 12, famille: "brigands", cranes: 2, tuile: 0, but: "case_ressource", prioritaire: true },
  ],
  evenements_cles: [
    { id: "c2_grenier_interdit", objectif: "huit_regions", moment: "debut", delai_jours: 25 },
    { id: "c2_nuit_moisson", objectif: "reserve_duc", moment: "debut", delai_jours: 30 },
    { id: "c2_part_duc", objectif: "grain_duc", moment: "debut", delai_jours: 15, obligatoire_avant: "_fin" },
    { id: "c2_brigands_grain", objectif: "grain_duc", moment: "fin", obligatoire_avant: "_fin" },
  ],
  evenements: [
    {
      id: "c2_grenier_interdit", t: "Le grenier interdit", th: "peuple", ty: "K", gravure: "obj_cles",
      tx: "Trente familles affamées attendent devant un grenier du duc, plein de seigle. L'intendant du duc interdit de l'ouvrir et refuse de dire pourquoi.",
      o: [
        ["Faire chasser les familles par vos soldats", {}, { m: 1, p: 1 }, { retour: { jours: [10, 15], ecran: true, texte: "Vos soldats ont chassé les familles du grenier. Une vieille femme est morte sur la route, et l'intendant du duc a posé un second cadenas." } }],
        ["Nourrir les familles avec votre réserve", { nou: 12 }, {}, { gain: { pop: 2 }, retour: { jours: [15, 25], texte: "Vous avez nourri les familles, et deux hommes travaillent maintenant pour vous. Ils ont vu ce seigle arriver la nuit, dans des charrettes sans blason." } }],
        ["Forcer la porte du grenier", {}, {}, { mystere: { jours: [2, 4], issues: [
          { effets: { a: 2 }, gain: { nou: 10 }, texte: "Vous avez forcé la porte du grenier, et les familles ont mangé. L'intendant du duc a envoyé votre nom à la cour." },
          { effets: { p: 1 }, morts: 1, texte: "Vous avez forcé la porte du grenier. Les gardes du duc se sont défendus, et un de vos hommes est mort." },
        ] } }],
      ],
    },
    {
      id: "c2_nuit_moisson", t: "L'orage sur les blés", th: "peuple", ty: "K", gravure: "amb_moisson",
      tx: "Un orage arrive, et la moitié du blé est encore dans les champs. Le meunier veut que toutes les familles moissonnent cette nuit, même les enfants.",
      o: [
        ["Faire moissonner toute la nuit, enfants compris", {}, { p: 1 }, { gain: { nou: 14 }, retour: { jours: [2, 4], ecran: true, texte: "Vos familles ont moissonné toute la nuit et sauvé le blé. Un garçon de neuf ans s'est endormi dans le champ, et une faux lui a pris la main." } }],
        ["Payer des journaliers pour finir le champ", { or: 8 }, {}, { gain: { nou: 10 }, retour: { jours: [2, 4], texte: "Les journaliers ont fini le champ avant la pluie. Ils ont compté vos soldats en partant." } }],
        ["Laisser dormir les familles", {}, {}, { mystere: { jours: [1, 2], issues: [
          { gain: { nou: -8 }, texte: "Vous avez laissé dormir les familles. L'orage a couché le blé, et une partie du grain est perdue." },
          { effets: { p: -1 }, texte: "Vous avez laissé dormir les familles. L'orage est passé plus au nord, et le blé est resté debout." },
        ] } }],
      ],
    },
    {
      id: "c2_part_duc", t: "La part du duc", th: "nob", ty: "K", gravure: "obj_balance",
      tx: "Les charrettes du duc attendent devant votre réserve. L'intendant du duc veut sa part tout de suite, et il compte aussi le grain de vos familles.",
      o: [
        ["Livrer toute la part demandée", { nou: 14 }, { a: -2 }, { retour: { jours: [20, 30], texte: "Vous avez livré toute la part du duc. L'intendant du duc a trouvé vos sacs très propres, et il en a ri." } }],
        ["Livrer la moitié et payer le reste", { nou: 7, or: 6 }, {}, { retour: { jours: [20, 30], texte: "Vous avez livré la moitié du grain et payé le reste. L'intendant du duc a gardé l'or pour lui." } }],
        ["Cacher vos sacs sous le foin", {}, {}, { mystere: { jours: [3, 6], issues: [
          { effets: { a: 1 }, texte: "Vous avez caché vos sacs sous le foin. L'intendant du duc est reparti sans rien trouver, mais il a promis de revenir." },
          { effets: { a: 3, p: 1 }, gain: { nou: -10 }, texte: "Vous avez caché vos sacs sous le foin. L'intendant du duc les a trouvés, et il a fait fouetter le gardien de la réserve." },
        ] } }],
      ],
    },
    {
      id: "c2_brigands_grain", t: "Les charrettes vides", th: "mil", ty: "K", gravure: "mon_brigands",
      tx: "Deux bandes de brigands arrivent avec des charrettes vides. Tant qu'une bande occupe une de vos régions, elle vole votre nourriture chaque jour.",
      o: [["Défendre la réserve et les champs", {}, {}]],
    },
  ],
  devoilement: [...TOUT_OUVERT],
};
