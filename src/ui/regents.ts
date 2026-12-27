/**
 * Fiche d'un régent dans la Boutique (D231, maquette menus/regents_v1/fiche_regent_v2_fr.png, « ok » de Thomas le
 * 2026-12-27 18 h 18) et styles du pack de la Boutique v8 (D223). CSS toujours préfixé par .m5 (D49).
 */
import { tr } from "../i18n/i18n";
import { PACK_REGENTS } from "../data/regents";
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
