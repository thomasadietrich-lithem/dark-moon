/**
 * D58 (Thomas, 2026-12-24 12 h 02 : « un effet un peu tentaculaire… néfaste sur la tuile… sur ses frontières, peut-être
 * un mur invisible qui se forme, un peu magique… un énorme tas d'os pour les bandes de squelettes » ; animation validée
 * « Parfait » à 12 h 59 sur troupes/foyer_os_v1.gif, script troupes/src/foyer_os_v1.py, brief troupes §17).
 *
 * Case foyer découverte : sol assombri et violacé vers l'intérieur, vrilles noires à cœur violet qui partent du centre,
 * rideau violet qui ondule sur la frontière avec des étincelles, grand tas d'os peint au centre (taille selon la force).
 * Purifiée : tout s'efface en 2 s, il reste un tas brisé (D280) : os éparpillés et crâne fendu, sous le picto de la région.
 *
 * Pour le téléphone, tout ce qui est fixe est peint une seule fois par case (sol, vrilles, tas, rideau en deux calques) ;
 * à chaque image ne bougent que les lueurs, le rideau (fondu entre ses deux calques), les impulsions et les étincelles.
 * Unités : celles de la carte (1280 × 720), soit la moitié du script de la maquette.
 */
import { RACINES_TRAJET_S } from "../data/foyer_os";

/** D133 (Thomas, 2026-12-26 : « ralentir les pulsations des nids à squelettes ») : tous les rythmes deux fois plus lents. */
const LENTEUR = 2;

export type FoyerVu = { force: number; eteint: boolean };

type Calques = {
  x0: number; y0: number; cx: number; cy: number;
  sol: HTMLCanvasElement; vrilles: HTMLCanvasElement; rideauA: HTMLCanvasElement; rideauB: HTMLCanvasElement;
  chemins: [number, number][][]; bord: [number, number][];
};

/** Fondu de la purification, en millisecondes. */
export const FONDU_PURIFIE = 2000;
/** Taille du tas selon la force 1 à 3. */
// D79 (Thomas, 2026-12-24 16 h 43 : « Le tas d'ossements ne devrait pas être plus grand que la citadelle ») : réglages du fil TROUPES
export const TAILLE_TAS = [0.45, 0.55, 0.65];

function toile(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
}

