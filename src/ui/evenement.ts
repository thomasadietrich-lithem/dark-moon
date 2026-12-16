/**
 * Fenêtre d'événement (brief événements, maquette captures/evenement_v3.png ; Thomas, 2026-12-16) : le temps s'arrête,
 * un titre, un récit, puis les options. À gauche de chaque option, son coût chiffré en pictos ; à droite, ses effets en
 * flèches (influence des factions, Peur : monter est rouge). L'option gratuite est la dernière et la plus pénalisante.
 */
import { tr } from "../i18n/i18n";
import { picto, quandPicto } from "../render/pictos";
import type { Evenement, Effets } from "../data/scenarios/s01";
import { EMBLEME, COUL } from "./factions";
import { SVG } from "./bandeau";

const CSS = `
.evt{position:fixed;inset:0;z-index:25;display:none;align-items:center;justify-content:center;background:rgba(6,5,12,.5);font-family:Georgia,serif;color:#f2ecdc}
.evt.on{display:flex;animation:evf .3s ease-out}
@keyframes evf{from{background:rgba(6,5,12,0)}}
.evt .box{display:flex;width:min(820px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:rgba(14,12,24,.96);border:1px solid rgba(255,214,120,.45);border-radius:12px;animation:evb .35s cubic-bezier(.2,.9,.3,1.1)}
@keyframes evb{from{transform:scale(.85);opacity:0}}
.evt .ill{flex:0 0 26%;min-width:120px;background:radial-gradient(circle at 50% 40%,rgba(80,64,120,.55),rgba(14,12,24,0) 70%),linear-gradient(180deg,#1c1830,#0e0c18);display:flex;align-items:center;justify-content:center;border-radius:12px 0 0 12px}
.evt .ill i{display:block;width:44%;aspect-ratio:1;border-radius:50%;box-shadow:0 0 40px rgba(255,255,255,.12)}
.evt .cor{flex:1;padding:18px 22px;display:flex;flex-direction:column;gap:10px;min-width:0}
.evt .sur{font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#ffd678;opacity:.9}
.evt h2{margin:0;font-weight:normal;font-size:26px}
.evt p{margin:0;font-size:15.5px;line-height:1.5;color:#e8dcc4}
.evt .opt{display:flex;align-items:center;gap:12px;text-align:left;font:inherit;color:inherit;background:rgba(255,255,255,.03);border:1px solid rgba(255,214,120,.35);border-radius:8px;padding:9px 14px;cursor:pointer;width:100%}
.evt .opt:hover:not(:disabled){background:rgba(255,214,120,.12)}
.evt .opt:disabled{opacity:.45;cursor:default}
.evt .opt .nom{flex:1 1 40%;font-size:16px;min-width:0}
.evt .opt .cout{flex:0 0 auto;display:flex;gap:10px;align-items:center;font-size:15px;min-width:120px}
.evt .opt .cout span{display:inline-flex;align-items:center;gap:4px}
.evt .opt .cout span.non{filter:grayscale(1);opacity:.55}
.evt .opt .cout em{font-style:normal;font-size:12px;letter-spacing:.14em;opacity:.7}
.evt .opt .eff{flex:0 0 auto;display:flex;gap:12px;align-items:center;border-left:1px solid rgba(255,214,120,.25);padding-left:12px;min-width:110px}
.evt .opt .eff span{display:inline-flex;align-items:center;gap:1px}
.evt .opt .eff svg{width:18px;height:18px}
.evt .opt .eff b{font-weight:bold;font-size:17px;line-height:1}
.evt .pied{font-size:12px;letter-spacing:.14em;text-transform:uppercase;opacity:.55;text-align:center;margin-top:2px}
@media (max-width:640px){.evt .ill{display:none}.evt .opt{flex-wrap:wrap}.evt .opt .nom{flex-basis:100%}}
`;

/** Pictos des coûts (clés de l'événement vers les stocks du jeu). */
const STOCK_DE: Record<string, string> = { or: "or", nou: "nourriture", bois: "bois", pop: "population", argile: "argile", pierre: "pierre", fer: "fer" };
const COULEUR_THEME: Record<string, string> = { nob: "#d9b45a", betes: "#a8b0a0", lune: "#e8e4f0", clim: "#9cc4e8", morts: "#c8c0b0", sang: "#c94a42" };

export class FenetreEvenement {
  readonly root = document.createElement("div");
  ouvert = false;

  constructor(private stocks: () => Record<string, number>) {
    const css = document.createElement("style");
    css.textContent = CSS;
    document.head.appendChild(css);
    this.root.className = "evt";
    document.body.appendChild(this.root);
  }

