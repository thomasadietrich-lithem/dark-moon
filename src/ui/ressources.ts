import { enReserve } from "../core/manque";
import { resteApres, signe, soldeMois } from "../core/apercu";
import { CSS_CHAINE, dessinerChaine, lignePertes, type Chaine } from "./eco_chaine";
import { bilanMorts, type BilanMorts, type Cause } from "../core/morts";
import { reserveRouge } from "../core/faits";
import { MOIS } from "../core/calendrier";
/**
 * Ressources (v0.0.14). En bas de l'écran : l'or et la population à part (un nombre), puis une case par ressource,
 * toutes de la même hauteur : picto, jauge du stock (réserve sur capacité), réserve. Toucher une case ouvre le menu
 * économique sur cette ressource. C591 (Thomas, 2026-12-23) : onglets « Or » et « Population » puis une ressource,
 * chacun avec des cartes (chiffre et écart du mois) et deux tableaux à pictos, sans courbes.
 */
import { enregistrerPanneau, ouvrirSeul } from "./panneaux";
import { tr } from "../i18n/i18n";
import { picto, quandPicto } from "../render/pictos";
import { AGE_STOCK, NOM_STOCK, PICTO_STOCK, STOCKS, type Prix, type Stock } from "../data/batiments";
import type { Horloge } from "../core/calendrier";
import type { Mois } from "../core/jeu";
interface EnCours {
  cap: number;
  prod: number;
  conso: number;
  stock: number;
}
const MOIS_COURT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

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
/** D162 (Thomas, 2026-12-26 17 h 45 : « Pour la population, faudrait peut être un picto de maison aussi ») : maison au trait. */
const MAISON = (c: string): string => `<svg viewBox="-12 -12 24 24" width="16" height="16" style="display:block"><g stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="M-9 -0.5 0 -8.5 9 -0.5"/><path d="M-6.5 -2.5v10h13v-10"/><path d="M-2 7.5v-5h4v5"/></g></svg>`;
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
  /** D198 (Thomas, 27/12 : « Les alertes ne doivent commencer qu'au scénario 2 et 3 ») : alertes de réserve et de logement. */
  alertes?: { reserves: boolean; logis: boolean };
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
  /** D275 : ce que chaque cause retire à la production du mois. */
  malus?: Record<Stock, { poste: string; v: number }[]>;
  /** C591 : nombre de Maisons. */
  maisons?: number;
  /** C591 : santé du mois dernier (malades et maladies : pas encore dans le jeu, 0). */
  sante?: { malades: number; morts: BilanMorts; /** D373 */ departs?: { mois: number; total: number } };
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
      .res .gagne .moins{color:#ffe08a;font-size:16px}
      .res .gagne{animation:gagne .6s ease-out}
      @keyframes gagne{0%{box-shadow:0 0 0 rgba(255,214,120,0)}25%{box-shadow:0 0 18px 3px rgba(255,214,120,.85);background-color:rgba(255,205,100,.35)}100%{box-shadow:0 0 0 rgba(255,214,120,0)}}
      @keyframes part{0%{opacity:0;transform:translate(-50%,6px) scale(.8)}20%{opacity:1}100%{opacity:0;transform:translate(-50%,-46px) scale(.5)}}
      @keyframes tombe{0%{opacity:1;transform:translate(-50%,0) rotate(0)}100%{opacity:0;transform:translate(-50%,90px) rotate(var(--r))}}
      .res button.baisse .jg div{background:#e2483a}
      .res button.morts{animation:morts 1.4s ease-out}
      .res .moins{position:absolute;left:50%;top:-4px;transform:translateX(-50%);font:bold 13px Georgia,serif;color:#ff6a5a;text-shadow:0 1px 3px #000;pointer-events:none;white-space:nowrap;animation:moins 1.4s ease-out forwards}
      .res .cai{position:absolute;top:-15px;right:-11px;box-sizing:border-box;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;pointer-events:none}
      .res .cai svg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
      .res .cai.o{background:rgba(70,38,10,.92);border:1px solid #f3a84a;box-shadow:0 0 8px rgba(243,168,74,.55)}
      .res .cai.r{background:rgba(80,18,12,.94);border:1px solid #ff6a4e;box-shadow:0 0 10px rgba(255,106,78,.85);animation:flk 1.4s ease-in-out infinite}
      .res .cai.avec{right:31px}
      .res button[data-k="population"]{position:relative}
      .res .j3 div.tr{left:auto;border-radius:0 4px 4px 0;background:repeating-linear-gradient(135deg,#f3a84a 0 4px,#b8741c 4px 8px);width:0}
      .res .logis2 .j3 div.tr{background:repeating-linear-gradient(135deg,#ff6a4e 0 4px,#b3301f 4px 8px)}
      .res .j3 div.ma{border-radius:0 4px 4px 0;background:linear-gradient(90deg,#7d9a1e,#b9d23c);width:0;box-shadow:-1px 0 0 #1a1a10}
      .res .nma{position:absolute;top:-13px;left:2px;min-width:20px;height:20px;box-sizing:border-box;padding:0 5px;border-radius:10px;display:none;align-items:center;justify-content:center;gap:2px;background:rgba(40,52,10,.95);border:1px solid #b9d23c;color:#dff07a;font:bold 13px Georgia,serif;pointer-events:none}
      .res .nma.on{display:flex}
      .res .j3 i{position:absolute;top:-1px;bottom:-1px;width:2px;background:#f2ecdc;box-shadow:0 0 2px #000;display:none}
      .res .pop .nb b{font-weight:normal}
      .res .logis1 .nb b{color:#f3a84a}
      .res .logis2 .nb b{color:#ff6a4e}
      .res .nb .sl{position:absolute;top:4px;right:5px;padding:0 6px;border-radius:8px;font:600 13px Georgia,serif;line-height:17px;color:#fff;box-shadow:0 1px 3px rgba(0,0,0,.5)}
      .res .logis1 .nb .sl{background:#b8741c}
      .res .logis2 .nb .sl{background:#b3301f}
      .res button.logis1{border-color:rgba(243,168,74,.75)}
      .res button.logis2{border-color:rgba(255,106,78,.85);box-shadow:0 0 10px rgba(255,90,70,.4)}
      .res .flk{position:absolute;top:-11px;right:4px;box-sizing:border-box;width:24px;height:24px;border-radius:50%;background:rgba(20,40,70,.92);border:1px solid #8fc8ff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 10px rgba(120,190,255,.8);animation:flk 1.4s ease-in-out infinite;pointer-events:none}
      .res .flk svg,.res .flk canvas{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
      @keyframes flk{0%,100%{opacity:1}50%{opacity:.35}}
      .res .zero .nb,.res .zero .nb b{color:#ff5a46!important}
      .res button:not(.pop).trop .nb,.res button:not(.pop).trop .nb b{color:#ff5a46!important}
      .res button.trop,.res button.pleine{border-radius:8px}
      .res button.trop{animation:d140r 1.3s ease-in-out infinite}
      .res button.pleine{animation:d140o 1.3s ease-in-out infinite}
      .res button.trop .cai,.res button.pleine .cai{animation:d140c 1.3s ease-in-out infinite!important;width:28px;height:28px;top:-17px}
      @keyframes d140r{0%,100%{box-shadow:inset 0 0 0 3px rgba(255,90,70,1),0 0 14px 3px rgba(255,70,50,.85)}50%{box-shadow:inset 0 0 0 2px rgba(255,90,70,.25),0 0 2px 0 rgba(255,70,50,0)}}
      @keyframes d140o{0%,100%{box-shadow:inset 0 0 0 3px rgba(255,170,60,1),0 0 14px 3px rgba(255,150,40,.85)}50%{box-shadow:inset 0 0 0 2px rgba(255,170,60,.25),0 0 2px 0 rgba(255,150,40,0)}}
      @keyframes d140c{0%,100%{transform:scale(1.15)}50%{transform:scale(.9)}}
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
      .eco th{font-weight:normal;opacity:.65;white-space:nowrap}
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
      .eco .duo .vide{display:block;font-size:12px;opacity:.7;margin-top:2px}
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
      .res.tel .nma canvas{width:14px!important;height:14px!important}
      .res.tel .nma{top:50%;left:calc(100% - 4px);transform:translateY(-50%)}
      .res.tel .sep,.res.tel button.non{display:none}
      .res.tel button.bas{background:rgba(80,14,14,.78);border-color:rgba(255,106,80,.8);box-shadow:0 0 10px rgba(255,90,70,.45)}
      .res.tel button.bas .nb{color:#ff8a70}
      .res.tel button.bas .jg div{background:#e2483a}
      /* D466, A (Thomas, 2027-01-01) : le solde du mois sous chaque réserve ; les pastilles d'alerte passent à droite, sans rien couvrir */
      .res .ch{display:contents}
      .res .net{position:absolute;top:5px;left:6px;font:600 11px Georgia,serif;line-height:1;color:#bdb6a8;text-shadow:0 1px 2px #000;white-space:nowrap}
      .res .net.p{color:#a6dc82}.res .net.m{color:#ff9a7c}.res .net.r{color:#ffd678}
      .res.tel .ch{display:flex;flex-direction:column;align-items:flex-start;gap:1px;min-width:30px}
      .res.tel .ch .nb{font-size:15px;line-height:15px}
      .res.tel .net{position:static;font-size:12px;line-height:11px}
      .res.tel button .cai,.res.tel button .flk{top:calc((var(--lh) - 28px) / 2);left:calc(100% + 4px);right:auto}
      .res.tel button .cai.avec{left:calc(100% + 34px)}
      .res.tel button .nma.on~.cai{left:calc(100% + 34px)}
      /* B : pendant qu'un choix de la roue est ouvert, les réserves qu'il paie passent devant et disent ce qui restera */
      .res.apv{z-index:16}
      .res.apv button{pointer-events:none;opacity:.35}
      .res.apv button.paie{opacity:1;border-color:#ffd678;box-shadow:0 0 8px rgba(255,214,120,.55)}
      .eco .hd .og{flex:1;min-width:0;flex-wrap:nowrap;padding:0;border:0;gap:6px}
      .eco .hd .og button{flex:0 1 56px;min-width:38px;height:40px;padding:0;justify-content:center;border-color:rgba(255,214,120,.2);background:rgba(255,255,255,.03)}
      .eco .hd .og button.on{background:rgba(255,214,120,.2);border-color:#ffd678}
      .eco .hd>button{flex:none;width:44px;height:44px;border-radius:22px;padding:0;font-size:16px}
      ${CSS_CHAINE}`;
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
        // D309 (Thomas, 2026-12-30 : « une partie du curseur vert pour les gens malades ») : campagne 2 seulement
        const ma = document.createElement("div");
        ma.className = "ma";
        const nm = document.createElement("span");
        nm.className = "nma";
        jg.append(fill, ma, tr2, lim);
        b.append(dessin(PICTO_STOCK[k], 30, 1), jg, nb, nm);
      } else if (apart) {
        b.className = "apart";
        b.append(dessin(PICTO_STOCK[k], 34, 1), this.avecSolde(k, nb));
      } else {
        const jg = document.createElement("div");
        jg.className = "jg";
        fill = document.createElement("div");
        jg.appendChild(fill);
        b.append(dessin(PICTO_STOCK[k], 30, 1), jg, this.avecSolde(k, nb));
      }
      // D287 (Thomas, 29/12) : la population ouvre l'onglet Population, pas l'économie générale
      b.onclick = () => this.ouvrir(apart && k !== "population" ? null : k);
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
    const x = document.createElement("button");
    x.textContent = "✕";
    x.onclick = () => this.fermer();
    x.title = tr("Fermer");
    this.onglets.className = "og";
    hd.append(this.onglets, x);
    this.corps.className = "cp";
    this.eco.append(hd, this.corps);
    document.body.appendChild(this.eco);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.ouvert) this.fermer();
    });
  }

  /** D466, A : le chiffre de la réserve, et dessous son solde du mois. */
  private soldes = new Map<Stock, HTMLElement>();
  private avecSolde(k: Stock, nb: HTMLElement): HTMLElement {
    const d = document.createElement("span");
    d.className = "ch";
    const n = document.createElement("span");
    n.className = "net";
    d.append(nb, n);
    this.soldes.set(k, n);
    return d;
  }

  /** D466, B : prix du choix ouvert dans la roue (null : aucun) ; chaque réserve payée dit ce qui restera. */
  private prixVu: Prix | null = null;
  private ruban = "";
  apercu(o: { prix: Prix; boite: DOMRect } | null): void {
    const k = o ? JSON.stringify([o.prix, Math.round(o.boite.left), Math.round(o.boite.top)]) : "";
    if (k === this.ruban) return;
    this.ruban = k;
    this.prixVu = o?.prix ?? null;
    this.last = "";
    this.maj();
    // le ruban passe parfois sur la colonne : les réserves qu'il couvre s'effacent, les autres restent devant
    for (const { el } of this.cases.values()) {
      const r = el.getBoundingClientRect(), b = o?.boite;
      el.style.visibility = b && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top ? "hidden" : "";
    }
  }

  /** Une ligne sous le chiffre : « reste 6 » ou « manque 4 » pendant un achat, sinon le solde du mois. */
  private majSoldes(e: EtatEco): void {
    const reste = this.prixVu ? resteApres(this.prixVu, e.stocks) : null;
    this.root.classList.toggle("apv", !!reste);
    for (const [s, c] of this.cases) {
      const r = reste?.[s];
      c.el.classList.toggle("paie", r !== undefined);
      const n = this.soldes.get(s);
      if (!n) continue;
      const v = soldeMois(e.production[s], e.consommation[s]);
      n.textContent = r === undefined ? signe(v) : r >= 0 ? tr("reste {n}").replace("{n}", String(r)) : tr("manque {n}").replace("{n}", String(-r));
      n.className = `net ${r === undefined ? (v > 0 ? "p" : v < 0 ? "m" : "") : r >= 0 ? "r" : "m"}`;
    }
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

  private cadre: [number, number, number, number] = [0, 0, 0, 0];
  private placerEco(rx: number, ry: number, rw: number, rh: number): void {
    const taille = this.cadre[2] !== rw || this.cadre[3] !== rh;
    this.cadre = [rx, ry, rw, rh];
    if (this.ouvert) {
      const e = this.eco.style;
      const w = Math.min(rw - 30, 680), hh = Math.min(rh - 16, 620);
      e.left = `${rx + (rw - w) / 2}px`;
      e.top = `${ry + (rh - hh) / 2}px`;
      e.width = `${w}px`;
      e.height = `${hh}px`;
      if (taille) this.dessinerVue(); // la chaîne se dessine à la taille de la fenêtre
    }
  }

  maj(): void {
    const e = this.etat();
    const k = JSON.stringify([[...this.enVol], STOCKS.map((s) => Math.floor(e.stocks[s])), [...e.debloque], [...(e.absentes ?? [])], STOCKS.map((s) => e.capacite[s]), STOCKS.map((s) => Math.round(10 * (e.production[s] - e.consommation[s]))), e.logement, [...(e.hiver ?? [])]]);
    if (k === this.last) return;
    this.last = k;
    this.majSoldes(e);
    for (const [s, c] of this.cases) {
      const v = enReserve(e.stocks[s] - (this.enVol.get(s) ?? 0));
      const ok = e.debloque.has(s);
      c.el.classList.toggle("non", !ok);
      c.el.style.display = e.absentes?.has(s) ? "none" : "";
      if (c.fill) c.fill.style.width = ok ? `${Math.min(100, (100 * e.stocks[s]) / e.capacite[s])}%` : "0";
      // C347 (Thomas, 2026-12-20 10 h 09) : nourriture ou bois à 0 : le chiffre passe en rouge
      c.el.classList.toggle("zero", ok && (s === "nourriture" || s === "bois") && v <= 0);
      // C357 : flocon clignotant si le stock ne tiendra pas jusqu'à la fin de l'hiver
      let fl = c.el.querySelector<HTMLElement>(".flk");
      const froid = ok && !!e.hiver?.has(s);
      if (froid && !fl) { fl = document.createElement("i"); fl.className = "flk"; fl.appendChild(dessin("flocon_hiver", 28, 1)); fl.title = tr("Pas assez pour l'hiver"); c.el.appendChild(fl); }
      if (!froid && fl) fl.remove();
      // Thomas, 2026-12-22 : caisse orange dès 80 % de la réserve, rouge clignotante dès 95 % (ni or ni population) ;
      // elle remplace l'ancien clignotement doré de la case pleine, et se place à gauche du flocon
      let ca = c.el.querySelector<HTMLElement>(".cai");
      const taux = ok && !!c.fill && s !== "or" && s !== "population" && Number.isFinite(e.capacite[s]) && e.capacite[s] > 0 ? e.stocks[s] / e.capacite[s] : 0;
      // D140 (Thomas, 2026-12-26 : « C, orange et rouge en fonction de la criticité ») : orange quand la réserve
      // approche ou atteint sa place, rouge quand elle la dépasse ; pleine ou dépassée, le bord et la caisse pulsent
      const alR = e.alertes?.reserves ?? true;
      const niv = !alR ? "" : taux > 1.001 ? "r" : taux >= 0.8 ? "o" : "";
      if (niv) {
        if (!ca) { ca = document.createElement("i"); c.el.appendChild(ca); }
        if (ca.dataset.n !== niv) {
          ca.dataset.n = niv;
          ca.innerHTML = CAISSE(niv === "r" ? "#ffb3a3" : "#ffc27a");
          ca.title = tr(niv === "r" ? "Réserve dépassée" : "Réserve presque pleine");
        }
        ca.className = `cai ${niv}${froid ? " avec" : ""}`;
      } else if (ca) ca.remove();
      // D140 (Thomas, 2026-12-26 : « Quand les quantité dépassent les stocks le texte doit être en rouge ») : réserve au-dessus de sa place
      c.el.classList.toggle("trop", alR && taux > 1.001);
      // D140 bis (Thomas, 26/12 17 h 36 : « Non je ne la vois pas ») : à 100 % pile, l'alerte ne durait que quelques
      // secondes par partie (la consommation fait vite redescendre) ; elle s'allume maintenant dès 90 % de la place
      c.el.classList.toggle("pleine", alR && taux >= 0.9 && taux <= 1.001);
      c.nb.textContent = ok ? (c.fill && !this.tel ? `${v}/${fmt(e.capacite[s])}` : String(v)) : "";
      // ressource en danger (elle s'épuise en moins de deux mois) : la ligne s'allume en rouge (interface téléphone)
      const manque = e.consommation[s] - e.production[s];
      c.el.classList.toggle("bas", ok && !!c.fill && manque > 0 && e.stocks[s] < 2 * manque);
      // C153 (Thomas, 2026-12-18) : la jauge prend la couleur du bilan du mois : vert si on produit plus qu'on ne consomme,
      // orange si on consomme un peu plus, rouge si la réserve s'épuise en moins de deux mois
      if (c.fill) {
        const rouge = reserveRouge(e.stocks[s], e.production[s], e.consommation[s]);
        const coul = rouge ? ["#b3301f", "#ff6a4e"] : manque > 0.05 ? ["#b8741c", "#f3a84a"] : manque < -0.05 ? ["#3f8a32", "#8fdc6a"] : null;
        c.fill.style.background = coul ? `linear-gradient(90deg,${coul[0]},${coul[1]})` : "";
      }
      c.el.title = `${tr(NOM_STOCK[s])} : ${v}`;
      if (s === "population" && e.logement !== undefined) {
        const alL = e.alertes?.logis ?? true;
        const trop = alL ? v - e.logement : Math.min(0, v - e.logement) - 1;
        c.el.classList.toggle("logis1", trop > 0 && trop <= Math.max(3, e.logement * 0.25));
        c.el.classList.toggle("logis2", trop > Math.max(3, e.logement * 0.25));
        // D161 (Thomas, 26/12 17 h 35 : « Faudrait les étendre à la population aussi ») : même bord que les réserves,
        // orange quand tous les logements sont pris, rouge dès qu'il y a des sans-logis
        c.el.classList.toggle("trop", trop > 0);
        c.el.classList.toggle("pleine", trop === 0 && e.logement > 0);
        const nivP = trop > 0 ? "r" : trop === 0 && e.logement > 0 ? "o" : "";
        let mai = c.el.querySelector<HTMLElement>(".cai");
        if (nivP) {
          if (!mai) { mai = document.createElement("i"); c.el.appendChild(mai); }
          if (mai.dataset.n !== nivP) {
            mai.dataset.n = nivP;
            mai.innerHTML = MAISON(nivP === "r" ? "#ffb3a3" : "#ffc27a");
            mai.title = tr(nivP === "r" ? "Des habitants sans logis" : "Tous les logements sont pris");
          }
          mai.className = `cai ${nivP}`;
        } else if (mai) mai.remove();
        // C223 (Thomas, 2026-12-19 11 h 27) : deux chiffres, les logés puis ceux qui dorment dehors
        // C233 : jauge en 3 segments (logés | places libres | sans-logis) et « population/places »
        if (c.fill) {
          const tot = Math.max(v, e.logement, 1);
          const loges = Math.min(v, e.logement);
          c.fill.style.width = `${(100 * loges) / tot}%`;
          c.fill.style.background = "";
          const jg = c.fill.parentElement!;
          const mal = Math.min(loges, e.sante?.malades ?? 0), ma = jg.querySelector<HTMLElement>(".ma")!, nm = c.el.querySelector<HTMLElement>(".nma")!;
          // jamais trop mince pour se voir
          const part = mal ? Math.min((100 * loges) / tot, Math.max(14, (100 * mal) / tot)) : 0;
          ma.style.left = `${(100 * loges) / tot - part}%`;
          ma.style.width = `${part}%`;
          if (nm.dataset.n !== String(mal)) {
            nm.dataset.n = String(mal);
            nm.classList.toggle("on", mal > 0);
            nm.replaceChildren(dessin("malade", 18, 1), String(mal));
            nm.title = tr("Malades");
          }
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

  /** Gains déjà acquis mais encore en vol à l'écran (fête d'un objectif) : le compteur monte quand ils se posent. */
  private enVol = new Map<Stock, number>();
  arrivee(s: Stock, n: number, ms: number): void {
    this.enVol.set(s, (this.enVol.get(s) ?? 0) + n);
    setTimeout(() => {
      const r = (this.enVol.get(s) ?? 0) - n;
      if (r > 0) this.enVol.set(s, r);
      else this.enVol.delete(s);
      const c = this.cases.get(s);
      if (c) this.signal(c.el, "gagne", `+${n}`, 900);
    }, ms);
  }
  /** Case d'une réserve à l'écran (le gain y vole). */
  caseDe(s: Stock): HTMLElement | null {
    return this.cases.get(s)?.el ?? null;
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
      this.placerEco(...this.cadre); // à sa taille avant de dessiner la chaîne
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
      if (p) b.appendChild(dessin(p, 32, 1));
      else b.append(label);
      b.title = label;
      b.setAttribute("aria-label", label);
      b.classList.toggle("on", vue === v);
      if (!APART.includes(v) && !e.debloque.has(v)) b.classList.add("non");
      b.onclick = () => this.ouvrir(v);
      this.onglets.appendChild(b);
    };
    // C591 (Thomas, 2026-12-23 12 h 40) : « Or » et « Population » remplacent la vue d'ensemble, sans courbes
    // D72 (Thomas, 2026-12-24 16 h 33, déjà demandé) : le picto devant les onglets Or et Population, comme les autres
    tab(tr("Or"), "or", PICTO_STOCK.or);
    tab(tr("Population"), "population", PICTO_STOCK.population);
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
    const ligne = (x: { poste: string; v: number }) => ({ picto: dessin(PICTO_POSTE[x.poste] ?? "or", 30, 1), nom: tr(x.poste), v: x.v });
    this.chaine(e, "or", {
      entrees: (e.sources?.or ?? []).map(ligne),
      sorties: (e.chaqueMois.or ?? []).map(ligne),
      videEntrees: tr("Rien pour l'instant"),
      videSorties: tr("Rien pour l'instant"),
      centre: { picto: dessin("or", 42, 1), valeur: fmt(e.stocks.or), solde: soldeMois(e.production.or, e.consommation.or) },
    });
  }

  /** D466, C (Thomas, 2027-01-01) : la chaîne entière et la courbe (D22, D23), sans défiler. */
  private chaine(e: EtatEco, s: Stock, c: Chaine): void {
    const W = this.corps.clientWidth - 28, H = this.corps.clientHeight - 20;
    const pertes = c.pertes?.length ? lignePertes(c.pertes) : null;
    const libre = H - 6 - (pertes ? 22 : 0);
    const courbe = Math.max(96, Math.min(190, Math.round(libre * 0.43)));
    this.corps.appendChild(dessinerChaine(c, W, Math.max(120, Math.min(300, libre - courbe))));
    if (pertes) this.corps.appendChild(pertes);
    this.courbes(e, s, courbe);
  }

  private vuePopulation(e: EtatEco): void {
    const pop = Math.floor(e.stocks.population), log = e.logement ?? pop, n = e.maisons ?? 0;
    const loges = Math.min(pop, log), dehors = Math.max(0, pop - log);
    const sa = e.sante ?? { malades: 0, morts: bilanMorts([], {}, 0) };
    const morts = (c: Cause): { v: string[]; cls: string } => ({ v: [String(sa.morts[c].mois), String(sa.morts[c].total)], cls: sa.morts[c].mois ? "perte" : "" });
    this.cartes([
      { titre: tr("Habitants"), val: fmt(pop), ecart: this.ecart("population", e) },
      { titre: tr("Maisons"), val: `${n} · ${log} ${tr("places")}` },
      { titre: tr("Sans logis"), val: fmt(dehors), alerte: dehors > 0 ? "orange" : undefined },
      { titre: tr("Malades"), val: fmt(sa.malades), alerte: sa.malades > 0 ? "rouge" : undefined },
    ]);
    this.courbes(e, "population"); // D23 ; D72 (Thomas, 2026-12-24) : la population sur son propre graphe
    const flocon = document.createElement("span");
    flocon.innerHTML = FLOCON.replace('width="18" height="18"', 'width="20" height="20"');
    this.deux(
      this.tableau([tr("Logement"), tr("Habitants")], [
        { p: "maison", nom: n > 1 ? tr("Logés dans les {n} Maisons").replace("{n}", String(n)) : tr("Logés dans la Maison"), v: [`${loges} / ${log}`], cls: "gain" },
        ...(dehors > 0 ? [{ p: "population", nom: tr("Dorment dehors (sans impôt)"), v: [String(dehors)], cls: "orange" }] : []),
      ]),
      this.tableau([tr("Santé"), tr("30 jours"), tr("Partie")], [
        { p: "malade", nom: tr("Malades en ce moment"), v: [String(sa.malades), ""], cls: sa.malades ? "perte" : "" },
        { p: "nourriture", nom: tr("Morts de faim"), ...morts("faim") },
        { p: flocon, nom: tr("Morts de froid"), ...morts("froid") },
        { p: "tombe", nom: tr("Morts de maladie"), ...morts("maladie") },
        { p: "epees", nom: tr("Autres morts"), ...morts("autres") },
        { p: "fuite", nom: tr("Habitants partis"), v: [String(sa.departs?.mois ?? 0), String(sa.departs?.total ?? 0)], cls: sa.departs?.mois ? "perte" : "" },
      ]),
    );
  }

  private vueRessource(s: Stock, e: EtatEco): void {
    const ok = e.debloque.has(s);
    this.chaine(e, s, {
      entrees: (e.parBatiment?.[s] ?? []).map((b) => ({ picto: dessin(PICTO_BATIMENT[b.id] ?? PICTO_STOCK[s], 30, 1), nom: tr(b.nom), note: tr(b.n > 1 ? "{n} régions" : "{n} région").replace("{n}", String(b.n)), v: b.v })),
      sorties: (e.chaqueMois[s] ?? []).map((x) => ({ picto: dessin(PICTO_POSTE[x.poste] ?? PICTO_STOCK[s], 30, 1), nom: tr(x.poste), v: x.v })),
      videEntrees: tr("Aucun bâtiment"),
      videSorties: tr("Rien pour l'instant"),
      centre: {
        picto: dessin(PICTO_STOCK[s], 42, ok ? 1 : 0.4), valeur: ok ? fmt(e.stocks[s]) : "—", place: ok ? fmt(e.capacite[s]) : undefined,
        solde: ok ? soldeMois(e.production[s], e.consommation[s]) : null, taux: ok ? e.stocks[s] / e.capacite[s] : undefined,
        note: ok ? undefined : `${tr("Âge")} ${AGES[AGE_STOCK[s]]}`,
      },
      pertes: (e.malus?.[s] ?? []).map((x) => ({ nom: tr(x.poste), v: x.v })),
    });
  }

  /** D22 (Thomas, 2026-12-23 18 h 13) : les courbes reviennent sous le tableau validé. */
  private courbes(e: EtatEco, quoi: Stock, haut = 0): void {
    const s: Stock | null = quoi === "or" || quoi === "population" ? null : quoi;
    const box = document.createElement("div");
    box.className = "duo";
    const lg = document.createElement("div");
    lg.className = "leg";
    lg.innerHTML = s
      ? `<b>${tr("Mois par mois")}</b><span><i style="background:#8fd06a"></i>${tr("Gain du mois")}</span><span><i style="background:#e9a070"></i>${tr("Perte du mois")}</span><span><i style="background:#ff5a46"></i>${tr("Manque")}</span><span><i style="background:#f2d27a"></i>${tr("Stock")}</span>`
      : `<b>${tr("Mois par mois")}</b><span><i style="background:${quoi === "or" ? "#f2c14e" : "#8fc7e8"}"></i>${tr(quoi === "or" ? "Or" : "Population")}</span>`;
    if (!haut || haut >= 180) box.appendChild(lg); // D466 : sur téléphone, la courbe se lit sans sa légende
    const gr = document.createElement("div");
    gr.className = "gr";
    const hg = haut ? haut - (haut >= 180 ? 42 : 18) - (e.historique.length ? 0 : 16) : 130;
    gr.style.minHeight = gr.style.height = `${hg}px`;
    if (haut) Object.assign(box.style, { margin: "0", flex: "none" });
    box.appendChild(gr);
    if (!e.historique.length) {
      const n = document.createElement("small");
      n.className = "vide";
      n.textContent = tr("La courbe commence à la fin du premier mois.");
      box.appendChild(n);
    }
    this.corps.appendChild(box);
    requestAnimationFrame(() => {
      if (!gr.isConnected) return;
      const W = Math.max(280, gr.clientWidth), H = Math.max(haut ? 60 : 110, gr.clientHeight);
      if (s) {
        const ext: EnCours = { cap: e.capacite[s], prod: e.production[s], conso: e.consommation[s], stock: e.stocks[s] };
        gr.appendChild(this.graphe(e.historique.map((h) => h[s]), e.debloque.has(s), W, H, true, e.moisActuel, ext));
      } else {
        const or = [...e.historique.map((h) => h.or.stock), e.stocks.or];
        const pop = [...e.historique.map((h) => h.population.stock), e.stocks.population];
        gr.appendChild(quoi === "or" ? this.grapheDuo(or, null, W, H, e.moisActuel) : this.grapheDuo(null, pop, W, H, e.moisActuel, e.logement));
      }
    });
  }

  /** D72 : une seule des deux séries (l'autre à null), chacune avec son axe. */
  private grapheDuo(or: number[] | null, pop: number[] | null, W: number, H: number, moisActuel: number, logement?: number): HTMLCanvasElement {
    const serie = (or ?? pop)!;
    const c = document.createElement("canvas");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = W * dpr;
    c.height = H * dpr;
    c.style.width = `${W}px`;
    c.style.height = `${H}px`;
    const g = c.getContext("2d")!;
    g.scale(dpr, dpr);
    const ml = or ? 34 : 10, mr = pop ? 34 : 10, mt = 10, mb = 20;
    const n = Math.max(2, serie.length);
    const X = (i: number) => ml + ((W - ml - mr) * i) / (n - 1);
    const echelle = (v: number[]) => {
      const m = Math.max(10, ...v);
      const pas = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((p) => m / p <= 4) ?? 1000;
      return Math.ceil(m / pas) * pas;
    };
    const mOr = or ? echelle(or) : 1, mPop = pop ? echelle([...pop, logement ?? 0]) : 1;
    const Y = (v: number, m: number) => mt + (H - mt - mb) * (1 - v / m);
    g.font = "11px Georgia, serif";
    g.textBaseline = "middle";
    for (let k = 0; k <= 4; k++) {
      const py = Math.round(mt + ((H - mt - mb) * k) / 4) + 0.5;
      g.strokeStyle = k === 4 ? "rgba(242,236,220,.45)" : "rgba(242,236,220,.08)";
      g.beginPath();
      g.moveTo(ml, py);
      g.lineTo(W - mr, py);
      g.stroke();
      if (or) {
        g.fillStyle = "#f2c14e";
        g.textAlign = "right";
        g.fillText(String(Math.round((mOr * (4 - k)) / 4)), ml - 5, py);
      }
      if (pop) {
        g.fillStyle = "#8fc7e8";
        g.textAlign = "left";
        g.fillText(String(Math.round((mPop * (4 - k)) / 4)), W - mr + 5, py);
      }
    }
    g.fillStyle = "rgba(242,236,220,.5)";
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    for (let i = 0; i < serie.length; i++) {
      const mi = (((moisActuel - (serie.length - 1 - i)) % 12) + 12) % 12;
      if (serie.length <= 8 || i % 2 === serie.length % 2) g.fillText(i === serie.length - 1 ? tr("auj.") : tr(MOIS_COURT[mi]), X(i), H - 5);
    }
    if (pop && logement !== undefined) {
      g.strokeStyle = "rgba(143,199,232,.45)";
      g.setLineDash([4, 4]);
      g.beginPath();
      g.moveTo(ml, Y(logement, mPop));
      g.lineTo(W - mr, Y(logement, mPop));
      g.stroke();
      g.setLineDash([]);
    }
    const courbe = (v: number[], m: number, coul: string) => {
      g.strokeStyle = coul;
      g.lineWidth = 2.2;
      g.lineJoin = "round";
      g.beginPath();
      v.forEach((x, i) => (i ? g.lineTo(X(i), Y(x, m)) : g.moveTo(X(i), Y(x, m))));
      g.stroke();
      g.fillStyle = coul;
      g.beginPath();
      g.arc(X(v.length - 1), Y(v[v.length - 1], m), 3.5, 0, Math.PI * 2);
      g.fill();
    };
    if (or) courbe(or, mOr, "#f2c14e");
    if (pop) courbe(pop, mPop, "#8fc7e8");
    return c;
  }

  /**
   * Graphique mois par mois : production au-dessus de l'axe, consommation dessous, et ce qui a manqué en rouge sous
   * la consommation ; la courbe du stock descend sous zéro du montant manquant (Thomas, 2026-12-16).
   */
  private graphe(v: Mois[], ok: boolean, W: number, H: number, complet: boolean, moisActuel = 0, ext?: EnCours): HTMLCanvasElement {
    const c = document.createElement("canvas");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = W * dpr;
    c.height = H * dpr;
    c.style.width = `${W}px`;
    c.style.height = `${H}px`;
    const g = c.getContext("2d")!;
    g.scale(dpr, dpr);
    if (!ok || !v.length) {
      g.strokeStyle = "rgba(242,236,220,.15)";
      g.beginPath();
      g.moveTo(0, H / 2);
      g.lineTo(W, H / 2);
      g.stroke();
      if (complet) {
        g.fillStyle = "rgba(242,236,220,.5)";
        g.font = "14px Georgia, serif";
        g.textAlign = "center";
        g.fillText(tr("Pas encore de mois écoulé"), W / 2, H / 2 - 10);
      }
      return c;
    }
    const net = v.map((m) => m.stock - m.manque);
    // marges : graduations à gauche, mois en bas (version complète)
    const ml = complet ? 40 : 3, mr = complet ? 12 : 3, mt = complet ? 12 : 3, mb = complet ? 24 : 3;
    const cap = ext && Number.isFinite(ext.cap) ? ext.cap : 0;
    // solde du mois (production − consommation) : le graphique ne descend sous zéro que s'il y a du négatif
    // (Thomas, 2026-12-16 : « le schéma entier devrait se décaler vers le bas si on est en négatif »)
    const solde = v.map((m) => m.prod - m.conso);
    const soldeExt = ext ? ext.prod - ext.conso : 0;
    const haut = Math.max(10, ...net, ...(complet ? solde : []), cap, ext?.stock ?? 0, soldeExt);
    const bas = Math.max(0, ...net.map((x) => -x), ...(complet ? solde.map((x) => -x) : []), -soldeExt);
    const pas = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((p) => (haut + bas) / p <= Math.max(2, Math.min(6, Math.floor((H - mt - mb) / 13)))) ?? 1000;
    const hMax = Math.ceil(haut / pas) * pas, bMax = Math.ceil(bas / pas) * pas;
    const ky = (H - mt - mb) / (hMax + bMax || 1);
    const y0 = mt + hMax * ky;
    const n = Math.max(complet ? 6 : 2, v.length + (ext ? 1 : 0));
    const bw = (W - ml - mr) / n;
    const X = (i: number) => ml + bw * (i + 0.5);
    if (complet) {
      // graduations
      g.font = "11px Georgia, serif";
      g.textAlign = "right";
      g.textBaseline = "middle";
      for (let y = -bMax; y <= hMax; y += pas) {
        const py = y0 - y * ky;
        g.strokeStyle = y === 0 ? "rgba(242,236,220,.55)" : "rgba(242,236,220,.08)";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(ml, Math.round(py) + 0.5);
        g.lineTo(W - mr, Math.round(py) + 0.5);
        g.stroke();
        g.fillStyle = "rgba(242,236,220,.55)";
        g.fillText(y > 0 ? `+${y}` : y < 0 ? `−${-y}` : "0", ml - 6, py);
      }
      // barres : production au-dessus, consommation servie dessous, manque en rouge hachuré à la suite
      const rond = (x: number, y: number, w: number, h: number, versLeHaut: boolean) => {
        if (h <= 0) return;
        const r = Math.min(4, w / 3, h);
        g.beginPath();
        if (versLeHaut) g.roundRect(x, y, w, h, [r, r, 0, 0]);
        else g.roundRect(x, y, w, h, [0, 0, r, r]);
        g.fill();
      };
      const hach = document.createElement("canvas");
      hach.width = hach.height = 8;
      const hg = hach.getContext("2d")!;
      hg.fillStyle = "rgba(255,90,70,.9)";
      hg.fillRect(0, 0, 8, 8);
      hg.strokeStyle = "rgba(90,10,10,.6)";
      hg.lineWidth = 2;
      hg.beginPath();
      hg.moveTo(-2, 10);
      hg.lineTo(10, -2);
      hg.stroke();
      const motif = g.createPattern(hach, "repeat")!;
      g.textAlign = "center";
      // mois en cours : bande claire et prévision en pointillé (production, consommation, stock actuel)
      if (ext) {
        const i = v.length, w = Math.min(34, bw * 0.56), x = X(i) - w / 2;
        g.fillStyle = "rgba(255,214,120,.07)";
        g.fillRect(ml + bw * i + 2, mt, bw - 4, H - mt - mb);
        g.setLineDash([3, 3]);
        g.lineWidth = 1.4;
        g.strokeStyle = "#8fd06a";
        if (soldeExt > 0) g.strokeRect(x, y0 - soldeExt * ky, w, soldeExt * ky);
        g.strokeStyle = "#e9a070";
        if (soldeExt < 0) g.strokeRect(x, y0, w, -soldeExt * ky);
        g.setLineDash([]);
        g.fillStyle = "#ffd678";
        g.textBaseline = "alphabetic";
        g.fillText(tr(MOIS_COURT[moisActuel]), X(i), H - 6);
      }
      // capacité du stock
      if (cap) {
        const py = Math.round(y0 - cap * ky) + 0.5;
        g.setLineDash([6, 4]);
        g.strokeStyle = "rgba(242,210,122,.6)";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(ml, py);
        g.lineTo(W - mr, py);
        g.stroke();
        g.setLineDash([]);
        g.fillStyle = "rgba(242,210,122,.85)";
        g.textAlign = "left";
        g.textBaseline = "bottom";
        g.fillText(`${tr("Capacité")} ${cap}`, ml + 4, py - 2);
        g.textAlign = "center";
      }
      v.forEach((m, i) => {
        const w = Math.min(34, bw * 0.56), x = X(i) - w / 2;
        const sd = solde[i];
        if (sd > 0) {
          g.fillStyle = "#8fd06a";
          rond(x, y0 - sd * ky, w, sd * ky, true);
        } else if (sd < 0) {
          // déficit : la part couverte par le stock en orange, la part qui a manqué en rouge hachuré, tout au fond
          const manque = Math.min(m.manque, -sd);
          g.fillStyle = "#e9a070";
          rond(x, y0, w, (-sd - manque) * ky, false);
          if (manque) {
            g.fillStyle = motif;
            rond(x, y0 + (-sd - manque) * ky, w, manque * ky, false);
          }
        }
        if (sd) {
          g.fillStyle = sd > 0 ? "#b8e49a" : m.manque ? "#ff8a78" : "#f0b890";
          g.textBaseline = sd > 0 ? "bottom" : "top";
          g.fillText(sd > 0 ? `+${sd}` : `−${-sd}`, X(i), sd > 0 ? y0 - sd * ky - 2 : y0 - sd * ky + 2);
        }
        // nom du mois
        const mo = (((moisActuel - (v.length - i)) % 12) + 12) % 12;
        g.fillStyle = "rgba(242,236,220,.6)";
        g.textBaseline = "alphabetic";
        g.fillText(tr(MOIS_COURT[mo]), X(i), H - 6);
      });
    } else {
      g.strokeStyle = "rgba(242,236,220,.3)";
      g.beginPath();
      g.moveTo(0, y0);
      g.lineTo(W, y0);
      g.stroke();
    }
    // stock : courbe dorée avec aire, sous zéro en rouge quand il a manqué
    const pts = net.map((y, i) => [X(i), y0 - y * ky] as const);
    const aire = g.createLinearGradient(0, mt, 0, y0);
    aire.addColorStop(0, "rgba(242,210,122,.35)");
    aire.addColorStop(1, "rgba(242,210,122,0)");
    g.beginPath();
    g.moveTo(pts[0][0], y0);
    for (const [x, y] of pts) g.lineTo(x, Math.min(y, y0));
    g.lineTo(pts[pts.length - 1][0], y0);
    g.closePath();
    g.fillStyle = aire;
    g.fill();
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.strokeStyle = "#f2d27a";
    g.lineWidth = complet ? 2.4 : 1.8;
    g.lineJoin = "round";
    g.stroke();
    if (complet) {
      pts.forEach(([x, y], i) => {
        g.fillStyle = net[i] < 0 ? "#ff5a46" : "#f2d27a";
        g.strokeStyle = "#14101e";
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(x, y, i === pts.length - 1 ? 4.5 : 3, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      });
      let [lx, ly] = pts[pts.length - 1];
      let stockFin = Math.round(net[net.length - 1]);
      if (ext) {
        const nx = X(v.length), ny = y0 - ext.stock * ky;
        g.setLineDash([4, 4]);
        g.strokeStyle = "#f2d27a";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(lx, ly);
        g.lineTo(nx, ny);
        g.stroke();
        g.setLineDash([]);
        g.fillStyle = "#14101e";
        g.strokeStyle = "#f2d27a";
        g.beginPath();
        g.arc(nx, ny, 4.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        [lx, ly, stockFin] = [nx, ny, Math.round(ext.stock)];
      }
      g.font = "bold 12px Georgia, serif";
      g.textAlign = lx > W - 70 ? "right" : "left";
      g.textBaseline = "bottom";
      g.fillStyle = "#f2d27a";
      g.fillText(`${tr("Stock")} ${stockFin}`, lx + (g.textAlign === "right" ? -6 : 6), ly - 6);
      // infobulle au survol ou au toucher d'un mois
      c.onpointermove = c.onpointerdown = (ev) => {
        const r = c.getBoundingClientRect();
        const i = Math.floor((ev.clientX - r.left - ml) / bw);
        let tip = c.parentElement?.querySelector<HTMLDivElement>(".tip");
        if (!tip && c.parentElement) {
          tip = document.createElement("div");
          tip.className = "tip";
          c.parentElement.appendChild(tip);
        }
        if (!tip) return;
        const m = v[i];
        const enCours = ext && i === v.length;
        if (!m && !enCours) return void (tip.style.display = "none");
        const mo = enCours ? moisActuel : (((moisActuel - (v.length - i)) % 12) + 12) % 12;
        const l = (a: string, b: string, cls = "") => `<div><span>${a}</span><b class="${cls}">${b}</b></div>`;
        tip.innerHTML = `<h5>${tr(MOIS[mo])}${enCours ? ` · ${tr("en cours")}` : ""}</h5>` + (m
          ? l(tr("Stock"), String(Math.round(m.stock))) + l(tr("Production"), `+${m.prod}`, "pl") + l(tr("Consommation"), `−${m.conso}`, "mo") + (m.manque ? l(tr("Manque"), `−${Math.ceil(m.manque)}`, "rouge") : "")
          : l(tr("Stock"), String(Math.round(ext!.stock))) + l(tr("Production"), `+${ext!.prod}`, "pl") + l(tr("Consommation"), `−${ext!.conso}`, "mo"));
        tip.style.display = "block";
        const x = X(i);
        tip.style.left = `${Math.min(W - 160, Math.max(0, x + bw / 2 + 4 > W - 160 ? x - bw / 2 - 164 : x + bw / 2 + 4))}px`;
        tip.style.top = `${mt + 4}px`;
      };
      c.onpointerleave = () => {
        const tip = c.parentElement?.querySelector<HTMLDivElement>(".tip");
        if (tip) tip.style.display = "none";
      };
    }
    return c;
  }
}
