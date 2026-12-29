/**
 * D246, D258 (fil TROUPES, accord de Thomas le 28/12 17 h 32) : orientation des figures sur 16 crans et poses de mêlée.
 * D270, D272 (Thomas, 29/12) : pas de marche, et rotation à vitesse fixe dans le temps (plus « un cran par image »).
 * Sans dessin ni image : testable seul.
 */

/** Cran d'orientation (0 vers le bas, 4 à gauche, 8 vers le haut, 12 à droite) d'une direction (dx, dy), y vers le bas. */
export function cranDe(dx: number, dy: number): number {
  return ((Math.round(Math.atan2(-dx, dy) / (Math.PI / 8)) % 16) + 16) % 16;
}

/**
 * D272 (Thomas, 29/12 : « Avant de se décider à venir sur la tuile, ils ont tous regardé dans la direction opposée. Il
 * n'y a pas de fluidité entre chaque phase d'animation ») : chaque figure garde UN seul cap, partagé par toutes ses façons
 * d'être dessinée (au repos, en annonce, en colonne), et tourne à vitesse fixe dans le temps : ~0,7 s pour un demi-tour,
 * quel que soit le nombre d'images par seconde ou de passes de dessin. Sans cible, elle garde son cap.
 */
export const CRANS_PAR_SECONDE = 12;
const CAPS = new Map<string, { k: number; t: number }>();
export function cranLisse(cle: string, cible: number | undefined, t?: number): number {
  const e = CAPS.get(cle);
  if (!e) {
    const k = cible ?? 0;
    CAPS.set(cle, { k, t: t ?? 0 });
    if (CAPS.size > 4000) CAPS.delete(CAPS.keys().next().value!);
    return k;
  }
  if (cible !== undefined) {
    // sans horloge (essais) : un cran par appel ; avec horloge : CRANS_PAR_SECONDE, et rien de plus dans la même image
    const pas = t === undefined ? 1 : Math.min(8, Math.max(0, t - e.t) * CRANS_PAR_SECONDE);
    const d = ((cible - e.k + 24) % 16) - 8;
    const dd = d === -8 ? 8 : d;
    e.k = (e.k + Math.sign(dd) * Math.min(Math.abs(dd), pas) + 16) % 16;
  }
  if (t !== undefined) e.t = t;
  return Math.round(e.k) % 16;
}
/** Cap actuel d'une figure, s'il est connu (pour garder le même au repos). */
export function cranActuel(cle: string): number | undefined {
  const e = CAPS.get(cle);
  return e ? Math.round(e.k) % 16 : undefined;
}

/** Pose d'un homme en mêlée (D258) : cycle de 1,1 s, élan puis coup, garde le reste du temps. */
export function poseMelee(t: number, decalage: number): number {
  const u = (((t + decalage) / 1.1) % 1 + 1) % 1;
  return u >= 0.45 && u < 0.68 ? 2 : u >= 0.68 && u < 0.9 ? 1 : 0;
}

/** Poses des planches d'orientation : garde, coup, élan, puis (D270) pied gauche en avant, pied droit en avant. */
export const POSE = { garde: 0, coup: 1, elan: 2, pas1: 3, pas2: 4 } as const;
/**
 * D270 (Thomas, 29/12 : « animer légèrement leurs pieds quand ils se promènent ») : en marche, un pas toutes les 0,32 s
 * (gauche, appui, droite, appui) ; chaque figure a son propre décalage. `poses` = nombre de poses de la planche (3 sans pas).
 */
export function poseMarche(t: number, decalage: number, poses = 5): number {
  if (poses < 5) return POSE.garde;
  const u = (((t + decalage) / 1.28) % 1 + 1) % 1;
  return u < 0.25 ? POSE.pas1 : u >= 0.5 && u < 0.75 ? POSE.pas2 : POSE.garde;
}
