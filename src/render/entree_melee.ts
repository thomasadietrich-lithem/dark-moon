/**
 * Entrée en mêlée (contrôle large du 1/1/2027, partie libre « La tour ») : une troupe arrêtée en marche par une bande
 * courait tout droit vers le centre de la région du combat, parfois par-dessus un lac. Si l'eau coupe la ligne droite,
 * elle suit un vrai chemin, par la terre et les ponts. Aucun accès à la carte ici : tout est passé en paramètre.
 */
export type Point = [number, number];
export type Chemin = { pts: Point[]; cum: number[] };

/** Longueur d'eau (unités de carte) sous la ligne droite de p à q. */
export function eauSurLigne(p: Point, q: Point, surEau: (x: number, y: number) => boolean): number {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(d / 3);
  let eau = 0;
  for (let i = 1; i < n; i++) if (surEau(p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n)) eau++;
  return n ? (eau * d) / n : 0;
}

/** D'où part un camp : le milieu de ses troupes, ou la première d'entre elles si ce milieu tombe dans l'eau. */
export function departCamp(places: (Point | undefined)[], surEau: (x: number, y: number) => boolean): Point | undefined {
  const v = places.filter((p): p is Point => !!p);
  if (!v.length) return undefined;
  const m: Point = [v.reduce((s, p) => s + p[0], 0) / v.length, v.reduce((s, p) => s + p[1], 0) / v.length];
  return v.length > 1 && surEau(m[0], m[1]) ? v[0] : m;
}

/** Essais avant de renoncer : la carte peut remettre un calcul de chemin à l'image suivante. */
const ESSAIS = 60;
const SEUIL_EAU = 6;

/** Le détour de chaque camp de chaque combat, calculé une fois. */
export class EntreesMelee {
  private faits = new Map<string, Chemin | null>();
  private essais = new Map<string, number>();

  vider(): void { this.faits.clear(); this.essais.clear(); }

  /** Le chemin à suivre de `o` à `but`, ou null si la ligne droite convient (terre ferme, ou aucun passage). */
  detour(cle: string, o: Point, but: Point, surEau: (x: number, y: number) => boolean, chemin: () => Chemin): Chemin | null {
    const deja = this.faits.get(cle);
    if (deja !== undefined) return deja;
    if (this.faits.size > 200) this.vider();
    let r: Chemin | null = null;
    if (eauSurLigne(o, but, surEau) > SEUIL_EAU) {
      const ch = chemin(), fin = ch.pts[ch.pts.length - 1];
      if (fin && ch.cum[ch.cum.length - 1] > 0 && Math.hypot(fin[0] - but[0], fin[1] - but[1]) < 20) r = ch;
      else {
        const n = (this.essais.get(cle) ?? 0) + 1;
        this.essais.set(cle, n);
        if (n < ESSAIS) return { pts: [o, o], cum: [0, 0] };   // elle attend sur place
      }
    }
    this.faits.set(cle, r);
    return r;
  }
}
