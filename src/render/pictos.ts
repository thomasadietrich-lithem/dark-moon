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

export type V = [number, number];
export type Ctx = CanvasRenderingContext2D;

/** Projection isométrique : x vers la droite-bas, y vers la gauche-bas, z vers le haut. */
export const iso = (x: number, y: number, z: number): V => [(x - y) * 0.866, (x + y) * 0.5 - z];

let A = 1; // opacité générale du picto en cours
/** Mode opaque (v0.0.10, « essaye des briques pas transparentes ») : les faces sont nuancées de blanc à gris. */
let OPQ = false;
export function opaque(on: boolean): void {
  OPQ = on;
}
export const blanc = (k: number): string => {
  if (!OPQ) return `rgba(242,236,220,${(A * k).toFixed(3)})`;
  const m = 0.35 + 0.65 * Math.min(1, k);
  return `rgba(${Math.round(70 + 172 * m)},${Math.round(64 + 172 * m)},${Math.round(76 + 144 * m)},${A.toFixed(3)})`;
};
export const trait = (): string => `rgba(20,16,30,${(0.5 * A).toFixed(3)})`;

export function face(g: Ctx, pts: V[], k: number): void {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  g.fillStyle = blanc(k);
  g.fill();
  g.stroke();
}

/** Pavé (coin bas en x, y, z ; tailles w, d, h) : dessus, flanc gauche, flanc droit. */
export function pave(g: Ctx, x: number, y: number, z: number, w: number, d: number, h: number, kd = 0.95, kg = 0.68, kr = 0.45): void {
  const t = z + h;
  face(g, [iso(x, y, t), iso(x + w, y, t), iso(x + w, y + d, t), iso(x, y + d, t)], kd);
  face(g, [iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y + d, t), iso(x, y + d, t)], kg);
  face(g, [iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, y + d, t), iso(x + w, y, t)], kr);
}

/** Cercle dans le plan défini par les vecteurs écran u et v (déjà multipliés par le rayon). */
export function anneau(g: Ctx, c: V, u: V, v: V, n = 28, neuf = true): void {
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = c[0] + u[0] * Math.cos(a) + v[0] * Math.sin(a);
    const y = c[1] + u[1] * Math.cos(a) + v[1] * Math.sin(a);
    if (i === 0 && neuf) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
}

export type Shape = (g: Ctx) => void;

/** Une bûche couchée selon x (de x0 à x1), centrée en (y, z) : écorce plus transparente, bout coupé clair avec cernes. */
export function buche(g: Ctx, y: number, z: number, r: number, x0: number, x1: number): void {
  const u: V = [-0.866 * r, 0.5 * r];
  const v: V = [0, -r];
  const pts: V[] = [];
  for (const xe of [x0, x1]) {
    const c = iso(xe, y, z);
    for (let i = 0; i < 32; i++) {
      const t = (i / 32) * Math.PI * 2;
      pts.push([c[0] + u[0] * Math.cos(t) + v[0] * Math.sin(t), c[1] + u[1] * Math.cos(t) + v[1] * Math.sin(t)]);
    }
  }
  face(g, enveloppe(pts), 0.55);
  g.beginPath();
  g.moveTo(...iso(x0 + 0.1, y - 0.05, z + r * 0.8)); g.lineTo(...iso(x1 - 0.1, y - 0.05, z + r * 0.8));
  g.lineWidth = 0.09;
  g.strokeStyle = blanc(0.55);
  g.stroke();
  g.lineWidth = 0.07;
  g.strokeStyle = trait();
  const c = iso(x1, y, z);
  g.beginPath();
  anneau(g, c, u, v);
  g.fillStyle = blanc(0.98);
  g.fill();
  g.stroke();
  g.lineWidth = 0.04;
  for (const k of [0.6, 0.28]) {
    g.beginPath();
    anneau(g, c, [u[0] * k, u[1] * k], [v[0] * k, v[1] * k]);
    g.stroke();
  }
  g.lineWidth = 0.07;
}

