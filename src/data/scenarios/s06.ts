/** Campagne 2, chapitre 1, « Le dernier village » (D233). Textes : narration/c2/c2_ch1.json (fil NARRATION). */
import type { Scenario } from "./s01";
import { CAMPAGNE, TOUT_OUVERT, citadelle, fiche } from "./c2";

const CORVAUX = 14;
/** Où le premier malade peut se cacher, et ce que les témoins en savent. */
const CACHETTES = [
  { region: 31, indices: ["Il voit un lac", "Il dort dans l'herbe", "Il voit un pont"] },
  { region: 19, indices: ["Il voit un lac", "Il dort sur une terre en friche", "Il entend le fleuve"] },
  { region: 7, indices: ["Il voit un lac", "Il dort dans l'herbe", "Il voit la lande maudite"] },
];
/** Corvaux soigné : le village est à vous, et les morts marchent dessus par deux côtés. */
const DEFENDRE = { texte: "Défendre Corvaux et la citadelle contre les squelettes", mesure: { type: "attaque_detruite", attaques: ["corvaux_1", "corvaux_2", "corvaux_3", "corvaux_4"] }, action: "combat" };

export const S06: Scenario = {
  id: "s06", revision: 8, campagne: CAMPAGNE, mission: 6, ile: "ardents_1",
  titre: "Le dernier village",
  tuile: "Arrêtez le mal des ardents avant qu'il ne vide la vallée de Corvaux.",
  recit: "Vos charrettes de seigle vous ont précédé dans la vallée de Corvaux, où la récolte a manqué. Le duc vous y envoie à votre tour, et personne ne sort du village pour vous accueillir.",
  fin_texte: "Le garde de Corvaux tient un registre : en un an, aucun voyageur n'est entré, seulement des charrettes de grain. Alors, qui a apporté le mal ?",
  depart: { or: 45, bois: 25, nourriture: 20, population: 14, argile: 0 },
  age_depart: 2, base_depart: { maisons: 2 }, recherches_depart: ["elevage1"], peur_depart: 20, influence_depart: { a: 30, m: 25, c: 30 },
  defaites: ["citadelle", "famine_totale", "peur", "faction"],
  saisons: { mode: "normal", debut_jour: 108 },
  carte: citadelle("ardents_1", 22),
  regions_visibles: [22, 9, 21, 24, 12, 14],
  lieux: [{ id: "corvaux", nom: "Corvaux", region: CORVAUX }],
  cases_depart: [{ region: 21, niveau: 1 }, { region: 24, niveau: 1 }],
  // plus dur que la campagne 1 : trois mois de paix au lieu d'un an, plus de bandes à la fois
  paix_jours: 90, contact_jours: 55, bandes_max: [[0, 2], [3, 3]], plafond_cranes: [[0, 1], [3, 2]], surprises_max: 1, foyers: [33, 3],
  // D338 (Thomas, 30/12) : l'Âge III est accessible dès ce chapitre
  recherches_bloquees: { ids: ["age4"] },
  // D321 : chapitre d'introduction, pas de fiche sur les morts : elle s'ouvrait le même jour que « La mandragore »
  cadence: { corps_max: 0 },
  maladie: {
    // D306, D312 (Thomas, 30/12) : une seule région infectée, Corvaux, une seule lande à mandragore ; le mal ne bouge pas encore
    infectees: [{ region: CORVAUX }], landes: [8], villages: [{ region: CORVAUX, remedes: 2, habitants: 3, barriere: true }], rythme: { mort: 0, contagion: 0 },
  },
  objectifs: [
    { id: "terres", texte: "Tenir cinq régions", categorie: "ter", mesure: { type: "regions", but: 5 }, action_attendue: "construction" },
    // D316 (Thomas, 30/12 : « le premier scénario doit vraiment être sur l'introduction des nouvelles mécaniques ») : une à la
    // fois, la recherche, l'Herboristerie, les remèdes, les Maisons (D305), les malades, puis soigner ou brûler
    { id: "recherche", texte: "Rechercher l'Herboristerie", categorie: "eco", mesure: { type: "recherche", id: "herboristerie1" }, action_attendue: "construction" },
    { id: "herboristerie", texte: "Bâtir l'Herboristerie sur la lande à mandragore", categorie: "ter", mesure: { type: "cueillettes", but: 1 }, action_attendue: "construction" },
    // D319 (Thomas, 30/12) : un objectif d'économie par chapitre, « parce que sinon, on n'y pense pas forcément »
    { id: "remedes", texte: "Produire 2 remèdes à l'Herboristerie", categorie: "eco", mesure: { type: "remedes", but: 2 }, action_attendue: "construction" },
    // D342 : à ce stade on a déjà deux ou trois champs, on les améliore
    { id: "moulin", texte: "Rechercher le Moulin pour améliorer vos Champs de blé", categorie: "eco", mesure: { type: "recherche", id: "moulin1" }, action_attendue: "construction" },
    // D441 (Thomas, 1/1, « Oui, les deux ») : les Maisons III, souvent déjà faites, laissent la place à la barrière ; le sort
    // de Corvaux n'est plus la fin mais le milieu, et il choisit la fin
    // D441 (Thomas, 1/1, « Oui, les deux ») : un feu = le bois au nord, deux = l'est, trois = le pont
    { id: "barriere", texte: "Arrêter les squelettes deux nuits, en lisant les feux de Corvaux", categorie: "mil", mesure: { type: "feux", but: 2, region: CORVAUX, cotes: [13, 25, 12] }, action_attendue: "combat" },
    { id: "sort_corvaux", texte: "Soigner ou brûler Corvaux", categorie: "eco", mesure: { type: "sort_village", region: CORVAUX }, action_attendue: "choix" },
    // D441 (Thomas, 1/1, « Oui, les deux ») : une seule région de la vallée convient aux trois indices de chaque cachette (vérifié sur la carte)
    { id: "malade", texte: "Retrouver le premier malade de Corvaux grâce à trois témoins", categorie: "ter", mesure: { type: "premier_malade", temoins: [24, 46, 6], cachettes: CACHETTES }, action_attendue: "deplacement" },
  ],
  objectif_final: DEFENDRE.texte,
  objectif_final_mesure: DEFENDRE.mesure,
  objectif_final_action: DEFENDRE.action,
  fin_selon: {
    region: CORVAUX, soignee: DEFENDRE,
    // trois familles malades ont fui le feu, vers l'ouest, le sud et l'est
    brulee: { texte: "Rattraper les trois familles malades enfuies de Corvaux", mesure: { type: "familles", but: 3, departs: [32, 34, 37], poursuivie: 34 }, action: "deplacement" },
  },
  attaques: [
    { id: "pillards_lande", quand: "objectif", objectif: "herboristerie", delai_jours: 12, famille: "morts", cranes: 1, tuile: 8, but: "territoire" },
    { id: "reveil_lande", quand: "objectif", objectif: "remedes", delai_jours: 15, famille: "morts", cranes: 2, tuile: 6, but: "territoire" },
    { id: "corvaux_1", quand: "objectif", objectif: "final", delai_jours: 8, si_sort: "soignee", famille: "morts", cranes: 2, tuile: 37, vise: CORVAUX, but: "cible", prioritaire: true },
    { id: "corvaux_2", quand: "objectif", objectif: "final", delai_jours: 55, si_sort: "soignee", famille: "morts", cranes: 3, tuile: 13, vise: CORVAUX, but: "cible", prioritaire: true },
    // la même nuit, une autre bande marche sur la citadelle : l'escouade ne peut pas être partout
    { id: "corvaux_3", quand: "objectif", objectif: "final", delai_jours: 55, si_sort: "soignee", famille: "morts", cranes: 2, tuile: 19, but: "citadelle", prioritaire: true },
    // et une petite bande va sur l'Herboristerie : installée trop longtemps, elle la détruit
    { id: "corvaux_4", quand: "objectif", objectif: "final", delai_jours: 55, si_sort: "soignee", famille: "morts", cranes: 1, tuile: 6, vise: 8, but: "herboristerie", prioritaire: true },
  ] as Scenario["attaques"],
  evenements_cles: [
    { id: "c2_charrettes", mois: 1, priorite: 1 },
    { id: "c2_hersende", objectif: "terres", moment: "fin", obligatoire_avant: "recherche" },
    { id: "c2_aveux", objectif: "recherche", moment: "debut", delai_jours: 12 },
    { id: "c2_sage_femme", objectif: "herboristerie", moment: "debut", delai_jours: 15 },
    { id: "c2_porte_clouee", objectif: "remedes", moment: "debut", delai_jours: 20 },
    // sans « obligatoire_avant » : on soignait Corvaux avant que l'objectif s'affiche, et il s'ouvrait déjà rempli
    { id: "c2_barriere", objectif: "barriere", moment: "fin", retard_si_perte: CORVAUX },
  ],
  evenements: [
    {
      id: "c2_charrettes", t: "Les charrettes du duc", th: "peuple", ty: "K", gravure: "obj_grain",
      tx: "Trois charrettes apportent le seigle promis par le duc. Le meunier le trouve plus foncé que celui de la vallée, mais il en fait du bon pain.",
      o: [
        ["Garder le seigle pour la citadelle", {}, {}, { gain: { nou: 20 }, retour: { jours: [55, 70], ecran: true, effets: { p: 1 }, morts: 1, texte: "Vous avez gardé le seigle à la citadelle. Un de vos bûcherons, qui mangeait ce pain chaque jour, est mort du mal des ardents." } }],
        ["Partager le seigle avec les villages", {}, { a: 1 }, { gain: { nou: 10, pop: 2 }, retour: { jours: [40, 50], texte: "Vous avez partagé le seigle, et une famille est venue vous remercier. Le père se plaint de brûlures dans les mains." } }],
        ["Renvoyer les charrettes au duc", {}, { p: 1, a: 1 }, { retour: { jours: [30, 40], texte: "Vous avez renvoyé les charrettes. Vos familles avaient faim : elles ont acheté le même seigle à Corvaux.", gain: { or: -4 } } }],
      ],
    },
    {
      id: "c2_hersende", t: "La guérisseuse Hersende", th: "peuple", ty: "K", gravure: "peu_paysanne",
      tx: "La guérisseuse Hersende revient de Corvaux, où le mal des ardents brûle les mains des malades. La racine qui les soigne ne pousse que sur les landes maudites.",
      // D301 (Thomas, 30/12 : « on me parle d'une maladie, mais je ne la visualise pas ») : la carte s'arrête sur Corvaux
      o: [["Voir les malades de Corvaux", {}, {}, { maladie: { montrer: CORVAUX } }]],
    },
    {
      // D419 (Thomas, 31/12) : chaque choix fait monter une faction
      id: "c2_aveux", t: "Les aveux", th: "foi", ty: "K", gravure: "cle_preche",
      tx: "Une famille malade venue de Corvaux dort devant votre porte. Le prêtre Odon dit que le mal punit les menteurs, et veut qu'elle avoue ses fautes sur la place.",
      o: [
        ["Forcer la famille à avouer sur la place", {}, { c: 2, p: -1 }, { retour: { jours: [15, 25], ecran: true, texte: "Le père a avoué un vol qu'il n'a pas commis. Vos gens dorment mieux, et plus personne ne parle à cette famille." } }],
        ["Loger et nourrir la famille à l'écart", { nou: 7 }, { c: 1 }, { retour: { jours: [20, 30], texte: "Vous avez logé la famille dans une grange, et elle mange à sa faim. Le prêtre Odon y va chaque matin réclamer ses aveux." } }],
        ["Laisser le prêtre Odon les interroger seul", {}, { c: 3 }, { retour: { jours: [20, 30], texte: "Le prêtre Odon a interrogé la famille toute la nuit. Il interroge maintenant vos habitants, une maison après l'autre." } }],
      ],
    },
    {
      id: "c2_sage_femme", t: "La sage-femme", th: "peuple", ty: "K", gravure: "bat_maisons",
      tx: "Cette nuit, la sage-femme a accouché une malade venue de Corvaux. Une autre femme l'attend ce soir, et le prêtre Odon craint que la sage-femme n'apporte le mal.",
      o: [
        ["Enfermer la sage-femme chez elle", {}, { p: -1, c: 1 }, { morts: 1, retour: { jours: [7, 12], avec_morts: true, ecran: true, texte: "La sage-femme est restée enfermée et n'est jamais tombée malade. L'autre femme a accouché seule. Elle est morte, l'enfant a survécu." } }],
        ["Payer une autre sage-femme", { or: 6 }, {}, { retour: { jours: [5, 10], texte: "La sage-femme de la vallée voisine est arrivée à temps. La mère et l'enfant vont bien." } }],
        ["Laisser la sage-femme décider", {}, {}, { mystere: { jours: [7, 9], issues: [
          { effets: { p: 1 }, texte: "La sage-femme est allée chez l'autre femme, et l'enfant va bien. Les voisins ont quitté la rue par peur du mal." },
          { effets: { p: 1, c: 1 }, morts: 1, texte: "La sage-femme est allée chez l'autre femme. Une semaine plus tard, toutes deux avaient les mains brûlées, et l'une d'elles est morte." },
        ] } }],
      ],
    },
    {
      id: "c2_porte_clouee", t: "La porte clouée", th: "peuple", ty: "K", gravure: "obj_cles",
      tx: "Trois malades vivent dans deux maisons de la citadelle. Le charpentier peut clouer les portes ce soir, mais sa sœur habite la deuxième maison.",
      o: [
        ["Clouer les deux portes", {}, { p: -2 }, { morts: 1, retour: { jours: [4, 8], avec_morts: true, ecran: true, texte: "Le charpentier a cloué les deux portes. Sa sœur est morte, et les deux autres malades ont fui par le toit. Il refuse maintenant de travailler pour vous." } }],
        ["Faire garder les deux maisons", { or: 4, nou: 6 }, {}, { retour: { jours: [20, 30], texte: "Les gardes ont partagé leurs propres repas avec les trois malades. Deux marchent de nouveau, dont la sœur du charpentier." } }],
        ["Attendre quelques jours", {}, {}, { mystere: { jours: [4, 8], issues: [
          { effets: { p: 2 }, morts: 1, texte: "Vous avez attendu. Un des trois malades est mort, et ses voisins ont quitté la rue par peur du mal." },
          { effets: { p: 1 }, texte: "Vous avez attendu. Les trois malades ont quitté la citadelle la nuit, et personne ne les a retenus." },
        ] } }],
      ],
    },
    {
      id: "c2_barriere", t: "La barrière de Corvaux", th: "peuple", ty: "K", gravure: "lie_route",
      tx: "Corvaux ouvre sa barrière pour la première fois depuis un an et rejoint vos terres. La moitié du village est malade, et le garde demande ce que vous allez faire.",
      o: [["Accueillir Corvaux et ses malades", {}, {}, { maladie: { rejoindre: CORVAUX } }]],
    },
  ],
  devoilement: [
    ...TOUT_OUVERT,
    fiche("mal_ardents", "Le mal des ardents", "Des taches vert-jaune couvrent une région infectée : elle ne produit plus rien, et ses habitants finissent par mourir. Des remèdes la soignent, le feu la détruit. Corvaux est infecté, et le village n'ouvre pas encore.", { evenement: "c2_hersende" }, "peu_sanslogis"),
    fiche("mandragore", "La mandragore", "La mandragore pousse sur une lande maudite et se reconnaît à ses fruits jaunes. Bâtissez l'Herboristerie sur cette lande pour préparer des remèdes. Postez une escouade à côté : la récolte peut réveiller des squelettes.", { objectif: "herboristerie", moment: "debut" }, "lie_landes"),
    fiche("feux", "Les feux de Corvaux", "Chaque soir, le garde de Corvaux allume des feux pour dire d'où viendront les squelettes. Un feu : par le bois au nord. Deux feux : par l'est. Trois feux : par le pont. Postez une escouade de ce côté avant la nuit, sinon un malade meurt.", { objectif: "barriere", moment: "debut" }, "evt_guetteur"),
    fiche("malade", "Le premier malade", "Le premier malade a fui Corvaux avant que le village ferme. Trois témoins savent chacun une chose. Une escouade les écoute, puis cherche la seule région qui convient. Se tromper hors de vos terres réveille des squelettes.", { objectif: "malade", moment: "debut" }, "lie_route"),
    fiche("malades", "Les habitants malades", "Corvaux est à vous, avec ses malades. La partie verte de la jauge de population montre combien d'habitants sont malades. Touchez Corvaux pour soigner le village ou pour le brûler.", { evenement: "c2_barriere" }, "peu_sanslogis"),
  ],
};
