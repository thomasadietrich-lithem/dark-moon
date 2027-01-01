/**
 * Mode admin (D40, Thomas, 2026-12-23) : ouvre la partie libre et la Boutique, verrouillées pour les joueurs, et montre
 * la liste des tirages des parties libres. S'active en touchant sept fois la version dans « En savoir plus ». Ce n'est
 * PAS une protection : le code du jeu est public. À remplacer par un vrai contrôle avant toute vente.
 */
import { SAISON_NOM } from "../core/calendrier";
import { carteLibre } from "../data/cartes";
import { JOURS_CALENDRIER } from "../data/libre";
import { TRAMES } from "../data/trames";
import { vignetteIle } from "../render/ile";
import { vignetteVariation } from "../render/variation";
import { variateursPictos } from "./variateurs";
import { calendrier, exemplesTrame, graineAuHasard, niveauTrame, tirageDe, type Tirage } from "../world/tirages";
import { partieDe } from "./libre";

const CLE = "dm_admin";
const TOUCHERS = 7;
const DELAI = 1500;
const ROMAIN = ["", "I", "II", "III", "IV", "V"];

export function adminActif(): boolean {
  try { return localStorage.getItem(CLE) === "1"; } catch { return false; }
}

export function reglerAdmin(oui: boolean): void {
  try { if (oui) localStorage.setItem(CLE, "1"); else localStorage.removeItem(CLE); } catch { /* stockage interdit */ }
}

/** Sept touchers rapprochés sur la version : active le mode, puis ouvre son écran. */
export function brancherEntreeAdmin(el: HTMLElement | null, ouvrir: () => void): void {
  if (!el) return;
  let n = 0, dernier = 0;
  el.onclick = () => {
    const t = performance.now();
    n = t - dernier < DELAI ? n + 1 : 1;
    dernier = t;
    if (n < TOUCHERS) return;
    reglerAdmin(true);
    ouvrir();
  };
}

export const CSS_ADMIN = `
.m5 .badmin{position:absolute;right:40px;top:16px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#ffd678;background:rgba(8,12,30,.7);border:1px solid rgba(255,214,120,.6);border-radius:14px;padding:5px 14px}
.m5 .vadmin{text-align:center;font-size:11px;opacity:.55;margin-top:2px;padding:4px 0;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.m5 .mis.avenir{opacity:.6;cursor:default;pointer-events:none}.m5 .mis.avenir .av{font-size:13.5px;font-style:italic;opacity:.8}
.m5 .voie.panel.ferme{opacity:.75}
.m5 .voie .btn.requis{white-space:nowrap;background:none;border:1px solid rgba(232,220,196,.35);box-shadow:none;color:#d8cfbb;font-style:italic;font-size:14px;cursor:default}
.m5 .adq{position:absolute;right:16px;top:14px;font-size:13px}
.m5 .adl{position:absolute;left:16px;top:58px;bottom:10px;width:216px;padding:6px;display:flex;flex-direction:column;gap:4px;overflow-y:auto}
.m5 .adl button{flex:none;display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:36px;text-align:left;font-size:13.5px;line-height:1.15;color:#f2ecdc;background:none;border:1px solid transparent;border-radius:6px;padding:4px 8px}
.m5 .adl button.on{background:rgba(255,214,120,.14);border-color:rgba(255,214,120,.6)}
.m5 .add{position:absolute;left:242px;right:16px;top:58px;bottom:10px;padding:8px 10px;display:flex;flex-direction:column;gap:7px}
.m5 .add .syn{flex:none;font-size:12.5px;line-height:1.3;opacity:.85}
.m5 .adg{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:7px;align-content:start}
.m5 .adg .jr{grid-column:1/-1;font-size:12px;letter-spacing:.08em;color:#ffd678;opacity:.9}
.m5 .adt{display:flex;flex-direction:column;gap:2px;text-align:left;color:#f2ecdc;background:rgba(8,12,30,.5);border:1px solid rgba(225,210,175,.3);border-radius:7px;padding:5px 7px 6px;min-width:0}
.m5 .adt:hover{border-color:#ffd678}
.m5 .adt img{width:100%;height:52px;object-fit:cover;border-radius:4px}
.m5 .adt b{font-weight:normal;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m5 .adt span.l{display:flex;justify-content:space-between;align-items:center;gap:4px;font-size:12px;opacity:.85}
.m5 .adt .va{display:flex;gap:5px;align-items:center;font-size:11.5px;color:#ffd678;line-height:1.15}.m5 .adt .va img{width:22px;height:22px;flex:none}
.m5 .adp{flex:none;display:flex;align-items:center;gap:8px;font-size:13px;border-top:1px solid rgba(225,210,175,.2);padding-top:7px}
.m5 .adp input{width:84px;font:inherit;text-align:center;background:rgba(0,0,0,.25);color:inherit;border:1px solid rgba(225,210,175,.35);border-radius:4px;padding:4px}
.m5 .adp .btn{font-size:13px;padding:4px 12px}
.m5 .adp .adn{flex:1;min-width:0;color:#ffd678;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
`;

