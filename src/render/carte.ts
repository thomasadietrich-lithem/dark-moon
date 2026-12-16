/**
 * Carte animée (prototype visuel). Calques venant de art/carte_v9.py : sol, eau, régions, texture et bruit des nuages.
 * Ordre d'affichage : sol → eau qui scintille → éclaircies → ombres → voiles fins → oiseaux → brouillard → pictos et
 * sélection. Les voiles et les oiseaux passent donc SOUS les nuages de brouillard (Thomas, 2026-12-16).
 * Affichage seulement : aucune règle de jeu ici. Le hasard passe par Rng (jamais Math.random).
 */
import { Rng } from "../core/rng";
import { Fog } from "./brouillard";
import { Camera, MW, MH } from "../ui/camera";
import { BIOME_NOM, RESSOURCE_NOM, RIEN, type Fiche } from "../data/carte";
import { tr } from "../i18n/i18n";

declare const __SOL__: string;
declare const __EAU__: string;
declare const __REGIONS__: string;
declare const __NUAGES_TEX__: string;
declare const __NUAGES_BRUIT__: string;
declare const __FICHES__: Fiche[];

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((ok) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.src = src;
  });
}

interface Sparkle { x: number; y: number; phase: number; speed: number; len: number }
interface Veil { x: number; y: number; vx: number; sprite: HTMLCanvasElement; alpha: number }
interface Bird { x: number; y: number; vx: number; vy: number; flap: number; size: number }
interface Light { x: number; y: number; vx: number; vy: number; r: number }

export interface Options { pictos: boolean; oiseaux: boolean; voiles: boolean; eclaircies: boolean }

export class AnimatedMap {
  readonly fiches: Fiche[] = __FICHES__;
  hidden = new Set<number>(this.fiches.filter((f) => f.cachee).map((f) => f.id));
  selected: number | null = null;
  options: Options = { pictos: true, oiseaux: true, voiles: true, eclaircies: true };
  private sol?: HTMLImageElement;
  private eau?: HTMLImageElement;
  private fog?: Fog;
  private ids = new Uint8Array(MW * MH);
  private rng = new Rng(20261216);
  private sparkles: Sparkle[] = [];
  private veils: Veil[] = [];
  private birds: Bird[] = [];
  private lights: Light[] = [];
  private nextFlock = 2;
  private waterLayer = document.createElement("canvas");
  private selLayer = document.createElement("canvas");

  constructor() {
    for (let i = 0; i < 5; i++) this.veils.push(this.makeVeil(this.rng.next() * MW * 1.4 - MW * 0.2));
    for (let i = 0; i < 3; i++) {
      this.lights.push({ x: this.rng.next() * MW, y: this.rng.next() * MH, vx: 4 + this.rng.next() * 6, vy: (this.rng.next() - 0.5) * 4, r: 180 + this.rng.next() * 140 });
    }
    void this.init();
  }

  private async init(): Promise<void> {
    const [sol, eau, regions, tex, bruit] = await Promise.all([load(__SOL__), load(__EAU__), load(__REGIONS__), load(__NUAGES_TEX__), load(__NUAGES_BRUIT__)]);
    const c = document.createElement("canvas");
    c.width = MW;
    c.height = MH;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(regions, 0, 0);
    const rd = g.getImageData(0, 0, MW, MH).data;
    for (let i = 0; i < MW * MH; i++) this.ids[i] = rd[i * 4];
    g.clearRect(0, 0, MW, MH);
    g.drawImage(eau, 0, 0);
    const wd = g.getImageData(0, 0, MW, MH).data;
    for (let tries = 0; tries < 60000 && this.sparkles.length < 900; tries++) {
      const x = this.rng.int(0, MW - 1);
      const y = this.rng.int(0, MH - 1);
      if (wd[(y * MW + x) * 4] > 160) {
        this.sparkles.push({ x, y, phase: this.rng.next() * 6.28, speed: 0.8 + this.rng.next() * 1.6, len: 2 + this.rng.int(0, 4) });
      }
    }
    this.waterLayer.width = MW;
    this.waterLayer.height = MH;
    this.selLayer.width = MW;
    this.selLayer.height = MH;
    this.fog = new Fog(regions, bruit, tex);
    this.fog.rebuild(this.hidden);
    this.sol = sol;
    this.eau = eau;
  }

  /** Région sous un point de la carte (null hors de l'île). */
  regionAt(mx: number, my: number): number | null {
    const v = this.ids[Math.floor(my) * MW + Math.floor(mx)];
    return v ? v - 1 : null;
  }

  setHidden(id: number, hide: boolean): void {
    if (hide) this.hidden.add(id);
    else this.hidden.delete(id);
    if (hide && this.selected === id) this.select(null);
    this.fog?.rebuild(this.hidden);
  }

  setAllHidden(hide: boolean): void {
    this.hidden = new Set(hide ? this.fiches.map((f) => f.id) : []);
    if (hide) this.select(null);
    this.fog?.rebuild(this.hidden);
  }

