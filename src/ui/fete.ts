/**
 * Fête d'un objectif atteint (audit de l'expérience du joueur, lot 2, Thomas, 2026-12-25). Une copie de l'encadré de
 * l'objectif reste à sa place : un sceau de cire s'y pose, des étincelles partent, puis le gain vole vers sa réserve.
 * Rien ne bloque : la copie laisse passer tous les touchers, et l'objectif suivant s'annonce après elle.
 */
import { volerPieces } from "./pieces_or";
import { tr } from "../i18n/i18n";
import { FETE } from "../data/recompenses";
import { picto } from "../render/pictos";

const CSS = `
.obj.objfete{pointer-events:none;z-index:13;border-color:#ffd678;visibility:visible;animation:fetecadre ${FETE.duree}s ease-in-out forwards}
.obj.objfete b,.obj.objfete .lg{opacity:.55}
.obj.objfete small{color:#ffe09a;opacity:1}
@keyframes fetecadre{0%{box-shadow:0 0 0 rgba(255,214,120,0)}12%{box-shadow:0 0 34px 6px rgba(255,214,120,.75);background-color:rgba(74,54,22,.92)}40%{box-shadow:0 0 18px 2px rgba(255,214,120,.45);background-color:rgba(44,32,22,.9)}84%{opacity:1}100%{opacity:0;box-shadow:0 0 0 rgba(255,214,120,0)}}
.fsceau{position:fixed;z-index:15;pointer-events:none;width:58px;height:58px;margin:-29px 0 0 -29px;animation:fetesceau ${FETE.duree}s linear forwards}
.fsceau svg{width:100%;height:100%;filter:drop-shadow(0 3px 4px rgba(0,0,0,.6))}
@keyframes fetesceau{0%{opacity:0;transform:scale(2.3) rotate(-24deg)}11%{opacity:1;transform:scale(.9) rotate(-9deg)}16%{transform:scale(1.07) rotate(-9deg)}21%,86%{opacity:1;transform:scale(1) rotate(-9deg)}100%{opacity:0;transform:scale(1) rotate(-9deg)}}
.fmot{position:fixed;z-index:15;pointer-events:none;transform:translate(-50%,-100%);font:italic 25px 'IM Fell English',Georgia,serif;color:#ffe9b8;text-shadow:0 0 12px rgba(255,190,80,.9),0 2px 3px #000;white-space:nowrap;animation:fetemot ${FETE.duree}s ease-out forwards}
@keyframes fetemot{0%,9%{opacity:0;margin-top:8px}22%,80%{opacity:1;margin-top:0}100%{opacity:0;margin-top:-6px}}
.fetin{position:fixed;z-index:14;pointer-events:none;width:7px;height:7px;margin:-3.5px;border-radius:50%;background:radial-gradient(#fff6d8,#ffc65a 45%,rgba(255,170,50,0) 72%);opacity:0;animation:fetetin .85s cubic-bezier(.15,.7,.4,1) .2s forwards}
@keyframes fetetin{0%{opacity:1;transform:none}70%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(.3)}}
.fvol{position:fixed;z-index:16;pointer-events:none;opacity:0;animation:fetevx var(--d) linear var(--r) forwards}
.fvol canvas{display:block;margin:-13px 0 0 -13px;animation:fetevy var(--d) cubic-bezier(.15,.75,.5,1) var(--r) forwards;filter:drop-shadow(0 0 5px rgba(255,205,100,.9))}
@keyframes fetevx{0%{opacity:0}12%,94%{opacity:1}100%{opacity:0;transform:translateX(var(--x))}}
@keyframes fetevy{to{transform:translateY(var(--y)) scale(.8)}}
body.menuon .objfete,body.menuon .fsceau,body.menuon .fmot,body.menuon .fetin,body.menuon .fvol{display:none}
@media (prefers-reduced-motion:reduce){.fetin,.fvol{display:none}}`;