/** Enveloppe convexe (chaîne monotone). */
export function enveloppe(p: V[]): V[] {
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
  // briques : deux briques côte à côte, une troisième posée en travers dessus
  argile: (g) => {
    opaque(true);
    g.save();
    g.scale(0.92, 0.92);
    const L = 1.3, E = 0.56, H = 0.34;
    pave(g, -L / 2, -E - 0.02, -0.5, L, E, H);
    pave(g, -L / 2, 0.02, -0.5, L, E, H);
    pave(g, -E / 2, -L / 2, -0.5 + H, E, L, H);
    // grain de la terre cuite : quelques points sur les flancs
    g.fillStyle = trait();
    for (const [x, z] of [[-0.3, -0.38], [0.2, -0.3], [0.45, -0.42], [-0.05, -0.25]]) {
      const c = iso(x, E + 0.02, z);
      g.beginPath();
      g.arc(c[0], c[1], 0.028, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  },
  // lot de trois bûches : deux en bas, une posée dessus
  bois: (g) => {
    g.save();
    g.scale(0.86, 0.86);
    const r = 0.34;
    for (const [y, z] of [[-0.38, -0.3], [0.4, -0.3], [0.02, 0.3]] as const) buche(g, y, z, r, -0.85, 0.75);
    g.restore();
  },
  // chariot de mine : caisse évasée sur deux rails, chargée de minerai
  fer: (g) => {
    g.save();
    g.scale(0.95, 0.95);
    const z0 = -0.3, hh = 0.58, ev = 0.14;
    // rails
    g.lineWidth = 0.07;
    for (const y of [-0.32, 0.52]) {
      g.beginPath();
      g.moveTo(...iso(-1.05, y, z0 - 0.26)); g.lineTo(...iso(1.0, y, z0 - 0.26));
      g.strokeStyle = blanc(0.55);
      g.stroke();
    }
    g.strokeStyle = trait();
    const b = (x: number, y: number) => iso(x, y, z0);
    const t = (x: number, y: number) => iso(x, y, z0 + hh);
    const X0 = -0.62, X1 = 0.62, Y0 = -0.38, Y1 = 0.38;
    // dessus (ouverture), flancs évasés
    face(g, [t(X0 - ev, Y0 - ev), t(X1 + ev, Y0 - ev), t(X1 + ev, Y1 + ev), t(X0 - ev, Y1 + ev)], 0.3);
    for (const [x, y, rr] of [[-0.35, -0.12, 0.2], [0.1, -0.18, 0.25], [0.32, 0.12, 0.18], [-0.12, 0.18, 0.2], [0.5, -0.2, 0.15]] as const) {
      const c = t(x, y);
      g.beginPath();
      g.moveTo(c[0] - rr, c[1]);
      g.lineTo(c[0] - rr * 0.3, c[1] - rr * 0.95);
      g.lineTo(c[0] + rr * 0.6, c[1] - rr * 0.75);
      g.lineTo(c[0] + rr, c[1] + rr * 0.1);
      g.closePath();
      g.fillStyle = blanc(0.92);
      g.fill();
      g.stroke();
    }
    face(g, [b(X0, Y1), b(X1, Y1), t(X1 + ev, Y1 + ev), t(X0 - ev, Y1 + ev)], 0.72);
    face(g, [b(X1, Y0), b(X1, Y1), t(X1 + ev, Y1 + ev), t(X1 + ev, Y0 - ev)], 0.46);
    // rebord renforcé
    g.beginPath();
    g.moveTo(...t(X0 - ev, Y1 + ev)); g.lineTo(...t(X1 + ev, Y1 + ev)); g.lineTo(...t(X1 + ev, Y0 - ev));
    g.lineWidth = 0.11;
    g.strokeStyle = blanc(1);
    g.stroke();
    g.lineWidth = 0.07;
    g.strokeStyle = trait();
    // bandes de fer sur le flanc
    g.beginPath();
    for (const x of [-0.25, 0.25]) {
      g.moveTo(...b(x, Y1)); g.lineTo(...t(x * 1.2, Y1 + ev));
    }
    g.stroke();
    // petites roues sur le rail avant
    for (const x of [-0.4, 0.38]) {
      const c = iso(x, Y1 + 0.02, z0 - 0.08);
      g.beginPath();
      anneau(g, c, [0.866 * 0.17, 0.5 * 0.17], [0, -0.17]);
      g.fillStyle = blanc(0.95);
      g.fill();
      g.stroke();
      g.beginPath();
      anneau(g, c, [0.866 * 0.05, 0.5 * 0.05], [0, -0.05]);
      g.fillStyle = trait();
      g.fill();
    }
    g.restore();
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
  // gerbe de blé : épis en deux rangs (le rang du fond plus pâle), lien au milieu, pied de tiges coupées
  nourriture: (g) => {
    const epi = (x: number, y: number, rot: number, k: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.fillStyle = blanc(k);
      for (let j = 0; j < 4; j++) {
        const yy = -j * 0.1;
        for (const sx of [-1, 1]) {
          g.beginPath();
          g.ellipse(sx * 0.045, yy, 0.05, 0.085, sx * 0.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
      }
      g.beginPath();
      g.moveTo(0, -0.38); g.lineTo(0, -0.62);
      g.stroke();
      g.restore();
    };
    g.lineWidth = 0.035;
    g.strokeStyle = trait();
    // tiges : de l'éventail du haut au pied évasé
    for (const [n, k, dz] of [[7, 0.5, -0.06], [6, 0.95, 0.04]] as const) {
      for (let i = 0; i < n; i++) {
        const f = (i + (dz > 0 ? 0.5 : 0)) / n - 0.5;
        g.beginPath();
        g.moveTo(f * 0.95, 0.9);
        g.quadraticCurveTo(f * 0.12, 0.18, f * 1.3, -0.3 + dz);
        g.lineWidth = 0.08;
        g.strokeStyle = blanc(k * (f < 0 ? 0.95 : 0.7));
        g.stroke();
      }
    }
    g.lineWidth = 0.035;
    g.strokeStyle = trait();
    for (const [n, k, dz] of [[7, 0.55, -0.08], [6, 1, 0.05]] as const) {
      for (let i = 0; i < n; i++) {
        const f = (i + (dz > 0 ? 0.5 : 0)) / n - 0.5;
        epi(f * 1.3, -0.32 + dz, f * 0.9, k * (f < 0 ? 1 : 0.75));
      }
    }
    // pied : bouts coupés des tiges
    g.beginPath();
    g.ellipse(0, 0.9, 0.5, 0.1, 0, 0, Math.PI * 2);
    g.fillStyle = blanc(0.4);
    g.fill();
    g.lineWidth = 0.05;
    g.stroke();
    // lien tressé
    g.beginPath();
    g.ellipse(0, 0.25, 0.22, 0.08, 0, 0, Math.PI * 2);
    g.lineWidth = 0.14;
    g.strokeStyle = trait();
    g.stroke();
    g.lineWidth = 0.09;
    g.strokeStyle = blanc(1);
    g.stroke();
    g.lineWidth = 0.07;
    g.strokeStyle = trait();
  },
  // élevage : une vache, en volume
  elevage: (g) => {
    g.save();
    g.scale(0.95, 0.95);
    for (const [x, y] of [[-0.5, -0.2], [0.35, -0.2], [-0.5, 0.2], [0.35, 0.2]] as const) pave(g, x, y, -0.6, 0.14, 0.12, 0.42, 0.9, 0.7, 0.45);
    pave(g, -0.62, -0.3, -0.2, 1.15, 0.62, 0.5);
    // taches sur le flanc gauche
    for (const [x, z, r] of [[-0.3, 0.05, 0.13], [0.15, -0.02, 0.1], [0.3, 0.15, 0.07]] as const) {
      g.beginPath();
      anneau(g, iso(x, 0.32, z), [0.866 * r, 0.5 * r], [0, -r * 0.8]);
      g.fillStyle = trait();
      g.fill();
    }
    // tête et museau
    pave(g, 0.53, -0.17, 0.05, 0.3, 0.34, 0.36);
    pave(g, 0.83, -0.13, 0.05, 0.12, 0.26, 0.18, 0.9, 0.7, 0.55);
    // cornes
    g.beginPath();
    g.moveTo(...iso(0.6, -0.15, 0.41)); g.quadraticCurveTo(...iso(0.6, -0.3, 0.45), ...iso(0.62, -0.3, 0.56));
    g.moveTo(...iso(0.6, 0.15, 0.41)); g.quadraticCurveTo(...iso(0.6, 0.3, 0.45), ...iso(0.62, 0.3, 0.56));
    g.lineWidth = 0.09;
    g.strokeStyle = blanc(1);
    g.stroke();
    g.lineWidth = 0.07;
    g.strokeStyle = trait();
    // queue
    g.beginPath();
    g.moveTo(...iso(-0.62, 0, 0.2)); g.quadraticCurveTo(...iso(-0.8, 0, 0.0), ...iso(-0.74, 0, -0.32));
    g.stroke();
    g.restore();
  },
  // aucune ressource : un sac vide, barré
  aucune: (g) => {
    g.beginPath();
    g.moveTo(-0.15, -0.55);
    g.quadraticCurveTo(-0.7, -0.1, -0.62, 0.45);
    g.quadraticCurveTo(-0.55, 0.82, 0, 0.82);
    g.quadraticCurveTo(0.55, 0.82, 0.62, 0.45);
    g.quadraticCurveTo(0.7, -0.1, 0.15, -0.55);
    g.closePath();
    const gr = g.createLinearGradient(-0.6, 0, 0.6, 0);
    gr.addColorStop(0, blanc(0.95));
    gr.addColorStop(1, blanc(0.5));
    g.fillStyle = gr;
    g.fill();
    g.stroke();
    g.beginPath();
    g.ellipse(0, -0.6, 0.24, 0.1, 0, 0, Math.PI * 2);
    g.fillStyle = blanc(0.8);
    g.fill();
    g.stroke();
    // barre en travers
    g.beginPath();
    g.moveTo(-0.85, 0.85); g.lineTo(0.85, -0.85);
    g.lineWidth = 0.26;
    g.strokeStyle = trait();
    g.stroke();
    g.lineWidth = 0.15;
    g.strokeStyle = blanc(1);
    g.stroke();
  },
  // boussole : case cachée qu'on peut explorer
  // landes maudites : le crâne de la Peur (Thomas, 2026-12-17 20 h 50), même tracé que la jauge du haut
  crane: (g) => {
    g.save();
    g.scale(1 / 9, 1 / 9);
    g.translate(-12, -12.6);
    const p = new Path2D("M4 10.1A8 7.6 0 0 1 20 10.1C20 12.7 18.8 14.5 17.2 15.6V19C17.2 19.9 16.5 20.6 15.6 20.6H8.4C7.5 20.6 6.8 19.9 6.8 19V15.6C5.2 14.5 4 12.7 4 10.1ZM8.7 8.6c-1.4 0-2.3 1-2.3 2.3 0 1.3 1 2.2 2.3 2.2s2.4-.9 2.4-2.1c0-1.4-1-2.4-2.4-2.4zM15.3 8.6c1.4 0 2.3 1 2.3 2.3 0 1.3-1 2.2-2.3 2.2s-2.4-.9-2.4-2.1c0-1.4 1-2.4 2.4-2.4zM12 13.6l-1.2 2.4h2.4zM9.9 17.6h.7v3h-.7zM11.65 17.6h.7v3h-.7zM13.4 17.6h.7v3h-.7z");
    g.fillStyle = blanc(0.92);
    g.fill(p, "evenodd");
    g.restore();
  },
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
    // aiguille en relief, inclinée en biais : chaque moitié a un côté clair et un côté sombre
    g.rotate(Math.PI / 4);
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

declare const __PICTOS_CONTOUR__: Record<string, Record<string, string>>;
declare const __PICTOS_VERRE__: Record<string, Record<string, string>>;
declare const __PICTOS_COULEUR__: Record<string, Record<string, string>>;
declare const __PICTOS_TECHNOS__: Record<string, Record<string, string>>;
/**
 * Pictos de ressources en images (fil assets). Style « Verre » validé par Thomas le 2026-12-16 (« on implémente en
 * jeu les variations 1 de tout »), y compris or et population ; Contour et 3D restent à essayer dans l'atelier.
 */
const IMAGE_DE: Record<string, string> = { milice: "milice", soldats: "soldats", chevaliers: "chevaliers", armes1: "armes1", armes2: "armes2", armes3: "armes3", torches: "torches", braseros: "braseros", incendie: "incendie", purifier: "purifier", barques: "barques", palissade: "palissade", remparts: "remparts", nourriture: "nourriture", elevage: "elevage", peche: "peche", bois: "bois", argile: "briques", pierre: "pierre", fer: "fer", or: "or", population: "population" };
function charger(src: Record<string, Record<string, string>> | undefined): Record<string, Record<string, HTMLImageElement>> {
  const r: Record<string, Record<string, HTMLImageElement>> = {};
  if (!src || typeof Image === "undefined") return r;
  for (const [k, t] of Object.entries(src)) {
    r[k] = {};
    for (const [n, u] of Object.entries(t)) {
      const im = new Image();
      im.src = u;
      r[k][n] = im;
    }
  }
  return r;
}
const IMAGES: Record<string, Record<string, Record<string, HTMLImageElement>>> = {
  verre: charger(typeof __PICTOS_VERRE__ !== "undefined" ? __PICTOS_VERRE__ : undefined),
  contour: charger(typeof __PICTOS_CONTOUR__ !== "undefined" ? __PICTOS_CONTOUR__ : undefined),
  // couleur : seulement dans le bandeau des ressources, blanc Verre sur la carte (Thomas, 2026-12-16)
  couleur: { ...charger(typeof __PICTOS_COULEUR__ !== "undefined" ? __PICTOS_COULEUR__ : undefined), ...charger(typeof __PICTOS_TECHNOS__ !== "undefined" ? __PICTOS_TECHNOS__ : undefined) },
};

/** C446 : adresse de l'image couleur d'un picto (fenêtres d'explication en HTML) ; "" si absente. */
export function pictoSrc(kind: string): string {
  return IMAGES.couleur[kind]?.["128"]?.src ?? IMAGES.couleur[kind]?.["64"]?.src ?? "";
}

/** Image d'un picto pas encore chargée : rappelle `fait` quand elle l'est (pour redessiner un bouton). */
export function quandPicto(kind: string, style: string, fait: () => void): void {
  const ct = IMAGES[style]?.[IMAGE_DE[kind] ?? kind];
  for (const im of Object.values(ct ?? {})) if (!im.complete) im.addEventListener("load", fait, { once: true });
}
export type StylePictos = "verre" | "contour" | "3d";
export let stylePictos: StylePictos = "verre";
export function choisirStylePictos(s: StylePictos): void {
  stylePictos = s;
}

/** Dessine un picto centré en (x, y), demi-taille s, avec l'opacité générale alpha. */
let ageCitadelle = 1;
/** Âge actuel : le picto de la citadelle devient le château validé de cet âge (Thomas, 2026-12-17). */
export function fixerAgeCitadelle(n: number): void {
  ageCitadelle = Math.max(1, Math.min(5, n));
}
export function picto(g: Ctx, kind: string, x: number, y: number, s: number, alpha = ALPHA_REPOS, style?: string): void {
  if (kind === "citadelle" && IMAGES.couleur?.[`t_age${ageCitadelle}`]) {
    kind = `t_age${ageCitadelle}`;
    style = "couleur";
  }
  // un style sans ce picto retombe sur le style par défaut (C274 : roue en couleur)
  // C310 : un picto qui n'existe qu'en couleur (technos : brasero…) se dessine en couleur plutôt que de laisser un rond vide
  const ct = IMAGES[style ?? stylePictos]?.[IMAGE_DE[kind] ?? kind] ?? IMAGES[stylePictos]?.[IMAGE_DE[kind] ?? kind] ?? IMAGES.couleur[IMAGE_DE[kind] ?? kind];
  if (ct) {
    const d = s * 2.7;
    const im = d * (g.getTransform().a || 1) > 70 ? ct[128] : ct[64];
    if (im?.complete && im.naturalWidth) {
      // sans save/restore : c'était 85 % du temps d'une image (profil du 2026-12-16)
      const a0 = g.globalAlpha;
      g.globalAlpha = a0 * Math.min(1, alpha + 0.15);
      g.drawImage(im, x - d / 2, y - d / 2, d, d);
      g.globalAlpha = a0;
      return;
    }
  }
  const shape = SHAPES[kind] ?? EXTRA[kind];
  if (!shape) return;
  A = alpha;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.lineWidth = 0.07;
  g.lineJoin = "round";
  g.lineCap = "round";
  g.strokeStyle = trait();
  OPQ = false;
  shape(g);
  OPQ = false;
  g.restore();
}

/** Autres dessins (variantes, bâtiments) enregistrés par d'autres fichiers. */
const EXTRA: Record<string, Shape> = {};
export function ajouterPictos(m: Record<string, Shape>): void {
  Object.assign(EXTRA, m);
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

/** Adresse de l'image d'un picto de ressource (fiche de mission de la Campagne, fil CARTE). */
export function srcPicto(nom: string, style = "verre", taille = "64"): string {
  return IMAGES[style]?.[IMAGE_DE[nom] ?? nom]?.[taille]?.src ?? "";
}
