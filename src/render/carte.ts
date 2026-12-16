/**
 * Carte animée (prototype visuel). Calques venant de art/carte_v11.py : sol 2560 × 1440 (un par saison), eau, glace,
 * régions, texture et bruit des nuages. Coordonnées de carte : 1280 × 720.
 * Saisons fondues l'une dans l'autre ; la neige arrive et fond par plaques (masque de bruit), pas d'un bloc.
 * Profondeur : au déplacement, sol, nuages, voiles et oiseaux glissent à des vitesses différentes.
 * Nuit de pleine lune : la carte s'assombrit, lumière d'argent, la lune paraît dans le ciel.
 * Affichage seulement : aucune règle de jeu ici. Le hasard passe par Rng (jamais Math.random).
 */
import { Rng } from "../core/rng";
import { Fog } from "./brouillard";
import { FogFx } from "./brouillard_fx";
import { Camera, MW, MH } from "../ui/camera";
import { BIOME_NOM, RESSOURCE_NOM, RIEN, type Fiche } from "../data/carte";
import { tr } from "../i18n/i18n";
import { SAISONS, type Saison } from "../core/calendrier";
import { picto, pictoCercle } from "./pictos";
import { Meteo } from "./meteo";

declare const __SOLS__: Record<Saison, string>;
declare const __GLACE__: string;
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

function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

interface Sparkle { x: number; y: number; phase: number; speed: number; len: number; ice: number }
interface Veil { x: number; y: number; vx: number; sprite: HTMLCanvasElement; shadow: HTMLCanvasElement; alpha: number }
interface Bird { x: number; y: number; vx: number; vy: number; flap: number; size: number }
interface Light { x: number; y: number; vx: number; vy: number; r: number }

export interface Options { pictos: boolean; oiseaux: boolean; voiles: boolean; eclaircies: boolean; meteo: boolean; profondeur: boolean; brouillardVivant: boolean }

export class AnimatedMap {
  readonly fiches: Fiche[] = __FICHES__;
  hidden = new Set<number>(this.fiches.filter((f) => f.cachee).map((f) => f.id));
  selected: number | null = null;
  options: Options = { pictos: true, oiseaux: true, voiles: true, eclaircies: true, meteo: true, profondeur: true, brouillardVivant: true };
  /** Poids des saisons et nuit de pleine lune (0 à 1), donnés à chaque image par le calendrier. */
  poids: Record<Saison, number> = { printemps: 0, ete: 1, automne: 0, hiver: 0 };
  nuit = 0;
  /** Couleur du ciel au-delà de la carte (lue sur la texture des nuages). */
  ciel = "#8e8aa8";
  private sols = new Map<Saison, HTMLImageElement>();
  private ready = false;
  private neighbors: Set<number>[] = [];
  private meteo = new Meteo(new Rng(7));
  private fog?: Fog;
  private fx?: FogFx;
  private ids = new Uint8Array(MW * MH);
  private rng = new Rng(20261216);
  private sparkles: Sparkle[] = [];
  private veils: Veil[] = [];
  private birds: Bird[] = [];
  private lights: Light[] = [];
  private nextFlock = 2;
  private selLayer = canvas(MW, MH);
  private snowMask = canvas(320, 180);
  private snowTmp = canvas(MW, MH);
  private snowNoise = new Float32Array(320 * 180);
  private tex?: HTMLImageElement;

  constructor() {
    for (let i = 0; i < 5; i++) this.veils.push(this.makeVeil(this.rng.next() * MW * 1.4 - MW * 0.2));
    for (let i = 0; i < 3; i++) {
      this.lights.push({ x: this.rng.next() * MW, y: this.rng.next() * MH, vx: 4 + this.rng.next() * 6, vy: (this.rng.next() - 0.5) * 4, r: 180 + this.rng.next() * 140 });
    }
    void this.init();
  }

