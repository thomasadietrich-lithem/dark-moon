/**
 * Effets du brouillard (v0.0.6) :
 * - sur les cases voisines d'une case découverte, le nuage s'éclaircit très discrètement par endroits, en bougeant
 *   lentement, et laisse deviner le dessous ; les cases lointaines restent un nuage uni ;
 * - les frontières de ces voisines, en trait doux et pointillé ;
 * - la découverte d'une case : le brouillard recule depuis son centre.
 * Rien n'est recalculé pixel par pixel à chaque image : seulement quelques copies de calques.
 */
import { blur } from "./brouillard";

const MW = 1280;
const MH = 720;
const W2 = 640;
const H2 = 360;

interface Reveal { prev: HTMLCanvasElement; x: number; y: number; r: number; t: number }

export class FogFx {
  /** Brouillard de l'image en cours (copie du calque, éclairci sur les voisines). */
  private frame = document.createElement("canvas");
  private tmp = document.createElement("canvas");
  readonly noise = document.createElement("canvas");
  readonly front = document.createElement("canvas");
  readonly lines = document.createElement("canvas");
  private reveals: Reveal[] = [];
  private hasFront = false;
  /**
   * Instant de la dernière recomposition du brouillard vivant. Il bouge lentement : le recomposer 12 fois par seconde
   * et redessiner la même image entre-temps suffit à l'œil et gagne 5 à 6 ms par image (audit de fluidité, 2026-12-17).
   */
  private derniere = -1;

  constructor(private ids2: Uint8Array, noise2: Float32Array) {
    this.frame.width = MW;
    this.frame.height = MH;
    this.lines.width = MW;
    this.lines.height = MH;
    for (const c of [this.tmp, this.noise, this.front]) {
      c.width = W2;
      c.height = H2;
    }
    // bruit en transparence : de rares taches plus claires
    const g = this.noise.getContext("2d")!;
    const img = g.createImageData(W2, H2);
    for (let i = 0; i < W2 * H2; i++) {
      const v = Math.max(0, noise2[i] + 0.05) * 2.2;
      img.data[i * 4 + 3] = Math.round(Math.min(1, v * v) * 255);
    }
    g.putImageData(img, 0, 0);
  }

  /** frontIds : identifiants (+1) des cases cachées voisines d'une case découverte. ids : régions en 1280 × 720. */
  refresh(frontIds: Set<number>, ids: Uint8Array, enCours: Set<number> = new Set()): void {
    this.hasFront = frontIds.size > 0;
    this.derniere = -1;
    // masque des voisines, adouci
    const m = new Float32Array(W2 * H2);
    for (let i = 0; i < W2 * H2; i++) m[i] = frontIds.has(this.ids2[i]) ? 1 : 0;
    const b = blur(m, 4);
    const fg = this.front.getContext("2d")!;
    const fi = fg.createImageData(W2, H2);
    for (let i = 0; i < W2 * H2; i++) fi.data[i * 4 + 3] = Math.round(Math.min(1, b[i] * 1.2) * 255);
    fg.putImageData(fi, 0, 0);
    // frontières des voisines : trait doux, en pointillé
    const lg = this.lines.getContext("2d")!;
    lg.clearRect(0, 0, MW, MH);
    if (!this.hasFront) return;
    // pointillés réguliers (Thomas, 2026-12-17 16 h 57 : « plutôt régulier que à main levée ») : on suit le bord de
    // chaque voisine en ligne continue, puis on la trace avec des tirets de longueur fixe
    lg.save();
    lg.lineWidth = 1.4;
    lg.strokeStyle = "rgba(240,236,255,0.72)";
    lg.setLineDash([7, 6]);
    lg.lineCap = "round";
    lg.lineJoin = "round";
    // chaque bord n'est tracé qu'une fois (Thomas, 2026-12-17 20 h : « certains apparaissent pleins, deux pointillés mal
    // alignés ») : entre deux voisines, seule celle au plus petit numéro le trace ; et rien le long d'une case en cours
    // d'annexion, qui a déjà ses propres pointillés (« ils se superposent maladroitement »)
    for (const v of frontIds) {
      for (const ligne of contours(ids, MW, MH, v, (n) => (frontIds.has(n) && n < v) || enCours.has(n))) {
        if (ligne.length < 3) continue;
        lg.beginPath();
        lg.moveTo(ligne[0][0], ligne[0][1]);
        // lissage : milieu des segments, pour des courbes douces
        for (let k = 1; k < ligne.length - 1; k++) {
          const mx = (ligne[k][0] + ligne[k + 1][0]) / 2, my = (ligne[k][1] + ligne[k + 1][1]) / 2;
          lg.quadraticCurveTo(ligne[k][0], ligne[k][1], mx, my);
        }
        lg.stroke();
      }
    }
    lg.restore();
  }

  /** Lance le recul du brouillard depuis (x, y) ; prev = calque du brouillard d'avant la découverte. */
  reveal(prev: HTMLCanvasElement, x: number, y: number, r: number): void {
    const c = document.createElement("canvas");
    c.width = MW;
    c.height = MH;
    c.getContext("2d")!.drawImage(prev, 0, 0);
    this.reveals.push({ prev: c, x, y, r, t: 0 });
  }

