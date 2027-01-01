/** Campagne 2, chapitre 5, « La cloche de Colin » (D233). Textes : narration/c2/c2_ch5.json (fil NARRATION). */
import type { Scenario } from "./s01";
import { CAMPAGNE, TOUT_OUVERT, citadelle, fiche } from "./c2";
import { SEUILS } from "../seuils";

const MAISON = 20;
/** Cachettes des familles, de l'autre côté de la rivière (D465). */
const CACHETTES = [16, 27, 28, 29, 34, 36, 40, 41, 44, 46];
type Mesure = Scenario["objectifs"][number]["mesure"];

export const S10: Scenario = {
  id: "s10", revision: 6, campagne: CAMPAGNE, mission: 10, ile: "ardents_4",
  titre: "La cloche de Colin",
  tuile: "Trouvez les malades que la peur fait cacher.",
  recit: "La guérisseuse Hersende l'a dit sur la place : aucun lépreux n'a le mal. La foule en conclut que les lépreux l'ont donné aux autres.",
  fin_texte: "Les trois maisons malades n'avaient jamais vu un lépreux, et la foule n'a plus de coupable. Les vallées voisines vous accusent à votre tour : cette nuit, elles ont décidé de barrer les ponts.",
  depart: { or: 110, bois: 35, nourriture: 50, population: 28, argile: 34, pierre: 15, fer: 3 },
  age_depart: 4, base_depart: { maisons: 3, depot_nourriture: 2, depot_bois: 1, depot_argile: 1, depot_pierre: 1 }, recherches_depart: ["herboristerie1", "argiliere1", "lumiere1", "elevage1", "champs2", "taille1"], peur_depart: 52, influence_depart: { a: 35, m: 35, c: 30 },
  defaites: ["citadelle", "famine_totale", "peur", "faction"],
  saisons: { mode: "normal", debut_jour: 578 },
  carte: citadelle("ardents_4", 32),
  regions_visibles: [32, 21, MAISON, 22, 23, 31, 24, 9, 33, 12, 18],
  regions_fermees: [],
  cases_depart: [{ region: 21, niveau: 1 }, { region: MAISON, niveau: 0 }, { region: 22, niveau: 0 }, { region: 31, niveau: 1 }, { region: 24, niveau: 2 }, { region: 23, niveau: 2 }, { region: 12, niveau: 1 }, { region: 9, niveau: 0 }, { region: 33, niveau: 1 }, { region: 11, niveau: 0 }],
  paix_jours: 35, contact_jours: 40, bandes_max: [[0, 2], [1, 3]], plafond_cranes: [[0, 2], [1, 3]], surprises_max: 2, foyers: [46, 4],
  maladie: {
    // la Peur est haute dès le départ : cette région se cache ; la fiche « Les malades cachés » l'explique d'abord
    infectees: [{ region: 31 }], landes: [9, 45], cueillettes: [9], remedes: 4, duree_remede: 60,
    maison_soins: { region: MAISON, batie: true }, cachettes: SEUILS[0],
    rythme: { mort: 70, contagion: 100, max: 4 }, apparitions: { premier: 45, tousLes: [60, 85], max: 5 },
  },
  objectifs: [
    // D465 (Thomas, 1/1, « Oui, les deux chapitres ») : la campagne 2 mène à l'Âge V, et le duc a laissé de quoi le payer
    { id: "age5", texte: "Atteindre l'Âge V", categorie: "eco", mesure: { type: "age", but: 5 }, action_attendue: "construction" },
    { id: "peur30", texte: "Ramener la Peur à 15 ou moins", categorie: "mil", mesure: { type: "peur_sous", seuil: 15 } as Mesure, action_attendue: "construction" },
    // D319 (Thomas, 30/12) : un objectif d'économie par chapitre, « parce que sinon, on n'y pense pas forcément »
    { id: "moulin", texte: "Rechercher le Moulin pour nourrir le bourg", categorie: "eco", mesure: { type: "recherche", id: "moulin1" }, action_attendue: "construction" },
    { id: "reserve3", texte: "Agrandir la Réserve de nourriture au niveau III", categorie: "eco", mesure: { type: "batiment", id: "depot_nourriture", niveau: 3 }, action_attendue: "construction" },
    { id: "cloche", texte: "Suivre la cloche de Colin jusqu'à trois familles cachées", categorie: "mil", mesure: { type: "cloche", but: 3, caches: CACHETTES } as Mesure, action_attendue: "combat" },
  ],
  objectif_final: "Soigner les trois régions malades du bourg",
  objectif_final_mesure: { type: "soigner_rechutes", but: 3 },
  objectif_final_action: "construction",
  attaques: [
    { id: "chasseurs", quand: "objectif", objectif: "cloche", delai_jours: 15, famille: "brigands", cranes: 2, tuile: 19, but: "case_ressource" },
    { id: "lande_ouest", quand: "objectif", objectif: "peur30", delai_jours: 50, famille: "morts", cranes: 2, tuile: 45, but: "territoire" },
    { id: "pillards", quand: "objectif", objectif: "reserve3", delai_jours: 40, famille: "brigands", cranes: 2, tuile: 19, but: "maison_soins" },
    { id: "nuit_maisons", quand: "apres_evenement", evenement: "c2_trois_maisons", delai_jours: 12, famille: "morts", cranes: 3, tuile: 9, but: "case_ressource" },
  ],
  evenements_cles: [
    { id: "c2_recompense", mois: 1 },
    { id: "c2_colin", objectif: "peur30", moment: "debut", delai_jours: 25, obligatoire_avant: "cloche" },
    { id: "c2_meneurs", evenement: "c2_colin", moment: "apres_evenement", delai_jours: 20, obligatoire_avant: "cloche" },
    { id: "c2_trois_maisons", objectif: "cloche", moment: "fin", obligatoire_avant: "_fin" },
  ],
  evenements: [
    {
      id: "c2_recompense", t: "La récompense", th: "mil", ty: "K", gravure: "obj_bourse",
      tx: "Le capitaine Gautier propose de payer ceux qui dénoncent un malade caché. Il promet une liste complète en trois jours.",
      o: [
        ["Payer chaque dénonciation", { or: 5 }, { m: 1, p: 1 }, { maladie: { trouver: 9 }, retour: { jours: [3, 6], ecran: true, texte: "Vous avez payé vingt-deux dénonciations. Neuf personnes étaient malades. Les treize autres allaient bien, mais s'étaient fâchées avec un voisin." } }],
        ["Envoyer la guérisseuse frapper aux portes", {}, { c: 1 }, { maladie: { trouver: 2, remedes: -2 }, retour: { jours: [5, 10], texte: "La guérisseuse Hersende a frappé à toutes les portes, un remède à la main. Sept familles lui ont montré leur malade." } }],
        ["Refuser la liste", {}, { m: -1 }, { mystere: { jours: [4, 8], issues: [
          { effets: { p: 2 }, texte: "Vous avez refusé la liste. Une famille cloue ses volets pour cacher un malade, et toute la rue a peur." },
          { effets: { p: -2 }, maladie: { trouver: 1 }, texte: "Vous avez refusé la liste. Une famille est venue vous montrer son malade, parce que vous ne payez pas ceux qui dénoncent." },
        ] } }],
      ],
    },
    {
      id: "c2_colin", t: "La cloche de Colin", th: "peuple", ty: "K", gravure: "horde",
      tx: "La foule veut brûler la maison de soins. Le petit Colin sonne sa cloche à la fenêtre pour dire qu'il y a du monde dedans.",
      o: [
        ["Laisser passer la foule", {}, { p: -3, c: -1 }, { morts: 2, maladie: { maison_abimee: true }, retour: { jours: [1, 1], avec_morts: true, ecran: true, texte: "Vous avez laissé passer la foule. Deux lépreux sont morts dans l'incendie. Le petit Colin a guidé les autres dehors avec sa cloche." } }],
        ["Payer trente nuits de garde", { or: 12 }, { m: 1 }, { retour: { jours: [30, 35], texte: "Vos gardes ont tenu la porte pendant trente nuits. La foule est rentrée chez elle, et la maison de soins est intacte." } }],
        ["Attendre la fin de la nuit", {}, {}, { mystere: { jours: [1, 1], issues: [
          { effets: { p: 1 }, morts: 1, maladie: { maison_abimee: true }, texte: "Vous avez attendu la fin de la nuit. Un vieux lépreux est mort, et la foule a brûlé la moitié de la maison de soins." },
          { effets: { p: -1 }, texte: "Vous avez attendu la fin de la nuit. Le petit Colin a sonné jusqu'à l'aube, et la foule a fini par rentrer chez elle." },
        ] } }],
      ],
    },
    {
      id: "c2_meneurs", t: "Les meneurs", th: "mil", ty: "K", gravure: "mil_pendu",
      tx: "Trois hommes ont mené la foule, et vous savez lesquels. L'un d'eux a perdu sa femme et ses deux enfants cet été.",
      o: [
        ["Pendre les trois meneurs", {}, { p: -3, m: 1 }, { morts: 3, retour: { jours: [15, 25], ecran: true, maladie: { infecter: 1 }, texte: "Vous avez pendu les trois meneurs, et la foule se tait. Les familles n'osent plus parler de leurs malades, et le mal a gagné une région." } }],
        ["Les faire travailler chez les lépreux", { nou: 6 }, { c: 1 }, { retour: { jours: [20, 30], texte: "Les trois meneurs travaillent à la maison de soins. Le petit Colin apprend au veuf à sonner la cloche." } }],
        ["Laisser les meneurs en paix", {}, {}, { mystere: { jours: [5, 10], issues: [
          { effets: { p: 2 }, gain: { bois: -8 }, texte: "Vous avez laissé les meneurs en paix. Ils ont brûlé la grange d'une famille qu'ils disaient malade." },
          { effets: { p: -1 }, texte: "Vous avez laissé les meneurs en paix. Le veuf est venu seul à la maison de soins réparer la porte qu'il avait enfoncée." },
        ] } }],
      ],
    },
    {
      id: "c2_trois_maisons", t: "Les trois maisons", th: "peuple", ty: "K", gravure: "bat_maisons",
      tx: "Trois maisons du bourg tombent malades la même semaine, et la guérisseuse Hersende a donné presque tous ses remèdes. Aucune des trois n'a jamais approché un lépreux.",
      o: [["Soigner les trois maisons", {}, { p: 1 }, { maladie: { remedes: -6, rechute: { duree: 60, regions: 3 } } }]],
    },
  ],
  devoilement: [
    ...TOUT_OUVERT,
    fiche("malades_caches", "Les malades cachés", "Quand la Peur dépasse la moitié de sa jauge, les familles ferment leurs volets et les régions infectées ne se soignent plus. Faites baisser la Peur, ou envoyez une escouade dans la région pour trouver les malades.", { objectif: "peur30", moment: "debut" }, "peu_sanslogis"),
  ],
};
