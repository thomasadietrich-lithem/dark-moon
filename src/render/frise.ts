/**
 * Frise du temps, en haut à droite : les douze mois, la saison de chacun (picto et couleur), les pleines lunes,
 * et un curseur sur le jour en cours. Dessinée en pixels d'écran, par-dessus la carte.
 */
import { CYCLE_LUNE, JOURS_AN, MOIS, SAISON_NOM, moisDu, phaseLune, pleinesLunes, saisonDu, type Saison } from "../core/calendrier";
import { tr } from "../i18n/i18n";

const COUL: Record<Saison, string> = { printemps: "rgba(120,190,110,0.5)", ete: "rgba(230,190,80,0.5)", automne: "rgba(214,110,50,0.55)", hiver: "rgba(150,180,230,0.5)" };
const CLAIR = "rgba(242,236,220,0.95)";

function saisonPicto(g: CanvasRenderingContext2D, s: Saison, x: number, y: number, r: number): void {
  g.fillStyle = CLAIR;
  g.strokeStyle = CLAIR;
  g.lineWidth = 1.2;
  g.beginPath();
  switch (s) {
    case "printemps": // fleur à cinq pétales
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        g.moveTo(x + Math.cos(a) * r * 0.55 + r * 0.38, y + Math.sin(a) * r * 0.55);
        g.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.38, 0, Math.PI * 2);
      }
      g.fill();
      g.beginPath();
      g.fillStyle = "rgba(40,30,20,0.9)";
      g.arc(x, y, r * 0.25, 0, Math.PI * 2);
      g.fill();
      return;
    case "ete": // soleil
      g.arc(x, y, r * 0.45, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        g.moveTo(x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68);
        g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      g.stroke();
      return;
    case "automne": // feuille
      g.moveTo(x - r * 0.8, y + r * 0.8);
      g.quadraticCurveTo(x - r * 0.9, y - r * 0.6, x + r * 0.85, y - r * 0.85);
      g.quadraticCurveTo(x + r * 0.6, y + r * 0.9, x - r * 0.8, y + r * 0.8);
      g.fill();
      g.beginPath();
      g.strokeStyle = "rgba(40,30,20,0.9)";
      g.moveTo(x - r * 0.6, y + r * 0.6);
      g.lineTo(x + r * 0.5, y - r * 0.5);
      g.stroke();
      return;
    case "hiver": // flocon
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI;
        g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
        g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      g.stroke();
      return;
  }
}

function lune(g: CanvasRenderingContext2D, x: number, y: number, r: number, phase: number): void {
  // phase : 0 = nouvelle lune, 0,5 = pleine lune. Disque clair, mordu par un disque sombre décalé.
  const lum = 1 - Math.abs(phase - 0.5) * 2;
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = "rgba(246,240,214,0.95)";
  g.fillRect(x - r, y - r, r * 2, r * 2);
  if (lum < 0.98) {
    g.fillStyle = "rgba(30,26,46,0.97)";
    g.beginPath();
    g.arc(x + (phase < 0.5 ? 1 : -1) * 2 * r * lum, y, r * 1.02, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  g.strokeStyle = "rgba(246,240,214,0.6)";
  g.lineWidth = 0.8;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
}

/** right, top : coin haut droit de la frise, en pixels d'écran. */
export function drawFrise(g: CanvasRenderingContext2D, jour: number, right: number, top: number, scale: number): void {
  const w = 300 * scale;
  const h = 62 * scale;
  const x0 = right - w;
  const y0 = top;
  const pad = 10 * scale;
  const bx = x0 + pad;
  const bw = w - pad * 2;
  const xd = (d: number) => bx + (d / JOURS_AN) * bw;
  g.save();
  g.fillStyle = "rgba(14,12,24,0.74)";
  g.strokeStyle = "rgba(255,214,120,0.35)";
  g.lineWidth = 1;
  g.beginPath();
  g.roundRect(x0, y0, w, h, 8 * scale);
  g.fill();
  g.stroke();
  // bandes de saison et mois
  const by = y0 + 22 * scale;
  const bh = 16 * scale;
  const mCur = moisDu(jour);
  for (let m = 0; m < 12; m++) {
    const s = saisonDu(m * 30 + 15);
    g.fillStyle = COUL[s];
    g.fillRect(xd(m * 30) + 0.5, by, bw / 12 - 1, bh);
    if (m === mCur) {
      g.strokeStyle = "rgba(255,214,120,0.9)";
      g.strokeRect(xd(m * 30) + 0.5, by + 0.5, bw / 12 - 1, bh - 1);
    }
    g.fillStyle = m === mCur ? "#fff6dc" : "rgba(242,236,220,0.8)";
    g.font = `${(m === mCur ? "bold " : "") + Math.round(10 * scale)}px Georgia, serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(tr(MOIS[m]).charAt(0).toUpperCase(), xd(m * 30 + 15), by + bh / 2 + 0.5);
  }
  // pictos des saisons au-dessus de leurs mois
  const py = y0 + 11 * scale;
  const pr = 5.5 * scale;
  saisonPicto(g, "printemps", xd(105), py, pr);
  saisonPicto(g, "ete", xd(195), py, pr);
  saisonPicto(g, "automne", xd(285), py, pr);
  saisonPicto(g, "hiver", xd(30), py, pr);
  saisonPicto(g, "hiver", xd(345), py, pr * 0.8);
  // pleines lunes
  const ly = y0 + 49 * scale;
  g.strokeStyle = "rgba(242,236,220,0.25)";
  g.beginPath();
  g.moveTo(bx, ly);
  g.lineTo(bx + bw, ly);
  g.stroke();
  // pleines lunes (grandes) et croissants aux premiers et derniers quartiers (petits), sans les nouvelles lunes
  for (const d of pleinesLunes()) {
    for (const [dd, ph] of [[-CYCLE_LUNE / 4, 0.25], [CYCLE_LUNE / 4, 0.75]] as const) {
      const q = d + dd;
      if (q >= 0 && q < JOURS_AN) lune(g, xd(q), ly, 2.3 * scale, ph);
    }
    lune(g, xd(d), ly, 3.8 * scale, 0.5);
  }
  // curseur du jour
  const cx = xd(jour);
  g.strokeStyle = "rgba(255,214,120,1)";
  g.lineWidth = 2 * scale;
  g.beginPath();
  g.moveTo(cx, by - 3 * scale);
  g.lineTo(cx, ly + 6 * scale);
  g.stroke();
  // date et lune du jour, sous la frise
  const jm = Math.floor(jour % 30) + 1;
  const label = `${jm} ${tr(MOIS[mCur])} · ${tr(SAISON_NOM[saisonDu(jour)])}`;
  g.font = `${Math.round(12 * scale)}px Georgia, serif`;
  g.textAlign = "right";
  g.textBaseline = "middle";
  const ty = y0 + h + 12 * scale;
  g.fillStyle = "rgba(8,6,16,0.8)";
  g.fillText(label, right - 21 * scale + 1, ty + 1);
  g.fillStyle = "#f6eedc";
  g.fillText(label, right - 21 * scale, ty);
  lune(g, right - 9 * scale, ty, 6 * scale, phaseLune(jour));
  g.restore();
}
