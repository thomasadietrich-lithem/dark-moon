/**
 * Carte animée (prototype visuel, Thomas 2026-12-16) : le sol et les nuages viennent des calques dessinés par
 * art/carte_v8.py ; par-dessus, l'eau scintille, des voiles de nuages très fins passent avec leur ombre, et des
 * oiseaux traversent, seuls ou en groupe. Affichage seulement : aucune règle de jeu ici.
 * Le hasard passe par Rng (jamais Math.random) pour que l'animation soit la même à chaque lancement.
 */
import { Rng } from "../core/rng";

declare const __SOL__: string;
declare const __NUAGES__: string;
declare const __EAU__: string;

const MW = 1280;
const MH = 720;

function load(src: string): HTMLImageElement {
  const im = new Image();
  im.src = src;
  return im;
}

interface Sparkle { x: number; y: number; phase: number; speed: number; len: number }
interface Veil { x: number; y: number; vx: number; sprite: HTMLCanvasElement; alpha: number }
interface Bird { x: number; y: number; vx: number; vy: number; flap: number; size: number }

export class AnimatedMap {
  private sol = load(__SOL__);
  private nuages = load(__NUAGES__);
  private eau = load(__EAU__);
  private rng = new Rng(20261216);
  private sparkles: Sparkle[] = [];
  private veils: Veil[] = [];
  private birds: Bird[] = [];
  private nextFlock = 2;
  private ready = false;
  private waterLayer = document.createElement("canvas");

  constructor() {
    this.eau.onload = () => this.prepareWater();
    for (let i = 0; i < 5; i++) this.veils.push(this.makeVeil(this.rng.next() * MW * 1.4 - MW * 0.2));
  }

  /** Points de scintillement tirés dans le masque de l'eau. */
  private prepareWater(): void {
    const c = document.createElement("canvas");
    c.width = MW;
    c.height = MH;
    const g = c.getContext("2d")!;
    g.drawImage(this.eau, 0, 0);
    const data = g.getImageData(0, 0, MW, MH).data;
    for (let tries = 0; tries < 60000 && this.sparkles.length < 900; tries++) {
      const x = this.rng.int(0, MW - 1);
      const y = this.rng.int(0, MH - 1);
      if (data[(y * MW + x) * 4] > 160) {
        this.sparkles.push({ x, y, phase: this.rng.next() * 6.28, speed: 0.8 + this.rng.next() * 1.6, len: 2 + this.rng.int(0, 4) });
      }
    }
    this.waterLayer.width = MW;
    this.waterLayer.height = MH;
    this.ready = true;
  }

  /** Un voile de nuage très fin : des taches floues, presque transparentes. */
  private makeVeil(x: number): Veil {
    const w = 260 + this.rng.int(0, 220);
    const h = 90 + this.rng.int(0, 80);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d")!;
    for (let i = 0; i < 26; i++) {
      const bx = w * (0.15 + 0.7 * this.rng.next());
      const by = h * (0.3 + 0.4 * this.rng.next());
      const r = 20 + this.rng.next() * 45;
      const grad = g.createRadialGradient(bx, by, 0, bx, by, r);
      grad.addColorStop(0, "rgba(236,236,250,0.22)");
      grad.addColorStop(1, "rgba(236,236,250,0)");
      g.fillStyle = grad;
      g.fillRect(bx - r, by - r, r * 2, r * 2);
    }
    return { x, y: this.rng.next() * (MH - h), vx: 6 + this.rng.next() * 6, sprite: c, alpha: 0.55 + this.rng.next() * 0.35 };
  }

