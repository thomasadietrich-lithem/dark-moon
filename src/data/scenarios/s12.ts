/** Campagne 2, chapitre 2, « La route du seigle » (D326). Sans maladie. À l'Âge II, pour ne pas reculer d'un âge au chapitre 3. */
import type { Scenario } from "./s01";
import type { Camp, Hameau } from "../seigle";
import { CAMPAGNE, TOUT_OUVERT, citadelle } from "./c2";

/** La route : le grenier du sud, puis les deux régions tenues par les squelettes, et le bois avant Corvaux. */
const INFESTEES = [43, 44], ROUTE = [42, ...INFESTEES, 46];
/** D441 (Thomas, 01/01/2027, « Oui, les deux ») : qui nourrir, et où passer la nuit. Règles : src/core/seigle.ts. */
const HAMEAUX: Hameau[] = [
  { region: 41, nom: "Le hameau du pré", garde: [42, 43], rang: 0 },
  { region: 45, nom: "Le hameau des carriers", garde: [44], rang: 1 },
  { region: 47, nom: "Le hameau de l'est", garde: [46], rang: 2 },
];
const CAMPS: Camp[] = [
  { region: 42, nom: "Près de vous", note: "et vos champs seront attaqués aussi", hameau: 41, bandes: [{ de: 33, cranes: 2, jour: 0, vise: "camp" }, { de: 16, cranes: 2, jour: 6, vise: "champs" }] },
  { region: 44, nom: "Sur la route", note: "l'une après l'autre", hameau: 45, bandes: [{ de: 33, cranes: 2, jour: 0, vise: "camp" }, { de: 48, cranes: 1, jour: 9, vise: "camp" }, { de: 33, cranes: 2, jour: 18, vise: "camp" }] },
  { region: 46, nom: "Au fond du bois", note: "très forte et loin de chez vous", hameau: 47, bandes: [{ de: 48, cranes: 3, jour: 0, vise: "camp" }] },
];

type Mesure = Scenario["objectifs"][number]["mesure"];

