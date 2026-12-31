/**
 * Onglet « Statistiques » de l'écran de fin (maquette v2 validée par Thomas, 2026-12-22) : courbe au choix, chiffres de
 * la partie, production totale. Jamais de nombre de joueurs, de classement ni de mention du robot (Thomas, 2026-12-23).
 */
import { type Point } from "../core/releves";
import type { Moralite } from "../core/moralite";
import type { Place } from "../core/score";
import { getLang, tr } from "../i18n/i18n";
import { htmlPictos } from "./pictostexte";

export interface StatsPartie {
  points: Point[];
  lunes: number[];
  secondes: number;
  jours: number;
  terres: number;
  combats: number;
  bandes: number;
  morts: number;
  peurMax: number;
  produit: Record<string, number>;
  peurActive: boolean;
  influenceActive: boolean;
  /** À la fin de la partie : Peur, et influence des trois factions (aristocrates, miliciens, clergé). */
  peur: number;
  factions: [number, number, number];
  /** D339 : onglet « Vos choix » ; null si aucun choix ne compte. */
  morale: Moralite | null;
}

type Serie = "peur" | "pop" | "or" | "factions" | "a" | "m" | "c";
const COL: Record<Exclude<Serie, "factions">, number> = { peur: 1, pop: 2, or: 3, a: 4, m: 5, c: 6 };
const TRAIT: Record<Exclude<Serie, "factions">, string> = { peur: "#8e2219", pop: "#6a4a28", or: "#94690f", a: "#94690f", m: "#3d5f80", c: "#7d4593" };
const NOM: Record<Serie, string> = { peur: "Peur", pop: "Habitants", or: "Or", factions: "Factions", a: "Aristocrates", m: "Miliciens", c: "Clergé" };
const ANNEES = ["1re année", "2e année", "3e année", "4e année", "5e année"];
/** Codes des pictos de ressource (voir pictostexte.ts). */
const PICTO: Record<string, string> = { or: "g", nourriture: "f", bois: "w", argile: "b", pierre: "s", fer: "i" };

const nb = (n: number): string => Math.round(n).toLocaleString(getLang() === "fr" ? "fr-FR" : "en-US");

const FLECHE = '<svg viewBox="0 0 24 24"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>';
const CRANE = '<svg viewBox="0 0 24 24"><path d="M12 3a7.5 7.5 0 0 0-7.5 7.5c0 2.5 1.2 4.2 3 5.3V19h9v-3.2c1.8-1.1 3-2.8 3-5.3A7.5 7.5 0 0 0 12 3z" fill="currentColor" fill-opacity=".25"/><circle cx="9" cy="11" r="1.6" fill="currentColor"/><circle cx="15" cy="11" r="1.6" fill="currentColor"/></svg>';
const BALANCE = '<svg viewBox="0 0 24 24"><path d="M12 4v16M7 20h10M4 7h16M4 7l-3 7h6zM20 7l-3 7h6z"/></svg>';
const GRAPHE = '<svg viewBox="0 0 24 24"><path d="M4 4v16h16"/><path d="M7 15l4-5 3 3 5-7"/></svg>';

