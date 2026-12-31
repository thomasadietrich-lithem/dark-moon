/**
 * D352 : barques des Pêcheurs qui vont et viennent sur leur lac, rament, s'arrêtent pour relever le filet.
 * Affichage seulement ; pas de hasard du jeu : les trajets se déduisent d'un mélange fixe (région, barque).
 */
import { BARQUES_PECHE as B, type SchemaBarques } from "../data/barques_peche";
import { dessinerZzz } from "./troupes";

type Ctx = CanvasRenderingContext2D;
// clé : région et centre (une autre carte a d'autres lacs sous le même numéro de région)
const points = new Map<string, [number, number][]>();

function hache(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** D370 : virage en douceur de a0 vers a1 (par le plus court), u de 0 à 1. */
function tourne(a0: number, a1: number, u: number): number {
  let d = (a1 - a0) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  const v = Math.max(0, Math.min(1, u));
  return a0 + d * v * v * (3 - 2 * v);
}

/** Points de passage : de l'eau de la région, pas trop près de la rive. */
function passages(id: number, cx: number, cy: number, rayon: number, eau: (x: number, y: number) => boolean): [number, number][] {
  const cle = `${id}:${Math.round(cx)}:${Math.round(cy)}`, deja = points.get(cle);
  if (deja) return deja;
  const pts: [number, number][] = [];
  const loinDeLaRive = (x: number, y: number) => eau(x, y) && eau(x + 5, y) && eau(x - 5, y) && eau(x, y + 5) && eau(x, y - 5);
  for (let k = 0; pts.length < B.points && k < 600; k++) {
    const x = cx + (hache(id, k * 2) * 2 - 1) * rayon * 1.3, y = cy + (hache(id, k * 2 + 1) * 2 - 1) * rayon * 1.3;
    if (loinDeLaRive(x, y)) pts.push([x, y]);
  }
  points.set(cle, pts);
  return pts;
}

/** Où est la barque b à l'instant t : en route d'un point à l'autre, ou arrêtée sur le filet. */
function position(pts: [number, number][], id: number, b: number, t: number): { x: number; y: number; a: number; halte: number; rame: number } {
  // durée d'un tour complet, puis place dans ce tour
  const n = pts.length, ordre: number[] = [];
  for (let i = 0; i < n; i++) ordre.push(i);
  ordre.sort((i, j) => hache(id * 31 + b, i) - hache(id * 31 + b, j));
  const etapes = ordre.map((i, k) => {
    const p = pts[i], q = pts[ordre[(k + 1) % n]];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return { p, q, route: d / B.vitesse, halte: B.halteMin + hache(id + b * 7, k) * (B.halteMax - B.halteMin) };
  });
  const tour = etapes.reduce((s, e) => s + e.route + e.halte, 0);
  let r = (t + hache(id, b + 99) * tour) % tour;
  for (let k = 0; k < etapes.length; k++) {
    const e = etapes[k], av = etapes[(k + etapes.length - 1) % etapes.length];
    const a = Math.atan2(e.q[1] - e.p[1], e.q[0] - e.p[0]), a0 = Math.atan2(av.q[1] - av.p[1], av.q[0] - av.p[0]);
    // D370 : à la halte, la barque pivote lentement vers sa prochaine route (plus de demi-tour d'un coup)
    if (r < e.halte) return { x: e.p[0], y: e.p[1], a: tourne(a0, a, (r / e.halte - 0.55) / 0.45), halte: r / e.halte, rame: 0 };
    r -= e.halte;
    if (r < e.route) {
      // départ et arrivée en douceur
      const u = r / e.route, s = u * u * (3 - 2 * u);
      return { x: e.p[0] + (e.q[0] - e.p[0]) * s, y: e.p[1] + (e.q[1] - e.p[1]) * s, a, halte: -1, rame: Math.min(1, u * 4, (1 - u) * 4) };
    }
    r -= e.route;
  }
  return { x: pts[0][0], y: pts[0][1], a: 0, halte: 0, rame: 0 };
}

function barque(g: Ctx, x: number, y: number, a: number, rame: number, halte: number, t: number, nuit: number, graine: number, mode: "filet" | "aucun" | "ligne" = "filet", prise = 0, trace = false): void {
  const L = B.longueur, W = B.largeur;
  // vague d'étrave : un croissant d'écume devant la proue, qui gonfle à chaque coup de rame
  if (rame > 0.05) {
    const p = 0.6 + 0.4 * Math.sin(t * 5 + graine);
    g.save(); g.translate(x, y); g.rotate(a);
    g.strokeStyle = `rgba(238,246,250,${0.55 * rame * p})`; g.lineWidth = 0.5;
    g.beginPath(); g.ellipse(L * 0.5, 0, 0.9 + 0.5 * p, W * 0.75, 0, -1.25, 1.25); g.stroke();
    g.restore();
  }
  // sillage quand elle avance (dans son repère, si la trace dans l'eau n'est pas dessinée), ronds quand elle relève le filet
  if (rame > 0.05 && !trace) {
    // D369 (Thomas, 31/12 : « les vagues à l'arrière… moins figées, voir défiler ») : des rides en V qui naissent à la
    // poupe, s'éloignent vers l'arrière en s'ouvrant et s'effacent ; un remous d'écume à chaque coup de rame
    g.save();
    g.translate(x, y); g.rotate(a);
    for (let k = 0; k < B.rides; k++) {
      const u = (t * B.defile + k / B.rides + graine * 0.37) % 1, d = L * 0.45 + u * L * 2.2, o = W * (0.35 + u * 1.6);
      g.strokeStyle = `rgba(222,234,240,${0.55 * rame * (1 - u) * Math.min(1, u * 6)})`;
      g.lineWidth = 0.45 + 0.25 * (1 - u);
      g.beginPath();
      g.moveTo(-d + L * 0.25, -o * 0.55); g.quadraticCurveTo(-d, -o * 0.8, -d - L * 0.2, -o);
      g.moveTo(-d + L * 0.25, o * 0.55); g.quadraticCurveTo(-d, o * 0.8, -d - L * 0.2, o);
      g.stroke();
    }
    const c = (t * 5 + graine) % (Math.PI * 2), r0 = (c / (Math.PI * 2));
    g.fillStyle = `rgba(236,244,248,${0.35 * rame * (1 - r0)})`;
    for (const sg of [-1, 1]) { g.beginPath(); g.ellipse(-1.4 - r0 * 2, sg * (W * 0.3 + 2.6), 0.5 + r0 * 0.9, 0.3 + r0 * 0.5, 0, 0, Math.PI * 2); g.fill(); }
    g.restore();
  } else if (halte >= 0 && mode === "ligne") {
    // canne à pêche par le travers ; à la prise, elle plie et l'eau gicle
    const bx = x + Math.cos(a + 1.57) * W * 3.2, by = y + Math.sin(a + 1.57) * W * 3.2;
    g.strokeStyle = "rgba(70,52,36,.95)"; g.lineWidth = 0.3;
    g.beginPath(); g.moveTo(x - Math.cos(a) * 0.9, y - Math.sin(a) * 0.9);
    g.quadraticCurveTo(x + Math.cos(a + 1.57) * W * 2 + Math.cos(a) * prise * 1.5, y + Math.sin(a + 1.57) * W * 2 + Math.sin(a) * prise * 1.5 + prise * 0.8, bx, by); g.stroke();
    g.strokeStyle = "rgba(230,236,240,.6)"; g.lineWidth = 0.15;
    g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by + 0.4); g.stroke();
    const u = (t * 0.5 + graine * 0.13) % 1;
    g.strokeStyle = `rgba(214,228,236,${0.35 * (1 - u) + 0.5 * prise})`; g.lineWidth = 0.4;
    g.beginPath(); g.ellipse(bx, by, 0.8 + u * 2.5 + prise * 2, (0.8 + u * 2.5 + prise * 2) * 0.55, 0, 0, Math.PI * 2); g.stroke();
    if (prise > 0.2) { g.fillStyle = `rgba(236,244,248,${0.8 * prise})`; for (let k = 0; k < 5; k++) { const v = k * 1.26 + t * 3; g.beginPath(); g.arc(bx + Math.cos(v) * prise * 1.6, by + Math.sin(v) * prise * 0.9 - prise * 1.2, 0.3, 0, Math.PI * 2); g.fill(); } }
  } else if (halte >= 0 && mode === "filet") {
    for (let k = 0; k < 2; k++) {
      const u = (halte * 2 + k * 0.5) % 1;
      g.strokeStyle = `rgba(214,228,236,${0.5 * (1 - u)})`;
      g.lineWidth = 0.45;
      g.beginPath(); g.ellipse(x + Math.cos(a + 1.6) * W * 1.6, y + Math.sin(a + 1.6) * W * 1.6, 1 + u * 5, (1 + u * 5) * 0.55, 0, 0, Math.PI * 2); g.stroke();
    }
    // le filet : un arc de flotteurs le long du bord
    g.fillStyle = "rgba(232,214,170,.9)";
    for (let k = 0; k < 6; k++) {
      const b = a + 1.6 + (k - 2.5) * 0.32;
      g.beginPath(); g.arc(x + Math.cos(b) * W * 2.4, y + Math.sin(b) * W * 2.4, 0.35, 0, Math.PI * 2); g.fill();
    }
  }
  g.save();
  g.translate(x, y + Math.sin(t * 1.1 + graine) * 0.12); g.rotate(a);
  // ombre sur l'eau, coque pointue aux deux bouts, bordé plus clair
  g.fillStyle = "rgba(10,20,30,.28)";
  g.beginPath(); g.ellipse(0.6, 0.8, L * 0.52, W * 0.55, 0, 0, Math.PI * 2); g.fill();
  const coque = (k: number) => { g.beginPath(); g.moveTo(L * 0.5 * k, 0); g.quadraticCurveTo(L * 0.18 * k, -W * 0.62 * k, -L * 0.42 * k, -W * 0.45 * k); g.lineTo(-L * 0.5 * k, 0); g.lineTo(-L * 0.42 * k, W * 0.45 * k); g.quadraticCurveTo(L * 0.18 * k, W * 0.62 * k, L * 0.5 * k, 0); g.closePath(); };
  g.fillStyle = "#6b4a30"; coque(1); g.fill();
  g.fillStyle = "#9a7048"; coque(0.78); g.fill();
  g.strokeStyle = "#3e2a1c"; g.lineWidth = 0.3; coque(1); g.stroke();
  // banc et pêcheur ; rames qui battent quand elle avance
  g.fillStyle = "#5a3e28"; g.fillRect(-0.3, -W * 0.42, 0.6, W * 0.84);
  const bat = Math.sin(t * 5 + graine) * 0.6 * rame;
  g.strokeStyle = "#4a3422"; g.lineWidth = 0.35;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-0.2, s * W * 0.3); g.lineTo(-0.2 - Math.cos(bat) * 2.6 + 0.8, s * (W * 0.3 + 2.4 + Math.sin(bat) * 0.6)); g.stroke(); }
  g.fillStyle = "#3c4a5a"; g.beginPath(); g.arc(-0.9, 0, 0.85, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#e0b48c"; g.beginPath(); g.arc(-0.9, 0, 0.5, 0, Math.PI * 2); g.fill();
  // lanterne de proue, la nuit
  if (nuit > 0.3) {
    const gl = g.createRadialGradient(L * 0.38, 0, 0, L * 0.38, 0, 5);
    gl.addColorStop(0, `rgba(255,214,140,${0.6 * nuit})`); gl.addColorStop(1, "rgba(255,214,140,0)");
    g.fillStyle = gl; g.beginPath(); g.arc(L * 0.38, 0, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ffe2a0"; g.beginPath(); g.arc(L * 0.38, 0, 0.5, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

/**
 * D366, choix B (Thomas, 31/12 : « Barques B mais attention aux collisions ») : chaque barque a sa place au ponton et son
 * coin de pêche à elle. Les places sont côte à côte, assez écartées pour les rames ; les coins sont pris en éventail dans
 * le même ordre que les places, si bien que deux routes ne se croisent jamais ; une route ne passe que sur l'eau libre.
 */
interface Plan { quai: [number, number][]; coin: [number, number][]; aller: number[] }
const plans = new Map<string, Plan>();
/** L'eau de la carte vient de changer (variation, chargement) : trajets à recalculer. */
export function oublierBarques(): void { points.clear(); plans.clear(); }
/** Distance minimale entre deux barques, centre à centre (coque + rames de chaque bord). */
export const ECART_BARQUES = 6.5;
/** La coque entière, dans son cap, sur de l'eau libre : axe de proue à poupe et les deux bords. */
function coque(eau: (x: number, y: number) => boolean, x: number, y: number, a: number): boolean {
  const L = B.longueur * 0.5 + 0.5, W = B.largeur * 0.5 + 0.5, c = Math.cos(a), s = Math.sin(a);
  for (let u = -L; u <= L + 0.01; u += 1) for (const v of [-W, 0, W]) if (!eau(x + c * u - s * v, y + s * u + c * v)) return false;
  return true;
}
function libre(eau: (x: number, y: number) => boolean, x: number, y: number, m = B.longueur * 0.5 + 1): boolean {
  if (!eau(x, y)) return false;
  // 16 directions, au bout et à mi-longueur : un pilotis ou un piquet de ponton passe sinon entre deux rayons
  for (const f of [1, 0.5]) for (let k = 0; k < 16; k++) if (!eau(x + Math.cos((k * Math.PI) / 8) * m * f, y + Math.sin((k * Math.PI) / 8) * m * f)) return false;
  return true;
}
/** Le bout d'une route, passé les premiers `d` (les barques quittent le quai en éventail). */
function queue(p: [number, number], q: [number, number], d: number): [number, number] {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return l <= d ? q : [p[0] + ((q[0] - p[0]) * d) / l, p[1] + ((q[1] - p[1]) * d) / l];
}
function routeLibre(eau: (x: number, y: number) => boolean, p: [number, number], q: [number, number]): boolean {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(2, Math.ceil(d / 2));
  for (let i = 1; i < n; i++) { const u = i / n; if (!libre(eau, p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u)) return false; }
  return true;
}
function planPonton(id: number, n: number, pts: [number, number][], port: [number, number], cx: number, cy: number, eau: (x: number, y: number) => boolean): Plan {
  const cle = `${id}:${n}:${Math.round(cx)}:${Math.round(cy)}:${Math.round(port[0])}:${Math.round(port[1])}`, deja = plans.get(cle);
  if (deja) return deja;
  // axe du ponton vers le large, et sa perpendiculaire le long de la rive
  let ax = cx - port[0], ay = cy - port[1];
  const l = Math.hypot(ax, ay) || 1; ax /= l; ay /= l;
  const nx = -ay, ny = ax;
  // places au quai : les points d'eau libre les plus proches du hameau, écartés de la largeur de deux barques
  // (hameau sur pilotis : si rien n'est libre tout près, on cherche jusqu'à 60 du port, au bout des passerelles)
  const libres: [number, number][] = [];
  for (const R of [34, 60]) {
    for (let dy = -R; dy <= R; dy += 1.5) for (let dx = -R; dx <= R; dx += 1.5) {
      const x = port[0] + dx, y = port[1] + dy;
      if (dx * dx + dy * dy <= R * R && libre(eau, x, y)) libres.push([x, y]);
    }
    if (libres.length) break;
  }
  libres.sort((u, v) => Math.hypot(u[0] - port[0], u[1] - port[1]) - Math.hypot(v[0] - port[0], v[1] - port[1]));
  const quai: [number, number][] = [];
  for (const q of libres) { if (quai.length >= n) break; if (quai.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) >= ECART_BARQUES)) quai.push(q); }
  if (!quai.length) return (plans.set(cle, { quai: [], coin: [], aller: [] }), plans.get(cle)!);
  // dans l'ordre de la rive : de gauche à droite vu du large
  quai.sort((u, v) => ((u[0] - port[0]) * nx + (u[1] - port[1]) * ny) - ((v[0] - port[0]) * nx + (v[1] - port[1]) * ny));
  // coins de pêche : loin du ponton, en éventail, écartés entre eux, atteignables en ligne droite
  const cand = pts.filter((p) => Math.hypot(p[0] - port[0], p[1] - port[1]) > 14)
    .map((p) => ({ p, ang: Math.atan2((p[0] - port[0]) * nx + (p[1] - port[1]) * ny, (p[0] - port[0]) * ax + (p[1] - port[1]) * ay) }))
    .sort((u, v) => u.ang - v.ang);
  const coin: [number, number][] = [];
  for (let b = 0; b < quai.length; b++) {
    // dans l'ordre des places : la barque de gauche pêche à gauche
    const vise = cand.length ? (b + 0.5) / quai.length * cand.length : 0;
    const ordre = cand.map((c, i) => ({ c, i })).sort((u, v) => Math.abs(u.i - vise) - Math.abs(v.i - vise));
    const pris = ordre.find(({ c }) => routeLibre(eau, quai[b], c.p)
      && quai.every((o, j) => j === b || distSegPoint(quai[b], c.p, o) >= ECART_BARQUES)
      && coin.every((o, j) => !croise(quai[j], o, quai[b], c.p) && Math.hypot(o[0] - c.p[0], o[1] - c.p[1]) >= ECART_BARQUES * 1.5
        && distSegSeg(queue(quai[j], o, 10), o, queue(quai[b], c.p, 10), c.p) >= ECART_BARQUES));
    coin.push(pris ? pris.c.p : quai[b]); // aucun coin possible : elle reste au quai
  }
  const aller = coin.map((c, b) => Math.atan2(c[1] - quai[b][1], c[0] - quai[b][0]));
  const plan = { quai, coin, aller };
  // D366 (Thomas : « attention aux collisions avec les autres barques et bâtiment ») : on joue quatre minutes du ballet ;
  // une barque dont la coque mord sur un pilotis ou un ponton reste au quai, et sur un lac trop serré on en garde moins
  for (let essai = 0; essai < 12; essai++) {
    let touche = -1, mord = -1;
    simul: for (let t = 0; t < 240; t += 0.25) {
      const ps = plan.quai.map((_, b) => positionPonton(plan, id, b, t)!);
      for (const [b, q] of ps.entries()) if (!coque(eau, q.x, q.y, q.a)) { mord = b; break simul; }
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++)
        if (Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y) < ECART_BARQUES) { touche = j; break simul; }
    }
    if (mord >= 0) {
      if (plan.coin[mord] !== plan.quai[mord]) { plan.coin[mord] = plan.quai[mord]; continue; }
      // au quai, on la tourne le long du ponton plutôt que de la retirer
      const q = plan.quai[mord], cap = [...Array(16).keys()].map((k) => (k * Math.PI) / 8).find((a) => coque(eau, q[0], q[1], a));
      if (cap !== undefined && Math.abs(cap - plan.aller[mord]) > 1e-6) { plan.aller[mord] = cap; continue; }
      touche = mord; // même au quai et tournée, sa coque mord : on la retire
    }
    if (touche < 0) break;
    plan.quai.splice(touche, 1); plan.coin.splice(touche, 1); plan.aller.splice(touche, 1);
  }
  plans.set(cle, plan);
  return plan;
}
function distSegPoint(a: [number, number], b: [number, number], p: [number, number]): number {
  const vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy || 1;
  const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l2));
  return Math.hypot(a[0] + vx * u - p[0], a[1] + vy * u - p[1]);
}
function distSegSeg(a: [number, number], b: [number, number], c: [number, number], d: [number, number]): number {
  if (croise(a, b, c, d)) return 0;
  return Math.min(distSegPoint(a, b, c), distSegPoint(a, b, d), distSegPoint(c, d, a), distSegPoint(c, d, b));
}
function croise(a: [number, number], b: [number, number], c: [number, number], d: [number, number]): boolean {
  const o = (p: [number, number], q: [number, number], r: [number, number]) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}
