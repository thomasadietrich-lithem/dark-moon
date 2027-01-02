/**
 * Menu circulaire autour d'une case (v0.0.10) : les choix s'ouvrent en arc, du côté où il y a de la place
 * (vers le centre de l'écran : au-dessus, en dessous, à droite ou à gauche de la case). Toucher un choix montre
 * la fiche : illustration du bâtiment, durée, prix (en gris si on n'a pas les moyens), puis Valider.
 */
import { etatSeul } from "./etat_roue";
import { manques } from "../core/manque";
import type { Gain } from "../core/apercu";
import { ecrireGains } from "./gains_roue";
import { marquerBouton, marquerPrix } from "./prixvivants";
import { modeTelephone } from "./ecran";
import { tr } from "../i18n/i18n";
import { SVG } from "./bandeau";
const SVG_MARTEAU = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-45 12 13)"><rect x="8.6" y="1.8" width="6.8" height="3.8" rx=".9"/><path d="M12 5.6v15.4"/></g><g transform="rotate(45 12 13)"><rect x="8.6" y="1.8" width="6.8" height="3.8" rx=".9"/><path d="M12 5.6v15.4"/></g></svg>`;

import { picto, quandPicto } from "../render/pictos";
import { NOM_STOCK, PICTO_STOCK, STOCKS, type Prix, type Stock } from "../data/batiments";

/**
 * Emplacements préférés par type (Thomas, 2026-12-17 20 h 41) : la roue reste dynamique, mais quand elle a le choix,
 * chaque bouton revient à la même place (le stockage toujours au même endroit). Six places, de 60° en 60°, à partir du
 * haut et dans le sens des aiguilles d'une montre.
 */
// C202 (Thomas, 2026-12-19 10 h 34) : Citadelle en haut, Maisons en haut à droite, Stockage en bas à droite,
// Prospecter et Éclaireur à gauche ; l'âge et l'escouade en bas. Places en sixièmes de tour (décimales permises).
const PLACE_PREFEREE: Record<string, number> = { citadelle: 0, boussole: 0, drapeau: 0, maison: 1, caisse: 2, epees: 3.6, loupe: 4.5, longuevue: 5.4 };
const placePreferee = (p: string): number | undefined => (p.startsWith("t_age") ? 2.9 : PLACE_PREFEREE[p]);
/** Places de la roue : six au moins, davantage s'il y a plus de choix (C144 : sept choix se chevauchaient). */
function places(n: number): number[] {
  const N = Math.max(6, n);
  return Array.from({ length: N }, (_, k) => -Math.PI / 2 + (k * 2 * Math.PI) / N);
}

function placerAngles(choix: Choix[], sx: number, sy: number, R: number, rx: number, ry: number, rw: number, rh: number): number[] | null {
  const SIX = places(choix.length);
  const N = SIX.length;
  // une place est permise si le bouton reste dans l'écran utile (sous le bandeau, avant les jauges d'influence)
  const ok = SIX.map((a) => {
    const x = sx + Math.cos(a) * R, y = sy + Math.sin(a) * R;
    return x > rx + 40 && x < rx + rw - 120 && y > ry + 90 && y < ry + rh - 70;
  });
  if (ok.filter(Boolean).length < choix.length) return null;
  const pris = new Array(N).fill(false);
  const out: number[] = new Array(choix.length);
  // d'abord ceux qui ont une place préférée, puis les autres (bâtiment de case : en haut par défaut)
  const ordre = choix.map((c, i) => i).sort((i, j) => (placePreferee(choix[i].picto) === undefined ? 1 : 0) - (placePreferee(choix[j].picto) === undefined ? 1 : 0));
  for (const i of ordre) {
    // place préférée (en sixièmes de tour) ramenée à la plus proche des N places
    const pref = Math.round(((placePreferee(choix[i].picto) ?? 0) * N) / 6) % N;
    // la place libre et permise la plus proche de la préférée (à égalité, sens des aiguilles d'une montre)
    let best = -1;
    for (let e = 0; e < 2 * N; e++) {
      const d = e % 2 ? -Math.ceil(e / 2) : e / 2;
      const k = (((pref + d) % N) + N) % N;
      if (ok[k] && !pris[k]) { best = k; break; }
    }
    if (best < 0) return null;
    pris[best] = true;
    out[i] = SIX[best];
  }
  return out;
}

export interface Choix { picto: string; nom: string; /** Titre du ruban, quand le nom sous la pastille est plus court. */ titre?: string; /** D381 : points sous la pastille, pleins (ce qu'on a) puis vides (ce qu'on peut encore lever). */ points?: { a: number; n: number }; detail: string; duree: number; prix: Prix; valider(): void; sansDuree?: boolean; sous?: Choix[]; bloque?: string; /** Âge qu'il faut atteindre (cadenas et « Âge II » sur la roue). */ age?: number; /** Cadenas avec ce texte (ex. « Mission 3 ») : règle grisée par la prise en main. */ verrou?: string; /** Mot du bouton du ruban (« Construire » par défaut, « Lancer », « Envoyer »…). */ action?: string; /** Prix en remèdes : demandés, possédés (campagne 2). */ remedes?: { n: number; a: number }; /** D334 : ce geste ne se paie pas en ressources, on n'écrit pas « Gratuit » (« Brûler »). */ sansPrix?: boolean; /** Détail en lignes mises en forme (remplace detail). */ detailHtml?: string; /** Style du picto (« couleur » pour les âges). */ style?: string; /** Ce qu'apporte (flèche verte ↗) ou coûte chaque mois (flèche rouge ↘) le bâtiment (Thomas, 2026-12-19 10 h 17). */ fleches?: { picto: string; haut: boolean }[]; /** Cases revendiquées demandées et possédées (passage d'âge, C245). */ cases?: { n: number; a: number }; /** Prix majoré (case perdue à reprendre, C346) : affiché en orange. */ prixOrange?: boolean; /** C359 : pas encore débloqué par sa recherche : pastille en gris transparent. */ gris?: boolean; /** C379 : segment « Rechercher » (bordure bleue et marque du Domaine), placé avant « Construire ». */ recherche?: boolean; /** C441 : avancement (0 à 1) d'une recherche lancée, en anneau autour de la pastille ; null = pas lancée. */ progres?: () => number | null; /** C486 (Thomas, 2026-12-21 18 h 37 : « il me dit Gratuit ») : recherche mise en file, payée à son démarrage. */ prixPlusTard?: boolean; /** Annexion refusée : case non reliée à la citadelle (chaîne brisée et texte sous le bouton). */ isole?: boolean; /** D254 : œil rouge et ce texte sous le bouton (revendiquer réveille une bande voisine). */ reveil?: string; /** C116 : passage à l'âge suivant. */ passage?: boolean; /** D453 : la roue s'ouvre avec le ruban de ce choix déjà déplié. */ deplie?: boolean; /** D466 : ce que le chantier change, chiffré (remplace les flèches et le mot). */ gains?: Gain[] }

function dessin(p: string, d: number, alpha = 1, style?: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = Math.round(d * dpr);
  c.style.width = c.style.height = `${d}px`;
  const g = c.getContext("2d")!;
  const trace = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, d, d);
    // loupe un peu plus petite dans sa pastille (Thomas, 2026-12-18 22 h 46)
    picto(g, p, d / 2, d / 2, d * (p === "loupe" ? 0.28 : 0.34), alpha, style);
  };
  trace();
  if (style) quandPicto(p, style, trace);
  return c;
}


/** Cadenas de fer forgé (C141) : anse et corps, à la place de l'emoji. */
const CADENAS = `<svg viewBox="0 0 10 12"><path d="M2.6 5.2V3.6a2.4 2.4 0 0 1 4.8 0v1.6" fill="none" stroke="#c9b37a" stroke-width="1.4"/><rect x="1" y="5" width="8" height="6.4" rx="1.2" fill="#c9a24e" stroke="#5a4320" stroke-width=".8"/><circle cx="5" cy="7.6" r=".9" fill="#3a2a14"/><path d="M5 8.2v1.6" stroke="#3a2a14" stroke-width=".8"/></svg>`;

