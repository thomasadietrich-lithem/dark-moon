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

/** Mélange de deux couleurs rgba (C396 : la lune rougit peu à peu le mois d'une lune de sang). */
function mel(a: [number, number, number, number], b: [number, number, number, number], t: number): string {
  const c = a.map((v, i) => v + (b[i] - v) * t);
  return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${c[3].toFixed(3)})`;
}

function lune(g: CanvasRenderingContext2D, x: number, y: number, r: number, phase: number, sang: boolean | number = false, noir = 0): void {
  const s = typeof sang === "number" ? Math.max(0, Math.min(1, sang)) : sang ? 1 : 0;
  const k = Math.max(0, Math.min(1, noir));
  // phase : 0 = nouvelle lune, 0,5 = pleine lune. Disque clair, mordu par un disque sombre décalé.
  const lum = 1 - Math.abs(phase - 0.5) * 2;
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.clip();
  // C465 : la Lune Noire et les lunes qui la précèdent virent au noir
  const fond = mel([246, 240, 214, 0.95], [214, 58, 44, 1], s).match(/[\d.]+/g)!.map(Number) as [number, number, number, number];
  g.fillStyle = mel(fond, [10, 8, 18, 1], k);
  g.fillRect(x - r, y - r, r * 2, r * 2);
  if (lum < 0.98) {
    g.fillStyle = "rgba(30,26,46,0.97)";
    g.beginPath();
    g.arc(x + (phase < 0.5 ? 1 : -1) * 2 * r * lum, y, r * 1.02, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  g.strokeStyle = k > 0.5 ? `rgba(200,196,226,${(0.5 + 0.4 * k).toFixed(2)})` : mel([246, 240, 214, 0.6], [255, 120, 100, 0.8], s);
  g.lineWidth = 0.8;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
}

/**
 * Âge du royaume en chiffre romain au centre de la grande lune (Thomas, 2026-12-22 10 h 37, version A) : découpé par
 * l'ombre. Sur la partie claire, l'encre suit la clarté de la lune (noire sur la pleine lune) ; dans l'ombre, elle est
 * claire. Lune de sang : blanc franc.
 */
function chiffreAge(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, phase: number, sang: number, noir: number, age: number): void {
  const num = ["", "I", "II", "III", "IV", "V"][Math.max(0, Math.min(5, age))];
  const lum = 1 - Math.abs(phase - 0.5) * 2;
  const melange = (a: number[], b: number[], t: number) => a.map((x, i) => x + (b[i] - x) * t);
  const fond = melange(melange([246, 240, 214], [214, 58, 44], sang), [10, 8, 18], noir);
  const L = (c: number[]) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
  const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const clair = [250, 244, 226], sombre = [22, 18, 34];
  const encreClair = sang > 0.4 ? [255, 248, 236] : melange(clair, sombre, sm(0.3, 0.6, L(fond)));
  const rgb = (c: number[]) => `rgb(${c.map(Math.round).join(",")})`;
  const ox = cx + (phase < 0.5 ? 1 : -1) * 2 * r * lum;
  // D81 (Thomas, 2026-12-24 16 h 48) : le mot « Âge » au-dessus du chiffre romain, les deux dans la lune
  const mot = tr("Âge").toUpperCase();
  const ecrire = () => {
    g.font = `bold ${Math.max(7, Math.round(r * 0.3))}px Georgia, serif`;
    g.fillText(mot, cx, cy - r * 0.4);
    g.font = `bold ${Math.round(r * (num.length >= 3 ? 0.62 : 0.72))}px Georgia, serif`;
    g.fillText(num, cx, cy + r * 0.2);
  };
  g.save();
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.save();
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.clip();
  if (lum < 0.98) {
    g.beginPath();
    g.rect(cx - r, cy - r, 2 * r, 2 * r);
    g.arc(ox, cy, r * 1.02, 0, Math.PI * 2, true);
    g.clip("evenodd");
  }
  g.fillStyle = rgb(encreClair);
  ecrire();
  g.restore();
  if (lum < 0.98) {
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.clip();
    g.beginPath();
    g.arc(ox, cy, r * 1.02, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = sang > 0.4 ? rgb([255, 248, 236]) : rgb(clair);
    ecrire();
    g.restore();
  }
  g.restore();
}

/** right, top : coin haut droit de la frise, en pixels d'écran. */
/** kt : agrandit les lettres des mois (interface téléphone). */
/** C263 (Thomas, 2026-12-19 15 h 23) : échéance de l'objectif en cours (jour de l'année), marquée sur la frise. */
let echeanceFrise: number | null = null;
/**
 * C465 (Thomas, 2026-12-21 15 h 14, maquette lune_noire_frise_v1 validée) : la Lune Noire sur la frise.
 * jour = sa pleine lune (jour absolu), annonce = le jour où sa date est connue. Dès l'annonce, sa pastille se cerne de
 * noir ; les pleines lunes des 5 mois d'avant s'assombrissent dans l'ordre jusqu'à elle ; le mois venu, elle est noire
 * et son auréole sombre pulse.
 */
let luneNoire: { jour: number; annonce: number; fin?: number } | null = null;
const NOIRE_MOIS = 150;
export function poserLuneNoire(v: { jour: number; annonce: number; fin?: number } | null): void {
  luneNoire = v;
}
/** Vrai si la pleine lune de ce jour (absolu) est la Lune Noire. */
export function estLuneNoire(j: number): boolean {
  return !!luneNoire && (Math.abs(j - luneNoire.jour) < 4 || (noireEnCours && j >= luneNoire.jour));
}
/** D92 : la Lune Noire reste levée tant que son objectif n'est pas rempli. */
let noireEnCours = false;
export function poserNoireEnCours(v: boolean): void {
  noireEnCours = v;
}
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
  // C303 (Thomas, 2026-12-19 18 h 36) : frise glissante. Elle commence au mois en cours et montre les 12 mois suivants,
  // pour voir venir une lune de sang de l'année d'après (en novembre, celles du début d'année).
  const mCur = moisDu(jour);
  const debut = mCur * 30;
  const base = jour - norm(jour) + debut; // jour absolu du 1er du mois en cours
  const xd = (d: number) => bx + ((((norm(d) - debut) % JOURS_AN) + JOURS_AN) % JOURS_AN / JOURS_AN) * bw;
  const xa = (d: number) => bx + ((d - base) / JOURS_AN) * bw;
  const an = anneeDu(jour);
  g.save();
  // le fond et le bord viennent du cadre CSS du widget (styles de l'atelier, v0.0.14)
  // bandes de saison et mois
  const by = y0 + 22 * scale;
  const bh = 16 * scale;
  for (let k = 0; k < 12; k++) {
    const m = (mCur + k) % 12;
    const s = saisonDu(m * 30 + 15);
    g.fillStyle = COUL[s];
    g.fillRect(bx + (k * bw) / 12 + 0.5, by, bw / 12 - 1, bh);
    if (m === mCur) {
      g.strokeStyle = "rgba(255,214,120,0.9)";
      g.strokeRect(bx + (k * bw) / 12 + 0.5, by + 0.5, bw / 12 - 1, bh - 1);
    }
    g.fillStyle = m === mCur ? "#fff6dc" : "rgba(242,236,220,0.8)";
    g.font = `${(m === mCur ? "bold " : "") + Math.round(10 * scale * kt * (kt !== 1 ? 1.25 : 1))}px Georgia, serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(tr(MOIS[m]).charAt(0).toUpperCase(), bx + ((k + 0.5) * bw) / 12, by + bh / 2 + 0.5);
  }
  // pictos des saisons au-dessus de leurs mois
  const py = y0 + 11 * scale;
  const pr = 5.5 * scale;
  saisonPicto(g, "printemps", xd(105), py, pr);
  saisonPicto(g, "ete", xd(195), py, pr);
  saisonPicto(g, "automne", xd(285), py, pr);
  // C322 (Thomas, 2026-12-19 21 h 14) : un seul flocon, au milieu de l'hiver (décembre à février, la frise est glissante)
  saisonPicto(g, "hiver", xd(15), py, pr);
  // pleines lunes
  const ly = y0 + 49 * scale;
  g.strokeStyle = "rgba(242,236,220,0.25)";
  g.beginPath();
  g.moveTo(bx, ly);
  g.lineTo(bx + bw, ly);
  g.stroke();
  // pleines lunes seulement (lisibles) ; la lune de sang de chaque saison en rouge, avec un halo
  // pleines lunes de cette année et de la suivante, en jours absolus, gardées si elles tombent dans la fenêtre
  const lunesAbs: { d: number; sang: boolean }[] = [];
  for (const a of [an, an + 1]) {
    const sangsA = lunesDeSang(a);
    for (const d0 of pleinesLunes(a)) lunesAbs.push({ d: a * JOURS_AN + d0, sang: sangsA.some((x) => Math.abs(x - d0) < 0.5) });
  }
  const tReel = performance.now() / 1000;
  // D294 (Thomas, 2026-12-29 12 h 50 : « La lune noire n'apparaît pas sur le calendrier, c'est pénible ») : un disque noir
  // sur le cadre noir ne se voyait pas, et seule sa première lune était noire. Toute sa durée est maintenant une bande
  // violette sous les mois, et chacune de ses lunes est cerclée de clair.
  const lnB = luneNoire && jour >= luneNoire.annonce ? luneNoire : null;
  if (lnB) {
    const f0 = Math.max(lnB.jour, base), f1 = Math.min(lnB.fin ?? lnB.jour + 8, base + JOURS_AN);
    if (f1 > f0) {
      const r = 7.5 * scale, a0 = Math.max(bx, xa(f0) - r), a1 = Math.min(bx + bw, xa(f1) + r * 0.4);
      g.save();
      g.fillStyle = "rgba(104,72,190,0.55)";
      g.strokeStyle = "rgba(205,188,255,0.95)";
      g.lineWidth = 1.2 * scale;
      g.beginPath();
      g.roundRect(a0, ly - r, a1 - a0, r * 2, r);
      g.fill();
      g.stroke();
      g.restore();
    }
  }
  for (const { d: dAbs, sang } of lunesAbs) {
    if (dAbs < base || dAbs >= base + JOURS_AN) continue;
    const xl = xa(dAbs);
    // C465 : Lune Noire et chaîne qui s'assombrit avant elle
    const ln = luneNoire && jour >= luneNoire.annonce ? luneNoire : null;
    const noire = !!ln && (Math.abs(dAbs - ln.jour) < 4 || (ln.fin !== undefined && dAbs > ln.jour && dAbs < ln.fin));
    const avantN = ln && !noire ? ln.jour - dAbs : -1;
    const sombre = avantN > 0 && avantN <= NOIRE_MOIS ? 0.92 * (1 - avantN / NOIRE_MOIS) + 0.08 : 0;
    if (noire) {
      const venu = Math.abs(dAbs - ln!.jour) < 4; // D219 : noire dès que sa date est connue ; la première pulse
      if (venu) {
        // auréole sombre qui pulse
        const pu = 0.5 + 0.5 * Math.sin(tReel * 2.4);
        const R = (10 + 3 * pu) * scale;
        const hg = g.createRadialGradient(xl, ly, 0, xl, ly, R);
        hg.addColorStop(0, `rgba(190,165,255,${(0.6 + 0.35 * pu).toFixed(2)})`);
        hg.addColorStop(0.6, `rgba(150,115,255,${(0.3 + 0.3 * pu).toFixed(2)})`);
        hg.addColorStop(1, "rgba(150,115,255,0)");
        g.fillStyle = hg;
        g.beginPath();
        g.arc(xl, ly, R, 0, Math.PI * 2);
        g.fill();
      }
      const rn = (venu ? 5.6 : 4.4) * scale;
      lune(g, xl, ly, rn, 0.5, false, 1);
      g.strokeStyle = "#efe8ff";
      g.lineWidth = (venu ? 1.6 : 1.1) * scale;
      g.beginPath();
      g.arc(xl, ly, rn, 0, Math.PI * 2);
      g.stroke();
      continue;
    }
    if (sombre > 0) {
      lune(g, xl, ly, 4.6 * scale, 0.5, false, sombre);
      continue;
    }
    {
      // halo : rouge pour la lune de sang, pâle pour les pleines lunes blanches
      const hg = g.createRadialGradient(xl, ly, 0, xl, ly, 9 * scale);
      hg.addColorStop(0, sang ? "rgba(230,60,40,0.55)" : "rgba(236,232,255,0.35)");
      hg.addColorStop(1, sang ? "rgba(230,60,40,0)" : "rgba(236,232,255,0)");
      g.fillStyle = hg;
      g.beginPath();
      g.arc(xl, ly, 9 * scale, 0, Math.PI * 2);
      g.fill();
    }
    lune(g, xl, ly, 4.6 * scale, 0.5, sang);
  }
  // C366 (Thomas, 2026-12-20 15 h 28) : l'échéance de l'objectif n'est plus un chevron qu'on prend pour le curseur du
  // jour, mais un « ! » posé entre les lettres de deux mois (sur la limite de mois la plus proche), loin des lunes
  if (echeanceFrise !== null) {
    const ex = xd(Math.round(echeanceFrise / 30) * 30);
    const ey = by + bh / 2;
    const r = 6.2 * scale;
    g.save();
    g.fillStyle = "rgba(14,12,24,.92)";
    g.strokeStyle = "#ffd678";
    g.lineWidth = 1.3 * scale;
    g.beginPath();
    g.arc(ex, ey, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#ffd678";
    g.font = `bold ${Math.round(10 * scale)}px Georgia, serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("!", ex, ey + 0.5 * scale);
    g.restore();
  }
  // curseur du jour
  const cx = xa(jour);
  g.strokeStyle = "rgba(255,214,120,1)";
  g.lineWidth = 2 * scale;
  g.beginPath();
  g.moveTo(cx, by - 3 * scale);
  g.lineTo(cx, ly + 6 * scale);
  g.stroke();
  g.restore();
}

/** Centre et rayon de la grande lune (l'âge y arrive, D385). */
export function placeGrandeLune(left: number, top: number, scale: number, kt = 1): [number, number, number] {
  const h = 62 * scale, r = Math.min(22 * scale * (kt !== 1 ? 1.2 : 1), h * 0.42);
  return [left + 9 * scale + r, top + h / 2, r];
}

/**
 * Grande lune en haut à gauche, collée au cadre comme la frise : la phase du jour, son halo la nuit de pleine lune,
 * rouge pour la lune de sang, et le nombre de jours avant la prochaine pleine lune.
 */
export function drawGrandeLune(g: CanvasRenderingContext2D, jour: number, nuit: number, left: number, top: number, scale: number, kt = 1, age = 0): void {
  // v0.0.8 : même hauteur que la frise (62) et même ligne de haut ; le texte passe à droite de la lune
  const h = 62 * scale;
  const w = 140 * scale;
  // C545 (fil MENUS, 2026-12-22) : sur téléphone, lune et date environ +20 %
  const tg = kt !== 1 ? 1.2 : 1;
  const [cx, cy, r] = placeGrandeLune(left, top, scale, kt);
  const sang = estLuneDeSang(jour);
  // C396 (Thomas, 2026-12-20 18 h 42) : plus de clignotement blanc/rouge ; le mois d'une lune de sang, la lune rougit
  // peu à peu jusqu'à la nuit de sang, puis pâlit en quelques jours
  const jAv = joursAvantPleineLune(jour);
  const depuis = 29.53 - jAv;
  let rouge = estLuneDeSang(jour + jAv) ? Math.max(0, 1 - jAv / 29.53) : 0;
  if (depuis < 4 && estLuneDeSang(jour - depuis)) rouge = Math.max(rouge, 1 - depuis / 4);
  // C465 : le mois de la Lune Noire, la grande lune noircit au lieu de rougir
  let noir = 0;
  if (estLuneNoire(jour + jAv)) { noir = rouge; rouge = 0; }
  else if (depuis < 4 && estLuneNoire(jour - depuis)) { noir = rouge; rouge = 0; }
  g.save();
  void w;
  if (nuit > 0.01) {
    const hg = g.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 2.4);
    hg.addColorStop(0, noir > 0 ? mel([240, 236, 220, 0.45 * nuit], [20, 14, 40, 0.8 * nuit], noir) : mel([240, 236, 220, 0.45 * nuit], [230, 50, 36, 0.6 * nuit], rouge));
    hg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = hg;
    g.beginPath();
    g.arc(cx, cy, r * 2.4, 0, Math.PI * 2);
    g.fill();
  }
  lune(g, cx, cy, r, phaseLune(jour), rouge, noir * 0.9);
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
  if (age >= 1) chiffreAge(g, cx, cy, r, phaseLune(jour), rouge, noir * 0.9, age);
  const jl = joursAvantPleineLune(jour);
  const prochaineSang = estLuneDeSang(jour + jl);
  const prochaineNoire = estLuneNoire(jour + jl) || (nuit > 0.5 && estLuneNoire(jour));
  // prise en main : tant que la pleine lune n'est pas allumée, la saison à la place (mission 1 : été figé)
  const titre = !REGLAGES.lunes ? tr(SAISON_NOM[saisonDu(jour)]) : prochaineNoire ? tr("Lune Noire") : nuit > 0.5 ? tr(sang ? "Lune de sang" : "Pleine lune") : tr(prochaineSang ? "Lune de sang" : "Pleine lune");
  const tx = cx + r + 12 * scale;
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillStyle = prochaineNoire ? "#c9c2ea" : prochaineSang || (sang && nuit > 0.5) ? "#ff9a86" : "#f6eedc";
  g.font = `${Math.round(13 * scale * kt * tg)}px Georgia, serif`;
  {
    const dispo = g.canvas.width / (g.getTransform().a || 1) - tx - 8 * scale;
    let f = 13 * scale * kt * tg;
    while (f > 8 && g.measureText(titre).width > dispo) {
      f -= 0.5;
      g.font = `${f}px Georgia, serif`;
    }
  }
  // plus de décompte en jours (Thomas, 2026-12-16 : « pour gagner de la place »)
  g.fillText(titre, tx, top + h * 0.64);
  // date du jour, en haut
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
  // Thomas, 2026-12-22 10 h 37 (version A) : « An 2 · janvier », sans le jour ; l'âge est dans la lune
  const date = `${tr("An")} ${anneeDu(jour) + 1} · ${tr(MOIS[moisDu(jour)])}`;
  ajuster(date, 11 * scale * kt * tg);
  g.fillText(date, tx, top + h * 0.34);
  g.restore();
}
