/**
 * D447 : la route d'une histoire, en pavés gris (style A choisi par Thomas le 2027-01-01).
 * Tracé : plus court chemin sur une grille de 4 unités, dans les régions de la route (les autres coûtent cher), jamais
 * sur l'eau sauf sur un pont ; puis lissé, le passage du pont restant droit.
 * Dessin : les arbres passent devant (houppiers effacés de la route), mais une trouée laisse voir la chaussée en forêt.
 */
import { ROUTE_PIERRE } from "../data/routes_recit";

type Pt = [number, number];
const G = 4;

/** Trajet de la route, région par région. ids : id + 1 par pixel ; eau : 1 = eau. */
export function tracerRouteRecit(regions: number[], ids: Uint8Array, eau: Uint8Array | undefined, ponts: Pt[], MW: number, MH: number, centre: (id: number) => Pt, passages?: Pt[]): Pt[] {
  if (passages && passages.length >= 2) return courbe(passages);
  const GW = Math.floor(MW / G), GH = Math.floor(MH / G), N = GW * GH;
  const dans = new Set(regions.map((r) => r + 1));
  const cout = new Float32Array(N);
  for (let y = 0; y < GH; y++) {
    for (let x = 0; x < GW; x++) {
      const i = (y * G + 2) * MW + x * G + 2;
      const id = ids[i];
      let c = id === 0 ? Infinity : dans.has(id) ? 1 : 25;
      if (eau && eau[i]) c = Infinity;
      cout[y * GW + x] = c;
    }
  }
  for (const [px, py] of ponts) {
    for (let y = Math.floor((py - 14) / G); y <= Math.ceil((py + 14) / G); y++) {
      for (let x = Math.floor((px - 14) / G); x <= Math.ceil((px + 14) / G); x++) {
        if (x < 0 || y < 0 || x >= GW || y >= GH || Math.hypot(x * G + 2 - px, y * G + 2 - py) > 14) continue;
        cout[y * GW + x] = 1;
      }
    }
  }
  const chemin = (a: Pt, b: Pt): Pt[] => {
    const s = Math.min(GW - 1, Math.max(0, Math.round(a[0] / G))) + Math.min(GH - 1, Math.max(0, Math.round(a[1] / G))) * GW;
    const t = Math.min(GW - 1, Math.max(0, Math.round(b[0] / G))) + Math.min(GH - 1, Math.max(0, Math.round(b[1] / G))) * GW;
    const dist = new Float32Array(N).fill(Infinity), prec = new Int32Array(N).fill(-1);
    dist[s] = 0;
    // tas binaire minimal
    const tas: number[] = [s];
    const inf = (i: number, j: number) => dist[tas[i]] < dist[tas[j]];
    const monter = (i: number) => { while (i > 0) { const p = (i - 1) >> 1; if (!inf(i, p)) break; [tas[i], tas[p]] = [tas[p], tas[i]]; i = p; } };
    const descendre = (i: number) => { for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < tas.length && inf(l, m)) m = l; if (r < tas.length && inf(r, m)) m = r; if (m === i) return; [tas[i], tas[m]] = [tas[m], tas[i]]; i = m; } };
    const vu = new Uint8Array(N);
    while (tas.length) {
      const u = tas[0];
      const der = tas.pop()!;
      if (tas.length) { tas[0] = der; descendre(0); }
      if (vu[u]) continue;
      vu[u] = 1;
      if (u === t) break;
      const ux = u % GW, uy = (u / GW) | 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const x = ux + dx, y = uy + dy;
          if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
          const v = y * GW + x;
          if (vu[v] || cout[v] === Infinity) continue;
          const d = dist[u] + (cout[u] + cout[v]) * 0.5 * (dx && dy ? 1.4142 : 1);
          if (d < dist[v]) { dist[v] = d; prec[v] = u; tas.push(v); monter(tas.length - 1); }
        }
      }
    }
    if (prec[t] < 0 && s !== t) return [a, b];
    const out: Pt[] = [];
    for (let v = t; v >= 0; v = prec[v]) out.push([(v % GW) * G + 2, ((v / GW) | 0) * G + 2]);
    return out.reverse();
  };
  // de la première région à la dernière : le coût garde le trajet dans les régions de la route, et le pont est le seul
  // passage sur l'eau ; les régions du milieu ne servent pas d'étape (sinon la route fait des coudes vers leur centre)
  const pts = chemin(centre(regions[0]), centre(regions[regions.length - 1]));
  // lissage fort (moyenne glissante, deux passes), qui s'efface près d'un pont : le passage reste droit, sur le tablier
  const L = 10;
  const lisser = (q: Pt[]): Pt[] => q.map((p, i) => {
    let sx = 0, sy = 0, n = 0;
    for (let j = Math.max(0, i - L); j <= Math.min(q.length - 1, i + L); j++) { sx += q[j][0]; sy += q[j][1]; n++; }
    const d = Math.min(...ponts.map(([x, y]) => Math.hypot(p[0] - x, p[1] - y)), 99);
    const w = Math.min(1, Math.max(0, (d - 10) / 22));
    return [p[0] + (sx / n - p[0]) * w, p[1] + (sy / n - p[1]) * w] as Pt;
  });
  return lisser(lisser(pts));
}