const exemples = new Map<string, Tirage[]>();
const lunes = (n: number) => `<span class="lunes">${"<i></i>".repeat(n)}</span>`;

/** Nom de l'intrigue qu'ouvrira une graine, écrit à côté du bouton Jouer. */
export function titreGraine(graine: number, t: (s: string) => string): string {
  return t(partieDe(graine).scenario.titre);
}

/** Bouton « Au hasard » : une autre graine de l'intrigue affichée (de toutes, sur le calendrier). */
export function autreGraine(vue: string, maintenant: number, actuelle: number): number {
  return graineAuHasard(maintenant, TRAMES.find((x) => x.id === vue), actuelle);
}

/** Écran du mode admin. `vue` : id d'une trame, ou « » pour le calendrier des prochains jours. */
export function adminHtml(vue: string, maintenant: number, t: (s: string) => string, langue: string): string {
  const carte = (x: Tirage, titre = false, debut = "") => {
    const v = carteLibre(x.terrain);
    const lieu = `${t(v.nom)} ${v.num}`.trim();
    return `<button class="adt" data-graine="${x.graine}">${titre ? `<b>${t(x.titre)}</b>` : `<img src="${v.ile ? vignetteIle(v.ile) : vignetteVariation(v.cle)}" alt="">`}`
      + `<span class="l"><span>${lieu}</span>${lunes(x.niveau)}</span><span class="l"><span>${t("âge")} ${ROMAIN[x.age] ?? x.age} · ${t(SAISON_NOM[x.saison])}</span><span>n° ${x.graine}</span></span><span class="va">${variateursPictos(x.variateurs, t)}</span>${debut ? `<span class="l"><span>${debut}</span></span>` : ""}</button>`;
  };
  const trame = TRAMES.find((x) => x.id === vue);
  // D190 : la graine proposée appartient à l'intrigue choisie, et change à chaque ouverture
  const graine = graineAuHasard(maintenant, trame);
  let syn: string, grille: string;
  if (trame) {
    let l = exemples.get(trame.id);
    if (!l) exemples.set(trame.id, (l = exemplesTrame(trame)));
    syn = t(trame.synopsis);
    grille = l.map((x) => carte(x)).join("");
  } else {
    syn = t("Les trois parties en ligne à cette heure, puis les suivantes avec leur heure d'arrivée.");
    const jour = new Intl.DateTimeFormat(langue, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    grille = calendrier(maintenant, JOURS_CALENDRIER).map((ps, j) =>
      `${j < 2 ? `<div class="jr">${t(j ? "À venir" : "En ligne maintenant")}</div>` : ""}${ps.map((p) => carte(tirageDe(partieDe(p.graine)), true, j ? jour.format(p.debut) : "")).join("")}`).join("");
  }
  const ligne = (id: string, nom: string, niv = 0) => `<button data-vue="${id}" class="${id === vue ? "on" : ""}"><span>${nom}</span>${niv ? lunes(niv) : ""}</button>`;
  return `<div class="titrecamp"><button class="dos" data-a="retour" aria-label="${t("Retour")}">‹</button><div><div class="t1">${t("Mode admin")}</div><div class="t2">${t("Tirages des parties libres")}</div></div></div>
<button class="btn sec adq" data-a="adminquitter">${t("Quitter le mode admin")}</button>
<div class="adl panel">${ligne("", t("Prochains jours"))}${TRAMES.map((x) => ligne(x.id, t(x.titre), niveauTrame(x))).join("")}</div>
<div class="add panel"><div class="syn">${syn}</div><div class="adg">${grille}</div>
<div class="adp"><span>${t("Graine")}</span><input id="m5graine" inputmode="numeric" maxlength="6" value="${graine}"><button class="btn sec" data-a="graine">${t("Au hasard")}</button><button class="btn" data-a="libre">${t("Jouer")}</button><span class="adn">${titreGraine(graine, t)}</span></div></div>`;
}