/**
 * D366 (coordinateur, 31/12 : les barques des escouades font partie de la demande) : une barque de pêche s'écarte en
 * douceur d'une barque d'escouade qui passe près d'elle, sans quitter l'eau libre ; elle reprend sa route ensuite.
 */
export const GARDE_ESCOUADE = 11;
/**
 * Les barques de pêche d'un lac s'écartent des barques d'escouade, et entre elles, en quelques passes : chacune n'avance
 * que vers de l'eau libre. Les escouades ne bougent pas (leur place est celle du jeu).
 */
export function separer(ps: { x: number; y: number; a?: number }[], escouades: [number, number][], eau: (x: number, y: number) => boolean): void {
  // D366 (Thomas : « attention aux collisions avec les autres barques et bâtiment ») : une coque qui mord sur la rive,
  // un pilotis ou un ponton revient au point d'eau libre le plus proche
  for (const p of ps) {
    const ok = (x: number, y: number) => p.a === undefined ? libre(eau, x, y) : coque(eau, x, y, p.a);
    if (ok(p.x, p.y)) continue;
    proche: for (let r = 0.5; r <= 12; r += 0.5) for (let k = 0; k < 16; k++) {
      const x = p.x + Math.cos((k * Math.PI) / 8) * r, y = p.y + Math.sin((k * Math.PI) / 8) * r;
      if (ok(x, y)) { p.x = x; p.y = y; break proche; }
    }
  }
  // ensuite, écarter les barques des escouades et les unes des autres (une barque ramenée peut en frôler une autre)
  for (let passe = 0; passe < 24; passe++) {
    let bouge = false;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      let dx = 0, dy = 0;
      const pousse = (ox: number, oy: number, garde: number, part: number) => {
        const vx = p.x - ox, vy = p.y - oy, d = Math.hypot(vx, vy);
        if (d >= garde) return;
        const ux = d > 0.01 ? vx / d : Math.cos(i * 2.4), uy = d > 0.01 ? vy / d : Math.sin(i * 2.4);
        dx += ux * (garde - d) * part; dy += uy * (garde - d) * part;
      };
      for (const [ox, oy] of escouades) pousse(ox, oy, GARDE_ESCOUADE, 1.1);
      for (let j = 0; j < ps.length; j++) if (j !== i) pousse(ps[j].x, ps[j].y, ECART_BARQUES * 1.1, 0.6);
      if (Math.hypot(dx, dy) < 0.05) continue;
      // vers de l'eau libre : la poussée, sinon tournée de ±45° ou ±90°, sinon plus courte
      const l = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx);
      essai: for (const k of [1, 0.6, 1.6, 0.3]) for (const da of [0, 0.79, -0.79, 1.57, -1.57, 2.36, -2.36]) {
        const x = p.x + Math.cos(a0 + da) * l * k, y = p.y + Math.sin(a0 + da) * l * k;
        if (libre(eau, x, y) && (p.a === undefined || coque(eau, x, y, p.a))) { p.x = x; p.y = y; bouge = true; break essai; }
      }
    }
    if (!bouge) break;
  }
}

