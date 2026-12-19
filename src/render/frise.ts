/**
 * Frise du temps, en haut à droite : les douze mois, la saison de chacun (picto et couleur), les pleines lunes,
 * et un curseur sur le jour en cours. Dessinée en pixels d'écran, par-dessus la carte.
 */
import { JOURS_AN, MOIS, anneeDu, lunesDeSang, norm, estLuneDeSang, joursAvantPleineLune, moisDu, phaseLune, pleinesLunes, saisonDu, REGLAGES, SAISON_NOM, type Saison } from "../core/calendrier";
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

function lune(g: CanvasRenderingContext2D, x: number, y: number, r: number, phase: number, sang = false): void {
  // phase : 0 = nouvelle lune, 0,5 = pleine lune. Disque clair, mordu par un disque sombre décalé.
  const lum = 1 - Math.abs(phase - 0.5) * 2;
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = sang ? "rgba(214,58,44,1)" : "rgba(246,240,214,0.95)";
  g.fillRect(x - r, y - r, r * 2, r * 2);
  if (lum < 0.98) {
    g.fillStyle = "rgba(30,26,46,0.97)";
    g.beginPath();
    g.arc(x + (phase < 0.5 ? 1 : -1) * 2 * r * lum, y, r * 1.02, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  g.strokeStyle = sang ? "rgba(255,120,100,0.8)" : "rgba(246,240,214,0.6)";
  g.lineWidth = 0.8;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
}

/** right, top : coin haut droit de la frise, en pixels d'écran. */
/** kt : agrandit les lettres des mois (interface téléphone). */
/** C263 (Thomas, 2026-12-19 15 h 23) : échéance de l'objectif en cours (jour de l'année), marquée sur la frise. */
let echeanceFrise: number | null = null;
export function poserEcheanceFrise(j: number | null): void {
  echeanceFrise = j;
}

export function drawFrise(g: CanvasRenderingContext2D, jour: number, right: number, top: number, scale: number, kt = 1): void {
  const w = 300 * scale;
  const x0 = right - w;
  const y0 = top;
  const pad = 10 * scale;
  const bx = x0 + pad;
  const bw = w - pad * 2;
  const xd = (d: number) => bx + (norm(d) / JOURS_AN) * bw;
  const an = anneeDu(jour);
  const sangs = lunesDeSang(an);
  g.save();
  // le fond et le bord viennent du cadre CSS du widget (styles de l'atelier, v0.0.14)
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
    g.font = `${(m === mCur ? "bold " : "") + Math.round(10 * scale * kt)}px Georgia, serif`;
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
  // pleines lunes seulement (lisibles) ; la lune de sang de chaque saison en rouge, avec un halo
  for (const d of pleinesLunes(an)) {
    const sang = sangs.some((x) => Math.abs(x - d) < 0.5);
    {
      // halo : rouge pour la lune de sang, pâle pour les pleines lunes blanches
      const hg = g.createRadialGradient(xd(d), ly, 0, xd(d), ly, 9 * scale);
      hg.addColorStop(0, sang ? "rgba(230,60,40,0.55)" : "rgba(236,232,255,0.35)");
      hg.addColorStop(1, sang ? "rgba(230,60,40,0)" : "rgba(236,232,255,0)");
      g.fillStyle = hg;
      g.beginPath();
      g.arc(xd(d), ly, 9 * scale, 0, Math.PI * 2);
      g.fill();
    }
    lune(g, xd(d), ly, 4.6 * scale, 0.5, sang);
  }
  // C263 : échéance de l'objectif : fil or pointillé à travers les mois et petit chevron d'objectif sur la ligne des lunes
  if (echeanceFrise !== null) {
    const ex = xd(echeanceFrise);
    g.save();
    g.strokeStyle = "rgba(255,214,120,.85)";
    g.lineWidth = 1.2 * scale;
    g.setLineDash([2.5 * scale, 2 * scale]);
    g.beginPath();
    g.moveTo(ex, by);
    g.lineTo(ex, ly - 6 * scale);
    g.stroke();
    g.setLineDash([]);
    g.translate(ex, ly);
    g.scale(scale * 0.62, scale * 0.62);
    g.rotate(Math.PI / 2);
    g.translate(-6, 0);
    g.fillStyle = "rgba(14,12,24,.9)";
    g.strokeStyle = "#ffd678";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(16, 0);
    g.lineTo(-10, -12);
    g.lineTo(-4, 0);
    g.lineTo(-10, 12);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }
  // curseur du jour
  const cx = xd(jour);
  g.strokeStyle = "rgba(255,214,120,1)";
  g.lineWidth = 2 * scale;
  g.beginPath();
  g.moveTo(cx, by - 3 * scale);
  g.lineTo(cx, ly + 6 * scale);
  g.stroke();
  g.restore();
}

/**
 * Grande lune en haut à gauche, collée au cadre comme la frise : la phase du jour, son halo la nuit de pleine lune,
 * rouge pour la lune de sang, et le nombre de jours avant la prochaine pleine lune.
 */
export function drawGrandeLune(g: CanvasRenderingContext2D, jour: number, nuit: number, left: number, top: number, scale: number, kt = 1): void {
  // v0.0.8 : même hauteur que la frise (62) et même ligne de haut ; le texte passe à droite de la lune
  const h = 62 * scale;
  const w = 140 * scale;
  const r = 22 * scale;
  const cx = left + 9 * scale + r;
  const cy = top + h / 2;
  const sang = estLuneDeSang(jour);
  g.save();
  void w;
  if (nuit > 0.01) {
    const hg = g.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 2.4);
    hg.addColorStop(0, sang ? `rgba(230,50,36,${(0.6 * nuit).toFixed(3)})` : `rgba(240,236,220,${(0.45 * nuit).toFixed(3)})`);
    hg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = hg;
    g.beginPath();
    g.arc(cx, cy, r * 2.4, 0, Math.PI * 2);
    g.fill();
  }
  lune(g, cx, cy, r, phaseLune(jour), sang && nuit > 0.05);
  // quelques mers sur la face éclairée
  g.save();
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = "rgba(60,40,50,0.18)";
  for (const [dx, dy, rr] of [[-0.3, -0.25, 0.22], [0.25, 0.15, 0.17], [0.05, -0.45, 0.1], [-0.1, 0.35, 0.12]]) {
    g.beginPath();
    g.arc(cx + dx * r, cy + dy * r, rr * r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  const jl = joursAvantPleineLune(jour);
  const prochaineSang = estLuneDeSang(jour + jl);
  // prise en main : tant que la pleine lune n'est pas allumée, la saison à la place (mission 1 : été figé)
  const titre = !REGLAGES.lunes ? tr(SAISON_NOM[saisonDu(jour)]) : nuit > 0.5 ? tr(sang ? "Lune de sang" : "Pleine lune") : tr(prochaineSang ? "Lune de sang" : "Pleine lune");
  const tx = cx + r + 12 * scale;
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillStyle = prochaineSang || (sang && nuit > 0.5) ? "#ff9a86" : "#f6eedc";
  g.font = `${Math.round(13 * scale * kt)}px Georgia, serif`;
  {
    const dispo = g.canvas.width / (g.getTransform().a || 1) - tx - 8 * scale;
    let f = 13 * scale * kt;
    while (f > 8 && g.measureText(titre).width > dispo) {
      f -= 0.5;
      g.font = `${f}px Georgia, serif`;
    }
  }
  // plus de décompte en jours (Thomas, 2026-12-16 : « pour gagner de la place »)
  g.fillText(titre, tx, top + h * 0.64);
  // date du jour, en haut
  const jm = Math.floor(jour % 30) + 1;
  g.globalAlpha = 0.95;
  g.fillStyle = "#f6eedc";
  // le texte ne déborde jamais du widget (Thomas, 2026-12-16 : « le texte crop ici ») : la police rétrécit au besoin
  const dispo = g.canvas.width / (g.getTransform().a || 1) - tx - 8 * scale;
  const ajuster = (txt: string, px: number): void => {
    let f = px;
    g.font = `${Math.round(f)}px Georgia, serif`;
    while (f > 7 && g.measureText(txt).width > dispo) {
      f -= 0.5;
      g.font = `${Math.round(f * 2) / 2}px Georgia, serif`;
    }
  };
  const date = `${tr("An")} ${anneeDu(jour) + 1} · ${jm} ${tr(MOIS[moisDu(jour)])}`;
  ajuster(date, 11 * scale * kt);
  g.fillText(date, tx, top + h * 0.34);
  g.restore();
}
