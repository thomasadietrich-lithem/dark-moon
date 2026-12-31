/**
 * Passage d'âge (Thomas, 2026-12-31 13 h 56 ; « Passage âge Ok », 15 h 41).
 * D384 : bulle en forme de lune au-dessus de la citadelle, chiffre romain au milieu, sans couronne (emblème des Aristocrates).
 * D385 : une fois l'âge passé, le chiffre part de la citadelle et rejoint la grande lune, en haut à gauche.
 */
const borne = (x: number) => Math.max(0, Math.min(1, x));
const doux = (x: number) => { const t = borne(x); return t * t * (3 - 2 * t); };
const entre = (a: number, b: number, k: number) => a + (b - a) * k;
/** Dispersion des étincelles : toujours la même, sans hasard. */
const semis = (i: number) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };

function dore(g: CanvasRenderingContext2D, haut: number, bas: number): CanvasGradient {
  const d = g.createLinearGradient(0, haut, 0, bas);
  d.addColorStop(0, "#ffeeb4");
  d.addColorStop(0.5, "#e2b552");
  d.addColorStop(1, "#a87424");
  return d;
}

export const RAYON_BULLE = 26;

/** D384 : la bulle, centrée en x, y ; `k` = taille (elle grandit en arrivant). */
export function bulleAge(g: CanvasRenderingContext2D, x: number, y: number, chiffre: string, t: number, k = 1): void {
  const R = RAYON_BULLE;
  g.save();
  g.translate(x, y + 2.5 * Math.sin(t * 1.4));
  g.scale(k, k);
  const h = g.createRadialGradient(0, 0, R * 0.8, 0, 0, R * 2);
  h.addColorStop(0, `rgba(255,240,200,${0.52 + 0.1 * Math.sin(t * 1.8)})`);
  h.addColorStop(1, "rgba(255,240,200,0)");
  g.fillStyle = h;
  g.beginPath();
  g.arc(0, 0, R * 2, 0, Math.PI * 2);
  g.fill();
  g.shadowColor = "rgba(0,0,0,.6)";
  g.shadowBlur = 6;
  g.beginPath();
  g.moveTo(-7, R - 3);
  g.lineTo(0, R + 9);
  g.lineTo(7, R - 3);
  g.closePath();
  g.fillStyle = "#c99a3c";
  g.fill();
  g.beginPath();
  g.arc(0, 0, R, 0, Math.PI * 2);
  g.fillStyle = dore(g, -R, R);
  g.fill();
  g.shadowBlur = 0;
  const m = g.createRadialGradient(-7, -8, 3, 0, 0, R - 3);
  m.addColorStop(0, "#fffbe9");
  m.addColorStop(0.7, "#efe5c6");
  m.addColorStop(1, "#cbbd97");
  g.beginPath();
  g.arc(0, 0, R - 3.5, 0, Math.PI * 2);
  g.fillStyle = m;
  g.fill();
  g.fillStyle = "rgba(120,100,80,.17)";
  for (const [a, b, r] of [[-12, -6, 5], [11, 9, 6], [9, -13, 3.5], [-7, 14, 4], [15, -3, 2.5]]) {
    g.beginPath();
    g.arc(a, b, r, 0, Math.PI * 2);
    g.fill();
  }
  g.font = `bold ${chiffre.length > 2 ? 22 : 27}px Georgia, serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "rgba(255,255,255,.7)";
  g.fillText(chiffre, 0, 2.3);
  g.fillStyle = "#241b3a";
  g.fillText(chiffre, 0, 1);
  g.restore();
}

/** Le chiffre doré et son halo, peints une seule fois : seule la taille change ensuite. */
export const COTE_SIGNE = 150, TAILLE_SIGNE = 56;
export function peindreSigne(chiffre: string, dpr: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = COTE_SIGNE * dpr;
  const g = c.getContext("2d")!, m = COTE_SIGNE / 2, px = TAILLE_SIGNE;
  g.scale(dpr, dpr);
  g.font = `bold ${px}px Georgia, serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.shadowColor = "rgba(255,205,100,.95)";
  g.shadowBlur = 22 * dpr;
  g.lineWidth = px * 0.11;
  g.strokeStyle = "#4a2d08";
  g.strokeText(chiffre, m, m);
  g.shadowBlur = 0;
  g.translate(m, m);
  g.fillStyle = dore(g, -px * 0.4, px * 0.4);
  g.fillText(chiffre, 0, 0);
  return c;
}