/**
 * D366 : quand une barque d'escouade traverse un lac trop serré pour qu'on lui laisse la place, la barque de pêche
 * coincée s'efface (elle « rentre au quai ») au lieu de passer à travers : opacité de 0 au contact à 1 trois unités plus loin.
 */
export function voiles(ps: { x: number; y: number; a?: number }[], escouades: [number, number][], eau?: (x: number, y: number) => boolean): number[] {
  return ps.map((p, i) => {
    // repoussée contre un pilotis sans issue : elle s'efface aussi
    if (eau && p.a !== undefined && !coque(eau, p.x, p.y, p.a)) return 0;
    if (!escouades.some((o) => Math.hypot(o[0] - p.x, o[1] - p.y) < 25)) return 1;
    let d = Infinity;
    for (const o of escouades) d = Math.min(d, Math.hypot(o[0] - p.x, o[1] - p.y));
    for (let j = 0; j < ps.length; j++) if (j !== i) d = Math.min(d, Math.hypot(ps[j].x - p.x, ps[j].y - p.y));
    return Math.max(0, Math.min(1, (d - ECART_BARQUES) / 3));
  });
}

/** D366 ponton : part de sa place au quai, pêche à son coin, revient décharger à sa place. */
function positionPonton(plan: Plan, id: number, b: number, t: number) {
  const port = plan.quai[b], spot = plan.coin[b], a = plan.aller[b];
  if (!port) return null;
  const d = Math.hypot(spot[0] - port[0], spot[1] - port[1]), route = d / B.vitesse;
  if (d < 1) return { x: port[0], y: port[1], a, halte: -2, rame: 0 };
  const tour = route * 2 + B.peche + B.decharge;
  let r = (t + hache(id, b + 51) * tour) % tour;
  const glisse = (p: [number, number], q: [number, number], u: number) => { const s2 = u * u * (3 - 2 * u); return [p[0] + (q[0] - p[0]) * s2, p[1] + (q[1] - p[1]) * s2]; };
  if (r < route) { const u = r / route, [x, y] = glisse(port, spot, u); return { x, y, a, halte: -1, rame: Math.min(1, u * 4, (1 - u) * 4) }; }
  r -= route;
  if (r < B.peche) return { x: spot[0], y: spot[1], a: tourne(a, a + Math.PI, (r / B.peche - 0.6) / 0.4), halte: r / B.peche, rame: 0 };
  r -= B.peche;
  if (r < route) { const u = r / route, [x, y] = glisse(spot, port, u); return { x, y, a: a + Math.PI, halte: -1, rame: Math.min(1, u * 4, (1 - u) * 4) }; }
  r -= route;
  return { x: port[0], y: port[1], a: tourne(a + Math.PI, a, (r / B.decharge - 0.4) / 0.6), halte: -2, rame: 0 };
}