  private async init(): Promise<void> {
    const [eau, regions, tex, bruit, glace, ...sols] = await Promise.all([load(__EAU__), load(__REGIONS__), load(__NUAGES_TEX__), load(__NUAGES_BRUIT__), load(__GLACE__), ...SAISONS.map((k) => load(__SOLS__[k]))]);
    SAISONS.forEach((k, i) => this.sols.set(k, sols[i]));
    const c = canvas(MW, MH);
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(regions, 0, 0);
    const rd = g.getImageData(0, 0, MW, MH).data;
    for (let i = 0; i < MW * MH; i++) this.ids[i] = rd[i * 4];
    // voisinage des régions (pour n'explorer que les cases qui touchent une case découverte)
    this.neighbors = this.fiches.map(() => new Set<number>());
    for (let y = 0; y < MH - 1; y++) {
      for (let x = 0; x < MW - 1; x++) {
        const a = this.ids[y * MW + x];
        for (const b of [this.ids[y * MW + x + 1], this.ids[(y + 1) * MW + x]]) {
          if (a && b && a !== b) {
            this.neighbors[a - 1].add(b - 1);
            this.neighbors[b - 1].add(a - 1);
          }
        }
      }
    }
    g.clearRect(0, 0, MW, MH);
    g.drawImage(glace, 0, 0);
    const gd = g.getImageData(0, 0, MW, MH).data;
    g.clearRect(0, 0, MW, MH);
    g.drawImage(eau, 0, 0);
    const wd = g.getImageData(0, 0, MW, MH).data;
    for (let tries = 0; tries < 60000 && this.sparkles.length < 600; tries++) {
      const x = this.rng.int(0, MW - 1);
      const y = this.rng.int(0, MH - 1);
      if (wd[(y * MW + x) * 4] > 200) {
        this.sparkles.push({ x, y, phase: this.rng.next() * 6.28, speed: 0.8 + this.rng.next() * 1.6, len: 2 + this.rng.int(0, 4), ice: gd[(y * MW + x) * 4] / 255 });
      }
    }
    g.clearRect(0, 0, MW, MH);
    g.drawImage(bruit, 0, 0, 320, 180);
    const nd = g.getImageData(0, 0, 320, 180).data;
    for (let i = 0; i < 320 * 180; i++) this.snowNoise[i] = nd[i * 4] / 255;
    g.drawImage(tex, 0, 0);
    const sky = g.getImageData(4, 4, 1, 1).data;
    this.ciel = `rgb(${sky[0]},${sky[1]},${sky[2]})`;
    this.tex = tex;
    this.fog = new Fog(regions, bruit, tex);
    this.fx = new FogFx(this.fog.ids, this.fog.noise);
    this.refreshFog();
    this.ready = true;
  }

  /** Région sous un point de la carte (null hors de l'île). */
  regionAt(mx: number, my: number): number | null {
    if (mx < 0 || my < 0 || mx >= MW || my >= MH) return null;
    const v = this.ids[Math.floor(my) * MW + Math.floor(mx)];
    return v ? v - 1 : null;
  }

  setHidden(id: number, hide: boolean): void {
    const before = this.fog ? this.fog.layer : null;
    let prev: HTMLCanvasElement | null = null;
    if (!hide && before && this.hidden.has(id)) {
      prev = canvas(MW, MH);
      prev.getContext("2d")!.drawImage(before, 0, 0);
    }
    if (hide) this.hidden.add(id);
    else this.hidden.delete(id);
    if (hide && this.selected === id) this.select(null);
    this.refreshFog();
    if (prev && this.fx) {
      const f = this.fiches[id];
      this.fx.reveal(prev, f.x, f.y, 70);
    }
  }

  setAllHidden(hide: boolean): void {
    this.hidden = new Set(hide ? this.fiches.map((f) => f.id) : []);
    if (hide) this.select(null);
    this.refreshFog();
  }

