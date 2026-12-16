/**
 * Brouillard calculé en direct : un seul champ de nuages pour le hors-carte et les cases cachées (pas de bord entre
 * les deux), aussi opaque sur une case cachée qu'au large. Recalculé quand on explore ou cache une case.
 * Travaille à demi-résolution (640 × 360) puis agrandit : rapide, et assez doux pour des nuages.
 * v0.0.6 : le nuage déborde un peu sur les cases visibles (le fondu ne trahit pas le dessous) ; l'ombre portée du
 * brouillard est calculée une fois ici (et non plus à chaque image).
 */
const MW = 1280;
const MH = 720;
const W2 = 640;
const H2 = 360;

function boxBlur(src: Float32Array, r: number): Float32Array {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const n = 2 * r + 1;
  for (let y = 0; y < H2; y++) {
    let acc = 0;
    for (let x = -r; x <= r; x++) acc += src[y * W2 + Math.min(W2 - 1, Math.max(0, x))];
    for (let x = 0; x < W2; x++) {
      tmp[y * W2 + x] = acc / n;
      acc += src[y * W2 + Math.min(W2 - 1, x + r + 1)] - src[y * W2 + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < W2; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(H2 - 1, Math.max(0, y)) * W2 + x];
    for (let y = 0; y < H2; y++) {
      out[y * W2 + x] = acc / n;
      acc += tmp[Math.min(H2 - 1, y + r + 1) * W2 + x] - tmp[Math.max(0, y - r) * W2 + x];
    }
  }
  return out;
}

export function blur(src: Float32Array, r: number): Float32Array {
  // trois flous en boîte ≈ un flou gaussien
  return boxBlur(boxBlur(boxBlur(src, r), r), r);
}

export class Fog {
  readonly layer = document.createElement("canvas");
  /** Ombre portée du brouillard (silhouette sombre), pour le sol. */
  readonly shadow = document.createElement("canvas");
  private alpha = document.createElement("canvas");
  readonly ids = new Uint8Array(W2 * H2);
  readonly noise = new Float32Array(W2 * H2);

  constructor(regions: HTMLImageElement, bruit: HTMLImageElement, private texture: HTMLImageElement) {
    for (const c of [this.layer, this.shadow]) {
      c.width = MW;
      c.height = MH;
    }
    this.alpha.width = W2;
    this.alpha.height = H2;
    const c = document.createElement("canvas");
    c.width = W2;
    c.height = H2;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.imageSmoothingEnabled = false;
    g.drawImage(regions, 0, 0, W2, H2);
    const r = g.getImageData(0, 0, W2, H2).data;
    for (let i = 0; i < W2 * H2; i++) this.ids[i] = r[i * 4];
    g.imageSmoothingEnabled = true;
    g.drawImage(bruit, 0, 0, W2, H2);
    const b = g.getImageData(0, 0, W2, H2).data;
    for (let i = 0; i < W2 * H2; i++) this.noise[i] = b[i * 4] / 255 - 0.5;
  }

  /** hidden : identifiants des régions cachées. */
  rebuild(hidden: Set<number>): void {
    const raw = new Float32Array(W2 * H2);
    for (let i = 0; i < W2 * H2; i++) {
      const v = this.ids[i];
      raw[i] = v === 0 || hidden.has(v - 1) ? 1 : 0;
    }
    // débord : le nuage avance d'environ 8 pixels de carte sur les cases visibles
    const grown = blur(raw, 3);
    const mask = new Float32Array(W2 * H2);
    for (let i = 0; i < W2 * H2; i++) mask[i] = grown[i] > 0.1 ? 1 : 0;
    const cover = blur(mask, 3);
    const core = blur(raw, 4);
    const ag = this.alpha.getContext("2d")!;
    const img = ag.createImageData(W2, H2);
    for (let i = 0; i < W2 * H2; i++) {
      const dens = Math.min(1, Math.max(0, cover[i] * 1.5 - 0.35 + this.noise[i]));
      let a = Math.min(1, Math.max(0, (dens - 0.08) * 1.7));
      if (core[i] > 0.97) a = 1;
      img.data[i * 4] = 255;
      img.data[i * 4 + 1] = 255;
      img.data[i * 4 + 2] = 255;
      img.data[i * 4 + 3] = Math.round(a * 255);
    }
    ag.putImageData(img, 0, 0);
    const lg = this.layer.getContext("2d")!;
    lg.globalCompositeOperation = "source-over";
    lg.clearRect(0, 0, MW, MH);
    lg.drawImage(this.texture, 0, 0);
    lg.globalCompositeOperation = "destination-in";
    lg.imageSmoothingEnabled = true;
    lg.drawImage(this.alpha, 0, 0, MW, MH);
    lg.globalCompositeOperation = "source-over";
    const sg = this.shadow.getContext("2d")!;
    sg.clearRect(0, 0, MW, MH);
    sg.filter = "brightness(0)";
    sg.drawImage(this.layer, 0, 0);
    sg.filter = "none";
  }
}