/** Cire rouge au bord irrégulier, coche gravée (D159 : la couronne est l'emblème des Aristocrates). */
const SCEAU = `<svg viewBox="0 0 64 64"><defs><radialGradient id="fcire" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#e0584a"/><stop offset=".5" stop-color="#ad2a22"/><stop offset="1" stop-color="#6d1412"/></radialGradient></defs>
<path d="M32 3c6 0 8 4 13 6s10 3 12 9-1 9 1 14 4 8 1 14-9 5-13 9-8 7-14 6-8-4-14-5-11-2-14-8 1-10 0-15-4-9-1-15 9-5 14-9 9-6 15-6z" fill="url(#fcire)"/>
<circle cx="32" cy="32" r="20" fill="none" stroke="#5c100f" stroke-width="1.6" opacity=".75"/><circle cx="32" cy="33" r="20" fill="none" stroke="#f08a78" stroke-width=".7" opacity=".5"/>
<path d="M21 33.5l7.5 7.5L44 24.5" fill="none" stroke="#5c100f" stroke-width="8.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 33.5l7.5 7.5L44 24.5" fill="none" stroke="#ffdf9a" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

let pose = false;
export interface GainFete { picto: string; quantite: number; cible: Element | null }

/** Joue la fête au-dessus de l'encadré `cadre` (une copie prête à poser) ; `fini` est appelé une fois tout effacé. */
export function feter(cadre: HTMLElement, gains: GainFete[], fini: () => void): () => void {
  if (!pose) {
    pose = true;
    const st = document.createElement("style");
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  const els: HTMLElement[] = [cadre];
  cadre.classList.add("objfete");
  document.body.appendChild(cadre);
  const r = cadre.getBoundingClientRect();
  const el = (cls: string, x: number, y: number): HTMLElement => {
    const d = document.createElement("div");
    d.className = cls;
    d.style.left = `${x}px`;
    d.style.top = `${y}px`;
    document.body.appendChild(d);
    els.push(d);
    return d;
  };
  const sx = r.right - 26, sy = Math.min(r.top + r.height / 2, window.innerHeight - 32);
  el("fsceau", sx, sy).innerHTML = SCEAU;
  el("fmot", r.left + r.width / 2, r.top - 5).textContent = tr("Accompli !");
  // étincelles : une gerbe régulière, sans hasard, un peu aplatie
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + (i % 3) * 0.21, d = 38 + ((i * 37) % 46);
    const e = el("fetin", sx, sy);
    e.style.setProperty("--x", `${Math.cos(a) * d * 1.25}px`);
    e.style.setProperty("--y", `${Math.sin(a) * d}px`);
  }
  // le gain part du sceau et rejoint sa réserve en cloche
  for (const g of gains) {
    const c = g.cible?.getBoundingClientRect();
    if (!c || !c.width) continue;
    const n = Math.min(6, g.quantite);
    if (g.picto === "or") {
      // D211 bis (Thomas, 2026-12-27 15 h 03) : les pièces d'or sautent vers le haut avant de rejoindre le widget de l'or
      const ar = FETE.arrivee;
      volerPieces(sx, sy, c.left + Math.min(c.width / 2, 24), c.top + c.height / 2, Math.min(8, Math.max(3, g.quantite)), {
        saut: true, duree: 1.1, decalage: 0.06, delai: Math.max(0, ar - 1.1 - 0.06 * 3) });
      continue;
    }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (let i = 0; i < n; i++) {
      const v = el("fvol", sx, sy);
      const k = document.createElement("canvas");
      k.width = k.height = 26 * dpr;
      k.style.width = k.style.height = "26px";
      const x = k.getContext("2d")!;
      x.scale(dpr, dpr);
      picto(x, g.picto, 13, 13, 11, 1, "couleur");
      v.appendChild(k);
      v.style.setProperty("--x", `${c.left + Math.min(c.width / 2, 24) - sx}px`);
      v.style.setProperty("--y", `${c.top + c.height / 2 - sy}px`);
      v.style.setProperty("--d", "0.8s");
      v.style.setProperty("--r", `${FETE.arrivee - 0.8 + (i - n + 1) * 0.06}s`);
    }
  }
  let faite = false;
  const finir = (): void => {
    if (faite) return;
    faite = true;
    for (const e of els) e.remove();
    fini();
  };
  setTimeout(finir, FETE.duree * 1000);
  return finir;
}
