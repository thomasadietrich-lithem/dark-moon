/**
 * Ressources (v0.0.14). En bas de l'écran : l'or et la population à part (un nombre), puis une case par ressource,
 * toutes de la même hauteur : picto, jauge du stock (réserve sur capacité), réserve. Toucher une case ouvre le menu
 * économique sur cette ressource. C591 (Thomas, 2026-12-23) : onglets « Or » et « Population » puis une ressource,
 * chacun avec des cartes (chiffre et écart du mois) et deux tableaux à pictos, sans courbes.
 */
import { enregistrerPanneau, ouvrirSeul } from "./panneaux";
import { tr } from "../i18n/i18n";
import { picto, quandPicto } from "../render/pictos";
import { AGE_STOCK, NOM_STOCK, PICTO_STOCK, STOCKS, type Stock } from "../data/batiments";
import type { Horloge } from "../core/calendrier";
import type { Mois } from "../core/jeu";

/** C591 : picto devant chaque ligne des tableaux (postes d'or, de dépenses et bâtiments). */
const PICTO_POSTE: Record<string, string> = {
  "Revenus de la citadelle": "citadelle", "Loyers des Maisons": "maison", "Impôt des habitants logés": "or",
  "Tribut des terres": "revendiquee", "Tribut des bâtiments": "maison", "Solde des escouades": "soldats",
  "Repas des habitants": "population", "Nourriture des escouades": "soldats", "Feux de la citadelle": "citadelle", "Feux des maisons": "maison",
};
const PICTO_BATIMENT: Record<string, string> = {
  champs: "t_champs", elevage: "t_elevage", pecheurs: "t_peche", scierie: "t_bucheron", briqueterie: "t_argiliere", carriere: "t_taille", mine: "t_mine", maisons: "maison",
};

/** Caisse « réserve presque pleine » (Thomas, 2026-12-22 ; maquette ui_mobile/caisse_stock). */
const CAISSE = (c: string): string => `<svg viewBox="-12 -12 24 24" width="16" height="16" style="display:block"><g stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none"><rect x="-8.5" y="-8.5" width="17" height="17" rx="1.5"/><line x1="-8.5" y1="-2.8" x2="8.5" y2="-2.8"/><line x1="-8.5" y1="2.8" x2="8.5" y2="2.8"/><line x1="-8" y1="8" x2="8" y2="-8"/></g></svg>`;
/** C357 : flocon de neige (six branches). */
const FLOCON = `<svg viewBox="-12 -12 24 24" width="18" height="18" style="display:block"><g stroke="#bfe4ff" stroke-width="2.2" stroke-linecap="round" fill="none">${[0, 60, 120].map((a) => `<g transform="rotate(${a})"><line x1="0" y1="-10" x2="0" y2="10"/><polyline points="-3,-7 0,-4 3,-7"/><polyline points="-3,7 0,4 3,7"/></g>`).join("")}</g></svg>`;

export interface EtatEco {
  stocks: Record<Stock, number>;
  capacite: Record<Stock, number>;
  historique: Record<Stock, Mois>[];
  debloque: Set<Stock>;
  /** Ressources sans case sur la carte de la mission, ni stock : leur place est masquée dans la barre. */
  absentes?: Set<Stock>;
  production: Record<Stock, number>;
  consommation: Record<Stock, number>;
  /** Habitants que les Maisons logent (C214 : au-delà, la population passe en orange puis en rouge). */
  logement?: number;
  /** C357 : ressources qui ne tiendront pas l'hiver (flocon clignotant). */
  hiver?: Set<Stock>;
  /** C218 : sources d'or et d'habitants, chaque mois. */
  sources?: { or: { poste: string; v: number }[]; population: { poste: string; v: number }[] };
  /** Bâtiments qui produisent chaque ressource : nom et nombre par niveau (index 1 à 5). */
  batiments: Record<Stock, { nom: string; niveaux: number[] }[]>;
  /** Mois en cours (0 = janvier), pour nommer les mois du graphique. */
  moisActuel: number;
  /** Ce qui consomme chaque mois, par poste. */
  chaqueMois: Record<Stock, { poste: string; v: number }[]>;
  /** Tout ce qui est sorti sur les 12 derniers mois, par poste. */
  depenses: Record<Stock, { poste: string; v: number }[]>;
  /** C591 : ce que produit chaque type de bâtiment ce mois-ci (nombre, total sur tous les niveaux). */
  parBatiment?: Record<Stock, { id: string; nom: string; n: number; v: number }[]>;
  /** C591 : nombre de Maisons. */
  maisons?: number;
  /** C591 : santé du mois dernier (malades et maladies : pas encore dans le jeu, 0). */
  sante?: { malades: number; faim: number; froid: number; maladie: number };
}

const AGES = ["", "I", "II", "III", "IV", "V"];
const APART: Stock[] = ["or", "population"];

function dessin(p: string, d: number, alpha: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = Math.round(d * dpr);
  c.style.width = c.style.height = `${d}px`;
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);
  // pictos en couleur dans le bandeau des ressources (Thomas, 2026-12-16)
  const trace = (): void => {
    g.clearRect(0, 0, d, d);
    picto(g, p, d / 2, d / 2, d * 0.36, alpha, "couleur");
  };
  trace();
  quandPicto(p, "couleur", trace);
  return c;
}

const fmt = (v: number) => (Number.isFinite(v) ? String(Math.floor(v)) : "∞");