export const CSS_FIN_STATS = `
.m5 .fin .st-og{position:absolute;top:13px;background:none;border:0;border-bottom:2px solid transparent;padding:6px 4px 3px;font:17px 'IM Fell English SC',Georgia,serif;color:#5a4128;display:flex;gap:7px;align-items:center;opacity:.8;cursor:pointer}
.m5 .fin .st-og::after{content:'';position:absolute;inset:-12px -14px -10px}
.m5 .fin .st-og svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.m5 .fin .st-og.g{left:30px}.m5 .fin .st-og.d{right:30px}
.m5 .fin .st-og.on{color:#3a2a1a;border-bottom-color:#8e2219;opacity:1}
.m5 .fin:not(.stat)>.stf,.m5 .fin:not(.stat)>.st-og.rst,.m5 .fin.stat>.st-og.vc,.m5 .fin:not(.chx)>.st-og.rvc,.m5 .fin.chx>.st-og.vst,.m5 .fin:not(.chx)>.chf2{display:none}
.m5 .fin.chx>*:not(.st-og):not(.tet):not(.chf2):not(.act){display:none!important}
.m5 .chf2{display:flex;flex-direction:column;gap:6px;color:#2a1f16}
.m5 .chf2 .jm{display:flex;align-items:center;justify-content:center;gap:12px;font:15px 'IM Fell English SC',Georgia,serif;color:#5b4327;padding:2px 0 3px}
.m5 .chf2 .jm i{position:relative;width:240px;height:5px;border-radius:3px;background:linear-gradient(90deg,#8e2219,#c9b28a 50%,#3f6b3a)}
.m5 .chf2 .jm b{position:absolute;top:-5px;width:15px;height:15px;margin-left:-7px;box-sizing:border-box;border-radius:50%;background:#3a2a1a;border:2px solid #f3e6c8}
.m5 .chf2 .lc{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:16px;align-items:center;min-height:52px;box-sizing:border-box;background:rgba(255,250,236,.55);border-left:3px solid #8e2219;padding:5px 14px;font:16px/1.22 'IM Fell English',Georgia,serif;text-align:left}
.m5 .chf2 .lc.j{border-left-color:#4d7a45}
.m5 .chf2 .lc small{display:block;font:13px/1.2 'IM Fell English SC',Georgia,serif;color:#6b5133}
.m5 .chf2 .lc span{color:#4a3420}
.m5 .fin.stat>*:not(.st-og):not(.tet):not(.stf):not(.act),.m5 .fin.stat .etoiles{display:none!important}
.m5 .fin.parch.stat{padding:6px 30px 9px;gap:6px}
.m5 .fin.stat .st-og{top:1px}
.m5 .fin.parch.stat h2{font-size:25px}
.m5 .fin.stat .act .btn{padding-top:4px;padding-bottom:4px}
.m5 .fin .tet{display:flex;flex-direction:column;align-items:center;gap:6px}
.m5 .fin.parch:not(.stat){gap:9px}
/* écran allongé (téléphone) : les étoiles passent à côté du titre, l'image rétrécit ; rien ne se touche en 390 de haut */
@media (min-aspect-ratio:9/5){
.m5 .fin.parch:not(.stat){padding:10px 30px;gap:7px}
.m5 .fin.parch:not(.stat) .st-og{top:8px}
.m5 .fin .tet{flex-direction:row;justify-content:center;gap:16px}
.m5 .fin.parch .etoiles{font-size:22px;gap:6px}
.m5 .fin.parch .recit div.grav{flex-basis:104px;height:84px}
.m5 .fin.parch .recit .grav canvas.grav{width:84px;height:84px}
}
.m5 .chb{display:grid;grid-template-columns:108px 176px 1fr;height:42px;box-sizing:border-box;background:rgba(255,248,230,.35);border:1px solid rgba(90,60,30,.35);border-radius:8px;color:#2a1f16}
.m5 .fin.ecrit .chb{display:none}
.m5 .chb>div{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border-left:1px solid rgba(90,60,30,.22);line-height:1;white-space:nowrap}
.m5 .chb>div:first-child{border:0}
.m5 .chb .l{font:14px/1 'IM Fell English SC',Georgia,serif;color:#5a4128}
.m5 .chb .v{font-size:17px;display:flex;align-items:center;gap:5px}
.m5 .chb .v svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;color:#8e2219}
.m5 .chb small{font-size:14px;color:#5a4128}
.m5 .chb .gris{opacity:.55}
.m5 .chb .f{display:grid;grid-template-columns:repeat(3,1fr);align-items:center;padding:0 10px;gap:12px}
.m5 .chb .f>div{text-align:center;font-size:14px}
.m5 .chb .f b{font-weight:normal;font-size:16px}
.m5 .chb .f i{display:block;height:5px;margin-top:4px;border-radius:3px;background:rgba(90,60,30,.2);overflow:hidden}
.m5 .chb .f i u{display:block;height:100%;border-radius:3px}
.m5 .stf{display:flex;flex-direction:column;gap:6px;color:#3a2a1a}
.m5 .stf .bl{background:rgba(255,248,230,.35);border:1px solid rgba(90,60,30,.35);border-radius:8px}
.m5 .stf .crb{padding:6px 10px 3px}
.m5 .stf .pil{display:flex;align-items:center;gap:6px}
.m5 .stf .pil button{position:relative;font:13px 'IM Fell English',Georgia,serif;color:#5a4128;background:none;border:1px solid rgba(90,60,30,.35);border-radius:12px;padding:2px 11px;cursor:pointer}
.m5 .stf .pil button::after{content:'';position:absolute;inset:-7px -3px}
.m5 .stf .pil button.on{background:#4a3420;color:#f6e7c0;border-color:#4a3420}
.m5 .stf .leg{margin-left:auto;display:flex;gap:10px;font-size:13px;color:#4a3420}
.m5 .stf .leg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:4px}
.m5 .stf svg text{font-family:'IM Fell English',Georgia,serif;fill:#5a4128;font-size:12px}
.m5 .stf svg text.fort{fill:#3a2a1a;font-size:13px;paint-order:stroke;stroke:#ecdfc0;stroke-width:3px}
.m5 .stf .crb svg{display:block;width:638px;height:76px;margin-top:2px}
.m5 .stf .chf{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;padding:5px 0}
.m5 .stf .chf>div{text-align:center;border-left:1px solid rgba(90,60,30,.22);line-height:1.1}
.m5 .stf .chf>div:first-child{border:0}
.m5 .stf .chf b{display:block;font-weight:normal;font-size:21px}
.m5 .stf .chf span{font-size:12.5px;color:#5a4128}
.m5 .stf .prd{padding:5px 10px 6px}
.m5 .stf .tit{font:14px 'IM Fell English SC',Georgia,serif;color:#5a4128;margin-bottom:2px;display:flex;justify-content:space-between}
.m5 .stf .tit span{font-family:'IM Fell English',Georgia,serif}
.m5 .stf .rec{display:grid;grid-template-columns:repeat(6,1fr);gap:0 4px}
.m5 .stf .rec div{display:flex;align-items:center;gap:4px;font-size:16px}
.m5 .stf .rec canvas.pt{width:23px!important;height:23px!important}
`;

