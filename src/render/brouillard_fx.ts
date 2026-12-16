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
  private noise = document.createElement("canvas");
  private front = document.createElement("canvas");
  readonly lines = document.createElement("canvas");
  private reveals: Reveal[] = [];
  private hasFront = false;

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
  refresh(frontIds: Set<number>, ids: Uint8Array): void {
    this.hasFront = frontIds.size > 0;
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
    const raw = document.createElement("canvas");
    raw.width = MW;
    raw.height = MH;
    const rg = raw.getContext("2d")!;
    const li = rg.createImageData(MW, MH);
    for (let y = 1; y < MH - 1; y++) {
      for (let x = 1; x < MW - 1; x++) {
        const i = y * MW + x;
        const v = ids[i];
        if (!frontIds.has(v)) continue;
        if ((x + y) % 14 > 8) continue;
        if (ids[i - 1] !== v || ids[i + 1] !== v || ids[i - MW] !== v || ids[i + MW] !== v || (x > 1 && ids[i - 2] !== v) || (x < MW - 2 && ids[i + 2] !== v) || (y > 1 && ids[i - 2 * MW] !== v) || (y < MH - 2 && ids[i + 2 * MW] !== v)) {
          li.data[i * 4] = 240;
          li.data[i * 4 + 1] = 236;
          li.data[i * 4 + 2] = 255;
          li.data[i * 4 + 3] = 255;
        }
      }
    }
    rg.putImageData(li, 0, 0);
    lg.filter = "blur(0.8px)";
    lg.globalAlpha = 0.7;
    lg.drawImage(raw, 0, 0);
    lg.globalAlpha = 1;
    lg.filter = "none";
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
    if (discret && this.hasFront) {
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
    // recul du brouillard : l'ancien calque, troué d'un cercle doux qui grandit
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
