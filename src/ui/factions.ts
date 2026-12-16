/**
 * Widget vertical à droite (v0.0.10) : l'influence des trois factions, en jauges verticales. Une faction qui dépasse
 * 100 % fait perdre la partie (directeur) : la jauge rougit à partir de 80 %.
 */
import { tr } from "../i18n/i18n";
import type { Faction } from "../core/jeu";

const EMBLEME: Record<Faction, string> = {
  aristocrates: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z"/><rect x="5" y="19" width="14" height="2" rx="1"/></svg>`,
  miliciens: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l7 3v5c0 5-3.2 8.3-7 10-3.8-1.7-7-5-7-10V6z"/><path d="M12 7v10M8.5 11h7"/></svg>`,
  clerge: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3a1.4 1.4 0 0 1 1.4 1.4V5a6 6 0 0 1 4.6 5.8V15l2 3H4l2-3v-4.2A6 6 0 0 1 10.6 5v-.6A1.4 1.4 0 0 1 12 3z"/><circle cx="12" cy="20.3" r="1.7"/></svg>`,
};
const NOM: Record<Faction, string> = { aristocrates: "Aristocrates", miliciens: "Miliciens", clerge: "Clergé" };
const COUL: Record<Faction, string> = { aristocrates: "#d9b45a", miliciens: "#9fb4c8", clerge: "#c9a0d8" };

export class WidgetFactions {
  private root = document.createElement("div");
  private barres = new Map<Faction, { fill: HTMLDivElement; val: HTMLSpanElement }>();
  private last = "";

  constructor() {
    const css = document.createElement("style");
    css.textContent = `
      .fac{position:fixed;z-index:9;display:flex;gap:8px;justify-content:center;box-sizing:border-box;padding:10px 8px;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);border-radius:8px;font-family:Georgia,serif;color:#f2ecdc}
      .fac .col{display:flex;flex-direction:column;align-items:center;gap:5px}
      .fac .val{font-size:11px}
      .fac .bar{position:relative;width:12px;flex:1;border-radius:6px;background:rgba(242,236,220,.12);overflow:hidden;border:1px solid rgba(242,236,220,.2)}
      .fac .bar div{position:absolute;left:0;right:0;bottom:0;border-radius:6px;transition:height .4s}
      .fac .bar i{position:absolute;left:0;right:0;top:20%;border-top:1px dashed rgba(255,110,90,.6)}
      .fac svg{width:20px;height:20px}`;
    document.head.appendChild(css);
    this.root.className = "fac";
    for (const f of ["aristocrates", "miliciens", "clerge"] as Faction[]) {
      const col = document.createElement("div");
      col.className = "col";
      col.title = tr(NOM[f]);
      const val = document.createElement("span");
      val.className = "val";
      const bar = document.createElement("div");
      bar.className = "bar";
      const fill = document.createElement("div");
      bar.append(fill, document.createElement("i"));
      const em = document.createElement("span");
      em.innerHTML = EMBLEME[f];
      em.style.color = COUL[f];
      col.append(val, bar, em);
      this.root.appendChild(col);
      this.barres.set(f, { fill, val });
    }
    document.body.appendChild(this.root);
  }

  place(right: number, top: number, fs: number): void {
    const s = this.root.style;
    s.left = `${right - Math.round(100 * fs)}px`;
    s.top = `${top}px`;
    s.width = `${Math.round(100 * fs)}px`;
    s.height = `${Math.round(190 * fs)}px`;
  }

  maj(inf: Record<Faction, number>): void {
    const k = JSON.stringify(inf);
    if (k === this.last) return;
    this.last = k;
    for (const [f, b] of this.barres) {
      const v = Math.round(inf[f]);
      b.val.textContent = `${v}%`;
      b.fill.style.height = `${Math.min(100, v)}%`;
      b.fill.style.background = v >= 80 ? "#e2483a" : COUL[f];
    }
  }
}
