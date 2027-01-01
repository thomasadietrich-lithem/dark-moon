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
export function tracerRouteRecit(regions: number[], ids: Uint8Array, eau: Uint8Array | undefined, ponts: Pt[], MW: number, MH: number, centre: (id: number) => Pt): Pt[] {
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

/** Pseudo-hasard fixe pour le semis des pavés (même dessin à chaque image). */
const h = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

/** Dessine la route sur un calque (K pixels par unité). canopee : masque des houppiers, pour que les arbres passent devant. */
export function dessinerRouteRecit(cv: HTMLCanvasElement, pts: Pt[], entiere: boolean, canopee: CanvasImageSource | null, ponts: Pt[], MW: number, MH: number, K: number): void {
  const R = ROUTE_PIERRE;
  const g = cv.getContext("2d")!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, cv.width, cv.height);
  if (pts.length < 2) return;
  g.setTransform(K, 0, 0, K, 0, 0);
  g.lineCap = "round";
  g.lineJoin = "round";
  // longueur cumulée, pour les tronçons de la route abîmée
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  // route abîmée : tronçons de longueur variable (pas un pointillé régulier)
  const bornes: number[] = [];
  for (let x = 0, k = 0; x < cum[cum.length - 1]; k++) { x += R.abimee.plein * (0.6 + h(k * 31) * 0.9); bornes.push(x); x += R.abimee.trou * (0.5 + h(k * 37)); bornes.push(x); }
  const plein = (i: number) => { if (entiere) return true; let k = 0; while (k < bornes.length && bornes[k] < cum[i]) k++; return k % 2 === 0; };
  const trait = (w: number, couleur: string) => {
    g.lineWidth = w;
    g.strokeStyle = couleur;
    g.beginPath();
    let ouvert = false;
    for (let i = 0; i < pts.length; i++) {
      if (!plein(i)) { ouvert = false; continue; }
      if (!ouvert) { g.moveTo(pts[i][0], pts[i][1]); ouvert = true; } else g.lineTo(pts[i][0], pts[i][1]);
    }
    g.stroke();
  };
  const paves = (largeur: number) => {
    let pas = 0;
    for (let i = 1; i < pts.length; i++) {
      pas += cum[i] - cum[i - 1];
      if (pas < R.pas) continue;
      pas = 0;
      const [x, y] = pts[i];
      for (let k = 0; k < 2; k++) {
        const r = R.pave[0] + h(i * 7 + k) * (R.pave[1] - R.pave[0]);
        const ox = (h(i * 13 + k) - 0.5) * largeur, oy = (h(i * 17 + k) - 0.5) * largeur;
        if (plein(i)) {
          const c = Math.round(R.paveTeinte[0] + h(i * 19 + k) * (R.paveTeinte[1] - R.paveTeinte[0]));
          g.fillStyle = `rgb(${c},${c - 3},${c - 8})`;
          g.beginPath(); g.ellipse(x + ox, y + oy, r, r * 0.8, 0, 0, Math.PI * 2); g.fill();
        } else if (k === 0 && h(i * 23) < 0.55) {
          // pierres éparses dans les trous de la route abîmée, cerclées de sombre pour se lire sur les friches
          g.fillStyle = "rgba(30,28,26,0.8)";
          g.beginPath(); g.arc(x + ox * 1.4, y + oy * 1.4, r + 0.4, 0, Math.PI * 2); g.fill();
          g.fillStyle = "rgb(150,146,140)";
          g.beginPath(); g.arc(x + ox * 1.4, y + oy * 1.4, r, 0, Math.PI * 2); g.fill();
        }
      }
    }
  };
  g.globalAlpha = entiere ? 1 : R.abimee.opacite;
  trait(R.bord, R.bordCouleur);
  trait(R.chaussee, R.couleur);
  paves(R.chaussee * 0.75);
  g.globalAlpha = 1;
  // les arbres passent devant
  if (canopee) {
    g.globalCompositeOperation = "destination-out";
    g.drawImage(canopee, 0, 0, MW, MH);
    // trouée : la chaussée reste visible entre les troncs, plus étroite, dessinée seulement sous les houppiers
    g.globalCompositeOperation = "destination-over";
    g.globalAlpha = (entiere ? 1 : R.abimee.opacite) * R.troueeOpacite;
    trait(R.trouee, R.couleur);
    trait(R.trouee + 2, R.bordCouleur); // dessous (destination-over) : un liseré sombre la détache des houppiers
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
  }
  // le pont peint reste visible
  g.globalCompositeOperation = "destination-out";
  for (const [x, y] of ponts) {
    if (!pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < R.pont)) continue;
    g.beginPath(); g.arc(x, y, R.pont, 0, Math.PI * 2); g.fill();
  }
  g.globalCompositeOperation = "source-over";
  g.setTransform(1, 0, 0, 1, 0, 0);
}