export class BarreRessources {
  private root = document.createElement("div");
  private cases = new Map<Stock, { el: HTMLButtonElement; fill: HTMLDivElement | null; nb: HTMLElement }>();
  private avant = new Map<Stock, number>();
  private eco = document.createElement("div");
  private onglets = document.createElement("div");
  private corps = document.createElement("div");
  private vue: Stock | null = null;
  private last = "";
  /** Interface téléphone : colonne transparente sur le bord gauche (proposition C, Thomas 2026-12-17). */
  private tel = false;
  ouvert = false;

  constructor(private horloge: Horloge, private etat: () => EtatEco) {
    enregistrerPanneau("eco", () => this.fermer());
    const css = document.createElement("style");
    css.textContent = `
      .res{position:fixed;z-index:9;display:flex;gap:6px;justify-content:flex-end;align-items:stretch;pointer-events:none;transform-origin:100% 100%}
      .res button{pointer-events:auto;position:relative;box-sizing:border-box;height:68px;width:80px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:2px;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);border-radius:8px;padding:5px 8px;cursor:pointer;color:#f2ecdc}
      .res button:hover{background:rgba(255,214,120,.14)}
      .res button.non{opacity:.4}
      .res .sep{width:26px}
      .res .jg{width:100%;height:9px;border-radius:5px;background:rgba(242,236,220,.16);border:1px solid rgba(242,236,220,.3);overflow:hidden;position:relative;box-sizing:border-box;flex:none}
      .res .jg div{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:linear-gradient(90deg,#c9b27a,#f2e3b4);transition:width .5s}
      .res .nb{font:12px Georgia,serif;line-height:1;min-height:12px}
      .res .apart{flex-direction:row;justify-content:center;gap:8px;padding:5px 12px}
      .res .apart .nb{font-size:17px}
      .res button.baisse{animation:baisse .7s ease-out}
      .res .part{position:absolute;top:6px;transform:translateX(-50%);pointer-events:none;opacity:0;animation:part 1.1s ease-out forwards}
      .res .tombe{position:absolute;top:8px;transform:translateX(-50%);pointer-events:none;opacity:0;filter:drop-shadow(0 0 4px #e2483a) sepia(1) saturate(4) hue-rotate(-40deg);animation:tombe 1.2s cubic-bezier(.5,0,.9,.6) forwards}
      .res .moins.paye{color:#f2dca0}
      @keyframes part{0%{opacity:0;transform:translate(-50%,6px) scale(.8)}20%{opacity:1}100%{opacity:0;transform:translate(-50%,-46px) scale(.5)}}
      @keyframes tombe{0%{opacity:1;transform:translate(-50%,0) rotate(0)}100%{opacity:0;transform:translate(-50%,90px) rotate(var(--r))}}
      .res button.baisse .jg div{background:#e2483a}
      .res button.morts{animation:morts 1.4s ease-out}
      .res .moins{position:absolute;left:50%;top:-4px;transform:translateX(-50%);font:bold 13px Georgia,serif;color:#ff6a5a;text-shadow:0 1px 3px #000;pointer-events:none;white-space:nowrap;animation:moins 1.4s ease-out forwards}
      .res .cai{position:absolute;top:-15px;right:-11px;box-sizing:border-box;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;pointer-events:none}
      .res .cai svg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
      .res .cai.o{background:rgba(70,38,10,.92);border:1px solid #f3a84a;box-shadow:0 0 8px rgba(243,168,74,.55)}
      .res .cai.r{background:rgba(80,18,12,.94);border:1px solid #ff6a4e;box-shadow:0 0 10px rgba(255,106,78,.85);animation:flk 1.4s ease-in-out infinite}
      .res .cai.avec{right:19px}
      .res button[data-k="population"]{position:relative}
      .res .j3 div.tr{left:auto;border-radius:0 4px 4px 0;background:repeating-linear-gradient(135deg,#f3a84a 0 4px,#b8741c 4px 8px);width:0}
      .res .logis2 .j3 div.tr{background:repeating-linear-gradient(135deg,#ff6a4e 0 4px,#b3301f 4px 8px)}
      .res .j3 i{position:absolute;top:-1px;bottom:-1px;width:2px;background:#f2ecdc;box-shadow:0 0 2px #000;display:none}
      .res .pop .nb b{font-weight:normal}
      .res .logis1 .nb b{color:#f3a84a}
      .res .logis2 .nb b{color:#ff6a4e}
      .res .nb .sl{position:absolute;top:4px;right:5px;padding:0 6px;border-radius:8px;font:600 13px Georgia,serif;line-height:17px;color:#fff;box-shadow:0 1px 3px rgba(0,0,0,.5)}
      .res .logis1 .nb .sl{background:#b8741c}
      .res .logis2 .nb .sl{background:#b3301f}
      .res button.logis1{border-color:rgba(243,168,74,.75)}
      .res button.logis2{border-color:rgba(255,106,78,.85);box-shadow:0 0 10px rgba(255,90,70,.4)}
      .res .flk{position:absolute;top:-9px;right:-9px;box-sizing:border-box;width:24px;height:24px;border-radius:50%;background:rgba(20,40,70,.92);border:1px solid #8fc8ff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 10px rgba(120,190,255,.8);animation:flk 1.4s ease-in-out infinite;pointer-events:none}
      .res .flk svg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
      @keyframes flk{0%,100%{opacity:1}50%{opacity:.35}}
      .res .zero .nb,.res .zero .nb b{color:#ff5a46!important}
      @keyframes baisse{0%{transform:translateX(0)}15%{transform:translateX(-3px)}30%{transform:translateX(3px)}45%{transform:translateX(-2px)}60%{transform:translateX(2px)}100%{transform:translateX(0)}}
      @keyframes morts{0%,60%{background:rgba(170,30,30,.85);border-color:#ff5a46;box-shadow:0 0 16px rgba(255,60,40,.7)}100%{}}
      @keyframes moins{0%{opacity:1;margin-top:0}100%{opacity:0;margin-top:-24px}}
      .eco{position:fixed;z-index:20;display:none;flex-direction:column;box-sizing:border-box;background:rgba(12,10,22,.94);border:1px solid rgba(255,214,120,.4);border-radius:10px;color:#f2ecdc;font:13px Georgia,serif;overflow:hidden}
      .eco.on{display:flex}
      .eco .hd{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid rgba(255,214,120,.25)}
      .eco .hd h2{font-size:17px;font-weight:normal;margin:0 auto 0 0;letter-spacing:.04em;white-space:nowrap}
      .eco button{font:inherit;color:inherit;background:rgba(255,214,120,.08);border:1px solid rgba(255,214,120,.35);border-radius:6px;padding:4px 10px;cursor:pointer}
      .eco .og{display:flex;gap:4px;flex-wrap:wrap;padding:6px 12px;border-bottom:1px solid rgba(255,214,120,.15)}
      .eco .og button{display:flex;align-items:center;gap:4px;padding:2px 8px}
      .eco .og button.on{background:rgba(255,214,120,.3);border-color:#ffd678}
      .eco .og button.non{opacity:.4}
      .eco .cp{flex:1;overflow:auto;padding:10px 14px;display:flex;flex-direction:column;gap:6px}
      .eco .rg{display:grid;grid-template-columns:44px minmax(0,1fr) 92px 150px;align-items:center;gap:12px;padding:3px 8px;border-radius:8px;background:rgba(242,236,220,.04);cursor:pointer}
      .eco .rg:hover{background:rgba(255,214,120,.1)}
      .eco .rg.non{opacity:.38;cursor:default}
      .eco canvas.p{border-radius:50%;background:rgba(40,34,60,.9);border:2px solid rgba(242,236,220,.35)}
      .eco b{font-weight:normal;font-size:15px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .eco small{opacity:.65;display:block}
      .eco .v{text-align:right;font-size:15px;white-space:nowrap}
      .eco .dt{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}
      .eco .chif{display:grid;grid-template-columns:auto auto;gap:4px 14px;font-size:14px}
      .eco .chif span:nth-child(odd){opacity:.7}
      .eco .pl{color:#a8d88a}.eco .mo{color:#e9a070}.eco .rouge{color:#ff6a5a}
      .eco table{border-collapse:collapse;font-size:13px}
      .eco td,.eco th{padding:3px 10px;border-bottom:1px solid rgba(242,236,220,.08);text-align:center}
      .eco th{font-weight:normal;opacity:.65}
      .eco table.dep td:not(:first-child){color:#e9a070}
      .eco td:first-child,.eco th:first-child{text-align:left}
      .eco .leg{display:flex;gap:14px;font-size:12px;opacity:.85;flex-wrap:wrap}
      .eco .tete{display:flex;gap:12px;align-items:center}
      .eco .cartes{flex:1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
      .eco .carte{background:rgba(242,236,220,.05);border:1px solid rgba(242,236,220,.12);border-radius:8px;padding:6px 10px}
      .eco .carte small{font-size:11px;letter-spacing:.05em;text-transform:uppercase}
      .eco .carte strong{display:block;font-weight:normal;font-size:22px;line-height:1.2;white-space:nowrap}
      .eco .carte.alerte{border-color:rgba(255,90,70,.7);background:rgba(255,90,70,.12)}
      .eco .cp>.cartes{flex:none}
      .eco .carte em{display:block;font-style:normal;font-size:11px;opacity:.85;margin-top:1px;white-space:nowrap}
      .eco .carte.al-orange{border-color:rgba(243,168,74,.8);background:rgba(243,168,74,.14)}
      .eco .carte.al-rouge{border-color:rgba(255,90,70,.75);background:rgba(255,90,70,.14)}
      .eco .deux{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;margin-top:6px;align-items:start}
      .eco table.tb{width:100%}
      .eco table.tb td{text-align:right;white-space:nowrap}
      .eco table.tb td:first-child{text-align:left;white-space:normal}
      .eco table.tb th:not(:first-child){text-align:right}
      .eco table.tb .ic{display:inline-block;width:22px;height:22px;vertical-align:-6px;margin-right:8px}
      .eco table.tb tr.gain td:not(:first-child){color:#8fd06a}
      .eco table.tb tr.perte td:not(:first-child){color:#e9a070}
      .eco table.tb tr.orange td{color:#f3a84a}
      .eco .gr{flex:1;min-height:180px;position:relative;overflow:hidden}
      .eco .gr canvas{position:absolute;left:0;top:0;cursor:crosshair}
      .eco table.src{width:100%;margin:0 0 10px}
      .eco table.src td:not(:first-child){color:#8fd06a}
      .eco table.src td i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:8px;vertical-align:middle}
      .eco .duo{margin:0 0 10px;padding:8px 8px 4px;border:1px solid rgba(242,236,220,.14);border-radius:8px;background:rgba(0,0,0,.14)}
      .eco .duo .leg{display:flex;gap:16px;align-items:center;font-size:13px;margin-bottom:4px}
      .eco .duo .leg i{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}
      .eco .gr .tip{position:absolute;display:none;width:156px;box-sizing:border-box;pointer-events:none;background:rgba(10,8,18,.95);border:1px solid rgba(255,214,120,.45);border-radius:8px;padding:6px 9px;font-size:12px;box-shadow:0 4px 12px rgba(0,0,0,.5)}
      .eco .gr .tip h5{margin:0 0 4px;font-weight:normal;font-size:13px;color:#ffd678;text-transform:capitalize}
      .eco .gr .tip div{display:flex;justify-content:space-between;gap:8px}
      .eco .gr .tip b{font-weight:normal}
      .eco .cp>.rg{flex:1 1 0;min-height:44px;max-height:76px}
      .eco .bas{display:flex;gap:18px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
      .eco .leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
      .res.tel{flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:4px;transform:none!important}
      .res.tel button,.res.tel .apart{flex-direction:row;justify-content:flex-start;align-items:center;gap:6px;height:var(--lh);width:auto;min-width:66px;padding:0 10px 0 13px;background:rgba(14,12,24,.42);border-color:rgba(255,214,120,.16)}
      .res.tel canvas{width:calc(var(--lh) - 6px)!important;height:calc(var(--lh) - 6px)!important;flex:none}
      .res.tel .nb,.res.tel .apart .nb{font:600 16px Georgia,serif;min-height:0}
      .res.tel .jg{position:absolute;left:11px;bottom:5px;width:calc(var(--lh) - 10px);height:4px;border:0;transform-origin:0 100%;transform:rotate(-90deg)}
      .res.tel .sep,.res.tel button.non{display:none}
      .res.tel button.bas{background:rgba(80,14,14,.78);border-color:rgba(255,106,80,.8);box-shadow:0 0 10px rgba(255,90,70,.45)}
      .res.tel button.bas .nb{color:#ff8a70}
      .res.tel button.bas .jg div{background:#e2483a}`;
    document.head.appendChild(css);
    this.root.className = "res";
    for (const k of STOCKS) {
      const apart = APART.includes(k);
      const b = document.createElement("button");
      b.title = tr(NOM_STOCK[k]);
      b.dataset.k = k;
      const nb = document.createElement("span");
      nb.className = "nb";
      let fill: HTMLDivElement | null = null;
      if (k === "population") {
        // C233 (Thomas, 2026-12-19 11 h 52) : la population a sa jauge comme les stockages, en 3 segments :
        // logés, places libres dans les Maisons, sans-logis au-delà (trait à la limite des places)
        b.className = "pop";
        const jg = document.createElement("div");
        jg.className = "jg j3";
        fill = document.createElement("div");
        const tr2 = document.createElement("div");
        tr2.className = "tr";
        const lim = document.createElement("i");
        jg.append(fill, tr2, lim);
        b.append(dessin(PICTO_STOCK[k], 30, 1), jg, nb);
      } else if (apart) {
        b.className = "apart";
        b.append(dessin(PICTO_STOCK[k], 34, 1), nb);
      } else {
        const jg = document.createElement("div");
        jg.className = "jg";
        fill = document.createElement("div");
        jg.appendChild(fill);
        b.append(dessin(PICTO_STOCK[k], 30, 1), jg, nb);
      }
      b.onclick = () => this.ouvrir(apart ? null : k);
      this.root.appendChild(b);
      if (k === "population") {
        const sep = document.createElement("span");
        sep.className = "sep";
        this.root.appendChild(sep);
      }
      this.cases.set(k, { el: b, fill, nb });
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
    this.onglets.className = "og";
    this.corps.className = "cp";
    this.eco.append(hd, this.onglets, this.corps);
    document.body.appendChild(this.eco);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.ouvert) this.fermer();
    });
  }

  /** Place la barre en bas du cadre de la carte. */
  /** Largeur naturelle des blocs de ressources (pixels non mis à l'échelle), écarts compris. */
  largeurContenu(): number {
    const enfants = Array.from(this.root.children) as HTMLElement[];
    const w = enfants.reduce((t, c) => t + c.offsetWidth, 0);
    return w + 6 * Math.max(0, enfants.length - 1);
  }

  place(rx: number, ry: number, rw: number, rh: number, fs: number, gauche = 0): void {
    const k = Math.min(1, fs);
    const s = this.root.style;
    // « gauche » : place laissée à l'objectif en cours, en bas à gauche
    // le fer (dernier bloc) s'aligne sur le bord droit de la roue crantée du haut (Thomas, 2026-12-16 soir : symétrie
    // entre le haut et le bas de l'écran)
    const lw = rw - 20 - gauche;
    s.left = "auto";
    s.right = `${window.innerWidth - (rx + rw - 10)}px`;
    s.width = `${lw / k}px`;
    s.marginLeft = "0";
    s.bottom = `${window.innerHeight - (ry + rh) + 10}px`;
    s.top = "auto";
    s.transform = `scale(${k})`;
    this.modeTel(false);
    this.placerEco(rx, ry, rw, rh);
  }

  private modeTel(on: boolean): void {
    if (on === this.tel) return;
    this.tel = on;
    this.root.classList.toggle("tel", on);
    this.last = "";
    this.maj();
  }

  /**
   * Interface téléphone : l'or, les habitants et les seules ressources débloquées en colonne, en haut à gauche ;
   * hauteur des lignes selon la place (de top jusqu'à bas, pixels d'écran).
   */
  placeTel(left: number, top: number, bas: number, rx: number, ry: number, rw: number, rh: number, lmin: number, lmax: number): void {
    this.modeTel(true);
    const n = Array.from(this.root.querySelectorAll("button")).filter((b) => !b.classList.contains("non")).length;
    const lh = Math.max(lmin, Math.min(lmax, Math.floor((bas - top - 4 * (n - 1)) / Math.max(1, n))));
    const s = this.root.style;
    s.setProperty("--lh", `${lh}px`);
    s.left = `${left}px`;
    s.top = `${top}px`;
    s.right = s.bottom = "auto";
    s.width = "auto";
    s.transform = "none";
    this.placerEco(rx, ry, rw, rh);
  }

  private placerEco(rx: number, ry: number, rw: number, rh: number): void {
    if (this.ouvert) {
      const e = this.eco.style;
      const w = Math.min(rw - 30, 680), hh = Math.min(rh - 30, 620);
      e.left = `${rx + (rw - w) / 2}px`;
      e.top = `${ry + (rh - hh) / 2}px`;
      e.width = `${w}px`;
      e.height = `${hh}px`;
    }
  }

  maj(): void {
    const e = this.etat();
    const k = JSON.stringify([STOCKS.map((s) => Math.round(e.stocks[s])), [...e.debloque], [...(e.absentes ?? [])], STOCKS.map((s) => e.capacite[s]), STOCKS.map((s) => Math.sign(Math.round(10 * (e.production[s] - e.consommation[s])))), e.logement, [...(e.hiver ?? [])]]);
    if (k === this.last) return;
    this.last = k;
    for (const [s, c] of this.cases) {
      const v = Math.floor(e.stocks[s]);
      const ok = e.debloque.has(s);
      c.el.classList.toggle("non", !ok);
      c.el.style.display = e.absentes?.has(s) ? "none" : "";
      if (c.fill) c.fill.style.width = ok ? `${Math.min(100, (100 * e.stocks[s]) / e.capacite[s])}%` : "0";
      // C347 (Thomas, 2026-12-20 10 h 09) : nourriture ou bois à 0 : le chiffre passe en rouge
      c.el.classList.toggle("zero", ok && (s === "nourriture" || s === "bois") && v <= 0);
      // C357 : flocon clignotant si le stock ne tiendra pas jusqu'à la fin de l'hiver
      let fl = c.el.querySelector<HTMLElement>(".flk");
      const froid = ok && !!e.hiver?.has(s);
      if (froid && !fl) { fl = document.createElement("i"); fl.className = "flk"; fl.innerHTML = FLOCON; fl.title = tr("Pas assez pour l'hiver"); c.el.appendChild(fl); }
      if (!froid && fl) fl.remove();
      // Thomas, 2026-12-22 : caisse orange dès 80 % de la réserve, rouge clignotante dès 95 % (ni or ni population) ;
      // elle remplace l'ancien clignotement doré de la case pleine, et se place à gauche du flocon
      let ca = c.el.querySelector<HTMLElement>(".cai");
      const taux = ok && !!c.fill && s !== "or" && s !== "population" && Number.isFinite(e.capacite[s]) && e.capacite[s] > 0 ? e.stocks[s] / e.capacite[s] : 0;
      const niv = taux >= 0.95 ? "r" : taux >= 0.8 ? "o" : "";
      if (niv) {
        if (!ca) { ca = document.createElement("i"); c.el.appendChild(ca); }
        if (ca.dataset.n !== niv) {
          ca.dataset.n = niv;
          ca.innerHTML = CAISSE(niv === "r" ? "#ffb3a3" : "#ffc27a");
          ca.title = tr(niv === "r" ? "Réserve pleine" : "Réserve presque pleine");
        }
        ca.className = `cai ${niv}${froid ? " avec" : ""}`;
      } else if (ca) ca.remove();
      c.nb.textContent = ok ? (c.fill && !this.tel ? `${v}/${fmt(e.capacite[s])}` : String(v)) : "";
      // ressource en danger (elle s'épuise en moins de deux mois) : la ligne s'allume en rouge (interface téléphone)
      const manque = e.consommation[s] - e.production[s];
      c.el.classList.toggle("bas", ok && !!c.fill && manque > 0 && e.stocks[s] < 2 * manque);
      // C153 (Thomas, 2026-12-18) : la jauge prend la couleur du bilan du mois : vert si on produit plus qu'on ne consomme,
      // orange si on consomme un peu plus, rouge si la réserve s'épuise en moins de deux mois
      if (c.fill) {
        const rouge = manque > 0 && e.stocks[s] < 2 * manque;
        const coul = rouge ? ["#b3301f", "#ff6a4e"] : manque > 0.05 ? ["#b8741c", "#f3a84a"] : manque < -0.05 ? ["#3f8a32", "#8fdc6a"] : null;
        c.fill.style.background = coul ? `linear-gradient(90deg,${coul[0]},${coul[1]})` : "";
      }
      c.el.title = `${tr(NOM_STOCK[s])} : ${v}`;
      if (s === "population" && e.logement !== undefined) {
        const trop = v - e.logement;
        c.el.classList.toggle("logis1", trop > 0 && trop <= Math.max(3, e.logement * 0.25));
        c.el.classList.toggle("logis2", trop > Math.max(3, e.logement * 0.25));
        // C223 (Thomas, 2026-12-19 11 h 27) : deux chiffres, les logés puis ceux qui dorment dehors
        // C233 : jauge en 3 segments (logés | places libres | sans-logis) et « population/places »
        if (c.fill) {
          const tot = Math.max(v, e.logement, 1);
          const loges = Math.min(v, e.logement);
          c.fill.style.width = `${(100 * loges) / tot}%`;
          c.fill.style.background = "";
          const jg = c.fill.parentElement!;
          const trD = jg.querySelector(".tr") as HTMLDivElement, lim = jg.querySelector("i") as HTMLElement;
          trD.style.left = `${(100 * e.logement) / tot}%`;
          trD.style.width = `${(100 * Math.max(0, trop)) / tot}%`;
          lim.style.display = trop > 0 ? "block" : "none";
          lim.style.left = `calc(${(100 * e.logement) / tot}% - 1px)`;
          c.nb.innerHTML = this.tel ? `<b>${v}</b>` : `<b>${v}</b>/${e.logement}`;
        }
        c.el.title = trop > 0 ? `${tr("Population")} : ${v} · ${tr("{n} sans logis").replace("{n}", String(trop))}` : `${tr("Population")} : ${v}`;
      }
      const a = this.avant.get(s);
      if (a !== undefined && v < a && s !== "population") {
        // dépense voulue : les pièces quittent le stock en douceur ; perte (événement, vol, pourriture) : rouge, la
        // ressource tombe (Thomas, 2026-12-17 20 h 26)
        const voulu = Math.min(a - v, Math.round(this.depenses.get(s) ?? 0));
        if (voulu > 0) this.depart(c.el, s, voulu);
        if (a - v - voulu > 0) { this.signal(c.el, "baisse", `−${a - v - voulu}`, 750); this.chute(c.el, s, a - v - voulu); }
      }
      this.depenses.delete(s);
      this.avant.set(s, v);
    }
    if (this.ouvert) this.dessinerVue();
  }

  private depenses = new Map<Stock, number>();
  /** Dépense voulue (construction, recherche, expédition) : animée en douceur au prochain affichage. */
  depense(p: Partial<Record<Stock, number>>): void {
    for (const k of STOCKS) if ((p[k] ?? 0) > 0) this.depenses.set(k, (this.depenses.get(k) ?? 0) + (p[k] ?? 0));
  }

  /** Petits pictos qui montent et s'effacent, avec le montant en or pâle. */
  private depart(el: HTMLElement, s: Stock, n: number): void {
    const k = Math.min(4, 1 + Math.floor(n / 8));
    for (let i = 0; i < k; i++) {
      const p = dessin(s, 20, 1);
      p.className = "part";
      p.style.left = `${50 + (i - (k - 1) / 2) * 16}%`;
      p.style.animationDelay = `${i * 90}ms`;
      el.appendChild(p);
      setTimeout(() => p.remove(), 1200 + i * 90);
    }
    const m = document.createElement("span");
    m.className = "moins paye";
    m.textContent = `−${n}`;
    el.appendChild(m);
    setTimeout(() => m.remove(), 1500);
  }

  /** Perte : le picto tombe sous la barre en tournant, teinté de rouge. */
  private chute(el: HTMLElement, s: Stock, n: number): void {
    const k = Math.min(3, 1 + Math.floor(n / 10));
    for (let i = 0; i < k; i++) {
      const p = dessin(s, 22, 1);
      p.className = "tombe";
      p.style.left = `${50 + (i - (k - 1) / 2) * 18}%`;
      p.style.animationDelay = `${i * 110}ms`;
      p.style.setProperty("--r", `${(i % 2 ? -1 : 1) * (40 + i * 25)}deg`);
      el.appendChild(p);
      setTimeout(() => p.remove(), 1300 + i * 110);
    }
  }

  /** Morts de faim (Thomas : « animations pour des morts sur le picto de population, rouge ») . */
  morts(n: number): void {
    const c = this.cases.get("population");
    if (c && n > 0) {
      this.signal(c.el, "morts", `−${n}`, 1400);
      this.fantome(c.el);
    }
  }

  /**
   * C248 (fil PICTOS, F3 validé par Thomas le 2026-12-19) : le pion vert, DERRIÈRE le pion bleu, s'efface et son
   * fantôme monte, vacille puis s'envole ; le pion revient à 2,2-2,6 s. Les deux pions sont dessinés séparément
   * (population_s + population_g) : seul le vert change d'opacité, le bleu n'est ni coupé ni recoloré.
   */
  private fantomeEnCours = false;
  private fantome(el: HTMLElement): void {
    const cv = el.querySelector("canvas");
    if (!cv || this.fantomeEnCours) return; // plusieurs morts d'un coup : un seul fantôme
    this.fantomeEnCours = true;
    const d = parseFloat(cv.style.width) || cv.width;
    const g = cv.getContext("2d")!;
    const t0 = performance.now();
    const pion = (t: number) => (t < 0.3 ? 1 - t / 0.3 : t < 2.2 ? 0 : Math.min(1, (t - 2.2) / 0.4));
    const pas = (): void => {
      const t = (performance.now() - t0) / 1000;
      g.clearRect(0, 0, d, d);
      if (t >= 2.6) {
        picto(g, "population", d / 2, d / 2, d * 0.36, 1, "couleur");
        this.fantomeEnCours = false;
        return;
      }
      picto(g, "population_s", d / 2, d / 2, d * 0.36, 1, "couleur");
      const a0 = g.globalAlpha;
      g.globalAlpha = pion(t);
      picto(g, "population_g", d / 2, d / 2, d * 0.36, 1, "couleur");
      g.globalAlpha = a0;
      requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
    // le fantôme : silhouette de pion pâle, lueur bleutée, bas effiloché en petites bulles
    const rb = el.getBoundingClientRect(), rc = cv.getBoundingClientRect();
    const w = d * 0.42, h = d * 0.76;
    const f = document.createElement("div");
    f.className = "fantome";
    f.innerHTML = `<svg viewBox="0 0 20 34" width="${w}" height="${h}"><g fill="rgba(230,236,250,.8)"><circle cx="10" cy="6" r="4.6"/><path d="M10 10 C6 10 5.5 13 5 16 L2.6 28 Q4 30.5 5.5 28.6 Q7.5 31 9.2 28.8 Q10.8 31 12.6 28.8 Q14.6 31 16 28.6 Q17.6 30.4 17.4 28 L15 16 C14.5 13 14 10 10 10 Z"/><circle cx="6" cy="31.6" r="1.1"/><circle cx="10.6" cy="32.4" r=".9"/><circle cx="14.6" cy="31.4" r=".8"/></g></svg>`;
    Object.assign(f.style, { position: "absolute", left: `${rc.left - rb.left + d * 0.72 - w / 2}px`, top: `${rc.top - rb.top + d * 0.5 - h / 2}px`, pointerEvents: "none", zIndex: "5", filter: "drop-shadow(0 0 5px rgba(160,190,255,.85))", opacity: "0" });
    el.appendChild(f);
    f.animate(
      [
        { transform: "translate(0,0)", opacity: 0, offset: 0 },
        { transform: "translate(0,-14px)", opacity: 1, offset: 0.12 },
        { transform: "translate(0,-40px)", opacity: 1, offset: 0.3, easing: "ease-in-out" },
        { transform: "translate(-3px,-42px) rotate(-6deg)", opacity: 1, offset: 0.38 },
        { transform: "translate(3px,-40px) rotate(6deg)", opacity: 1, offset: 0.46 },
        { transform: "translate(0,-44px) rotate(0)", opacity: 1, offset: 0.52, easing: "cubic-bezier(.5,0,.9,.5)" },
        { transform: "translate(8px,-120px) rotate(5deg)", opacity: 0.85, offset: 0.78 },
        { transform: "translate(-6px,-234px) rotate(-4deg)", opacity: 0, offset: 1 },
      ],
      { duration: 1800, fill: "forwards" },
    ).onfinish = () => f.remove();
  }

  private signal(el: HTMLElement, cls: string, texte: string, ms: number): void {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    const m = document.createElement("span");
    m.className = "moins";
    m.textContent = texte;
    el.appendChild(m);
    setTimeout(() => m.remove(), ms + 400);
    setTimeout(() => el.classList.remove(cls), ms);
  }

  /** Ouvre le menu économique : sur une ressource, ou sur la vue d'ensemble (null). */
  ouvrir(vue: Stock | null = null): void {
    this.vue = vue;
    if (!this.ouvert) {
      ouvrirSeul("eco");
      this.ouvert = true;
      this.eco.classList.add("on");
      this.horloge.bloquer("eco", true);
    }
    this.dessinerVue();
  }

  fermer(): void {
    if (!this.ouvert) return;
    this.ouvert = false;
    this.eco.classList.remove("on");
    this.horloge.bloquer("eco", false);
  }

  private dessinerVue(): void {
    const e = this.etat();
    this.onglets.innerHTML = "";
    const vue: Stock = this.vue ?? "or";
    const tab = (label: string, v: Stock, p?: string) => {
      const b = document.createElement("button");
      if (p) b.appendChild(dessin(p, 20, 1));
      b.append(label);
      b.classList.toggle("on", vue === v);
      if (!APART.includes(v) && !e.debloque.has(v)) b.classList.add("non");
      b.onclick = () => this.ouvrir(v);
      this.onglets.appendChild(b);
    };
    // C591 (Thomas, 2026-12-23 12 h 40) : « Or » et « Population » remplacent la vue d'ensemble, sans courbes
    tab(tr("Or"), "or");
    tab(tr("Population"), "population");
    for (const s of STOCKS) if (!APART.includes(s)) tab(tr(NOM_STOCK[s]), s, PICTO_STOCK[s]);
    this.corps.innerHTML = "";
    if (vue === "or") this.vueOr(e);
    else if (vue === "population") this.vuePopulation(e);
    else this.vueRessource(vue, e);
  }

  /** Cartes du haut : titre, chiffre, et une ligne d'écart sur le mois (verte ou rouge) ou un petit texte. */
  private cartes(liste: { titre: string; val: string; cls?: string; ecart?: number | null; note?: string; alerte?: "orange" | "rouge" }[]): void {
    const c = document.createElement("div");
    c.className = "cartes";
    c.style.gridTemplateColumns = `repeat(${liste.length},minmax(0,1fr))`;
    for (const x of liste) {
      const d = document.createElement("div");
      d.className = `carte${x.alerte ? ` al-${x.alerte}` : ""}`;
      let bas = "";
      if (x.ecart) bas = `<em class="${x.ecart > 0 ? "pl" : "rouge"}">${x.ecart > 0 ? "▲ +" : "▼ −"}${fmt(Math.abs(x.ecart))} ${tr("ce mois-ci")}</em>`;
      else if (x.note) bas = `<em>${x.note}</em>`;
      d.innerHTML = `<small>${x.titre}</small><strong class="${x.cls ?? ""}">${x.val}</strong>${bas}`;
      c.appendChild(d);
    }
    this.corps.appendChild(c);
  }

  /** Tableau avec un picto de 22 px devant chaque ligne. */
  private tableau(titres: string[], lignes: { p?: string | HTMLElement; nom: string; v: string[]; cls?: string }[], vide = tr("Rien pour l'instant")): HTMLTableElement {
    const t = document.createElement("table");
    t.className = "tb";
    t.innerHTML = `<tr>${titres.map((x) => `<th>${x}</th>`).join("")}</tr>`;
    if (!lignes.length) t.insertAdjacentHTML("beforeend", `<tr><td colspan="${titres.length}">${vide}</td></tr>`);
    for (const l of lignes) {
      const tr_ = document.createElement("tr");
      if (l.cls) tr_.className = l.cls;
      const td = document.createElement("td");
      const ic = document.createElement("span");
      ic.className = "ic";
      if (typeof l.p === "string") ic.appendChild(dessin(l.p, 22, 1));
      else if (l.p) ic.appendChild(l.p);
      td.append(ic, l.nom);
      tr_.appendChild(td);
      for (const v of l.v) tr_.insertAdjacentHTML("beforeend", `<td>${v}</td>`);
      t.appendChild(tr_);
    }
    return t;
  }

  private deux(a: HTMLElement, b: HTMLElement): void {
    const d = document.createElement("div");
    d.className = "deux";
    d.append(a, b);
    this.corps.appendChild(d);
  }

  /** Écart du stock depuis la fin du mois dernier (rien la première fois). */
  private ecart(s: Stock, e: EtatEco): number | null {
    const der = e.historique[e.historique.length - 1]?.[s];
    return der ? Math.round(e.stocks[s] - der.stock) : null;
  }

  private vueOr(e: EtatEco): void {
    const rentre = e.sources?.or ?? [];
    const part = e.chaqueMois.or ?? [];
    const rev = rentre.reduce((a, x) => a + x.v, 0), dep = part.reduce((a, x) => a + x.v, 0);
    this.cartes([
      { titre: tr("Trésor"), val: fmt(e.stocks.or), ecart: this.ecart("or", e) },
      { titre: tr("Revenus"), val: `+${fmt(rev)} / ${tr("mois")}`, cls: "pl" },
      { titre: tr("Dépenses"), val: `${dep ? "−" : ""}${fmt(dep)} / ${tr("mois")}`, cls: dep ? "mo" : "" },
    ]);
    this.deux(
      this.tableau([tr("Ce qui rapporte"), tr("Chaque mois")], rentre.map((x) => ({ p: PICTO_POSTE[x.poste] ?? "or", nom: tr(x.poste), v: [`+${fmt(x.v)}`], cls: "gain" }))),
      this.tableau([tr("Où il part"), tr("Chaque mois")], part.map((x) => ({ p: PICTO_POSTE[x.poste] ?? "or", nom: tr(x.poste), v: [`−${fmt(x.v)}`], cls: "perte" }))),
    );
  }

  private vuePopulation(e: EtatEco): void {
    const pop = Math.floor(e.stocks.population), log = e.logement ?? pop, n = e.maisons ?? 0;
    const loges = Math.min(pop, log), dehors = Math.max(0, pop - log);
    const sa = e.sante ?? { malades: 0, faim: 0, froid: 0, maladie: 0 };
    this.cartes([
      { titre: tr("Habitants"), val: fmt(pop), ecart: this.ecart("population", e) },
      { titre: tr("Maisons"), val: `${n} · ${log} ${tr("places")}` },
      { titre: tr("Sans logis"), val: fmt(dehors), alerte: dehors > 0 ? "orange" : undefined },
      { titre: tr("Malades"), val: fmt(sa.malades), note: sa.malades ? undefined : tr("tout le monde va bien"), alerte: sa.malades > 0 ? "rouge" : undefined },
    ]);
    const flocon = document.createElement("span");
    flocon.innerHTML = FLOCON.replace('width="18" height="18"', 'width="20" height="20"');
    this.deux(
      this.tableau([tr("Logement"), tr("Habitants")], [
        { p: "maison", nom: n > 1 ? tr("Logés dans les {n} Maisons").replace("{n}", String(n)) : tr("Logés dans la Maison"), v: [`${loges} / ${log}`], cls: "gain" },
        ...(dehors > 0 ? [{ p: "population", nom: tr("Dorment dehors (sans impôt)"), v: [String(dehors)], cls: "orange" }] : []),
      ]),
      this.tableau([tr("Santé"), tr("Ce mois")], [
        { p: "population", nom: tr("Malades"), v: [String(sa.malades)], cls: sa.malades ? "perte" : "" },
        { p: "nourriture", nom: tr("Morts de faim"), v: [String(sa.faim)], cls: sa.faim ? "perte" : "" },
        { p: flocon, nom: tr("Morts de froid"), v: [String(sa.froid)], cls: sa.froid ? "perte" : "" },
        { p: "tombe", nom: tr("Morts de maladie"), v: [String(sa.maladie)], cls: sa.maladie ? "perte" : "" },
      ]),
    );
  }

  private vueRessource(s: Stock, e: EtatEco): void {
    const ok = e.debloque.has(s);
    this.cartes([
      { titre: tr("Stock"), val: ok ? `${fmt(e.stocks[s])} / ${fmt(e.capacite[s])}` : "—", ecart: ok ? this.ecart(s, e) : null, note: ok ? undefined : `${tr("Âge")} ${AGES[AGE_STOCK[s]]}` },
      { titre: tr("Production"), val: `+${fmt(e.production[s])} / ${tr("mois")}`, cls: "pl" },
      { titre: tr("Consommation"), val: `${e.consommation[s] ? "−" : ""}${fmt(e.consommation[s])} / ${tr("mois")}`, cls: e.consommation[s] ? "mo" : "" },
    ]);
    const prod = e.parBatiment?.[s] ?? [];
    this.deux(
      this.tableau([tr("Ce qui produit"), tr("Nombre"), tr("Chaque mois")], prod.map((b) => ({ p: PICTO_BATIMENT[b.id] ?? PICTO_STOCK[s], nom: tr(b.nom), v: [String(b.n), `+${fmt(b.v)}`], cls: "gain" })), tr("Aucun bâtiment")),
      this.tableau([tr("Où elle part"), tr("Chaque mois")], (e.chaqueMois[s] ?? []).map((x) => ({ p: PICTO_POSTE[x.poste] ?? PICTO_STOCK[s], nom: tr(x.poste), v: [`−${fmt(x.v)}`], cls: "perte" }))),
    );
  }
}