/** « Statistiques » à droite du titre ; dans cet onglet, « Retour » à gauche (D250, Thomas, 2026-12-28). */
export function ongletsHtml(choix = false): string {
  return `${choix ? `<button class="st-og g vc" data-st="chx">${BALANCE}${tr("Vos choix")}</button><button class="st-og d rvc" data-st="">${FLECHE}${tr("Retour")}</button>` : ""}<button class="st-og g rst" data-st="">${FLECHE}${tr("Retour")}</button><button class="st-og d vst" data-st="stat">${GRAPHE}${tr("Statistiques")}</button>`;
}

/** D413 (Thomas, 2026-12-31) : la même jauge dès la première page, victoire ou défaite ; la toucher ouvre « Vos choix ». */
export function jaugeFinHtml(m: Moralite | null): string {
  return m ? `<button class="jm1" data-st="chx"><span>${tr("Impitoyable")}</span><i><b style="left:${m.score}%"></b></i><span>${tr("Juste")}</span></button>` : "";
}

/** D339 : la jauge et les trois choix les plus marquants, avec ce qu'ils ont causé ; aucun mot qui juge le joueur. */
export function choixFinHtml(m: Moralite | null): string {
  if (!m) return "";
  const lignes = m.marquants.map((c) => `<div class="lc${c.v > 0 ? " j" : ""}"><div><small>${tr(c.titre)}</small>${htmlPictos(tr(c.option))}</div><span>${c.texte ? htmlPictos(tr(c.texte)) : ""}</span></div>`);
  return `<div class="chf2"><div class="jm"><span>${tr("Impitoyable")}</span><i><b style="left:${m.score}%"></b></i><span>${tr("Juste")}</span></div>${lignes.join("")}</div>`;
}

