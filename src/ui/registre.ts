/**
 * Mise en page « Registre du greffier » (choix de Thomas, 2026-12-17, mise en page A : les menus actuels faisaient « IA »).
 * Maquettes : claude/maquettes_menus/a_evt.html et a_q.html ; détail dans BRIEF_EVENEMENTS.md, « Mise en page des menus ».
 * Papier crème au bord déchiré (filtre SVG sur le fond seulement, jamais sur le texte), grain en multiply, marge rouge,
 * numéros romains dans la marge, polices IM Fell English (embarquées, pas de chargement en ligne), sceau de cire.
 */
import { tr } from "../i18n/i18n";
import { JOURS_AN, JOURS_MOIS, MOIS } from "../core/calendrier";

declare const __POLICES__: Record<string, string>;
declare const __VIGNETTE__: string;

export const VIGNETTE = typeof __VIGNETTE__ === "string" ? __VIGNETTE__ : "";

/** Encre : vert si c'est bon pour le royaume, rouge sinon. */
export const ENCRE_BONNE = "#3f6b2a", ENCRE_MAUVAISE = "#9b2a1e";

let pose = false;

/** Pose une fois les polices, le filtre de bord déchiré et la feuille de style commune. */
export function poserRegistre(): void {
  if (pose || typeof document === "undefined") return;
  pose = true;
  const P = typeof __POLICES__ === "object" ? __POLICES__ : {};
  const face = (fam: string, src: string | undefined, style = "normal", poids = 400): string =>
    src ? `@font-face{font-family:'${fam}';src:url(${src}) format('woff2');font-style:${style};font-weight:${poids};font-display:block}` : "";
  const grain = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' seed='4'/><feColorMatrix values='0 0 0 0 .45  0 0 0 0 .35  0 0 0 0 .2  0 0 0 .35 0'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>")`;
  const taches = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600'><filter id='b'><feTurbulence type='fractalNoise' baseFrequency='.012' numOctaves='4' seed='9'/><feColorMatrix values='0 0 0 0 .55  0 0 0 0 .42  0 0 0 0 .25  0 0 0 .5 -.12'/></filter><rect width='800' height='600' filter='url(%23b)'/></svg>")`;
  const css = document.createElement("style");
  css.textContent = `
${face("IM Fell English", P.fell)}
${face("IM Fell English", P.fell_it, "italic")}
${face("IM Fell English SC", P.fell_sc)}
${face("Cormorant Garamond", P.cormorant_600, "normal", 600)}
.reg{position:relative;box-sizing:border-box;font-family:'IM Fell English',Georgia,serif;color:#2a1f16;padding:28px 40px 32px 82px}
.reg::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,#efe3c6 0%,#e6d5b0 62%,#c9ae80 100%);box-shadow:0 18px 50px rgba(0,0,0,.7);filter:url(#dmBord)}
.reg::after{content:'';position:absolute;left:60px;top:0;bottom:0;width:1px;background:#a33a2a;opacity:.5;pointer-events:none}
.reg>*{position:relative}
.reg>.taches,.reg>.grain{position:absolute;inset:0;pointer-events:none;mix-blend-mode:multiply}
.reg>.grain{opacity:.55;background-image:${grain}}
.reg>.taches{background-image:${taches};background-size:cover}
.reg .hd{display:flex;justify-content:space-between;gap:16px;font-family:'IM Fell English SC',Georgia,serif;font-size:14px;letter-spacing:.06em;color:#6b5136}
.reg h1{font-style:italic;font-weight:normal;font-size:38px;margin:4px 0 10px;color:#2a1f16;line-height:1.05}
.reg .n{font-family:'IM Fell English SC',Georgia,serif;color:#8a6c48;position:absolute;left:-46px;width:30px;text-align:right;font-size:18px}
.reg .sceau{position:absolute;right:28px;bottom:-24px;width:62px;height:62px;border-radius:50%;background:radial-gradient(circle at 38% 35%,#c0473a,#7d1b14 65%,#5c120d);box-shadow:0 3px 6px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;color:#e6b3a2;font-family:'IM Fell English SC',Georgia,serif;font-size:23px;pointer-events:none}
.reg .bien{color:${ENCRE_BONNE}}.reg .mal{color:${ENCRE_MAUVAISE}}
@media (max-height:520px),(max-width:700px){
  .reg{padding:16px 22px 22px 56px}
  .reg::after{left:40px}
  .reg h1{font-size:26px;margin:2px 0 6px}
  .reg .hd{font-size:12px}
  .reg .n{left:-38px;font-size:15px}
  .reg .sceau{width:46px;height:46px;font-size:18px;bottom:-14px;right:16px}
}`;
  document.head.appendChild(css);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.position = "absolute";
  svg.innerHTML = "<filter id='dmBord'><feTurbulence baseFrequency='.04' numOctaves='3' seed='3' result='t'/><feDisplacementMap in='SourceGraphic' in2='t' scale='8'/></filter>";
  document.body.appendChild(svg);
}

/** Une feuille de registre vide : papier, taches, grain et sceau. */
export function feuille(classe: string): HTMLDivElement {
  poserRegistre();
  const f = document.createElement("div");
  f.className = `reg ${classe}`;
  for (const k of ["taches", "grain"]) {
    const d = document.createElement("div");
    d.className = k;
    f.appendChild(d);
  }
  return f;
}

export function sceau(lettre = "D"): HTMLDivElement {
  const s = document.createElement("div");
  s.className = "sceau";
  s.textContent = lettre;
  return s;
}

const ROM: [number, string][] = [[10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
/** Numéro romain en minuscules (i, ii, iii…), comme dans la marge d'un registre. */
export function romain(n: number): string {
  let s = "";
  for (const [v, r] of ROM) while (n >= v) {
    s += r;
    n -= v;
  }
  return s;
}

/** Date à la manière du greffier : « Mi-juin, an premier ». */
export function dateRegistre(jour: number): string {
  const j = ((jour % JOURS_AN) + JOURS_AN) % JOURS_AN;
  const m = Math.floor(j / JOURS_MOIS), d = j % JOURS_MOIS;
  const mois = tr(MOIS[m]);
  const quand = d < 10 ? tr("Début {m}") : d < 20 ? tr("Mi-{m}") : tr("Fin {m}");
  const an = [tr("an premier"), tr("an deuxième"), tr("an troisième"), tr("an quatrième")][Math.min(3, Math.floor(jour / JOURS_AN))];
  const t = quand.replace("{m}", mois);
  return `${t.charAt(0).toUpperCase()}${t.slice(1)}, ${an}`;
}
