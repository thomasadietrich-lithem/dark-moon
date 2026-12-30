/** Campagne 2, chapitre 1, « Le dernier village » (D233). Textes : narration/c2/c2_ch1.json (fil NARRATION). */
import type { Scenario } from "./s01";
import { CAMPAGNE, TOUT_OUVERT, citadelle, fiche } from "./c2";

const CORVAUX = 14;

export const S06: Scenario = {
  id: "s06", revision: 5, campagne: CAMPAGNE, mission: 6, ile: "ardents_1",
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
    { id: "maisons", texte: "Agrandir les Maisons au niveau III", categorie: "eco", mesure: { type: "batiment", id: "maisons", niveau: 3 }, action_attendue: "construction" },
  ],
  objectif_final: "Arrêter le mal à Corvaux : soigner ou brûler le village",
  objectif_final_mesure: { type: "sort_village", region: CORVAUX },
  objectif_final_action: "choix",
  attaques: [
    { id: "pillards_lande", quand: "objectif", objectif: "herboristerie", delai_jours: 12, famille: "morts", cranes: 1, tuile: 8, but: "territoire" },
    { id: "reveil_lande", quand: "objectif", objectif: "remedes", delai_jours: 40, famille: "morts", cranes: 2, tuile: 6, but: "territoire" },
  ],
  evenements_cles: [
    { id: "c2_charrettes", mois: 1, priorite: 1 },
    { id: "c2_hersende", objectif: "terres", moment: "fin", obligatoire_avant: "recherche" },
    { id: "c2_colporteur", objectif: "recherche", moment: "debut", delai_jours: 12 },
    { id: "c2_sage_femme", objectif: "herboristerie", moment: "debut", delai_jours: 15 },
    { id: "c2_porte_clouee", objectif: "remedes", moment: "debut", delai_jours: 20 },
    { id: "c2_barriere", objectif: "maisons", moment: "fin", obligatoire_avant: "_fin" },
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
      id: "c2_colporteur", t: "Le colporteur", th: "peuple", ty: "K", gravure: "peu_marche",
      tx: "Un colporteur a acheté des couvertures aux malades de Corvaux, puis les a revendues dans six villages. Il demande s'il doit prévenir les acheteurs.",
      o: [
        ["Lui ordonner de se taire", {}, {}, { mystere: { jours: [10, 15], issues: [
          { effets: { p: 1 }, morts: 1, texte: "Le colporteur s'est tu. Un de vos habitants est mort du mal des ardents, et il n'avait acheté aucune couverture." },
          { effets: { p: -1 }, texte: "Le colporteur s'est tu, et aucun acheteur n'est tombé malade. Vos gens dorment tranquilles." },
        ] } }],
        ["Prévenir les six villages", { or: 6 }, {}, { retour: { jours: [20, 30], texte: "Les six villages ont brûlé leurs couvertures et vous remercient. Deux sont tombés malades quand même." } }],
        ["Le laisser parler au marché", {}, { p: 2 }, { retour: { jours: [10, 15], texte: "Le colporteur a tout raconté au marché. La foule l'a chassé à coups de pierres." } }],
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
    fiche("malades", "Les habitants malades", "Corvaux est à vous, avec ses malades. La partie verte de la jauge de population montre combien d'habitants sont malades. Touchez Corvaux pour soigner le village ou pour le brûler.", { evenement: "c2_barriere" }, "peu_sanslogis"),
  ],
};
