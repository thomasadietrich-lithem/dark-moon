/**
 * Fiche d'un régent dans la Boutique (D231, maquette menus/regents_v1/fiche_regent_v2_fr.png, « ok » de Thomas le
 * 2026-12-27 18 h 18) et styles du pack de la Boutique v8 (D223). CSS toujours préfixé par .m5 (D49).
 */
import { tr } from "../i18n/i18n";
import { PACK_REGENTS, REGENTS, VERROUS_ACTIFS, type Regent } from "../data/regents";
import type { ProfilSucces } from "../core/succes";
import { verrouDe, type VerrouVu } from "../core/verrous";
import { FILTRE_JETON, jeton, nomDe } from "./succes";
import { succesVu } from "./menusucces";
import { PICTO_REGENT } from "../render/sprites/regents_pictos";

export const CSS_REGENTS = `
.m5 .bq .c .ill.pk{height:112px}
.m5 .bq .c .ill.pk+.txt b{white-space:nowrap;margin-bottom:10px}
.m5 .bq .c .cat{top:0;left:50%;transform:translateX(-50%);white-space:nowrap;border-top:0;border-radius:0 0 6px 6px;padding:3px 12px 4px;background:rgba(8,11,26,.86);border-color:rgba(255,214,120,.55)}
.m5 .bq .c .ill.regs+.txt b{margin-bottom:8px}
.m5 .bq .c .ill.regs{height:140px;padding-top:30px;padding-bottom:22px}
.m5 .bq .c .ill.regs i{cursor:pointer}
.m5 .bq .c .pal{display:flex;gap:5px;margin-top:2px}.m5 .bq .c .pal i{width:40px;height:13px;border-radius:3px;border:1px solid rgba(255,214,120,.65);background-size:cover;background-position:center}
.m5 .bq .c .nv{display:flex;align-items:center;gap:8px;width:100%;margin:0 0 5px;text-align:left}
.m5 .bq .c .nv svg{width:27px;height:27px;flex:none}
.m5 .bq .c .nv div{font-size:12.5px;line-height:1.15;color:#f6eedb}
.m5 .bq .c .nv em{display:block;font-style:normal;font-size:11px;color:#ffd678}
.m5 .rgv{position:absolute;inset:-400px;background:rgba(4,6,16,.74);z-index:8}
.m5 .rgf{position:absolute;z-index:9;left:50%;top:50%;transform:translate(-50%,-50%);width:600px;max-width:calc(100% - 20px);height:318px;padding:16px 22px 18px;box-sizing:border-box;border:1px solid rgba(255,214,120,.55);border-radius:11px;background:rgba(10,12,28,.98);box-shadow:0 8px 30px rgba(0,0,0,.6);display:flex;flex-direction:column;align-items:center;text-align:center;color:#f2ecdc}
.m5 .rgf .x{position:absolute;right:8px;top:8px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(232,220,196,.4);background:rgba(120,115,130,.35);color:#f2ead6;font-size:20px;line-height:32px;padding:0}
.m5 .rgf .t{font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:#d8cfb8;margin:3px 0 20px}
.m5 .rgf .ts{display:flex;gap:8px;width:100%}
.m5 .rgf .ts button{flex:1;min-width:0;height:98px;padding:8px 2px 0;border:1px solid rgba(225,210,175,.3);border-radius:8px;background:rgba(10,12,30,.7);color:#e8dfcb;font-family:inherit;font-size:12px;line-height:1.1;display:flex;flex-direction:column;align-items:center;gap:5px;opacity:.8}
.m5 .rgf .ts button.s{opacity:1;border:2px solid #ffd678;background:rgba(45,38,44,.9);box-shadow:0 0 14px rgba(255,214,120,.35)}
.m5 .rgf .ts svg{width:52px;height:52px;flex:none}
.m5 .rgf h2{margin:14px 0 3px;font-weight:normal;font-size:21px;color:#ffd678}
.m5 .rgf p{margin:0 0 5px;font-size:15px;line-height:1.3;color:#f6eedb}.m5 .rgf p.q{font-size:14px;font-style:italic;opacity:.8}
.m5 .rgf .pr{margin-top:auto;width:240px;height:38px;border-radius:7px;border:1px solid rgba(232,220,196,.35);color:#d8cfbb;background:none;font-family:inherit;font-style:italic;font-size:14px}
/* D231 v4: fiche lumineuse, bleu nuit et or pour tous (Thomas 27/12 20 h 04 : "Integre sans le piano de couleur") */
.m5 .rgf{border-color:#ffd678;background:radial-gradient(ellipse 75% 60% at 50% 72%,rgba(58,82,160,.55),transparent),linear-gradient(#1d2a5c,#111a40);box-shadow:0 8px 30px rgba(0,0,0,.6),0 0 26px rgba(255,214,120,.18)}
.m5 .rgf .t{color:#ffe9aa}
.m5 .rgf .ts button{opacity:1;color:#fff6e0;border-color:rgba(255,214,120,.4);background:rgba(10,16,44,.6)}
.m5 .rgf .ts button.s{border-color:#ffd678;background:linear-gradient(#3a4f9a,#22306a);box-shadow:0 0 18px rgba(255,214,120,.55)}
.m5 .rgf .ts svg>circle:first-child{fill:#1c2858;stroke:#ffd23f}
.m5 .rgf .ts svg{filter:drop-shadow(0 1px 3px rgba(0,0,0,.45)) brightness(1.06)}
.m5 .rgf h2{color:#ffdf8c}
.m5 .rgf p{color:#fffaf0}.m5 .rgf p.q{opacity:1;color:#dfe3f5}
.m5 .rgf .pr{border-color:rgba(255,214,120,.7);color:#ffe9aa}
/* D232: page de choix du regent (maquette menus/regents_v1/choix_regent_gagne_fr.png) */
.m5 .rc{position:absolute;left:-11.07px;top:0;transform:scale(.94661);transform-origin:0 0;width:915px;height:412px;z-index:9;color:#f2ecdc}
.m5 .rc button{font-family:inherit;color:inherit;margin:0}
.m5 .rc .dos{position:absolute;left:29px;top:11px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(232,220,196,.5);background:rgba(120,115,130,.45);font-size:24px;line-height:28px;padding:0}
.m5 .rc h1{position:absolute;top:18px;left:0;right:0;margin:0;text-align:center;font-weight:400;font-size:16px;letter-spacing:.18em;text-transform:uppercase;color:#d8cfb8}
.m5 .rc .g{position:absolute;left:35px;top:62px;width:548px;height:322px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr;gap:10px}
.m5 .rc .r{position:relative;border:1px solid rgba(225,210,175,.35);border-radius:9px;background:rgba(8,11,26,.8);padding:14px 6px 0;display:flex;flex-direction:column;align-items:center;gap:9px;font-size:15px;line-height:1.1}
.m5 .rc .r>svg:first-child{width:84px;height:84px}
.m5 .rc .r.s{border:2px solid #ffd678;background:rgba(45,38,44,.9);box-shadow:0 0 16px rgba(255,214,120,.35);padding-top:13px}
.m5 .rc .f{position:absolute;left:599px;top:62px;width:281px;height:322px;box-sizing:border-box;border:1px solid rgba(255,214,120,.55);border-radius:11px;background:rgba(8,11,26,.9);padding:11px 16px 14px;display:flex;flex-direction:column;align-items:center;text-align:center}
.m5 .rc .f>svg{width:64px;height:64px;flex:none}.m5 .rc .f h2{margin:6px 0 4px;font-weight:400;font-size:21px;line-height:1.1;color:#ffd678}
.m5 .rc .f p{margin:0;font-size:15px;line-height:1.25;color:#f6eedb}.m5 .rc .f p.q{font-size:13.5px;font-style:italic;opacity:.8;margin-bottom:7px}
.m5 .rc .f .or{margin-top:auto;width:100%;height:42px;border-radius:8px;font-size:17px;flex:none;border:0;background:linear-gradient(#ffe9aa,#dcae4a);color:#2a1e08}
/* D455 : régents verrouillés (maquette menus/regents_d455) ; au-delà de six, quatre par ligne et la liste défile */
.m5 .rc .r.v>svg:first-child{filter:grayscale(1) brightness(.72);opacity:.6}
.m5 .rc .r.v>span{opacity:.72}
.m5 .rc .cad{position:absolute;width:24px;height:24px;top:78px;left:50%;transform:translateX(-50%);filter:drop-shadow(0 0 3px #080b1a) drop-shadow(0 0 3px #080b1a)}
.m5 .rc .jg{position:absolute;left:20px;right:20px;bottom:11px}
.m5 .rc .jg,.m5 .rc .suc .b{height:5px;border-radius:3px;background:rgba(240,230,207,.2);overflow:hidden}.m5 .rc .jg i,.m5 .rc .suc .b i{display:block;height:100%;background:#ffd678}
.m5 .rc .f.v>svg:first-of-type{width:58px;height:58px;filter:grayscale(.85) brightness(.85)}
.m5 .rc .suc{margin-top:auto;width:100%;box-sizing:border-box;display:grid;grid-template-columns:62px 1fr 12px;gap:9px;align-items:center;text-align:left;padding:6px 9px 6px 6px;border-radius:9px;border:1px solid rgba(255,214,120,.55);background:rgba(58,82,160,.32);font-size:13.5px;line-height:1.1}
.m5 .rc .suc b{display:block;font-weight:400;font-size:15px;color:#ffd678}.m5 .rc .suc span{display:block;margin:3px 0 4px}.m5 .rc .suc .b+span{margin-bottom:0}
.m5 .rc .f.v .or{margin-top:9px}
.m5 .rc.plus .g{grid-template-columns:repeat(4,1fr);grid-template-rows:none;grid-auto-rows:136px;gap:8px;overflow-y:auto;scrollbar-width:none;-webkit-mask-image:linear-gradient(#000 88%,transparent);mask-image:linear-gradient(#000 88%,transparent);padding-bottom:30px;box-sizing:border-box}
.m5 .rc.plus .g::-webkit-scrollbar{display:none}
.m5 .rc.plus .r{font-size:13.5px;gap:6px;padding-top:9px}.m5 .rc.plus .r>svg:first-child{width:66px;height:66px;flex:none}
.m5 .rc.plus .cad{top:57px;width:21px;height:21px}.m5 .rc.plus .r>span{line-height:1.05;min-height:28px;display:flex;align-items:center}
.m5 .rc.plus .jg{bottom:9px}
`;

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/'/g, "’");

