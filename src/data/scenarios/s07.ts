/** Campagne 2, chapitre 2, « La racine » (D233). Textes : narration/c2/c2_ch2.json (fil NARRATION). */
import type { Scenario } from "./s01";
import { CAMPAGNE, TOUT_OUVERT, citadelle, fiche } from "./c2";

const LANDE_FAMILLE = 6;

export const S07: Scenario = {
  id: "s07", revision: 6, campagne: CAMPAGNE, mission: 7, ile: "ardents_2",
  titre: "La racine",
  tuile: "Trouvez assez de mandragore pour soigner la vallée.",
  recit: "Aucun voyageur n'est entré à Corvaux, et le mal y est quand même. La guérisseuse Hersende ne cherche pas d'où il vient : les malades font la queue à sa porte, et elle n'a presque plus de racine.",
  fin_texte: "Un berger a vu des hommes payés emporter la racine par sacs entiers, il y a deux ans. La vallée n'avait alors aucun malade : qui achetait déjà le remède ?",
  depart: { or: 50, bois: 25, nourriture: 28, population: 18, argile: 0 },
  age_depart: 2, base_depart: { maisons: 2 }, recherches_depart: ["argiliere1", "herboristerie1"], peur_depart: 25, influence_depart: { a: 25, m: 30, c: 35 },
  defaites: ["citadelle", "famine_totale", "peur", "faction"],
  saisons: { mode: "normal", debut_jour: 168 },
  carte: citadelle("ardents_2", 2),
  regions_visibles: [2, 17, 18, 1, 0, 15, 3, 5],
  cases_depart: [{ region: 17, niveau: 1 }, { region: 0, niveau: 1 }, { region: 18, niveau: 1 }, { region: 1, niveau: 1 }],
  paix_jours: 60, contact_jours: 45, bandes_max: [[0, 2], [1, 3]], plafond_cranes: [[0, 2], [1, 3]], surprises_max: 2, foyers: [33, 45],
  recherches_bloquees: { ids: ["age4"] },
  // D314 (Thomas, 30/12 : « On a immédiatement des zones infectées sur la production de nourriture et de bois. Les gens meurent
  // immédiatement ») : au départ, seule l'argile est malade, avec de quoi la soigner ; premier mort trois mois après l'infection
  maladie: { infectees: [{ region: 1 }], landes: [15, LANDE_FAMILLE], remedes: 2, rythme: { mort: 120, contagion: 150, max: 2 }, apparitions: { premier: 80, tousLes: [70, 100], max: 2 } },
  objectifs: [
    { id: "cueillettes", texte: "Bâtir deux Herboristeries sur les landes du nord", categorie: "ter", mesure: { type: "cueillettes", but: 2 }, action_attendue: "construction" },
    // D342 : les remèdes avant les champs, sinon cet objectif était déjà rempli en s'ouvrant
    { id: "remedes", texte: "Produire 6 remèdes à l'Herboristerie", categorie: "eco", mesure: { type: "remedes", but: 6 }, action_attendue: "construction" },
    // D441 (Thomas, 01/01/2027 : « Pense aux objectifs originaux ») : la récolte de nuit, les routes à fermer, la terre rendue à la lande
    { id: "recolte", texte: "Récolter neuf racines en trois nuits", categorie: "ter", mesure: { type: "recolte", but: 9, regions: [LANDE_FAMILLE, 15] }, action_attendue: "construction" },
    { id: "routes", texte: "Empêcher le mal d'atteindre la citadelle pendant quarante jours", categorie: "ter", mesure: { type: "routes_mal", but: 40, entrees: [4, 18, 0] }, action_attendue: "construction" },
    // D353, D354 (Thomas, 30/12) : l'Âge III plutôt que trois champs de plus ; il donne une deuxième escouade avant l'attaque finale
    { id: "age3", texte: "Atteindre l'Âge III", categorie: "eco", mesure: { type: "age", but: 3 }, action_attendue: "construction" },
    { id: "sacrifice", texte: "Laisser la corruption prendre une de vos régions, puis y planter la racine", categorie: "ter", mesure: { type: "sacrifice" }, action_attendue: "construction" },
  ],
  objectif_final: "Éliminer les trois bandes sorties des landes",
  objectif_final_mesure: { type: "attaque_detruite", attaques: ["nuit_recolte", "nuit_recolte_2", "nuit_recolte_3"] },
  objectif_final_action: "combat",
  attaques: [
    { id: "gardiens_lande", quand: "objectif", objectif: "cueillettes", delai_jours: 45, famille: "morts", cranes: 1, tuile: 15, but: "territoire" },
    { id: "lande_rouverte", quand: "objectif", objectif: "remedes", delai_jours: 35, famille: "morts", cranes: 2, tuile: 6, but: "territoire" },
    // elle menace l'Herboristerie pendant que le royaume se prépare à l'Âge III
    { id: "herboristerie_visee", quand: "objectif", objectif: "age3", delai_jours: 12, famille: "morts", cranes: 2, tuile: 6, but: "herboristerie", vise: 15, prioritaire: true },
    { id: "pillards_age3", quand: "objectif", objectif: "age3", delai_jours: 34, famille: "morts", cranes: 2, tuile: 20, but: "case_ressource", prioritaire: true },
    { id: "nuit_recolte_2", quand: "apres_evenement", evenement: "c2_nuit_recolte", delai_jours: 9, famille: "morts", cranes: 3, tuile: 6, but: "territoire", prioritaire: true },
    // elle sort de la région que le joueur a rendue à la lande
    { id: "nuit_recolte_3", quand: "apres_evenement", evenement: "c2_nuit_recolte", delai_jours: 16, famille: "morts", cranes: 3, tuile: 15, origine: "sacrifice", but: "citadelle", prioritaire: true },
    { id: "nuit_recolte", quand: "apres_evenement", evenement: "c2_nuit_recolte", delai_jours: 2, famille: "morts", cranes: 3, tuile: 15, but: "citadelle", prioritaire: true },
  ],
  evenements_cles: [
    { id: "c2_flacons", mois: 1 },
    { id: "c2_maison_lande", objectif: "cueillettes", moment: "debut", delai_jours: 30 },
    { id: "c2_remedes_intendant", objectif: "remedes", moment: "debut", delai_jours: 5 },
    { id: "c2_trous", objectif: "remedes", moment: "debut", delai_jours: 20 },
    { id: "c2_nuit_recolte", objectif: "sacrifice", moment: "fin", obligatoire_avant: "_fin" },
  ],
  evenements: [
    {
      id: "c2_flacons", t: "Les premiers flacons", th: "peuple", ty: "K", gravure: "cle_offrande",
      tx: "La guérisseuse Hersende a préparé des remèdes pour six malades, et onze attendent devant sa porte. Deux d'entre eux sont vos meilleurs bûcherons.",
      o: [
        ["Soigner d'abord les deux bûcherons", {}, {}, { gain: { bois: 10 }, retour: { jours: [5, 10], avec_morts: true, ecran: true, texte: "Vous avez soigné les deux bûcherons avant les autres. Une lavandière qui attendait dehors a perdu l'usage de ses mains." } }],
        ["Partager les doses et les repas", { nou: 8 }, {}, { retour: { jours: [30, 35], texte: "Les onze malades ont reçu une demi-dose et une soupe, car le pain manquait ce jour-là. Tous ont passé le mois." } }],
        ["Laisser les flacons sur la table", {}, {}, { mystere: { jours: [2, 4], issues: [
          { effets: { p: 1 }, texte: "Vous avez laissé les flacons sur la table, et les plus forts se sont servis. Un vieil homme est reparti sans rien." },
          { effets: { p: 1, c: 1 }, maladie: { infecter: 1 }, texte: "Vous avez laissé les flacons sur la table. Les malades les ont partagés seuls, trop peu pour chacun, et le mal a gagné une autre région." },
        ] } }],
      ],
    },
    {
      id: "c2_maison_lande", t: "La maison de la lande", th: "peuple", ty: "K", gravure: "lie_landes",
      tx: "Une famille vit au bord de la lande depuis trois générations et refuse qu'on y cueille. La guérisseuse Hersende ne connaît pas d'autre racine.",
      o: [
        ["Chasser la famille de la lande", {}, { p: 1, m: 1 }, { maladie: { cueillette: LANDE_FAMILLE }, retour: { jours: [25, 35], ecran: true, effets: { p: 1 }, texte: "Vous avez chassé la famille de la lande. Elle dort maintenant dans une grange, et ses trois enfants mendient à votre marché." } }],
        ["Acheter la maison de la famille", { or: 8 }, {}, { gain: { pop: 2 }, retour: { jours: [25, 35], texte: "Vous avez acheté la maison de la lande, et la famille vit à la citadelle. La grand-mère montre aux cueilleurs où creuser.", maladie: { remedes: 1 } } }],
        ["Attendre deux mois que la famille accepte", {}, { p: -1 }, { maladie: { lande_attente: { region: LANDE_FAMILLE, jours: 60 } }, retour: { jours: [25, 35], ecran: true, texte: "Vous avez attendu l'accord de la famille, et la guérisseuse Hersende a manqué de racine. Une région de plus est infectée.", maladie: { infecter: 1 } } }],
      ],
    },
    {
      // D419 (Thomas, 31/12) : chaque choix fait monter une faction
      id: "c2_remedes_intendant", t: "Les remèdes de l'intendant", th: "nob", ty: "K", gravure: "ari_tresor",
      tx: "L'intendant du duc n'est pas malade, mais il veut vous acheter deux remèdes d'avance. Un potier malade attend le sien devant l'Herboristerie.",
      o: [
        ["Vendre les deux remèdes à l'intendant", {}, { a: 2, p: 1 }, { gain: { or: 14 }, maladie: { remedes: -2 }, retour: { jours: [15, 25], ecran: true, texte: "L'intendant du duc garde ses deux remèdes dans un coffre. Le potier ne peut plus tenir ses outils, et son fils les vend au marché." } }],
        ["Lui servir une tisane sans racine", { nou: 6 }, { a: 1 }, { retour: { jours: [20, 30], texte: "L'intendant du duc boit sa tisane chaque matin et la trouve très efficace. Le potier a reçu le vrai remède, et il travaille de nouveau." } }],
        ["Laisser l'intendant choisir qui est soigné", {}, { a: 3 }, { retour: { jours: [20, 30], texte: "L'intendant du duc tient maintenant la liste des malades. Le cousin de son cocher est le premier, et le potier est le vingtième." } }],
      ],
    },
    {
      id: "c2_trous", t: "Les trous dans la lande", th: "peuple", ty: "K", gravure: "lie_friche",
      tx: "Vos cueilleurs trouvent des dizaines de trous rebouchés. Quelqu'un a déjà récolté la racine ici, bien avant eux.",
      o: [
        ["Creuser sous les anciens trous", { bois: 5 }, {}, { mystere: { jours: [2, 4], issues: [
          { maladie: { remedes: 2 }, texte: "Vos cueilleurs ont creusé plus profond. Les premiers venus avaient laissé des racines, assez pour deux remèdes." },
          { effets: { p: 1 }, morts: 1, texte: "Vos cueilleurs ont creusé plus profond. La terre s'est effondrée sur l'un d'eux, et des os sont remontés avec les pierres." },
        ] } }],
        ["Interroger les bergers", {}, {}, { retour: { jours: [20, 30], texte: "Vous avez interrogé les bergers. L'un d'eux se souvient d'hommes payés, il y a deux ans, et de sacs pleins de racines." } }],
      ],
    },
    {
      id: "c2_nuit_recolte", t: "La nuit de la récolte", th: "morts", ty: "K", gravure: "horde",
      tx: "La racine a pris dans votre région corrompue, et son cri a couru sous la terre. Des squelettes sortent des trois landes.",
      o: [["Défendre la citadelle", {}, {}]],
    },
  ],
  devoilement: [
    ...TOUT_OUVERT,
    fiche("herboristerie_hiver", "L'Herboristerie en hiver", "La mandragore ne pousse pas en hiver : l'Herboristerie ne prépare alors aucun remède. Gardez-en quelques-uns avant la neige. La réserve en contient dix au plus.", { objectif: "remedes", moment: "debut" }, "lie_landes"),
    fiche("recolte_nuit", "La récolte de nuit", "La racine se cueille la nuit, et elle crie. Avant chaque racine, le tableau montre combien de squelettes se réveilleront si vous arrêtez là. Il en faut neuf en trois nuits.", { objectif: "recolte", moment: "debut" }, "lie_landes"),
    fiche("routes_mal", "Les routes du mal", "Le mal montre la route qu'il va prendre. Touchez la pastille d'une route pour la fermer, trois à la fois au plus. Une région coupée ne produit plus rien.", { objectif: "routes", moment: "debut" }, "lie_friche"),
    fiche("terre_rendue", "Une région à perdre", "Les deux landes sont presque vides, et la racine ne pousse que sur un sol maudit. Touchez une région bâtie, puis « Rendre à la lande ». Le dernier soir, des squelettes sortiront aussi de là.", { objectif: "sacrifice", moment: "debut" }, "lie_landes"),
  ],
};
