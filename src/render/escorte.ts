/** D432 : la charrette escortée sur la carte : son chemin en pointillés dorés, ses sacs au-dessus d'elle, un drapeau au bout. */
declare const __CHARRETTE__: string;

export interface EscorteDessinee {
  /** Chemin entier, et part déjà parcourue (0 à 1). */
  pts: [number, number][];
  part: number;
  sacs: number;
  sacsMax: number;
  roule: boolean;
  /** Entre deux charrettes, seul le chemin reste. */
  absente: boolean;
}

let im: HTMLImageElement | null = null;
function image(): HTMLImageElement | null {
  if (!im) { im = new Image(); im.src = __CHARRETTE__; }
  return im.complete && im.naturalWidth ? im : null;
}

/** Coupe le chemin à cette part : l'avant, l'après, et le sens de la marche. */
export function couperChemin(pts: [number, number][], part: number): { avant: [number, number][]; apres: [number, number][]; gauche: boolean } {
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let reste = L.reduce((a, b) => a + b, 0) * Math.min(1, Math.max(0, part));
  for (let i = 0; i < L.length; i++) {
    if (reste > L[i] && i < L.length - 1) { reste -= L[i]; continue; }
    const u = L[i] ? Math.min(1, reste / L[i]) : 0, a = pts[i], b = pts[i + 1];
    const c: [number, number] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    // le sens se lit un peu plus loin : un petit détour ne retourne pas la charrette
    const loin = pts[Math.min(pts.length - 1, i + 4)];
    return { avant: [...pts.slice(0, i + 1), c], apres: [c, ...pts.slice(i + 1)], gauche: loin[0] < c[0] - 4 };
  }
  return { avant: [], apres: pts, gauche: false };
}

function pointilles(g: CanvasRenderingContext2D, pts: [number, number][], px: number, alpha: number): void {
  if (pts.length < 2) return;
  const trace = (w: number, c: string): void => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.lineWidth = w * px;
    g.strokeStyle = c;
    g.stroke();
  };
  g.save();
  g.globalAlpha *= alpha;
  g.lineCap = g.lineJoin = "round";
  g.setLineDash([2 * px, 7 * px]);
  trace(5.4, "rgba(14,12,24,.55)");
  trace(3.4, "#ffe09a");
  g.restore();
}

export function dessinerEscorte(g: CanvasRenderingContext2D, E: EscorteDessinee, t: number, px: number): void {
  const { avant, apres, gauche } = couperChemin(E.pts, E.absente ? 0 : E.part);
  const [x, y] = apres[0], [fx, fy] = E.pts[E.pts.length - 1];
  g.save();
  pointilles(g, avant, px, 0.35);
  pointilles(g, apres, px, 1);
  // le bout de la route
  g.beginPath();
  g.arc(fx, fy, 9 * px, 0, Math.PI * 2);
  g.fillStyle = "rgba(14,12,24,.75)";
  g.fill();
  g.lineWidth = 2 * px;
  g.strokeStyle = g.fillStyle = "#ffe09a";
  g.stroke();
  g.beginPath();
  g.moveTo(fx - 3 * px, fy + 5 * px);
  g.lineTo(fx - 3 * px, fy - 5 * px);
  g.lineTo(fx + 4 * px, fy - 2 * px);
  g.lineTo(fx - 3 * px, fy + 1 * px);
  g.fill();
  g.stroke();
  const img = image();
  if (!E.absente && img) {
    const W = 44 * px, H = (W * img.naturalHeight) / img.naturalWidth;
    const saut = E.roule ? Math.abs(Math.sin(t * 7)) * 1.4 * px : 0;
    g.fillStyle = "rgba(0,0,0,.4)";
    g.beginPath();
    g.ellipse(x, y + 12 * px, 19 * px, 6 * px, 0, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.translate(x, y - saut);
    if (gauche) g.scale(-1, 1);
    g.drawImage(img, -W / 2, 14 * px - H, W, H);
    g.restore();
    // les sacs qui restent
    const by = y - 45 * px;
    g.beginPath();
    g.roundRect(x - 25 * px, by - 9 * px, 50 * px, 17 * px, 8 * px);
    g.fillStyle = "rgba(14,12,24,.85)";
    g.fill();
    g.lineWidth = px;
    g.strokeStyle = "#ffe09a";
    g.stroke();
    for (let k = 0; k < E.sacsMax; k++) {
      g.save();
      g.translate(x + (k - (E.sacsMax - 1) / 2) * 14 * px, by);
      g.scale(px, px);
      // un sac noué : le ventre, puis le col
      g.beginPath();
      g.ellipse(0, 1.5, 4.5, 4.5, 0, 0, Math.PI * 2);
      g.moveTo(-3, -6);
      g.lineTo(3, -6);
      g.lineTo(1.5, -3);
      g.lineTo(-1.5, -3);
      g.closePath();
      g.strokeStyle = g.fillStyle = "#d8b878";
      g.lineWidth = 1;
      if (k < E.sacs) g.fill();
      g.stroke();
      g.restore();
    }
  }
  g.restore();
}

/** Les charrettes rangées pour la nuit, en rond autour d'un feu (D441). */
export function dessinerCharrettes(g: CanvasRenderingContext2D, x: number, y: number, n: number, t: number, zoom: number): void {
  const img = image(), px = Math.min(1.3, Math.max(0.7, zoom));
  g.save();
  const r = (9 + Math.sin(t * 9) * 1.5) * px, feu = g.createRadialGradient(x, y, 1, x, y, r * 3.2);
  feu.addColorStop(0, "rgba(255,214,120,.95)"); feu.addColorStop(0.25, "rgba(255,140,50,.7)"); feu.addColorStop(1, "rgba(255,120,40,0)");
  g.fillStyle = feu;
  g.beginPath(); g.arc(x, y, r * 3.2, 0, Math.PI * 2); g.fill();
  if (img) for (let k = 0; k < n; k++) {
    const W = 34 * px, H = (W * img.naturalHeight) / img.naturalWidth, X = x + (k % 2 ? 27 : -27) * px, Y = y + (k < 2 ? -15 : 17) * px;
    g.save();
    g.translate(X, Y);
    if (k % 2) g.scale(-1, 1);
    g.drawImage(img, -W / 2, -H / 2, W, H);
    g.restore();
  }
  g.restore();
}
