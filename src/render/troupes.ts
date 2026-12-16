/**
 * Bandes ennemies et mêlées sur la carte (fil troupes, validé par Thomas le 2026-12-16 : « implémente »).
 * Images : art/troupes/exporter.py (un homme par type : debout, en frappe, à terre ; le porteur en 6 images).
 * - Bande au repos : le porteur et ses membres en petit groupe désordonné, chacun tourné à sa façon, qui flânent.
 * - Mêlée : au contact, les hommes quittent leur groupe et se mêlent, chacun face à un adversaire ; plus il y a de
 *   renforts, plus la zone s'élargit et plus les duels changent vite. Les étendards restent derrière leurs hommes.
 * - Jauges de vie au-dessus des étendards, par à-coups ; étoile de grade à gauche et fine barre d'XP bleue dessous.
 * - Fin : rayons d'or autour du vainqueur, l'étendard du vaincu tombe dans la poussière, cercles dorés de grade.
 *   Pas de bandeau « Victoire » ni « Défaite » (Thomas).
 */
import type { Ctx } from "./pictos";

declare const __TROUPES__: { meta: { u: number; images: Record<string, { w: number; h: number; ax: number; ay: number }> }; images: Record<string, string> };

const U_CARTE = 6;
const META = __TROUPES__.meta;
const K = U_CARTE / META.u;
const IM: Record<string, HTMLImageElement> = {};
for (const [n, src] of Object.entries(__TROUPES__.images)) {
  const im = new Image();
  im.src = src;
  IM[n] = im;
}
const TYPE_RANG = ["milice", "soldats", "chevaliers"];
export function typeAllie(rang: number): string {
  return TYPE_RANG[Math.min(2, Math.max(0, rang))];
}

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Une image de la feuille, pied en (x, y) ; flip = regarde à gauche. */
function sprite(g: Ctx, nom: string, x: number, y: number, flip = false, alpha = 1, rot = 0): void {
  const m = META.images[nom];
  const im = IM[nom];
  if (!m || !im || !im.complete || !im.naturalWidth) return;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (flip) g.scale(-1, 1);
  g.drawImage(im, -m.ax * K, -m.ay * K, m.w * K, m.h * K);
  g.restore();
}

function porteur(g: Ctx, type: string, x: number, y: number, t: number, alpha = 1, rot = 0): void {
  const ph = (t * 4) % 6;
  const k = Math.floor(ph);
  sprite(g, `${type}_porteur${k}`, x, y, false, alpha, rot);
  sprite(g, `${type}_porteur${(k + 1) % 6}`, x, y, false, alpha * (ph - k), rot);
}

/** Membres d'une bande selon ses crânes (rangées, comme les maquettes). */
const RANGEES: Record<number, number[]> = { 1: [2, 2], 2: [3, 3], 3: [3, 3, 3], 4: [4, 4, 4], 5: [4, 5, 5, 4] };

/** Bande au repos ou en marche ; x, y = pied du porteur. */
export function dessinerBande(g: Ctx, famille: string, cranes: number, x: number, y: number, t: number, graine: number, marche: boolean): void {
  const rangees = RANGEES[Math.min(5, Math.max(1, cranes))];
  const pos: [number, number, number][] = [];
  const ec = famille === "betes" ? 1.9 : 1.6;
  let i = 0;
  rangees.forEach((n, k) => {
    for (let j = 0; j < n; j++, i++) {
      const h = hash(graine * 31 + i);
      const px = (j - (n - 1) / 2) * ec + (k % 2) * 0.4 + 0.3 + (h - 0.5) * 0.7;
      const py = 1.7 + k * 1.45 + (hash(graine * 17 + i) - 0.5) * 0.6;
      pos.push([px, py, i]);
    }
  });
  // chacun flâne autour de sa place ; en marche, tout le monde regarde dans le même sens
  const items = pos.map(([px, py, i]) => {
    const w = marche ? 0.15 : 0.35;
    const dx = Math.sin(t * (0.7 + hash(i + graine) * 0.6) + i * 2.1) * w;
    const dy = Math.cos(t * (0.6 + hash(i * 3 + graine) * 0.5) + i) * w * 0.6;
    return { x: x + (px + dx) * U_CARTE, y: y + (py + dy) * U_CARTE, flip: marche ? false : hash(graine * 7 + i) < 0.5, i };
  });
  porteur(g, famille, x, y, t + graine);
  for (const m of items.sort((a, b) => a.y - b.y)) sprite(g, `${famille}_homme0`, m.x, m.y, m.flip);
}

