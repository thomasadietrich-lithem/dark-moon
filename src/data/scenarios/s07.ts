/** Campagne 2, chapitre 2, « La racine » (D233). Textes : narration/c2/c2_ch2.json (fil NARRATION). */
import type { Scenario } from "./s01";
import { CAMPAGNE, TOUT_OUVERT, citadelle, fiche } from "./c2";

const LANDE_FAMILLE = 6;

export const S07: Scenario = {
  id: "s07", revision: 5, campagne: CAMPAGNE, mission: 7, ile: "ardents_2",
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
  recherches_bloquees: { ids: ["age3"] },
  // D314 (Thomas, 30/12 : « On a immédiatement des zones infectées sur la production de nourriture et de bois. Les gens meurent
  // immédiatement ») : au départ, seule l'argile est malade, avec de quoi la soigner ; premier mort trois mois après l'infection
  maladie: { infectees: [{ region: 1 }], landes: [15, LANDE_FAMILLE], remedes: 2, recolte_lente: true, rythme: { mort: 120, contagion: 150, max: 2 }, apparitions: { premier: 80, tousLes: [70, 100], max: 2 } },
  objectifs: [
    { id: "cueillettes", texte: "Bâtir deux Herboristeries sur les landes du nord", categorie: "ter", mesure: { type: "cueillettes", but: 2 }, action_attendue: "construction" },
    // D319 (Thomas, 30/12) : un objectif d'économie par chapitre, « parce que sinon, on n'y pense pas forcément »
    { id: "champs", texte: "Bâtir trois Champs de blé", categorie: "eco", mesure: { type: "construit", id: "champs", but: 3 }, action_attendue: "construction" },
    { id: "moulin", texte: "Rechercher le Moulin pour moudre plus de grain", categorie: "eco", mesure: { type: "recherche", id: "moulin1" }, action_attendue: "construction" },
    { id: "remedes", texte: "Produire 10 remèdes à l'Herboristerie", categorie: "eco", mesure: { type: "remedes", but: 10 }, action_attendue: "construction" },
  ],
  objectif_final: "Éliminer les squelettes qui marchent sur la citadelle",
  objectif_final_mesure: { type: "attaque_detruite", attaque: "nuit_recolte" },
  objectif_final_action: "combat",
  attaques: [
    { id: "gardiens_lande", quand: "objectif", objectif: "cueillettes", delai_jours: 45, famille: "morts", cranes: 1, tuile: 15, but: "territoire" },
    { id: "lande_rouverte", quand: "objectif", objectif: "remedes", delai_jours: 35, famille: "morts", cranes: 2, tuile: 6, but: "territoire" },
    { id: "nuit_recolte_2", quand: "apres_evenement", evenement: "c2_nuit_recolte", delai_jours: 6, famille: "morts", cranes: 2, tuile: 6, but: "territoire" },
    { id: "nuit_recolte", quand: "apres_evenement", evenement: "c2_nuit_recolte", delai_jours: 2, famille: "morts", cranes: 3, tuile: 15, but: "citadelle", prioritaire: true },
  ],
  evenements_cles: [
    { id: "c2_flacons", mois: 1 },
    { id: "c2_maison_lande", objectif: "cueillettes", moment: "debut", delai_jours: 30 },
    { id: "c2_racines_marche", objectif: "cueillettes", moment: "debut", delai_jours: 65 },
    { id: "c2_trous", objectif: "remedes", moment: "debut", delai_jours: 20 },
    { id: "c2_nuit_recolte", objectif: "remedes", moment: "fin", obligatoire_avant: "_fin" },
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
        ["Renoncer à cette lande", {}, { p: -1 }, { maladie: { lande_perdue: LANDE_FAMILLE }, retour: { jours: [25, 35], ecran: true, texte: "Vous avez renoncé à la lande, et la guérisseuse Hersende a manqué de racine. Une région de plus est infectée.", maladie: { infecter: 1 } } }],
      ],
    },
    {
      id: "c2_racines_marche", t: "Les racines du marché", th: "peuple", ty: "K", gravure: "peu_paysanne",
      tx: "Des enfants vendent au marché un panier de racines ramassées sur la lande. La guérisseuse Hersende en reconnaît la moitié, mais pas les autres.",
      o: [
        ["Acheter tout le panier", { or: 5 }, {}, { mystere: { jours: [3, 6], issues: [
          { maladie: { remedes: 3 }, texte: "Vous avez acheté tout le panier. Les racines étaient bonnes, et la guérisseuse Hersende en a tiré trois remèdes." },
          { effets: { p: 1 }, morts: 2, maladie: { remedes: 1 }, texte: "Vous avez acheté tout le panier. La moitié des racines étaient du poison, et deux malades en sont morts." },
        ] } }],
        ["Trier les racines une par une", { nou: 7 }, {}, { maladie: { remedes: 1 }, retour: { jours: [15, 25], texte: "La guérisseuse Hersende a trié le panier pendant deux jours. Elle a gardé une racine sur deux et brûlé les autres." } }],
        ["Renvoyer les enfants", {}, { p: 1 }, { retour: { jours: [15, 25], texte: "Vous avez renvoyé les enfants. Ils ont vendu leur panier dans la rue, et trois familles s'en sont rendues malades.", effets: { p: 1 } } }],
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
      tx: "Les cueilleurs ont arraché trop de racines en un jour. Des squelettes sortent de la lande et marchent vers la citadelle.",
      o: [["Défendre la citadelle", {}, {}]],
    },
  ],
  devoilement: [
    ...TOUT_OUVERT,
    fiche("lande_epuisee", "Une lande s'épuise", "Chaque récolte use la lande, et ses fruits jaunes disparaissent un à un sur la carte. Une lande sans fruits ne donne presque plus rien. Touchez l'Herboristerie pour ralentir la récolte et faire durer la lande.", { objectif: "remedes", moment: "debut" }, "lie_landes"),
  ],
};
