/**
 * Écran « Terres sauvages » : les trois parties du jour du mode libre (maquette v8, Thomas, 2026-12-21).
 * Grande carte de région qui s'efface dans la nuit, une pastille gravée par partie (nom, temps restant, lunes de
 * difficulté), fiche à droite comme la Campagne. La logique du tirage est dans src/world/jour.ts.
 */
import { CARTES, variationDe } from "../data/cartes";
import { NIVEAUX } from "../data/generation";
import { vignetteVariation } from "../render/variation";
import { genererPartie, type PartieGeneree } from "../world/generation";
import { variateursHtml } from "./variateurs";
import { resteTexte, type PartieDuJour } from "../world/jour";

declare const __LIBRE_REGION__: string;
const REGION = typeof __LIBRE_REGION__ === "string" ? __LIBRE_REGION__ : "";

const cache = new Map<number, PartieGeneree>();
/** Partie générée d'une graine (gardée : la fiche se redessine souvent). */
export function partieDe(graine: number): PartieGeneree {
  let p = cache.get(graine);
  if (!p) {
    p = genererPartie(graine);
    cache.set(graine, p);
  }
  return p;
}

const ROMAIN = ["", "I", "II", "III", "IV", "V"];
const lunes = (n: number) => `<span class="lunes">${"<i></i>".repeat(n)}</span>`;

export const CSS_LIBRE = `
.m5 .jour{position:absolute;left:8px;top:54px;width:572px;height:330px}
.m5 .jour img.reg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
.m5 .jour .bous{position:absolute;left:14px;top:278px;width:44px;height:44px;opacity:.85;pointer-events:none}
.m5 .pj{position:absolute;transform:translate(-50%,-50%);text-align:center;cursor:pointer;padding:2px 6px;border:0;background:none;color:#f2ecdc;font:inherit}
.m5 .pj .med{position:relative;width:54px;height:54px;border-radius:50%;margin:0 auto;background:#e8dcbe center/cover no-repeat;border:2px solid rgba(255,214,120,.7);box-shadow:0 2px 8px rgba(0,0,0,.6)}
.m5 .pj.n1 .med{border-color:rgba(223,228,239,.85)}.m5 .pj.n3 .med{border-color:rgba(214,70,52,.9)}
.m5 .pj.sel{z-index:2}
.m5 .pj.sel .med{width:62px;height:62px;border:3px solid #ffd678;box-shadow:0 0 0 6px rgba(255,214,120,.16),0 0 22px 8px rgba(255,214,120,.45)}
.m5 .pj .med sup{position:absolute;right:-18px;top:-4px;font-size:11px;color:#ffd678;background:rgba(20,18,30,.85);border-radius:8px;padding:1px 4px;line-height:1.2}
.m5 .pj .nom{display:inline-block;font-size:12.5px;margin-top:3px;white-space:nowrap;background:rgba(20,18,30,.72);padding:1px 7px;border-radius:7px}
.m5 .pj .reste{display:inline-block;font-size:11px;color:#ffd678;margin-top:2px;background:rgba(20,18,30,.72);padding:0 7px;border-radius:7px;white-space:nowrap}
.m5 .pj .info{display:inline-flex;margin-top:3px;background:rgba(20,18,30,.72);padding:3px 7px;border-radius:7px}
.m5 .lunes{display:inline-flex;gap:3px;vertical-align:middle}.m5 .lunes i{width:9px;height:9px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff8e0,#f1d996 55%,#b99a55);box-shadow:0 0 4px rgba(255,230,160,.6)}
.m5 .fiche.lj .illu{height:88px}.m5 .fiche.lj .illu img{height:82px}.m5 .fiche.lj .illu canvas.grav{width:110px;height:110px}.m5 .fiche.lj .fc{gap:5px;padding-top:8px}
.m5 .fiche.vierge{top:150px}.m5 .fiche.vierge .desc{text-align:center;font-style:italic;padding:18px 6px}
.m5 .fiche .dif{font-size:13px;display:flex;align-items:center;gap:7px}
.m5 .fiche .varia{margin:2px 0;gap:5px;font-size:11.5px}.m5 .fiche .varia img{width:28px;height:28px}.m5 .fiche .varia>div{gap:7px}
.m5 .fiche .finj{text-align:center;font-size:11px;color:#ffd678;opacity:.85;letter-spacing:.06em}
.m5 .fiche .grj{display:flex;align-items:center;gap:6px;font-size:11px;opacity:.75}
.m5 .fiche .grj input{width:70px;font:inherit;background:rgba(0,0,0,.25);color:inherit;border:1px solid rgba(225,210,175,.35);border-radius:4px;padding:2px 4px}
`;

