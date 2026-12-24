/**
 * D28 et D29 (Thomas, 2026-12-23) : braseros inspirés des incendies, halo de la carte graphique, neige fondue autour.
 * Le feu reprend la recette de feu.ts (particules sur sprites dégradés), sans fumée noire : un brasero protège,
 * il ne brûle pas la case. Le halo est une petite image animée calculée par CarteGL, posée au sol sous le feu.
 */
type Ctx = CanvasRenderingContext2D;

/** Rayons au sol, en unités de carte, et taille du feu (D54, Thomas, 2026-12-24 : première taille de « Foyer »). */
// D78 (Thomas, 2026-12-24) : braseros deux fois plus petits, halo et neige fondue compris
export const BRASERO_FX = { fonte: 15, halo: 31, aplati: 0.68, feu: 0.29 };

const T = 64;
let sprites: { corps: HTMLCanvasElement; coeur: HTMLCanvasElement; orange: HTMLCanvasElement; rouge: HTMLCanvasElement; braise: HTMLCanvasElement; fumee: HTMLCanvasElement } | null = null;

function rond(arrets: [number, string][]): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = T;
  const g = c.getContext("2d")!;
  const d = g.createRadialGradient(T / 2, T / 2, 0, T / 2, T / 2, T / 2);
  for (const [o, k] of arrets) d.addColorStop(o, k);
  g.fillStyle = d;
  g.fillRect(0, 0, T, T);
  return c;
}

const preparer = (): NonNullable<typeof sprites> => sprites ??= {
  corps: rond([[0, "rgba(255,150,40,.9)"], [0.45, "rgba(235,90,20,.55)"], [1, "rgba(200,50,10,0)"]]),
  coeur: rond([[0, "rgba(255,240,175,.95)"], [0.35, "rgba(255,185,70,.6)"], [1, "rgba(240,100,20,0)"]]),
  orange: rond([[0, "rgba(255,150,45,.8)"], [0.4, "rgba(230,85,20,.4)"], [1, "rgba(180,40,10,0)"]]),
  rouge: rond([[0, "rgba(225,75,20,.7)"], [0.4, "rgba(160,35,10,.35)"], [1, "rgba(90,15,5,0)"]]),
  braise: rond([[0, "rgba(255,240,190,1)"], [0.3, "rgba(255,160,50,.85)"], [1, "rgba(255,90,20,0)"]]),
  fumee: rond([[0, "rgba(255,255,255,.55)"], [0.5, "rgba(255,255,255,.25)"], [1, "rgba(255,255,255,0)"]]),
};

const h = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Vacillement commun au feu et au halo d'un brasero (0,8 à 1). */
export const vacille = (t: number, id: number): number => 0.9 + 0.06 * Math.sin(t * 7.3 + id) + 0.04 * Math.sin(t * 12.1 + id * 2.7);

/** Pose le halo (image de CarteGL) au sol : le jour il teinte, la nuit il éclaire vraiment ce qu'il touche. */
export function poserHalo(g: Ctx, halo: CanvasImageSource, x: number, y: number, r: number, nuit: number, force: number): void {
  const ry = r * BRASERO_FX.aplati;
  g.save();
  g.globalAlpha = force * (0.5 - 0.22 * nuit);
  g.drawImage(halo, x - r, y - ry, r * 2, ry * 2);
  // « color-dodge » multiplie la lumière du sol au lieu de poser un voile : l'herbe et les murs réapparaissent la nuit
  g.globalCompositeOperation = "color-dodge";
  g.globalAlpha = force * (0.22 + 0.6 * nuit);
  g.drawImage(halo, x - r, y - ry, r * 2, ry * 2);
  g.restore();
}

