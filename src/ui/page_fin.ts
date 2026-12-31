/**
 * D413 (Thomas, 2026-12-31, « Fin : B ») : page de victoire et de défaite sur presque toute la scène (844 × 390).
 * Même parchemin et mêmes éléments ; au milieu, les chiffres et la jauge à gauche, les succès et l'avis à droite.
 * Image validée : claude/maquettes_menus/d413/page_fin_v4_*.png. La lecture d'un succès dans le menu garde sa taille.
 */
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
.m5 .pf .chb{height:auto;background:none;border:0;grid-template-columns:2fr 3fr;row-gap:12px}
.m5 .pf .chb>div{gap:4px}
.m5 .pf .chb>div:nth-child(3){grid-column:1/3;border:0;padding:0}
.m5 .pf .chb .l{font-size:17px}.m5 .pf .chb .v{font-size:21px}.m5 .pf .chb small{font-size:17px}.m5 .pf .chb .v svg{width:18px;height:18px}
.m5 .pf .chb .f{grid-template-columns:auto auto auto;justify-content:space-between;gap:10px}
.m5 .pf .chb .f>div{font-size:16px}.m5 .pf .chb .f b{font-size:17px}
.m5 .pf .chb .f i{height:8px;border-radius:4px;min-width:80px}.m5 .pf .chb .f i u{border-radius:4px}
.m5 .pf .jm1{position:relative;display:flex;align-items:center;gap:10px;width:100%;padding:4px 0;background:none;border:0;font:18px/1 'IM Fell English SC',Georgia,serif;color:#2f5f2c;cursor:pointer}
.m5 .pf .jm1::after{content:'';position:absolute;inset:-8px 0}
.m5 .pf .jm1 span:first-child{color:#8e2219}
.m5 .pf .jm1 i{flex:1;position:relative;height:9px;box-sizing:border-box;border:1px solid #3a2a1a;border-radius:5px;background:linear-gradient(90deg,#8e2219,#c9b28a 50%,#3f6b3a)}
.m5 .pf .jm1 b{position:absolute;top:-7px;width:20px;height:20px;margin-left:-10px;box-sizing:border-box;border-radius:50%;background:#3a2a1a;border:2px solid #f3e6c8}
.m5 .fin.pf .cd .scs{flex:1;height:auto}
.m5 .pf .cd .nv{flex:1;grid-template-columns:92px minmax(0,1fr)}
.m5 .pf .cd .nv .mqx{height:auto;padding:0 6px;font-size:19px;text-align:center}.m5 .pf .cd .nv .mqx em{display:block;font-size:31px;white-space:nowrap}
.m5 .pf .scs .t{font-size:17px;top:4px}
.m5 .pf .scs .ran,.m5 .pf .nv .scs .ran{left:6px;right:6px;width:auto;margin:0;top:25px}
.m5 .pf .scs.plus .ran,.m5 .pf .nv .scs.plus .ran{left:28px;right:28px}
.m5 .pf .scs .fl,.m5 .pf .nv .scs .fl{width:30px}.m5 .pf .scs .fl.p{left:0}.m5 .pf .scs .fl.n{right:0}
.m5 .pf .scs .s{font-size:17px}.m5 .pf .nv .scs .s{font-size:15px}
.m5 .pf .scs .sj{--s:58px!important}.m5 .pf .scs .v{width:50px;height:50px;margin:4px}
.m5 .pf .avis{border:0;padding:0;gap:4px;justify-content:space-between;white-space:nowrap}
.m5 .pf .avis .sepv{display:none}
.m5 .pf .avis .lab,.m5 .pf .avis .plume{font-size:16px}.m5 .pf .avis .plume{gap:3px}.m5 .pf .avis .plume svg{width:16px;height:16px}
.m5 .pf .avis .note{gap:0}.m5 .pf .avis .note button{font-size:21px;padding:0 1px}
.m5 .fin.parch.pf .act{gap:10px;margin:0;flex-wrap:nowrap}
.m5 .fin.parch.pf .act .btn,.m5 .fin.parch.pf.stat .act .btn{flex:1 1 auto;display:flex;align-items:center;justify-content:center;gap:6px;font-size:17px;padding:10px 8px;white-space:nowrap}
.m5 .fin.pf .fb{flex:1;margin-top:6px}.m5 .fin.pf .fb .com{flex:1;height:auto;font-size:18px}.m5 .fin.pf .fb .lab{font-size:18px}.m5 .fin.pf .fb .note button{font-size:30px}
.m5 .fin.pf .chf2{flex:1;gap:8px;justify-content:space-evenly}
.m5 .pf .chf2 .jm{font-size:19px}.m5 .pf .chf2 .jm i{width:420px;height:9px;border-radius:5px;box-sizing:border-box;border:1px solid #3a2a1a}.m5 .pf .chf2 .jm b{top:-7px;width:20px;height:20px;margin-left:-10px}
.m5 .pf .chf2 .lc{font-size:17.5px;min-height:62px}.m5 .pf .chf2 .lc small{font-size:15px}
.m5 .fin.pf .stf{flex:1;justify-content:space-evenly}
.m5 .pf .stf .crb svg{width:100%;height:auto}
.m5 .pf .stf .pil button,.m5 .pf .stf .leg{font-size:15px}.m5 .pf .stf .chf b{font-size:23px}.m5 .pf .stf .chf span{font-size:14.5px}.m5 .pf .stf .tit{font-size:16px}.m5 .pf .stf .rec div{font-size:18px}
`;

/** Le milieu de la page : chiffres et jauge à gauche, succès et avis à droite. */
export function milieuHtml(chiffres: string, jauge: string, succes: string, avis: string): string {
  return `<div class="mid"><div class="cg">${chiffres}${jauge}</div><div class="cd">${succes}${avis}</div></div>`;
}