export const S12: Scenario = {
  id: "s12", revision: 4, campagne: CAMPAGNE, mission: 12, ile: "plaine_3",
  titre: "La route du seigle",
  tuile: "Escortez le seigle du duc à travers une plaine infestée.",
  recit: "Le duc envoie son seigle à Corvaux, où la récolte a manqué, et la neige arrive. La route traverse la plaine, et des squelettes en tiennent deux régions.",
  fin_texte: "Les charrettes ont laissé le seigle devant la barrière de Corvaux, fermée depuis des mois. De l'autre côté, une femme a crié aux conducteurs de ne pas entrer.",
  depart: { or: 50, bois: 28, nourriture: 38, population: 16, argile: 0 },
  age_depart: 2, base_depart: { maisons: 2, depot_nourriture: 1 }, recherches_depart: ["elevage1", "argiliere1", "lumiere1"], peur_depart: 25, influence_depart: { a: 35, m: 30, c: 25 },
  defaites: ["citadelle", "famine_totale", "peur", "faction"],
  saisons: { mode: "normal", debut_jour: 318 },
  carte: citadelle("plaine_3", 29),
  regions_visibles: [29, 27, 28, 30, 31, 18, 41],
  regions_fermees: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 24, 25, 35, 37],
  lieux: [{ id: "grenier_sud", nom: "Grenier du duc", region: 42 }],
  cases_depart: [{ region: 31, niveau: 1 }, { region: 28, niveau: 1 }, { region: 30 }, { region: 18, niveau: 1 }],
  paix_jours: 60, contact_jours: 35, bandes_max: [[0, 2], [3, 1], [4, 0], [5, 3]], plafond_cranes: [[0, 1], [2, 2], [5, 3]], surprises_max: 2, foyers: [16, 33],
  recherches_bloquees: { ids: ["age4"] },
  cadence: { corps_max: 1 },
  lune_sang_date: { objectif: "escorte", moment: "fin", delai_mois: 0.34 },
  objectifs: [
    { id: "escouade", texte: "Former une escouade pour garder la route", categorie: "mil", mesure: { type: "escouades", but: 1 }, action_attendue: "construction" },
    { id: "briqueterie_route", texte: "Bâtir une Briqueterie", categorie: "eco", mesure: { type: "construit", id: "briqueterie", but: 1 }, action_attendue: "construction" },
    { id: "purifier_route", texte: "Purifier les deux régions infestées de la route", categorie: "ter", mesure: { type: "purifier", regions: INFESTEES }, action_attendue: "combat" },
    { id: "partage", texte: "Partager vingt sacs de seigle entre trois hameaux et Corvaux", categorie: "eco", mesure: { type: "partage", hameaux: HAMEAUX } as Mesure, action_attendue: "combat" },
    // D432 (« ok » de Thomas, 01/01/2027) : la charrette avance si l'escouade est avec elle, et les terres sont moins défendues
    { id: "escorte", texte: "Escorter la charrette du duc jusqu'au bout de la route", categorie: "mil", mesure: { type: "escorte", regions: ROUTE }, action_attendue: "combat" },
  ],
  objectif_final: "Garder les charrettes jusqu'au matin, là où vous les avez rangées",
  objectif_final_mesure: { type: "camp_nuit", camps: CAMPS } as Scenario["objectif_final_mesure"],
  objectif_final_action: "combat",
  attaques: [
    { id: "morts_neige", quand: "objectif", objectif: "briqueterie_route", delai_jours: 20, famille: "morts", cranes: 1, tuile: 16, but: "territoire" },
    { id: "harceleurs", quand: "objectif", objectif: "purifier_route", delai_jours: 12, famille: "morts", cranes: 1, tuile: 16, but: "case_ressource" },
    { id: "route_ouverte", quand: "apres_evenement", evenement: "c2_charrette_neige", si_choix: { evenement: "c2_charrette_neige", options: [0] }, delai_jours: 3, famille: "morts", cranes: 2, tuile: 33, but: "territoire" },
    { id: "retour_route", quand: "objectif", objectif: "partage", delai_jours: 40, famille: "morts", cranes: 2, tuile: 33, but: "case_ressource" },
    // pendant l'escorte : une bande vise la charrette, une autre vos terres ; une seule escouade doit choisir
    { id: "embuscade", quand: "objectif", objectif: "escorte", delai_jours: 5, famille: "morts", cranes: 2, tuile: 33, but: "escorte", prioritaire: true },
    { id: "maraude", quand: "objectif", objectif: "escorte", delai_jours: 16, famille: "morts", cranes: 1, tuile: 16, but: "case_ressource", prioritaire: true },
  ] as Scenario["attaques"],
  evenements_cles: [
    { id: "c2_sac_vole", objectif: "briqueterie_route", moment: "debut", delai_jours: 12 },
    // D442 : au premier choix, l'escouade part vraiment (`envoi`), et la bande « route_ouverte » sort pendant ce temps
    // à date fixe, en janvier : il y a toujours de la neige
    { id: "c2_charrette_neige", mois: 3 },
    { id: "c2_mains_charretier", objectif: "partage", moment: "debut", delai_jours: 20 },
  ],
  lunes_sang: [
    {
      rang: 1, id: "c2_lune_route", t: "La lune sur la route", th: "lune", ty: "L", gravure: "ecarlate",
      tx: "La lune se lève rouge. Les conducteurs du duc ont froid et peur, et ils veulent laisser les charrettes là et rentrer chez eux.",
      o: [
        ["Leur porter une soupe chaude", { nou: 5 }, { p: -1 }, { retour: { jours: [12, 18], texte: "Vous avez porté une soupe chaude aux conducteurs. Ils sont tous restés, et aucun n'a dormi." } }],
        ["Allumer des feux autour des charrettes", { bois: 8 }, { p: -2 }, { retour: { jours: [12, 18], texte: "Les feux ont brûlé toute la nuit autour des charrettes. Les conducteurs sont restés, serrés près des flammes." } }],
        ["Les enchaîner à leurs charrettes", {}, { p: 2 }, { retour: { jours: [12, 18], ecran: true, texte: "Vous avez enchaîné les conducteurs à leurs charrettes. L'un d'eux s'est coupé un doigt pour se libérer." } }],
      ],
    },
  ] as Scenario["lunes_sang"],
  evenements: [
    {
      // D419 (Thomas, 31/12) : chaque choix fait monter une faction
      id: "c2_sac_vole", t: "Le sac volé", th: "nob", ty: "K", gravure: "obj_grain",
      tx: "Une mère a volé un sac de seigle dans une charrette du duc. L'intendant du duc veut lui couper la main devant tout le monde.",
      o: [
        ["Livrer la mère contre une récompense", {}, { a: 2, p: 1 }, { gain: { or: 10 }, retour: { jours: [15, 25], ecran: true, texte: "Vous avez livré la mère à l'intendant du duc. Ses deux enfants mendient au bord de la route, et les charrettes ne s'arrêtent pas." } }],
        ["Rembourser le sac volé", { or: 7 }, { a: 1 }, { retour: { jours: [20, 30], texte: "Vous avez remboursé le sac, et la mère est rentrée chez elle. L'intendant du duc compte maintenant ses sacs devant chaque famille." } }],
        ["Laisser le prêtre Odon cacher la mère", {}, {}, { mystere: { jours: [20, 30], issues: [
          { effets: { c: 3 }, texte: "Le prêtre Odon a caché la mère au temple. D'autres voleurs y dorment maintenant, et il interdit à vos soldats d'entrer." },
          { effets: { c: 3, p: -1 }, texte: "Le prêtre Odon a caché la mère au temple et nourri ses deux enfants. Vos gens disent que lui, au moins, les protège." },
        ] } }],
      ],
    },
    {
      id: "c2_charrette_neige", t: "La charrette dans la neige", th: "peuple", ty: "K", gravure: "amb_hiver",
      tx: "Une charrette est bloquée dans la neige, et son conducteur appelle à l'aide. Si l'escouade va le chercher, des squelettes passeront par la route.",
      o: [
        ["Envoyer l'escouade chercher le conducteur", {}, { p: -1 }, { envoi: { region: 40, jours: 4 }, retour: { jours: [12, 15], ecran: true, gain: { population: 1 }, texte: "L'escouade a ramené le conducteur vivant, et il reste chez vous. Pendant ce temps, des squelettes sont sortis sur la route." } }],
        ["Payer deux bûcherons pour y aller", { or: 9 }, {}, { retour: { jours: [3, 5], texte: "Les deux bûcherons ont ramené le conducteur sur une luge. Il a perdu deux doigts, gelés." } }],
        ["Laisser le conducteur dans la neige", {}, { p: 2 }, { retour: { jours: [3, 5], ecran: true, texte: "Vous avez laissé le conducteur dans la neige. On l'a retrouvé mort de froid, couché sur ses sacs de seigle." } }],
      ],
    },
    {
      id: "c2_mains_charretier", t: "Les mains du charretier", th: "peuple", ty: "K", gravure: "lie_route",
      tx: "Un charretier du duc lâche ses rênes : ses doigts le brûlent et ne se ferment plus. Il se croit seulement fatigué et veut finir le voyage.",
      o: [
        ["Le laisser conduire jusqu'à Corvaux", {}, {}, { mystere: { jours: [6, 12], issues: [
          { effets: { p: 1 }, texte: "Le charretier a repris la route. Ses mains ont lâché dans la descente, et sa charrette s'est renversée sur lui." },
          { gain: { or: 5 }, texte: "Le charretier est allé jusqu'à Corvaux et vous a rapporté l'or du duc. Ses doigts sont devenus noirs." },
        ] } }],
        ["Le remplacer par un de vos paysans", {}, { p: 1 }, { gain: { pop: -1 }, retour: { jours: [15, 20], texte: "Un de vos paysans a pris les rênes. Il n'est pas revenu de Corvaux, et sa femme le cherche encore." } }],
        ["Le laisser se reposer et le nourrir", { nou: 7 }, {}, { retour: { jours: [21, 30], texte: "Vous avez laissé le charretier se reposer et partagé votre blé avec lui. Ses mains ont guéri en trois semaines." } }],
      ],
    },
  ],
  devoilement: TOUT_OUVERT.map((r) => (r.el === "lune_sang" ? { ...r, depart: "allume" as const } : r)),
};
