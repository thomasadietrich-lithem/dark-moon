/**
 * Parties du jour du mode libre (fil MODE LIBRE, Thomas, 2026-12-21 ; maquette v8 de l'écran validée pour le code).
 * Trois places sur la carte de la région ; chacune se renouvelle une fois par jour, à une heure tirée dans son
 * créneau, la même pour tous les joueurs. Une partie vit 24 h ; une partie commencée reste jouable jusqu'au bout.
 */

/** Créneaux de renouvellement (heures de Paris, début inclus, fin exclue) : matin, après-midi, soir. */
export const CRENEAUX: [number, number][] = [[6, 10], [13, 17], [19, 23]];

/** Niveau de chaque place : une douce, une normale, une rude chaque jour (1 = douce, 3 = rude). */
export const NIVEAU_PLACE = [1, 2, 3];

/** Décalage de l'heure de Paris sur le temps universel (heures) : les créneaux tombent aux mêmes heures pour tous. */
export const DECALAGE_H = 1;

/**
 * D389, D394 (Thomas, 2026-12-31 : « on commence très souvent au même endroit ») : régions de départ visées à tour de rôle
 * par les parties du jour, voisines éloignées dans la liste ; graines essayées pour tomber sur la bonne.
 */
export const TOUR_DEPARTS: [ile: string, region: number][] = [
  ["", 27], ["plaine_3_libre", 1], ["", 5], ["plaine_3_libre", 25], ["", 38], ["plaine_3_libre", 30], ["", 12], ["plaine_3_libre", 48],
  ["", 25], ["plaine_3_libre", 6], ["", 18], ["plaine_3_libre", 42], ["", 42], ["plaine_3_libre", 2], ["", 2], ["plaine_3_libre", 15],
  ["", 28], ["plaine_3_libre", 12], ["", 37], ["plaine_3_libre", 40],
];
export const ESSAIS_DEPART = 48;

/** Durée de vie d'une partie du jour, en heures. */
export const DUREE_H = 24;

/**
 * Emplacements possibles des pastilles sur la carte de la région (repère 572 × 330, centre de la pastille), loin des
 * bords et du fleuve. Chaque place a les siens, dans son tiers de la carte : à gauche en haut, au centre en bas, à
 * droite en haut, pour que les noms ne se chevauchent jamais. La partie en tire un.
 */
export const EMPLACEMENTS: [number, number][][] = [
  [[150, 110], [185, 130], [125, 160]],
  [[330, 240], [305, 235], [355, 245]],
  [[470, 100], [450, 125], [490, 90]],
];

/** Gravures (art/gravures) qui illustrent les pastilles, tirées par la graine. */
export const GRAVURES_LIBRE = ["rats", "horde", "conseil", "guetteur", "lac", "voyageurs", "four", "passeur", "cairn", "puits", "solstice", "registre"];

/** Mode admin (D40) : exemples montrés par intrigue, graines essayées pour les trouver, jours du calendrier. */
export const EXEMPLES_TIRAGE = 6;
export const ESSAIS_TIRAGE = 100;
export const JOURS_CALENDRIER = 7;
/** Mode admin : nombre de graines essayées pour en trouver une de l'intrigue choisie (une sur douze environ). */
export const ESSAIS_HASARD = 400;
