/**
 * Arbre technologique (maquette, v0.0.9) : bouton du bandeau → le temps se met en pause, un panneau s'ouvre
 * au-dessus de la carte. Pastilles illustrées (pictos 3D), liens entre technologies, description au clic.
 * Trois mises en page à comparer : par âges (colonnes), par ressources (lignes), en cercle.
 */
import type { Horloge } from "../core/calendrier";
import { tr } from "../i18n/i18n";
import { picto } from "../render/pictos";
import { AGE_NOM, BRANCHE_NOM, TECHNOS, type Branche, type Techno } from "../data/technologies";

type Layout = "ages" | "ressources" | "cercle";
const BRANCHES: Branche[] = ["nourriture", "bois", "argile", "pierre", "fer"];

export class ArbreTechno {
  private root = document.createElement("div");
  private stage = document.createElement("div");
  private svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  private fiche = document.createElement("div");
  private layout: Layout = "ages";
  private choisi: Techno | null = null;
  private pauseAvant = false;
  /** Technologies déjà acquises (exemple). */
  acquis = new Set(["bucheron", "champs"]);
  ouvert = false;

  constructor(private horloge: Horloge) {
    const css = document.createElement("style");
    css.textContent = `
      .arb{position:fixed;z-index:20;display:none;flex-direction:column;box-sizing:border-box;background:rgba(12,10,22,.93);border:1px solid rgba(255,214,120,.4);border-radius:10px;color:#f2ecdc;font:13px Georgia,serif;overflow:hidden}
      .arb.on{display:flex}
      .arb .hd{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid rgba(255,214,120,.25)}
      .arb .hd h2{font-size:17px;font-weight:normal;margin:0 auto 0 0;letter-spacing:.04em}
      .arb .hd i{font-size:11px;opacity:.6;margin-right:auto}
      .arb button{font:inherit;color:inherit;background:rgba(255,214,120,.08);border:1px solid rgba(255,214,120,.35);border-radius:6px;padding:4px 10px;cursor:pointer}
      .arb button.on{background:rgba(255,214,120,.3)}
      .arb .bd{position:relative;flex:1;display:flex;min-height:0}
      .arb .st{position:relative;flex:1}
      .arb svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
      .arb .nd{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;width:96px;text-align:center;font-size:11px;line-height:1.15;background:none;border:0;padding:0}
      .arb .nd canvas{border-radius:50%;background:rgba(40,34,60,.9);border:2px solid rgba(242,236,220,.35)}
      .arb .nd.acq canvas{border-color:#ffd678;box-shadow:0 0 10px rgba(255,214,120,.45)}
      .arb .nd.dis canvas{border-color:rgba(242,236,220,.9)}
      .arb .nd.ver{opacity:.45}
      .arb .nd.sel canvas{box-shadow:0 0 0 3px rgba(255,214,120,.8)}
      .arb .lb{position:absolute;font-size:11px;letter-spacing:.06em;text-transform:uppercase;opacity:.55}
      .arb .fi{width:230px;padding:14px;border-left:1px solid rgba(255,214,120,.25);display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center}
      .arb .fi p{margin:0;opacity:.9}
      .arb .fi small{opacity:.6}`;
    document.head.appendChild(css);
    this.root.className = "arb";
    const hd = document.createElement("div");
    hd.className = "hd";
    const h2 = document.createElement("h2");
    h2.textContent = tr("Arbre technologique");
    const note = document.createElement("i");
    note.textContent = tr("Exemple, contenu à définir");
    hd.append(h2, note);
    const lays: [Layout, string][] = [["ages", "Par âges"], ["ressources", "Par ressources"], ["cercle", "En cercle"]];
    const lb: HTMLButtonElement[] = [];
    for (const [k, n] of lays) {
      const b = document.createElement("button");
      b.textContent = tr(n);
      b.onclick = () => {
        this.layout = k;
        lb.forEach((x, i) => x.classList.toggle("on", lays[i][0] === k));
        this.render();
      };
      b.classList.toggle("on", k === this.layout);
      lb.push(b);
      hd.appendChild(b);
    }
    const close = document.createElement("button");
    close.textContent = "✕";
    close.title = tr("Fermer");
    close.onclick = () => this.fermer();
    hd.appendChild(close);
    const bd = document.createElement("div");
    bd.className = "bd";
    this.stage.className = "st";
    this.stage.appendChild(this.svg);
    this.fiche.className = "fi";
    bd.append(this.stage, this.fiche);
    this.root.append(hd, bd);
    document.body.appendChild(this.root);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.ouvert) this.fermer();
    });
  }

  ouvrir(rx: number, ry: number, rw: number, rh: number): void {
    const m = Math.max(10, rw * 0.04);
    const s = this.root.style;
    s.left = `${rx + m}px`;
    s.top = `${ry + m + 40}px`;
    s.width = `${rw - 2 * m}px`;
    s.height = `${rh - 2 * m - 40}px`;
    this.pauseAvant = this.horloge.enPause;
    this.horloge.enPause = true;
    this.ouvert = true;
    this.root.classList.add("on");
    this.render();
  }

  fermer(): void {
    this.ouvert = false;
    this.root.classList.remove("on");
    this.horloge.enPause = this.pauseAvant;
  }

  basculer(rx: number, ry: number, rw: number, rh: number): void {
    if (this.ouvert) this.fermer();
    else this.ouvrir(rx, ry, rw, rh);
  }

  private etat(t: Techno): "acq" | "dis" | "ver" {
    if (this.acquis.has(t.id)) return "acq";
    return t.requis.every((r) => this.acquis.has(r)) ? "dis" : "ver";
  }

  /** Positions des pastilles en fraction de la scène (0 à 1). */
  private positions(): Map<string, [number, number]> {
    const pos = new Map<string, [number, number]>();
    if (this.layout === "ages") {
      for (let a = 1; a <= 4; a++) {
        const l = TECHNOS.filter((t) => t.age === a);
        l.forEach((t, i) => pos.set(t.id, [(a - 0.5) / 4, (i + 1) / (l.length + 1)]));
      }
    } else if (this.layout === "ressources") {
      BRANCHES.forEach((b, j) => {
        const l = TECHNOS.filter((t) => t.branche === b);
        const parAge = new Map<number, number>();
        for (const t of l) {
          const k = parAge.get(t.age) ?? 0;
          parAge.set(t.age, k + 1);
          pos.set(t.id, [0.12 + ((t.age - 0.5) / 4) * 0.86 + k * 0.08, (j + 0.5) / BRANCHES.length]);
        }
      });
    } else {
      const sorted = [...TECHNOS].sort((a, b) => BRANCHES.indexOf(a.branche) - BRANCHES.indexOf(b.branche) || a.age - b.age);
      sorted.forEach((t, i) => {
        const ang = -Math.PI / 2 + (i / sorted.length) * Math.PI * 2;
        const r = 0.1 + t.age * 0.095;
        pos.set(t.id, [0.5 + Math.cos(ang) * r * 1.45, 0.5 + Math.sin(ang) * r * 1.9]);
      });
    }
    return pos;
  }

  private render(): void {
    const W = this.stage.clientWidth;
    const H = this.stage.clientHeight;
    this.stage.querySelectorAll(".nd,.lb").forEach((n) => n.remove());
    this.svg.innerHTML = "";
    this.svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const pos = this.positions();
    const P = (id: string): [number, number] => {
      const p = pos.get(id)!;
      return [p[0] * W, p[1] * H];
    };
    // étiquettes : âges, ressources ou anneaux
    const lab = (txt: string, x: number, y: number) => {
      const d = document.createElement("div");
      d.className = "lb";
      d.textContent = txt;
      d.style.left = `${x}px`;
      d.style.top = `${y}px`;
      this.stage.appendChild(d);
    };
    if (this.layout === "ages") for (let a = 1; a <= 4; a++) lab(tr(AGE_NOM[a]), ((a - 0.5) / 4) * W - 50, 6);
    else if (this.layout === "ressources") BRANCHES.forEach((b, j) => lab(tr(BRANCHE_NOM[b]), 10, ((j + 0.5) / BRANCHES.length) * H - 7));
    else {
      for (let a = 1; a <= 4; a++) {
        const r = 0.1 + a * 0.095;
        const e = document.createElementNS("http://www.w3.org/2000/svg", "ellipse");
        e.setAttribute("cx", `${W / 2}`);
        e.setAttribute("cy", `${H / 2}`);
        e.setAttribute("rx", `${r * 1.45 * W}`);
        e.setAttribute("ry", `${r * 1.9 * H}`);
        e.setAttribute("fill", "none");
        e.setAttribute("stroke", "rgba(255,214,120,0.12)");
        this.svg.appendChild(e);
      }
    }
    // liens
    for (const t of TECHNOS) {
      for (const r of t.requis) {
        const [x0, y0] = P(r);
        const [x1, y1] = P(t.id);
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        const mx = (x0 + x1) / 2;
        path.setAttribute("d", this.layout === "cercle" ? `M${x0},${y0} Q${W / 2},${H / 2} ${x1},${y1}` : `M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1}`);
        path.setAttribute("fill", "none");
        const on = this.acquis.has(r);
        path.setAttribute("stroke", on ? "rgba(255,214,120,0.7)" : "rgba(242,236,220,0.22)");
        path.setAttribute("stroke-width", on ? "2" : "1.5");
        this.svg.appendChild(path);
      }
    }
    // pastilles
    const D = Math.max(40, Math.min(58, H / 7));
    for (const t of TECHNOS) {
      const [x, y] = P(t.id);
      const b = document.createElement("button");
      b.className = `nd ${this.etat(t)}${this.choisi === t ? " sel" : ""}`;
      b.style.left = `${x}px`;
      b.style.top = `${y}px`;
      const c = document.createElement("canvas");
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = D * dpr;
      c.height = D * dpr;
      c.style.width = c.style.height = `${D}px`;
      const g = c.getContext("2d")!;
      g.scale(dpr, dpr);
      picto(g, t.picto, D / 2, D / 2, D * 0.32, this.etat(t) === "ver" ? 0.6 : 1);
      const n = document.createElement("span");
      n.textContent = tr(t.nom);
      b.append(c, n);
      b.onclick = () => {
        this.choisi = t;
        this.render();
      };
      this.stage.appendChild(b);
    }
    this.renderFiche();
  }

  private renderFiche(): void {
    const f = this.fiche;
    f.innerHTML = "";
    const t = this.choisi;
    if (!t) {
      const p = document.createElement("p");
      p.textContent = tr("Touchez une pastille pour lire sa description.");
      f.appendChild(p);
      return;
    }
    const c = document.createElement("canvas");
    c.width = c.height = 180;
    c.style.width = c.style.height = "90px";
    const g = c.getContext("2d")!;
    g.scale(2, 2);
    picto(g, t.picto, 45, 45, 32, 1);
    const h = document.createElement("h3");
    h.style.margin = "0";
    h.style.fontWeight = "normal";
    h.textContent = tr(t.nom);
    const age = document.createElement("small");
    age.textContent = `${tr(AGE_NOM[t.age])} · ${tr(BRANCHE_NOM[t.branche])}`;
    const p = document.createElement("p");
    p.textContent = tr(t.desc);
    const req = document.createElement("small");
    req.textContent = t.requis.length ? `${tr("Demande")} : ${t.requis.map((r) => tr(TECHNOS.find((x) => x.id === r)!.nom)).join(", ")}` : tr("Aucun prérequis");
    const st = document.createElement("small");
    const e = this.etat(t);
    st.textContent = tr(e === "acq" ? "Acquise" : e === "dis" ? "Disponible" : "Verrouillée");
    f.append(c, h, age, p, req, st);
    if (e === "dis") {
      const b = document.createElement("button");
      b.textContent = tr("Rechercher");
      b.onclick = () => {
        this.acquis.add(t.id);
        this.render();
      };
      f.appendChild(b);
    }
  }
}