/** Tirage fixé par la case (même dessin à chaque chargement). */
function alea(graine: number): () => number {
  let s = (graine * 2654435761) >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function normal(r: () => number): number {
  return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
}

let tasCache: HTMLCanvasElement | null = null;
let briseCache: HTMLCanvasElement | null = null;

/** Le tas d'os peint (ombre ronde, os empilés en monticule, quatre crânes), 85 × 60 unités, dessiné en double. */
export function tasDOs(): HTMLCanvasElement {
  if (tasCache) return tasCache;
  const W = 170, H = 120, c = toile(W, H), d = c.getContext("2d")!;
  // ombre ronde floue
  d.save();
  d.filter = "blur(8px)";
  d.fillStyle = "rgba(20,8,24,0.92)";
  d.beginPath();
  d.ellipse(85, 91, 75, 21, 0, 0, Math.PI * 2);
  d.fill();
  d.restore();
  const r = alea(3);
  d.lineCap = "round";
  for (let k = 0; k < 420; k++) {
    const h = Math.max(0, 1 - Math.abs(normal(r) * 0.42));
    const x = 85 + normal(r) * 34 * (1 - 0.5 * h), y = 96 - h * 62 + normal(r) * 4;
    if (Math.abs(x - 85) > 70) continue;
    const a = r() * Math.PI, L = 9 + r() * 11, dx = (Math.cos(a) * L) / 2, dy = (Math.sin(a) * L) / 4;
    const lum = Math.round(120 + 105 * h + normal(r) * 14), col = `rgb(${lum},${Math.round(lum * 0.93)},${Math.round(lum * 0.8)})`;
    d.strokeStyle = "rgb(60,45,40)";
    d.lineWidth = 5;
    d.beginPath(); d.moveTo(x - dx, y - dy); d.lineTo(x + dx, y + dy); d.stroke();
    d.strokeStyle = col;
    d.lineWidth = 3;
    d.beginPath(); d.moveTo(x - dx, y - dy); d.lineTo(x + dx, y + dy); d.stroke();
    d.fillStyle = col;
    for (const e of [-1, 1]) { d.beginPath(); d.arc(x + e * dx, y + e * dy, 2.5, 0, Math.PI * 2); d.fill(); }
  }
  const cranes: [number, number, number][] = [[85, 36, 1.2], [60, 66, 0.85], [110, 70, 0.9], [92, 84, 0.75]];
  cranes.forEach(([x, y, s], k) => {
    const lum = 228 - k * 6;
    d.fillStyle = "rgb(55,40,38)";
    d.beginPath(); d.ellipse(x, y - 0.5 * s, 9 * s, 8.5 * s, 0, 0, Math.PI * 2); d.fill();
    d.fillStyle = `rgb(${lum},${lum - 12},${lum - 34})`;
    d.beginPath(); d.ellipse(x, y - 0.5 * s, 8 * s, 7.5 * s, 0, 0, Math.PI * 2); d.fill();
    d.fillStyle = `rgb(${lum - 20},${lum - 30},${lum - 50})`;
    d.fillRect(x - 4.5 * s, y + 4 * s, 9 * s, 5 * s);
    d.fillStyle = "rgb(25,12,22)";
    for (const e of [-1, 1]) { d.beginPath(); d.ellipse(x + e * 3.6 * s, y + 0.75 * s, 2.6 * s, 2.25 * s, 0, 0, Math.PI * 2); d.fill(); }
    d.fillStyle = "rgb(40,25,30)";
    d.beginPath(); d.moveTo(x, y + 3.5 * s); d.lineTo(x - 1.3 * s, y + 5.5 * s); d.lineTo(x + 1.3 * s, y + 5.5 * s); d.fill();
  });
  tasCache = c;
  return c;
}

/**
 * D280 (Thomas, 2026-12-29 13 h 07 : « après purification ») : le tas détruit d'un foyer purifié. Plus de monticule :
 * des os cassés épars au sol, un crâne fendu couché et des éclats. Dessiné en double, traits nets, sans flou.
 */
export function tasBrise(): HTMLCanvasElement {
  if (briseCache) return briseCache;
  const c = toile(200, 80), d = c.getContext("2d")!, r = alea(11);
  d.lineCap = "round";
  d.lineJoin = "round";
  const TRAIT = "rgb(46,38,36)";
  // os cassés : un bout rond, l'autre en biseau
  const os = (x: number, y: number, a: number, L: number, lum: number) => {
    const ux = Math.cos(a), uy = Math.sin(a) * 0.55, col = `rgb(${lum},${lum - 8},${lum - 26})`;
    const x2 = x + ux * L, y2 = y + uy * L;
    for (const [coul, lw, e] of [[TRAIT, 9, 5.4], [col, 5, 3.4]] as [string, number, number][]) {
      d.strokeStyle = d.fillStyle = coul;
      d.lineWidth = lw;
      d.beginPath(); d.moveTo(x, y); d.lineTo(x2, y2); d.stroke();
      for (const s of [-1, 1]) { d.beginPath(); d.arc(x - uy * 4 * s, y + ux * 3 * s, e, 0, Math.PI * 2); d.fill(); }
    }
    // la cassure : une encoche sombre au bout
    d.fillStyle = TRAIT;
    d.beginPath(); d.moveTo(x2 + ux * 4, y2 - 5); d.lineTo(x2 - ux * 4, y2); d.lineTo(x2 + ux * 4, y2 + 5); d.fill();
  };
  for (const [x, y, a, L] of [[28, 30, 0.5, 20], [62, 60, 2.7, 24], [150, 26, 2.4, 19], [172, 52, 3.5, 22], [128, 66, 0.2, 20], [84, 22, 0.1, 17], [40, 50, 5.7, 15]] as [number, number, number, number][]) os(x, y, a, L, 176 + Math.round(r() * 22));
  // éclats
  for (let k = 0; k < 14; k++) {
    const x = 14 + r() * 172, y = 18 + r() * 52, s = 2.5 + r() * 2.5, a = r() * 6.3;
    d.fillStyle = "rgb(188,180,160)"; d.strokeStyle = TRAIT; d.lineWidth = 1.6;
    d.beginPath(); d.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s); d.lineTo(x + Math.cos(a + 2) * s, y + Math.sin(a + 2) * s); d.lineTo(x + Math.cos(a + 4) * s, y + Math.sin(a + 4) * s); d.closePath(); d.fill(); d.stroke();
  }
  // le crâne couché, fendu, sa calotte tombée à côté
  d.save();
  d.translate(98, 46); d.rotate(-0.45);
  d.fillStyle = "rgb(212,203,180)"; d.strokeStyle = TRAIT; d.lineWidth = 3;
  d.beginPath(); d.arc(0, 0, 15, 0.1, Math.PI * 1.25); d.lineTo(-4, -5); d.lineTo(1, -10); d.lineTo(5, -3); d.lineTo(11, -7); d.closePath(); d.fill(); d.stroke();
  d.fillStyle = "rgb(30,22,26)";
  for (const e of [-6, 5]) { d.beginPath(); d.ellipse(e, 4, 3.6, 3.2, 0, 0, Math.PI * 2); d.fill(); }
  d.restore();
  d.fillStyle = "rgb(196,187,164)"; d.strokeStyle = TRAIT; d.lineWidth = 2.6;
  d.beginPath(); d.arc(122, 40, 10, Math.PI * 1.05, Math.PI * 1.95); d.lineTo(127, 36); d.lineTo(122, 41); d.lineTo(117, 36); d.closePath(); d.fill(); d.stroke();
  briseCache = c;
  return c;
}

