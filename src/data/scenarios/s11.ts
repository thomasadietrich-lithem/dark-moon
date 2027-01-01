/** Campagne 2, chapitre 1, « La récolte du duc » (D326, Thomas, 30/12 : « deux scénarios normaux, exigeants, juste pour remettre le joueur dans le bain »). Sans maladie. */
import type { Scenario } from "./s01";
import { CAMPAGNE, TOUT_OUVERT, citadelle } from "./c2";

const GRENIER = 9;
/** Camp des brigands, sur la lande voisine de la région 21. */
const CAMP = 33;
/** D441 (« Go » puis « Oui, le piège et la piste », Thomas, 01/01/2027) : le pont de l'est, la rive où attendre, et l'autre rive. */
const PONT = 35, RIVE = 23, EST = [24, 25, 36, 37, 48];

export const S11: Scenario = {
  id: "s11", revision: 6, campagne: CAMPAGNE, mission: 11, ile: "plaine_3",
  titre: "La récolte du duc",
  tuile: "Un camp de brigands vole le grain que le duc attend.",
  recit: "La lettre du duc porte le sceau de messire Aymeric, et rien n'explique pourquoi. Elle vous envoie remplir ses greniers, mais un camp de brigands s'est installé sur la lande.",
  fin_texte: "Le seigle du grenier fermé part le premier, avant votre blé. L'intendant du duc note chaque sac, et une seule destination : Corvaux.",
  depart: { or: 50, bois: 25, nourriture: 22, population: 14, argile: 5 },
  age_depart: 2, base_depart: { maisons: 2, depot_nourriture: 1 }, recherches_depart: ["elevage1"], peur_depart: 20, influence_depart: { a: 35, m: 25, c: 25 },
  defaites: ["citadelle", "famine_totale", "peur", "faction"],
  saisons: { mode: "normal", debut_jour: 108 },
  carte: citadelle("plaine_3", 10),
  regions_visibles: [10, 0, 1, 2, 9, 11, 8, 19, 21, CAMP],
  regions_fermees: [4, 5, 6, 7, 14, 15, 16, 17, 18, 26, 27, 28, 29, 30, 31, 32, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47],
  fermees_jusqu_a: [{ regions: [RIVE, PONT], objectif: "piege_pont", montre: true }, { regions: EST, objectif: "piste_camp" }],
  lieux: [{ id: "grenier_nord", nom: "Grenier du duc", region: GRENIER }],
  cases_depart: [{ region: 2, niveau: 1 }, { region: 1 }, { region: 9 }, { region: 0, niveau: 1 }],
  // D425 (Thomas, 31/12 : « assez sans intérêt », puis « Ok » au camp et aux affamés) : ce chapitre n'a que des brigands,
  // venus d'un camp visible dès le départ ; chaque vol réussi le fait grossir, et les choix aussi (D426)
  paix_jours: 90, bandes_max: [[0, 0]], surprises_max: 0,
  // D431, D432 : 4 crânes au départ (pillards), trop pour une Milice ; chaque raid chassé en retire un (2 au moins), chaque vol
  // réussi en rend un. C'est donc l'objectif « Reprendre le grain volé » qui ouvre l'assaut. Les raids ont 2 crânes au plus.
  camps: [{ id: "affames", region: CAMP, force: 4, force_min: 2, force_max: 4, raid_moins: 2, premier_raid: 25, raids_jours: 35 },
    // D441 : le camp du chef, caché à l'est, dans une région tirée ; familles chassées du grenier = un crâne de plus. Au premier
    // assaut, deux bandes en sortent vers nos champs : finir l'assaut, ou rentrer les défendre.
    // D444 : le camp pris, le chef s'échappe avec une dernière bande vers nos champs ; un raid réussi ne le renforce plus au-delà
    // de sa force de départ (une partie sur neuf finissait étouffée par les raids)
    { id: "chef", des: "piste_camp", region: 25, regions: [37, 48], force: 3, force_min: 2, force_max: 3, raid_moins: 2, premier_raid: 40, raids_jours: 45, force_si: { evenement: "c2_grenier_interdit", options: [0], plus: 1 }, assaut: { bandes: 2, cranes: 2 }, derniere: 3 },
  ],
  attaques: [
    { id: "garde_pont", quand: "objectif", objectif: "piege_pont", delai_jours: 0, famille: "brigands", cranes: 3, cranes_tard: 2, tuile: PONT, but: "garder", prioritaire: true },
    // D444 : la piste a un prix. Le chef apprend qu'on le cherche, et envoie une bande piller derrière les éclaireurs
    { id: "piste_pillards", quand: "objectif", objectif: "piste_camp", delai_jours: 3, famille: "brigands", cranes: 2, tuile: 36, but: "case_ressource", prioritaire: true },
  ] as Scenario["attaques"],
  recherches_bloquees: { ids: ["age4"] },
  cadence: { corps_max: 1 },
  objectifs: [
    // D432, D441 : le Moulin et le choix d'origine réunis, deux travaux sur trois. D444 : il ouvre le chapitre, sinon le
    // Moulin ou la Réserve, achetés trop tôt, le remplissaient avant qu'il s'affiche
    { id: "choix_duc", texte: "Mener deux travaux sur trois : Moulin, Réserve II ou Armement", categorie: "eco", action_attendue: "construction", mesure: { type: "au_choix", but: 2, voies: [
      { texte: "Moulin", mesure: { type: "recherche", id: "moulin1" } },
      { texte: "Réserve II", mesure: { type: "batiment", id: "depot_nourriture", niveau: 2 } },
      { texte: "Armement", mesure: { type: "recherche", id: "armes1" } },
    ] } },
    { id: "raid_duc", texte: "Reprendre le grain volé avant qu'il arrive au camp", categorie: "mil", mesure: { type: "raids_chasses", but: 1, camp: "affames" }, action_attendue: "combat" },
    { id: "camp_lande", texte: "Vider le camp des brigands sur la lande", categorie: "mil", mesure: { type: "camp_vide", camp: "affames" }, action_attendue: "combat" },
    { id: "piege_pont", texte: "Attirer la bande du pont de votre côté, puis la battre", categorie: "mil", mesure: { type: "piege", attaque: "garde_pont", region: PONT, depuis: RIVE }, action_attendue: "combat" },
    { id: "piste_camp", texte: "Suivre la piste du grain volé jusqu'au camp du chef", categorie: "ter", mesure: { type: "piste", camp: "chef", regions: EST }, action_attendue: "exploration" },
  ],
  objectif_final: "Vider le camp du chef des brigands",
  objectif_final_mesure: { type: "camp_vide", camp: "chef" },
  objectif_final_action: "combat",
  evenements_cles: [
    { id: "c2_brigands_grain", objectif: "choix_duc", moment: "debut", delai_jours: 14 },
    { id: "c2_grenier_interdit", objectif: "raid_duc", moment: "debut", delai_jours: 5, obligatoire_avant: "camp_lande" },
    { id: "c2_nuit_moisson", objectif: "raid_duc", moment: "debut", delai_jours: 22 },
    { id: "c2_part_duc", objectif: "piege_pont", moment: "debut", delai_jours: 12, obligatoire_avant: "_fin" },
    // les familles chassées jettent une pierre ; la femme du camp vient toujours parler avant l'assaut (D441 : vue une fois sur cinq avant)
    { id: "c2_camp_pierre", objectif: "raid_duc", moment: "debut", delai_jours: 30, si_camp: "affames", si_choix: { evenement: "c2_grenier_interdit", options: [0] } },
    { id: "c2_camp_parole", objectif: "raid_duc", moment: "fin", delai_jours: 1, obligatoire_avant: "camp_lande" },
    { id: "c2_sacs_vides", objectif: "camp_lande", moment: "fin", delai_jours: 2, obligatoire_avant: "piege_pont" },
  ],
  evenements: [
    {
      id: "c2_grenier_interdit", t: "Le grenier interdit", th: "peuple", ty: "K", gravure: "obj_cles",
      tx: "Trente familles affamées attendent devant un grenier du duc, plein de seigle. L'intendant du duc interdit de l'ouvrir et refuse de dire pourquoi.",
      o: [
        ["Faire chasser les familles du grenier", {}, {"m": 1, "p": 1}, {"retour": {"jours": [10, 15], "ecran": true, "texte": "Vous avez fait chasser les familles du grenier. Une vieille femme est morte sur la route, et les autres ont rejoint le camp des brigands.", "camp": 1}}],
        ["Nourrir les familles avec votre réserve", {"nou": 12}, {}, {"gain": {"pop": 2}, "retour": {"jours": [15, 25], "ecran": true, "texte": "Vous avez nourri les familles, et deux hommes travaillent maintenant pour vous. Au camp des brigands, on a appris que vous donniez du pain.", "camp": -1}}],
        ["Forcer la porte du grenier", {}, {}, {"mystere": {"jours": [2, 4], "issues": [{"effets": {"a": 2}, "gain": {"nou": 10}, "texte": "Vous avez forcé la porte du grenier, et les familles ont mangé. L'intendant du duc a envoyé votre nom à la cour."}, {"effets": {"p": 1}, "morts": 1, "texte": "Vous avez forcé la porte du grenier. Les gardes du duc se sont défendus, et un de vos hommes est mort."}]}}],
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
      tx: "Des brigands quittent le camp de la lande avec des charrettes vides. Votre grain renforce leur camp, et chaque bande chassée l'affaiblit.",
      o: [
        ["Défendre la réserve et les champs", {}, {}],
      ],
    },
    {
      id: "c2_camp_parole", t: "La femme du camp", th: "peuple", ty: "K", gravure: "peu_paysanne",
      tx: "Une femme du camp vient vous parler, les mains vides. Ses voleurs sont des familles chassées des greniers du duc, et elles demandent à entrer chez vous.",
      o: [
        ["Ouvrir vos portes aux familles", {"nou": 20}, {"a": 2}, {"gain": {"pop": 4}, "retour": {"jours": [1, 1], "ecran": true, "texte": "Les familles du camp sont entrées chez vous avant la nuit. Une dernière bande a refusé de rendre ses fourches, et elle arrive.", "camp": "rend"}}],
        ["Renvoyer la femme et préparer l'assaut", {}, {"m": 1, "p": 1}, {"retour": {"jours": [5, 8], "ecran": true, "texte": "Vous avez renvoyé la femme au camp. Elle a compté vos soldats en partant."}}],
        ["Exiger d'abord le grain volé", {}, {}, {"mystere": {"jours": [3, 6], "issues": [{"effets": {}, "gain": {"nou": 12}, "camp": -1, "texte": "Les familles ont rendu une partie du grain volé. Plusieurs hommes ont quitté le camp plutôt que de voir ça."}, {"effets": {"p": 1}, "camp": 1, "texte": "Le camp a gardé le grain et relevé sa palissade. La femme n'est jamais revenue vous parler."}]}}],
      ],
    },
    {
      // D441 : le camp de la lande est vide, et le grain n'y est pas : la seconde moitié du chapitre
      id: "c2_sacs_vides", t: "Les sacs vides", th: "peuple", ty: "K", gravure: "obj_grain",
      tx: "Il n'y a plus un grain au camp de la lande, seulement vos sacs vides. Une vieille femme a vu les charrettes passer le pont de l'est.",
      o: [
        ["Payer la vieille femme pour tout savoir", { or: 8 }, {}, { retour: { jours: [4, 7], ecran: true, texte: "La vieille femme a parlé. Le chef des brigands porte le manteau d'un intendant du duc, et personne au camp n'a jamais mangé votre grain." } }],
        ["Donner du pain à la vieille femme", { nou: 6 }, { p: -1 }, { retour: { jours: [4, 7], texte: "Vous avez nourri la vieille femme. Elle a raconté partout que votre pain valait mieux que celui du duc." } }],
        ["Menacer la vieille femme", {}, { m: 1, p: 1 }, { retour: { jours: [4, 7], ecran: true, texte: "Vous avez menacé la vieille femme, et elle s'est tue. On l'a retrouvée au matin sur la route de l'est, morte de froid." } }],
      ],
    },
    {
      id: "c2_camp_pierre", t: "La pierre dans la cour", th: "peuple", ty: "K", gravure: "peu_sanslogis",
      tx: "Quelqu'un jette dans votre cour une pierre enveloppée dans un sac du duc. Les familles que vous avez chassées vivent maintenant au camp, et elles veulent du grain.",
      o: [
        ["Laisser du grain au bord de la lande", {"nou": 20}, {"a": 1}, {"retour": {"jours": [5, 8], "ecran": true, "texte": "Vous avez laissé des sacs au bord de la lande. Au matin, les sacs avaient disparu, et une partie du camp aussi.", "camp": -1}}],
        ["Doubler la garde sur les murs", {}, {"m": 1, "p": 1}, {"retour": {"jours": [5, 8], "ecran": true, "texte": "Vos gens ont gardé les murs toute la nuit. Personne n'est venu, et personne n'a dormi."}}],
        ["Brûler leurs tentes pendant la nuit", {}, {}, {"envoi": {"region": 21, "jours": 2}, "mystere": {"jours": [8, 11], "issues": [{"effets": {"p": 1}, "camp": -1, "texte": "Vos soldats ont brûlé la moitié des tentes. Le lendemain, des enfants dormaient dans la cendre."}, {"effets": {"m": 1}, "morts": 1, "texte": "Les guetteurs du camp ont vu vos torches de loin. Un de vos hommes n'est pas rentré."}]}}],
      ],
    },
  ],
  devoilement: [...TOUT_OUVERT],
};