/** Courbe de Catmull-Rom par les points de passage, échantillonnée à peu près toutes les 0,5 unité. */
function courbe(P: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.5));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(P[P.length - 1]);
  return out;
}

/** Pseudo-hasard fixe (même dessin à chaque image). */
const h = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
/** Bruit doux le long de la route (valeur entre 0 et 1). */
const doux = (s: number, graine: number) => { const i = Math.floor(s), f = s - i, u = f * f * (3 - 2 * f); return h(i + graine) * (1 - u) + h(i + 1 + graine) * u; };

/** Dessine la route sur un calque (K pixels par unité). canopee : masque des houppiers, pour que les arbres passent devant. */
export function dessinerRouteRecit(cv: HTMLCanvasElement, pts: Pt[], entiere: boolean, canopee: CanvasImageSource | null, ponts: Pt[], MW: number, MH: number, K: number): void {
  const R = ROUTE_PIERRE, A = R.abimee;
  const g = cv.getContext("2d")!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, cv.width, cv.height);
  if (pts.length < 2) return;
  g.setTransform(K, 0, 0, K, 0, 0);
  // points régulièrement espacés (0,5 unité), avec leur direction
  const Q: { x: number; y: number; nx: number; ny: number; s: number }[] = [];
  let reste = 0, s = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const L = Math.hypot(bx - ax, by - ay);
    if (L < 1e-6) continue;
    const nx = -(by - ay) / L, ny = (bx - ax) / L;
    for (let d = reste; d < L; d += 0.5) { Q.push({ x: ax + ((bx - ax) * d) / L, y: ay + ((by - ay) * d) / L, nx, ny, s }); s += 0.5; }
    reste = (reste - L) % 0.5; if (reste < 0) reste += 0.5;
  }
  const long = s;
  // tronçons : un seul si la route est entière ; sinon des longueurs inégales séparées de trous
  const tron: [number, number][] = [];
  if (entiere) tron.push([0, long]);
  else for (let x = 0, k = 0; x < long; k++) {
    const a = x; x += A.plein[0] + h(k * 31 + 5) * (A.plein[1] - A.plein[0]);
    tron.push([a, Math.min(x, long)]);
    x += A.trou[0] + h(k * 37 + 9) * (A.trou[1] - A.trou[0]);
  }
  // part de largeur gardée : 1 au milieu d'un tronçon, qui s'effrite en dents aux bouts cassés
  const garde = (q: { s: number }): number => {
    for (const [a, b] of tron) {
      if (q.s < a || q.s > b) continue;
      if (entiere) return 1;
      const bout = Math.min(q.s - a, b - q.s);
      if (bout >= A.casse) return 1;
      return Math.max(0, bout / A.casse - 0.55 + doux(q.s * 3.1, 71) * 1.1);
    }
    return 0;
  };
  const tampon = (largeur: number, couleur: string, graine: number) => {
    g.fillStyle = couleur;
    for (const q of Q) {
      const k = garde(q);
      if (k <= 0.05) continue;
      const r = (largeur / 2) * (1 - R.bosses + 2 * R.bosses * doux(q.s / R.onde, graine)) * Math.min(1, 0.45 + k * 0.55);
      g.beginPath(); g.arc(q.x, q.y, r, 0, Math.PI * 2); g.fill();
    }
  };
  g.globalAlpha = A.opacite;
  tampon(R.bord, R.bordCouleur, 11);
  tampon(R.chaussee, R.couleur, 11);
  // pavés : rangs de trois pierres claires cerclées de sombre
  let rang = 0;
  for (let i = 0; i < Q.length; i += Math.max(1, Math.round(R.pas / 0.5))) {
    const q = Q[i], k = garde(q);
    rang++;
    if (k <= 0.05) continue;
    const impair = rang % 2 === 1;
    for (let j = -1; j <= 1; j++) {
      if (impair && j === 1) continue;
      const id = rang * 3 + j;
      if (k < 1 && h(id * 41) > k) continue; // bouts cassés : des pierres manquent
      const dec = (impair ? j + 0.5 : j) * R.rang + (h(id * 13) - 0.5) * 0.5, av = (h(id * 17) - 0.5) * 0.6;
      const x = q.x + q.nx * dec - q.ny * av, y = q.y + q.ny * dec + q.nx * av;
      const r = R.pave[0] + h(id * 7) * (R.pave[1] - R.pave[0]);
      const c = Math.round(R.paveTeinte[0] + h(id * 19) * (R.paveTeinte[1] - R.paveTeinte[0]));
      g.fillStyle = R.paveBord;
      g.beginPath(); g.ellipse(x, y, r + 0.32, (r + 0.32) * 0.85, h(id * 23) * 3, 0, Math.PI * 2); g.fill();
      g.fillStyle = `rgb(${c},${c - 2},${c - 6})`;
      g.beginPath(); g.ellipse(x, y, r, r * 0.85, h(id * 23) * 3, 0, Math.PI * 2); g.fill();
    }
  }
  // trous de la route abîmée : herbe et pierres éparses
  if (!entiere) {
    for (let i = 0; i < Q.length; i += 2) {
      const q = Q[i];
      if (garde(q) > 0.05) continue;
      const v = h(i * 29);
      const dec = (h(i * 31) - 0.5) * R.chaussee * 1.1;
      const x = q.x + q.nx * dec, y = q.y + q.ny * dec;
      if (v < 0.5) {
        g.strokeStyle = A.herbe[i % 2];
        g.lineWidth = 0.6;
        g.beginPath();
        for (let b = -1; b <= 1; b++) { g.moveTo(x + b * 0.4, y + 0.5); g.lineTo(x + b * 0.9, y - 1.1 - h(i + b) * 0.6); }
        g.stroke();
      } else if (v < 0.72) {
        const r = R.pave[0] * (0.8 + h(i * 7) * 0.4), c = Math.round(R.paveTeinte[0] + h(i * 19) * 30);
        g.fillStyle = R.paveBord; g.beginPath(); g.arc(x, y, r + 0.32, 0, Math.PI * 2); g.fill();
        g.fillStyle = `rgb(${c},${c - 2},${c - 6})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
    }
  }
  g.globalAlpha = 1;
  // les arbres passent devant : on efface la route sous les houppiers, sauf une trouée étroite au bord mordu par les
  // cimes, où l'on voit les pavés
  if (canopee) {
    const m = document.createElement("canvas");
    m.width = cv.width; m.height = cv.height;
    const mg = m.getContext("2d")!;
    mg.setTransform(K, 0, 0, K, 0, 0);
    mg.drawImage(canopee, 0, 0, MW, MH);
    mg.globalCompositeOperation = "destination-out";
    mg.fillStyle = "#000";
    for (const q of Q) {
      const r = (R.trouee / 2) * (1 - R.troueeBosses + 2 * R.troueeBosses * doux(q.s / 1.6, 53));
      mg.beginPath(); mg.arc(q.x, q.y, r, 0, Math.PI * 2); mg.fill();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "destination-out";
    g.drawImage(m, 0, 0);
    g.setTransform(K, 0, 0, K, 0, 0);
  }
  // le pont peint reste visible
  g.globalCompositeOperation = "destination-out";
  for (const [x, y] of ponts) {
    if (!Q.some((p) => Math.hypot(p.x - x, p.y - y) < R.pont)) continue;
    g.beginPath(); g.arc(x, y, R.pont, 0, Math.PI * 2); g.fill();
  }
  g.globalCompositeOperation = "source-over";
  g.setTransform(1, 0, 0, 1, 0, 0);
}
