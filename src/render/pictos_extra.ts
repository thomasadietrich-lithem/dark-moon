/**
 * Pictos des bâtiments (maisons, tour, citadelle, drapeau) et variantes des pictos de ressources (v0.0.10).
 * Variantes : pour chaque ressource, B, C et D à côté du picto actuel (A), à cocher par Thomas.
 */
import { ajouterPictos, anneau, blanc, buche, face, iso, opaque, pave, trait, type Ctx, type Shape, type V } from "./pictos";

function poly(g: Ctx, pts: V[], k: number): void {
  face(g, pts, k);
}
function ell(g: Ctx, x: number, y: number, rx: number, ry: number, k: number, rot = 0): void {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  g.fillStyle = blanc(k);
  g.fill();
  g.stroke();
}
function toit(g: Ctx, x: number, y: number, z: number, w: number, d: number, h: number): void {
  // toit à deux pans, faîtage selon x
  const a = iso(x, y, z), b = iso(x + w, y, z), c = iso(x + w, y + d, z), e = iso(x, y + d, z);
  const f1 = iso(x, y + d / 2, z + h), f2 = iso(x + w, y + d / 2, z + h);
  poly(g, [e, c, f2, f1], 0.9);
  poly(g, [b, c, f2], 0.5);
  void a;
}

