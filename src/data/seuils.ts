/**
 * Seuils de criticité (Thomas, 2026-12-16) : 50 %, 70 % et 90 % (Chaos), pour la Peur et pour l'influence des factions.
 * Les effets en jeu de chaque palier restent à régler ; pour l'instant ils changent l'affichage.
 */
export const SEUILS = [50, 70, 90] as const;

/** Palier atteint : 0 (calme) à 3 (chaos). */
export function palier(v: number): number {
  return SEUILS.filter((s) => v >= s).length;
}

export const PALIERS_PEUR = [
  { seuil: 50, nom: "Inquiétude", texte: "Les villageois murmurent, les rumeurs courent de case en case." },
  { seuil: 70, nom: "Terreur", texte: "On barricade les portes la nuit, des familles fuient la citadelle." },
  { seuil: 90, nom: "Chaos", texte: "Le royaume vacille : à 100 %, il sombre." },
];

export const PALIERS_INFLUENCE = [
  { seuil: 50, nom: "Ambition", texte: "La faction réclame des faveurs." },
  { seuil: 70, nom: "Pression", texte: "La faction menace de se soulever." },
  { seuil: 90, nom: "Chaos", texte: "Au-delà de 100 %, elle prend le pouvoir et la partie est perdue." },
];
