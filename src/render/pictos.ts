/**
 * Pictos des ressources (v0.0.8) : petits objets en 3D, blancs et transparents. Chaque face a sa propre
 * opacité (dessus clair, flancs plus transparents) pour donner le volume sans autre couleur.
 * Dessinés en unités de -1 à 1, puis agrandis (s = demi-taille).
 * Non sélectionné : légèrement transparent. Sélectionné : blanc plus ferme, plus grand, dans un cercle.
 * Pierre = cube, fer = chariot de mine, bois = rondin, argile = briques, pêche = poisson et filet,
 * nourriture = gerbe de blé. Boussole = case cachée qu'on peut explorer.
 */
export const PICTO_COULEUR = "rgba(242,236,220,0.95)";
export const ALPHA_REPOS = 0.62;
export const ALPHA_CHOISI = 1;

type V = [number, number];
type Ctx = CanvasRenderingContext2D;

/** Projection isométrique : x vers la droite-bas, y vers la gauche-bas, z vers le haut. */
const iso = (x: number, y: number, z: number): V => [(x - y) * 0.866, (x + y) * 0.5 - z];

let A = 1; // opacité générale du picto en cours
const blanc = (k: number): string => `rgba(242,236,220,${(A * k).toFixed(3)})`;
const trait = (): string => `rgba(20,16,30,${(0.5 * A).toFixed(3)})`;

function face(g: Ctx, pts: V[], k: number): void {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  g.fillStyle = blanc(k);
  g.fill();
  g.stroke();
}

/** Pavé (coin bas en x, y, z ; tailles w, d, h) : dessus, flanc gauche, flanc droit. */
function pave(g: Ctx, x: number, y: number, z: number, w: number, d: number, h: number, kd = 0.95, kg = 0.68, kr = 0.45): void {
  const t = z + h;
  face(g, [iso(x, y, t), iso(x + w, y, t), iso(x + w, y + d, t), iso(x, y + d, t)], kd);
  face(g, [iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y + d, t), iso(x, y + d, t)], kg);
  face(g, [iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, y + d, t), iso(x + w, y, t)], kr);
}

/** Cercle dans le plan défini par les vecteurs écran u et v (déjà multipliés par le rayon). */
function anneau(g: Ctx, c: V, u: V, v: V, n = 28, neuf = true): void {
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = c[0] + u[0] * Math.cos(a) + v[0] * Math.sin(a);
    const y = c[1] + u[1] * Math.cos(a) + v[1] * Math.sin(a);
    if (i === 0 && neuf) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
}

type Shape = (g: Ctx) => void;

/** Enveloppe convexe (chaîne monotone). */
function enveloppe(p: V[]): V[] {
  const q = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o: V, a: V, b: V) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: V[] = [];
  for (const x of q) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], x) <= 0) lo.pop(); lo.push(x); }
  const up: V[] = [];
  for (const x of q.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], x) <= 0) up.pop(); up.push(x); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

