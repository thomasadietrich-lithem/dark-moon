/**
 * Succès de l'écran de fin (maquettes ecran_fin/classement_v3 et lecture_succes_v1, Thomas, 2026-12-23) : trois places,
 * la rangée glisse au-delà ; toucher un succès l'ouvre en grand sur le même parchemin, avec le moins de texte possible.
 */
import type { Place } from "../core/score";
import type { SuccesGagne, SuccesVu } from "../core/succes";
import { CAMPAGNES, PALIERS, SUCCES, type Campagne, type Palier } from "../data/succes";
import { getLang, tr } from "../i18n/i18n";

declare const __SUCCES__: Record<string, string>;
const IMAGES = typeof __SUCCES__ === "object" ? __SUCCES__ : {};
const METAL: Record<Palier, [string, string, string]> = {
  cuivre: ["#ffc59a", "#c8703a", "#7a3a14"], argent: ["#ffffff", "#c9d2dc", "#6c7784"], or: ["#fff3b0", "#e8b030", "#8a5a0c"], sang: ["#fff3b0", "#e8b030", "#8a5a0c"],
};
const FLECHE = '<svg viewBox="0 0 14 22"><path d="M3 3l8 8-8 8"/></svg>';
const pourcent = (n: number): string => (getLang() === "fr" ? `${n}\u00a0%` : `${n}%`);
export const nb = (n: number): string => n.toLocaleString(getLang() === "fr" ? "fr-FR" : "en-US");

export const CSS_SUCCES = `
.m5 .fin .scs{position:relative;box-sizing:border-box;height:104px;background:rgba(255,248,230,.35);border:1px solid rgba(90,60,30,.35);border-radius:8px}
.m5 .fin.ecrit .scs,.m5 .fin.ecrit .nv{display:none}
.m5 .nv{display:grid;grid-template-columns:292px 1fr;gap:8px}
.m5 .nv .scs .ran{left:8px;right:8px;width:auto;margin:0}.m5 .nv .scs.plus .ran{left:26px;right:26px}
.m5 .nv .scs .fl{width:26px}.m5 .nv .scs .fl.p{left:0}.m5 .nv .scs .fl.n{right:0}
.m5 .mqx{height:104px;box-sizing:border-box;padding:0 20px;display:flex;flex-direction:column;justify-content:center;align-items:center;background:rgba(255,248,230,.35);border:1px solid rgba(90,60,30,.35);border-radius:8px;color:#2a1f16;font:18px/1.1 'IM Fell English',Georgia,serif}
.m5 .mqx em{font-style:normal;color:#8e2219;font-size:35px;line-height:1}
.m5 .mqx .r{position:relative;align-self:stretch;height:6px;border-radius:3px;background:rgba(90,60,30,.25);margin-top:12px}
.m5 .mqx .r i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:#8e2219}
.m5 .mqx .r u{position:absolute;top:-4px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#8e2219;box-shadow:0 0 0 2px #f0e5ca}
.m5 .scs .t{position:absolute;left:0;right:0;top:2px;text-align:center;font:14px 'IM Fell English SC',Georgia,serif;color:#5a4128;letter-spacing:.03em}
.m5 .scs .ran{position:absolute;left:50%;width:480px;margin-left:-240px;top:15px;bottom:1px;padding-top:4px;display:flex;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x mandatory}
.m5 .scs .ran::-webkit-scrollbar{display:none}
.m5 .scs .s{flex:0 0 33.333%;display:flex;flex-direction:column;align-items:center;gap:1px;scroll-snap-align:start;background:none;border:0;padding:0 2px;font:14px/.95 'IM Fell English',Georgia,serif;color:#3a2a1a;text-align:center}
.m5 .scs button.s{cursor:pointer}
.m5 .scs .v{width:48px;height:48px;margin:3px;border-radius:50%;border:1.5px dashed rgba(90,60,30,.4);box-sizing:border-box}
.m5 .fin .fl{position:absolute;display:flex;align-items:center;justify-content:center;width:56px;background:none;border:0;padding:0;cursor:pointer}
.m5 .fin .fl[hidden]{display:none}
.m5 .fin .fl svg{width:16px;height:26px;fill:none;stroke:#8e2219;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.m5 .fin .fl.p svg{transform:scaleX(-1)}
.m5 .scs .fl{top:16px;bottom:0}.m5 .scs .fl.p{left:34px}.m5 .scs .fl.n{right:34px}
.m5 .fin.parch.lec{position:relative;box-sizing:border-box;min-height:350px}
.m5 .fin.lec>*:not(.lit){visibility:hidden}
.m5 .lit{position:absolute;inset:0;display:grid;grid-template-columns:250px 1fr;gap:26px;align-items:center;padding:14px 74px 58px;color:#2a1f16;touch-action:pan-y}
.m5 .lit .g{display:flex;justify-content:center}
.m5 .fin.parch .lit h3{margin:0 0 6px;font:normal 28px/1.05 'IM Fell English SC',Georgia,serif;color:#3a2a1a;letter-spacing:0;text-transform:none}
.m5 .lit p{margin:0;font-size:19px;line-height:1.3;opacity:1}
.m5 .lit .crs{display:flex;gap:20px;margin-top:16px}
.m5 .lit .crs div{text-align:center;font-size:15px;line-height:1.1}
.m5 .lit .crs svg{display:block;width:46px;margin-bottom:2px}
.m5 .lit .crs .no{color:#7d6547}.m5 .lit .crs .no svg{filter:grayscale(1);opacity:.3}
.m5 .lit .av{margin-top:12px;font-size:17px}
.m5 .lit .av div{height:6px;border-radius:3px;background:rgba(90,60,30,.25);margin-top:5px;width:244px;overflow:hidden}
.m5 .lit .av i{display:block;height:100%;background:#8e2219}
.m5 .lit .fl{top:0;bottom:50px}.m5 .lit .fl.p{left:8px}.m5 .lit .fl.n{right:8px}
.m5 .lit .bas{position:absolute;left:0;right:0;bottom:13px;display:flex;justify-content:center}
.m5 .lit .pts{position:absolute;left:0;right:0;top:18px;display:flex;gap:7px;justify-content:center}
.m5 .lit .pts i{width:7px;height:7px;border-radius:50%;background:rgba(90,60,30,.28)}.m5 .lit .pts i.on{background:#8e2219}
.m5 .sj{position:relative;width:var(--s);height:var(--s);flex:none}
.m5 .sj .pap{position:absolute;inset:0;border-radius:50%;background:radial-gradient(ellipse at 40% 38%,#f3e8cf,#e8d8b5 58%,#c9ad7e 88%,#a8865a);filter:url(#sjdech) drop-shadow(0 2px 3px rgba(0,0,0,.45))}
.m5 .sj>svg{position:absolute;inset:0;width:100%;height:100%}
.m5 .sj .im{position:absolute;left:13%;top:13%;width:74%;height:74%;border-radius:50%;background-size:cover;background-position:center;mix-blend-mode:multiply;filter:sepia(.75) saturate(1.1) contrast(1.05);-webkit-mask-image:radial-gradient(circle,#000 58%,transparent 71%);mask-image:radial-gradient(circle,#000 58%,transparent 71%)}
.m5 .sj .im.sang{filter:sepia(.35) saturate(1.4) contrast(1.05)}
.m5 .sj .im.cache{display:grid;place-items:center;font:calc(var(--s)*.46)/1 'IM Fell English',Georgia,serif;color:#4a3420}.m5 .sj .im.cache::before{content:"?"}
.m5 .sj .im.def{filter:grayscale(1) sepia(.35) contrast(1.15) brightness(.95)}
.m5 .sj .co{position:absolute;left:50%;top:66.5%;width:46%;transform:translateX(-50%);filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.45))}
.m5 .sj .co svg{display:block;width:100%}
.m5 .lit .g.gris .sj{filter:grayscale(1);opacity:.55}
`;