/** Crânes de force sous la bande. */
export function cranesSous(g: Ctx, n: number, x: number, y: number, px: number): void {
  for (let k = 0; k < n; k++) {
    const cx = x + (k - (n - 1) / 2) * 7 * px;
    g.beginPath();
    g.arc(cx, y, 2.8 * px, 0, Math.PI * 2);
    g.fillStyle = "#e9dcc0";
    g.fill();
    g.fillStyle = "#2a1a22";
    g.fillRect(cx - 1.4 * px, y - 0.6 * px, 1 * px, 1 * px);
    g.fillRect(cx + 0.4 * px, y - 0.6 * px, 1 * px, 1 * px);
  }
}

const COULEUR_GRADE = ["", "#c98a4a", "#d8dde6", "#f2c94c"];

/** Jauge de vie (centre haut x, y) ; fantôme = PV d'avant le dernier coup, qui rattrape. */
export function jauge(g: Ctx, x: number, y: number, w: number, pv: number, fantome: number, allie: boolean, px: number, grade = 0, xp = 0): void {
  const h = 6 * px;
  const x0 = x - w / 2;
  g.save();
  g.fillStyle = "rgba(16,12,22,.88)";
  g.strokeStyle = allie ? "rgba(222,184,92,.95)" : "rgba(150,50,70,.95)";
  g.lineWidth = 1.2 * px;
  g.beginPath();
  g.roundRect(x0 - 1.6 * px, y - 1.6 * px, w + 3.2 * px, h + 3.2 * px, h);
  g.fill();
  g.stroke();
  if (fantome > pv) {
    g.fillStyle = "#ffecc8";
    g.beginPath();
    g.roundRect(x0, y, w * fantome, h, h / 2);
    g.fill();
  }
  if (pv > 0) {
    g.fillStyle = allie ? (pv < 0.3 ? "#f0be46" : "#78de78") : "#e84842";
    g.beginPath();
    g.roundRect(x0, y, Math.max(h, w * pv), h, h / 2);
    g.fill();
  }
  if (allie) {
    // barre d'XP bleue et étoile de grade à gauche
    const GR = [0, 30, 80, 160, 160];
    const a = GR[grade], b = GR[grade + 1];
    const f = b > a ? Math.min(1, (xp - a) / (b - a)) : 1;
    g.fillStyle = "rgba(20,24,40,.9)";
    g.fillRect(x0, y + h + 2.4 * px, w, 1.6 * px);
    g.fillStyle = "#6fb4ff";
    g.fillRect(x0, y + h + 2.4 * px, w * f, 1.6 * px);
    if (grade > 0) etoile(g, x0 - 6 * px, y + h / 2, 4.2 * px, COULEUR_GRADE[grade]);
  }
  g.restore();
}

function etoile(g: Ctx, x: number, y: number, r: number, c: string): void {
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fillStyle = c;
  g.fill();
  g.strokeStyle = "rgba(20,14,10,.8)";
  g.lineWidth = r * 0.18;
  g.stroke();
}

export interface Melee {
  tuile: number;
  x: number;
  y: number;
  typeA: string;
  typeE: string;
  hommesA: number;
  hommesE: number;
  totalA: number;
  totalE: number;
  pvA: number;
  pvE: number;
  groupes: number;
  grade: number;
  xp: number;
}

