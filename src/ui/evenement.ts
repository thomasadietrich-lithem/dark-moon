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
.evt{position:fixed;inset:0;z-index:25;display:none;align-items:center;justify-content:center;background:rgba(6,5,12,.55);font-family:Georgia,serif;color:#f2ecdc}
.evt.on{display:flex;animation:evf .3s ease-out}
@keyframes evf{from{background:rgba(6,5,12,0)}}
.evt .box{display:flex;width:min(900px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:#15121f;border:1px solid rgba(255,214,120,.55);outline:1px solid rgba(255,214,120,.22);outline-offset:-6px;border-radius:4px;box-shadow:0 10px 40px rgba(0,0,0,.6);animation:evb .35s cubic-bezier(.2,.9,.3,1.1)}
@keyframes evb{from{transform:translateY(14px);opacity:0}}
.evt .ill{flex:0 0 24%;min-width:120px;background:radial-gradient(circle at 50% 38%,rgba(80,64,120,.5),rgba(14,12,24,0) 70%),linear-gradient(180deg,#1c1830,#0e0c18);display:flex;align-items:center;justify-content:center;border-right:1px solid rgba(255,214,120,.25)}
.evt .ill i{display:block;width:44%;aspect-ratio:1;border-radius:50%;box-shadow:0 0 40px rgba(255,255,255,.12)}
.evt .cor{flex:1;padding:20px 24px 16px;display:flex;flex-direction:column;gap:8px;min-width:0}
.evt .sur{font-size:12px;font-variant:small-caps;letter-spacing:.12em;color:#ffd678;opacity:.85}
.evt h2{margin:0;font-weight:normal;font-size:27px;font-variant:small-caps;letter-spacing:.03em;border-bottom:1px solid rgba(255,214,120,.25);padding-bottom:6px}
.evt p{margin:4px 0 6px;font-size:15.5px;line-height:1.55;color:#e8dcc4}
.evt .tete,.evt .opt{display:grid;grid-template-columns:minmax(0,1fr) 120px 150px 70px;align-items:center;column-gap:12px}
.evt .tete{font-size:11px;font-variant:small-caps;letter-spacing:.12em;color:rgba(242,236,220,.55);padding:0 12px 2px;border-bottom:1px solid rgba(255,214,120,.3)}
.evt .tete span:not(:first-child){text-align:center}
.evt .opt{text-align:left;font:inherit;color:inherit;background:none;border:0;border-bottom:1px solid rgba(255,214,120,.14);padding:10px 12px;cursor:pointer;width:100%}
.evt .opt:hover:not(:disabled){background:linear-gradient(90deg,rgba(255,214,120,.16),rgba(255,214,120,.04))}
.evt .opt:disabled{opacity:.45;cursor:default}
.evt .opt.choisie{background:linear-gradient(90deg,rgba(255,214,120,.26),rgba(255,214,120,.08));box-shadow:inset 3px 0 0 #ffd678}
.evt .pied .conf{font:inherit;font-size:15px;color:#1a1424;background:#ffd678;border:0;border-radius:6px;padding:8px 16px;cursor:pointer;animation:confv .9s ease-in-out infinite alternate}
@keyframes confv{from{box-shadow:0 0 0 rgba(255,214,120,0)}to{box-shadow:0 0 14px rgba(255,214,120,.6)}}
.evt .opt .nom{font-size:16px;min-width:0}
.evt .opt .col{display:flex;gap:10px;align-items:center;justify-content:center;font-size:15px}
.evt .opt .col span{display:inline-flex;align-items:center;gap:2px}
.evt .opt .col span.non{filter:grayscale(1);opacity:.55}
.evt .opt .col em{font-style:italic;font-size:13px;opacity:.7}
.evt .opt .col i{font-style:normal;opacity:.3}
.evt .opt svg{width:18px;height:18px}
.evt .opt b{font-weight:bold;font-size:17px;line-height:1}
.evt .pied{font-size:12.5px;font-style:italic;opacity:.55;text-align:right;margin-top:4px}
@media (max-width:640px){.evt .ill{display:none}.evt .tete,.evt .opt{grid-template-columns:minmax(0,1fr) 90px 110px 50px;column-gap:6px}}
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
    // fiche de lune de sang (ty « L ») : lune rouge sang et ciel rouge, quel que soit le thème (fil événements, 2026-12-17)
    const sang = e.ty === "L";
    disque.style.background = sang ? COULEUR_THEME.sang : COULEUR_THEME[e.th] ?? "#c8c0b0";
    if (sang) {
      disque.style.boxShadow = "0 0 40px 10px rgba(201,74,66,.55)";
      ill.style.background = "linear-gradient(180deg,#3a0e12 0%,#5a1418 55%,#1a0a10 100%)";
    } else {
      disque.style.boxShadow = "";
      ill.style.background = "";
    }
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
    // trois colonnes (Thomas, 2026-12-16 soir) : coût, influence, peur
    if (e.o.some((o) => Object.keys(o[1]).length || Object.keys(o[2]).length)) {
      const t = document.createElement("div");
      t.className = "tete";
      for (const x of ["", tr("Coût"), tr("Influence"), tr("Peur")]) {
        const sp = document.createElement("span");
        sp.textContent = x;
        t.appendChild(sp);
      }
      cor.appendChild(t);
    }
    for (const { o, i } of ordre) {
      const [nom, cout, eff] = o;
      const b = document.createElement("button");
      b.className = "opt";
      const n = document.createElement("span");
      n.className = "nom";
      n.textContent = tr(nom);
      const c = document.createElement("span");
      c.className = "col cout";
      let ok = true;
      const cles = Object.keys(cout);
      // gratuit : la case reste vide (Thomas, 2026-12-16 soir)
      for (const k of cles) {
        const stock = STOCK_DE[k] ?? k;
        const assez = (st[stock] ?? 0) >= cout[k];
        ok &&= assez;
        const sp = document.createElement("span");
        if (!assez) sp.className = "non";
        sp.append(icone(stock), String(cout[k]));
        c.appendChild(sp);
      }
      const inf = document.createElement("span");
      inf.className = "col eff";
      inf.innerHTML = influence(eff) || "<i>—</i>";
      const pe = document.createElement("span");
      pe.className = "col eff";
      pe.innerHTML = peur(eff) || "<i>—</i>";
      b.append(n, c, inf, pe);
      b.disabled = !ok;
      // deux temps (Thomas, 2026-12-17) : un premier clic choisit l'option, un second (ou « Confirmer ») la valide
      b.onclick = () => {
        if (this.direct || choisie === i) {
          this.fermer();
          choisir(i);
          return;
        }
        choisie = i;
        cor.querySelectorAll(".opt").forEach((x) => x.classList.toggle("choisie", x === b));
        pied.innerHTML = "";
        Object.assign(pied.style, { opacity: "1", fontStyle: "normal" });
        const conf = document.createElement("button");
        conf.className = "conf";
        conf.textContent = `${tr("Confirmer")} : ${tr(nom)}`;
        conf.onclick = () => {
          this.fermer();
          choisir(i);
        };
        pied.appendChild(conf);
      };
      cor.appendChild(b);
    }
    let choisie = -1;
    const pied = document.createElement("div");
    pied.className = "pied";
    pied.textContent = tr("Le jeu est en pause");
    cor.appendChild(pied);
    box.append(ill, cor);
    r.appendChild(box);
    r.classList.add("on");
    // les jauges d'influence restent visibles à droite pour décider en connaissance de cause (Thomas, 2026-12-17)
    const fac = document.querySelector<HTMLElement>(".fac");
    const q = fac?.getBoundingClientRect();
    if (fac && q && q.width > 0) {
      const droite = Math.max(12, window.innerWidth - q.left + 12);
      r.style.paddingRight = `${droite}px`;
      r.style.paddingLeft = "12px";
      box.style.width = `min(900px, calc(100vw - ${droite + 24}px))`;
      fac.classList.add("audessus");
    }
  }

  /** Récit de début de mission : une seule option, « Commencer ». */
  briefing(sur: string, titre: string, texte: string, fin: () => void): void {
    this.direct = true;
    this.ouvrir({ id: "briefing", t: titre, th: "lune", ty: "B", an: [], tx: texte, o: [[tr("Commencer"), {}, {}]] }, sur, () => fin());
    this.root.querySelector(".pied")?.remove();
    this.root.querySelectorAll(".opt .col").forEach((x) => x.remove());
    const o = this.root.querySelector<HTMLElement>(".opt");
    if (o) o.style.gridTemplateColumns = "1fr";
  }

  /** Une seule option (récit de mission) : pas de confirmation. */
  private direct = false;

  fermer(): void {
    this.direct = false;
    this.ouvert = false;
    this.root.classList.remove("on");
    document.querySelector(".fac")?.classList.remove("audessus");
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

const VERT = "#8fd06a", ROUGE = "#e2604a";
/** Flèches : une = léger, deux = fort ; vert si c'est bon pour le royaume (la Peur qui monte est rouge). */
function fl(n: number, bon: boolean): string {
  const f = n > 0 ? "↗" : "↘";
  return `<b style="color:${bon ? VERT : ROUGE}">${f.repeat(Math.min(3, Math.abs(n)))}</b>`;
}
function influence(e: Effets): string {
  const F: [keyof Effets, "aristocrates" | "miliciens" | "clerge"][] = [["a", "aristocrates"], ["m", "miliciens"], ["c", "clerge"]];
  return F.filter(([k]) => e[k]).map(([k, f]) => `<span style="color:${COUL[f]}">${EMBLEME[f]}${fl(e[k]!, e[k]! > 0)}</span>`).join("");
}
function peur(e: Effets): string {
  return e.p ? `<span style="color:#e8dcc4">${SVG.cri}${fl(e.p, e.p < 0)}</span>` : "";
}
