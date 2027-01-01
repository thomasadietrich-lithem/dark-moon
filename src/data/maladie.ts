/** Réglages du mal des ardents (campagne 2, D233) : régions infectées, remèdes, Cueillettes. Règles dans src/core/maladie.ts. */

import type { Prix } from "./batiments";
export const MALADIE = {
  /** Remèdes pour soigner une région, le même partout (D347, Thomas, 30/12 : « 4 fioles ça coûte trop cher »). */
  soin: 2,
  /** Une région infectée perd un habitant tous les N jours (réglable par chapitre : `rythme`, D306). */
  mortTousLes: 60,
  /** Au bout de N jours sans soin, puis tous les N jours, le mal gagne une région voisine. */
  contagion: 120,
  /** Habitants malades comptés par région infectée (objectif « en bonne santé »). */
  maladesParRegion: 2,
  /** Peur : une région de plus infectée, une région brûlée. */
  peurInfection: 3,
  /** Peur : une région soignée rassure autant que sa maladie avait effrayé. */
  peurSoin: 3,
  peurBruler: 10,
  /** Sans soin, le mal finit par s'éteindre de lui-même au bout de N jours (sans quoi des landes vidées bloquent la partie). */
  finSeule: 180,
  /** Personne ne pouvait tomber malade : on réessaie après ce nombre de jours. */
  reessai: 12,
} as const;

/**
 * Herboristerie (D302, D304, Thomas, 2026-12-30 : « il vaut mieux installer l'herboristerie sur la tuile sur laquelle on doit
 * récolter les remèdes ») : bâtie sur une lande à mandragore, qui n'a pas besoin d'être revendiquée mais doit toucher une de
 * vos régions ou une autre Herboristerie. Elle demande la recherche `recherche`.
 */
export const HERBORISTERIE = { id: "herboristerie", recherche: "herboristerie1", prix: { or: 12, bois: 15 }, duree: 18 } as const;

/** Maison de soins (chapitres 4 et 5) : elle loge les lépreux et les malades des régions voisines. La réparer coûte moitié prix. */
export const MAISON_SOINS: { id: string; prix: Prix; duree: number; reparer: Prix; dureeReparer: number } = { id: "maison_soins", prix: { bois: 20, argile: 10 }, duree: 25, reparer: { bois: 10, argile: 5 }, dureeReparer: 15 };

/**
 * Récolte de l'Herboristerie (D351, D359, D360, accord de Thomas le 30/12, « Ok pour la production ») : comme un Champ de blé. Un remède tous les `jours`,
 * rien en hiver, pas de vitesse à choisir, pas de lande qui s'épuise ; la réserve s'arrête à `reserve`.
 */
export const CUEILLETTE = { jours: 20, reveil: 0.1, reserve: 10 };

/** Familles malades enfuies d'un village brûlé (chapitre 1) : jours dans une région avant qu'elle tombe malade, puis de marche vers la suivante. */
export const FAMILLES = { sejour: 26, marche: 12, /** À bout de forces après tant de régions traversées, elle reste où elle est. */ etapes: 3 };
/** Squelettes qui poursuivent une des familles enfuies : crânes, et jours près d'elle avant qu'elle meure. */
export const POURSUITE = { cranes: 2, jours: 6, peur: 4 };
/** La nuit des morts : jours après les rechutes (trop peu de remèdes d'ici là pour soigner partout), jours au moins pour s'y préparer, bandes au plus et leurs crânes, crânes de celles des landes. */
export const NUIT_MORTS = { delai: 26, mini: 12, bandes: 3, cranes: 2, landes: [3, 2] };
/** Deux ponts à tenir (chapitre 3) : jours à tenir, jours sans escouade avant que les malades passent, jours avant d'autres malades si les deux ponts sont passés. */
export const PONTS_GARDES = { jours: 45, patience: 20, retour: 12 };
/** Les visions (chapitre 3) : jours de flèche et de marche (ceux d'une vraie bande de squelettes), jours sur vos terres avant de s'effacer, Peur alors ; crânes des vraies bandes. */
export const VISIONS = { annonce: 4, marche: 22, sejour: 6, peur: 2, cranes: 2 };
/** La marche des malades (chapitre 3) : jours entre l'arrivée des soldats et le départ du groupe, jours de marche, jours sur une région avant qu'elle tombe malade, remèdes que la guérisseuse leur donne à l'arrivée. */
export const MARCHE = { elan: 1, marche: 5, sejour: 24, remedes: 6 };
/** Squelettes installés sur une Herboristerie : jours avant qu'elle soit détruite. */
export const HERBO_TIENT = 20;
/** Un village fermé où des squelettes sont passés perd un malade (au plus ce nombre) et ouvre plus tard, de tant de jours. */
export const BARRIERE = { retard: 25, morts: 2 };
/** Les feux de Corvaux (chapitre 1) : jours avant la première nuit, jours entre les feux et la nuit ensuite (le temps de venir de la citadelle), crânes de la bande, nuits manquées après lesquelles le village ouvre quand même. */
export const FEUX = { premiere: 30, soir: 28, cranes: 2, manquees: 3 };
/** Le premier malade (chapitre 1) : crânes réveillés par une erreur, erreurs qui en réveillent, jours après le dernier indice avant que le guide montre la région. */
export const MALADE = { cranes: 1, reveils: 3, aide: 60 };
