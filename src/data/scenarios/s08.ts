/** Campagne 2, chapitre 3, « Le jour des rechutes » (D233). Textes : narration/c2/c2_ch3.json (fil NARRATION). */
import type { Scenario } from "./s01";
import { CAMPAGNE, TOUT_OUVERT, citadelle, fiche } from "./c2";
import PLAINE from "../../../art/export/iles/plaine_3/chapitre.json";

const VILLAGES = [17, 21];

export const S08: Scenario = {
  id: "s08", revision: 5, campagne: CAMPAGNE, mission: 8, ile: "plaine_3",
  titre: "Le jour des rechutes",
  tuile: "Cueillez la racine dans la plaine et empêchez les malades de retomber.",
  recit: "Des hommes payés ont vidé les landes de la vallée avant vous. La guérisseuse Hersende vous emmène dans la plaine voisine, où deux landes sont intactes et où le duc garde ses greniers.",
  fin_texte: "Trois villages qui ne se parlent pas ont rechuté le même jour. Un mal passe d'un voisin à l'autre : comment celui-ci a-t-il pu frapper partout à la fois ?",
  depart: { or: 55, bois: 26, nourriture: 45, population: 16, argile: 0 },
  age_depart: 2, base_depart: { maisons: 2, depot_nourriture: 1 }, recherches_depart: ["herboristerie1", "argiliere1"], peur_depart: 25, influence_depart: { a: 35, m: 30, c: 30 },
  defaites: ["citadelle", "famine_totale", "peur", "faction"],
  saisons: { mode: "normal", debut_jour: 257 },
  carte: citadelle("plaine_3", 30),
  regions_visibles: [30, 19, 31, 18, 20, 32, 17],
  regions_fermees: PLAINE.regions_fermees,
  cases_depart: [{ region: 31, niveau: 1 }, { region: 18, niveau: 1 }, { region: 28, niveau: 1 }],
  // D321 (AUDIT, 30/12) : un joueur lent perdait ses terres avant d'avoir une escouade
  paix_jours: 90, contact_jours: 60, bandes_max: [[0, 2], [6, 3]], plafond_cranes: [[0, 1], [5, 2], [10, 3]], surprises_max: 2, foyers: [10, 43],
  recherches_bloquees: { ids: ["age4"] },
  maladie: {
    infectees: VILLAGES.map((region) => ({ region })), landes: [16, 33], remedes: 3,
    villages: VILLAGES.map((region) => ({ region, remedes: 3, habitants: 2, brulable: false })),
    recolte_lente: true, rythme: { mort: 105, contagion: 120, max: 3 }, apparitions: { premier: 100, tousLes: [80, 110], max: 2 },
  },
  objectifs: [
    { id: "villages", texte: "Soigner les deux villages de la plaine", categorie: "eco", mesure: { type: "soigner_villages", regions: VILLAGES }, action_attendue: "construction" },
    // D319 (Thomas, 30/12) : un objectif d'économie par chapitre, « parce que sinon, on n'y pense pas forcément »
    { id: "champs", texte: "Bâtir quatre Champs de blé dans la plaine", categorie: "eco", mesure: { type: "construit", id: "champs", but: 4 }, action_attendue: "construction" },
    { id: "cueillettes", texte: "Bâtir deux Herboristeries dans la plaine", categorie: "ter", mesure: { type: "cueillettes", but: 2 }, action_attendue: "construction" },
    { id: "age3", texte: "Atteindre l'Âge III", categorie: "eco", mesure: { type: "age", but: 3 }, action_attendue: "construction" },
  ],
  objectif_final: "Soigner les trois régions retombées malades",
  objectif_final_mesure: { type: "soigner_rechutes", but: 3 },
  objectif_final_action: "construction",
  attaques: [
    { id: "marche_plaine", quand: "objectif", objectif: "villages", delai_jours: 50, famille: "morts", cranes: 2, tuile: 43, but: "territoire" },
    { id: "lande_est", quand: "objectif", objectif: "age3", delai_jours: 25, famille: "morts", cranes: 2, tuile: 33, but: "case_ressource" },
    { id: "nuit_rechutes", quand: "apres_evenement", evenement: "c2_rechutes", delai_jours: 15, famille: "morts", cranes: 3, tuile: 16, but: "citadelle" },
  ],
  evenements_cles: [
    { id: "c2_greniers", mois: 1 },
    { id: "c2_bonne_dose", objectif: "villages", moment: "debut", delai_jours: 35 },
    { id: "c2_sacs", objectif: "villages", moment: "debut", delai_jours: 75 },
    { id: "c2_rechutes", objectif: "age3", moment: "fin", obligatoire_avant: "_fin" },
    { id: "c2_deuxieme_flacon", objectif: "_fin", moment: "debut", delai_jours: 15 },
  ],
  evenements: [
    {
      id: "c2_greniers", t: "Les greniers du duc", th: "nob", ty: "K", gravure: "bat_donjon",
      tx: "Deux greniers du duc dominent la plaine, pleins et gardés jour et nuit. Les gardes n'ouvrent à personne et disent que ce grain est pour vous.",
      o: [["Continuer vers les villages", {}, {}]],
    },
    {
      id: "c2_bonne_dose", t: "La bonne dose", th: "peuple", ty: "K", gravure: "obj_balance",
      tx: "La guérisseuse Hersende ignore à quelle dose la racine endort pour toujours. Un condamné propose d'essayer la plus forte contre sa grâce.",
      o: [
        ["Accepter sans dire le risque", {}, { c: 1 }, { maladie: { remedes: 3 }, retour: { jours: [2, 4], avec_morts: true, ecran: true, texte: "Vous n'avez pas dit le risque au condamné. Il a survécu et il est libre, mais il ne reconnaît plus sa femme." } }],
        ["Essayer d'abord sur des bêtes", { nou: 8 }, {}, { maladie: { remedes: 1 }, retour: { jours: [15, 25], texte: "La guérisseuse Hersende a essayé les doses sur six moutons. Elle connaît maintenant la bonne, et aucun malade n'en a souffert." } }],
        ["Laisser la guérisseuse doser au jugé", {}, {}, { mystere: { jours: [1, 3], issues: [
          { effets: { p: 1 }, morts: 2, texte: "La guérisseuse Hersende a dosé au jugé. Deux malades se sont endormis et ne se sont pas réveillés." },
          { maladie: { remedes: 1 }, texte: "La guérisseuse Hersende a dosé au jugé, et tous les malades se sont réveillés. Elle dit qu'elle n'osera pas recommencer." },
        ] } }],
      ],
    },
    {
      id: "c2_sacs", t: "La charrette renversée", th: "peuple", ty: "K", gravure: "obj_coffre",
      tx: "Une charrette du duc s'est renversée devant votre porte, et son conducteur est parti chercher de l'aide. Les sacs ouverts sont pleins de seigle foncé.",
      o: [
        ["Rentrer les sacs avant son retour", {}, {}, { gain: { nou: 18 }, retour: { jours: [30, 35], ecran: true, texte: "Vous avez rentré les sacs du duc et fait du pain. Un mois plus tard, ceux qui en ont mangé ont les mains brûlées.", maladie: { infecter: 1 } } }],
        ["Aider à relever la charrette", { bois: 6 }, { a: -1 }, { retour: { jours: [20, 30], texte: "Vos gens ont relevé la charrette. Le conducteur les a remerciés, puis il a livré ses sacs aux villages de la plaine." } }],
        ["Laisser les sacs sur la route", {}, { a: 1 }, { mystere: { jours: [4, 8], issues: [
          { effets: { a: 1, p: 1 }, texte: "Vous avez laissé les sacs sur la route. Les corbeaux les ont vidés, et on en trouve maintenant de morts le long du fossé." },
          { effets: { a: 1 }, maladie: { infecter: 1 }, texte: "Vous avez laissé les sacs sur la route. Des familles affamées les ont emportés la nuit, et leur région est tombée malade." },
        ] } }],
      ],
    },
    {
      id: "c2_rechutes", t: "Le jour des rechutes", th: "peuple", ty: "K", gravure: "lie_cimetiere",
      tx: "Ce matin, tous les malades que vous aviez soignés sont retombés. La guérisseuse Hersende comprend que la racine endort le mal sans le guérir.",
      o: [["Reprendre les soins", {}, { p: 1 }, { maladie: { rechute: { duree: 60, regions: 3 } } }]],
    },
    {
      id: "c2_deuxieme_flacon", t: "Le deuxième flacon", th: "peuple", ty: "K", gravure: "obj_sablier",
      tx: "Les remèdes manquent. Trois carriers qui rechutent réclament les derniers, et trois enfants du village voisin n'en ont jamais reçu.",
      o: [
        ["Soigner les trois carriers", {}, { p: 1 }, { gain: { pie: 6 }, morts: 1, retour: { jours: [5, 10], avec_morts: true, ecran: true, texte: "Vous avez soigné les trois carriers, et ils ont repris le travail. Un des trois enfants est mort, et sa mère a quitté la plaine." } }],
        ["Payer une cueillette de nuit", { or: 8 }, {}, { mystere: { jours: [1, 1], issues: [
          { maladie: { remedes: 2 }, texte: "Vos cueilleurs ont travaillé toute la nuit à la torche. Les carriers et les enfants ont eu leur remède, et il en reste deux." },
          { effets: { p: 1 }, maladie: { reveil: 23 }, texte: "Vos cueilleurs ont travaillé toute la nuit à la torche. Les malades ont eu leur remède, mais la lumière a réveillé des squelettes dans la lande." },
        ] } }],
        ["Tirer les noms au sort", {}, { p: 1 }, { morts: 2, retour: { jours: [5, 10], texte: "Vous avez tiré les noms au sort. Un enfant et un carrier sont morts, et leurs familles disent que vous avez triché." } }],
      ],
    },
  ],
  devoilement: [
    ...TOUT_OUVERT,
    fiche("remede_court", "Le remède ne dure pas", "Un remède protège maintenant une région pendant deux mois : un sablier vert-jaune y montre le temps qui reste. Ensuite, la région peut retomber malade.", { evenement: "c2_rechutes" }, "obj_sablier"),
  ],
};