/** Mêlée éclatée au centre d'une case. */
export function dessinerMelee(g: Ctx, m: Melee, t: number, px: number, fantomes: Map<string, number>, dansCase: (x: number, y: number) => boolean): void {
  const chaos = Math.max(2, m.groupes);
  const R = 10 + 6 * chaos;
  const periode = 4.5 / chaos;
  const items: { x: number; y: number; nom: string; flip: boolean; a: number }[] = [];
  const point = (i: number, ep: number): [number, number] => {
    const a = hash(i * 13 + ep * 7 + m.tuile) * Math.PI * 2;
    const r = Math.sqrt(hash(i * 29 + ep * 3 + m.tuile)) * R;
    let x = m.x + Math.cos(a) * r, y = m.y + Math.sin(a) * r * 0.65;
    // jamais dans l'eau ni hors de la case : on rapproche du centre jusqu'à trouver la terre
    for (let k = 0; k < 4 && !dansCase(x, y); k++) {
      x = m.x + (x - m.x) * 0.55;
      y = m.y + (y - m.y) * 0.55;
    }
    return [x, y];
  };
  const duels = Math.max(m.hommesA, m.hommesE);
  for (let i = 0; i < duels; i++) {
    // chaque duel se déplace d'un point à l'autre de la mêlée ; plus de groupes = changements plus rapides
    const tt = t / periode + hash(i) * 3;
    const ep = Math.floor(tt);
    const e = tt - ep;
    const s = Math.min(1, e * 3);
    const [x0, y0] = point(i, ep);
    const [x1, y1] = point(i, ep + 1);
    const cx = x0 + (x1 - x0) * (s * s * (3 - 2 * s));
    const cy = y0 + (y1 - y0) * (s * s * (3 - 2 * s));
    const ecart = 3.2 + Math.sin(t * 6 + i) * 0.8;
    const frappeA = Math.sin(t * 7 + i * 1.7) > 0.55;
    const frappeE = Math.sin(t * 6.3 + i * 2.3 + 1) > 0.55;
    if (i < m.hommesA) items.push({ x: cx - ecart, y: cy + Math.sin(t * 3 + i) * 0.8, nom: `${m.typeA}_homme${frappeA ? 1 : 0}`, flip: false, a: 1 });
    if (i < m.hommesE) items.push({ x: cx + ecart, y: cy + Math.cos(t * 3 + i) * 0.8, nom: `${m.typeE}_homme${frappeE ? 1 : 0}`, flip: true, a: 1 });
    // un homme seul (l'autre camp a moins d'hommes) rejoint un duel voisin
  }
  // morts à terre, éparpillés
  const mortsA = Math.max(0, m.totalA - m.hommesA), mortsE = Math.max(0, m.totalE - m.hommesE);
  for (let k = 0; k < mortsA + mortsE; k++) {
    const [x, y] = point(100 + k, 0);
    const nom = k < mortsA ? `${m.typeA}_mort` : `${m.typeE}_mort`;
    sprite(g, nom, x, y, hash(k) < 0.5, 0.85);
  }
  // étendards derrière leurs hommes
  const bxA = m.x - R - 10, bxE = m.x + R + 10;
  porteur(g, m.typeA, bxA, m.y, t);
  porteur(g, m.typeE, bxE, m.y, t + 1.3);
  for (const it of items.sort((a, b) => a.y - b.y)) sprite(g, it.nom, it.x, it.y, it.flip, it.a);
  // jauges : la partie blanche (dégâts récents) rattrape doucement
  const top = (type: string) => (META.images[`${type}_porteur0`]?.ay ?? 60) * K + 6 * px;
  const fa = Math.max(m.pvA, (fantomes.get(`${m.tuile}a`) ?? m.pvA) - 0.012);
  const fe = Math.max(m.pvE, (fantomes.get(`${m.tuile}e`) ?? m.pvE) - 0.012);
  fantomes.set(`${m.tuile}a`, fa);
  fantomes.set(`${m.tuile}e`, fe);
  jauge(g, bxA, m.y - top(m.typeA), 48 * px, m.pvA, fa, true, px, m.grade, m.xp);
  jauge(g, bxE, m.y - top(m.typeE), 48 * px, m.pvE, fe, false, px);
}

