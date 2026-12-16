/**
 * Bandeau du haut (v0.0.9) : une seule rangée de widgets, tous de la même hauteur et sur la même ligne.
 * À gauche : la lune (phase, prochaine pleine lune, date), le centrage sur les terres découvertes, l'arbre
 * technologique. À droite : pause / accélérer, la frise des mois, la roue crantée des paramètres.
 */
import type { Horloge } from "../core/calendrier";
import { tr } from "../i18n/i18n";
import { drawFrise, drawGrandeLune } from "../render/frise";
import { CommandesTemps } from "./temps";

const SVG = {
  centrer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/></svg>`,
  arbre: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="4.5" r="2.4"/><circle cx="5" cy="19.5" r="2.4"/><circle cx="12" cy="19.5" r="2.4"/><circle cx="19" cy="19.5" r="2.4"/><path d="M12 7v10M12 11.5H5.8a.8.8 0 0 0-.8.8V17M12 11.5h6.2a.8.8 0 0 1 .8.8V17"/></svg>`,
  roue: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M10.3 2.8h3.4l.5 2.6 1.6.7 2.2-1.5 2.4 2.4-1.5 2.2.7 1.6 2.6.5v3.4l-2.6.5-.7 1.6 1.5 2.2-2.4 2.4-2.2-1.5-1.6.7-.5 2.6h-3.4l-.5-2.6-1.6-.7-2.2 1.5-2.4-2.4 1.5-2.2-.7-1.6-2.6-.5v-3.4l2.6-.5.7-1.6-1.5-2.2 2.4-2.4 2.2 1.5 1.6-.7z"/><circle cx="12" cy="12" r="3.2"/></svg>`,
};

export interface ActionsBandeau { centrer(): void; arbre(): void; parametres(): void }

export class Bandeau {
  private root = document.createElement("div");
  private lune = document.createElement("canvas");
  private frise = document.createElement("canvas");
  readonly temps: CommandesTemps;
  private last = "";
  private fs = 1;

  constructor(horloge: Horloge, actions: ActionsBandeau) {
    const css = document.createElement("style");
    css.textContent = `
      .bdo{position:fixed;z-index:9;display:flex;align-items:stretch;pointer-events:none}
      .bdo .grp{display:flex;align-items:stretch}
      .bdo .wid{pointer-events:auto;box-sizing:border-box;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);border-radius:8px;overflow:hidden}
      .bdo canvas.wid{display:block}
      .bdo button.wid.ic{color:#f2ecdc;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
      .bdo button.wid.ic:hover,.tps button:hover{background:rgba(255,214,120,.14)}
      .bdo button.wid.ic svg{width:56%;height:56%}
      .bdo .sp{flex:1}
      .tps{display:flex;flex-direction:column}
      .tps button{flex:1;font-family:Georgia,serif;color:#f2ecdc;background:none;border:0;cursor:pointer;padding:0}
      .tps button+button{border-top:1px solid rgba(255,214,120,.25)}`;
    document.head.appendChild(css);
    this.root.className = "bdo";
    this.lune.className = "wid";
    this.frise.className = "wid";
    this.temps = new CommandesTemps(horloge);
    const bouton = (svg: string, titre: string, f: () => void) => {
      const b = document.createElement("button");
      b.className = "wid ic";
      b.innerHTML = svg;
      b.title = tr(titre);
      b.onclick = f;
      return b;
    };
    const gauche = document.createElement("div");
    gauche.className = "grp";
    gauche.append(this.lune, bouton(SVG.centrer, "Centrer sur mes terres", actions.centrer), bouton(SVG.arbre, "Arbre technologique", actions.arbre));
    const droite = document.createElement("div");
    droite.className = "grp";
    droite.append(this.temps.root, this.frise, bouton(SVG.roue, "Paramètres", actions.parametres));
    const sp = document.createElement("div");
    sp.className = "sp";
    this.root.append(gauche, sp, droite);
    document.body.appendChild(this.root);
  }

  /** Place le bandeau en haut du cadre de la carte (pixels d'écran). */
  place(rx: number, ry: number, rw: number, fs: number): void {
    this.fs = fs;
    this.temps.update(fs);
    const key = `${rx}|${ry}|${rw}|${fs}`;
    if (key === this.last) return;
    this.last = key;
    const h = Math.round(62 * fs);
    const gap = Math.round(6 * fs);
    const s = this.root.style;
    s.left = `${rx + 10}px`;
    s.top = `${ry + 10}px`;
    s.width = `${rw - 20}px`;
    s.height = `${h}px`;
    this.root.querySelectorAll<HTMLElement>(".grp").forEach((g) => (g.style.gap = `${gap}px`));
    this.root.querySelectorAll<HTMLElement>(".ic").forEach((b) => {
      b.style.width = `${h}px`;
    });
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const [c, w] of [[this.lune, 168], [this.frise, 300]] as const) {
      c.style.width = `${Math.round(w * fs)}px`;
      c.style.height = `${h}px`;
      c.width = Math.round(w * fs * dpr);
      c.height = Math.round(h * dpr);
    }
  }

  /** Redessine la lune et la frise (à chaque image). */
  draw(jour: number, nuit: number): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const [c, f] of [
      [this.lune, (g: CanvasRenderingContext2D) => drawGrandeLune(g, jour, nuit, 0, 0, this.fs)],
      [this.frise, (g: CanvasRenderingContext2D) => drawFrise(g, jour, 300 * this.fs, 0, this.fs)],
    ] as const) {
      const g = c.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      f(g);
    }
  }
}