/** Bord déchiré des jetons : à poser une fois dans tout écran qui en montre. */
export const FILTRE_JETON = '<svg width="0" height="0" style="position:absolute"><filter id="sjdech"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></svg>';

let uid = 0;
/** Hauteur d'un cercle de rayon r centré sur le jeton, à l'abscisse x : le bas de la couronne épouse la pastille. */
const arc = (r: number, x: number): string => (-41 + Math.sqrt(r * r - (x - 50) ** 2)).toFixed(1);

/** Couronne pleine du métal du palier ; joyaux rouges au dernier. */
function couronne(palier: Palier): string {
  const id = `sc${uid++}`, [c1, c2, c3] = METAL[palier], g = `url(#${id}m)`, e = "#2a1f16";
  const joyau = palier === "sang" ? `url(#${id}r)` : g;
  const perle = (x: number, y: number, r: number) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${joyau}" stroke="${e}" stroke-width="2"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.38}" r="${r * 0.3}" fill="#fff" opacity=".8"/>`;
  return `<svg viewBox="-3 -3 106 74"><defs><linearGradient id="${id}m" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".45" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient><radialGradient id="${id}r" cx=".38" cy=".35"><stop offset="0" stop-color="#ffb0a0"/><stop offset=".5" stop-color="#c3121c"/><stop offset="1" stop-color="#5a0308"/></radialGradient></defs>`
    + `<path d="M5,${arc(101, 5)} L6,34 L23,50 L35,24 L50,44 L65,24 L77,50 L94,34 L95,${arc(101, 95)} A101,101 0 0 1 5,${arc(101, 5)}Z" fill="${g}" stroke="${e}" stroke-width="2.6" stroke-linejoin="round"/>`
    + `<path d="M9,40 L22,52 L35,30" fill="none" stroke="#fff" stroke-width="1.4" opacity=".45" stroke-linejoin="round"/><path d="M9,${arc(95, 9)} A95,95 0 0 0 91,${arc(95, 91)}" fill="none" stroke="${e}" stroke-width="1.4" opacity=".75"/>`
    + perle(6, 29, 5.2) + perle(94, 29, 5.2) + perle(35, 19, 5.8) + perle(65, 19, 5.8)
    + `<path d="M50,10 L57,26 L50,42 L43,26Z" fill="${joyau}" stroke="${e}" stroke-width="2" stroke-linejoin="round"/>`
    + [27, 50, 73].map((x) => `<circle cx="${x}" cy="${arc(98, x)}" r="2.1" fill="${e}" opacity=".7"/>`).join("") + "</svg>";
}

/**
 * Bandeau courbe de la campagne, en haut du jeton. En petit (écran de fin), la couleur seule ; dans le menu, un nom plus
 * gros sur le même bandeau, pour qu'il se lise ; en grand (lecture), le nom sur le bandeau fin.
 */
function bandeau(campagne: Campagne | undefined, taille: number): string {
  if (!campagne) return "";
  const c = CAMPAGNES[campagne], id = `sb${uid++}`, menu = taille >= 80 && taille < 120;
  const r = 40, angle = Math.PI / 3, epais = menu ? 9.6 : 8.8;
  const x = r * Math.sin(angle), y = (50 - r * Math.cos(angle)).toFixed(1);
  const d = `M${(50 - x).toFixed(1)},${y} A${r},${r} 0 0 1 ${(50 + x).toFixed(1)},${y}`;
  const nom = taille < 80 ? "" : `<text font-size="${menu ? (900 / taille).toFixed(1) : 6}" letter-spacing="${menu ? 0.3 : 0.8}" fill="#f3e6c4" font-family="'IM Fell English SC',Georgia,serif" text-anchor="middle" dominant-baseline="central"><textPath href="#${id}p" startOffset="50%">${tr(c.nom)}</textPath></text>`;
  return `<svg viewBox="0 0 100 100" style="overflow:visible"><defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.haut}"/><stop offset="1" stop-color="${c.bas}"/></linearGradient><path id="${id}p" d="${d}"/></defs><path d="${d}" fill="none" stroke="#2a1f16" stroke-width="${epais + 1.6}"/><path d="${d}" fill="none" stroke="url(#${id}g)" stroke-width="${epais}"/>${nom}</svg>`;
}