/**
 * D366 (Thomas, 31/12 : « améliore les vagues ») : la trace que la barque laisse dans l'eau. On repasse par ses positions
 * des dernières secondes : chaque ride reste où elle est née, s'ouvre en V et pâlit pendant que la barque s'éloigne,
 * et suit la courbe de sa route quand elle tourne. Une traînée d'écume relie la poupe aux rides les plus fraîches.
 */
function sillage(g: Ctx, ou: (t: number) => { x: number; y: number; a: number; rame: number }, t: number, graine: number): void {
  const W = B.largeur, L = B.longueur, pas = B.pasSillage, n = B.ridesSillage;
  const ph = (t / pas) % 1, t0 = t - ph * pas; // les rides naissent à des instants fixes : elles ne glissent pas
  const ecume: [number, number, number][] = [];
  g.save();
  for (let k = 0; k <= n; k++) {
    const tk = t0 - k * pas, p = ou(tk);
    if (p.rame < 0.05) continue;
    const age = (t - tk) / (pas * (n + 1)), f = Math.max(0, 1 - age) * p.rame;
    if (f < 0.02) continue;
    const cx = p.x - Math.cos(p.a) * L * 0.5, cy = p.y - Math.sin(p.a) * L * 0.5;
    if (k < 4) ecume.push([cx, cy, f]);
    const o = W * (0.5 + age * 2.4), nx = -Math.sin(p.a), ny = Math.cos(p.a), bx = -Math.cos(p.a), by = -Math.sin(p.a);
    g.lineWidth = 0.35 + 0.35 * (1 - age);
    g.strokeStyle = `rgba(226,238,244,${(0.6 * f * Math.min(1, age * 8 + 0.2)).toFixed(3)})`;
    for (const sg of [-1, 1]) {
      const x0 = cx + nx * sg * o * 0.6, y0 = cy + ny * sg * o * 0.6, x1 = cx + nx * sg * o + bx * (1.5 + age * 2), y1 = cy + ny * sg * o + by * (1.5 + age * 2);
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + nx * sg * o * 0.25, y0 + ny * sg * o * 0.25, x1, y1); g.stroke();
    }
  }
  if (ecume.length > 1) {
    g.lineCap = "round";
    for (let i = 1; i < ecume.length; i++) {
      g.strokeStyle = `rgba(240,248,250,${(0.4 * ecume[i][2]).toFixed(3)})`; g.lineWidth = 0.9 * (1 - i / ecume.length) + 0.3;
      g.beginPath(); g.moveTo(ecume[i - 1][0], ecume[i - 1][1]); g.lineTo(ecume[i][0], ecume[i][1]); g.stroke();
    }
  }
  g.restore();
}

