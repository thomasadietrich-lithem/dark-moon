/**
 * Onglet « Statistiques » de l'écran de fin (maquette v2 validée par Thomas, 2026-12-22) : courbe au choix, chiffres de
 * la partie, production totale, et comparaison avec sa partie précédente. Jamais de nombre
 * de joueurs, de classement ni de mention du robot (Thomas, 2026-12-23).
 */
import { comparer, place, type PartiePassee, type Point, type Reglette } from "../core/releves";
import { getLang, tr } from "../i18n/i18n";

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
  objectifs: number;
  total: number;
  peurActive: boolean;
  influenceActive: boolean;
  /** Partie précédente sur la même mission ou la même intrigue ; absente à la première. */
  precedente?: PartiePassee;
}

type Serie = "peur" | "pop" | "or" | "factions" | "a" | "m" | "c";
const COL: Record<Exclude<Serie, "factions">, number> = { peur: 1, pop: 2, or: 3, a: 4, m: 5, c: 6 };
const TRAIT: Record<Exclude<Serie, "factions">, string> = { peur: "#8e2219", pop: "#6a4a28", or: "#94690f", a: "#94690f", m: "#3d5f80", c: "#7d4593" };
const NOM: Record<Serie, string> = { peur: "Peur", pop: "Habitants", or: "Or", factions: "Factions", a: "Aristocrates", m: "Miliciens", c: "Clergé" };
const ANNEES = ["1re année", "2e année", "3e année", "4e année", "5e année"];
/** Codes des pictos de ressource (voir pictostexte.ts). */
const PICTO: Record<string, string> = { or: "g", nourriture: "f", bois: "w", argile: "b", pierre: "s", fer: "i" };

const nb = (n: number): string => Math.round(n).toLocaleString(getLang() === "fr" ? "fr-FR" : "en-US");

const LIVRE = '<svg viewBox="0 0 24 24"><path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/></svg>';
const GRAPHE = '<svg viewBox="0 0 24 24"><path d="M4 4v16h16"/><path d="M7 15l4-5 3 3 5-7"/></svg>';

export const CSS_FIN_STATS = `
.m5 .fin .st-og{position:absolute;top:13px;background:none;border:0;border-bottom:2px solid transparent;padding:6px 4px 3px;font:17px 'IM Fell English SC',Georgia,serif;color:#5a4128;display:flex;gap:7px;align-items:center;opacity:.8;cursor:pointer}
.m5 .fin .st-og::after{content:'';position:absolute;inset:-12px -14px -10px}
.m5 .fin .st-og svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.m5 .fin .st-og.g{left:30px}.m5 .fin .st-og.d{right:30px}
.m5 .fin .st-og.on{color:#3a2a1a;border-bottom-color:#8e2219;opacity:1}
.m5 .fin:not(.stat)>.stf{display:none}
.m5 .fin.stat>*:not(.st-og):not(h2):not(.stf):not(.act){display:none!important}
.m5 .fin.parch.stat{padding:6px 30px 9px;gap:6px}
.m5 .fin.stat .st-og{top:1px}
.m5 .fin.parch.stat h2{font-size:25px}
.m5 .fin.stat .act .btn{padding-top:4px;padding-bottom:4px}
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
.m5 .stf .duo{display:grid;grid-template-columns:176px 1fr;gap:8px}
.m5 .stf .duo.seul{grid-template-columns:1fr}
.m5 .stf .duo .bl{padding:5px 10px 6px}
.m5 .stf .tit{font:14px 'IM Fell English SC',Georgia,serif;color:#5a4128;margin-bottom:2px}
.m5 .stf .rec{display:grid;grid-template-columns:repeat(2,1fr);gap:0 4px}
.m5 .stf .seul .rec{grid-template-columns:repeat(6,1fr)}
.m5 .stf .rec div{display:flex;align-items:center;gap:4px;font-size:16px}
.m5 .stf .rec canvas.pt{width:23px!important;height:23px!important}
.m5 .stf .phr{display:flex;align-items:baseline;gap:8px;line-height:1.05;font-size:21px}
.m5 .stf .phr em{font-style:normal;color:#8e2219;font-size:25px}
.m5 .stf .phr small{margin-left:auto;font-size:12.5px;color:#5a4128}
.m5 .stf .rgs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:20px;margin-top:8px}
.m5 .stf .rg .h{display:flex;justify-content:space-between;font-size:13px;color:#4a3420;line-height:1}
.m5 .stf .rg .h b{font-weight:normal;font-size:14px;color:#2a1f16}
.m5 .stf .rg .r{position:relative;height:4px;border-radius:2px;background:rgba(90,60,30,.35);margin:9px 6px 8px}
.m5 .stf .rg .r i{position:absolute;top:-5px;width:2px;height:14px;margin-left:-1px;background:#5a4128}
.m5 .stf .rg .r u{position:absolute;top:-4px;width:12px;height:12px;margin-left:-6px;border-radius:50%;box-shadow:0 0 0 2px #f0e5ca}
.m5 .stf .rg .p{font-size:12.5px;color:#4a3420;text-align:center;line-height:1}
`;