  /** Sélection : contour doré et léger voile sur la case choisie. */
  select(id: number | null): void {
    this.selected = id;
    const g = this.selLayer.getContext("2d")!;
    g.clearRect(0, 0, MW, MH);
    if (id === null) return;
    const img = g.createImageData(MW, MH);
    const v = id + 1;
    for (let y = 1; y < MH - 1; y++) {
      for (let x = 1; x < MW - 1; x++) {
        const i = y * MW + x;
        if (this.ids[i] !== v) continue;
        const edge = this.ids[i - 1] !== v || this.ids[i + 1] !== v || this.ids[i - MW] !== v || this.ids[i + MW] !== v;
        img.data[i * 4] = 255;
        img.data[i * 4 + 1] = edge ? 214 : 236;
        img.data[i * 4 + 2] = edge ? 120 : 200;
        img.data[i * 4 + 3] = edge ? 255 : 26;
      }
    }
    g.putImageData(img, 0, 0);
  }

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
      grad.addColorStop(0, "rgba(236,236,250,0.2)");
      grad.addColorStop(1, "rgba(236,236,250,0)");
      g.fillStyle = grad;
      g.fillRect(bx - r, by - r, r * 2, r * 2);
    }
    return { x, y: this.rng.next() * (MH - h), vx: 6 + this.rng.next() * 6, sprite: c, alpha: 0.5 + this.rng.next() * 0.35 };
  }

  private spawnFlock(): void {
    const n = this.rng.chance(0.35) ? 1 : this.rng.int(3, 7);
    const fromLeft = this.rng.chance(0.5);
    const y0 = 80 + this.rng.next() * (MH - 160);
    const vx = (fromLeft ? 1 : -1) * (38 + this.rng.next() * 20);
    const vy = (this.rng.next() - 0.5) * 14;
    for (let i = 0; i < n; i++) {
      const back = Math.ceil(i / 2) * 14;
      const side = (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2) * 10;
      this.birds.push({ x: (fromLeft ? -30 : MW + 30) - Math.sign(vx) * back, y: y0 + side, vx, vy, flap: this.rng.next() * 6.28, size: 3.2 + this.rng.next() * 1.2 });
    }
  }

  private update(dt: number): void {
    for (const v of this.veils) {
      v.x += v.vx * dt;
      if (v.x > MW + 40) Object.assign(v, this.makeVeil(-v.sprite.width - 40));
    }
    for (const l of this.lights) {
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      if (l.x - l.r > MW) l.x = -l.r;
      if (l.y < -l.r || l.y > MH + l.r) l.vy = -l.vy;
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

  /** Pictos fins, au trait. s = taille en pixels de carte. */
  private picto(g: CanvasRenderingContext2D, kind: string, x: number, y: number, s: number): void {
    g.beginPath();
    switch (kind) {
      case "nourriture": // épi
        g.moveTo(x, y + s);
        g.lineTo(x, y - s);
        for (let k = -0.6; k <= 0.4; k += 0.5) {
          g.moveTo(x, y + k * s);
          g.quadraticCurveTo(x - s * 0.5, y + (k - 0.3) * s, x - s * 0.45, y + (k - 0.55) * s);
          g.moveTo(x, y + k * s);
          g.quadraticCurveTo(x + s * 0.5, y + (k - 0.3) * s, x + s * 0.45, y + (k - 0.55) * s);
        }
        break;
      case "peche": // poisson
        g.ellipse(x - s * 0.15, y, s * 0.7, s * 0.38, 0, 0, Math.PI * 2);
        g.moveTo(x + s * 0.5, y);
        g.lineTo(x + s, y - s * 0.4);
        g.lineTo(x + s, y + s * 0.4);
        g.closePath();
        break;
      case "bois": // arbre
        g.arc(x, y - s * 0.3, s * 0.6, 0, Math.PI * 2);
        g.moveTo(x, y + s * 0.3);
        g.lineTo(x, y + s);
        break;
      case "argile": // briques
        g.rect(x - s, y - s * 0.2, s * 0.95, s * 0.55);
        g.rect(x + s * 0.05, y - s * 0.2, s * 0.95, s * 0.55);
        g.rect(x - s * 0.5, y - s * 0.75, s * 0.95, s * 0.55);
        break;
      case "pierre": // bloc taillé
        g.moveTo(x - s, y + s * 0.6);
        g.lineTo(x - s * 0.6, y - s * 0.5);
        g.lineTo(x + s * 0.5, y - s * 0.7);
        g.lineTo(x + s, y + s * 0.4);
        g.closePath();
        g.moveTo(x - s * 0.6, y - s * 0.5);
        g.lineTo(x + s * 0.1, y + s * 0.1);
        g.lineTo(x + s, y + s * 0.4);
        break;
      case "fer": // pioche
        g.moveTo(x - s * 0.7, y + s);
        g.lineTo(x + s * 0.4, y - s * 0.5);
        g.moveTo(x - s * 0.5, y - s * 0.9);
        g.quadraticCurveTo(x + s * 0.4, y - s * 0.9, x + s, y - s * 0.1);
        break;
      case "reliques": // œil
        g.moveTo(x - s, y);
        g.quadraticCurveTo(x, y - s * 0.9, x + s, y);
        g.quadraticCurveTo(x, y + s * 0.9, x - s, y);
        g.moveTo(x + s * 0.28, y);
        g.arc(x, y, s * 0.28, 0, Math.PI * 2);
        break;
    }
    g.stroke();
  }

  draw(g: CanvasRenderingContext2D, cam: Camera, t: number, dt: number): void {
    this.update(Math.min(dt, 0.1));
    g.save();
    g.beginPath();
    g.rect(cam.rx, cam.ry, cam.rw, cam.rh);
    g.clip();
    cam.apply(g);
    g.imageSmoothingEnabled = true;
    if (!this.sol || !this.eau || !this.fog) {
      g.restore();
      return;
    }
    g.drawImage(this.sol, 0, 0);

    // eau : reflets qui scintillent et glissent doucement
    const wl = this.waterLayer.getContext("2d")!;
    wl.clearRect(0, 0, MW, MH);
    for (const s of this.sparkles) {
      const a = Math.pow(Math.max(0, Math.sin(t * s.speed + s.phase)), 6);
      if (a < 0.03) continue;
      wl.fillStyle = `rgba(200,220,255,${(a * 0.75).toFixed(3)})`;
      wl.fillRect(s.x + Math.sin(t * 0.6 + s.phase) * 2, s.y, s.len, 1);
    }
    wl.globalCompositeOperation = "destination-in";
    wl.drawImage(this.eau, 0, 0);
    wl.globalCompositeOperation = "source-over";
    g.drawImage(this.waterLayer, 0, 0);

    // éclaircies : des taches de lumière qui glissent lentement sur le paysage
    if (this.options.eclaircies) {
      g.globalCompositeOperation = "soft-light";
      for (const l of this.lights) {
        const grad = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
        grad.addColorStop(0, "rgba(255,240,210,0.55)");
        grad.addColorStop(1, "rgba(255,240,210,0)");
        g.fillStyle = grad;
        g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
      }
      g.globalCompositeOperation = "source-over";
    }

    // ombres : brouillard, voiles, oiseaux
    g.globalAlpha = 0.3;
    g.filter = "brightness(0)";
    g.drawImage(this.fog.layer, 12, 14);
    if (this.options.voiles) for (const v of this.veils) g.drawImage(v.sprite, v.x + 40, v.y + 50);
    g.filter = "none";
    g.globalAlpha = 1;
    if (this.options.oiseaux) for (const b of this.birds) this.drawBird(g, b.x + 18, b.y + 26, b.size, b.flap, "rgba(10,10,20,0.25)");

    // voiles et oiseaux, SOUS le brouillard
    if (this.options.voiles) {
      for (const v of this.veils) {
        g.globalAlpha = v.alpha;
        g.drawImage(v.sprite, v.x, v.y);
      }
      g.globalAlpha = 1;
    }
    if (this.options.oiseaux) for (const b of this.birds) this.drawBird(g, b.x, b.y, b.size, b.flap, "rgba(24,20,34,0.9)");

    // brouillard (hors carte et cases cachées)
    g.drawImage(this.fog.layer, 0, 0);

    // sélection et pictos (taille constante à l'écran)
    g.drawImage(this.selLayer, 0, 0);
    const px = 1 / cam.k;
    if (this.options.pictos) {
      g.lineWidth = 1.1 * px;
      g.lineCap = "round";
      g.lineJoin = "round";
      for (const f of this.fiches) {
        if (!f.ressource || this.hidden.has(f.id) || f.id === this.selected) continue;
        g.strokeStyle = "rgba(236,232,248,0.55)";
        this.picto(g, f.ressource, f.x, f.y, 6 * px);
      }
    }
    if (this.selected !== null) {
      const f = this.fiches[this.selected];
      const r = 17 * px;
      g.fillStyle = "rgba(20,16,32,0.82)";
      g.strokeStyle = "rgba(255,214,120,0.95)";
      g.lineWidth = 1.6 * px;
      g.beginPath();
      g.arc(f.x, f.y, r, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      if (f.ressource) {
        g.strokeStyle = "rgba(255,240,210,1)";
        g.lineWidth = 1.6 * px;
        this.picto(g, f.ressource, f.x, f.y, 10 * px);
      }
      const label = `${tr(BIOME_NOM[f.biome])} · ${tr(f.ressource ? RESSOURCE_NOM[f.ressource] : RIEN)}`;
      g.font = `${13 * px}px Georgia, serif`;
      g.textAlign = "center";
      const w = g.measureText(label).width + 16 * px;
      g.fillStyle = "rgba(20,16,32,0.82)";
      g.fillRect(f.x - w / 2, f.y + r + 5 * px, w, 20 * px);
      g.fillStyle = "rgba(246,238,220,1)";
      g.fillText(label, f.x, f.y + r + 19 * px);
    }
    g.restore();
  }
}