  /**
   * Une case cachée qu'on peut explorer : elle touche une case découverte. Si tout est caché, n'importe quelle case
   * peut être ouverte seule (Thomas, 2026-12-16).
   */
  explorable(id: number): boolean {
    if (!this.hidden.has(id)) return false;
    if (this.hidden.size === this.fiches.length) return true;
    return [...(this.neighbors[id] ?? [])].some((j) => !this.hidden.has(j));
  }

  private refreshFog(): void {
    if (!this.fog || !this.fx) return;
    this.fog.rebuild(this.hidden);
    const front = this.hidden.size === this.fiches.length ? new Set<number>() : new Set(this.fiches.filter((f) => this.explorable(f.id)).map((f) => f.id + 1));
    this.fx.refresh(front, this.ids);
  }

  /** Sélection : lueur dorée douce sur le bord intérieur de la case, trait fin au bord, pas de voile. */
  select(id: number | null): void {
    this.selected = id;
    const g = this.selLayer.getContext("2d")!;
    g.clearRect(0, 0, MW, MH);
    if (id === null) return;
    const v = id + 1;
    let x0 = MW;
    let y0 = MH;
    let x1 = 0;
    let y1 = 0;
    for (let y = 0; y < MH; y++) {
      for (let x = 0; x < MW; x++) {
        if (this.ids[y * MW + x] !== v) continue;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    const R = 12;
    const w = x1 - x0 + 1;
    const h = y1 - y0 + 1;
    const dist = new Float32Array(w * h).fill(R + 1);
    const q: number[] = [];
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * MW + x;
        if (this.ids[i] !== v) continue;
        if (x === 0 || y === 0 || x === MW - 1 || y === MH - 1 || this.ids[i - 1] !== v || this.ids[i + 1] !== v || this.ids[i - MW] !== v || this.ids[i + MW] !== v) {
          dist[(y - y0) * w + (x - x0)] = 0;
          q.push((y - y0) * w + (x - x0));
        }
      }
    }
    for (let k = 0; k < q.length; k++) {
      const p = q[k];
      const d = dist[p];
      if (d >= R) continue;
      const px = p % w;
      const py = (p - px) / w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = px + dx;
        const ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const n = ny * w + nx;
        if (dist[n] > d + 1 && this.ids[(ny + y0) * MW + nx + x0] === v) {
          dist[n] = d + 1;
          q.push(n);
        }
      }
    }
    const img = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const d = dist[i];
      if (d > R) continue;
      const a = d === 0 ? 0.95 : Math.pow(1 - d / R, 2.2) * 0.42;
      img.data[i * 4] = 255;
      img.data[i * 4 + 1] = d === 0 ? 226 : 214;
      img.data[i * 4 + 2] = d === 0 ? 150 : 120;
      img.data[i * 4 + 3] = Math.round(a * 255);
    }
    g.putImageData(img, x0, y0);
  }

  private makeVeil(x: number): Veil {
    const w = 260 + this.rng.int(0, 220);
    const h = 90 + this.rng.int(0, 80);
    const c = canvas(w, h);
    const g = c.getContext("2d")!;
    for (let i = 0; i < 26; i++) {
      const bx = w * (0.15 + 0.7 * this.rng.next());
      const by = h * (0.3 + 0.4 * this.rng.next());
      // la tache tient toujours dans le dessin : pas de bord carré (Thomas : « les nuages qui défilent sont carrés »)
      const r = Math.min(20 + this.rng.next() * 45, bx - 1, w - bx - 1, by - 1, h - by - 1);
      if (r < 6) continue;
      const grad = g.createRadialGradient(bx, by, 0, bx, by, r);
      grad.addColorStop(0, "rgba(236,236,250,0.2)");
      grad.addColorStop(1, "rgba(236,236,250,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(bx, by, r, 0, Math.PI * 2);
      g.fill();
    }
    const s = canvas(w, h);
    const sg = s.getContext("2d")!;
    sg.filter = "brightness(0)";
    sg.drawImage(c, 0, 0);
    sg.filter = "none";
    return { x, y: this.rng.next() * (MH - h), vx: 6 + this.rng.next() * 6, sprite: c, shadow: s, alpha: 0.5 + this.rng.next() * 0.35 };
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

  private drawBird(g: CanvasRenderingContext2D, x: number, y: number, s: number, flap: number): void {
    const wing = Math.sin(flap) * s * 0.7;
    g.moveTo(x - s * 1.6, y - wing);
    g.quadraticCurveTo(x - s * 0.6, y - s * 0.6 - wing * 0.3, x, y);
    g.quadraticCurveTo(x + s * 0.6, y - s * 0.6 - wing * 0.3, x + s * 1.6, y - wing);
  }

  /** Sol : saisons sans neige fondues entre elles, puis l'hiver posé par plaques (la neige arrive et fond peu à peu). */
  private drawGround(g: CanvasRenderingContext2D): void {
    const p = this.poids;
    const others = SAISONS.filter((k) => k !== "hiver" && p[k] > 0.001).sort((a, b) => p[b] - p[a]);
    if (p.hiver < 0.999) {
      g.drawImage(this.sols.get(others[0] ?? "ete")!, 0, 0, MW, MH);
      if (others[1]) {
        g.globalAlpha = p[others[1]] / (p[others[0]] + p[others[1]]);
        g.drawImage(this.sols.get(others[1])!, 0, 0, MW, MH);
        g.globalAlpha = 1;
      }
    }
    if (p.hiver >= 0.999) {
      g.drawImage(this.sols.get("hiver")!, 0, 0, MW, MH);
    } else if (p.hiver > 0.001) {
      // masque de neige : les creux du bruit se couvrent d'abord, les plaques s'étendent, puis tout est blanc
      const mg = this.snowMask.getContext("2d")!;
      const img = mg.createImageData(320, 180);
      const th = p.hiver * 1.5 - 0.25;
      for (let i = 0; i < 320 * 180; i++) {
        const a = Math.min(1, Math.max(0, (th - this.snowNoise[i]) * 5));
        img.data[i * 4 + 3] = Math.round(a * 255);
      }
      mg.putImageData(img, 0, 0);
      const sg = this.snowTmp.getContext("2d")!;
      sg.globalCompositeOperation = "source-over";
      sg.clearRect(0, 0, MW, MH);
      sg.drawImage(this.sols.get("hiver")!, 0, 0, MW, MH);
      sg.globalCompositeOperation = "destination-in";
      sg.drawImage(this.snowMask, 0, 0, MW, MH);
      sg.globalCompositeOperation = "source-over";
      g.drawImage(this.snowTmp, 0, 0);
    }
  }

  draw(g: CanvasRenderingContext2D, cam: Camera, t: number, dt: number): void {
    dt = Math.min(dt, 0.1);
    this.update(dt);
    const p = this.poids;
    const n = this.nuit;
    if (this.options.meteo) this.meteo.update(dt, p, cam.vx, cam.vy);
    g.save();
    g.beginPath();
    g.rect(cam.rx, cam.ry, cam.rw, cam.rh);
    g.clip();
    cam.apply(g);
    g.imageSmoothingEnabled = true;
    if (!this.ready || !this.fog || !this.fx || !this.tex) {
      g.fillStyle = this.ciel;
      g.fillRect(-MW, -MH, MW * 3, MH * 3);
      g.restore();
      return;
    }
    // au-delà de la carte : la texture des nuages en miroir, sans couture (on peut regarder un peu hors du cadre)
    const [vx0, vy0] = cam.toMap(cam.rx, cam.ry);
    const [vx1, vy1] = cam.toMap(cam.rx + cam.rw, cam.ry + cam.rh);
    if (vx0 < 0 || vy0 < 0 || vx1 > MW || vy1 > MH) {
      for (const i of [-1, 0, 1]) {
        for (const j of [-1, 0, 1]) {
          if (i === 0 && j === 0) continue;
          g.save();
          g.translate(i === 0 ? 0 : i < 0 ? 0 : 2 * MW, j === 0 ? 0 : j < 0 ? 0 : 2 * MH);
          g.scale(i === 0 ? 1 : -1, j === 0 ? 1 : -1);
          g.drawImage(this.tex, 0, 0, MW, MH);
          g.restore();
        }
      }
    }
    // profondeur : décalage de chaque calque selon la vitesse de la caméra ; tout revient en place à l'arrêt
    const depth = this.options.profondeur ? 1 : 0;
    const lag = (f: number, lim: number): [number, number] => [
      Math.max(-lim, Math.min(lim, -cam.vx * f * depth)),
      Math.max(-lim, Math.min(lim, -cam.vy * f * depth)),
    ];
    const [gx, gy] = lag(-0.01, 6);
    const [fx, fy] = lag(0.03, 14);
    const [vx2, vy2] = lag(0.05, 22);
    const [bx2, by2] = lag(0.07, 28);

    g.save();
    g.translate(gx, gy);
    this.drawGround(g);

    // eau : reflets qui scintillent (presque pas sur la glace) ; argentés la nuit de pleine lune
    g.fillStyle = n > 0.3 ? "rgb(226,232,255)" : "rgb(200,220,255)";
    const sh = Math.max(0.5, 1.1 / cam.k);       // reflets fins même de près
    for (const s of this.sparkles) {
      const a = Math.pow(Math.max(0, Math.sin(t * s.speed + s.phase)), 6) * (1 - p.hiver * s.ice * 0.9) * (0.75 + 0.25 * n);
      if (a < 0.03) continue;
      g.globalAlpha = a;
      g.fillRect(s.x + Math.sin(t * 0.6 + s.phase) * 1.5 * (1 - p.hiver * s.ice), s.y, s.len * Math.min(1, sh * 1.5), sh);
    }
    g.globalAlpha = 1;

    // éclaircies : des taches de lumière qui glissent lentement (moins en hiver, pas la nuit)
    if (this.options.eclaircies && n < 0.95) {
      g.globalCompositeOperation = "soft-light";
      const li = 0.55 * (1 - 0.7 * p.hiver) * (1 - n);
      for (const l of this.lights) {
        const grad = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
        grad.addColorStop(0, `rgba(255,240,210,${li.toFixed(3)})`);
        grad.addColorStop(1, "rgba(255,240,210,0)");
        g.fillStyle = grad;
        g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
      }
      g.globalCompositeOperation = "source-over";
    }
    g.restore();

    // ombres (précalculées) : brouillard, voiles, oiseaux
    const veilBoost = 1 + 0.9 * p.hiver + 0.3 * p.automne; // plus de nuages en hiver
    g.globalAlpha = 0.3 * (1 - 0.6 * n);
    g.save();
    g.beginPath();
    g.rect(0, 0, MW, MH);
    g.clip();
    g.drawImage(this.fog.shadow, 12 + fx, 14 + fy);
    g.restore();
    if (this.options.voiles) for (const v of this.veils) g.drawImage(v.shadow, v.x + 40 + vx2, v.y + 50 + vy2);
    g.globalAlpha = 1;
    const birds = this.options.oiseaux && p.hiver < 0.7 && n < 0.5;
    if (birds) {
      g.lineWidth = 1.4;
      g.strokeStyle = "rgba(10,10,20,0.25)";
      g.beginPath();
      for (const b of this.birds) this.drawBird(g, b.x + 18 + bx2 * 0.5, b.y + 26 + by2 * 0.5, b.size, b.flap);
      g.stroke();
    }

    // voiles et oiseaux, SOUS le brouillard
    if (this.options.voiles) {
      for (const v of this.veils) {
        g.globalAlpha = Math.min(1, v.alpha * veilBoost);
        g.drawImage(v.sprite, v.x + vx2, v.y + vy2);
      }
      g.globalAlpha = 1;
    }
    if (birds) {
      g.strokeStyle = "rgba(24,20,34,0.9)";
      g.beginPath();
      for (const b of this.birds) this.drawBird(g, b.x + bx2, b.y + by2, b.size, b.flap);
      g.stroke();
    }

    // brouillard (vivant sur les cases voisines, recul à la découverte), puis les frontières des voisines
    this.fx.draw(g, this.fog.layer, t, dt, fx, fy, this.options.brouillardVivant);
    g.drawImage(this.fx.lines, fx, fy);

    // teinte de la saison, nuit de pleine lune, météo
    this.meteo.teinte(g, p);
    if (n > 0.01) this.drawNight(g, n);
    if (this.options.meteo) this.meteo.draw(g);

    // sélection et pictos (taille constante à l'écran), calés sur le sol
    g.translate(gx, gy);
    g.drawImage(this.selLayer, 0, 0);
    const px = 1 / cam.k;
    if (this.options.pictos) {
      for (const f of this.fiches) {
        if (!f.ressource || this.hidden.has(f.id) || f.id === this.selected) continue;
        picto(g, f.ressource, f.x, f.y, 8.5 * px);
      }
    }
    if (this.selected !== null) {
      const f = this.fiches[this.selected];
      const r = 20 * px;
      pictoCercle(g, f.ressource, f.x, f.y, r, px);
      const label = `${tr(BIOME_NOM[f.biome])} · ${tr(f.ressource ? RESSOURCE_NOM[f.ressource] : RIEN)}`;
      g.font = `${13 * px}px Georgia, serif`;
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      const w = g.measureText(label).width + 16 * px;
      g.fillStyle = "rgba(20,16,32,0.72)";
      g.beginPath();
      g.roundRect(f.x - w / 2, f.y + r + 6 * px, w, 20 * px, 6 * px);
      g.fill();
      g.fillStyle = "rgba(246,238,220,1)";
      g.fillText(label, f.x, f.y + r + 20 * px);
    }
    g.restore();
  }

  /**
   * Nuit de pleine lune (premier essai) : la carte passe au bleu nuit, une lumière d'argent tombe du nord-ouest,
   * et la lune, auréolée d'un halo pâle avec une pointe de rouge, se lève dans le ciel au-dessus de l'île.
   */
  private drawNight(g: CanvasRenderingContext2D, n: number): void {
    g.fillStyle = `rgba(8,10,34,${(0.55 * n).toFixed(3)})`;
    g.fillRect(-MW, -MH, MW * 3, MH * 3);
    const lx = 70;
    const ly = 34;
    g.globalCompositeOperation = "soft-light";
    const lg = g.createRadialGradient(lx, ly, 0, lx, ly, 900);
    lg.addColorStop(0, `rgba(210,220,255,${(0.7 * n).toFixed(3)})`);
    lg.addColorStop(1, "rgba(210,220,255,0)");
    g.fillStyle = lg;
    g.fillRect(-MW, -MH, MW * 3, MH * 3);
    g.globalCompositeOperation = "source-over";
    const halo = g.createRadialGradient(lx, ly, 10, lx, ly, 90);
    halo.addColorStop(0, `rgba(255,236,226,${(0.5 * n).toFixed(3)})`);
    halo.addColorStop(0.5, `rgba(200,120,130,${(0.14 * n).toFixed(3)})`);
    halo.addColorStop(1, "rgba(160,80,110,0)");
    g.fillStyle = halo;
    g.beginPath();
    g.arc(lx, ly, 90, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = `rgba(250,244,230,${n.toFixed(3)})`;
    g.beginPath();
    g.arc(lx, ly, 16, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = `rgba(210,200,200,${(0.5 * n).toFixed(3)})`;
    for (const [dx, dy, r] of [[-5, -4, 4], [4, 3, 3], [6, -6, 2]]) {
      g.beginPath();
      g.arc(lx + dx, ly + dy, r, 0, Math.PI * 2);
      g.fill();
    }
  }
}
