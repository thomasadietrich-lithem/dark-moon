/** Campagne 2, chapitre 1, « Le dernier village » (D233). Textes : narration/c2/c2_ch1.json (fil NARRATION). */
import type { Scenario } from "./s01";
import { CAMPAGNE, TOUT_OUVERT, citadelle, fiche } from "./c2";

const CORVAUX = 45;

export const S06: Scenario = {
  id: "s06", revision: 1, campagne: CAMPAGNE, mission: 6, ile: "ardents_1",
  titre: "Le dernier village",
  tuile: "Arrêtez le mal des ardents avant qu'il ne vide la vallée de Corvaux.",
  recit: "La lettre du duc vous envoie dans la vallée de Corvaux, où la récolte a manqué, et promet du seigle pour ses habitants. Rien n'y explique pourquoi elle porte le sceau de messire Aymeric.",
  fin_texte: "Le garde de Corvaux tient un registre : en un an, aucun voyageur n'est entré, seulement des charrettes de grain. Alors, qui a apporté le mal ?",
  depart: { or: 45, bois: 25, nourriture: 20, population: 14, argile: 0 },
  age_depart: 2, base_depart: { maisons: 1 }, recherches_depart: ["elevage1"], peur_depart: 20, influence_depart: { a: 30, m: 25, c: 30 },
  defaites: ["citadelle", "famine_totale", "peur", "faction"],
  saisons: { mode: "normal", debut_jour: 104 },
  carte: citadelle("ardents_1", 19),
  regions_visibles: [19, 2, 18, 22, 33, 56],
  lieux: [{ id: "corvaux", nom: "Corvaux", region: CORVAUX }],
  cases_depart: [{ region: 18, niveau: 1 }, { region: 22, niveau: 1 }],
  // plus dur que la campagne 1 : trois mois de paix au lieu d'un an, plus de bandes à la fois
  paix_jours: 90, contact_jours: 55, bandes_max: [[0, 2], [3, 3]], plafond_cranes: [[0, 1], [3, 2]], surprises_max: 1, foyers: [53, 0],
  recherches_bloquees: { ids: ["age3"] },
  maladie: {
    infectees: [{ region: CORVAUX }], landes: [42, 4], villages: [{ region: CORVAUX, remedes: 4, habitants: 3 }],
    apparitions: { premier: 120, tousLes: [60, 90], max: 3 },
  },
  objectifs: [
    { id: "terres", texte: "Tenir cinq régions", categorie: "ter", mesure: { type: "regions", but: 5 }, action_attendue: "construction" },
    { id: "herboristerie", texte: "Bâtir une Herboristerie", categorie: "eco", mesure: { type: "batiment", id: "herboristerie", niveau: 1 }, action_attendue: "construction" },
    { id: "cueillette", texte: "Installer une Cueillette sur une lande à mandragore", categorie: "ter", mesure: { type: "cueillettes", but: 1 }, action_attendue: "construction" },
    { id: "sains", texte: "Atteindre 16 habitants en bonne santé", categorie: "eco", mesure: { type: "sains", but: 16 }, action_attendue: "construction" },
  ],
  objectif_final: "Arrêter le mal à Corvaux : soigner, fermer ou brûler le village",
  objectif_final_mesure: { type: "sort_village", region: CORVAUX },
  objectif_final_action: "choix",
  attaques: [
    { id: "pillards_lande", quand: "objectif", objectif: "cueillette", delai_jours: 12, famille: "morts", cranes: 1, tuile: 42, but: "territoire" },
    { id: "reveil_lande", quand: "objectif", objectif: "sains", delai_jours: 40, famille: "morts", cranes: 2, tuile: 4, but: "territoire" },
  ],
  evenements_cles: [
    { id: "c2_charrettes", mois: 1, priorite: 1 },
    { id: "c2_hersende", objectif: "terres", moment: "fin", obligatoire_avant: "herboristerie" },
    { id: "c2_colporteur", objectif: "herboristerie", moment: "debut", delai_jours: 18 },
    { id: "c2_sage_femme", objectif: "cueillette", moment: "debut", delai_jours: 15 },
    { id: "c2_porte_clouee", objectif: "sains", moment: "debut", delai_jours: 10 },
    { id: "c2_barriere", objectif: "sains", moment: "fin", obligatoire_avant: "_fin" },
  ],
  evenements: [
    {
      id: "c2_charrettes", t: "Les charrettes du duc", th: "peuple", ty: "K", gravure: "obj_grain",
      tx: "Trois charrettes apportent le seigle promis par le duc. Le meunier le trouve plus foncé que celui de la vallée, mais il en fait du bon pain.",
      o: [
        ["Garder le seigle pour la citadelle", {}, {}, { gain: { nou: 20 }, retour: { jours: [55, 70], ecran: true, texte: "Vous avez gardé le seigle à la citadelle. Un de vos bûcherons se plaint de brûlures dans les mains, et sa région est infectée.", maladie: { infecter: 1 } } }],
        ["Partager le seigle avec les villages", {}, { a: 1 }, { gain: { nou: 10, pop: 2 }, retour: { jours: [40, 50], texte: "Vous avez partagé le seigle, et une famille est venue vous remercier. Le père se plaint de brûlures dans les mains." } }],
        ["Renvoyer les charrettes au duc", {}, { p: 1, a: 1 }, { retour: { jours: [30, 40], texte: "Vous avez renvoyé les charrettes. Vos familles avaient faim : elles ont acheté le même seigle à Corvaux.", gain: { or: -4 } } }],
      ],
    },
    {
      id: "c2_hersende", t: "La guérisseuse Hersende", th: "peuple", ty: "K", gravure: "peu_paysanne",
      tx: "La guérisseuse Hersende soigne les malades de la vallée depuis vingt ans. Elle connaît une racine qui calme les brûlures, mais cette racine ne pousse que sur les landes maudites.",
      o: [["Écouter la guérisseuse", {}, {}]],
    },
    {
      id: "c2_colporteur", t: "Le colporteur", th: "peuple", ty: "K", gravure: "peu_marche",
      tx: "Un colporteur a acheté des couvertures aux malades de Corvaux, puis les a revendues dans six villages. Il demande s'il doit prévenir les acheteurs.",
      o: [
        ["Lui ordonner de se taire", {}, {}, { mystere: { issues: [
          { effets: { p: 1 }, maladie: { infecter: 1 }, texte: "Le colporteur s'est tu. Une de vos régions est tombée malade, et il n'y était jamais passé." },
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
        ["Enfermer la sage-femme chez elle", {}, { p: -1, c: 1 }, { morts: 1, retour: { jours: [0, 0], ecran: true, texte: "La sage-femme est restée enfermée et n'est jamais tombée malade. L'autre femme a accouché seule. Elle est morte, l'enfant a survécu." } }],
        ["Payer une autre sage-femme", { or: 6 }, {}, { retour: { jours: [5, 10], texte: "La sage-femme de la vallée voisine est arrivée à temps. La mère et l'enfant vont bien." } }],
        ["Laisser la sage-femme décider", {}, {}, { mystere: { issues: [
          { effets: { p: 1 }, texte: "La sage-femme est allée chez l'autre femme, et l'enfant va bien. Les voisins ont quitté la rue par peur du mal." },
          { effets: { p: 1, c: 1 }, morts: 1, maladie: { infecter: 1 }, texte: "La sage-femme est allée chez l'autre femme. Une semaine plus tard, toutes deux avaient les mains brûlées, et l'une d'elles est morte." },
        ] } }],
      ],
    },
    {
      id: "c2_porte_clouee", t: "La porte clouée", th: "peuple", ty: "K", gravure: "obj_cles",
      tx: "Trois malades vivent dans deux maisons de la citadelle. Le charpentier peut clouer les portes ce soir, mais sa sœur habite la deuxième maison.",
      o: [
        ["Clouer les deux portes", {}, { p: -2 }, { morts: 3, maladie: { guerir: 1 }, retour: { jours: [0, 0], ecran: true, texte: "Le charpentier a cloué les deux portes. Les trois malades sont morts, dont sa sœur. Il ne veut plus travailler pour vous." } }],
        ["Faire garder les deux maisons", { or: 4, nou: 6 }, {}, { retour: { jours: [20, 30], texte: "Les gardes ont partagé leurs propres repas avec les trois malades. Deux marchent de nouveau, dont la sœur du charpentier." } }],
        ["Attendre quelques jours", {}, {}, { mystere: { issues: [
          { effets: { p: 1 }, morts: 1, maladie: { infecter: 1 }, texte: "Vous avez attendu. Un des trois malades est mort, et une région voisine est tombée malade." },
          { effets: { p: 1 }, morts: 2, texte: "Vous avez attendu. Deux des trois malades sont morts, et le charpentier a cloué la porte vide lui-même." },
        ] } }],
      ],
    },
    {
      id: "c2_barriere", t: "La barrière de Corvaux", th: "peuple", ty: "K", gravure: "lie_route",
      tx: "Corvaux ouvre sa barrière pour la première fois depuis un an. La moitié du village est malade, et le garde demande ce que vous allez faire.",
      o: [["Aller à Corvaux", {}, {}]],
    },
  ],
  devoilement: [
    ...TOUT_OUVERT,
    fiche("mal_ardents", "Le mal des ardents", "Une région infectée ne produit plus, et ses habitants meurent peu à peu. Des taches vert-jaune la couvrent sur la carte. Touchez la région pour la soigner, la fermer ou la brûler avant que le mal gagne sa voisine.", { evenement: "c2_hersende" }, "peu_sanslogis"),
    fiche("mandragore", "La mandragore", "La mandragore pousse sur certaines landes maudites et se reconnaît à ses fruits jaunes. Elle sert à préparer les remèdes. Installez une Cueillette sur une de ces landes et postez une escouade à côté : la récolte peut réveiller des squelettes.", { objectif: "cueillette", moment: "debut" }, "lie_landes"),
  ],
};