/** D366 filet à deux : la paire va au large côte à côte, s'écarte filet tendu, le referme, rentre. */
function dessinerPaire(g: Ctx, pts: [number, number][], port: [number, number], id: number, k: number, t: number, nuit: number): void {
  const spot = pts[Math.floor(hache(id * 11 + k, 5) * pts.length)];
  const d = Math.hypot(spot[0] - port[0], spot[1] - port[1]), route = d / B.vitesse, ouvre = 3, ferme = 4;
  const tour = route * 2 + ouvre + B.tendu + ferme;
  let r = (t + hache(id, k + 77) * tour) % tour;
  const a = Math.atan2(spot[1] - port[1], spot[0] - port[0]), nx = -Math.sin(a), ny = Math.cos(a);
  let cx = port[0], cy = port[1], e = 1.6, dir = a, rame = 0, filet = 0, sac = 0;
  const lisse = (u: number) => u * u * (3 - 2 * u);
  if (r < route) { const u0 = r / route, u = lisse(u0); cx = port[0] + (spot[0] - port[0]) * u; cy = port[1] + (spot[1] - port[1]) * u; rame = Math.min(1, u0 * 4, (1 - u0) * 4); dir = tourne(a + Math.PI, a, u0 * 5); }
  else if ((r -= route) < ouvre) { const u = lisse(r / ouvre); cx = spot[0]; cy = spot[1]; e = 1.6 + (B.ecart / 2 - 1.6) * u; rame = 0.25; filet = u; }
  else if ((r -= ouvre) < B.tendu) { cx = spot[0]; cy = spot[1]; e = B.ecart / 2; filet = 1; }
  else if ((r -= B.tendu) < ferme) { const u = lisse(r / ferme); cx = spot[0] + Math.cos(a) * 6 * u; cy = spot[1] + Math.sin(a) * 6 * u; e = B.ecart / 2 * (1 - u) + 1.6 * u; rame = 0.35; filet = 1; sac = u; dir = tourne(a, a + Math.PI, (u - 0.5) / 0.5); }
  else { r -= ferme; const u = lisse(Math.min(1, r / route)); const sx = spot[0] + Math.cos(a) * 6, sy = spot[1] + Math.sin(a) * 6; cx = sx + (port[0] - sx) * u; cy = sy + (port[1] - sy) * u; dir = a + Math.PI; rame = Math.min(1, (1 - u) * 4); }
  const p1 = [cx + nx * e, cy + ny * e], p2 = [cx - nx * e, cy - ny * e];
  if (filet > 0) {
    // le filet : une ligne de flotteurs qui pend derrière les deux barques, et se referme en poche
    const creux = (4 + 4 * sac) * filet, mx = cx - Math.cos(a) * creux, my = cy - Math.sin(a) * creux;
    g.fillStyle = "rgba(232,214,170,.9)";
    for (let i = 0; i <= 12; i++) {
      const u = i / 12, v = 1 - u, x = v * v * p1[0] + 2 * u * v * mx + u * u * p2[0], y = v * v * p1[1] + 2 * u * v * my + u * u * p2[1];
      g.beginPath(); g.arc(x, y, 0.35, 0, Math.PI * 2); g.fill();
    }
    if (sac > 0.3) for (let i = 0; i < 3; i++) { const u2 = (t * 0.8 + i / 3) % 1; g.strokeStyle = `rgba(214,228,236,${0.5 * (1 - u2)})`; g.lineWidth = 0.4; g.beginPath(); g.ellipse(mx, my, 1 + u2 * 4, (1 + u2 * 4) * 0.55, 0, 0, Math.PI * 2); g.stroke(); }
  }
  barque(g, p1[0], p1[1], dir, rame, -1, t, nuit, id * 13 + k * 2, "aucun");
  barque(g, p2[0], p2[1], dir, rame, -1, t, nuit, id * 13 + k * 2 + 1, "aucun");
}

