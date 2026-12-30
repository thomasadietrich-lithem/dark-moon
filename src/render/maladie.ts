/**
 * Le mal des ardents sur la carte (campagne 2) : taches vert-jaune des régions infectées (D127), pastille « Infectée » à la
 * main tachée (D142), landes à mandragore aux fruits jaunes et leur racine (D128), sablier du remède (chapitre 3).
 */
import { HERBORISTERIE_VISUEL } from "../data/herboristerie_visuel";
import { tr } from "../i18n/i18n";
import { ajouterPictos, picto } from "./pictos";
import { CUEILLETTE } from "../data/maladie";
import { JAMAIS, type EtatMaladie } from "../core/maladie";

type Ctx = CanvasRenderingContext2D;
const CREME = "rgb(240,230,205)", MAL = "rgb(200,212,50)", TACHE = "rgb(150,164,20)", FRUIT = "rgb(250,196,44)", NUIT = "rgba(24,30,44,0.92)";

function rond(g: Ctx, x: number, y: number, r: number, c: string): void {
  g.fillStyle = c;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
/** Main tachée : le mal brûle les mains. */
function main(g: Ctx): void {
  g.fillStyle = CREME;
  g.beginPath(); g.roundRect(-0.45, -0.13, 0.9, 1, 0.28); g.fill();
  for (const [x, h] of [[-0.34, -0.78], [-0.11, -0.93], [0.11, -0.87], [0.34, -0.65]]) { g.beginPath(); g.roundRect(x - 0.1, h, 0.2, 0.2 - h, 0.1); g.fill(); }
  g.strokeStyle = CREME; g.lineWidth = 0.23;
  g.beginPath(); g.moveTo(-0.39, 0.48); g.lineTo(-0.74, 0.03); g.stroke();
  for (const [x, y, r] of [[-0.13, 0.16, 0.14], [0.23, 0.42, 0.12], [-0.16, 0.6, 0.11], [0.11, -0.55, 0.085], [-0.34, -0.42, 0.075]]) rond(g, x, y, r, TACHE);
}
function feuille(g: Ctx, x: number, y: number, angle: number, l: number, c: string): void {
  g.save();
  g.translate(x, y); g.rotate(angle);
  g.fillStyle = c;
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l / 2, -l * 0.32, l, 0); g.quadraticCurveTo(l / 2, l * 0.32, 0, 0); g.fill();
  g.restore();
}
/** Racine de mandragore : corps, jambes et bras, feuilles et fruits jaunes. */
function mandragore(g: Ctx): void {
  g.strokeStyle = CREME;
  const bras = (l: number, ...p: number[]): void => { g.lineWidth = l; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); };
  bras(0.52, 0, -0.15, 0, 0, 0, 0.2);
  bras(0.24, -0.08, 0.3, -0.22, 0.55, -0.34, 0.92);
  bras(0.24, 0.08, 0.3, 0.26, 0.55, 0.3, 0.9);
  bras(0.17, -0.16, -0.05, -0.45, 0.1, -0.6, 0.36);
  bras(0.17, 0.16, -0.05, 0.45, 0.08, 0.63, 0.28);
  for (const a of [-2.62, -2.05, -1.1, -0.52]) feuille(g, 0, -0.32, a, 0.74, "rgb(112,170,96)");
  for (const [x, y] of [[-0.2, -0.45], [0.2, -0.45], [0, -0.62]]) rond(g, x, y, 0.15, FRUIT);
}
/** Remède : un flacon bouché, liquide vert-jaune. */
function remede(g: Ctx): void {
  g.fillStyle = "rgb(170,120,70)";
  g.fillRect(-0.16, -0.95, 0.32, 0.22);
  g.fillStyle = "rgba(214,232,236,0.95)";
  g.beginPath(); g.moveTo(-0.2, -0.74); g.lineTo(0.2, -0.74); g.lineTo(0.2, -0.3); g.quadraticCurveTo(0.66, -0.1, 0.62, 0.45); g.quadraticCurveTo(0.58, 0.9, 0, 0.9); g.quadraticCurveTo(-0.58, 0.9, -0.62, 0.45); g.quadraticCurveTo(-0.66, -0.1, -0.2, -0.3); g.closePath(); g.fill();
  g.fillStyle = MAL;
  g.beginPath(); g.moveTo(-0.52, 0.18); g.quadraticCurveTo(0, 0.04, 0.52, 0.18); g.quadraticCurveTo(0.6, 0.78, 0, 0.8); g.quadraticCurveTo(-0.6, 0.78, -0.52, 0.18); g.fill();
  rond(g, -0.24, 0.42, 0.09, "rgba(255,255,220,0.85)");
}
/** Herboristerie : un mortier, son pilon et deux feuilles. */
function herboristerie(g: Ctx): void {
  g.strokeStyle = "rgb(196,170,130)"; g.lineWidth = 0.2;
  g.beginPath(); g.moveTo(0.1, 0.05); g.lineTo(0.6, -0.85); g.stroke();
  feuille(g, -0.1, 0, -2.2, 0.85, "rgb(112,170,96)"); feuille(g, -0.05, 0, -1.6, 0.8, "rgb(136,190,110)");
  g.fillStyle = CREME;
  g.beginPath(); g.moveTo(-0.72, 0); g.lineTo(0.72, 0); g.quadraticCurveTo(0.66, 0.7, 0.22, 0.72); g.lineTo(0.38, 0.92); g.lineTo(-0.38, 0.92); g.lineTo(-0.22, 0.72); g.quadraticCurveTo(-0.66, 0.7, -0.72, 0); g.fill();
}
/** Fermer : une porte barrée de deux planches. */
function fermer(g: Ctx): void {
  g.fillStyle = "rgb(150,104,62)";
  g.beginPath(); g.moveTo(-0.55, 0.9); g.lineTo(-0.55, -0.3); g.quadraticCurveTo(-0.5, -0.92, 0, -0.92); g.quadraticCurveTo(0.5, -0.92, 0.55, -0.3); g.lineTo(0.55, 0.9); g.fill();
  g.strokeStyle = CREME; g.lineWidth = 0.24;
  g.beginPath(); g.moveTo(-0.8, -0.35); g.lineTo(0.8, 0.05); g.moveTo(-0.8, 0.55); g.lineTo(0.8, 0.2); g.stroke();
}
/** Maison de soins : une maison au toit bas, une main posée sur la porte. */
function maisonSoins(g: Ctx): void {
  g.fillStyle = "rgb(150,104,62)";
  g.beginPath(); g.moveTo(-0.98, -0.1); g.lineTo(0, -0.95); g.lineTo(0.98, -0.1); g.closePath(); g.fill();
  g.fillStyle = CREME;
  g.beginPath(); g.moveTo(-0.72, -0.12); g.lineTo(0, -0.72); g.lineTo(0.72, -0.12); g.lineTo(0.72, 0.9); g.lineTo(-0.72, 0.9); g.closePath(); g.fill();
  feuille(g, 0, 0.72, -2.35, 0.78, "rgb(112,170,96)"); feuille(g, 0, 0.72, -0.8, 0.78, "rgb(112,170,96)"); feuille(g, 0, 0.72, -Math.PI / 2, 0.95, "rgb(136,190,110)");
}
/** Volets fermés : les malades sont cachés. */
function volets(g: Ctx): void {
  g.fillStyle = CREME;
  g.beginPath(); g.roundRect(-0.86, -0.9, 1.72, 1.8, 0.12); g.fill();
  for (const x of [-0.72, 0.05]) {
    g.fillStyle = "rgb(150,104,62)"; g.fillRect(x, -0.76, 0.67, 1.52);
    g.fillStyle = "rgb(96,64,38)";
    for (let i = 0; i < 4; i++) g.fillRect(x + 0.1, -0.62 + i * 0.36, 0.47, 0.13);
  }
}
ajouterPictos({ main_tachee: main, mandragore, remede, herboristerie, fermer, maison_soins: maisonSoins, volets });

