/** Campagne 2, chapitre 4, « La maison à l'écart » (D233). Textes : narration/c2/c2_ch4.json (fil NARRATION). */
import type { Scenario } from "./s01";
import { CAMPAGNE, TOUT_OUVERT, citadelle, fiche } from "./c2";

/** La maison de soins se bâtit dans cette région, entre les deux bras de la rivière. */
const MAISON = 8;

export const S09: Scenario = {
  id: "s09", revision: 2, campagne: CAMPAGNE, mission: 9, ile: "ardents_4",
  titre: "La maison à l'écart",
  tuile: "Protégez les lépreux que toute la vallée accuse.",
  recit: "Le mal a frappé trois villages le même jour, et la vallée veut un coupable. Elle a choisi les lépreux, qui vivent à l'écart et que personne ne défend.",
  fin_texte: "La guérisseuse Hersende a examiné les onze lépreux, et aucun n'a le mal des ardents. Ils vivent pourtant au milieu des malades : qu'est-ce qui les protège ?",
  depart: { or: 60, bois: 35, nourriture: 45, population: 18, argile: 10 },
  age_depart: 3, base_depart: { maisons: 2, depot_nourriture: 1, depot_bois: 1 }, recherches_depart: ["herboristerie1", "argiliere1", "lumiere1", "elevage1"], peur_depart: 30, influence_depart: { a: 30, m: 30, c: 30 },
  defaites: ["citadelle", "famine_totale", "peur", "faction"],
  saisons: { mode: "normal", debut_jour: 456 },
  carte: citadelle("ardents_4", 47),
  regions_visibles: [47, 58, MAISON, 11, 55, 16, 10, 15, 24, 29, 9],
  regions_fermees: [],
  // la citadelle est au bout de la vallée : le chemin des landes est déjà à vous
  cases_depart: [{ region: 58, niveau: 1 }, { region: 11, niveau: 0 }, { region: 55, niveau: 0 }, { region: 16, niveau: 1 }, { region: 10, niveau: 1 }, { region: 15, niveau: 1 }],
  paix_jours: 40, contact_jours: 40, bandes_max: [[0, 2], [1, 3]], plafond_cranes: [[0, 2], [1, 3]], surprises_max: 2, foyers: [50, 46],
  recherches_bloquees: { ids: ["age4"] },
  maladie: {
    infectees: [{ region: 16 }], landes: [4, 42], remedes: 2, duree_remede: 60,
    maison_soins: { region: MAISON },
    recolte_lente: true, rythme: { mort: 60, contagion: 100, max: 2 }, apparitions: { premier: 60, tousLes: [60, 90], max: 3 },
  },
  objectifs: [
    { id: "maison", texte: "Bâtir la maison de soins entre les deux bras de la rivière", categorie: "eco", mesure: { type: "maison_soins", region: MAISON }, action_attendue: "construction" },
    // D319 (Thomas, 30/12) : un objectif d'économie par chapitre, « parce que sinon, on n'y pense pas forcément »
    { id: "elevages", texte: "Bâtir deux Élevages dans la vallée", categorie: "eco", mesure: { type: "construit", id: "elevage", but: 2 }, action_attendue: "construction" },
    { id: "remedes10", texte: "Produire 10 remèdes à l'Herboristerie", categorie: "eco", mesure: { type: "remedes", but: 10 }, action_attendue: "construction" },
    { id: "braseros5", texte: "Allumer 5 braseros dans la vallée", categorie: "mil", mesure: { type: "construit", id: "brasero", but: 5 }, action_attendue: "construction" },
  ],
  objectif_final: "Éliminer les brigands qui attaquent la maison de soins",
  objectif_final_mesure: { type: "attaque_detruite", attaque: "torches" },
  objectif_final_action: "combat",
  attaques: [
    { id: "lande_ouest", quand: "objectif", objectif: "maison", delai_jours: 45, famille: "morts", cranes: 1, tuile: 42, but: "territoire" },
    { id: "rodeurs", quand: "objectif", objectif: "braseros5", delai_jours: 35, famille: "brigands", cranes: 2, tuile: 29, but: "maison_soins" },
    { id: "torches_2", quand: "apres_evenement", evenement: "c2_torches", delai_jours: 10, famille: "brigands", cranes: 2, tuile: 24, but: "territoire" },
    { id: "torches", quand: "apres_evenement", evenement: "c2_torches", delai_jours: 2, famille: "brigands", cranes: 3, tuile: 29, but: "maison_soins", prioritaire: true },
  ],
  evenements_cles: [
    { id: "c2_registre", mois: 1 },
    { id: "c2_onze", objectif: "maison", moment: "fin" },
    { id: "c2_beau_champ", objectif: "remedes10", moment: "debut", delai_jours: 30, obligatoire_avant: "_fin" },
    { id: "c2_puits", objectif: "braseros5", moment: "debut", delai_jours: 20, obligatoire_avant: "_fin" },
    { id: "c2_torches", objectif: "braseros5", moment: "fin", obligatoire_avant: "_fin" },
  ],
  evenements: [
    {
      id: "c2_registre", t: "Le registre", th: "peuple", ty: "K", gravure: "registre",
      tx: "Pour ouvrir la maison de soins, il faut les noms des lépreux. Une mère jure que la tache de sa fille est une brûlure.",
      o: [
        ["Inscrire la fillette quand même", {}, { p: -1 }, { retour: { jours: [25, 35], ecran: true, texte: "Vous avez inscrit la fillette, et elle a vécu un mois chez les lépreux. C'était une brûlure. Elle refuse maintenant de rentrer chez sa mère." } }],
        ["La faire examiner par la guérisseuse", { or: 6 }, {}, { retour: { jours: [7, 12], texte: "La guérisseuse Hersende a examiné la fillette pendant une semaine. C'était une brûlure, et sa mère travaille maintenant à la maison de soins." } }],
        ["Fermer le registre sans décider", {}, {}, { mystere: { issues: [
          { effets: { p: 1 }, gain: { pop: -2 }, texte: "Vous avez fermé le registre sans décider. Des voisins ont marqué la porte de la mère à la craie, et elle a fui avec sa fille." },
          { effets: { c: 1 }, texte: "Vous avez fermé le registre sans décider. La mère a gardé sa fille chez elle, et la brûlure a guéri en deux semaines." },
        ] } }],
      ],
    },
    {
      id: "c2_onze", t: "La cloche", th: "peuple", ty: "K", gravure: "peu_sanslogis",
      tx: "Onze lépreux entrent dans la maison de soins avec leurs outils et leurs semences. Le petit Colin, sept ans, sonne une cloche pour prévenir qu'ils approchent.",
      o: [["Accueillir les onze lépreux", {}, {}]],
    },
    {
      id: "c2_beau_champ", t: "Le plus beau champ", th: "peuple", ty: "K", gravure: "amb_moisson",
      tx: "Le champ des lépreux est le plus beau de la vallée, et le bourg a faim. Le capitaine Gautier propose de prendre la récolte.",
      o: [
        ["Prendre toute la récolte", {}, { m: 1, c: -1 }, { gain: { nou: 25 }, retour: { jours: [10, 15], ecran: true, texte: "Vos soldats ont pris toute la récolte, et les lépreux mendient sur la route. Les familles du bourg qui ont mangé ce blé vont mieux." } }],
        ["Acheter la moitié de la récolte", { or: 8 }, {}, { gain: { nou: 12 }, retour: { jours: [10, 15], texte: "Vous avez acheté la moitié de la récolte aux lépreux. Les familles du bourg qui ont mangé ce blé vont mieux." } }],
        ["Laisser les affamés se servir", {}, {}, { mystere: { issues: [
          { effets: { p: 1 }, texte: "Des affamés ont pillé le champ des lépreux la nuit et piétiné le blé. Un lépreux qui gardait le champ a été battu." },
          { effets: { m: -1 }, gain: { nou: 8 }, texte: "Les affamés sont venus la nuit, et les lépreux leur ont donné des sacs de blé. Le capitaine Gautier dit que vous laissez n'importe qui commander." },
        ] } }],
      ],
    },
    {
      id: "c2_puits", t: "Le puits du bourg", th: "peuple", ty: "K", gravure: "puits",
      tx: "Un porteur d'eau accuse les lépreux d'avoir empoisonné le puits du bourg. Personne n'ose plus y boire, et la foule attend que vous parliez.",
      o: [
        ["Chasser un lépreux pour l'exemple", {}, { p: -2 }, { gain: { pop: -1 }, retour: { jours: [15, 25], ecran: true, texte: "Vous avez chassé un vieux lépreux pour calmer la foule. On l'a retrouvé mort sur la route, et l'eau du puits était bonne." } }],
        ["Vider le puits devant tous", { bois: 10 }, {}, { retour: { jours: [5, 10], texte: "Vos gens ont vidé le puits devant tout le bourg. Il n'y avait au fond qu'un seau et un chat noyé." } }],
        ["Boire l'eau devant la foule", {}, {}, { mystere: { issues: [
          { effets: { p: -2 }, texte: "Vous avez bu l'eau du puits devant la foule. Le lendemain vous alliez bien, et les femmes sont revenues avec leurs seaux." },
          { effets: { p: 2 }, texte: "Vous avez bu l'eau du puits devant la foule. Une mauvaise fièvre vous a couché trois jours, et tout le bourg accuse les lépreux." },
        ] } }],
      ],
    },
    {
      id: "c2_torches", t: "Les torches sur le pont", th: "mil", ty: "K", gravure: "mon_brigands",
      tx: "Des gens du bourg ont payé des brigands pour brûler la maison de soins. Les brigands arrivent ce soir par le pont.",
      o: [["Défendre la maison de soins", {}, {}]],
    },
  ],
  devoilement: [
    ...TOUT_OUVERT,
    fiche("maison_soins", "La maison de soins", "Les régions infectées y envoient leurs malades, et plus personne n'y meurt du mal. Bâtissez-la entre les deux bras de la rivière, à côté de la citadelle. Gardez-la ensuite avec une escouade : les brigands la visent en premier.", { objectif: "maison", moment: "debut" }, "peu_sanslogis"),
  ],
};