/** Les barques de toutes les régions de Pêcheurs visibles. */
export function dessinerBarquesPeche(g: Ctx, t: number, regions: { id: number; niveau: number; x: number; y: number; port?: [number, number]; repos?: boolean }[], /** `eau(id, x, y)` : eau de la région id, ou toute l'eau libre si id vaut -1 */ eau: (id: number, x: number, y: number) => boolean, rayon: number, nuit: number, schema: SchemaBarques = B.schema, px = 1, escouades: [number, number][] = []): void {
  for (const r of regions) {
    const pts = passages(r.id, r.x, r.y, rayon, (x, y) => eau(r.id, x, y));
    if (pts.length < 3) continue;
    const n = B.parNiveau[Math.max(0, Math.min(B.parNiveau.length - 1, r.niveau - 1))];
    const port = r.port ?? pts[0];
    if (r.repos) {
      // D371 (Thomas, 31/12 : « en hiver, il faudrait des zzzzz aussi ») : pêche arrêtée, les barques restent amarrées
      // côte à côte au hameau, et les « z » des troupes endormies montent au-dessus
      const a = Math.atan2(r.y - port[1], r.x - port[0]);
      for (let b = 0; b < n; b++) {
        const k = b - (n - 1) / 2;
        barque(g, port[0] + Math.cos(a + 1.57) * k * 3.4, port[1] + Math.sin(a + 1.57) * k * 3.4, a, 0, -1, t, nuit, r.id * 13 + b, "aucun");
      }
      dessinerZzz(g, port[0] - 8 * px, port[1], t, px);
      continue;
    }
    if (schema === "filet_a_deux") {
      for (let k = 0; k < Math.max(1, Math.floor(n / 2)); k++) dessinerPaire(g, pts, port, r.id, k, t, nuit);
      continue;
    }
    if (schema === "ponton") {
      const e = (x: number, y: number) => eau(r.id, x, y);
      const plan = planPonton(r.id, n, pts, port, r.x, r.y, e);
      // pas de place au quai pour toutes sur un petit lac : seules celles qui en ont une sortent
      const ps = plan.quai.map((_, b) => ({ ...positionPonton(plan, r.id, b, t)! }));
      separer(ps, escouades, (x, y) => eau(-1, x, y)); // pour céder le passage, toute l'eau libre (id -1)
      const vl = voiles(ps, escouades, (x, y) => eau(-1, x, y));
      ps.forEach((p, b) => {
        if (vl[b] < 0.02) return;
        const a0 = g.globalAlpha;
        g.globalAlpha = a0 * vl[b];
        sillage(g, (u) => positionPonton(plan, r.id, b, u)!, t, r.id * 13 + b);
        barque(g, p.x, p.y, p.a, p.rame, p.halte, t, nuit, r.id * 13 + b, "filet", 0, true);
        g.globalAlpha = a0;
      });
      continue;
    }
    for (let b = 0; b < n; b++) {
      if (schema === "mouillage") {
        const q = pts[(b * 5 + r.id) % pts.length], a = hache(r.id, b) * Math.PI * 2 + Math.sin(t * 0.15 + b) * 0.25;
        const cyc = B.prise * (0.7 + 0.6 * hache(r.id * 3, b)), u = ((t + hache(r.id, b + 9) * cyc) % cyc) / cyc;
        const prise = u > 0.85 ? Math.sin(((u - 0.85) / 0.15) * Math.PI) : 0;
        barque(g, q[0] + Math.sin(t * 0.21 + b) * 0.8, q[1] + Math.cos(t * 0.17 + b) * 0.5, a, 0, u, t, nuit, r.id * 13 + b, "ligne", prise);
      } else {
        const p = position(pts, r.id, b, t);
        barque(g, p.x, p.y, p.a, p.rame, p.halte, t, nuit, r.id * 13 + b);
      }
    }
  }
}

