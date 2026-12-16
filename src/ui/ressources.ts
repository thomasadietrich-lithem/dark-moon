/**
 * Ressources (v0.0.12, Thomas, 2026-12-16) : en bas de l'écran, une jauge par ressource avec son picto (picto,
 * puis jauge). Toucher un picto ouvre le menu économique, sur le modèle de l'arbre technologique : chaque
 * ressource avec son picto (grisée si elle n'est pas débloquée), sa réserve, sa production et un mini graphique.
 */
import { tr } from "../i18n/i18n";
import { picto } from "../render/pictos";
import { AGE_STOCK, NOM_STOCK, PICTO_STOCK, RESERVE_MAX, STOCKS, type Stock } from "../data/batiments";
import type { Horloge } from "../core/calendrier";

export interface EtatEco {
  stocks: Record<Stock, number>;
  historique: Record<Stock, number>[];
  debloque: Set<Stock>;
  production: Record<Stock, number>;
}

const AGES = ["", "I", "II", "III", "IV", "V"];

function dessin(p: string, d: number, alpha: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = Math.round(d * dpr);
  c.style.width = c.style.height = `${d}px`;
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);
  picto(g, p, d / 2, d / 2, d * 0.36, alpha);
  return c;
}

export class BarreRessources {
  private root = document.createElement("div");
  private cases = new Map<Stock, { el: HTMLButtonElement; fill: HTMLDivElement }>();
  private eco = document.createElement("div");
  private liste = document.createElement("div");
  private last = "";
  private pauseAvant = false;
  ouvert = false;