/** Les chiffres de base sous le récit : durée, Peur et influences (D250 ; grisé si pas encore en jeu dans le chapitre, C154). */
export function chiffresHtml(s: StatsPartie): string {
  const absent = (nom: string) => `<div class="gris"><span class="l">${tr(nom)}</span><small>${tr("pas encore en jeu")}</small></div>`;
  const fac = (["a", "m", "c"] as const).map((k, i) => {
    const v = Math.min(100, Math.round(s.factions[i]));
    return `<div>${tr(NOM[k])} <b>${v} %</b><i><u style="width:${v}%;background:${TRAIT[k]}"></u></i></div>`;
  });
  return `<div class="chb"><div><span class="l">${tr("Durée")}</span><span class="v">${nb(s.jours)} ${tr("jours")}</span></div>
${s.peurActive ? `<div><span class="l">${tr("Peur")}</span><span class="v">${CRANE}${Math.round(s.peur)} % <small>${tr("au pire :")} ${Math.round(s.peurMax)} %</small></span></div>` : absent("Peur")}
${s.influenceActive ? `<div class="f">${fac.join("")}</div>` : absent("Influence des factions")}</div>`;
}

/** Courbe montrée d'abord : ce qui a fait perdre, sinon la Peur, sinon les habitants. */
function series(s: StatsPartie, cause: string | null): Serie[] {
  const l: Serie[] = [...(s.peurActive ? (["peur"] as Serie[]) : []), "pop", "or", ...(s.influenceActive ? (["factions"] as Serie[]) : [])];
  if (cause === "population") return ["pop", ...l.filter((x) => x !== "pop")];
  if (cause !== "faction") return l;
  const der = s.points[s.points.length - 1];
  const gagnante = (["a", "m", "c"] as const).reduce((x, y) => (der[COL[y]] > der[COL[x]] ? y : x));
  return [gagnante, ...l];
}

function graphe(s: StatsPartie, quoi: Serie, faction: boolean): string {
  const X0 = 30, X1 = 626, Y0 = 8, Y1 = 58;
  const T = Math.max(1, s.points[s.points.length - 1][0]);
  const traces = quoi === "factions" ? (["a", "m", "c"] as const) : [quoi];
  const pct = quoi !== "pop" && quoi !== "or";
  const haut = Math.max(1, ...traces.flatMap((k) => s.points.map((p) => p[COL[k]])));
  const max = pct ? 100 : haut * 1.12;
  const x = (j: number) => X0 + ((X1 - X0) * j) / T, y = (v: number) => Y1 - ((Y1 - Y0) * Math.min(v, max)) / max;
  let o = "";
  for (const g of pct ? [0, 50, 100] : [0, haut])
    o += `<line x1="${X0}" x2="${X1}" y1="${y(g)}" y2="${y(g)}" stroke="#5a3c1e" stroke-opacity="${g ? 0.18 : 0.45}"/><text x="${X0 - 6}" y="${y(g) + 4}" text-anchor="end">${nb(g)}</text>`;
  for (const k of traces) {
    const d = "M" + s.points.map((p) => `${x(p[0]).toFixed(1)} ${y(p[COL[k]]).toFixed(1)}`).join("L");
    if (traces.length === 1) o += `<path d="${d}L${X1} ${Y1}L${X0} ${Y1}Z" fill="${TRAIT[k]}" fill-opacity=".12"/>`;
    o += `<path d="${d}" fill="none" stroke="${TRAIT[k]}" stroke-width="2" stroke-linejoin="round"/>`;
  }
  for (let a = 0; a * 360 < T; a++) {
    if (a) o += `<line x1="${x(a * 360)}" x2="${x(a * 360)}" y1="${Y1}" y2="${Y1 + 4}" stroke="#5a4128"/>`;
    if (a === 0 || T - a * 360 > T * 0.12) o += `<text x="${x(a * 360) + 5}" y="${Y1 + 16}">${tr(ANNEES[Math.min(a, ANNEES.length - 1)])}</text>`;
  }
  for (const j of s.lunes) o += `<circle cx="${x(j).toFixed(1)}" cy="${Y1}" r="4" fill="#b3271c" stroke="#e9dab8" stroke-width="1.5"/>`;
  // un seul repère écrit : le plus haut de la Peur, ou la prise de pouvoir d'une faction
  if (quoi === "peur" || faction) {
    const k = COL[quoi as "peur"];
    const p = faction ? s.points[s.points.length - 1] : s.points.reduce((u, v) => (v[k] > u[k] ? v : u));
    const px = x(p[0]), py = y(p[k]), fin = px > X0 + 170;
    const mot = faction ? tr("100 % : ils prennent le pouvoir") : `${tr("au pire :")} ${Math.round(s.peurMax)} %`;
    // sous la courbe quand elle monte tout en haut, au-dessus sinon
    o += `<circle cx="${px}" cy="${py}" r="4" fill="${TRAIT[quoi as "peur"]}" stroke="#f0e5ca" stroke-width="2"/><text class="fort" x="${px + (fin ? -10 : 10)}" y="${faction || p[k] > 85 ? py + 39 : Math.max(11, py - 4)}" text-anchor="${fin ? "end" : "start"}">${mot}</text>`;
  }
  return `<svg viewBox="0 0 638 76">${o}</svg>`;
}