/** Chiffre de dégâts qui s'envole (âge 0 à 1). */
export function chiffre(g: Ctx, x: number, y: number, n: number, six: boolean, age: number, px: number): void {
  g.save();
  g.globalAlpha = Math.max(0, 1 - age);
  g.font = `bold ${Math.round((six ? 19 : 13) * px * 10) / 10}px Georgia, serif`;
  g.textAlign = "center";
  g.lineWidth = 3.2 * px;
  g.strokeStyle = "rgba(16,10,20,.9)";
  g.fillStyle = six ? "#ffd45a" : "#fff2dc";
  const yy = y - age * 14 * px;
  g.strokeText(`-${n}`, x, yy);
  g.fillText(`-${n}`, x, yy);
  g.restore();
}

/** Fin de combat : rayons d'or autour du vainqueur, étendard du vaincu qui tombe, cercles dorés de grade. */
export function dessinerFin(g: Ctx, x: number, y: number, vainqueurAllie: boolean, typeA: string, typeE: string, age: number, grade: boolean, t: number, px: number): void {
  const bxA = x - 32, bxE = x + 32;
  const [vx, perdant, px0] = vainqueurAllie ? [bxA, typeE, bxE] : [bxE, typeA, bxA];
  // rayons d'or
  if (age < 2.5) {
    const a = Math.min(1, age * 3) * Math.max(0, 1 - age / 2.5);
    g.save();
    g.globalCompositeOperation = "lighter";
    for (let k = 0; k < 14; k++) {
      const ang = (k / 14) * Math.PI * 2 + t * 0.4;
      const L = (26 + 10 * Math.sin(k * 1.7 + t * 3)) * px;
      const gr = g.createLinearGradient(vx, y - 30, vx + Math.cos(ang) * L, y - 30 + Math.sin(ang) * L);
      gr.addColorStop(0, `rgba(255,214,120,${(0.55 * a).toFixed(3)})`);
      gr.addColorStop(1, "rgba(255,214,120,0)");
      g.strokeStyle = gr;
      g.lineWidth = 3 * px;
      g.beginPath();
      g.moveTo(vx, y - 30);
      g.lineTo(vx + Math.cos(ang) * L, y - 30 + Math.sin(ang) * L);
      g.stroke();
    }
    g.restore();
    if (vainqueurAllie || true) porteur(g, vainqueurAllie ? typeA : typeE, vx, y, t);
  }
  // l'étendard du vaincu tombe dans la poussière (ou la fumée violette pour les ennemis)
  if (age < 3) {
    const chute = Math.min(1, age / 0.8);
    porteur(g, perdant, px0, y, t, Math.max(0, 1 - age / 3), chute * (vainqueurAllie ? 1.35 : -1.35));
    for (let k = 0; k < 7; k++) {
      const r = (4 + age * 10 + k * 2) * px;
      g.beginPath();
      g.arc(px0 + Math.cos(k * 2.3) * r, y - 2 + Math.sin(k * 1.9) * r * 0.4 - age * 4, r * 0.6, 0, Math.PI * 2);
      g.fillStyle = vainqueurAllie ? `rgba(120,80,140,${(0.25 * (1 - age / 3)).toFixed(3)})` : `rgba(170,150,120,${(0.3 * (1 - age / 3)).toFixed(3)})`;
      g.fill();
    }
  }
  // passage de grade : cercles dorés qui s'élargissent
  if (grade && age < 3) {
    for (let k = 0; k < 3; k++) {
      const u = (age - k * 0.35) / 1.6;
      if (u < 0 || u > 1) continue;
      g.beginPath();
      g.ellipse(vx, y, (8 + u * 40) * px, (4 + u * 20) * px, 0, 0, Math.PI * 2);
      g.strokeStyle = `rgba(255,214,120,${(0.9 * (1 - u)).toFixed(3)})`;
      g.lineWidth = 2.2 * px;
      g.stroke();
    }
  }
}