const SHAPES: Record<string, Shape> = {
  // cube de pierre taillée, avec une arête ébréchée
  pierre: (g) => {
    pave(g, -0.5, -0.5, -0.55, 1.0, 1.0, 1.0);
    g.beginPath();
    const a = iso(0.5, 0.5, 0.45), b = iso(0.5, 0.2, 0.45), c = iso(0.5, 0.5, 0.15);
    g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.closePath();
    g.fillStyle = blanc(0.25);
    g.fill();
  },
  // briques : deux en bas, une à cheval dessus
  argile: (g) => {
    pave(g, -1.0, -0.3, -0.45, 0.95, 0.55, 0.36);
    pave(g, 0.02, -0.3, -0.45, 0.95, 0.55, 0.36);
    pave(g, -0.5, -0.3, -0.06, 0.95, 0.55, 0.36);
  },
  // rondin couché : écorce plus transparente, bout coupé clair avec ses cernes
  bois: (g) => {
    const r = 0.42;
    const u: V = [-0.866 * r, 0.5 * r];
    const v: V = [0, -r];
    // silhouette = enveloppe convexe des deux bouts
    const pts: V[] = [];
    for (const xe of [-0.95, 0.8]) {
      const c = iso(xe, 0, 0);
      for (let i = 0; i < 32; i++) {
        const t = (i / 32) * Math.PI * 2;
        pts.push([c[0] + u[0] * Math.cos(t) + v[0] * Math.sin(t), c[1] + u[1] * Math.cos(t) + v[1] * Math.sin(t)]);
      }
    }
    const hull = enveloppe(pts);
    face(g, hull, 0.55);
    // reflet sur le dessus de l'écorce et quelques stries
    g.beginPath();
    g.moveTo(...iso(-0.85, -0.05, r * 0.8)); g.lineTo(...iso(0.7, -0.05, r * 0.8));
    g.lineWidth = 0.1;
    g.strokeStyle = blanc(0.55);
    g.stroke();
    g.lineWidth = 0.035;
    g.strokeStyle = trait();
    g.beginPath();
    for (const [x0, x1, z] of [[-0.7, -0.2, 0.1], [-0.1, 0.5, -0.12], [-0.6, 0.0, -0.25]]) {
      g.moveTo(...iso(x0, 0.2, z)); g.lineTo(...iso(x1, 0.2, z));
    }
    g.stroke();
    g.lineWidth = 0.07;
    // bout coupé
    const c = iso(0.8, 0, 0);
    g.beginPath();
    anneau(g, c, u, v);
    g.fillStyle = blanc(0.98);
    g.fill();
    g.stroke();
    g.lineWidth = 0.045;
    for (const k of [0.62, 0.32]) {
      g.beginPath();
      anneau(g, c, [u[0] * k, u[1] * k], [v[0] * k, v[1] * k]);
      g.stroke();
    }
  },
  // chariot de mine : caisse sur deux paires de roues, chargée de minerai
  fer: (g) => {
    const z0 = -0.25;
    pave(g, -0.7, -0.45, z0, 1.32, 0.9, 0.62);
    // intérieur : creux sombre sur le dessus
    const t = (x: number, y: number) => iso(x, y, z0 + 0.62);
    face(g, [t(-0.6, -0.36), t(0.52, -0.36), t(0.52, 0.36), t(-0.6, 0.36)], 0.3);
    // minerai qui dépasse
    for (const [x, y, rr] of [[-0.35, -0.1, 0.2], [0.1, -0.15, 0.24], [0.3, 0.15, 0.17], [-0.15, 0.2, 0.19]] as const) {
      const c = t(x, y);
      g.beginPath();
      g.moveTo(c[0] - rr, c[1]);
      g.lineTo(c[0] - rr * 0.3, c[1] - rr * 0.9);
      g.lineTo(c[0] + rr * 0.6, c[1] - rr * 0.7);
      g.lineTo(c[0] + rr, c[1] + rr * 0.1);
      g.closePath();
      g.fillStyle = blanc(0.9);
      g.fill();
      g.stroke();
    }
    // roues avant sur le flanc gauche
    for (const x of [-0.42, 0.32]) {
      const c = iso(x, 0.47, z0);
      g.beginPath();
      anneau(g, c, [0.866 * 0.22, 0.5 * 0.22], [0, -0.22]);
      g.fillStyle = blanc(0.95);
      g.fill();
      g.stroke();
      g.beginPath();
      anneau(g, c, [0.866 * 0.07, 0.5 * 0.07], [0, -0.07]);
      g.fillStyle = trait();
      g.fill();
    }
  },
  // poisson couché sur un filet
  peche: (g) => {
    // filet : losange en perspective avec ses mailles
    const P = (a: number, b: number) => iso(-0.85 + a * 1.7, -0.85 + b * 1.7, -0.45);
    g.beginPath();
    g.moveTo(...P(0, 0)); g.lineTo(...P(1, 0)); g.lineTo(...P(1, 1)); g.lineTo(...P(0, 1)); g.closePath();
    g.fillStyle = blanc(0.12);
    g.fill();
    g.lineWidth = 0.05;
    g.strokeStyle = blanc(0.6);
    g.beginPath();
    for (let i = 0; i <= 5; i++) {
      g.moveTo(...P(i / 5, 0)); g.lineTo(...P(i / 5, 1));
      g.moveTo(...P(0, i / 5)); g.lineTo(...P(1, i / 5));
    }
    g.stroke();
    g.lineWidth = 0.07;
    g.strokeStyle = trait();
    // poisson : dos clair, ventre plus transparent
    g.save();
    g.translate(0.05, -0.25);
    g.rotate(-0.32);
    const corps = () => {
      g.beginPath();
      g.moveTo(-0.9, 0);
      g.quadraticCurveTo(-0.3, -0.58, 0.45, -0.08);
      g.lineTo(0.92, -0.45);
      g.lineTo(0.8, 0);
      g.lineTo(0.92, 0.45);
      g.lineTo(0.45, 0.08);
      g.quadraticCurveTo(-0.3, 0.58, -0.9, 0);
      g.closePath();
    };
    const grad = g.createLinearGradient(0, -0.4, 0, 0.4);
    grad.addColorStop(0, blanc(1));
    grad.addColorStop(0.5, blanc(0.85));
    grad.addColorStop(1, blanc(0.45));
    corps();
    g.fillStyle = grad;
    g.fill();
    g.stroke();
    // nageoire dorsale, ouïe, œil
    g.beginPath();
    g.moveTo(-0.2, -0.3); g.quadraticCurveTo(0.05, -0.55, 0.25, -0.2);
    g.fillStyle = blanc(0.7);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(-0.5, -0.24); g.quadraticCurveTo(-0.42, 0, -0.5, 0.24);
    g.stroke();
    g.beginPath();
    g.arc(-0.66, -0.07, 0.07, 0, Math.PI * 2);
    g.fillStyle = trait();
    g.fill();
    g.restore();
  },
  // gerbe de blé liée : tiges en éventail, épis en haut, lien au milieu
  nourriture: (g) => {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1) - 0.5;
      const k = f < 0 ? 0.95 : 0.6; // moitié gauche éclairée, droite à l'ombre
      const xb = f * 0.7, xt = f * 1.3;
      g.beginPath();
      g.moveTo(xb, 0.92);
      g.quadraticCurveTo(f * 0.15, 0.2, xt, -0.42);
      g.lineWidth = 0.075;
      g.strokeStyle = blanc(k * 0.85);
      g.stroke();
      // épi
      g.save();
      g.translate(xt, -0.55);
      g.rotate(f * 0.9);
      g.beginPath();
      g.ellipse(0, 0, 0.1, 0.24, 0, 0, Math.PI * 2);
      g.fillStyle = blanc(k);
      g.fill();
      g.lineWidth = 0.045;
      g.strokeStyle = trait();
      g.stroke();
      g.restore();
    }
    // lien, en volume (dessus clair, dessous sombre)
    g.lineWidth = 0.07;
    g.strokeStyle = trait();
    g.beginPath();
    g.ellipse(0, 0.22, 0.24, 0.09, 0, 0, Math.PI * 2);
    g.fillStyle = blanc(1);
    g.fill();
    g.stroke();
  },
  // boussole : case cachée qu'on peut explorer
  boussole: (g) => {
    g.beginPath();
    g.arc(0, 0, 0.9, 0, Math.PI * 2);
    g.fillStyle = blanc(0.16);
    g.fill();
    g.lineWidth = 0.12;
    g.strokeStyle = blanc(0.9);
    g.stroke();
    g.lineWidth = 0.06;
    g.strokeStyle = blanc(0.7);
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r0 = i % 2 ? 0.74 : 0.66;
      g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      g.lineTo(Math.cos(a) * 0.86, Math.sin(a) * 0.86);
    }
    g.stroke();
    g.lineWidth = 0.05;
    g.strokeStyle = trait();
    // aiguille en relief : chaque moitié a un côté clair et un côté sombre
    face(g, [[0, -0.7], [-0.17, 0], [0, 0]], 1);
    face(g, [[0, -0.7], [0.17, 0], [0, 0]], 0.62);
    face(g, [[0, 0.7], [-0.17, 0], [0, 0]], 0.42);
    face(g, [[0, 0.7], [0.17, 0], [0, 0]], 0.25);
    g.beginPath();
    g.arc(0, 0, 0.07, 0, Math.PI * 2);
    g.fillStyle = blanc(1);
    g.fill();
  },
};

/** Dessine un picto centré en (x, y), demi-taille s, avec l'opacité générale alpha. */
export function picto(g: Ctx, kind: string, x: number, y: number, s: number, alpha = ALPHA_REPOS): void {
  const shape = SHAPES[kind];
  if (!shape) return;
  A = alpha;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.lineWidth = 0.07;
  g.lineJoin = "round";
  g.lineCap = "round";
  g.strokeStyle = trait();
  shape(g);
  g.restore();
}

/** Picto sélectionné : plus grand, blanc ferme, dans un cercle. */
export function pictoCercle(g: Ctx, kind: string | null, x: number, y: number, r: number, px: number): void {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = "rgba(242,236,220,0.14)";
  g.fill();
  g.lineWidth = 1.6 * px;
  g.strokeStyle = PICTO_COULEUR;
  g.stroke();
  if (kind) picto(g, kind, x, y, r * 0.6, ALPHA_CHOISI);
}
