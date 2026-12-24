/** Variateurs d'une partie libre à l'écran (src/data/variateurs.ts) : picto, nom et effet, sur la fiche et au lancement. */
import { VARIATEURS, type IdVariateur } from "../data/variateurs";

declare const __VARIATEURS__: Record<string, string>;
const IMAGES: Record<string, string> = typeof __VARIATEURS__ === "object" ? __VARIATEURS__ : {};

export const CSS_VARIATEURS = `
.varia{display:flex;flex-direction:column;gap:6px;margin:6px 0;text-align:left}
.varia>div{display:flex;align-items:center;gap:9px;line-height:1.2}
.varia img{width:36px;height:36px;flex:none}
.varia b{display:block}
`;

export function variateursHtml(ids: IdVariateur[] | undefined, t: (s: string) => string): string {
  const l = VARIATEURS.filter((v) => ids?.includes(v.id));
  if (!l.length) return "";
  return `<div class="varia">${l.map((v) => `<div><img src="${IMAGES[v.id] ?? ""}" alt=""><span><b>${t(v.nom)}</b>${t(v.effet)}</span></div>`).join("")}</div>`;
}

/** En petit, pour la liste des tirages : les pictos et les noms seulement. */
export function variateursPictos(ids: IdVariateur[], t: (s: string) => string): string {
  const l = VARIATEURS.filter((v) => ids.includes(v.id));
  return l.map((v) => `<img src="${IMAGES[v.id] ?? ""}" alt="" title="${t(v.nom)}">`).join("") + `<span>${l.map((v) => t(v.nom)).join(" · ")}</span>`;
}
