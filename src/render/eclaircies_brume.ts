/**
 * Vent et éclaircies de la brume (Thomas, 2026-12-23 : « les nuages doivent se mouvoir dans une direction », « les zones
 * d'éclaircie ne doivent pas être sur l'ensemble de la carte, mais apparaître et disparaître naturellement », niveau
 * discret). Trois éclaircies au plus naissent sur des terres cachées, glissent avec le vent et se referment : on y
 * devine le terrain, un peu mieux quand on zoome.
 */
export interface Eclaircie { x: number; y: number; r: number; a: number }
export interface Vue { x0: number; y0: number; x1: number; y1: number; zoom: number }
type Point = { x: number; y: number };

/** Vent, en points de carte par seconde : vers l'est, un peu vers le sud. */
export const VENT = { x: 9, y: 2.5 };
const NOMBRE = 3;
/** Durée de vie d'une éclaircie et de ses fondus, en secondes. */
const VIE = 21, OUVERTURE = 6, FERMETURE = 7;
/** Attente avant la suivante, à la même place dans la liste. */
const PAUSE: [number, number] = [3, 10];
// D48 (Thomas, 2026-12-24 : « une petite partie » de la case, jamais toute la case ; plus opaque, pour qu'on distingue
// d'un coup d'œil l'exploré de l'inexploré) : avant, 105 à 165 points et 30 à 46 % de transparence
const RAYON: [number, number] = [36, 56];
/** Transparence au cœur d'une éclaircie : vue entière, puis de près. */
const FORCE: [number, number] = [0.15, 0.22];

const doux = (v: number): number => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); };
const entre = ([a, b]: [number, number], v: number): number => a + (b - a) * v;

export class EclairciesBrume {
  private places: { nee: number; x: number; y: number; r: number }[];
  private dernier: number | null = null;

  /** hasard : effet d'image seulement, sans lien avec la partie. */
  constructor(private hasard: () => number = Math.random) {
    this.places = Array.from({ length: NOMBRE }, (_, i) => ({ nee: 1 + i * 8, x: 0, y: 0, r: 0 }));
  }

  /** Éclaircies à l'instant t. cachees : centres des terres sous la brume. */
  maj(t: number, cachees: Point[], vue: Vue): Eclaircie[] {
    // la page revient d'un long sommeil : on repart d'une brume fermée
    if (this.dernier !== null && Math.abs(t - this.dernier) > VIE) this.places.forEach((p, i) => { p.nee = t + 1 + i * 8; p.r = 0; });
    else if (this.dernier === null) this.places.forEach((p) => { p.nee += t; });
    this.dernier = t;
    const force = entre(FORCE, doux((vue.zoom - 0.9) / 1.4));
    const vives: Eclaircie[] = [];
    for (const p of this.places) {
      if (t < p.nee) continue;
      if (!p.r && !this.placer(p, cachees, vue)) { p.nee = t + 2; continue; }
      const age = t - p.nee;
      if (age >= VIE) { p.nee = t + entre(PAUSE, this.hasard()); p.r = 0; continue; }
      vives.push({ x: p.x + VENT.x * age, y: p.y + VENT.y * age, r: p.r, a: force * doux(age / OUVERTURE) * doux((VIE - age) / FERMETURE) });
    }
    return vives;
  }

  /** Une terre cachée, à l'écran s'il y en a, loin des autres éclaircies ; le vent la fait passer au milieu de sa vie. */
  private placer(p: { x: number; y: number; r: number }, cachees: Point[], v: Vue): boolean {
    const libres = cachees.filter((c) => this.places.every((o) => o === p || !o.r || Math.hypot(o.x - c.x, o.y - c.y) > 260));
    const vues = libres.filter((c) => c.x > v.x0 && c.x < v.x1 && c.y > v.y0 && c.y < v.y1);
    const choix = vues.length ? vues : libres;
    if (!choix.length) return false;
    const c = choix[Math.floor(this.hasard() * choix.length)];
    p.x = c.x - (VENT.x * VIE) / 2;
    p.y = c.y - (VENT.y * VIE) / 2;
    p.r = entre(RAYON, this.hasard());
    return true;
  }
}

/**
 * La texture peinte est plus sombre sur ses bords : en glissant, elle laisserait voir un pli. On en retire les grandes
 * différences de clarté ; le shader remet un léger assombrissement au bord de la carte, qui lui ne bouge pas.
 */
export function nuagesUnis(tex: HTMLImageElement): HTMLCanvasElement {
  const W = tex.width, H = tex.height;
  const toile = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return [c, c.getContext("2d", { willReadFrequently: true })!];
  };
  const [petit, gp] = toile(16, 9);
  gp.imageSmoothingQuality = "high";
  gp.drawImage(tex, 0, 0, 16, 9);
  const [, gf] = toile(W, H);
  gf.imageSmoothingQuality = "high";
  gf.drawImage(petit, 0, 0, W, H);
  const [sortie, gs] = toile(W, H);
  gs.drawImage(tex, 0, 0);
  const flou = gf.getImageData(0, 0, W, H).data, img = gs.getImageData(0, 0, W, H), d = img.data;
  const moy = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) moy[k] += flou[i + k];
  for (let k = 0; k < 3; k++) moy[k] /= W * H;
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = (d[i + k] * moy[k]) / Math.max(1, flou[i + k]);
  // raccord sans couture : près d'un bord, l'image se fond dans elle-même décalée d'une moitié (en largeur, puis en hauteur)
  const fondre = (n: number, autre: (x: number, y: number) => number, rang: (x: number, y: number) => number): void => {
    const s = d.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const r = rang(x, y), w = doux(Math.min(r, n - 1 - r) / (n * 0.22));
      if (w >= 1) continue;
      const i = (y * W + x) * 4, j = autre(x, y) * 4;
      for (let k = 0; k < 3; k++) d[i + k] = s[i + k] * w + s[j + k] * (1 - w);
    }
  };
  fondre(W, (x, y) => y * W + ((x + W / 2) % W), (x) => x);
  fondre(H, (x, y) => ((y + H / 2) % H) * W + x, (_, y) => y);
  gs.putImageData(img, 0, 0);
  return sortie;
}