  /** Ouvre l'événement ; `choisir(i)` reçoit l'option prise. */
  ouvrir(e: Evenement, sur: string, choisir: (i: number) => void): void {
    this.ouvert = true;
    const r = this.root;
    r.innerHTML = "";
    const box = document.createElement("div");
    box.className = "box";
    const ill = document.createElement("div");
    ill.className = "ill";
    const disque = document.createElement("i");
    disque.style.background = COULEUR_THEME[e.th] ?? "#c8c0b0";
    ill.appendChild(disque);
    const cor = document.createElement("div");
    cor.className = "cor";
    const s = document.createElement("div");
    s.className = "sur";
    s.textContent = sur;
    const h = document.createElement("h2");
    h.textContent = tr(e.t);
    const p = document.createElement("p");
    p.textContent = tr(e.tx);
    cor.append(s, h, p);
    const st = this.stocks();
    // l'option gratuite en dernier
    const ordre = e.o.map((o, i) => ({ o, i })).sort((a, b) => Number(Object.keys(a.o[1]).length === 0) - Number(Object.keys(b.o[1]).length === 0));
    for (const { o, i } of ordre) {
      const [nom, cout, eff] = o;
      const b = document.createElement("button");
      b.className = "opt";
      const n = document.createElement("span");
      n.className = "nom";
      n.textContent = tr(nom);
      const c = document.createElement("span");
      c.className = "cout";
      let ok = true;
      const cles = Object.keys(cout);
      if (!cles.length) {
        const g = document.createElement("em");
        g.textContent = tr("GRATUIT");
        c.appendChild(g);
      }
      for (const k of cles) {
        const stock = STOCK_DE[k] ?? k;
        const assez = (st[stock] ?? 0) >= cout[k];
        ok &&= assez;
        const sp = document.createElement("span");
        if (!assez) sp.className = "non";
        sp.append(icone(stock), String(cout[k]));
        c.appendChild(sp);
      }
      const ef = document.createElement("span");
      ef.className = "eff";
      ef.innerHTML = effets(eff);
      b.append(n, c, ef);
      b.disabled = !ok;
      b.onclick = () => {
        this.fermer();
        choisir(i);
      };
      cor.appendChild(b);
    }
    const pied = document.createElement("div");
    pied.className = "pied";
    pied.textContent = tr("Le temps est en pause");
    cor.appendChild(pied);
    box.append(ill, cor);
    r.appendChild(box);
    r.classList.add("on");
  }

  /** Récit de début de mission : une seule option, « Commencer ». */
  briefing(sur: string, titre: string, texte: string, fin: () => void): void {
    this.ouvrir({ id: "briefing", t: titre, th: "lune", ty: "B", an: [], tx: texte, o: [[tr("Commencer"), {}, {}]] }, sur, () => fin());
    this.root.querySelector(".pied")?.remove();
    this.root.querySelector(".opt .cout")?.remove();
    this.root.querySelector(".opt .eff")?.remove();
  }

  fermer(): void {
    this.ouvert = false;
    this.root.classList.remove("on");
  }
}

function icone(stock: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = Math.round(22 * dpr);
  c.style.width = c.style.height = "22px";
  const g = c.getContext("2d")!;
  const trace = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, 22, 22);
    picto(g, stock, 11, 11, 22 * 0.4, 1, "couleur");
  };
  trace();
  quandPicto(stock, "couleur", trace);
  return c;
}

/** Flèches : une = léger, deux = fort ; vert si c'est bon pour le royaume (la Peur qui monte est rouge). */
function effets(e: Effets): string {
  const VERT = "#8fd06a", ROUGE = "#e2604a";
  const out: string[] = [];
  const fl = (n: number, bon: boolean) => {
    const c = bon ? VERT : ROUGE;
    const f = n > 0 ? "↗" : "↘";
    return `<b style="color:${c}">${f.repeat(Math.min(3, Math.abs(n)))}</b>`;
  };
  const F: [keyof Effets, "aristocrates" | "miliciens" | "clerge"][] = [["a", "aristocrates"], ["m", "miliciens"], ["c", "clerge"]];
  for (const [k, f] of F) {
    const n = e[k];
    if (!n) continue;
    out.push(`<span style="color:${COUL[f]}">${EMBLEME[f]}${fl(n, n > 0)}</span>`);
  }
  if (e.p) out.push(`<span style="color:#e8dcc4">${SVG.cri}${fl(e.p, e.p < 0)}</span>`);
  return out.join("");
}