  /** Dessine le brouillard (déjà calé sur la carte) ; dt en secondes, t = temps. */
  draw(g: CanvasRenderingContext2D, layer: HTMLCanvasElement, t: number, dt: number, ox: number, oy: number, discret: boolean): void {
    if (discret && this.hasFront && this.derniere >= 0 && t >= this.derniere && t - this.derniere < 1 / 12) {
      g.drawImage(this.frame, ox, oy);
    } else if (discret && this.hasFront) {
      this.derniere = t;
      const tg = this.tmp.getContext("2d")!;
      tg.globalCompositeOperation = "source-over";
      tg.clearRect(0, 0, W2, H2);
      const sx = (t * 5) % W2;
      const sy = (t * 2) % H2;
      tg.drawImage(this.noise, -sx, -sy);
      tg.drawImage(this.noise, W2 - sx, -sy);
      tg.drawImage(this.noise, -sx, H2 - sy);
      tg.drawImage(this.noise, W2 - sx, H2 - sy);
      tg.globalCompositeOperation = "destination-in";
      tg.drawImage(this.front, 0, 0);
      tg.globalCompositeOperation = "source-over";
      const fg = this.frame.getContext("2d")!;
      fg.globalCompositeOperation = "source-over";
      fg.clearRect(0, 0, MW, MH);
      fg.drawImage(layer, 0, 0);
      fg.globalCompositeOperation = "destination-out";
      fg.globalAlpha = 0.2 + 0.06 * Math.sin(t * 0.4);
      fg.drawImage(this.tmp, 0, 0, MW, MH);
      fg.globalAlpha = 1;
      fg.globalCompositeOperation = "source-over";
      g.drawImage(this.frame, ox, oy);
    } else {
      g.drawImage(layer, ox, oy);
    }
    this.dessinerReculs(g, dt, ox, oy);
  }

  /** Recul du brouillard : l'ancien calque, troué d'un cercle doux qui grandit (C464 : appelé seul en WebGL). */
  dessinerReculs(g: CanvasRenderingContext2D, dt: number, ox: number, oy: number): void {
    for (const rv of this.reveals) {
      rv.t += dt;
      const k = Math.min(1, rv.t / 1.6);
      const e = 1 - Math.pow(1 - k, 3);
      const rg = rv.prev.getContext("2d")!;
      rg.globalCompositeOperation = "destination-out";
      const rad = 10 + e * rv.r * 1.6;
      const grad = rg.createRadialGradient(rv.x, rv.y, rad * 0.55, rv.x, rv.y, rad);
      grad.addColorStop(0, "rgba(0,0,0,0.35)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      rg.fillStyle = grad;
      rg.beginPath();
      rg.arc(rv.x, rv.y, rad, 0, Math.PI * 2);
      rg.fill();
      rg.globalCompositeOperation = "source-over";
      g.globalAlpha = 1 - Math.max(0, (k - 0.75) / 0.25);
      g.drawImage(rv.prev, ox, oy);
      g.globalAlpha = 1;
    }
    this.reveals = this.reveals.filter((r) => r.t < 1.6);
  }
}

/**
 * Bords d'une région en lignes continues (carrés de marche sur la grille des ids), sous-échantillonnées tous les
 * 3 points pour que les tirets restent réguliers.
 */
function contours(ids: ArrayLike<number>, W: number, H: number, v: number, saute: (voisin: number) => boolean = () => false): [number, number][][] {
  const dans = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && ids[y * W + x] === v;
  const val = (x: number, y: number) => (x >= 0 && y >= 0 && x < W && y < H ? ids[y * W + x] : 0);
  // une arête n'est gardée que si la case d'en face ne la trace pas déjà (ou n'a pas son propre tracé)
  const garde = (x: number, y: number) => !saute(val(x, y));
  const cle = (x: number, y: number) => x * 4096 + y;
  const seg = new Map<number, number>();
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ids[y * W + x] === v) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return [];
  // arêtes orientées autour des pixels de la région (sens horaire)
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (!dans(x, y)) continue;
      if (!dans(x, y - 1) && garde(x, y - 1)) seg.set(cle(x, y), cle(x + 1, y));
      if (!dans(x + 1, y) && garde(x + 1, y)) seg.set(cle(x + 1, y), cle(x + 1, y + 1));
      if (!dans(x, y + 1) && garde(x, y + 1)) seg.set(cle(x + 1, y + 1), cle(x, y + 1));
      if (!dans(x - 1, y) && garde(x - 1, y)) seg.set(cle(x, y + 1), cle(x, y));
    }
  const lignes: [number, number][][] = [];
  const arrivees = new Set(seg.values());
  while (seg.size) {
    let debut = seg.keys().next().value as number;
    for (const k of seg.keys()) if (!arrivees.has(k)) { debut = k; break; }
    const pts: [number, number][] = [];
    let k: number | undefined = debut, n = 0;
    while (k !== undefined && seg.has(k)) {
      const s2: number = seg.get(k)!;
      seg.delete(k);
      if (n++ % 3 === 0) pts.push([Math.floor(k / 4096), k % 4096]);
      k = s2;
    }
    if (k !== undefined) pts.push([Math.floor(k / 4096), k % 4096]);
    lignes.push(pts);
  }
  return lignes;
}
