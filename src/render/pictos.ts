/**
 * Pictos des ressources (v0.0.5, redessinés) : silhouettes pleines, d'une seule couleur claire, avec une ombre
 * douce pour rester lisibles sur tous les sols. Dessinés en unités de -1 à 1, puis agrandis (s = demi-taille).
 * Sélection : le même picto, plus grand, dans un cercle, sans changer de couleur.
 */
export const PICTO_COULEUR = "rgba(242,236,220,0.95)";

type Shape = (g: CanvasRenderingContext2D) => void;

function ell(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot: number): void {
  g.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx);
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

const SHAPES: Record<string, Shape> = {
  // épi de blé : tige et grains en chevrons
  nourriture: (g) => {
    g.rect(-0.06, -0.2, 0.12, 1.15);
    for (let k = 0; k < 3; k++) {
      const y = 0.35 - k * 0.38;
      ell(g, -0.24, y, 0.27, 0.13, -0.9);
      ell(g, 0.24, y, 0.27, 0.13, 0.9 + Math.PI);
    }
    ell(g, 0, -0.85, 0.13, 0.26, 0);
  },
  // poisson : corps en fuseau, queue, œil évidé
  peche: (g) => {
    g.moveTo(-0.95, 0);
    g.quadraticCurveTo(-0.35, -0.62, 0.45, -0.08);
    g.lineTo(0.95, -0.5);
    g.lineTo(0.82, 0);
    g.lineTo(0.95, 0.5);
    g.lineTo(0.45, 0.08);
    g.quadraticCurveTo(-0.35, 0.62, -0.95, 0);
    g.closePath();
    g.moveTo(-0.5, -0.08);
    g.arc(-0.58, -0.08, 0.08, 0, Math.PI * 2, true);
  },
  // bûches empilées : trois rondins vus de face
  bois: (g) => {
    for (const [x, y] of [[-0.45, 0.4], [0.45, 0.4], [0, -0.35]] as const) {
      g.moveTo(x + 0.42, y);
      g.arc(x, y, 0.42, 0, Math.PI * 2);
      g.moveTo(x + 0.17, y);
      g.arc(x, y, 0.17, 0, Math.PI * 2, true);
    }
  },
  // briques : appareil de trois briques
  argile: (g) => {
    g.rect(-0.95, 0.05, 0.9, 0.5);
    g.rect(0.05, 0.05, 0.9, 0.5);
    g.rect(-0.45, -0.55, 0.9, 0.5);
  },
  // bloc de pierre taillé (trois faces, nuancées par la transparence)
  pierre: (g) => {
    g.moveTo(-0.85, -0.3);
    g.lineTo(0, -0.75);
    g.lineTo(0.85, -0.3);
    g.lineTo(0, 0.15);
    g.closePath();
    g.moveTo(-0.85, -0.18);
    g.lineTo(-0.06, 0.27);
    g.lineTo(-0.06, 0.95);
    g.lineTo(-0.85, 0.5);
    g.closePath();
    g.moveTo(0.85, -0.18);
    g.lineTo(0.06, 0.27);
    g.lineTo(0.06, 0.95);
    g.lineTo(0.85, 0.5);
    g.closePath();
  },
  // lingot de fer
  fer: (g) => {
    g.moveTo(-0.95, 0.55);
    g.lineTo(-0.6, -0.15);
    g.lineTo(0.6, -0.15);
    g.lineTo(0.95, 0.55);
    g.closePath();
    g.moveTo(-0.5, -0.3);
    g.lineTo(-0.3, -0.7);
    g.lineTo(0.3, -0.7);
    g.lineTo(0.5, -0.3);
    g.closePath();
  },
};

/** Dessine un picto centré en (x, y), demi-taille s, couleur unie. */
export function picto(g: CanvasRenderingContext2D, kind: string, x: number, y: number, s: number, color = PICTO_COULEUR): void {
  const shape = SHAPES[kind];
  if (!shape) return;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  // v0.0.6 : plus d'ombre ronde autour (« retire les cercles noirs ») ; un liseré très fin garde la lisibilité sur la neige
  g.beginPath();
  shape(g);
  g.lineWidth = 0.09;
  g.lineJoin = "round";
  g.strokeStyle = "rgba(20,16,30,0.45)";
  g.stroke();
  g.fillStyle = color;
  g.fill("evenodd");
  g.restore();
}

/** Picto agrandi dans un cercle, de la même couleur (sélection). */
export function pictoCercle(g: CanvasRenderingContext2D, kind: string | null, x: number, y: number, r: number, px: number): void {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = "rgba(242,236,220,0.14)";
  g.fill();
  g.lineWidth = 1.6 * px;
  g.strokeStyle = PICTO_COULEUR;
  g.stroke();
  if (kind) picto(g, kind, x, y, r * 0.58);
}
