/**
 * D11 (Thomas, 2026-12-24 11 h 43 : patrouille_v5 « ok » ; règles dans claude/BRIEF_TROUPES.md §16) : une escouade au
 * repos sur une case qui ne produit rien envoie 2 soldats fouiller la case voisine la plus proche (explorable, non
 * fermée). Tous les 10 jours, explorer cette case coûte 20 % de moins, 3 fois au plus. La patrouille rentre dès qu'on
 * donne un ordre de marche ou qu'un combat commence ; les remises déjà gagnées restent sur la case.
 */
export const PATROUILLE = { jours: 10, remise: 0.2, max: 3, soldats: 2 };

export interface Patrouille {
  /** Case voisine fouillée. */
  cible: number;
  /** Jours de fouille depuis la dernière remise. */
  jours: number;
}

export interface EscouadePatrouille { id: number; tuile: number; vers?: number; pv?: number }

export interface MondePatrouille {
  voisins(id: number): number[];
  /** Case encore sous la brume, explorable depuis nos cases, ni fermée ni grisée. */
  explorable(id: number): boolean;
  /** La case de l'escouade produit quelque chose (bâtiment de production, citadelle) : pas de patrouille. */
  produit(id: number): boolean;
  /** L'escouade combat ou soutient un combat voisin. */
  engagee(e: EscouadePatrouille): boolean;
  distance(a: number, b: number): number;
}

/** Prix d'exploration après `n` remises. */
export function prixRemise(or: number, n: number): number {
  return Math.round(or * (1 - PATROUILLE.remise * Math.min(PATROUILLE.max, Math.max(0, n))));
}

/** Case que l'escouade irait fouiller, ou null si elle ne patrouille pas. */
export function cibleDe(e: EscouadePatrouille, remises: Record<number, number>, m: MondePatrouille): number | null {
  if (e.vers !== undefined || (e.pv ?? 1) <= 0 || m.produit(e.tuile) || m.engagee(e)) return null;
  const v = m.voisins(e.tuile).filter((x) => m.explorable(x) && (remises[x] ?? 0) < PATROUILLE.max);
  if (!v.length) return null;
  return v.sort((a, b) => m.distance(e.tuile, a) - m.distance(e.tuile, b) || a - b)[0];
}

/**
 * Avance les patrouilles de `dj` jours. Une escouade qui ne patrouille plus perd sa patrouille (elle rentre) ; une
 * patrouille qui change de case repart de zéro. Renvoie les cases qui viennent de gagner une remise.
 */
export function avancerPatrouilles(
  patrouilles: Record<number, Patrouille>, remises: Record<number, number>, escouades: EscouadePatrouille[], dj: number, m: MondePatrouille,
): number[] {
  const gagnees: number[] = [];
  const vivantes = new Set<number>();
  for (const e of escouades) {
    const c = cibleDe(e, remises, m);
    if (c === null) { delete patrouilles[e.id]; continue; }
    vivantes.add(e.id);
    let p = patrouilles[e.id];
    if (!p || p.cible !== c) p = patrouilles[e.id] = { cible: c, jours: 0 };
    p.jours += dj;
    if (p.jours >= PATROUILLE.jours) {
      p.jours -= PATROUILLE.jours;
      remises[c] = Math.min(PATROUILLE.max, (remises[c] ?? 0) + 1);
      gagnees.push(c);
    }
  }
  for (const id of Object.keys(patrouilles)) if (!vivantes.has(Number(id))) delete patrouilles[Number(id)];
  return gagnees;
}