  private spawnFlock(): void {
    const n = this.rng.chance(0.35) ? 1 : this.rng.int(3, 7);
    const fromLeft = this.rng.chance(0.5);
    const y0 = 80 + this.rng.next() * (MH - 160);
    const vx = (fromLeft ? 1 : -1) * (38 + this.rng.next() * 20);
    const vy = (this.rng.next() - 0.5) * 14;
    for (let i = 0; i < n; i++) {
      // en V : chaque oiseau un peu en arrière et sur le côté du premier
      const back = Math.ceil(i / 2) * 14;
      const side = (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2) * 10;
      this.birds.push({
        x: (fromLeft ? -30 : MW + 30) - Math.sign(vx) * back,
        y: y0 + side,
        vx, vy, flap: this.rng.next() * 6.28, size: 3.2 + this.rng.next() * 1.2,
      });
    }
  }

  private update(dt: number): void {
    for (const v of this.veils) {
      v.x += v.vx * dt;
      if (v.x > MW + 40) Object.assign(v, this.makeVeil(-v.sprite.width - 40));
    }
    this.nextFlock -= dt;
    if (this.nextFlock <= 0) {
      this.spawnFlock();
      this.nextFlock = 5 + this.rng.next() * 7;
    }
    for (const b of this.birds) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.flap += dt * 9;
    }
    this.birds = this.birds.filter((b) => b.x > -60 && b.x < MW + 60);
  }

  private drawBird(g: CanvasRenderingContext2D, x: number, y: number, s: number, flap: number, color: string): void {
    const wing = Math.sin(flap) * s * 0.7;
    g.strokeStyle = color;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(x - s * 1.6, y - wing);
    g.quadraticCurveTo(x - s * 0.6, y - s * 0.6 - wing * 0.3, x, y);
    g.quadraticCurveTo(x + s * 0.6, y - s * 0.6 - wing * 0.3, x + s * 1.6, y - wing);
    g.stroke();
  }

  /** Dessine la carte dans le rectangle (x, y, w, h) du canevas, au temps t (secondes). */
  draw(g: CanvasRenderingContext2D, t: number, dt: number, x: number, y: number, w: number, h: number): void {
    this.update(Math.min(dt, 0.1));
    g.save();
    g.translate(x, y);
    g.scale(w / MW, h / MH);
    g.imageSmoothingEnabled = true;
    if (this.sol.complete) g.drawImage(this.sol, 0, 0);

    // eau : reflets qui scintillent et glissent doucement
    if (this.ready) {
      const wl = this.waterLayer.getContext("2d")!;
      wl.clearRect(0, 0, MW, MH);
      wl.globalCompositeOperation = "source-over";
      for (const s of this.sparkles) {
        const a = Math.pow(Math.max(0, Math.sin(t * s.speed + s.phase)), 6);
        if (a < 0.03) continue;
        const dx = Math.sin(t * 0.6 + s.phase) * 2;
        wl.fillStyle = `rgba(200,220,255,${(a * 0.75).toFixed(3)})`;
        wl.fillRect(s.x + dx, s.y, s.len, 1);
      }
      wl.globalCompositeOperation = "destination-in";
      wl.drawImage(this.eau, 0, 0);
      g.drawImage(this.waterLayer, 0, 0);
    }

    // ombres des voiles et des oiseaux sur le sol
    for (const v of this.veils) {
      g.globalAlpha = v.alpha * 0.35;
      g.filter = "brightness(0)";
      g.drawImage(v.sprite, v.x + 40, v.y + 50);
      g.filter = "none";
    }
    g.globalAlpha = 1;
    for (const b of this.birds) this.drawBird(g, b.x + 18, b.y + 26, b.size, b.flap, "rgba(10,10,20,0.25)");

    // nuages fixes (hors carte et cases non découvertes)
    if (this.nuages.complete) g.drawImage(this.nuages, 0, 0);

    // voiles très fins qui passent, puis les oiseaux
    for (const v of this.veils) {
      g.globalAlpha = v.alpha;
      g.drawImage(v.sprite, v.x, v.y);
    }
    g.globalAlpha = 1;
    for (const b of this.birds) this.drawBird(g, b.x, b.y, b.size, b.flap, "rgba(24,20,34,0.9)");
    g.restore();
  }
}
