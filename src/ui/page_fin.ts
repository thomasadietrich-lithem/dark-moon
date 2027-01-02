/**
 * D413 (Thomas, 2026-12-31, « Fin : B ») : page de victoire et de défaite sur presque toute la scène (844 × 390).
 * Même parchemin et mêmes éléments ; au milieu, les chiffres et la jauge à gauche, les succès et l'avis à droite.
 * Image validée : claude/maquettes_menus/d413/page_fin_v4_*.png. La lecture d'un succès dans le menu garde sa taille.
 */
import { tr } from "../i18n/i18n";
import type { AnalyseDefaite } from "../core/conseil_defaite";

export const CSS_PAGE_FIN = `
.m5 .fin.parch.pf,.m5 .fin.parch.pf.stat,.m5 .fin.parch.pf:not(.stat){box-sizing:border-box;width:830px;height:380px;padding:9px 25px 12px;gap:6px;justify-content:space-between}
.m5 .fin.pf .st-og,.m5 .fin.parch.pf:not(.stat) .st-og,.m5 .fin.pf.stat .st-og{font-size:20px;top:6px;opacity:1}
.m5 .fin.pf .st-og.g{left:25px}.m5 .fin.pf .st-og.d{right:25px}
.m5 .fin.parch.pf .tet{flex-direction:row;justify-content:center;gap:18px}
.m5 .fin.parch.pf h2,.m5 .fin.parch.pf.stat h2{font-size:35px}
.m5 .fin.parch.pf .etoiles{font-size:31px;gap:6px}
.m5 .fin.parch.pf .recit{gap:20px;padding:0 4px}
.m5 .fin.parch.pf .recit div.grav{flex:0 0 112px;height:92px;overflow:visible}
.m5 .fin.parch.pf .recit .grav canvas.grav,.m5 .fin.parch.pf .recit .grav img{flex:none;width:98px;height:98px}
.m5 .fin.parch.pf .cause{font-size:19px;line-height:1.25;text-wrap:pretty}
.m5 .fin.parch.pf>.cause{font-size:22px;padding:0 40px}
.m5 .pf .mid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;height:172px}
.m5 .pf .cg,.m5 .pf .cd{display:flex;flex-direction:column;min-width:0}
.m5 .pf .cg{box-sizing:border-box;justify-content:space-around;background:rgba(255,248,230,.35);border:1px solid rgba(90,60,30,.35);border-radius:8px;padding:5px 11px}
.m5 .pf .cd{justify-content:space-between;gap:6px}
.m5 .fin.pf.ecrit .mid,.m5 .fin.pf.ecrit .st-og{display:none}
.m5 .pf .chg{display:grid;grid-template-columns:1fr 1.1fr 1.25fr;flex:1;min-height:0;margin-bottom:5px;padding-bottom:6px;border-bottom:1px solid rgba(90,60,30,.22);color:#2a1f16}
.m5 .pf .chg>div{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;border-left:1px solid rgba(90,60,30,.22);line-height:1;white-space:nowrap}
.m5 .pf .chg>div:first-child{border:0;margin-left:-11px}.m5 .pf .chg>div:last-child{margin-right:-11px}
.m5 .pf .chg .l{font:17px/1 'IM Fell English SC',Georgia,serif;color:#5a4128}
.m5 .pf .chg .v{font-size:30px;display:flex;align-items:center;gap:6px}
.m5 .pf .chg .v svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;color:#8e2219}
.m5 .pf .chg small{font-size:15px;color:#5a4128}
.m5 .pf .chg .gris{opacity:.6}.m5 .pf .chg .gris small{white-space:normal;text-align:center;max-width:78px;line-height:1.1}
.m5 .pf .chg .f{flex-direction:row;align-items:stretch;gap:3px;padding:1px 0}
.m5 .pf .chg p{flex:0 0 41px;margin:0;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:15px}
.m5 .pf .chg em{position:relative;flex:1;width:13px;border-radius:4px;background:rgba(90,60,30,.2);overflow:hidden}
.m5 .pf .chg em u{position:absolute;left:0;right:0;bottom:0;border-radius:4px}
.m5 .pf .chg p svg{display:block;width:18px;height:18px}
.m5 .pf .jm1{position:relative;display:flex;align-items:center;gap:10px;width:100%;padding:4px 0;background:none;border:0;font:18px/1 'IM Fell English SC',Georgia,serif;color:#2f5f2c;cursor:pointer}
.m5 .pf .jm1::after{content:'';position:absolute;inset:-8px 0}
.m5 .pf .jm1 span:first-child{color:#8e2219}
.m5 .pf .jm1 i{flex:1;position:relative;height:8px;border-radius:4px;background:rgba(90,60,30,.2)}
.m5 .pf .jm1 b{position:absolute;top:-5px;width:18px;height:18px;margin-left:-9px;border-radius:50%}
.m5 .fin.pf .cd .scs{flex:1;height:auto}
.m5 .pf .scs .t{font-size:17px;top:4px}
.m5 .pf .scs .ran{left:6px;right:6px;width:auto;margin:0;top:25px}
.m5 .pf .scs.plus .ran{left:28px;right:28px}
.m5 .pf .scs .fl{width:30px}.m5 .pf .scs .fl.p{left:0}.m5 .pf .scs .fl.n{right:0}
.m5 .pf .scs .s{font-size:17px}
.m5 .pf .scs .sj{--s:58px!important}.m5 .pf .scs .v{width:50px;height:50px;margin:4px}
.m5 .pf .avis{border:0;padding:0;gap:4px;justify-content:space-between;white-space:nowrap}
.m5 .pf .avis .sepv{display:none}
.m5 .pf .avis .lab,.m5 .pf .avis .plume{font-size:16px}.m5 .pf .avis .plume{gap:3px}.m5 .pf .avis .plume svg{width:16px;height:16px}
.m5 .pf .avis .note{gap:0}.m5 .pf .avis .note button{font-size:21px;padding:0 1px}
.m5 .fin.parch.pf .act{gap:10px;margin:0;flex-wrap:nowrap}
.m5 .fin.parch.pf .act .btn,.m5 .fin.parch.pf.stat .act .btn{flex:1 1 auto;display:flex;align-items:center;justify-content:center;gap:6px;font-size:17px;padding:10px 8px;white-space:nowrap}
.m5 .fin.pf .fb{flex:1;margin-top:6px}.m5 .fin.pf .fb .com{flex:1;height:auto;font-size:18px}.m5 .fin.pf .fb .lab{font-size:18px}.m5 .fin.pf .fb .note button{font-size:30px}
.m5 .fin.pf .chf2{flex:1;gap:8px;justify-content:space-evenly}
.m5 .pf .chf2 .jm{font-size:19px}.m5 .pf .chf2 .jm i{width:420px}
.m5 .pf .chf2 .lc{font-size:17.5px;min-height:62px}.m5 .pf .chf2 .lc small{font-size:15px}
.m5 .fin.pf .stf{flex:1;justify-content:space-evenly}
.m5 .pf .stf .crb svg{width:100%;height:auto}
.m5 .pf .stf .pil button,.m5 .pf .stf .leg{font-size:15px}.m5 .pf .stf .chf b{font-size:23px}.m5 .pf .stf .chf span{font-size:14.5px}.m5 .pf .stf .tit{font-size:16px}.m5 .pf .stf .rec div{font-size:18px}
.m5 .fin.parch.pf.def>.cause{font-size:21px;line-height:1.15}
.m5 .pf .ana{display:flex;flex-direction:column;align-items:center;gap:6px;color:#2a1f16}
.m5 .pf .ana div{display:flex;gap:8px;align-items:center;justify-content:center;white-space:nowrap}
.m5 .pf .ana .l{font:17px/1 'IM Fell English SC',Georgia,serif;color:#5a4128;margin-right:4px}
.m5 .pf .ana div span+span{padding:1px 11px 2px;border:1px solid rgba(142,34,25,.45);border-radius:14px;background:rgba(142,34,25,.08);font-size:17px}
.m5 .pf .ana b{font-weight:normal;color:#8e2219;margin-left:5px}
.m5 .pf .ana p{margin:0;font-size:19px;line-height:1.2;border-left:3px solid #c9952f;padding-left:10px;text-wrap:pretty}
.m5 .pf.def .mid{height:158px}.m5 .pf.def .scs .ran{top:22px}.m5 .pf.def .scs .sj{--s:46px!important}.m5 .pf.def .scs .v{width:38px;height:38px;margin:3px}.m5 .pf.def .scs .s{font-size:14.5px;line-height:1}
.m5 .fin.pf.ecrit .ana{display:none}
`;

/** D460, n° 6 : ce qui a fait monter la Peur (défaite par la Peur), et un seul conseil. */
export function analyseHtml(a: AnalyseDefaite): string {
  const causes = a.causes.length ? `<div><span class="l">${tr("Ce qui l'a fait monter")}</span>${a.causes.map((c) => `<span>${tr(c.cause)}<b>+${c.v}</b></span>`).join("")}</div>` : "";
  return `<div class="ana">${causes}<p>${tr(a.conseil.texte).replace("{n}", String(a.conseil.n ?? ""))}</p></div>`;
}

/** Le milieu de la page : chiffres et jauge à gauche, succès et avis à droite. */
export function milieuHtml(chiffres: string, jauge: string, succes: string, avis: string): string {
  return `<div class="mid"><div class="cg">${chiffres}${jauge}</div><div class="cd">${succes}${avis}</div></div>`;
}