/** Boussole (même dessin que la maquette). */
const BOUSSOLE = `<svg class="bous" viewBox="-22 -22 44 44"><circle r="20" fill="rgba(20,18,30,.55)" stroke="rgba(225,210,175,.7)" stroke-width="1"/><circle r="16" fill="none" stroke="rgba(225,210,175,.35)" stroke-width=".6"/><path d="M0 -17 L3 0 L0 17 L-3 0Z" fill="#e8dcc4"/><path d="M-17 0 L0 -3 L17 0 L0 3Z" fill="#c9b892"/><path d="M0 -17 L3 0 L-3 0Z" fill="#ffd678"/><text y="-11" font-size="5" text-anchor="middle" fill="#2a2030">N</text></svg>`;

/**
 * Écran des parties du jour. `sel` : place choisie ; `gravure` : url d'une gravure par son id ; `etoiles` : meilleur
 * résultat par graine ; `atelier` : montre la graine et permet d'en essayer une autre.
 */
export function libreHtml(parties: PartieDuJour[], sel: number, maintenant: number, t: (s: string) => string, gravure: (id: string) => string,
  etoiles: Record<string, number>, atelier: boolean): string {
  const pins = parties.map((p, i) => {
    const g = partieDe(p.graine);
    const et = etoiles[`gen${p.graine}`] ?? 0;
    return `<button class="pj n${p.niveau}${i === sel ? " sel" : ""}" data-p="${i}" style="left:${p.x}px;top:${p.y}px"><div class="med" style="background-image:url(${gravure(p.gravure)})">${et ? `<sup>${et}★</sup>` : ""}</div>`
      + `<div class="nom">${t(g.scenario.titre)}</div><div><span class="reste" data-fin="${p.fin}">${t("Disparaît dans")} ${resteTexte(p.fin, maintenant)}</span></div><div class="info">${lunes(p.niveau)}</div></button>`;
  }).join("");
  const tete = `<div class="titrecamp"><button class="dos" data-a="retour">‹</button><div><div class="t1">${t("Terres sauvages")}</div><div class="t2">${t("Partie libre")} · ${t("Les parties du jour")}</div></div></div>
<div class="jour"><img class="reg" src="${REGION}" alt="">${BOUSSOLE}${pins}</div>`;
  // Thomas (2026-12-22) : aucune partie choisie à l'arrivée, la fiche reste vierge
  const p = parties[sel];
  if (!p) return `${tete}<div class="fiche lj vierge panel"><div class="fc"><div class="desc">${t("Touchez une partie sur la carte pour la découvrir.")}</div></div></div>`;
  const g = partieDe(p.graine);
  const v = variationDe("libre", 0, g.terrain);
  const sc = g.scenario;
  // micro-synopsis de la partie, sans l'objectif final (Thomas, 2026-12-22)
  const desc = t(sc.recit ?? "");
  const grj = atelier ? `<div class="grj">${t("Graine")} <input id="m5graine" inputmode="numeric" maxlength="6" value="${p.graine}"><button class="btn sec" data-a="libre">${t("Jouer")}</button></div>` : "";
  return `${tete}
<div class="fiche lj panel"><div class="illu"><img src="${gravure(p.gravure)}" alt=""></div><div class="fc"><div class="kick">${t("Partie du jour")} · ${t("âge")} ${ROMAIN[g.age] ?? g.age}</div><b>${t(sc.titre)}</b>`
    + `<div class="dif">${t("Difficulté :")} ${lunes(p.niveau)} <small>${t(NIVEAUX[p.niveau].nom)}</small></div><div class="desc">${desc}</div>${variateursHtml(sc.variateurs, t)}`
    + `<div class="mcarte"><img class="mm" src="${vignetteVariation(v.cle)}" alt=""><div class="nm"><small>${t("Carte")}</small>${t(CARTES[v.carte].nom)}</div></div>`
    + `<button class="btn" data-a="jourjouer">${t("Jouer")}</button><div class="finj"><span class="reste" data-fin="${p.fin}">${t("Disparaît dans")} ${resteTexte(p.fin, maintenant)}</span></div>${grj}</div></div>`;
}

/** Remet à l'heure les « Disparaît dans … » de l'écran. */
export function rafraichirRestes(racine: HTMLElement, maintenant: number, t: (s: string) => string): void {
  racine.querySelectorAll<HTMLElement>(".reste[data-fin]").forEach((e) => (e.textContent = `${t("Disparaît dans")} ${resteTexte(Number(e.dataset.fin), maintenant)}`));
}