/** Petites pastilles de recherche (Domaine) et de construction (marteau) posées sur un choix de la roue. */
const PASTILLES_PETITES = ["i.dm", "i.mt"].join(",");

export class MenuCirculaire {
  private root = document.createElement("div");
  /** D466 : nom et état de la région, écrits au centre de la roue. */
  centre: (() => { titre: string; etat: string } | null) | null = null;
  private prixRuban: Prix | null = null;
  /** D466 : le prix du choix dont le ruban est ouvert, et la place que ce ruban prend à l'écran. */
  prixOuvert(): { prix: Prix; boite: DOMRect } | null {
    const f = this.ouvert && this.prixRuban ? this.root.querySelector(".fi.rb") : null;
    return f ? { prix: this.prixRuban!, boite: f.getBoundingClientRect() } : null;
  }
  ouvert = false;
  /** Appelé quand le menu se ferme (pour désélectionner la case). */
  quandFerme: () => void = () => {};

  constructor(private stocks: () => Record<Stock, number>) {
    // un doigt posé sur la roue : elle ne se refait pas sous lui (il validerait autre chose)
    addEventListener("pointerdown", (e) => { if (this.root?.contains(e.target as Node)) this.doigt = true; }, true);
    addEventListener("pointerup", () => { this.doigt = false; }, true);
    addEventListener("pointercancel", () => { this.doigt = false; }, true);
    const css = document.createElement("style");
    css.textContent = `
      .rad .fi.gris button,.rad .fi.gris .px{opacity:.4!important;filter:grayscale(1)}
      .rad{position:fixed;inset:0;z-index:15;display:none;font-family:Georgia,serif;color:#f2ecdc}
      .rad.on{display:block}
      .rad .cen{position:absolute;transform:translate(-50%,-50%);box-sizing:border-box;padding:12px 6px;border-radius:30px;text-align:center;font-size:12px;line-height:1.25;pointer-events:none;text-shadow:0 1px 2px #000;background:radial-gradient(closest-side,rgba(10,9,20,.9) 55%,rgba(10,9,20,0))}
      .rad .cen b{display:block;font-weight:normal;font-size:13px;color:#ffd678}
      .rad .gns{display:inline-flex;align-items:center;gap:10px}
      .rad .gns span{display:inline-flex;align-items:center;gap:3px}
      .rad .gns i{font-style:normal;opacity:.8}
      .rad .gns b{font-weight:600;font-size:14px}
      .rad .fi.serre .u,.rad .fi.serre .fl{display:none}
      .rad .gns svg{width:12px;height:10px}
      .rad .roue{position:absolute;box-sizing:border-box;border-radius:50%;pointer-events:none;border-style:solid;border-color:rgba(18,14,30,.42);box-shadow:0 0 0 1px rgba(255,214,120,.28),inset 0 0 0 1px rgba(255,214,120,.28),0 4px 18px rgba(0,0,0,.35);transform:translate(-50%,-50%) scale(.55) rotate(-40deg);opacity:0;transition:transform .32s cubic-bezier(.2,1.3,.4,1),opacity .25s}
      .rad .roue.arc{border:0;box-shadow:none;filter:drop-shadow(0 4px 10px rgba(0,0,0,.35))}
      .rad .roue.arc svg{display:block;overflow:visible}
      .rad .roue.on{transform:translate(-50%,-50%) scale(1) rotate(0);opacity:1}
      .rad .it{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px;background:none;border:0;padding:0;cursor:pointer;color:inherit;font:inherit;font-size:11px;text-shadow:0 1px 2px #000;opacity:0;transition:opacity .18s, transform .18s}
      .rad.on .it{opacity:1}
      .rad .it.rch canvas{background:radial-gradient(#26375e,#141c33);border-color:#7fb4ff;box-shadow:0 0 0 3px rgba(127,180,255,.22),0 2px 8px rgba(0,0,0,.5)}
      .rad .it.rch.sel canvas{border-color:#bcd7ff;box-shadow:0 0 0 3px rgba(127,180,255,.5)}
      .rad .it.rch i.dm{position:absolute;top:-4px;left:-6px;width:22px;height:22px;border-radius:50%;background:#1d2a48;border:1px solid #7fb4ff;display:flex;align-items:center;justify-content:center;color:#dce9ff}
      .rad .it.rch i.dm svg{width:14px;height:14px}
      .rad .it.cst i.mt{position:absolute;top:-4px;right:-6px;width:22px;height:22px;border-radius:50%;background:#3a2e18;border:1px solid #ffd678;display:flex;align-items:center;justify-content:center;color:#ffe7ad}
      .rad .it.cst i.mt svg{width:14px;height:14px}
      .rad .it.gris i.dm,.rad .it.gris i.mt{filter:grayscale(1) brightness(.85);opacity:.45}
      .rad .it i.dm.voile,.rad .it i.mt.voile{opacity:.22;transition:opacity .2s}
      .rad .rbt .l1 i.gn{display:inline-flex;align-items:center;gap:4px;font-style:normal;font-size:11px;letter-spacing:.08em;text-transform:uppercase;padding:2px 7px 2px 5px;border-radius:9px}
      .rad .rbt .l1 i.gn svg{width:12px;height:12px}
      .rad .rbt .l1 i.gn.r{color:#cfe0ff;background:rgba(40,62,110,.7);border:1px solid #7fb4ff}
      .rad .rbt .l1 i.gn.c{color:#ffe7ad;background:rgba(70,54,24,.7);border:1px solid #ffd678}
      .rad .it.rch span{color:#cfe0ff}
      .rad .it .an{position:absolute;left:50%;border-radius:50%;pointer-events:none;transform:translateX(-50%);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));filter:drop-shadow(0 0 3px rgba(127,180,255,.8))}
      .rad .it.gris canvas{filter:grayscale(1) brightness(.85);opacity:.45}
      .rad .fi .rev{flex-basis:100%;display:flex;align-items:center;justify-content:center;gap:6px;margin-top:4px;padding:2px 10px;border-radius:10px;background:rgba(48,14,14,.85);border:1px solid rgba(230,80,70,.9);color:#ffd6cf;font-size:12px}
      .rad .fi .iso{flex-basis:100%;display:flex;align-items:center;justify-content:center;gap:6px;margin-top:4px;padding:2px 10px;border-radius:10px;background:rgba(28,36,50,.82);border:1px solid rgba(150,175,205,.9);color:#dce6f2;font-size:12px;opacity:1!important;filter:none!important}
      .rad .it.neuf canvas{animation:radneuf 1.4s ease-out 2}
      @keyframes radneuf{0%{box-shadow:0 0 0 0 rgba(255,214,120,.95)}70%{box-shadow:0 0 0 14px rgba(255,214,120,0)}100%{box-shadow:0 0 0 0 rgba(255,214,120,0)}}
      .rad .it.verr canvas{filter:grayscale(.8) brightness(.7);border-color:rgba(200,190,170,.35)}
      .rad .it em{position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:3px;white-space:nowrap;font-style:normal;font-size:10px;line-height:14px;padding:1px 6px 1px 4px;border-radius:8px;background:linear-gradient(#4a4540,#2c2824);color:#f2dca4;border:1px solid rgba(214,190,140,.55);box-shadow:0 1px 3px rgba(0,0,0,.6)}
      .rad .it em svg{width:10px;height:12px;flex:none}
      .rad .it em.pts{gap:4px;padding:3px 6px}
      .rad .it em.pts i{width:8px;height:8px;border-radius:50%;box-sizing:border-box;border:1.5px solid #ffd678;background:rgba(14,12,24,.9)}
      .rad .it em.pts i.on{background:#ffd678}
      .rad .it canvas{border-radius:50%;background:rgba(14,12,24,.86);border:2px solid rgba(255,214,120,.55);box-shadow:0 2px 8px rgba(0,0,0,.5)}
      .rad .it.sel canvas{border-color:#ffd678;box-shadow:0 0 0 3px rgba(255,214,120,.45)}
      .rad .fi{position:absolute;width:210px;box-sizing:border-box;background:rgba(14,12,24,.94);border:1px solid rgba(255,214,120,.45);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;font-size:13px}
      .rad .fi h3{margin:0;font-weight:normal;font-size:16px}
      .rad .fi small{opacity:.7}
  .rad .fi small.dh{opacity:1;display:flex;flex-direction:column;gap:3px;margin:4px 0 2px;font-size:13px;line-height:1.3;color:#d8cfbd}
  .rad .fi small.dh .ie{display:block}
  .rad .fi small.dh em{opacity:.7}
  .rad .fi small.dh b{font-weight:600}
  .rad .fi small.dh .bien{color:#8fd16a}
  .rad .fi small.dh .mal{color:#f08a74}
  .rad .fi small.dh .ie.mal b{color:#f08a74}
      .rad .px{display:flex;flex-wrap:wrap;gap:4px 10px;justify-content:center}
      .rad .fi{position:absolute}
      .rad .fi>button.x.x{position:absolute;top:2px;right:4px;width:22px;height:22px;min-width:0;padding:0;border:none;background:none;color:#f2ecdc;opacity:.7;font-size:18px;line-height:20px;cursor:pointer;pointer-events:auto}
      .rad .fi>button.x.x:hover{opacity:1}
      .rad .px span.pp{display:inline-flex;align-items:center;gap:3px;font-weight:bold}
      .rad .px span.pp b{font-weight:bold}
      .rad .px span.pp.cher{color:#ff9a3c}
      .rad .px span.non{color:#8a8494;filter:grayscale(1);opacity:.55}
      .rad .fi button{font:inherit;color:inherit;background:rgba(255,214,120,.2);border:1px solid #ffd678;border-radius:6px;padding:6px 16px;cursor:pointer}
      .rad .fi button:disabled{opacity:.4;cursor:default;border-color:#777;background:none}
      .rad .fi.court{width:auto;min-width:128px;padding:0;gap:0;transform:translate(-50%,-100%);background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);border-radius:8px;overflow:visible;box-shadow:0 2px 8px rgba(0,0,0,.5)}
      .rad .fi.court>button.x.x{top:-12px;right:-12px;width:24px;height:24px;border-radius:50%!important;padding:0!important;background:#1c1830;border:1px solid rgba(255,214,120,.55);opacity:1;font-size:14px;line-height:22px;box-shadow:0 1px 4px rgba(0,0,0,.5)}
      .rad .fi.court button{width:100%;border-radius:7px 7px 0 0!important;background:none;border:0;border-radius:0;padding:8px 18px 4px;font-size:15px;letter-spacing:.04em;color:#f2ecdc}
      .rad .fi.court button:hover:not(:disabled){background:rgba(255,214,120,.14)}
      .rad .fi.court button:disabled{background:none;opacity:.45}
      .rad .fi.court .px{padding:0 12px 7px;font-size:12px;opacity:.75}
      .rad .fi.court.libre::after{display:none}
      .rad .fi.rb{position:absolute;width:auto;padding:0;background:none;border:0;border-radius:0;box-shadow:none;display:block;z-index:1;animation:rbD .15s ease-out both}
      .rad .fi.rb.g{animation-name:rbG}
      @keyframes rbD{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
      @keyframes rbG{from{clip-path:inset(0 0 0 100%)}to{clip-path:inset(0 0 0 0)}}
      .rad .rbc{height:100%;box-sizing:border-box;display:flex;align-items:center;gap:14px;white-space:nowrap;background:rgba(18,14,30,.62);border:1px solid rgba(255,214,120,.32);border-left:0;clip-path:polygon(0 0,100% 0,calc(100% - 10px) 50%,100% 100%,0 100%)}
      .rad .fi.rb.g .rbc{flex-direction:row-reverse;border-left:1px solid rgba(255,214,120,.32);border-right:0;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,10px 50%)}
      .rad .fi.rb.g .rbt{text-align:right;align-items:flex-end}
      .rad .rbt{display:flex;flex-direction:column;gap:2px}
      .rad .rbt .l1{display:flex;align-items:center;gap:10px}
      .rad .fi.rb.g .rbt .l1{flex-direction:row-reverse}
      .rad .rbt .l1 b{font-weight:normal;font-variant:small-caps;letter-spacing:.04em;font-size:15.5px;color:#ffd678}
      .rad .rbt .l1 .px{display:flex!important;flex-direction:row!important;flex-wrap:nowrap;align-items:center;gap:8px;font-size:13px;margin:0;padding:0}
      .rad .rbt .l1 .px .pp{display:inline-flex;align-items:center;gap:2px}
      .rad .rbt .l1 .px canvas{width:15px!important;height:15px!important}
      .rad .rbt .l2{font-size:12px;opacity:.85;display:flex;align-items:center;gap:8px}
      .rad .rbt .l2 svg{width:10px;height:12px}
      .rad .rbt .l2.non{color:#ff9a80;opacity:1;gap:4px}
      .rad .rbt .l2 .mq{display:inline-flex;align-items:center;gap:1px;margin-left:4px;font-weight:600}
      .rad .rbt .l2 .fl{display:inline-flex;align-items:center;gap:0;margin:0 -2px 0 -4px}
      .rad .rbt .l2 .fl svg{width:10px;height:13px;margin-left:-5px}
      .rad .fi.rb .pil{height:30px;border-radius:15px;padding:0 16px;font:15px Georgia,serif;background:rgba(255,214,120,.16);border:1px solid #ffd678;color:#ffe7ad;cursor:pointer}
      /* C379 : le bouton du ruban prend la couleur de son côté (bleu pour une recherche) */
      .rad .fi.rb.rq .pil{background:rgba(127,180,255,.18);border-color:#7fb4ff;color:#dce9ff}
      .rad .fi.rb .pil:disabled{background:none;border-color:rgba(200,190,170,.3);color:rgba(242,236,220,.45);cursor:default;opacity:1}
      .rad .it.sel{z-index:2}
      .rad .it.ndr>span,.rad .it.nga>span{position:absolute;top:50%;transform:translateY(-50%);white-space:nowrap}
      .rad .it.ndr>span{left:calc(100% + 5px);text-align:left}
      .rad .it.nga>span{right:calc(100% + 5px);text-align:right}
      /* D88: side label hidden while its ribbon is open */
      .rad .it.sel.ndr>span,.rad .it.sel.nga>span{visibility:hidden}
      .rad .it.dessous{opacity:.22;transition:opacity .15s}
      .rad .fi.court::after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:rgba(255,214,120,.45)}`;
    document.head.appendChild(css);
    this.root.className = "rad";
    this.root.addEventListener("pointerdown", (e) => {
      if (e.target !== this.root) return;
      this.fermer();
      // le toucher qui ferme le menu peut aussi choisir une escouade sous le doigt (Thomas, 2026-12-17)
      this.surFond?.(e.clientX, e.clientY);
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.ouvert) this.fermer();
    });
    document.body.appendChild(this.root);
  }

  /** Ouvre le menu autour du point (sx, sy) ; le cadre (rx, ry, rw, rh) sert à choisir le côté. */
  /** Roue en direct : de quoi refaire les choix de la case ouverte (posé par le jeu), et leur dernière empreinte. */
  source: (() => Choix[]) | null = null;
  private signature = "";
  private derniere: { sx: number; sy: number; rx: number; ry: number; rw: number; rh: number } | null = null;
  private doigt = false;
  private static empreinte(ch: Choix[]): string {
    return ch.map((c) => [c.picto, c.nom, c.gris ? 1 : 0, c.verrou ?? "", c.age ?? 0, c.bloque ?? "", c.recherche ? 1 : 0, c.cases ? `${c.cases.a}/${c.cases.n}` : "", c.action ?? "", c.progres ? (c.progres() === null ? 0 : 1) : ""].join("~")).join("|");
  }
  /**
   * Refait la roue sur place si ses choix ont changé (recherche finie, âge atteint, ressources, cases) ; jamais pendant
   * qu'un doigt est posé ou qu'un sous-menu ou un ruban est ouvert. Les pastilles qui viennent de s'ouvrir brillent.
   */
  maj(): void {
    if (!this.ouvert || !this.source || !this.derniere || this.doigt) return;
    if (this.root.querySelector(".fi, .roue.deux")) return;
    const ch = this.source();
    const sig = MenuCirculaire.empreinte(ch);
    if (sig === this.signature) return;
    if (!ch.length) return this.fermer();
    const avant = new Map<string, boolean>();
    this.root.querySelectorAll<HTMLButtonElement>(".it:not(.sous)").forEach((b) => avant.set(`${b.dataset.picto}|${b.querySelector("span")?.textContent}`, b.classList.contains("gris") || b.classList.contains("verr")));
    const d = this.derniere;
    this.ouvrir(d.sx, d.sy, ch, d.rx, d.ry, d.rw, d.rh, true);
    this.root.querySelectorAll<HTMLButtonElement>(".it:not(.sous)").forEach((b) => {
      const k = `${b.dataset.picto}|${b.querySelector("span")?.textContent}`;
      const ferme = b.classList.contains("gris") || b.classList.contains("verr");
      if (avant.size && !ferme && avant.get(k) !== false) b.classList.add("neuf");
    });
  }

  /**
   * D259 (Thomas, 2026-12-28 17 h 41 : « on n'a pas les cercles, les pastilles des différents bâtiments qui sont centrés
   * sur leur orbite ») : le bouton entier (pastille + nom dessous) était centré sur l'orbite, donc la pastille montait
   * de la moitié de la hauteur du nom. On descend le bouton pour que le centre de la pastille tombe sur l'orbite.
   */
  static centrerSurOrbite(b: HTMLElement): void {
    const p = b.querySelector("canvas");
    if (!p || !b.offsetHeight) return;
    const ecart = p.offsetTop + p.offsetHeight / 2 - b.offsetHeight / 2;
    if (Math.abs(ecart) >= 1) b.style.top = `${parseFloat(b.style.top) - ecart}px`;
  }

  /** D259 : rend à moitié transparente chaque petite pastille (i.dm, i.mt) posée sur un mot de la roue. */
  static voilerPastilles(racine: HTMLElement): void {
    const mots: DOMRect[] = [];
    const parcours = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
    for (let n = parcours.nextNode(); n; n = parcours.nextNode()) {
      if (!n.textContent?.trim() || n.parentElement?.closest(PASTILLES_PETITES)) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const q of Array.from(r.getClientRects())) if (q.width > 0 && q.height > 0) mots.push(q);
    }
    for (const t of Array.from(racine.querySelectorAll("text"))) {
      const q = t.getBoundingClientRect();
      if (q.width > 0) mots.push(q);
    }
    for (const m of Array.from(racine.querySelectorAll<HTMLElement>(PASTILLES_PETITES))) {
      const q = m.getBoundingClientRect();
      const touche = mots.some((w) => q.left < w.right - 1 && q.right > w.left + 1 && q.top < w.bottom - 1 && q.bottom > w.top + 1);
      m.classList.toggle("voile", touche);
    }
  }

  /** D423 : rayon occupé par la roue, noms des pastilles compris. */
  private rayonVu = 0;
  /**
   * D423 (Thomas, 2026-12-31 22 h 42 : « Collision texte roue de construction stockage sur mobile ») : vrai si un
   * cercle de la carte (jauge d'un chantier voisin) passe sous la roue ou sous un de ses noms.
   */
  couvre(x: number, y: number, r: number): boolean {
    const d = this.derniere;
    return this.ouvert && !!d && Math.hypot(x - d.sx, y - d.sy) < this.rayonVu + r;
  }

  ouvrir(sx: number, sy: number, choix: Choix[], rx: number, ry: number, rw: number, rh: number, surPlace = false): void {
    this.root.innerHTML = "";
    this.derniere = { sx, sy, rx, ry, rw, rh };
    if (this.source) this.signature = MenuCirculaire.empreinte(choix);
    if (!choix.length) return this.fermer();
    // côté franc où il y a le plus de place : au-dessus (sous le bandeau), en dessous, à droite (avant les factions) ou à gauche
    const place: [number, number][] = [
      [-Math.PI / 2, (sy - ry - 90) * 1.15],
      [Math.PI / 2, (ry + rh - sy) * 1.15],
      [0, rx + rw - 120 - sx],
      [Math.PI, sx - rx],
    ];
    const dir = place.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    // téléphone (Thomas, 2026-12-17 22 h 12 : « contre-intuitives sur mobile ») : la case vient d'abord au centre de
    // l'écran, puis la roue s'ouvre un peu plus petite pour tenir en entier, chaque bouton à sa place préférée
    const k = modeTelephone() ? Math.max(0.75, Math.min(1, rh / 490)) : 1;
    // au-delà de six choix, le cercle s'élargit pour que pastilles et noms ne se touchent pas (C144)
    let R = Math.round(Math.max(84, 86 / (2 * Math.sin(Math.PI / Math.max(6, choix.length)))) * k);
    // V2 de la roue partagée : chaque moitié garde la place de ses pastilles et de leurs noms
    if (choix.some((c) => c.recherche)) R = Math.max(R, Math.round(112 * k));
    const pas = Math.min(0.95, (2 * Math.PI) / Math.max(6, choix.length));
    this.rayonVu = R + Math.round(33 * k) + 14;
    const items: HTMLButtonElement[] = [];
    // roue de sélection translucide qui s'ouvre sous les choix (Thomas, 2026-12-16)
    const roue = (rayon: number, epais: number) => {
      const o = document.createElement("div");
      o.className = "roue";
      const d = 2 * (rayon + epais / 2);
      o.style.cssText = `left:${sx}px;top:${sy}px;width:${d}px;height:${d}px;border-width:${epais}px`;
      this.root.prepend(o);          // sous tous les choix
      requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add("on")));
      return o;
    };
    // C379 (Thomas, 2026-12-20 16 h 18) : un quart du premier cercle, en haut et coupé aux deux bouts, est réservé aux
    // recherches ; les constructions occupent le reste du cercle
    const nR = choix.filter((c) => c.recherche).length;
    const fendue = nR > 0;
    this.fendue = fendue;
    let angles: number[];
    if (nR) {
      // V2 (Thomas, 2026-12-20 16 h 33) : le cercle coupé en deux à la verticale, bords de coupe parallèles ;
      // à gauche en bleu les recherches, à droite en doré les constructions
      const ep = Math.round(66 * k), ri = R - ep / 2, re = R + ep / 2, g = 8, c0 = re + 2;
      const yo = Math.sqrt(re * re - (g / 2) ** 2), yi = Math.sqrt(ri * ri - (g / 2) ** 2);
      const moitie = (sg: number) => {
        const x = (c0 + sg * g / 2).toFixed(1);
        // sg = 1 : droite (arc extérieur du haut vers le bas en passant par la droite) ; sg = -1 : gauche
        const sw = sg > 0 ? 1 : 0;
        return `M${x} ${(c0 - yo).toFixed(1)} A${re} ${re} 0 0 ${sw} ${x} ${(c0 + yo).toFixed(1)} L${x} ${(c0 + yi).toFixed(1)} A${ri} ${ri} 0 0 ${1 - sw} ${x} ${(c0 - yi).toFixed(1)} Z`;
      };
      // C390 (Thomas, 2026-12-20 18 h 24) : « Recherche » et « Construction » épousent le haut du cercle, de chaque côté
      const etiquettes = () => {
        const rt = re + 7, fs = Math.max(11, Math.round(12.5 * k));
        const pt = (deg: number) => { const t = (deg * Math.PI) / 180; return `${(c0 + rt * Math.cos(t)).toFixed(1)} ${(c0 + rt * Math.sin(t)).toFixed(1)}`; };
        const arc = (id: string, d0: number, d1: number) => `<path id="${id}" d="M${pt(d0)} A${rt} ${rt} 0 0 1 ${pt(d1)}" fill="none"/>`;
        const txt = (id: string, mot: string, coul: string) => `<text font-size="${fs}" font-weight="700" letter-spacing="1" fill="${coul}" style="paint-order:stroke" stroke="rgba(10,8,20,.85)" stroke-width="3"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${mot.toUpperCase()}</textPath></text>`;
        return `<defs>${arc("rdR", -150, -94)}${arc("rdC", -86, -30)}</defs>${txt("rdR", tr("Recherche"), "#9cc6ff")}${txt("rdC", tr("Construction"), "#f0cf7a")}`;
      };
      const o = document.createElement("div");
      o.className = "roue arc";
      const tz = 2 * c0;
      o.style.cssText = `left:${sx}px;top:${sy}px;width:${tz}px;height:${tz}px`;
      o.innerHTML = `<svg width="${tz}" height="${tz}" viewBox="0 0 ${tz} ${tz}"><path d="${moitie(1)}" fill="rgba(18,14,30,.42)" stroke="rgba(255,214,120,.55)" stroke-width="1.2"/><path d="${moitie(-1)}" fill="rgba(28,44,82,.6)" stroke="rgba(127,180,255,.85)" stroke-width="1.4"/>${etiquettes()}</svg>`;
      this.root.prepend(o);
      requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add("on")));
      const nB = choix.length - nR;
      const pasR = Math.min(0.8, (Math.PI - 0.7) / Math.max(1, nR - 1));
      const pasB = Math.min(0.8, (Math.PI - 0.7) / Math.max(1, nB - 1));
      let iR = 0, iB = 0;
      angles = choix.map((c) => c.recherche ? Math.PI - (iR++ - (nR - 1) / 2) * pasR : (iB++ - (nB - 1) / 2) * pasB);
    } else {
      roue(R, Math.round(66 * k));
      angles = placerAngles(choix, sx, sy, R, rx, ry, rw, rh) ?? choix.map((_, i) => dir + (i - (choix.length - 1) / 2) * pas);
    }
    choix.forEach((c, i) => {
      const a = angles[i];
      const b = document.createElement("button");
      b.className = "it";
      b.dataset.picto = c.picto;
      b.style.left = `${sx + Math.cos(a) * R}px`;
      b.style.top = `${sy + Math.sin(a) * R}px`;
      const n = document.createElement("span");
      n.textContent = c.nom;
      // Stockage et Maisons : pastilles peintes en couleur (Thomas, 2026-12-18 : s2 et m1)
      b.append(dessin(c.picto, Math.round((c.picto === "loupe" ? 44 : 50) * Math.max(0.88, k)), 1, c.style ?? "couleur" /* C274 (Thomas, 2026-12-19 16 h 32) : pictos en couleur dans la roue */), n);
      // C359 (Thomas, 2026-12-20 10 h 38) : bâtiment pas encore débloqué par sa recherche : gris transparent
      if (c.gris) b.classList.add("gris");
      if (fendue && !c.recherche) {
        // C379 V2 (Thomas, 2026-12-20 16 h 39) : côté construction, un petit marteau, pendant du Domaine côté recherche
        b.classList.add("cst");
        const m = document.createElement("i");
        m.className = "mt";
        m.innerHTML = SVG_MARTEAU;
        b.append(m);
      }
      if (c.recherche) {
        // C379 : la pastille de recherche = l'arborescence du Domaine en grand ; le titre dit quoi (Scierie II, Brasero)
        b.classList.add("rch");
        const m = document.createElement("i");
        m.className = "dm";
        m.innerHTML = SVG.arbre;
        b.append(m);
        // C441 (Thomas, 2026-12-21 10 h 14) : recherche lancée : un anneau bleu se remplit autour de la pastille
        if (c.progres) {
          const d = Math.round((c.picto === "loupe" ? 44 : 50) * Math.max(0.88, k)) + 4 + 10;
          const an = document.createElement("b");
          an.className = "an";
          Object.assign(an.style, { width: `${d}px`, height: `${d}px`, top: "-5px" });
          b.append(an);
          const maj = () => {
            if (!an.isConnected) return;
            const p = c.progres!();
            an.style.display = p === null ? "none" : "";
            const deg = Math.max(0, Math.min(1, p ?? 0)) * 360;
            an.style.background = `conic-gradient(#9cc6ff ${deg}deg, rgba(127,180,255,.18) ${deg}deg)`;
            requestAnimationFrame(maj);
          };
          requestAnimationFrame(maj);
        }
      }
      if (c.cases && !c.age && !c.verrou) {
        // C245 : pastille grisée, cadenas + case revendiquée + « 1/3 » posés dessus
        b.classList.add("verr");
        const g = document.createElement("em");
        g.innerHTML = CADENAS;
        g.append(dessin("revendiquee", 14, 1, "couleur"), `${c.cases.a}/${c.cases.n}`);
        g.style.top = `${Math.round(50 * Math.max(0.88, k)) - 16}px`;
        b.append(g);
      }
      if (c.age || c.verrou) {
        b.classList.add("verr");
        const g = document.createElement("em");
        g.innerHTML = `${CADENAS}${c.verrou ?? `${tr("Âge")} ${["", "I", "II", "III", "IV", "V"][c.age ?? 0]}`}`;
        // posé sur le bas de la pastille, pas en dessous (Thomas, 2026-12-18, C141)
        g.style.top = `${Math.round(50 * Math.max(0.88, k)) - 16}px`;
        b.append(g);
      }
      if (c.points && !c.age && !c.verrou) {
        // D381 (Thomas, 2026-12-31) : combien d'escouades on a, et combien on peut en avoir, sans chiffres à déchiffrer
        const g = document.createElement("em");
        g.className = "pts";
        for (let q = 0; q < c.points.n; q++) g.append(Object.assign(document.createElement("i"), { className: q < c.points.a ? "on" : "" }));
        g.style.top = `${Math.round(50 * Math.max(0.88, k)) - 11}px`;
        b.append(g);
      }
      b.onclick = () => {
        // retoucher un choix déjà ouvert le referme (deuxième roue ou bulle ; Thomas, 2026-12-16)
        const ouvert = b.classList.contains("sel");
        this.root.querySelectorAll(".it.sous, .fi, .roue.deux").forEach((x) => x.remove());
        items.forEach((x) => { x.classList.toggle("sel", !ouvert && x === b); x.classList.remove("dessous"); });
        this.rayonVu = R + Math.round(33 * k) + 14;
        if (ouvert) return;
        if (c.sous) {
          // deuxième cercle (Thomas, 2026-12-16 : « au clic, ça ouvre une deuxième rangée de bâtiments ») : les dépôts
          const R2 = R + Math.round(78 * k);
          this.rayonVu = R2 + Math.round(29 * k) + 14;
          const pas2 = Math.min(0.5, 2.4 / Math.max(1, c.sous.length));
          // C120 : un tronçon d'anneau sous les seuls choix, pas un cercle entier qui recouvre la carte
          // C213 (Thomas, 2026-12-19 11 h 03) : le tronçon a le même liseré doré que la roue, bords droits compris
          const ep2 = Math.round(58 * k);
          // D50 : l'anneau tourne au plus court pour que chaque dépôt reste au-dessus de la barre d'objectif et sous le bandeau
          const dans = (t: number) => c.sous!.every((_, j) => {
            const y = sy + Math.sin(t + (j - (c.sous!.length - 1) / 2) * pas2) * R2;
            return y > ry + 70 && y < ry + rh - 62;
          });
          let ac = a;
          for (let e = 1; e <= 24 && !dans(ac); e++) {
            const d = Math.ceil(e / 2) * 0.05 * (e % 2 ? -1 : 1);
            if (dans(a + d)) { ac = a + d; break; }
          }
          const demi = ((c.sous.length - 1) / 2) * pas2 + 0.42;
          const ri = R2 - ep2 / 2, re = R2 + ep2 / 2, a0 = ac - demi, a1 = ac + demi, gr = demi * 2 > Math.PI ? 1 : 0;
          const P = (r: number, t: number) => `${(re + 2 + Math.cos(t) * r).toFixed(1)} ${(re + 2 + Math.sin(t) * r).toFixed(1)}`;
          const dd = `M${P(re, a0)} A${re} ${re} 0 ${gr} 1 ${P(re, a1)} L${P(ri, a1)} A${ri} ${ri} 0 ${gr} 0 ${P(ri, a0)} Z`;
          const o2 = document.createElement("div");
          o2.className = "roue deux arc";
          const tz = 2 * (re + 2);
          o2.style.cssText = `left:${sx}px;top:${sy}px;width:${tz}px;height:${tz}px`;
          o2.innerHTML = `<svg width="${tz}" height="${tz}" viewBox="0 0 ${tz} ${tz}"><path d="${dd}" fill="rgba(18,14,30,.42)" stroke="rgba(255,214,120,.55)" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
          this.root.prepend(o2);
          requestAnimationFrame(() => requestAnimationFrame(() => o2.classList.add("on")));
          const sousItems: HTMLButtonElement[] = [];
          c.sous.forEach((s, j) => {
            // j (et non k, l'échelle) : l'indice écrasait l'échelle et grossissait les pictos (C119)
            const a2 = ac + (j - (c.sous!.length - 1) / 2) * pas2;
            const b2 = document.createElement("button");
            b2.className = "it sous";
            // D50 (Thomas, 2026-12-24 : « collision » sur la Réserve de nourriture, téléphone) : sur les côtés de l'anneau,
            // le nom passe à l'extérieur de la pastille au lieu d'en dessous, pour ne plus toucher le nom du choix parent
            const cx2 = Math.cos(a2);
            // D80 (Thomas, 2026-12-24 16 h 44 : « Taxe d'urgence » avait son nom sous la pastille) : toujours sur le côté,
            // du côté extérieur de l'anneau, même en haut ou en bas
            // D146 (Thomas, 2026-12-26 : « Collision taxe », redite de D80) : près du haut ou du bas de l'anneau, le côté
            // extérieur peut tomber sur la pastille voisine ; on prend le côté où le nom ne touche aucune pastille voisine
            const cote = (() => {
              const d0 = cx2 >= 0 ? 1 : -1;
              const r = Math.round(44 * Math.max(0.88, k)) / 2 + 4;
              const larg = s.nom.length * 7.2 + 8, haut = 16;
              const px = Math.cos(a2) * R2, py = Math.sin(a2) * R2;
              const touche = (d: number) => c.sous!.some((_, i) => {
                if (i === j) return false;
                const ai = ac + (i - (c.sous!.length - 1) / 2) * pas2;
                const qx = Math.cos(ai) * R2, qy = Math.sin(ai) * R2;
                const x0 = d > 0 ? px + r : px - r - larg, x1 = x0 + larg, y0 = py - haut / 2, y1 = py + haut / 2;
                const nx = Math.max(x0, Math.min(qx, x1)), ny = Math.max(y0, Math.min(qy, y1));
                return Math.hypot(qx - nx, qy - ny) < r + 2;
              });
              return touche(d0) && !touche(-d0) ? -d0 : d0;
            })();
            b2.classList.add(cote > 0 ? "ndr" : "nga");
            b2.dataset.picto = s.picto;   // C212 : la Réserve de nourriture peut gigoter
            b2.dataset.de = c.picto;   // et pas la nourriture de Prospecter ou de l'Éclaireur (guide de l'objectif)
            b2.style.left = `${sx + Math.cos(a2) * R2}px`;
            b2.style.top = `${sy + Math.sin(a2) * R2}px`;
            const n2 = document.createElement("span");
            n2.textContent = s.nom;
            b2.append(dessin(s.picto, Math.round(44 * Math.max(0.88, k)), 1, s.style ?? "couleur"), n2);
            if (s.age || s.verrou) {
              b2.classList.add("verr");
              const g = document.createElement("em");
              g.innerHTML = `${CADENAS}${s.verrou ?? `${tr("Âge")} ${["", "I", "II", "III", "IV", "V"][s.age ?? 0]}`}`;
              g.style.top = `${Math.round(44 * Math.max(0.88, k)) - 16}px`;
              b2.append(g);
            }
            b2.onclick = () => {
              const ouvert2 = b2.classList.contains("sel");
              this.root.querySelectorAll(".fi").forEach((x) => x.remove());
              sousItems.forEach((x) => { x.classList.toggle("sel", !ouvert2 && x === b2); x.classList.remove("dessous"); });
              if (ouvert2) return;
              this.ruban(s, b2, sx, sy);
            };
            sousItems.push(b2);
            this.root.appendChild(b2);
            MenuCirculaire.centrerSurOrbite(b2);
          });
          return;
        }
        this.ruban(c, b, sx, sy);
      };
      items.push(b);
      this.root.appendChild(b);
    });
    this.ecrireCentre(sx, sy, R - Math.round(33 * k));
    this.ouvert = true;
    // D259 (Thomas, 2026-12-28 17 h 37 : « Essaie de ne rendre transparente que celle qui serait en collision ») :
    // une pastille de recherche ou de construction qui couvre un mot (titre de la moitié, nom d'un choix) s'efface à moitié
    const racine = this.root;
    setTimeout(() => MenuCirculaire.voilerPastilles(racine), 380);
    if (surPlace) {
      this.root.querySelectorAll(".roue").forEach((x) => x.classList.add("on"));
      items.forEach((x) => MenuCirculaire.centrerSurOrbite(x));
      return;
    }
    this.root.classList.remove("on");
    void this.root.offsetWidth;
    this.root.classList.add("on");
    // la roue est affichée : les tailles se lisent, chaque pastille se pose sur son orbite
    items.forEach((x) => MenuCirculaire.centrerSurOrbite(x));
    const deplie = choix.findIndex((c) => c.deplie);
    if (deplie >= 0) {
      items[deplie].click();
      // le même toucher finit en « clic » sur ce qui vient d'apparaître sous le doigt : il ne doit rien choisir d'autre
      const avaler = (e: Event): void => { e.stopPropagation(); e.preventDefault(); };
      this.root.addEventListener("click", avaler, true);
      setTimeout(() => this.root.removeEventListener("click", avaler, true), 350);
    } else if (choix.length === 1) items[0].click();
  }

  /**
   * Proposition simple, sans menu circulaire (Thomas, 2026-12-16) : pour explorer une case inconnue ou revendiquer
   * une case voisine. Une bulle au-dessus de la case : le bouton, puis le prix.
   */
  proposer(sx: number, sy: number, c: Choix, cadre?: { x: number; y: number; w: number; h: number }): void {
    this.root.innerHTML = "";
    const f = document.createElement("div");
    f.className = "fi court";
    const croix = document.createElement("button");
    croix.className = "x";
    croix.textContent = "×";
    croix.title = tr("Fermer");
    croix.onclick = (ev) => {
      ev.stopPropagation();
      this.fermer();
    };
    f.append(croix);
    const px = this.prix(c);
    const b = document.createElement("button");
    b.textContent = c.nom;
    b.disabled = !px.ok || !!c.bloque;
    marquerBouton(b, c.prix, !!c.bloque);
    b.onclick = () => {
      c.valider();
      this.fermer();
    };
    f.append(b, px.el);
    // bloqué (ex. une seule exploration à la fois) : titre et prix grisés, sans phrase (Thomas, 2026-12-16)
    if (c.bloque) {
      f.classList.add("gris");
      f.title = c.bloque;
    }
    // annexer derrière un fleuve (Thomas, 2026-12-22 10 h 28) : la chaîne brisée des cases isolées et « Non reliée à la citadelle »
    if (c.isole && c.bloque) {
      const e = document.createElement("div");
      e.className = "iso";
      e.innerHTML = `<svg viewBox="0 0 24 12" width="24" height="12"><path d="M8.6 3.6 A4.2 2.7 -28 1 0 9 8.2" fill="none" stroke="#bed2e6" stroke-width="1.7" stroke-linecap="round"/><path d="M15.4 8.4 A4.2 2.7 -28 1 0 15 3.8" fill="none" stroke="#bed2e6" stroke-width="1.7" stroke-linecap="round"/><path d="M11.2 2.2 L12.6 4.2 M12.8 9.8 L11.4 7.8" stroke="#ff9a7a" stroke-width="1.2" stroke-linecap="round"/></svg>`;
      e.append(c.bloque);
      f.append(e);
    }
    // D254 (Thomas, 2026-12-28) : revendiquer à côté d'une bande la réveille ; on le dit avant de confirmer
    if (c.reveil && !c.bloque) {
      const e = document.createElement("div");
      e.className = "rev";
      e.innerHTML = `<svg viewBox="0 0 20 12" width="20" height="12"><path d="M1,6Q10,-2,19,6Q10,14,1,6Z" fill="#2a0606" stroke="#ff5a46" stroke-width="1.4"/><circle cx="10" cy="6" r="2.6" fill="#ff3a2a"/></svg>`;
      e.append(c.reveil);
      f.append(e);
    }
    f.style.left = `${sx}px`;
    f.style.top = `${sy - 26}px`;
    this.root.appendChild(f);
    this.ouvert = true;
    this.root.classList.add("on");
    this.caser(f, sx, sy, cadre);
  }

  /**
   * Garde la bulle dans le cadre de la carte et hors des widgets (Thomas, 2026-12-16) : au-dessus de la case si la
   * place est libre, sinon en dessous, puis décalée sur le côté.
   */
  private caser(f: HTMLElement, sx: number, sy: number, cadre?: { x: number; y: number; w: number; h: number }): void {
    const vw = window.innerWidth, vh = window.innerHeight;
    const c = cadre ?? { x: 0, y: 0, w: vw, h: vh };
    const obs = Array.from(document.querySelectorAll<HTMLElement>(".bdo .wid, .bdc, .fac, .res"))
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0);
    const r0 = f.getBoundingClientRect();
    const w = r0.width, h = r0.height, m = 6;
    const gene = (x: number, y: number) => obs.filter((o) => x < o.right + m && x + w > o.left - m && y < o.bottom + m && y + h > o.top - m);
    const dedans = (x: number, y: number) => x >= c.x + m && y >= c.y + m && x + w <= c.x + c.w - m && y + h <= c.y + c.h - m;
    const cand: [number, number][] = [];
    for (const y of [sy - 26 - h, sy + 26]) for (const dx of [0, -0.5, 0.5, -1, 1, -1.5, 1.5]) cand.push([sx - w / 2 + dx * w, y]);
    let best = cand[0], score = Infinity;
    for (const [x0, y0] of cand) {
      const x = Math.min(Math.max(x0, c.x + m), c.x + c.w - w - m);
      const y = Math.min(Math.max(y0, c.y + m), c.y + c.h - h - m);
      const s = gene(x, y).length * 1000 + (dedans(x0, y0) ? 0 : 100) + Math.hypot(x + w / 2 - sx, y + h / 2 - sy) / 10;
      if (s < score) [score, best] = [s, [x, y]];
    }
    f.style.transform = "none";
    f.classList.add("libre");
    f.style.left = `${Math.round(best[0])}px`;
    f.style.top = `${Math.round(best[1])}px`;
  }

  private prix(c: Choix): { el: HTMLDivElement; ok: boolean } {
    const px = document.createElement("div");
    px.className = "px";
    // D315 (30/12) : rien de payé avant l'âge requis, donc pas de prix montré (il citerait une ressource encore masquée)
    if (c.age) return { el: px, ok: false };
    const st = this.stocks();
    let ok = true;
    for (const k of STOCKS) {
      const v = c.prix[k];
      if (!v) continue;
      const s = document.createElement("span");
      const assez = st[k] >= v;
      // C486 : prix payé plus tard (recherche en file) : affiché, sans bloquer
      if (!c.prixPlusTard) ok &&= assez;
      // prix en pictos colorés, sans nom (Thomas, 2026-12-16) ; gris quand la ressource manque, sans barre
      s.className = (assez ? "pp" : "pp non") + (c.prixOrange ? " cher" : "");
      marquerPrix(s, k, v);
      s.title = tr(NOM_STOCK[k]);
      const ic = document.createElement("canvas");
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      ic.width = ic.height = Math.round(20 * dpr);
      ic.style.width = ic.style.height = "20px";
      const gi = ic.getContext("2d")!;
      const trace = () => {
        gi.setTransform(dpr, 0, 0, dpr, 0, 0);
        gi.clearRect(0, 0, 20, 20);
        picto(gi, PICTO_STOCK[k], 10, 10, 20 * 0.4, 1, "couleur");
      };
      trace();
      quandPicto(PICTO_STOCK[k], "couleur", trace);
      const nb = document.createElement("b");
      nb.textContent = String(v);
      s.append(ic, nb);
      px.appendChild(s);
    }
    // campagne 2 : soigner se paie en remèdes (« n / ce que vous avez »), jamais « Gratuit »
    if (c.remedes) {
      const s = document.createElement("span"), ic = document.createElement("canvas"), nb = document.createElement("b"), dpr = Math.min(2, window.devicePixelRatio || 1);
      s.className = c.remedes.n <= c.remedes.a ? "pp" : "pp non";
      s.title = tr("Remèdes");
      ic.width = ic.height = Math.round(20 * dpr);
      ic.style.width = ic.style.height = "20px";
      const gi = ic.getContext("2d")!;
      gi.scale(dpr, dpr);
      picto(gi, "remede", 10, 10, 8, 1, "couleur");
      nb.textContent = `${c.remedes.n} / ${c.remedes.a}`;
      s.append(ic, nb);
      px.appendChild(s);
    }
    // D334 (Thomas, 30/12 : « j'ai barrière fermée, construire gratuit ») : un état qui ne se construit pas n'a ni prix ni bouton
    if (!px.childElementCount && !c.sansPrix && !etatSeul(c)) px.textContent = tr("Gratuit");
    return { el: px, ok };
  }

  /**
   * Ruban de la roue (Thomas, 2026-12-18 21 h 32, maquettes /mnt/project-files/roue/ruban_v5/) : bande de la hauteur
   * de la pastille, qui part de son centre vers l'extérieur ; les pastilles traversées sont découpées (marge de 5 px) ;
   * nom + prix sur la ligne 1, effet + durée (ou ce qui manque, en rouge) sur la ligne 2, bouton en pilule au bout.
   */
  private fendue = false;
  private ruban(c: Choix, b: HTMLElement, sx: number, sy: number, force?: boolean): void {
    this.root.querySelector(".fi")?.remove();
    const cv = b.querySelector("canvas") ?? b;
    const q = cv.getBoundingClientRect();
    const cx = q.left + q.width / 2, cy = q.top + q.height / 2, d = q.width;
    const droite = force ?? (cx > sx + 4 || (cy < sy && Math.abs(cx - sx) <= d));
    const sens = droite ? 1 : -1;
    // pastilles que la bande traverse : découpe circulaire, et le texte commence après la dernière
    let bord = d / 2 + 6;
    const trous: { x: number; y: number; r: number }[] = [];
    for (const o of Array.from(this.root.querySelectorAll<HTMLElement>(".it"))) {
      if (o === b) continue;
      const oc = (o.querySelector("canvas") ?? o).getBoundingClientRect();
      const ox = oc.left + oc.width / 2, oy = oc.top + oc.height / 2, r = oc.width / 2 + 5;
      if (Math.abs(oy - cy) >= d / 2 + r || (ox - cx) * sens <= 0) continue;
      // C201 (Thomas, 2026-12-19 10 h 34) : la bande passe DEVANT les pastilles qu'elle traverse (plus de découpe),
      // qui s'effacent derrière elle ; le texte commence juste après la pastille choisie
      trous.push({ x: (ox - cx) * sens, y: oy - cy, r });
      o.classList.add("dessous");
    }
    const f = document.createElement("div");
    // C565 (Thomas, 2026-12-22 11 h 13) : le passage d'âge de la citadelle (« Rechercher ») a aussi le bouton bleu
    f.className = "fi rb" + (droite ? "" : " g") + (c.recherche || c.action === tr("Rechercher") ? " rq" : "");
    const corps = document.createElement("div");
    corps.className = "rbc";
    const txt = document.createElement("div");
    txt.className = "rbt";
    const l1 = document.createElement("div");
    l1.className = "l1";
    const nom = document.createElement("b");
    nom.textContent = c.titre ?? c.nom;
    const { el: px, ok } = this.prix(c);
    // C379 V2 : le ruban rappelle de quel côté on est (Recherche en bleu, Construction en doré)
    if (this.fendue && false) {
      const k = document.createElement("i");
      k.className = c.recherche ? "gn r" : "gn c";
      k.innerHTML = `${c.recherche ? SVG.arbre : SVG_MARTEAU}${c.recherche ? tr("Recherche") : tr("Construction")}`;
      l1.append(k);
    }
    l1.append(nom, px);
    const l2 = document.createElement("div");
    l2.className = "l2";
    const st = this.stocks();
    const manque = manques(c.prix, st);
    if (c.age) {
      l2.className = "l2 non";
      l2.innerHTML = `${CADENAS}${tr("Âge {n} requis").replace("{n}", ["", "I", "II", "III", "IV", "V"][c.age])}`;
    } else if (c.cases) {
      // C245 : ce qui manque, cases revendiquées comprises, en pictos sur une ligne
      l2.className = "l2 non";
      l2.append(tr("Manque"));
      const m = document.createElement("span");
      m.className = "mq";
      m.title = tr("Régions revendiquées");
      m.append(dessin("revendiquee", 18, 1, "couleur"), String(c.cases.n - c.cases.a));
      l2.appendChild(m);
      for (const [k, n] of manque) {
        const q = document.createElement("span");
        q.className = "mq";
        q.title = tr(NOM_STOCK[k]);
        q.append(dessin(PICTO_STOCK[k], 18, 1, "couleur"), String(n));
        l2.appendChild(q);
      }
    } else if (c.bloque) {
      l2.className = "l2 non";
      l2.innerHTML = c.verrou && !c.points ? CADENAS : "";
      l2.append(c.bloque);
    } else if (manque.length) {
      // C230 (Thomas, 2026-12-19 11 h 37) : tout ce qui manque d'un coup, en pictos, sur une ligne
      l2.className = "l2 non";
      l2.append(tr("Manque"));
      for (const [k, n] of manque) {
        const m = document.createElement("span");
        m.className = "mq";
        m.title = tr(NOM_STOCK[k]);
        m.append(dessin(PICTO_STOCK[k], 18, 1, "couleur"), String(n));
        l2.appendChild(m);
      }
    } else {
      let effet = c.gains?.length ? "" : c.detail;
      if (c.gains?.length) l2.append(ecrireGains(c.gains));
      else if (!effet && c.detailHtml) {
        const t = document.createElement("div");
        t.innerHTML = c.detailHtml;
        effet = (t.querySelector(".ie") ?? t).textContent ?? "";
      }
      // D466 : une flèche ne reste que pour ce que les chiffres ne disent pas (la nourriture des Maisons)
      const fleches = (c.fleches ?? []).filter((f) => !c.gains?.some((g) => PICTO_STOCK[g.stock] === f.picto));
      for (const f of fleches) {
        const s = document.createElement("span");
        s.className = f.haut ? "fl up" : "fl down";
        s.append(dessin(f.picto, 24, 1, "couleur"));
        s.insertAdjacentHTML("beforeend", f.haut
          ? '<svg viewBox="0 0 10 12"><path d="M5 1 L9.5 7 H6.6 V11 H3.4 V7 H0.5 Z" fill="#7ed17a"/></svg>'
          : '<svg viewBox="0 0 10 12"><path d="M5 11 L9.5 5 H6.6 V1 H3.4 V5 H0.5 Z" fill="#ff7a66"/></svg>');
        l2.append(s);
      }
      if (!c.gains?.length && fleches.length) {
        const t = document.createElement("span");
        t.textContent = effet;
        l2.append(t);
      } else if (!c.gains?.length) l2.textContent = effet;
      // D430 (Thomas, 31/12 : « retire toujours les durées des menus ») : jamais de durée ici ; la jauge sur la carte suffit
    }
    txt.append(l1, l2);
    const bt = document.createElement("button");
    bt.className = "pil";
    if (etatSeul(c) || (c.points && c.bloque)) bt.style.display = "none"; // D381 : « Complet », rien à recruter
    bt.textContent = c.action ?? tr("Construire");
    bt.disabled = !ok || !!c.bloque || !!c.age;
    marquerBouton(bt, c.prix, !!c.bloque || !!c.age);
    bt.onclick = (ev) => {
      ev.stopPropagation();
      c.valider();
      // roue en direct (Thomas, 2026-12-22 10 h 27 : « ça m'oblige à sortir de la roue et à re-rentrer ») : une recherche
      // lancée depuis la roue la laisse ouverte ; l'anneau bleu avance, puis la pastille du bâtiment s'ouvre sur place
      if (c.recherche && this.source) {
        this.root.querySelectorAll(".fi").forEach((x) => x.remove());
        this.root.querySelectorAll(".it.sel").forEach((x) => x.classList.remove("sel"));
        this.signature = "";
        this.maj();
        return;
      }
      this.fermer();
    };
    corps.append(txt, bt);
    f.append(corps);
    this.root.appendChild(f);
    // largeur : du centre de la pastille jusqu'au bouton, plus la queue d'aronde
    corps.style.paddingLeft = droite ? `${bord}px` : "18px";
    corps.style.paddingRight = droite ? "18px" : `${bord}px`;
    let w = corps.offsetWidth;
    if (force !== undefined && (droite ? cx + w > window.innerWidth - 6 : cx - w < 6)) {
      f.classList.add("serre"); // ni d'un côté ni de l'autre : les chiffres seuls
      w = corps.offsetWidth;
    }
    f.style.top = `${cy - d / 2}px`;
    f.style.height = `${d}px`;
    f.style.width = `${w}px`;
    // pas la place de ce côté (bord de l'écran) : on déroule de l'autre côté
    if (force === undefined && (droite ? cx + w > window.innerWidth - 6 : cx - w < 6)) {
      f.remove();
      this.ruban(c, b, sx, sy, !droite);
      return;
    }
    f.style.left = `${droite ? cx : cx - w}px`;
    // découpes : coordonnées dans la bande (origine en haut à gauche)
    if (false && trous.length) {
      const m = trous.map((t) => `radial-gradient(circle at ${droite ? t.x : w - t.x}px ${d / 2 + t.y}px, transparent ${t.r}px, #000 ${t.r + 0.5}px)`).join(",");
      corps.style.setProperty("-webkit-mask-image", m);
      corps.style.setProperty("mask-image", m);
      corps.style.setProperty("-webkit-mask-composite", "source-in");
      corps.style.setProperty("mask-composite", "intersect");
    }
    // la pastille choisie reste par-dessus
    b.classList.add("sel");
    const payant = !c.age && !c.bloque && STOCKS.some((k) => (c.prix[k] ?? 0) > 0);
    this.prixRuban = payant ? c.prix : null;
    const cen = this.root.querySelector<HTMLElement>(".cen"), rc = cen?.getBoundingClientRect(), rf = f.getBoundingClientRect();
    if (cen && rc) cen.style.visibility = rf.left < rc.right && rf.right > rc.left && rf.top < rc.bottom && rf.bottom > rc.top ? "hidden" : "";
  }

  /** D466 : le nom de la région et son état, au centre, si le trou de la roue est assez large. */
  private ecrireCentre(sx: number, sy: number, dedans: number): void {
    const c = this.centre?.();
    if (!c || dedans < 46) return;
    const d = document.createElement("div");
    d.className = "cen";
    d.style.cssText = `left:${sx}px;top:${sy}px;width:${Math.round(2 * dedans - 14)}px`;
    const t = document.createElement("b");
    t.textContent = c.titre;
    d.append(t, c.etat);
    this.root.appendChild(d);
  }

  /** Appelé quand on touche hors des bulles (coordonnées écran), après la fermeture. */
  surFond?: (x: number, y: number) => void;

  fermer(): void {
    this.source = null;
    this.derniere = null;
    if (this.ouvert) this.quandFerme();
    this.ouvert = false;
    this.root.classList.remove("on");
    this.root.innerHTML = "";
  }
}