/** Ouvre la fiche du pack de régents sur `id`, par-dessus l'écran `sc` ; un toucher sur une autre tête change de régent. */
export function ouvrirFicheRegent(sc: HTMLElement, id: string, acheter: () => void): void {
  sc.querySelector(".rgv")?.remove();
  sc.querySelector(".rgf")?.remove();
  const voile = document.createElement("div");
  voile.className = "rgv";
  const f = document.createElement("div");
  f.className = "rgf";
  const peindre = (sel: string) => {
    const r = PACK_REGENTS.find((x) => x.id === sel) ?? PACK_REGENTS[0];
    f.innerHTML =
      `<button class="x" aria-label="${esc(tr("Fermer"))}">×</button><div class="t">${esc(tr("Pack de régents"))}</div>` +
      `<div class="ts">${PACK_REGENTS.map((x) => `<button data-r="${x.id}" class="${x.id === r.id ? "s" : ""}">${PICTO_REGENT[x.id]}${esc(tr(x.nom))}</button>`).join("")}</div>` +
      `<h2>${esc(tr(r.nom))}</h2><p class="q">${esc(tr(r.qui))}</p><p>${esc(tr(r.atout))}</p>` +
      `<button class="pr">${esc(tr("Bientôt"))} · 1,99 €</button>`;
    f.querySelectorAll<HTMLElement>(".ts button").forEach((b) => (b.onclick = () => peindre(b.dataset.r ?? "")));
    (f.querySelector(".x") as HTMLElement).onclick = fermer;
    (f.querySelector(".pr") as HTMLElement).onclick = acheter;
  };
  const fermer = () => {
    voile.remove();
    f.remove();
  };
  voile.onclick = fermer;
  peindre(id);
  sc.append(voile, f);
}