/**
 * Calques fixes d'une case foyer. `dans(x, y)` dit si un point de la carte est dans la case ; (x0, y0, x1, y1) la boîte
 * de la case ; (cx, cy) son centre.
 */
export function calquesFoyer(id: number, x0: number, y0: number, x1: number, y1: number, cx: number, cy: number, dans: (x: number, y: number) => boolean): Calques | null {
  const M = 16;
  x0 = Math.floor(x0) - M; y0 = Math.floor(y0) - M;
  const w = Math.ceil(x1) + M - x0, h = Math.ceil(y1) + M - y0;
  if (w <= 0 || h <= 0) return null;
  const nette = toile(w, h), ng = nette.getContext("2d")!, im = ng.createImageData(w, h);
  const bord: [number, number][] = [];
  let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!dans(x + x0, y + y0)) continue;
    n++;
    const o = (y * w + x) * 4;
    im.data[o] = im.data[o + 1] = im.data[o + 2] = im.data[o + 3] = 255;
    if (!dans(x + x0 + 1, y + y0) || !dans(x + x0 - 1, y + y0) || !dans(x + x0, y + y0 + 1) || !dans(x + x0, y + y0 - 1)) bord.push([x, y]);
  }
  if (!n) return null;
  ng.putImageData(im, 0, 0);
  const r = alea(id + 7);
  // sol : plus sombre et violacé vers l'intérieur (rampe d'environ 20 unités depuis la frontière)
  const sol = toile(w, h), sg = sol.getContext("2d")!;
  sg.filter = "blur(9px)";
  sg.drawImage(nette, 0, 0);
  sg.filter = "none";
  // la rampe ne commence qu'à la frontière : on renforce le flou au carré
  sg.globalCompositeOperation = "source-in";
  sg.drawImage(sol, 0, 0);
  sg.globalCompositeOperation = "destination-in";
  sg.drawImage(nette, 0, 0);
  sg.globalCompositeOperation = "source-in";
  sg.fillStyle = "rgb(158,133,178)";
  sg.fillRect(0, 0, w, h);
  // vrilles qui partent du centre vers la frontière, avec de petites branches
  const pcx = cx - x0, pcy = cy - y0;
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && dans(x + x0, y + y0);
  const chemins: [number, number][][] = [];
  for (let i = 0; i < 18; i++) {
    let a = (i / 18) * Math.PI * 2 + normal(r) * 0.2, px = pcx, py = pcy;
    const pts: [number, number][] = [[px, py]];
    for (let k = 0; k < 120; k++) {
      a += normal(r) * 0.22;
      px += 1.6 * Math.cos(a); py += 1.6 * Math.sin(a);
      if (!inside(Math.floor(px), Math.floor(py))) break;
      pts.push([px, py]);
    }
    chemins.push(pts);
  }
  const vrilles = toile(w, h), vg = vrilles.getContext("2d")!;
  vg.lineCap = "round";
  const peindre = (g: CanvasRenderingContext2D) => {
    for (const v of chemins) {
      for (let j = 0; j < v.length - 1; j++) {
        const f = 1 - j / v.length, lw = Math.max(1, 4 * f * 0.9), al = 0.82 * Math.pow(f, 0.6);
        g.strokeStyle = `rgba(14,3,16,${al.toFixed(3)})`;
        g.lineWidth = lw + 1.5;
        g.beginPath(); g.moveTo(v[j][0], v[j][1]); g.lineTo(v[j + 1][0], v[j + 1][1]); g.stroke();
        g.strokeStyle = `rgba(120,40,150,${al.toFixed(3)})`;
        g.lineWidth = Math.max(0.5, lw - 1.5);
        g.beginPath(); g.moveTo(v[j][0], v[j][1]); g.lineTo(v[j + 1][0], v[j + 1][1]); g.stroke();
      }
      for (let j = 4; j < v.length - 4; j += 7) {
        const [ax, ay] = v[j], [bx, by] = v[j + 1];
        let a = Math.atan2(by - ay, bx - ax) + (r() < 0.5 ? -1 : 1), px = ax, py = ay;
        g.strokeStyle = "rgba(20,5,24,0.75)";
        g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(px, py);
        for (let k = 0; k < 12; k++) {
          a += normal(r) * 0.3;
          px += 1.3 * Math.cos(a); py += 1.3 * Math.sin(a);
          if (!inside(Math.floor(px), Math.floor(py))) break;
          g.lineTo(px, py);
        }
        g.stroke();
      }
    }
  };
  // halo flou dessous, puis le trait net (comme la maquette)
  const flou = toile(w, h), fg = flou.getContext("2d")!;
  fg.lineCap = "round";
  peindre(fg);
  vg.filter = "blur(1px)";
  vg.drawImage(flou, 0, 0);
  vg.filter = "none";
  vg.drawImage(flou, 0, 0);
  // rideau : traits verticaux qui montent de la frontière, en deux calques de hauteurs différentes (fondu entre eux)
  const pris = bord.filter(() => r() < Math.min(1, 350 / bord.length));
  const rideau = (haut: number, moitie: number) => {
    const c = toile(w, h), g = c.getContext("2d")!;
    pris.forEach(([x, y], i) => {
      if (i % 2 !== moitie) return;
      const hh = haut * (0.75 + 0.5 * r());
      const gr = g.createLinearGradient(0, y, 0, y - hh);
      gr.addColorStop(0, "rgba(170,80,220,0.75)");
      gr.addColorStop(1, "rgba(170,80,220,0)");
      g.fillStyle = gr;
      g.fillRect(x - 0.6, y - hh, 1.2, hh);
    });
    // la frontière elle-même, qui luit (D79 : liseré net de 2 px)
    g.fillStyle = "rgb(210,130,255)";
    for (const [x, y] of bord) g.fillRect(x - 1, y - 1, 2, 2);
    const b = toile(w, h), bg = b.getContext("2d")!;
    bg.filter = "blur(0.8px)";
    bg.drawImage(c, 0, 0);
    return b;
  };
  return { x0, y0, cx, cy, sol, vrilles, rideauA: rideau(15, 0), rideauB: rideau(24, 1), chemins, bord: pris };
}