function legende(s: StatsPartie, quoi: Serie): string {
  const l: [string, string][] = quoi === "factions" ? (["a", "m", "c"] as const).map((k) => [TRAIT[k], tr(NOM[k])]) : [];
  if (s.lunes.length) l.push(["#b3271c", tr("lune de sang")]);
  return l.map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join("");
}

export function statsFinHtml(s: StatsPartie, cause: string | null, place: Place | null): string {
  const l = series(s, cause);
  const chf: [string, string][] = [
    [`${Math.max(1, Math.round(s.secondes / 60))} min`, "de jeu"], [nb(s.jours), "jours"], [nb(s.terres), "terres tenues"],
    ...(s.combats + s.bandes > 0 ? ([[nb(s.combats), s.combats > 1 ? "combats" : "combat"], [nb(s.bandes), s.bandes > 1 ? "bandes détruites" : "bande détruite"]] as [string, string][]) : []),
    [nb(s.morts), s.morts > 1 ? "morts" : "mort"],
  ];
  const rec = Object.keys(PICTO).filter((k) => (s.produit[k] ?? 0) > 0).map((k) => `<div><span data-pt="${PICTO[k]}"></span>${nb(s.produit[k])}</div>`);
  return `<div class="stf"><div class="bl crb"><div class="pil">${l.map((k, i) => `<button data-serie="${k}"${i ? "" : ' class="on"'}>${tr(NOM[k])}</button>`).join("")}<span class="leg">${legende(s, l[0])}</span></div><div class="gr">${graphe(s, l[0], cause === "faction")}</div></div>
<div class="bl chf">${chf.map(([a, b]) => `<div><b>${a}</b><span>${tr(b)}</span></div>`).join("")}</div>
<div class="bl prd"><div class="tit">${tr("Production totale")}${place ? `<span>${tr("Top")} ${place.top} %${place.joueurs ? ` · ${tr("Comparé aux autres joueurs")}` : ""}</span>` : ""}</div><div class="rec">${rec.join("")}</div></div></div>`;
}

export function brancherStats(fin: HTMLElement, s: StatsPartie, cause: string | null): void {
  const og = fin.querySelectorAll<HTMLElement>("[data-st]");
  og.forEach((b) => (b.onclick = () => {
    fin.classList.remove("ecrit");
    fin.classList.toggle("stat", b.dataset.st === "stat");
    fin.classList.toggle("chx", b.dataset.st === "chx");
    og.forEach((x) => x.classList.toggle("on", !!b.dataset.st && x.dataset.st === b.dataset.st));
  }));
  const pil = fin.querySelectorAll<HTMLElement>("[data-serie]");
  pil.forEach((b) => (b.onclick = () => {
    const k = b.dataset.serie as Serie;
    pil.forEach((x) => x.classList.toggle("on", x === b));
    fin.querySelector(".gr")!.innerHTML = graphe(s, k, cause === "faction" && (k === "a" || k === "m" || k === "c"));
    fin.querySelector(".leg")!.innerHTML = legende(s, k);
  }));
}
