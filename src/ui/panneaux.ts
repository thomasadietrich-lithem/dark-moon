/**
 * Un seul grand panneau ouvert à la fois (Thomas, 2026-12-17 20 h 57) : menu, économie,
 * influence et arbre technologique. Ouvrir l'un ferme les autres.
 */
const fermetures = new Map<string, () => void>();

export function enregistrerPanneau(nom: string, fermer: () => void): void {
  fermetures.set(nom, fermer);
}

/** Ouverture d'un grand panneau : le son « ouvrir » remplace le clic (fil SONS, 2026-12-19). */
export let quandOuvre: (() => void) | null = null;
export function surOuverture(f: () => void): void { quandOuvre = f; }
export function ouvrirSeul(nom: string): void {
  quandOuvre?.();
  for (const [n, f] of fermetures) if (n !== nom) f();
}