  constructor(private horloge: Horloge, private etat: () => EtatEco) {
    const css = document.createElement("style");
    css.textContent = `
      .res{position:fixed;z-index:9;display:flex;gap:6px;justify-content:center;pointer-events:none}
      .res button{pointer-events:auto;display:flex;flex-direction:column;align-items:center;gap:3px;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);border-radius:8px;padding:4px 8px 6px;cursor:pointer;color:#f2ecdc}
      .res button:hover{background:rgba(255,214,120,.14)}
      .res button.non{opacity:.4}
      .res .jg{width:100%;height:6px;border-radius:3px;background:rgba(242,236,220,.14);overflow:hidden;position:relative}
      .res .jg div{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:#e9d9a8;transition:width .5s}
      .eco{position:fixed;z-index:20;display:none;flex-direction:column;box-sizing:border-box;background:rgba(12,10,22,.93);border:1px solid rgba(255,214,120,.4);border-radius:10px;color:#f2ecdc;font:13px Georgia,serif;overflow:hidden}
      .eco.on{display:flex}
      .eco .hd{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid rgba(255,214,120,.25)}
      .eco .hd h2{font-size:17px;font-weight:normal;margin:0 auto 0 0;letter-spacing:.04em}
      .eco .hd button{font:inherit;color:inherit;background:rgba(255,214,120,.08);border:1px solid rgba(255,214,120,.35);border-radius:6px;padding:4px 10px;cursor:pointer}
      .eco .li{flex:1;overflow:auto;padding:8px 14px;display:flex;flex-direction:column;gap:6px}
      .eco .rg{display:grid;grid-template-columns:48px 1fr 90px 160px;align-items:center;gap:12px;padding:3px 8px;border-radius:8px;background:rgba(242,236,220,.04)}
      .eco .rg.non{opacity:.38}
      .eco .rg canvas.p{border-radius:50%;background:rgba(40,34,60,.9);border:2px solid rgba(242,236,220,.35)}
      .eco .rg b{font-weight:normal;font-size:15px;display:block}
      .eco .rg small{opacity:.6}
      .eco .rg .v{text-align:right;font-size:15px}`;
    document.head.appendChild(css);
    this.root.className = "res";
    for (const k of STOCKS) {
      const b = document.createElement("button");
      b.title = tr(NOM_STOCK[k]);
      const jg = document.createElement("div");
      jg.className = "jg";
      const fill = document.createElement("div");
      jg.appendChild(fill);
      b.append(dessin(PICTO_STOCK[k], 34, 1), jg);
      b.onclick = () => this.ouvrir();
      this.root.appendChild(b);
      this.cases.set(k, { el: b, fill });
    }
    document.body.appendChild(this.root);

    this.eco.className = "eco";
    const hd = document.createElement("div");
    hd.className = "hd";
    const h = document.createElement("h2");
    h.textContent = tr("Économie");
    const x = document.createElement("button");
    x.textContent = "✕";
    x.onclick = () => this.fermer();
    hd.append(h, x);
    this.liste.className = "li";
    this.eco.append(hd, this.liste);
    document.body.appendChild(this.eco);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.ouvert) this.fermer();
    });
  }

  /** Place la barre en bas du cadre de la carte. */
  place(rx: number, ry: number, rw: number, rh: number, fs: number): void {
    const s = this.root.style;
    s.left = `${rx + 10}px`;
    s.width = `${rw - 20}px`;
    s.top = `${ry + rh - Math.round(58 * fs) - 10}px`;
    s.height = `${Math.round(58 * fs)}px`;
    this.root.querySelectorAll<HTMLButtonElement>("button").forEach((b) => (b.style.minWidth = `${Math.round(64 * fs)}px`));
    if (this.ouvert) {
      const e = this.eco.style;
      const w = Math.min(rw - 40, 620), hh = Math.min(rh - 30, 600);
      e.left = `${rx + (rw - w) / 2}px`;
      e.top = `${ry + (rh - hh) / 2}px`;
      e.width = `${w}px`;
      e.height = `${hh}px`;
    }
  }

  maj(): void {
    const e = this.etat();
    const k = JSON.stringify([STOCKS.map((s) => Math.round(e.stocks[s])), [...e.debloque]]);
    if (k === this.last) return;
    this.last = k;
    for (const [s, c] of this.cases) {
      c.el.classList.toggle("non", !e.debloque.has(s));
      c.fill.style.width = `${Math.min(100, (100 * e.stocks[s]) / RESERVE_MAX)}%`;
      c.el.title = `${tr(NOM_STOCK[s])} : ${Math.floor(e.stocks[s])}`;
    }
  }

  ouvrir(): void {
    const e = this.etat();
    this.liste.innerHTML = "";
    for (const s of STOCKS) {
      const ok = e.debloque.has(s);
      const rg = document.createElement("div");
      rg.className = ok ? "rg" : "rg non";
      const p = dessin(PICTO_STOCK[s], 44, 1);
      p.className = "p";
      const n = document.createElement("div");
      const b = document.createElement("b");
      b.textContent = tr(NOM_STOCK[s]);
      const sm = document.createElement("small");
      sm.textContent = ok ? `+${e.production[s]} / ${tr("mois")}` : `${tr("Âge")} ${AGES[AGE_STOCK[s]]}`;
      n.append(b, sm);
      const v = document.createElement("div");
      v.className = "v";
      v.textContent = ok ? String(Math.floor(e.stocks[s])) : "—";
      rg.append(p, n, v, this.graphe(e.historique.map((h) => h[s]).concat([e.stocks[s]]), ok));
      this.liste.appendChild(rg);
    }
    this.ouvert = true;
    this.eco.classList.add("on");
    this.pauseAvant = this.horloge.enPause;
    this.horloge.enPause = true;
  }

  fermer(): void {
    if (!this.ouvert) return;
    this.ouvert = false;
    this.eco.classList.remove("on");
    this.horloge.enPause = this.pauseAvant;
  }

  /** Mini graphique de la réserve, mois par mois. */
  private graphe(v: number[], ok: boolean): HTMLCanvasElement {
    const W = 160, H = 40;
    const c = document.createElement("canvas");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = W * dpr;
    c.height = H * dpr;
    c.style.width = `${W}px`;
    c.style.height = `${H}px`;
    const g = c.getContext("2d")!;
    g.scale(dpr, dpr);
    g.strokeStyle = "rgba(242,236,220,.15)";
    g.beginPath();
    g.moveTo(0, H - 0.5);
    g.lineTo(W, H - 0.5);
    g.stroke();
    if (!ok || v.length < 2) return c;
    const max = Math.max(10, ...v);
    const pts = v.map((y, i) => [(i / (v.length - 1)) * (W - 4) + 2, H - 3 - (y / max) * (H - 8)] as const);
    g.beginPath();
    g.moveTo(pts[0][0], H);
    for (const [x, y] of pts) g.lineTo(x, y);
    g.lineTo(pts[pts.length - 1][0], H);
    g.closePath();
    g.fillStyle = "rgba(233,217,168,.18)";
    g.fill();
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.strokeStyle = "#e9d9a8";
    g.lineWidth = 1.6;
    g.stroke();
    return c;
  }
}
