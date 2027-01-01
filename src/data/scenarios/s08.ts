/** Campagne 2, chapitre 3, « Le jour des rechutes » (D233). Textes : narration/c2/c2_ch3.json (fil NARRATION). */
import type { Scenario } from "./s01";
import { CAMPAGNE, TOUT_OUVERT, citadelle, fiche } from "./c2";
import PLAINE from "../../../art/export/iles/plaine_3/chapitre.json";

const VILLAGES = [17, 21];

type Mesure = Scenario["objectifs"][number]["mesure"];

export const S08: Scenario = {
  id: "s08", revision: 10, campagne: CAMPAGNE, mission: 8, ile: "plaine_3",
  titre: "Le jour des rechutes",
  tuile: "Cueillez la racine dans la plaine et empêchez les malades de retomber.",
  recit: "Des hommes payés ont vidé les landes de la vallée avant vous. La guérisseuse Hersende vous ramène dans la plaine du duc, où deux landes sont intactes.",
  fin_texte: "Trois villages qui ne se parlent pas ont rechuté le même jour. Un mal passe d'un voisin à l'autre : comment celui-ci a-t-il pu frapper partout à la fois ?",
  depart: { or: 55, bois: 40, nourriture: 45, population: 16, argile: 0, pierre: 10 },
  age_depart: 3, base_depart: { maisons: 2, depot_nourriture: 1, depot_bois: 1, depot_pierre: 1 }, recherches_depart: ["herboristerie1", "argiliere1"], peur_depart: 25, influence_depart: { a: 35, m: 30, c: 30 },
  defaites: ["citadelle", "famine_totale", "peur", "faction"],
  saisons: { mode: "normal", debut_jour: 257 },
  carte: citadelle("plaine_3", 30),
  regions_visibles: [30, 19, 31, 18, 20, 32, 17],
  regions_fermees: PLAINE.regions_fermees,
  cases_depart: [{ region: 31, niveau: 1 }, { region: 18, niveau: 2 }, { region: 28, niveau: 1 }],
  // D321 (AUDIT, 30/12) : un joueur lent perdait ses terres avant d'avoir une escouade
  paix_jours: 90, contact_jours: 60, bandes_max: [[0, 2], [6, 3]], plafond_cranes: [[0, 1], [5, 2], [10, 3]], surprises_max: 2, foyers: [10, 43],
  recherches_bloquees: { ids: ["age5"] },
  maladie: {
    infectees: VILLAGES.map((region) => ({ region })), landes: [16, 33], remedes: 3,
    villages: VILLAGES.map((region) => ({ region, remedes: 2, habitants: 2, brulable: false })),
    rythme: { mort: 105, contagion: 120, max: 3 }, apparitions: { premier: 100, tousLes: [80, 110], max: 2 },
  },
  objectifs: [
    { id: "villages", texte: "Soigner les deux villages de la plaine", categorie: "eco", mesure: { type: "soigner_villages", regions: VILLAGES }, action_attendue: "construction" },
    { id: "cueillettes", texte: "Bâtir deux Herboristeries dans la plaine", categorie: "ter", mesure: { type: "cueillettes", but: 2 }, action_attendue: "construction" },
    // D354 (Thomas, 30/12) : améliorer plutôt que s'étendre ; l'Âge III est déjà atteint au chapitre précédent
    { id: "champs2", texte: "Rechercher les Champs de blé II", categorie: "eco", mesure: { type: "recherche", id: "champs2" }, action_attendue: "construction" },
    // D441 (Thomas, 1/1, « Oui, les deux ») : les hommes payés du récit reviennent, puis les remèdes ne suffisent plus pour tous
    { id: "garder", texte: "Garder les deux Herboristeries la même nuit", categorie: "mil", mesure: { type: "garder_landes", attaques: ["racine_ouest", "racine_est"] }, action_attendue: "combat" },
    { id: "racine", texte: "Reprendre deux sacs de racine avant que les voleurs quittent la plaine", categorie: "mil", mesure: { type: "reprendre_racine", but: 2, departs: [33, 16], sorties: [2, 40] }, action_attendue: "combat" },
    // D441 (Thomas, 1/1, « Oui, les deux idées ») : quatre bandes en vue, deux seulement existent (un départ par groupe)
    { id: "visions", texte: "Battre les deux vraies bandes parmi celles que voient vos guetteurs", categorie: "mil", mesure: { type: "visions", but: 2, vraies: [[9, 1, 8], [42, 41]], visions: [[{ region: 10, vers: 21 }, { region: 10, vers: 22 }, { region: 8, vers: 18 }], [{ region: 43, vers: 32 }, { region: 40, vers: 29 }]] }, action_attendue: "combat" },
    // D441 (Thomas, 1/1, « Oui, toute la suite ») : deux vagues de trois régions au lieu d'une de six, et deux ponts entre elles
    { id: "sauver", texte: "Sauver deux des régions retombées malades", categorie: "eco", mesure: { type: "soigner_rechutes", but: 2 }, action_attendue: "construction" },
    // D441 (Thomas, 1/1, « Oui, les deux idées ») : ils s'éloignent des soldats ; les placer derrière eux, jamais devant
    { id: "marche", texte: "Guider les malades jusqu'à l'Herboristerie de l'est, sans combat", categorie: "mil", mesure: { type: "marche", depart: 17, vers: 33, evite: [9, 16, 35, 41, 42] }, action_attendue: "combat" },
    // D465 (Thomas, 1/1, « Oui, les deux chapitres ») : l'Âge IV, puis un village entier à installer ailleurs
    { id: "age4", texte: "Atteindre l'Âge IV", categorie: "eco", mesure: { type: "age", but: 4 }, action_attendue: "construction" },
    { id: "deplacer", texte: "Installer le village ailleurs et le garder trente jours", categorie: "mil", mesure: { type: "deplacer", villages: VILLAGES } as Mesure, action_attendue: "combat" },
    { id: "ponts", texte: "Tenir le pont du nord et le pont du sud", categorie: "mil", mesure: { type: "tenir_ponts", ponts: [{ region: 19, dehors: 9 }, { region: 31, dehors: 42 }] }, action_attendue: "combat" },
    { id: "sauver2", texte: "Sauver encore deux régions de la seconde vague", categorie: "eco", mesure: { type: "soigner_rechutes", but: 2, vague: 2 }, action_attendue: "construction" },
  ],
  // D441 (Thomas, 1/1, « Ok ») : les régions laissées de côté redeviennent un danger
  objectif_final: "Tenir la nuit des morts",
  objectif_final_mesure: { type: "nuit_morts", regions: [16, 33] },
  objectif_final_action: "combat",
  attaques: [
    { id: "marche_plaine", quand: "objectif", objectif: "villages", delai_jours: 50, famille: "morts", cranes: 2, tuile: 43, but: "territoire" },
    { id: "lande_est", quand: "objectif", objectif: "champs2", delai_jours: 25, famille: "morts", cranes: 2, tuile: 33, but: "case_ressource" },
    { id: "nuit_rechutes", quand: "apres_evenement", evenement: "c2_rechutes", delai_jours: 15, famille: "morts", cranes: 3, tuile: 16, but: "citadelle" },
    // elle vise les champs pendant que les escouades sont aux ponts : il faut en rappeler une, ou laisser faire
    { id: "pont_champs", quand: "objectif", objectif: "ponts", delai_jours: 12, famille: "morts", cranes: 2, tuile: 33, but: "case_ressource" },
    { id: "racine_ouest", quand: "objectif", objectif: "garder", delai_jours: 6, famille: "brigands", cranes: 2, tuile: 40, vise: 16, sortie: 40, but: "racine", prioritaire: true },
    { id: "racine_est", quand: "objectif", objectif: "garder", delai_jours: 6, famille: "brigands", cranes: 2, tuile: 43, vise: 33, sortie: 2, but: "racine", prioritaire: true },
  ] as Scenario["attaques"],
  evenements_cles: [
    { id: "c2_greniers", mois: 1 },
    { id: "c2_bonne_dose", objectif: "villages", moment: "debut", delai_jours: 35 },
    { id: "c2_sacs", objectif: "villages", moment: "debut", delai_jours: 75 },
    { id: "c2_rechutes", objectif: "visions", moment: "fin", obligatoire_avant: "sauver" },
    { id: "c2_village_vide", objectif: "deplacer", moment: "fin", obligatoire_avant: "sauver2" },
    { id: "c2_rechutes2", objectif: "ponts", moment: "fin", obligatoire_avant: "sauver2" },
    // avant la nuit des morts : brûler ou enterrer les corps retire une bande
    { id: "c2_mort_grange", objectif: "sauver2", moment: "debut", delai_jours: 12, obligatoire_avant: "_fin" },
  ],
  evenements: [
    {
      // l'indice est là, et personne ne le dit : ceux qui sont partis ne retombent pas
      id: "c2_village_vide", t: "Le village vide", th: "peuple", ty: "K", gravure: "bat_maisons",
      tx: "La guérisseuse Hersende a compté les familles du village déplacé : personne n'est retombé malade. Elles demandent à retourner chercher ce qu'elles ont laissé là-bas.",
      o: [
        ["Les laisser y retourner", {}, { p: -1 }, { retour: { jours: [12, 18], ecran: true, maladie: { infecter: 1 }, texte: "Vous avez laissé les familles retourner à l'ancien village. Elles ont rapporté leurs coffres et leurs jarres, et l'une d'elles est retombée malade." } }],
        ["Leur donner de quoi recommencer", { bois: 12, nou: 8 }, { c: 1 }, { retour: { jours: [12, 18], texte: "Vous avez donné du bois et du pain frais aux familles du village. Trois semaines plus tard, personne n'y est malade, et Hersende ne sait pas pourquoi." } }],
        ["Brûler l'ancien village", {}, { p: 1, c: -1 }, { retour: { jours: [12, 18], texte: "Vous avez brûlé l'ancien village. Les familles ont regardé leurs maisons tomber, et personne n'est retombé malade." } }],
      ],
    },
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
      tx: "Ce matin, dans plusieurs régions, des malades déjà soignés sont retombés. La guérisseuse Hersende leur a tout donné, puis elle a compris que la racine endort le mal sans le guérir.",
      o: [["Reprendre les soins", {}, { p: 1 }, { maladie: { remedes: -8, rechute: { duree: 60, regions: 3, mort: 100 } } }]],
    },
    {
      id: "c2_rechutes2", t: "La seconde vague", th: "peuple", ty: "K", gravure: "lie_cimetiere",
      tx: "Le mal revient dans plusieurs régions. La guérisseuse Hersende n'a plus assez de racine pour des doses entières, et les familles attendent déjà devant sa porte.",
      o: [
        ["Couper chaque dose en deux", {}, {}, { maladie: { remedes: 2, rechute: { duree: 40, regions: 3, mort: 100 } }, retour: { jours: [20, 30], avec_morts: true, ecran: true, morts: 1, texte: "Vous avez coupé les doses en deux, et plus de familles ont été servies. Une vieille femme n'a pas survécu à la moitié de la sienne." } }],
        ["Servir d'abord ceux qui travaillent", {}, { p: 2, m: 1 }, { gain: { nou: 12 }, maladie: { rechute: { duree: 60, regions: 3, mort: 100 } }, retour: { jours: [20, 30], texte: "Vous avez servi d'abord ceux qui travaillent, et les champs sont semés. Les familles des vieux malades ne vous saluent plus." } }],
        ["Acheter de la racine aux marchands", { or: 10 }, {}, { maladie: { remedes: 2, rechute: { duree: 60, regions: 3, mort: 100 } } }],
      ],
    },
    {
      // D419 (Thomas, 31/12) : chaque choix fait monter une faction
      id: "c2_mort_grange", t: "Le mort dans la grange", th: "foi", ty: "K", gravure: "cle_temple",
      tx: "Le prêtre Odon refuse d'enterrer les morts du mal au cimetière. Depuis six jours, une veuve garde le corps de son mari dans sa grange.",
      o: [
        ["Brûler le corps pendant que la veuve dort", {}, { c: 2, p: -1 }, { retour: { jours: [15, 25], ecran: true, texte: "Vos hommes ont brûlé le corps pendant la nuit. La veuve porte encore un repas à la grange chaque soir." } }],
        ["Payer une tombe hors du cimetière", { or: 7 }, { c: 1 }, { retour: { jours: [20, 30], texte: "Le mari de la veuve a sa tombe au bord du champ. Le prêtre Odon est venu prier, mais de l'autre côté de la route." } }],
        ["Laisser le capitaine Gautier forcer le cimetière", {}, { m: 3 }, { retour: { jours: [20, 30], texte: "Le capitaine Gautier a forcé la grille, et le mari est enterré. Ses soldats gardent maintenant la clé et font payer l'entrée." } }],
      ],
    },
  ],
  devoilement: [
    ...TOUT_OUVERT,
    fiche("visions", "Les visions", "Le mal fait voir à vos guetteurs des bandes qui n'existent pas. Une vraie bande passe toujours par un pont. Une vision traverse le fleuve, et elle disparaît dès qu'une escouade l'atteint.", { objectif: "visions", moment: "debut" }, "evt_guetteur"),
    fiche("marche", "La marche des malades", "Les malades d'un village sont partis en dansant et ne peuvent plus s'arrêter. Ils s'éloignent de vos soldats : placez une escouade dans une région voisine, et ils partent de l'autre côté. Là où ils restent longtemps, la région tombe malade.", { objectif: "marche", moment: "debut" }, "peu_sanslogis"),
    fiche("remede_court", "Le remède ne dure pas", "Un remède protège maintenant une région pendant deux mois : un sablier vert-jaune y montre le temps qui reste. Ensuite, la région peut retomber malade.", { evenement: "c2_rechutes" }, "obj_sablier"),
  ],
};