/** Ce que le dessin demande à la carte. */
export interface CarteMaladie { fiches: { x: number; y: number }[]; hidden: Set<number>; poids?: Record<string, number>; nuit?: number; clairieres?: Map<number, { x: number; y: number; rx: number; ry: number }>; foyersOs?: Map<number, unknown>; contourCase(id: number): [number, number][]; regionAt(x: number, y: number): number | null }

/** Bruit doux entre 0 et 1, le même à chaque partie (dessin seulement). */
function bruit(x: number, y: number): number {
  const h = (i: number, j: number): number => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
}
const FIN = 2; // points par unité de carte

declare const __HERBORISTERIE__: { meta: { taille_px: [number, number]; ancre_px: [number, number] }; images: Record<string, string> };
const HERBO = typeof __HERBORISTERIE__ === "undefined" ? null : __HERBORISTERIE__;
const imgsHerbo = new Map<string, HTMLImageElement>();
function imgHerbo(k: string): HTMLImageElement | undefined {
  if (!HERBO?.images[k]) return undefined;
  let im = imgsHerbo.get(k);
  if (!im) { im = new Image(); im.src = HERBO.images[k]; imgsHerbo.set(k, im); }
  return im;
}

export class RenduMaladie {
  private taches = new Map<number, { c: HTMLCanvasElement; x: number; y: number }>();
  private plants = new Map<number, [number, number][]>();
  private plant: HTMLCanvasElement | null = null;
  constructor(private carte: CarteMaladie) {}

