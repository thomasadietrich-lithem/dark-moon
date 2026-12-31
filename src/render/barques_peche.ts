/**
 * D352 : barques des Pêcheurs qui vont et viennent sur leur lac, rament, s'arrêtent pour relever le filet.
 * Affichage seulement ; pas de hasard du jeu : les trajets se déduisent d'un mélange fixe (région, barque).
 */
import { BARQUES_PECHE as B } from "../data/barques_peche";

type Ctx = CanvasRenderingContext2D;
const points = new Map<number, [number, number][]>();

function hache(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Points de passage : de l'eau de la région, pas trop près de la rive. */
function passages(id: number, cx: number, cy: number, rayon: number, eau: (x: number, y: number) => boolean): [number, number][] {
  const deja = points.get(id);
  if (deja) return deja;
  const pts: [number, number][] = [];
  const loinDeLaRive = (x: number, y: number) => eau(x, y) && eau(x + 5, y) && eau(x - 5, y) && eau(x, y + 5) && eau(x, y - 5);
  for (let k = 0; pts.length < B.points && k < 600; k++) {
    const x = cx + (hache(id, k * 2) * 2 - 1) * rayon * 1.3, y = cy + (hache(id, k * 2 + 1) * 2 - 1) * rayon * 1.3;
    if (loinDeLaRive(x, y)) pts.push([x, y]);
  }
  points.set(id, pts);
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
  for (const e of etapes) {
    const a = Math.atan2(e.q[1] - e.p[1], e.q[0] - e.p[0]);
    if (r < e.halte) return { x: e.p[0], y: e.p[1], a, halte: r / e.halte, rame: 0 };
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

function barque(g: Ctx, x: number, y: number, a: number, rame: number, halte: number, t: number, nuit: number, graine: number): void {
  const L = B.longueur, W = B.largeur;
  // sillage quand elle avance, ronds dans l'eau quand elle relève le filet
  if (rame > 0.05) {
    g.save();
    g.translate(x, y); g.rotate(a);
    g.strokeStyle = `rgba(214,228,236,${0.45 * rame})`;
    g.lineWidth = 0.5;
    g.beginPath();
    g.moveTo(-L * 0.45, -W * 0.3); g.quadraticCurveTo(-L * 1.2, -W * 0.9, -L * 2.1, -W * 1.8);
    g.moveTo(-L * 0.45, W * 0.3); g.quadraticCurveTo(-L * 1.2, W * 0.9, -L * 2.1, W * 1.8);
    g.stroke();
    g.restore();
  } else if (halte >= 0) {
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
  g.translate(x, y); g.rotate(a + Math.sin(t * 1.3 + graine) * 0.04);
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

/** Les barques de toutes les régions de Pêcheurs visibles. */
export function dessinerBarquesPeche(g: Ctx, t: number, regions: { id: number; niveau: number; x: number; y: number }[], eau: (id: number, x: number, y: number) => boolean, rayon: number, nuit: number): void {
  for (const r of regions) {
    const pts = passages(r.id, r.x, r.y, rayon, (x, y) => eau(r.id, x, y));
    if (pts.length < 3) continue;
    const n = B.parNiveau[Math.max(0, Math.min(B.parNiveau.length - 1, r.niveau - 1))];
    for (let b = 0; b < n; b++) {
      const p = position(pts, r.id, b, t);
      barque(g, p.x, p.y, p.a, p.rame, p.halte, t, nuit, r.id * 13 + b);
    }
  }
}