export function jeton(g: SuccesGagne, taille: number): string {
  const teinte = g.id.startsWith("def_") ? " def" : g.id === "veilleur" ? " sang" : "";
  return `<div class="sj" style="--s:${taille}px"><div class="pap"></div><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40.5" fill="none" stroke="#5a3e26" stroke-width=".9" opacity=".75"/><circle cx="50" cy="50" r="38.6" fill="none" stroke="#5a3e26" stroke-width=".35" opacity=".6"/></svg><div class="im${secret(g) ? " cache" : teinte}" style="background-image:url(${secret(g) ? "" : IMAGES[g.id] ?? ""})"></div>${bandeau(de(g).campagne, taille)}${de(g).seuils && g.palier ? `<div class="co">${couronne(g.palier)}</div>` : ""}</div>`;
}

export const de = (g: SuccesGagne) => SUCCES.find((s) => s.id === g.id)!;
/** Succès caché, encore à gagner : ni son nom, ni sa condition, ni son image ne se montrent. */
const secret = (g: SuccesGagne | SuccesVu): boolean => !!de(g).cache && "couronnes" in g && g.couronnes === 0;
export const nomDe = (g: SuccesGagne | SuccesVu): string => tr(secret(g) ? "Succès secret" : de(g).nom);
export const condDe = (g: SuccesGagne | SuccesVu): string => tr(secret(g) ? "À vous de le découvrir" : de(g).cond);

/** La rangée de l'écran de fin : au moins trois places, vides s'il le faut ; à sa gauche, la place de la partie, « Top X % », si elle est connue. */
export function placesHtml(gagnes: SuccesGagne[], place: Place | null = null): string {
  const rangee = rangeeHtml(gagnes);
  if (!place) return rangee;
  return `<div class="nv"><div class="mqx"><div>${tr("Top")} <em>${pourcent(place.top)}</em></div><div>${tr(place.joueurs ? "des joueurs" : "des parties de référence")}</div><div class="r"><i style="width:${100 - place.top}%"></i><u style="left:${100 - place.top}%"></u></div></div>${rangee}</div>`;
}

