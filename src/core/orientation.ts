/**
 * D246, D258 (fil TROUPES, accord de Thomas le 28/12 17 h 32) : orientation des figures sur 16 crans et poses de mêlée.
 * Sans dessin ni image : testable seul.
 */

/** Cran d'orientation (0 vers le bas, 4 à gauche, 8 vers le haut, 12 à droite) d'une direction (dx, dy), y vers le bas. */
export function cranDe(dx: number, dy: number): number {
  return ((Math.round(Math.atan2(-dx, dy) / (Math.PI / 8)) % 16) + 16) % 16;
}
/** Dernier cran dessiné par figure : en marche, jamais plus d'un cran par image (D246). */
const CRANS = new Map<string, number>();
export function cranLisse(cle: string, cible: number): number {
  const k = CRANS.get(cle);
  if (k === undefined) { CRANS.set(cle, cible); return cible; }
  const d = ((cible - k + 24) % 16) - 8;
  const n = d === 0 ? k : (k + Math.sign(d) + 16) % 16;
  CRANS.set(cle, n);
  if (CRANS.size > 4000) CRANS.delete(CRANS.keys().next().value!);
  return n;
}
/** Pose d'un homme en mêlée (D258) : cycle de 1,1 s, élan puis coup, garde le reste du temps. */
export function poseMelee(t: number, decalage: number): number {
  const u = (((t + decalage) / 1.1) % 1 + 1) % 1;
  return u >= 0.45 && u < 0.68 ? 2 : u >= 0.68 && u < 0.9 ? 1 : 0;
}