/** Feu d'un brasero, pied des flammes en (x, y). */
export function dessinerFeuBrasero(g: Ctx, x: number, y: number, t: number, id: number, nuit: number): void {
  const S = preparer(), z = BRASERO_FX.feu;
  g.save();
  // fumée claire, fine, prise dans la lueur près du feu
  for (let k = 0; k < 12; k++) {
    const u = (t * 0.22 + k / 12 + h(k + id) * 0.05) % 1;
    const r = (3 + u * 11) * z;
    g.globalAlpha = 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - 0.55 * nuit);
    g.drawImage(S.fumee, x + Math.sin(u * 5 + k + id) * 4 * z * u + u * u * 16 * z - r, y - (24 + u * 62) * z - r, r * 2, r * 2);
  }
  const langue = (k: number, sprite: HTMLCanvasElement | null, a: number, taille: number): void => {
    const per = 0.6 + h(k * 11 + id) * 0.5;
    const u = ((t + h(k * 13 + id) * per) % per) / per;
    const px = x + (h(k * 17 + id) - 0.5) * 19 * z * (1 - u * 0.75) + Math.sin(t * 6 + k * 1.7) * 2.2 * z * u;
    const py = y - 2 * z - u * (24 + 16 * h(k * 5 + id)) * z;
    const r = (5.6 - 3.8 * u) * z * (0.8 + 0.4 * h(k * 23 + id)) * taille;
    g.globalAlpha = Math.min(1, (1 - u) * 1.3) * a;
    g.drawImage(sprite ?? (u < 0.3 ? S.coeur : u < 0.68 ? S.orange : S.rouge), px - r, py - r * 1.8, r * 2, r * 3.6);
  };
  // corps opaque d'abord : sur la neige, des flammes seulement additives disparaîtraient dans le blanc
  for (let k = 0; k < 16; k++) langue(k, S.corps, 0.6, 1.15);
  g.globalCompositeOperation = "lighter";
  for (let k = 0; k < 18; k++) langue(k, null, 0.7, 1);
  for (let k = 0; k < 9; k++) {
    const per = 1.6 + h(k * 29 + id) * 1.6;
    const u = ((t + h(k * 31 + id) * per) % per) / per;
    const r = (1.3 + h(k * 41) * 1.1) * z;
    g.globalAlpha = (1 - u) * (0.65 + 0.35 * Math.sin(t * 20 + k));
    g.drawImage(S.braise, x + (h(k * 37 + id) - 0.5) * 16 * z + Math.sin(t * 3.4 + k * 2.1) * 7 * z * u - r * 2, y - (8 + u * 58) * z - r * 2, r * 4, r * 4);
  }
  g.restore();
}

/** Halo sans WebGL : mêmes couleurs, sans le bord mouvant. */
let haloSimple: HTMLCanvasElement | null = null;
export const haloFixe = (): HTMLCanvasElement => haloSimple ??= rond([
  [0, "rgba(255,184,107,1)"], [0.25, "rgba(255,150,64,.66)"], [0.5, "rgba(250,118,36,.37)"], [0.75, "rgba(245,94,24,.13)"], [1, "rgba(245,92,23,0)"],
]);

const hh = (x: number, y: number): number => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function grain(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y), l = (u: number): number => u * u * (3 - 2 * u), fx = l(x - i), fy = l(y - j);
  const haut = hh(i, j) + (hh(i + 1, j) - hh(i, j)) * fx, bas = hh(i, j + 1) + (hh(i + 1, j + 1) - hh(i, j + 1)) * fx;
  return haut + (bas - haut) * fy;
}
const pas = (a: number, b: number, v: number): number => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };

const plaques = new Map<string, { sol: CanvasImageSource; c: HTMLCanvasElement }>();
/** D29 : plaque de terre détrempée posée sur la neige, au pied du brasero (calculée une fois par case et par sol). */
export function poserFonte(g: Ctx, sol: HTMLImageElement | HTMLCanvasElement, largeur: number, x: number, y: number, hiver: number): void {
  const R = BRASERO_FX.fonte * 1.6, n = Math.ceil(R * 4), cle = `${x},${y}`;
  let p = plaques.get(cle);
  if (!p || p.sol !== sol) {
    const c = document.createElement("canvas");
    c.width = c.height = n;
    const d = c.getContext("2d")!, m = d.createImageData(n, n), b0 = d.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const qx = x - R + i / 2, qy = y - R + j / 2;
      const b = grain(qx * 0.16, qy * 0.16) * 0.6 + grain(qx * 0.45, qy * 0.45) * 0.28 + grain(qx * 1.3, qy * 1.3) * 0.12;
      const r = Math.hypot(qx - x, (qy - y) / 0.72) / BRASERO_FX.fonte;
      const f = 1 - pas(0.72, 1, r + (b - 0.5) * 0.95);
      m.data[(j * n + i) * 4 + 3] = 255 * pas(0.25, 0.8, f);
      // liseré de neige mouillée, plus sombre et bleuté
      const k = (j * n + i) * 4;
      b0.data[k] = 70; b0.data[k + 1] = 84; b0.data[k + 2] = 112;
      b0.data[k + 3] = 110 * pas(0, 0.45, f);
    }
    d.putImageData(m, 0, 0);
    d.globalCompositeOperation = "source-in";
    const e = sol.width / largeur;
    d.drawImage(sol, (x - R) * e, (y - R) * e, 2 * R * e, 2 * R * e, 0, 0, n, n);
    d.globalCompositeOperation = "source-atop";
    d.fillStyle = "rgba(0,0,0,.3)";
    d.fillRect(0, 0, n, n);
    const bord = document.createElement("canvas");
    bord.width = bord.height = n;
    bord.getContext("2d")!.putImageData(b0, 0, 0);
    d.globalCompositeOperation = "destination-over";
    d.drawImage(bord, 0, 0);
    plaques.set(cle, p = { sol, c });
  }
  g.globalAlpha = Math.min(1, hiver * 1.5);
  g.drawImage(p.c, x - R, y - R, 2 * R, 2 * R);
  g.globalAlpha = 1;
}
