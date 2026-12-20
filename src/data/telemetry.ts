/**
 * Réglages des statistiques de jeu (`src/telemetry/telemetry.ts`, Thomas, 2026-12-20). `url` : l'adresse
 * `…/api/events` affichée par la mise à jour GitHub « Mettre AWS a jour » (sortie « AdresseEvenements » de la pile
 * « mooncrown-stats ») ; vide, rien n'est jamais demandé ni envoyé.
 */
export const TELEMETRY = {
  url: "https://d1069vnxz1ytdz.cloudfront.net/api/events",
  /** Envoi par lots de 25 événements au plus. */
  batchSize: 25,
  /** Sans réseau : 500 événements gardés au plus (les plus anciens partent). */
  maxQueue: 500,
  /** Un essai d'envoi toutes les 30 secondes. */
  flushSeconds: 30,
  /** Un relevé de la partie tous les 90 jours de jeu (une saison). */
  releveJours: 90,
};