  private tache(id: number): { c: HTMLCanvasElement; x: number; y: number } | null {
    const deja = this.taches.get(id);
    if (deja) return deja;
    const pts = this.carte.contourCase(id);
    if (pts.length < 4) return null;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.floor(Math.min(...xs)), y0 = Math.floor(Math.min(...ys)), w = Math.ceil(Math.max(...xs)) - x0, h = Math.ceil(Math.max(...ys)) - y0;
    const c = document.createElement("canvas");
    c.width = w * FIN; c.height = h * FIN;
    const g = c.getContext("2d")!, im = g.createImageData(c.width, c.height);
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const X = x / FIN + x0, Y = y / FIN + y0;
      const n = 0.42 * bruit(X / 17, Y / 17) + 0.34 * bruit(X / 8 + 9, Y / 8) + 0.24 * bruit(X / 3.2, Y / 3.2 + 5);
      const t = Math.max(0, Math.min(1, (n - 0.49) / 0.05)), bord = Math.max(0, Math.min(1, (n - 0.46) / 0.03)) * (1 - t);
      const o = (y * c.width + x) * 4, a = 0.74 * t + 0.5 * bord + 0.2 * (1 - t) * (1 - bord);
      const k = (v: number, b: number, f: number): number => (0.74 * t * v + 0.5 * bord * b + 0.2 * (1 - t) * (1 - bord) * f) / Math.max(a, 1e-3);
      im.data[o] = k(190, 84, 150); im.data[o + 1] = k(200, 92, 148); im.data[o + 2] = k(46, 20, 104); im.data[o + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    g.globalCompositeOperation = "destination-in";
    g.filter = "blur(2px)";
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo((x - x0) * FIN, (y - y0) * FIN) : g.moveTo((x - x0) * FIN, (y - y0) * FIN)));
    g.closePath(); g.fill();
    const r = { c, x: x0, y: y0 };
    this.taches.set(id, r);
    return r;
  }

  /** Places des plants dans la lande, espacés, loin du centre où se pose le médaillon. */
  private places(id: number): [number, number][] {
    let l = this.plants.get(id);
    if (l) return l;
    l = [];
    const f = this.carte.fiches[id];
    for (let k = 0; k < 900 && l.length < 16; k++) {
      const a = k * 2.39996, r = 5 + 3.1 * Math.sqrt(k), x = f.x + Math.cos(a) * r * 1.15, y = f.y + Math.sin(a) * r;
      if (Math.hypot(x - f.x, y - f.y) < 22 || l.some(([u, v]) => Math.hypot(u - x, v - y) < 15 + 3 * bruit(k, id))) continue;
      if ([[0, 0], [7, 0], [-7, 0], [0, 6], [0, -6]].every(([u, v]) => this.carte.regionAt(x + u, y + v) === id)) l.push([x, y]);
    }
    this.plants.set(id, l);
    return l;
  }
  private imagePlant(): HTMLCanvasElement {
    if (this.plant) return this.plant;
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const g = c.getContext("2d")!;
    g.translate(48, 50);
    g.fillStyle = "rgba(20,8,26,0.45)";
    g.beginPath(); g.ellipse(0, 5, 42, 22, 0, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 8; i++) { g.save(); g.scale(1, 0.7); feuille(g, 0, 0, (i * Math.PI) / 4 + 0.3, 42, i % 2 ? "rgb(58,104,58)" : "rgb(48,88,52)"); g.restore(); }
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.6, x = Math.cos(a) * 13, y = Math.sin(a) * 9 - 3;
      rond(g, x, y, 11, "rgb(120,74,10)"); rond(g, x, y, 9.5, FRUIT); rond(g, x - 3, y - 3, 3, "rgb(255,240,170)");
    }
    return (this.plant = c);
  }

  /** Au sol, sous les troupes : taches et plants. */
  sol(g: Ctx, m: EtatMaladie): void {
    for (const [k, inf] of Object.entries(m.infectees)) {
      const id = Number(k);
      if (this.carte.hidden.has(id) || inf.cachee) continue;
      const t = this.tache(id);
      if (!t) continue;
      g.drawImage(t.c, t.x, t.y, t.c.width / FIN, t.c.height / FIN);
    }
    for (const [k, reste] of Object.entries(m.landes)) {
      const id = Number(k);
      if (this.carte.hidden.has(id)) continue;
      const l = this.places(id), n = Math.ceil((l.length * reste) / CUEILLETTE.fruits);
      for (let i = 0; i < n; i++) g.drawImage(this.imagePlant(), l[i][0] - 7, l[i][1] - 7, 14, 14);
    }
    this.herboristeries(g, m);
  }

  /** D345 : l'Herboristerie bâtie, dessinée sur sa lande (cabane, fioles, plantations), coupée au bord de la région. */
  private herboristeries(g: Ctx, m: EtatMaladie): void {
    if (!HERBO) return;
    const poids = this.carte.poids ?? { ete: 1 };
    const sais = Object.entries(poids).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "ete";
    const im = imgHerbo(sais) ?? imgHerbo("ete"), lueur = imgHerbo("lueur");
    if (!im?.complete) return;
    const k = HERBORISTERIE_VISUEL.echelle, [w, h] = HERBO.meta.taille_px, [ax, ay] = HERBO.meta.ancre_px;
    const nuit = this.carte.nuit ?? 0;
    this.carte.clairieres?.clear();
    for (const k2 of Object.keys(m.cueillettes)) {
      const id = Number(k2), f = this.carte.fiches[id];
      if (!f || this.carte.hidden.has(id)) continue;
      const pts = this.carte.contourCase(id);
      if (pts.length < 4) continue;
      const x = f.x, y = f.y + (this.carte.foyersOs?.has(id) ? HERBORISTERIE_VISUEL.decalageFoyer : 0);
      const c = HERBORISTERIE_VISUEL.clairiere;
      this.carte.clairieres?.set(id, { x, y: y + c.dy, rx: c.rx, ry: c.ry });
      g.save();
      g.beginPath();
      pts.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v)));
      g.closePath(); g.clip();
      g.drawImage(im, x - ax * k, y - ay * k, w * k, h * k);
      if (lueur?.complete) {
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = HERBORISTERIE_VISUEL.lueurJour + HERBORISTERIE_VISUEL.lueurNuit * nuit;
        g.drawImage(lueur, x - ax * k, y - ay * k, w * k, h * k);
      }
      g.restore();
    }
  }

  /** Par-dessus la carte : pastilles et médaillons. */
  dessus(g: Ctx, px: number, m: EtatMaladie, jour: number, enChantier: Set<number>, maisonAbimee?: number): void {
    this.posees = [];
    if (maisonAbimee !== undefined && !enChantier.has(maisonAbimee)) { const f = this.carte.fiches[maisonAbimee]; this.pastille(g, f.x, f.y + 34 * px, px, tr("Abîmée"), "maison_soins"); }
    for (const [k, inf] of Object.entries(m.infectees)) {
      const id = Number(k), f = this.carte.fiches[id];
      if (!this.carte.hidden.has(id)) this.pastille(g, f.x, f.y + 34 * px, px, inf.cachee ? tr("Volets fermés") : inf.tues ? `${tr("Infectée")} · ${tr(inf.tues > 1 ? "{n} morts" : "{n} mort").replace("{n}", String(inf.tues))}` : tr("Infectée"), inf.cachee ? "volets" : "main_tachee");
    }
    for (const [k, fin] of Object.entries(m.protegees)) {
      const id = Number(k), f = this.carte.fiches[id];
      if (m.dureeRemede > 0 && fin < JAMAIS && !this.carte.hidden.has(id)) this.sablier(g, f.x + 26 * px, f.y - 24 * px, px, Math.max(0, Math.min(1, (fin - jour) / m.dureeRemede)));
    }
    for (const [k, reste] of Object.entries(m.landes)) {
      const id = Number(k), f0 = this.carte.fiches[id];
      if (this.carte.hidden.has(id) || reste <= 0 || enChantier.has(id)) continue;
      const q = m.cueillettes[id], R = 17 * px;
      // D311 (Thomas, 30/12) : sur une case foyer, le tas d'os occupe le centre ; la mandragore se pose au-dessus
      const f = this.carte.foyersOs?.has(id) ? { x: f0.x, y: f0.y - 30 - R } : f0;
      rond(g, f.x, f.y, R + 1.5 * px, "rgba(10,8,16,0.55)"); rond(g, f.x, f.y, R, "rgba(26,22,36,0.95)");
      g.lineWidth = 2.4 * px;
      g.strokeStyle = q ? "rgba(250,196,44,0.35)" : FRUIT;
      g.beginPath(); g.arc(f.x, f.y, R, 0, Math.PI * 2); g.stroke();
      if (q) {
        // Herboristerie bâtie : l'anneau se remplit jusqu'à la prochaine récolte
        const r = q.lente ? CUEILLETTE.lente : CUEILLETTE.rapide, p = Math.max(0, Math.min(1, 1 - (q.prochaine - jour) / r.jours));
        g.strokeStyle = FRUIT;
        g.beginPath(); g.arc(f.x, f.y, R, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); g.stroke();
      }
      picto(g, q ? "herboristerie" : "mandragore", f.x, f.y, 11.5 * px, 1);
    }
  }

  /** Pastilles déjà posées sur cette image : la suivante descend plutôt que d'en couvrir une (D321). */
  private posees: { x: number; y: number; w: number }[] = [];
  private pastille(g: Ctx, x: number, y: number, px: number, txt: string, icone: string): void {
    g.font = `700 ${15 * px}px Georgia, serif`;
    const w = g.measureText(txt).width + 46 * px, h = 26 * px, x0 = x - w / 2;
    for (let k = 0; k < 4; k++) {
      const p = this.posees.find((q) => Math.abs(q.x - x) < (q.w + w) / 2 + 4 * px && Math.abs(q.y - y) < h + 4 * px);
      if (!p) break;
      y = p.y + h + 5 * px;
    }
    this.posees.push({ x, y, w });
    g.save();
    g.shadowColor = "rgba(0,0,0,0.45)"; g.shadowBlur = 6 * px; g.shadowOffsetY = 2 * px;
    g.fillStyle = NUIT;
    g.beginPath(); g.roundRect(x0, y - h / 2, w, h, h / 2); g.fill();
    g.restore();
    g.strokeStyle = MAL; g.lineWidth = 2 * px; g.stroke();
    picto(g, icone, x0 + 19 * px, y, 9.5 * px, 1);
    g.fillStyle = "#faf4e6"; g.textAlign = "left"; g.textBaseline = "middle";
    g.fillText(txt, x0 + 33 * px, y + 0.5 * px);
  }

  /** Temps qui reste au remède : le sable vert-jaune descend. */
  private sablier(g: Ctx, x: number, y: number, px: number, reste: number): void {
    const R = 13 * px, u = R / 13;
    rond(g, x, y, R, NUIT);
    g.strokeStyle = MAL; g.lineWidth = 1.8 * u;
    g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.stroke();
    const haut = 7 * u * reste, bas = 7 * u * (1 - reste);
    g.fillStyle = MAL;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - (5 * haut) / 7, y - haut); g.lineTo(x + (5 * haut) / 7, y - haut); g.fill();
    g.beginPath(); g.moveTo(x - 5 * u, y + 7 * u); g.lineTo(x + 5 * u, y + 7 * u); g.lineTo(x + 5 * u - (5 * bas) / 7, y + 7 * u - bas); g.lineTo(x - 5 * u + (5 * bas) / 7, y + 7 * u - bas); g.fill();
    g.strokeStyle = CREME; g.lineWidth = 1.3 * u;
    g.beginPath(); g.moveTo(x - 5.5 * u, y - 7.5 * u); g.lineTo(x + 5.5 * u, y - 7.5 * u); g.lineTo(x - 5.5 * u, y + 7.5 * u); g.lineTo(x + 5.5 * u, y + 7.5 * u); g.closePath(); g.stroke();
  }
}