const BATIMENTS: Record<string, Shape> = {
  // or (v0.0.12) : une pile de pièces et une pièce posée à côté
  or: (g) => {
    const piece = (x: number, y: number, z: number, k: number) => {
      const c = iso(x, y, z), h = 0.13, rx = 0.46 * 1.22, ry = 0.46 * 0.7;
      ell(g, c[0], c[1], rx, ry, k * 0.55);
      face(g, [[c[0] - rx, c[1] - h], [c[0] + rx, c[1] - h], [c[0] + rx, c[1]], [c[0] - rx, c[1]]], k * 0.6);
      ell(g, c[0], c[1] - h, rx, ry, k);
      ell(g, c[0], c[1] - h, rx * 0.62, ry * 0.62, k * 0.75);
    };
    piece(0.5, 0.45, -0.55, 0.9);
    for (let i = 0; i < 4; i++) piece(-0.25 + (i % 2) * 0.04, -0.2, -0.75 + i * 0.16, 0.95);
  },
  // population (v0.0.12) : deux silhouettes
  population: (g) => {
    const perso = (x: number, y: number, s: number, k: number) => {
      ell(g, x, y - 0.62 * s, 0.24 * s, 0.24 * s, k);
      g.beginPath();
      g.moveTo(x - 0.42 * s, y + 0.55 * s);
      g.quadraticCurveTo(x - 0.44 * s, y - 0.3 * s, x, y - 0.32 * s);
      g.quadraticCurveTo(x + 0.44 * s, y - 0.3 * s, x + 0.42 * s, y + 0.55 * s);
      g.closePath();
      g.fillStyle = blanc(k);
      g.fill();
      g.stroke();
    };
    perso(0.32, -0.05, 0.85, 0.6);
    perso(-0.22, 0.12, 1, 0.95);
  },
  maison: (g) => {
    pave(g, -0.6, -0.45, -0.55, 1.1, 0.8, 0.55);
    toit(g, -0.68, -0.53, 0.0, 1.26, 0.96, 0.5);
    const p = iso(-0.15, 0.35, -0.55);
    poly(g, [p, iso(0.15, 0.35, -0.55), iso(0.15, 0.35, -0.2), iso(-0.15, 0.35, -0.2)], 0.3);
  },
  tour: (g) => {
    pave(g, -0.35, -0.35, -0.75, 0.7, 0.7, 1.25);
    for (const [x, y] of [[-0.35, 0.21], [-0.07, 0.21], [0.21, 0.21], [0.21, -0.07], [0.21, -0.35]] as const) pave(g, x, y, 0.5, 0.14, 0.14, 0.18, 0.95, 0.7, 0.5);
    poly(g, [iso(-0.05, 0.35, 0.05), iso(0.05, 0.35, 0.05), iso(0.05, 0.35, 0.3), iso(-0.05, 0.35, 0.3)], 0.25);
  },
  citadelle: (g) => {
    g.save();
    g.scale(0.9, 0.9);
    pave(g, -0.9, -0.9, -0.6, 1.8, 1.8, 0.35, 0.8, 0.6, 0.4);
    pave(g, -0.35, -0.35, -0.25, 0.7, 0.7, 0.95);
    for (const [x, y] of [[-0.9, -0.9], [0.62, -0.9], [-0.9, 0.62], [0.62, 0.62]] as const) pave(g, x, y, -0.6, 0.28, 0.28, 0.65, 0.95, 0.7, 0.5);
    g.beginPath();
    g.moveTo(...iso(0, 0, 0.7)); g.lineTo(...iso(0, 0, 1.15));
    g.stroke();
    poly(g, [iso(0, 0, 1.15), iso(0.35, 0, 1.05), iso(0, 0, 0.95)], 1);
    g.restore();
  },
  // troupes (Thomas, 2026-12-16 : « un pictogramme avec 2 épées croisées ») : lames, gardes et pommeaux
  epees: (g) => {
    for (const s of [1, -1]) {
      g.save();
      g.rotate(s * Math.PI / 4);
      // lame
      g.beginPath();
      g.moveTo(0, -1.05);
      g.lineTo(0.11, -0.85);
      g.lineTo(0.11, 0.38);
      g.lineTo(-0.11, 0.38);
      g.lineTo(-0.11, -0.85);
      g.closePath();
      g.fillStyle = blanc(0.95);
      g.fill();
      g.lineWidth = 0.06;
      g.strokeStyle = trait();
      g.stroke();
      g.beginPath();
      g.moveTo(0, -0.85);
      g.lineTo(0, 0.34);
      g.lineWidth = 0.03;
      g.stroke();
      // garde, poignée, pommeau
      g.beginPath();
      g.roundRect(-0.36, 0.38, 0.72, 0.12, 0.05);
      g.fillStyle = blanc(0.8);
      g.fill();
      g.lineWidth = 0.05;
      g.stroke();
      g.beginPath();
      g.rect(-0.06, 0.5, 0.12, 0.34);
      g.fillStyle = blanc(0.6);
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(0, 0.92, 0.1, 0, Math.PI * 2);
      g.fillStyle = blanc(0.9);
      g.fill();
      g.stroke();
      g.restore();
    }
  },
  // prospection (Thomas, 2026-12-16) : une loupe
  // longue-vue de l'éclaireur (C137, 2026-12-18) : trois tubes qui s'emboîtent, en diagonale
  longuevue: (g) => {
    g.save();
    g.rotate(-Math.PI / 4);
    const tubes: [number, number, number][] = [[-0.85, -0.35, 0.16], [-0.38, 0.2, 0.22], [0.17, 0.85, 0.3]];
    for (const [x0, x1, h] of tubes) {
      g.beginPath();
      g.rect(x0, -h, x1 - x0, 2 * h);
      g.fillStyle = blanc(0.45);
      g.fill();
      g.strokeStyle = trait();
      g.lineWidth = 0.26;
      g.stroke();
      g.strokeStyle = blanc(1);
      g.lineWidth = 0.12;
      g.stroke();
    }
    g.restore();
  },
  loupe: (g) => {
    // manche puis verre cerclé, en blanc pour se lire sur fond sombre
    g.lineCap = "round";
    g.strokeStyle = trait();
    g.lineWidth = 0.42;
    g.beginPath();
    g.moveTo(0.22, 0.22);
    g.lineTo(0.72, 0.72);
    g.stroke();
    g.strokeStyle = blanc(1);
    g.lineWidth = 0.26;
    g.stroke();
    g.beginPath();
    g.arc(-0.15, -0.15, 0.52, 0, Math.PI * 2);
    g.fillStyle = blanc(0.45);
    g.fill();
    g.strokeStyle = trait();
    g.lineWidth = 0.3;
    g.stroke();
    g.strokeStyle = blanc(1);
    g.lineWidth = 0.17;
    g.stroke();
    g.lineWidth = 0.08;
    g.beginPath();
    g.arc(-0.15, -0.15, 0.32, Math.PI * 1.05, Math.PI * 1.5);
    g.stroke();
  },
  // stockage (Thomas, 2026-12-16) : une caisse en bois, planches et traverse en diagonale
  caisse: (g) => {
    pave(g, -0.6, -0.6, -0.5, 1.2, 1.2, 0.95);
    g.lineWidth = 0.06;
    g.strokeStyle = trait();
    g.beginPath();
    for (const y of [-0.2, 0.2]) {
      g.moveTo(...iso(-0.6, y, 0.45));
      g.lineTo(...iso(0.6, y, 0.45));
    }
    g.moveTo(...iso(-0.5, 0.6, -0.4));
    g.lineTo(...iso(0.5, 0.6, 0.35));
    g.moveTo(...iso(0.6, -0.5, -0.4));
    g.lineTo(...iso(0.6, 0.5, 0.35));
    g.stroke();
  },
  drapeau: (g) => {
    g.lineWidth = 0.1;
    g.beginPath();
    g.moveTo(-0.45, 0.9); g.lineTo(-0.45, -0.9);
    g.strokeStyle = blanc(1);
    g.stroke();
    g.lineWidth = 0.07;
    g.strokeStyle = trait();
    g.beginPath();
    g.moveTo(-0.45, -0.85);
    g.quadraticCurveTo(0.1, -1.0, 0.75, -0.7);
    g.quadraticCurveTo(0.45, -0.45, 0.8, -0.15);
    g.quadraticCurveTo(0.1, -0.35, -0.45, -0.2);
    g.closePath();
    g.fillStyle = blanc(0.9);
    g.fill();
    g.stroke();
    ell(g, -0.45, 0.88, 0.35, 0.1, 0.4);
  },
};