/**
 * D366, contrôle : sur `duree` secondes, aucune barque hors de l'eau libre ni trop près d'une autre (schéma ponton).
 * Renvoie les défauts trouvés (région, temps, raison).
 */
export function controleBarques(regions: { id: number; niveau: number; x: number; y: number; port?: [number, number] }[], eau: (id: number, x: number, y: number) => boolean, rayon: number, hors: (x: number, y: number) => boolean = () => false, duree = 240): { id: number; t: number; quoi: string }[] {
  const defauts: { id: number; t: number; quoi: string }[] = [];
  for (const r of regions) {
    const e = (x: number, y: number) => eau(r.id, x, y);
    const pts = passages(r.id, r.x, r.y, rayon, e);
    if (pts.length < 3) continue;
    const n = B.parNiveau[Math.max(0, Math.min(B.parNiveau.length - 1, r.niveau - 1))];
    const plan = planPonton(r.id, n, pts, r.port ?? pts[0], r.x, r.y, e);
    const vu = new Set<string>();
    if (plan.quai.length < n) defauts.push({ id: r.id, t: 0, quoi: `info : ${plan.quai.length} barques sur ${n} (lac trop petit)` });
    const immobiles = plan.coin.filter((c, b) => c === plan.quai[b]).length;
    if (immobiles) defauts.push({ id: r.id, t: 0, quoi: `info : ${immobiles} barques restent au quai` });
    // une barque d'escouade traverse le lac, d'une rive à l'autre, en passant au plus près du ponton puis au large
    const travers: [[number, number], [number, number]][] = [];
    for (const via of [plan.quai[0] ?? [r.x, r.y], [r.x, r.y] as [number, number]]) for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 4, ux = Math.cos(a), uy = Math.sin(a);
      let d0 = 0, d1 = 0;
      while (d0 < 200 && e(via[0] - ux * (d0 + 2), via[1] - uy * (d0 + 2))) d0 += 2;
      while (d1 < 200 && e(via[0] + ux * (d1 + 2), via[1] + uy * (d1 + 2))) d1 += 2;
      if (d0 + d1 > 20) travers.push([[via[0] - ux * d0, via[1] - uy * d0], [via[0] + ux * d1, via[1] + uy * d1]]);
    }
    let efface = 0;
    const vitEsc = 7, tours = travers.map(([a, b2]) => Math.hypot(b2[0] - a[0], b2[1] - a[1]) / vitEsc);
    for (let t = 0; t < duree; t += 0.25) {
      // l'escouade de ce moment : une traversée après l'autre
      const ti = Math.floor(t / 30) % Math.max(1, travers.length), tr = travers[ti];
      const esc: [number, number][] = [];
      if (tr) { const u = ((t % 30) / tours[ti]) % 1; esc.push([tr[0][0] + (tr[1][0] - tr[0][0]) * u, tr[0][1] + (tr[1][1] - tr[0][1]) * u]); }
      const ps = Array.from({ length: plan.quai.length }, (_, b) => ({ ...positionPonton(plan, r.id, b, t)! }));
      separer(ps, esc, (x, y) => eau(-1, x, y));
      const vl = voiles(ps, esc, (x, y) => eau(-1, x, y)); // une barque effacée ne touche rien
      efface += vl.filter((v) => v < 0.5).length * 0.25;
      for (const [b, p] of ps.entries()) for (const o of esc) if (vl[b] >= 0.02 && !vu.has("e" + b) && Math.hypot(p.x - o[0], p.y - o[1]) < ECART_BARQUES) { vu.add("e" + b); defauts.push({ id: r.id, t, quoi: `barque ${b} touche une barque d'escouade` }); }
      ps.forEach((p, b) => {
        const k = `${b}`;
        const bouts = [[p.x, p.y], [p.x + Math.cos(p.a) * B.longueur * 0.5, p.y + Math.sin(p.a) * B.longueur * 0.5], [p.x - Math.cos(p.a) * B.longueur * 0.5, p.y - Math.sin(p.a) * B.longueur * 0.5]];
        if (vl[b] >= 0.02 && !vu.has("t" + k) && (bouts.some(([x, y]) => !eau(-1, x, y)) || !coque((x, y) => eau(-1, x, y), p.x, p.y, p.a))) { vu.add("t" + k); defauts.push({ id: r.id, t, quoi: `barque ${b} hors de l'eau` }); }
        if (!vu.has("h" + k) && hors(p.x, p.y)) { vu.add("h" + k); defauts.push({ id: r.id, t, quoi: `barque ${b} sous un pont ou sur la glace` }); }
        for (let c = b + 1; c < ps.length; c++) {
          const q = ps[c];
          if (vl[b] >= 0.02 && vl[c] >= 0.02 && !vu.has(`c${b}-${c}`) && Math.hypot(p.x - q.x, p.y - q.y) < ECART_BARQUES * 0.9) { vu.add(`c${b}-${c}`); defauts.push({ id: r.id, t, quoi: `barques ${b} et ${c} se touchent` + (esc.some((o) => Math.hypot(o[0] - p.x, o[1] - p.y) < 25) ? " (escouade)" : "") }); }
        }
      });
    }
    if (efface) defauts.push({ id: r.id, t: 0, quoi: `info : barque effacée au passage d'une escouade ${efface.toFixed(0)} s sur ${duree}` });
  }
  return defauts;
}