/** Les deux onglets, de part et d'autre du titre. */
export function ongletsHtml(): string {
  return `<button class="st-og g on" data-st="recit">${LIVRE}${tr("Le récit")}</button><button class="st-og d" data-st="stat">${GRAPHE}${tr("Statistiques")}</button>`;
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

const NOM_REGLETTE: Record<Reglette["quoi"], string> = { jours: "Durée", objectifs: "Objectifs", morts: "Morts", peur: "Peur au pire" };

function comparatif(s: StatsPartie, victoire: boolean): string {
  if (!s.precedente) return "";
  const c = comparer({ ...s, victoire }, s.precedente);
  const phrase = { mieux: "Mieux que votre", egal: "À égalité avec votre", derriere: "Derrière votre" }[c.issue];
  const valeur = (x: Reglette, v: number) => (x.quoi === "peur" ? `${v} %` : x.quoi === "jours" ? `${nb(v)} ${tr("j")}` : nb(v));
  const rg = c.reglettes.map((x) => {
    const p = place(x);
    return `<div class="rg"><div class="h"><span>${tr(NOM_REGLETTE[x.quoi])}</span><b>${valeur(x, x.moi)}${x.total ? ` ${tr("sur")} ${x.total}` : ""}</b></div><div class="r"><i style="left:${p.repere * 100}%"></i><u style="left:${p.moi * 100}%;background:${p.signe > 0 ? "#35602a" : p.signe < 0 ? "#8e2219" : "#8a6c48"}"></u></div><div class="p">${tr("avant :")} ${valeur(x, x.repere)}</div></div>`;
  });
  return `<div class="bl"><div class="phr"><span>${tr(phrase)} <em>${tr("partie précédente")}</em></span></div><div class="rgs">${rg.join("")}</div></div>`;
}

export function statsFinHtml(s: StatsPartie, victoire: boolean, cause: string | null): string {
  const l = series(s, cause);
  const chf: [string, string][] = [
    [`${Math.max(1, Math.round(s.secondes / 60))} min`, "de jeu"], [nb(s.jours), "jours"], [nb(s.terres), "terres tenues"],
    ...(s.combats + s.bandes > 0 ? ([[nb(s.combats), s.combats > 1 ? "combats" : "combat"], [nb(s.bandes), s.bandes > 1 ? "bandes détruites" : "bande détruite"]] as [string, string][]) : []),
    [nb(s.morts), s.morts > 1 ? "morts" : "mort"],
  ];
  const rec = Object.keys(PICTO).filter((k) => (s.produit[k] ?? 0) > 0).map((k) => `<div><span data-pt="${PICTO[k]}"></span>${nb(s.produit[k])}</div>`);
  const cmp = comparatif(s, victoire);
  return `<div class="stf"><div class="bl crb"><div class="pil">${l.map((k, i) => `<button data-serie="${k}"${i ? "" : ' class="on"'}>${tr(NOM[k])}</button>`).join("")}<span class="leg">${legende(s, l[0])}</span></div><div class="gr">${graphe(s, l[0], cause === "faction")}</div></div>
<div class="bl chf">${chf.map(([a, b]) => `<div><b>${a}</b><span>${tr(b)}</span></div>`).join("")}</div>
<div class="duo${cmp ? "" : " seul"}"><div class="bl"><div class="tit">${tr("Production totale")}</div><div class="rec">${rec.join("")}</div></div>${cmp}</div></div>`;
}

export function brancherStats(fin: HTMLElement, s: StatsPartie, cause: string | null): void {
  const og = fin.querySelectorAll<HTMLElement>("[data-st]");
  og.forEach((b) => (b.onclick = () => {
    fin.classList.remove("ecrit");
    fin.classList.toggle("stat", b.dataset.st === "stat");
    og.forEach((x) => x.classList.toggle("on", x === b));
  }));
  const pil = fin.querySelectorAll<HTMLElement>("[data-serie]");
  pil.forEach((b) => (b.onclick = () => {
    const k = b.dataset.serie as Serie;
    pil.forEach((x) => x.classList.toggle("on", x === b));
    fin.querySelector(".gr")!.innerHTML = graphe(s, k, cause === "faction" && (k === "a" || k === "m" || k === "c"));
    fin.querySelector(".leg")!.innerHTML = legende(s, k);
  }));
}
