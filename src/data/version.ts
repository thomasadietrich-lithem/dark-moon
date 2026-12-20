/** Numéro de sauvegarde : à augmenter quand le format change (socle §4). */
/**
 * Version des sauvegardes. C431 (audit M6, 2026-12-20) : 2 = tours de guet, flèche d'annonce des bandes ;
 * une sauvegarde v1 est migrée (champs manquants remis par défaut), toute autre version est refusée proprement.
 */
export const SAVE_VERSION = 2;
export const SAVE_VERSIONS_LUES = [1, 2];