/** Temps de l'envol, en secondes : le chiffre se lève, traverse l'écran, puis la lune brille. */
export const ENVOL = { lever: 1.15, vol: 1.35, eclat: 1.2 };

/** D385 : une image de l'envol, de la citadelle (x0, y0) à la lune (x1, y1, rayon r) ; `t` en secondes. */
export function dessinerEnvol(g: CanvasRenderingContext2D, signe: HTMLCanvasElement, x0: number, y0: number, x1: number, y1: number, r: number, t: number): void {
  const poser = (x: number, y: number, px: number) => { const s = (COTE_SIGNE * px) / TAILLE_SIGNE; if (s > 0) g.drawImage(signe, x - s / 2, y - s / 2, s, s); };
  if (t < ENVOL.lever) {
    const k = t / ENVOL.lever;
    for (let i = 0; i < 2; i++) {
      const q = borne((t - 0.1 - 0.25 * i) / 0.9);
      if (q <= 0 || q >= 1) continue;
      g.strokeStyle = `rgba(255,220,130,${0.8 * (1 - q)})`;
      g.lineWidth = 3 * (1 - q) + 0.5;
      g.beginPath();
      g.ellipse(x0, y0 + 50, q * 95, q * 48, 0, 0, Math.PI * 2);
      g.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const q = borne((t - semis(i) * 0.5) / 0.8), a = semis(i + 7) * Math.PI * 2;
      if (q <= 0 || q >= 1) continue;
      g.fillStyle = `rgba(255,226,150,${1 - q})`;
      g.beginPath();
      g.arc(x0 + Math.cos(a) * q * 60, y0 + Math.sin(a) * q * 44 - q * 12, 1.8, 0, Math.PI * 2);
      g.fill();
    }
    poser(x0, entre(y0 + 26, y0 - 14, doux(k * 1.5)), 52 * (k < 0.45 ? doux(k / 0.45) * 1.12 : entre(1.12, 1, doux((k - 0.45) / 0.3))));
    return;
  }
  const chemin = (k: number): [number, number] => {
    const cx = entre(x0, x1, 0.35), cy = Math.min(y0, y1) - 10, a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k;
    return [a * x0 + b * cx + c * x1, a * (y0 - 14) + b * cy + c * y1];
  };
  const q = (t - ENVOL.lever) / ENVOL.vol;
  for (let i = 0; i < 26 && q < 1.35; i++) {
    const u = q - 0.012 * i, o = 1 - i / 26;
    if (u < 0 || u > 1) continue;
    const [px, py] = chemin(doux(u));
    const d = g.createRadialGradient(px, py, 0, px, py, 9 * o + 2);
    d.addColorStop(0, `rgba(255,232,160,${0.5 * o})`);
    d.addColorStop(1, "rgba(255,190,80,0)");
    g.fillStyle = d;
    g.fillRect(px - 12, py - 12, 24, 24);
  }
  if (q < 1) {
    const k = doux(q), [px, py] = chemin(k);
    poser(px, py, entre(52, r * 0.9, k));
    return;
  }
  const s = t - ENVOL.lever - ENVOL.vol, o = 1 - doux(s / 1.1), R = r * 2.7, e = borne(s / 0.8);
  const d = g.createRadialGradient(x1, y1, r * 0.25, x1, y1, R);
  d.addColorStop(0, `rgba(255,244,205,${0.95 * o})`);
  d.addColorStop(1, "rgba(255,214,120,0)");
  g.fillStyle = d;
  g.fillRect(x1 - R, y1 - R, 2 * R, 2 * R);
  g.strokeStyle = `rgba(255,230,150,${0.9 * (1 - e)})`;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(x1, y1, r + e * 26, 0, Math.PI * 2);
  g.stroke();
}