const VAR: Record<string, Shape> = {
  // ---- nourriture
  "nourriture:B": (g) => { // miche de pain
    ell(g, 0, 0.15, 0.85, 0.55, 0.95);
    g.beginPath();
    for (const x of [-0.4, 0, 0.4]) { g.moveTo(x - 0.15, -0.15); g.quadraticCurveTo(x, 0.0, x + 0.2, 0.25); }
    g.stroke();
    g.beginPath();
    g.ellipse(0, 0.35, 0.85, 0.35, 0, 0.1, Math.PI - 0.1);
    g.strokeStyle = blanc(0.5);
    g.stroke();
    g.strokeStyle = trait();
  },
  "nourriture:C": (g) => { // sac de grain ouvert
    g.beginPath();
    g.moveTo(-0.55, -0.3); g.quadraticCurveTo(-0.85, 0.4, -0.55, 0.85); g.lineTo(0.55, 0.85); g.quadraticCurveTo(0.85, 0.4, 0.55, -0.3); g.closePath();
    g.fillStyle = blanc(0.75); g.fill(); g.stroke();
    ell(g, 0, -0.32, 0.56, 0.2, 0.35);
    for (const [x, y] of [[-0.2, -0.38], [0.05, -0.45], [0.25, -0.33], [0, -0.3]] as const) ell(g, x, y, 0.08, 0.05, 1);
  },
  "nourriture:D": (g) => { // meule de foin
    g.beginPath();
    g.moveTo(-0.9, 0.7); g.quadraticCurveTo(-0.85, -0.85, 0, -0.85); g.quadraticCurveTo(0.85, -0.85, 0.9, 0.7); g.closePath();
    const gr = g.createLinearGradient(-0.9, 0, 0.9, 0); gr.addColorStop(0, blanc(1)); gr.addColorStop(1, blanc(0.5));
    g.fillStyle = gr; g.fill(); g.stroke();
    g.beginPath();
    for (const y of [-0.3, 0.15, 0.5]) { g.moveTo(-0.8, y + 0.1); g.quadraticCurveTo(0, y - 0.12, 0.8, y + 0.1); }
    g.stroke();
  },
  // ---- élevage
  "elevage:B": (g) => { // tête de vache de face
    ell(g, 0, 0, 0.55, 0.65, 0.95);
    ell(g, 0, 0.42, 0.42, 0.28, 0.6);
    ell(g, -0.15, 0.42, 0.06, 0.08, 0.1); ell(g, 0.15, 0.42, 0.06, 0.08, 0.1);
    ell(g, -0.62, -0.25, 0.22, 0.11, 0.8, -0.3); ell(g, 0.62, -0.25, 0.22, 0.11, 0.8, 0.3);
    g.beginPath(); g.moveTo(-0.35, -0.55); g.quadraticCurveTo(-0.7, -0.6, -0.75, -0.95); g.moveTo(0.35, -0.55); g.quadraticCurveTo(0.7, -0.6, 0.75, -0.95);
    g.lineWidth = 0.1; g.strokeStyle = blanc(1); g.stroke(); g.lineWidth = 0.07; g.strokeStyle = trait();
    g.fillStyle = trait(); g.beginPath(); g.arc(-0.2, -0.1, 0.07, 0, 7); g.arc(0.2, -0.1, 0.07, 0, 7); g.fill();
  },
  "elevage:C": (g) => { // mouton
    for (const [x, y] of [[-0.45, 0.4], [0.35, 0.4]] as const) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 0.45); g.stroke(); }
    for (const [x, y, r] of [[-0.45, 0, 0.35], [0, -0.15, 0.4], [0.4, 0.0, 0.35], [-0.15, 0.25, 0.35], [0.25, 0.25, 0.35]] as const) ell(g, x, y, r, r * 0.9, 0.9);
    ell(g, 0.75, -0.25, 0.22, 0.28, 0.45);
  },
  "elevage:D": (g) => { // cloche à vache et collier
    g.beginPath(); g.ellipse(0, -0.55, 0.6, 0.3, 0, Math.PI, 0); g.lineWidth = 0.12; g.strokeStyle = blanc(0.8); g.stroke(); g.lineWidth = 0.07; g.strokeStyle = trait();
    g.beginPath(); g.moveTo(-0.3, -0.5); g.lineTo(-0.5, 0.65); g.quadraticCurveTo(0, 0.85, 0.5, 0.65); g.lineTo(0.3, -0.5); g.closePath();
    const gr = g.createLinearGradient(-0.5, 0, 0.5, 0); gr.addColorStop(0, blanc(1)); gr.addColorStop(1, blanc(0.45));
    g.fillStyle = gr; g.fill(); g.stroke();
    ell(g, 0, 0.72, 0.12, 0.1, 0.3);
  },
  // ---- pêche
  "peche:B": (g) => { // poisson seul, gros
    g.save(); g.rotate(-0.2);
    g.beginPath(); g.moveTo(-0.95, 0); g.quadraticCurveTo(-0.3, -0.7, 0.45, -0.08); g.lineTo(0.95, -0.55); g.lineTo(0.8, 0); g.lineTo(0.95, 0.55); g.lineTo(0.45, 0.08); g.quadraticCurveTo(-0.3, 0.7, -0.95, 0); g.closePath();
    const gr = g.createLinearGradient(0, -0.5, 0, 0.5); gr.addColorStop(0, blanc(1)); gr.addColorStop(1, blanc(0.45));
    g.fillStyle = gr; g.fill(); g.stroke();
    g.beginPath(); for (const x of [-0.2, 0.05, 0.3]) { g.moveTo(x, -0.25); g.quadraticCurveTo(x + 0.1, 0, x, 0.25); } g.stroke();
    g.fillStyle = trait(); g.beginPath(); g.arc(-0.65, -0.08, 0.07, 0, 7); g.fill();
    g.restore();
  },
  "peche:C": (g) => { // barque
    const P = (x: number, y: number, z: number) => iso(x, y, z);
    poly(g, [P(-0.95, 0, 0), P(-0.5, 0.4, -0.3), P(0.6, 0.4, -0.3), P(0.95, 0, 0)], 0.75);
    poly(g, [P(0.95, 0, 0), P(0.6, 0.4, -0.3), P(0.6, 0.4, 0), P(0.95, 0, 0)], 0.5);
    poly(g, [P(-0.95, 0, 0), P(-0.5, -0.4, 0), P(0.6, -0.4, 0), P(0.95, 0, 0), P(0.6, 0.4, 0), P(-0.5, 0.4, 0)], 0.35);
    g.beginPath(); g.moveTo(...P(-0.2, -0.6, 0.1)); g.lineTo(...P(0.3, 0.7, 0.1)); g.lineWidth = 0.09; g.strokeStyle = blanc(1); g.stroke(); g.lineWidth = 0.07; g.strokeStyle = trait();
  },
  "peche:D": (g) => { // canne et poisson accroché
    g.beginPath(); g.moveTo(-0.9, 0.9); g.quadraticCurveTo(-0.2, -0.6, 0.6, -0.9); g.lineWidth = 0.09; g.strokeStyle = blanc(1); g.stroke();
    g.lineWidth = 0.04; g.beginPath(); g.moveTo(0.6, -0.9); g.lineTo(0.6, -0.1); g.strokeStyle = blanc(0.7); g.stroke(); g.lineWidth = 0.07; g.strokeStyle = trait();
    g.save(); g.translate(0.6, 0.35); g.rotate(Math.PI / 2); g.scale(0.5, 0.5);
    g.beginPath(); g.moveTo(-0.95, 0); g.quadraticCurveTo(-0.3, -0.7, 0.45, -0.08); g.lineTo(0.95, -0.55); g.lineTo(0.8, 0); g.lineTo(0.95, 0.55); g.lineTo(0.45, 0.08); g.quadraticCurveTo(-0.3, 0.7, -0.95, 0); g.closePath();
    g.fillStyle = blanc(0.95); g.fill(); g.lineWidth = 0.12; g.stroke();
    g.restore();
  },
  // ---- bois
  "bois:B": (g) => { // hache plantée dans un billot
    g.save(); g.scale(0.9, 0.9);
    buche(g, 0, 0, 0.5, -0.2, 0.2);
    g.restore();
    const c = iso(0.18, 0, 0.45);
    g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[0] - 0.55, c[1] - 0.75); g.lineWidth = 0.1; g.strokeStyle = blanc(0.9); g.stroke(); g.lineWidth = 0.07; g.strokeStyle = trait();
    poly(g, [[c[0] - 0.05, c[1] + 0.05], [c[0] + 0.35, c[1] - 0.2], [c[0] + 0.3, c[1] - 0.45], [c[0] - 0.12, c[1] - 0.2]], 1);
  },
  "bois:C": (g) => { // sapin
    for (const [y, w, k] of [[0.45, 0.8, 0.55], [0.05, 0.62, 0.75], [-0.35, 0.45, 0.95]] as const) {
      poly(g, [[0, y - 0.6], [-w, y + 0.15], [0, y + 0.05]], k);
      poly(g, [[0, y - 0.6], [w, y + 0.15], [0, y + 0.05]], k * 0.6);
    }
    poly(g, [[-0.1, 0.55], [0.1, 0.55], [0.1, 0.9], [-0.1, 0.9]], 0.5);
  },
  "bois:D": (g) => { // planches empilées
    for (let i = 0; i < 3; i++) pave(g, -0.9, -0.45 + i * 0.02, -0.45 + i * 0.22, 1.7, 0.42, 0.18);
    for (let i = 0; i < 2; i++) pave(g, -0.9, 0.02 + i * 0.02, -0.45 + i * 0.22, 1.7, 0.42, 0.18);
  },
  // ---- argile
  "argile:B": (g) => { // jarre
    opaque(true);
    g.beginPath(); g.moveTo(-0.25, -0.75); g.quadraticCurveTo(-0.3, -0.5, -0.6, -0.2); g.quadraticCurveTo(-0.85, 0.4, -0.3, 0.85); g.lineTo(0.3, 0.85); g.quadraticCurveTo(0.85, 0.4, 0.6, -0.2); g.quadraticCurveTo(0.3, -0.5, 0.25, -0.75); g.closePath();
    const gr = g.createLinearGradient(-0.7, 0, 0.7, 0); gr.addColorStop(0, blanc(1)); gr.addColorStop(1, blanc(0.45));
    g.fillStyle = gr; g.fill(); g.stroke();
    ell(g, 0, -0.78, 0.32, 0.1, 0.6);
    g.beginPath(); g.moveTo(-0.65, 0.05); g.quadraticCurveTo(0, 0.2, 0.65, 0.05); g.stroke();
  },
  "argile:C": (g) => { // palette de briques
    opaque(true);
    g.save(); g.scale(0.75, 0.75);
    pave(g, -1.0, -0.7, -0.75, 2.0, 1.4, 0.12, 0.6, 0.45, 0.3);
    for (let z = 0; z < 3; z++) for (let i = 0; i < 2; i++) pave(g, -0.95 + (z % 2) * 0.1, -0.65 + i * 0.66, -0.63 + z * 0.36, 1.8, 0.62, 0.34);
    g.restore();
  },
  "argile:D": (g) => { // motte d'argile et pelle
    opaque(true);
    g.beginPath(); g.moveTo(-0.95, 0.75); g.quadraticCurveTo(-0.8, -0.1, -0.2, -0.15); g.quadraticCurveTo(0.5, -0.3, 0.8, 0.75); g.closePath();
    const gr = g.createLinearGradient(-0.9, 0, 0.8, 0); gr.addColorStop(0, blanc(1)); gr.addColorStop(1, blanc(0.45));
    g.fillStyle = gr; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0.1, 0.1); g.lineTo(0.7, -0.85); g.lineWidth = 0.1; g.strokeStyle = blanc(1); g.stroke(); g.lineWidth = 0.07; g.strokeStyle = trait();
    poly(g, [[-0.05, 0.05], [0.25, 0.25], [0.15, 0.55], [-0.2, 0.35]], 0.85);
  },
  // ---- pierre
  "pierre:B": (g) => { // cairn
    ell(g, 0, 0.55, 0.85, 0.32, 0.6);
    ell(g, 0.05, 0.05, 0.62, 0.27, 0.75);
    ell(g, -0.05, -0.38, 0.42, 0.22, 0.9);
    ell(g, 0, -0.72, 0.24, 0.14, 1);
  },
  "pierre:C": (g) => { // rocher brut à facettes
    poly(g, [[-0.85, 0.5], [-0.6, -0.35], [-0.05, -0.75], [0.1, 0.1], [-0.2, 0.75]], 1);
    poly(g, [[-0.05, -0.75], [0.6, -0.45], [0.9, 0.3], [0.1, 0.1]], 0.65);
    poly(g, [[0.1, 0.1], [0.9, 0.3], [0.55, 0.8], [-0.2, 0.75]], 0.4);
  },
  "pierre:D": (g) => { // colonne
    pave(g, -0.55, -0.55, -0.85, 1.1, 1.1, 0.22);
    g.save();
    const r = 0.36;
    const top = iso(0, 0, 0.6), bot = iso(0, 0, -0.63);
    poly(g, [[bot[0] - r * 0.95, bot[1]], [top[0] - r * 0.95, top[1]], [top[0] + r * 0.95, top[1]], [bot[0] + r * 0.95, bot[1]]], 0.7);
    g.beginPath(); for (const dx of [-0.45, 0, 0.45]) { g.moveTo(bot[0] + dx * r * 2, bot[1]); g.lineTo(top[0] + dx * r * 2, top[1]); } g.stroke();
    g.restore();
    pave(g, -0.5, -0.5, 0.6, 1.0, 1.0, 0.2);
  },
  // ---- fer
  "fer:B": (g) => { // lingots empilés
    const lingot = (x: number, y: number, z: number) => {
      const b = (u: number, v: number) => iso(x + u, y + v, z), t = (u: number, v: number) => iso(x + u, y + v, z + 0.28);
      poly(g, [t(0.12, 0.08), t(0.88, 0.08), t(0.88, 0.34), t(0.12, 0.34)], 0.95);
      poly(g, [b(0, 0.42), b(1, 0.42), t(0.88, 0.34), t(0.12, 0.34)], 0.68);
      poly(g, [b(1, 0), b(1, 0.42), t(0.88, 0.34), t(0.88, 0.08)], 0.45);
    };
    lingot(-0.95, -0.45, -0.5); lingot(-0.95, 0.05, -0.5); lingot(0.1, -0.45, -0.5); lingot(0.1, 0.05, -0.5);
    lingot(-0.45, -0.2, -0.22); lingot(-0.45, 0.25, -0.22);
  },
  "fer:C": (g) => { // pioche
    g.beginPath(); g.moveTo(-0.7, 0.85); g.lineTo(0.35, -0.45); g.lineWidth = 0.14; g.strokeStyle = blanc(0.75); g.stroke(); g.lineWidth = 0.07; g.strokeStyle = trait();
    g.beginPath(); g.moveTo(-0.55, -0.85); g.quadraticCurveTo(0.2, -0.75, 0.45, -0.5); g.quadraticCurveTo(0.75, -0.25, 0.85, 0.45); g.lineTo(0.65, -0.2); g.quadraticCurveTo(0.35, -0.55, -0.55, -0.85);
    g.fillStyle = blanc(1); g.fill(); g.stroke();
  },
  "fer:D": (g) => { // enclume
    poly(g, [[-0.95, -0.35], [0.65, -0.35], [0.85, -0.1], [-0.4, -0.05], [-0.75, -0.2]], 1);
    poly(g, [[-0.4, -0.05], [0.85, -0.1], [0.85, 0.05], [-0.4, 0.1]], 0.55);
    poly(g, [[-0.15, 0.1], [0.45, 0.05], [0.35, 0.55], [-0.05, 0.55]], 0.7);
    poly(g, [[-0.45, 0.55], [0.75, 0.55], [0.85, 0.85], [-0.55, 0.85]], 0.85);
  },
};

ajouterPictos({ ...BATIMENTS, ...VAR });
void anneau;