/**
 * Dessine une case foyer. `k` = 1 (actif) à 0 (purifié, fondu fini) ; `t` en secondes ; `force` 1 à 3.
 */
export function dessinerFoyer(g: CanvasRenderingContext2D, C: Calques, k: number, t: number, force: number): void {
  const s = TAILLE_TAS[Math.max(0, Math.min(2, force - 1))];
  if (k > 0.001) {
    const ph = Math.sin(2 * Math.PI * t / (4.3 * LENTEUR));
    g.save();
    g.globalAlpha = 0.3 * k; // D79 : sol moins sombre, la case reste lisible
    g.globalCompositeOperation = "multiply";
    g.drawImage(C.sol, C.x0, C.y0);
    g.restore();
    g.save();
    // les vrilles respirent
    g.globalAlpha = k * (0.75 + 0.1 * ph);
    g.drawImage(C.vrilles, C.x0, C.y0);
    // D79 : l'énergie voyage dans les racines, du tas vers la frontière : 3 impulsions par vrille, avec une traînée
    C.chemins.forEach((v, i) => {
      if (v.length < 3) return;
      const n = v.length;
      for (let m = 0; m < 3; m++) {
        const f = ((((t / RACINES_TRAJET_S + i * 0.07 + m / 3) % 1) + 1) % 1);
        const q = Math.floor(f * (n - 1));
        for (let tr = 4; tr >= 1; tr--) {
          const qq = q - tr * 2;
          if (qq < 0) continue;
          g.globalAlpha = k * 0.45 * (1 - tr / 5);
          g.fillStyle = "rgb(200,110,250)";
          g.beginPath(); g.arc(C.x0 + v[qq][0], C.y0 + v[qq][1], 1.4 - tr * 0.2, 0, Math.PI * 2); g.fill();
        }
        const [x, y] = v[q];
        g.globalAlpha = k * 0.28;
        g.fillStyle = "rgb(200,110,250)";
        g.beginPath(); g.arc(C.x0 + x, C.y0 + y, 3.6, 0, Math.PI * 2); g.fill();
        g.globalAlpha = k;
        g.fillStyle = "rgb(255,225,255)";
        g.beginPath(); g.arc(C.x0 + x, C.y0 + y, 1.5, 0, Math.PI * 2); g.fill();
      }
    });
    // rideau : fondu entre ses deux calques, qui monte et descend un peu
    const a = 0.5 + 0.5 * Math.sin(2 * Math.PI * t / (2.15 * LENTEUR));
    g.globalAlpha = k * (0.7 + 0.3 * a);
    g.drawImage(C.rideauA, C.x0, C.y0 - 1.5 * a);
    g.globalAlpha = k * (0.7 + 0.3 * (1 - a));
    g.drawImage(C.rideauB, C.x0, C.y0 - 1.5 * (1 - a));
    // étincelles qui montent du mur
    for (let i = 0; i < 24 && C.bord.length; i++) {
      const j = (i * 7919 + Math.floor(t / (1.4 * LENTEUR) + i * 0.37) * 104729) % C.bord.length;
      const f = ((t / (1.4 * LENTEUR) + i * 0.37) % 1 + 1) % 1, [x, y] = C.bord[j];
      g.globalAlpha = k * 0.78 * (1 - f);
      g.fillStyle = "rgb(225,170,255)";
      g.beginPath(); g.arc(C.x0 + x, C.y0 + y - f * 22, 1.4, 0, Math.PI * 2); g.fill();
    }
    // lueur violette sous le tas, qui pulse
    const gl = (110 + 60 * ph) / 255;
    g.globalAlpha = k * gl;
    g.translate(C.cx, C.cy);
    g.scale(1, 0.36 * s);
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, 48 * s);
    rg.addColorStop(0, "rgba(150,60,200,1)");
    rg.addColorStop(1, "rgba(150,60,200,0)");
    g.fillStyle = rg;
    g.beginPath(); g.arc(0, 0, 48 * s, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  g.save();
  // le tas : grand et clair tant que le foyer vit
  if (k > 0.001) {
    const T = tasDOs(), ws = (T.width / 2) * 0.9 * s, hs = (T.height / 2) * 0.9 * s;
    g.globalAlpha = k;
    g.drawImage(T, C.cx - ws / 2, C.cy - hs * 0.78, ws, hs);
  }
  // D280 : purifié, le tas est détruit ; il reste au sol, plus bas que le picto de la région, sans le toucher
  if (k < 0.999) {
    const B = tasBrise(), ws = B.width * 0.3, hs = B.height * 0.3;
    g.globalAlpha = 1 - k;
    g.drawImage(B, C.cx - ws / 2, C.cy + 20, ws, hs);
  }
  g.restore();
}