function rangeeHtml(gagnes: SuccesGagne[]): string {
  const l = gagnes.map((g, i) => `<button class="s" data-succes="${i}">${jeton(g, 54)}<span>${tr(de(g).nom)}</span></button>`);
  while (l.length < 3) l.push('<div class="s"><div class="v"></div></div>');
  return `<div class="scs${gagnes.length > 3 ? " plus" : ""}">${FILTRE_JETON}<div class="t">${tr(gagnes.length ? "Succès décrochés" : "Succès")}</div><div class="ran">${l.join("")}</div><button class="fl p" aria-label="${tr("Précédent")}" hidden>${FLECHE}</button><button class="fl n" aria-label="${tr("Suivant")}" hidden>${FLECHE}</button></div>`;
}

function lectureHtml(gagnes: (SuccesGagne | SuccesVu)[], i: number, taille: number): string {
  const g = gagnes[i], s = de(g);
  const aGagner = "couronnes" in g && g.couronnes === 0;
  let suite = "";
  if (s.seuils && g.palier && g.fait !== undefined) {
    const rang = aGagner ? -1 : PALIERS.indexOf(g.palier), but = s.seuils[Math.min(rang + 1, 3)], fait = Math.min(g.fait, but);
    suite = `<div class="crs">${s.seuils.map((n, j) => `<div${j > rang ? ' class="no"' : ""}>${couronne(PALIERS[j])}${nb(n)}</div>`).join("")}</div><div class="av">${nb(fait)} / ${nb(but)}<div><i style="width:${(100 * fait) / but}%"></i></div></div>`;
  }
  const points = gagnes.length > 1 ? `<div class="pts">${gagnes.map((_, j) => `<i${j === i ? ' class="on"' : ""}></i>`).join("")}</div>` : "";
  return `${points}<div class="g${aGagner ? " gris" : ""}">${jeton(g, taille)}</div><div><h3>${nomDe(g)}</h3><p>${condDe(g)}</p>${suite}</div>`
    + `<button class="fl p" aria-label="${tr("Précédent")}"${i > 0 ? "" : " hidden"}>${FLECHE}</button><button class="fl n" aria-label="${tr("Suivant")}"${i < gagnes.length - 1 ? "" : " hidden"}>${FLECHE}</button>`
    + `<div class="bas"><button class="btn" data-ferme>${tr("Retour")}</button></div>`;
}

export function brancherSucces(fin: HTMLElement, gagnes: SuccesGagne[]): void {
  const ran = fin.querySelector<HTMLElement>(".scs .ran");
  if (!ran) return;
  const [avant, apres] = ["p", "n"].map((c) => fin.querySelector<HTMLElement>(`.scs .fl.${c}`)!);
  const fleches = () => {
    avant.hidden = ran.scrollLeft < 8;
    apres.hidden = ran.scrollLeft + ran.clientWidth > ran.scrollWidth - 8;
  };
  ran.onscroll = fleches;
  avant.onclick = () => ran.scrollBy({ left: -ran.clientWidth, behavior: "smooth" });
  apres.onclick = () => ran.scrollBy({ left: ran.clientWidth, behavior: "smooth" });
  fleches();

  fin.querySelectorAll<HTMLElement>("[data-succes]").forEach((b) => (b.onclick = () => lireSucces(fin, gagnes, Number(b.dataset.succes))));
}

/** Ouvre un succès en grand sur le parchemin ; on passe aux autres en glissant. `ferme` : après « Retour ». */
export function lireSucces(fin: HTMLElement, succes: (SuccesGagne | SuccesVu)[], i: number, ferme?: () => void): void {
  let lit = fin.querySelector<HTMLElement>(".lit");
  if (!lit) {
    lit = document.createElement("div");
    lit.className = "lit";
    fin.append(lit);
    fin.classList.add("lec");
  }
  // la pastille suit la hauteur du parchemin
  lit.innerHTML = lectureHtml(succes, i, Math.min(216, fin.clientHeight - 94));
  const aller = (j: number) => { if (succes[j]) lireSucces(fin, succes, j, ferme); };
  lit.querySelector<HTMLElement>(".fl.p")!.onclick = () => aller(i - 1);
  lit.querySelector<HTMLElement>(".fl.n")!.onclick = () => aller(i + 1);
  lit.querySelector<HTMLElement>("[data-ferme]")!.onclick = () => { lit!.remove(); fin.classList.remove("lec"); ferme?.(); };
  let x0: number | null = null;
  lit.onpointerdown = (e) => { x0 = e.clientX; };
  lit.onpointerup = (e) => {
    if (x0 !== null && Math.abs(e.clientX - x0) > 40) aller(e.clientX < x0 ? i + 1 : i - 1);
    x0 = null;
  };
}