const CADENAS = '<svg class="cad" viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#ffd678" stroke-width="2.6"/><rect x="4" y="10.5" width="16" height="11.5" rx="2.2" fill="#ffd678"/><circle cx="12" cy="15.4" r="1.7" fill="#2a1e08"/><path d="M12 15.5v3.4" stroke="#2a1e08" stroke-width="1.6"/></svg>';
const CHEVRON = '<svg viewBox="0 0 12 20" width="12"><path d="M2 2l8 8-8 8" fill="none" stroke="#ffd678" stroke-width="2.4"/></svg>';
const barre = (v: VerrouVu, classe: string): string => `<div class="${classe}"><i style="width:${(100 * v.fait) / v.seuil}%"></i></div>`;

/**
 * D232 (Thomas, 2026-12-27 18 h 10 et 18 h 18) : page « Choisir son régent » au départ d'une partie.
 * Le Gouverneur garde les règles habituelles. D455 : un régent verrouillé montre son cadenas, sa jauge et le succès qui le
 * fait gagner ; ce succès s'ouvre à la place de « Jouer ».
 */
export function choixRegentHtml(sel: string, t: (s: string) => string, profil: ProfilSucces, actifs = VERROUS_ACTIFS, liste: Regent[] = REGENTS): string {
  const r = liste.find((x) => x.id === sel) ?? liste[0];
  const nom = (s: string) => esc(t(s));
  const ferme = verrouDe(r.id, profil, actifs);
  const carte = (x: Regent) => {
    const v = verrouDe(x.id, profil, actifs);
    return `<button class="r${x.id === r.id ? " s" : ""}${v ? " v" : ""}" data-r="${x.id}">${PICTO_REGENT[x.id]}<span>${nom(x.nom)}</span>${v ? CADENAS + barre(v, "jg") : ""}</button>`;
  };
  return (
    `<div class="rc${liste.length > 6 ? " plus" : ""}">${ferme ? FILTRE_JETON : ""}<button class="dos" data-a="retour" aria-label="${nom("Retour")}">‹</button><h1>${nom("Choisir son régent")}</h1>` +
    `<div class="g">${liste.map(carte).join("")}</div>` +
    `<div class="f${ferme ? " v" : ""}">${PICTO_REGENT[r.id]}<h2>${nom(r.nom)}</h2>${ferme ? "" : `<p class="q">${nom(r.qui)}</p>`}<p>${nom(r.atout)}</p>` +
    (ferme
      ? `<button class="suc" data-a="regentsucces">${jeton(succesVu(profil, ferme.succes), 62)}<div><b>${esc(nomDe({ id: ferme.succes }))}</b><span>${nom(ferme.texte)}</span>${barre(ferme, "b")}<span>${ferme.fait} / ${ferme.seuil}</span></div>${CHEVRON}</button><button class="or" data-a="regentsucces">${nom("Voir le succès")}</button>`
      : `<button class="or" data-a="regentjouer">${nom("Jouer")}</button>`) +
    "</div></div>"
  );
}
