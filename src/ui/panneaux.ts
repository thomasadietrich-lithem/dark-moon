/**
 * Un seul grand panneau ouvert à la fois (Thomas, 2026-12-17 20 h 57) : menu, économie,
 * influence et arbre technologique. Ouvrir l'un ferme les autres.
 */
const fermetures = new Map<string, () => void>();

export function enregistrerPanneau(nom: string, fermer: () => void): void {
  fermetures.set(nom, fermer);
}

export function ouvrirSeul(nom: string): void {
  for (const [n, f] of fermetures) if (n !== nom) f();
}
