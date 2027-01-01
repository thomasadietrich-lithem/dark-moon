/**
 * Fenêtre d'événement « parchemin » v7 (fil événements, maquette claude/maquettes_menus/parchemins_s01 ; Thomas :
 * « Gratuit en noir, puis implémente », 2026-12-17). Le temps s'arrête. À gauche la gravure à l'encre de la fiche,
 * à droite la ligne du dessus, le titre, le récit, puis un billet par option : coût, factions, Peur. L'option
 * gratuite est la dernière. D457 (Thomas, 2027-01-01 : « ne pas induire les choix ») : toutes les options ont le même fond,
 * le même bord et une seule encre, gains, pertes et flèches compris ; le vert et le rouge restent sur la conséquence. Gravures retirées le 2026-12-17 (Thomas : « on dirait du
 * paint ») : sans image, la colonne disparaît ; le code les reprendra dès qu'un define __GRAVURES__ existe. Le parchemin s'use selon la fiche (usure 0 à 3) :
 * bords plus déchirés, coins arrachés, taches, brûlure, sang.
 */
import { bonneNouvelle, nombreFleches } from "../core/fleches";
import { PICTO_SOURCE } from "../data/batiments";
import type { EffetProduction } from "../core/production_abimee";
import type { EffetMaladie } from "../core/maladie";
import { CSS_VARIATEURS } from "./variateurs";
import { tr } from "../i18n/i18n";
import { poserTexte } from "./pictostexte";
import { picto, quandPicto } from "../render/pictos";
import type { Evenement, Effets } from "../data/scenarios/s01";
import { dateRegistre, poserRegistre } from "./registre";
import { SVG } from "./bandeau";
import { modeTelephone } from "./ecran";

import { goutte } from "../render/goutte";
declare const __GRAVURES__: { ix: Record<string, string>; im: Record<string, string> };
const GRAVURES = typeof __GRAVURES__ === "object" ? __GRAVURES__ : { ix: {}, im: {} };

/** Couleur du bord du parchemin et coins arrachés, par niveau d'usure (gen.py du fil événements). */
const BORD = ["#d3bb90", "#c9a878", "#b8925e", "#9c7444"];
const COIN = ["none", "none", "polygon(0 0,100% 0,100% 100%,7% 100%,0 88%)", "polygon(0 0,93% 0,100% 9%,100% 100%,4% 100%,0 93%)"];

const CSS = `
.evt{position:fixed;inset:0;z-index:25;display:none;align-items:center;justify-content:center;background:rgba(6,5,12,.55)}
.evt.on{display:flex;animation:evf .3s ease-out}
.evt.sang{background:radial-gradient(ellipse at center,rgba(70,4,10,.42),rgba(30,2,8,.55))}
.evt.sang .let{filter:drop-shadow(0 0 16px rgba(150,20,30,.45))}
.evt .side{position:relative}
.evt .let>.lunesang{position:absolute;left:50%;top:-30px;width:52px;height:52px;margin-left:-26px;border-radius:50%;z-index:4;pointer-events:none;background:radial-gradient(circle at 38% 35%,#ff7a6a,#c3121c 45%,#5a0308 100%);box-shadow:0 0 22px 8px rgba(200,20,30,.6),inset -6px -6px 12px rgba(0,0,0,.45);animation:lsang 2.4s ease-in-out infinite}
.evt.sang .let::before{background:radial-gradient(ellipse at 40% 40%,#f0e2cc,#e4cdb0 60%,#8e3a2a)}
@keyframes lsang{0%,100%{box-shadow:0 0 18px 6px rgba(200,20,30,.5),inset -6px -6px 12px rgba(0,0,0,.45)}50%{box-shadow:0 0 30px 12px rgba(230,30,40,.75),inset -6px -6px 12px rgba(0,0,0,.45)}}
@keyframes evf{from{background:rgba(6,5,12,0)}}
.evt .let{position:relative;box-sizing:border-box;flex:none;width:1000px;padding:28px 34px 24px 28px;display:grid;grid-template-columns:200px 1fr;grid-template-rows:auto auto 1fr;column-gap:24px;row-gap:0;align-items:start;font-family:'IM Fell English',Georgia,serif;color:#2a1f16;animation:evb .35s cubic-bezier(.2,.9,.3,1.1)}
@keyframes evb{from{transform:translateY(14px) rotate(-.4deg);opacity:0}}
.evt .let::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 40% 40%,#f0e5ca,#e6d6b2 60%,var(--bord));clip-path:var(--coin)}
.evt .let{filter:drop-shadow(0 12px 24px rgba(0,0,0,.4))}
.evt .let>*{position:relative}
.evt .let>.grain{position:absolute;inset:0;pointer-events:none;mix-blend-mode:multiply;opacity:.5;clip-path:var(--coin)}
.evt .dgb,.evt .dgf{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.evt .dgb{mix-blend-mode:multiply;z-index:0;clip-path:var(--coin)}.evt .dgf{z-index:3}
.evt .main,.evt .side{z-index:1;min-width:0}
.evt .side{display:flex;align-items:center;justify-content:center;grid-column:1;grid-row:1/4;align-self:start}
.evt .side img,.evt .side canvas.grav{width:200px;height:200px;margin:0;mix-blend-mode:multiply;object-fit:contain}
/* D187: illustration kept inside its column (no negative margins) */
/* gravure en haut à gauche face au titre et au texte, tuiles de décision sur toute la largeur (Thomas, 2026-12-18 10 h 06) */
.evt .main{display:contents}
.evt .main>*{position:relative;z-index:1}
.evt .main>.sur,.evt .main>h1,.evt .main>p{grid-column:2}
.evt .main>.leg,.evt .main>.lst,.evt .main>.pied{grid-column:1/-1}
.evt .main>.leg{margin-top:18px}
.evt .sur{font-family:'IM Fell English SC',Georgia,serif;color:#7a5d3c;font-size:14px;letter-spacing:.06em}
.evt h1{font-weight:normal;font-size:36px;margin:2px 0 6px;color:#2a1f16;font-style:italic;line-height:1.1}
.evt p{font-size:19px;line-height:1.5;color:#33271c;margin:6px 0 0}
.evt .grd{display:grid;grid-template-columns:minmax(0,1fr) 12px 84px 12px 74px 12px 56px 56px 56px 12px 58px;align-items:center}
.evt .grd>.nm{line-height:1.25}
.evt .leg{font-family:'IM Fell English SC',Georgia,serif;font-size:14px;color:#8a6c48;padding:0 20px 0 24px;margin:14px 0 2px}
.evt .leg .k,.evt .leg .f,.evt .leg .p{text-align:center;border-bottom:1px solid rgba(120,90,60,.45);line-height:1;padding-bottom:1px}
.evt .leg .k{grid-column:3}.evt .leg .k.g{grid-column:5}.evt .leg .f{grid-column:7/10;margin:0 6px}.evt .leg .p{grid-column:11}
.evt .bil{box-sizing:border-box;width:100%;min-height:58px;padding:12px 20px;margin:0 0 10px;background:#f6eedb;box-shadow:0 2px 3px rgba(70,50,30,.35);border:0;border-left:4px solid #8a6c48;font:inherit;font-size:20px;color:#2a1f16;text-align:left;cursor:pointer;transition:background .15s,box-shadow .15s}
.evt .bil.reac{display:block;text-align:center}
.evt .bil:nth-child(odd){transform:rotate(-.35deg)}.evt .bil:nth-child(even){transform:rotate(.3deg)}
.evt .bil:hover:not(:disabled){background:#fbf4e4;box-shadow:0 3px 6px rgba(70,50,30,.45)}
.evt .bil.choisie{background:#fff7e3;box-shadow:0 0 0 2px #8e2219,0 3px 8px rgba(70,50,30,.5)}
.evt .bil:disabled{cursor:default;opacity:.55}
.evt .lv3 .bil{background:#efe3cc}
.evt .lv0::before{filter:url(#dmEdge0)}.evt .lv1::before{filter:url(#dmEdge1)}.evt .lv2::before{filter:url(#dmEdge2)}.evt .lv3::before{filter:url(#dmEdge3)}
.evt .c{display:flex;gap:8px;align-items:center;justify-content:center;font-size:17px;flex-wrap:wrap}
.evt .cc{display:inline-flex;align-items:center;gap:1px}.evt .cc.non{color:#9b2a1e;text-decoration:line-through}.evt .cc.gain{color:#3f7a2e;font-weight:bold}.evt .cc.perte{color:#9b2a1e;font-weight:bold}
.evt .mys{font-weight:bold;font-size:1.15em;color:#5a3d7a;text-align:center}
.evt .fr{font-style:italic;color:#2a1f16;font-size:15px}
.evt .bil.marque3.choisie .fr{color:#f4ead2}
.evt .fx{display:inline-flex;align-items:center;justify-content:center;gap:1px}
.evt .fx svg{width:23px;height:23px}
.evt .tel .fx svg{width:29px;height:29px}
.evt .tel .leg{font-size:16px}
.evt .tel .bil{font-size:21px}
.evt .fx b{font-weight:normal;font-size:17px;letter-spacing:-3px}
.evt .fx svg{flex:none}.evt .fx.trois svg,.evt .tel .fx.trois svg{width:22px;height:22px}.evt .fx.trois b{letter-spacing:-3px;padding-right:3px}
.evt .fx.vide{color:#c2ab86;font-size:22px}
.evt .ok{color:#3f6b2a}.evt .ko{color:#9b2a1e}
.evt .bil .ok,.evt .bil .ko{color:#4a3826}.evt .bil .cc.gain,.evt .bil .cc.perte{color:#2a1f16}
.evt .sep{justify-self:center;width:1px;height:26px;background:rgba(120,90,60,.5)}
.evt .pied{margin-top:4px;font-size:14px;font-style:italic;color:#7a6146;min-height:22px;display:flex;justify-content:flex-end}
.evt .pied{height:44px;min-height:0;align-items:center}
.evt .pied .conf{font:inherit;font-style:normal;font-size:18px;color:#2a1f16;background:none;border:0;border-bottom:2px solid #2a1f16;border-radius:0;padding:4px 2px;cursor:pointer;animation:none}
.evt .pied .conf::before{content:'✒ ';color:#7d1b14}
.evt .pied .conf:hover{color:#7d1b14;border-color:#7d1b14}
.evt .bil{position:relative}
.evt .bil.choisie{z-index:2}
.evt .bil .sceau{position:absolute;pointer-events:none;font-style:italic;white-space:nowrap}
.evt .bil .sceau.v1{right:18px;top:-11px;font-size:13px;color:#f4ead2;background:#2a1f16;padding:2px 10px 3px;border-radius:2px;animation:mq .25s ease-out}
.evt .bil.marque1.choisie{box-shadow:0 0 0 2px #2a1f16,0 3px 8px rgba(70,50,30,.5);border-left-color:#2a1f16}
.evt .bil .sceau.v2{right:-10px;top:-6px;bottom:-6px;width:30px;display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;font-size:12px;color:#f4ead2;background:linear-gradient(90deg,#3a2a1c,#2a1f16);clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 8px),0 100%);animation:mq .25s ease-out}
.evt .bil.marque2.choisie{box-shadow:0 3px 8px rgba(70,50,30,.5)}
.evt .bil.marque3.choisie{background:#2a1f16;color:#f4ead2;box-shadow:0 3px 8px rgba(40,25,15,.55);border-left-color:#c9a45a}
.evt .bil.marque3.choisie .sep{background:rgba(244,234,210,.35)}
.evt .bil.marque3.choisie .cc:not(.non),.evt .bil.marque3.choisie .fx b{color:#f4ead2}
.evt .bil.marque3.choisie>span:not(.nm):not(.sceau){filter:brightness(1.9) saturate(.8)}
.evt .bil .sceau.v3{right:14px;bottom:-12px;font-size:15px;color:#2a1f16;background:#e9d9b8;padding:3px 26px 4px;min-width:42%;text-align:center;box-sizing:border-box;border-radius:2px;box-shadow:0 1px 2px rgba(0,0,0,.3);animation:mq .25s ease-out}
@keyframes mq{from{opacity:0;transform:translateY(4px)}}
.evt .bil .confin{position:absolute;inset:0 0 0 auto;width:calc(112px + 24px + 58px * 3 + 24px + 62px + 20px);display:flex;align-items:center;justify-content:center;background:linear-gradient(90deg,rgba(255,247,227,0),#fff7e3 18%);animation:cfi .2s ease-out}
.evt .bil .confin button{font:inherit;font-size:19px;color:#f4ead2;background:#2a1f16;border:0;border-radius:3px;padding:8px 22px;cursor:pointer}
@keyframes cfi{from{opacity:0}}
@keyframes confv{from{box-shadow:0 2px 0 #4a0f0a,0 0 0 rgba(160,40,30,0)}to{box-shadow:0 2px 0 #4a0f0a,0 0 12px rgba(160,40,30,.55)}}
.evt .bref p.annonce{margin-top:10px;font-weight:700}
.evt .main>.varia{grid-column:2;margin-top:14px;gap:10px;font-size:17px}
.evt .main>.varia img{width:52px;height:52px}
.evt .avecregles{grid-template-rows:auto auto auto auto 1fr}
.evt .avecregles .side{grid-row:1/6}
${CSS_VARIATEURS}
.evt .bref .bil{text-align:center;font-size:19px;padding:10px 16px;margin-top:16px;border-left-color:#9b2a1e}
.evt .let>.x{position:absolute;z-index:4;top:-14px;right:-14px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,214,120,.6);background:#1c1830;color:#f2ecdc;font-size:20px;line-height:30px;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.6)}
.evt .let>.x:hover{background:#2c2648}
.evt .csq{width:720px;grid-template-columns:150px 1fr}
.evt .csq .side img,.evt .csq .side canvas.grav{width:150px;height:150px;margin:0}
.evt .csq h1{font-size:30px}
.evt .csq{width:600px}
.evt .csq .choix{font-variant:small-caps;letter-spacing:.04em;color:#7a6146;font-size:16px;margin:2px 0 8px}
.evt .csq .lst{display:flex;justify-content:flex-end}
.evt .csq .bil{width:auto;min-width:170px;min-height:0;margin:12px 0 0;padding:8px 26px;font-size:18px}
.evt .main>.eff{grid-column:2;display:flex;gap:26px;align-items:center;margin-top:14px;font-size:22px}
.evt .eff .cc{font-size:22px;gap:4px}
.evt .csq.etroit .main>.eff{grid-column:1/-1}
.evt .etroit{width:760px;grid-template-columns:1fr}
.evt .etroit .main>.sur,.evt .etroit .main>h1,.evt .etroit .main>p{grid-column:1/-1}
.evt .etroit .side{display:none}
.evt .expl .rang{grid-column:1/-1;display:flex;gap:26px;align-items:center}
.evt .expl .rang .side{flex:none;width:140px;height:140px}
.evt .expl .rang .side img,.evt .expl .rang .side canvas.grav{width:140px;height:140px;margin:0}
.evt .expl .txt{flex:1 1 0;min-width:240px}
.evt .expl .lst{grid-column:1/-1;margin-top:16px}
.evt .expl .lst .bil{text-align:center}
.evt .expl .schema{flex:none;display:flex;flex-direction:column;align-items:center;gap:8px}
.evt .expl .schema .tit{font-family:'IM Fell English SC',Georgia,serif;font-size:15px;letter-spacing:.12em;text-transform:uppercase;color:#7a5d3c}
.evt .expl .fios{display:flex;align-items:flex-end}
.evt .expl .fio{width:86px;display:flex;flex-direction:column;align-items:center;gap:6px}
.evt .expl .tube{width:30px;height:120px;border:2px solid #2a1f16;border-radius:4px;position:relative;background:#efe3c8;overflow:hidden}
.evt .expl .tube i{position:absolute;left:0;right:0;bottom:0}
.evt .expl .tube .pal{position:absolute;left:0;right:0;border-top:1.5px dashed #2a1f16}
.evt .expl .tube .pal.chaos{border-top:2px solid #9b2a1e}
.evt .expl .ech{position:relative;width:62px;height:124px;margin-bottom:27px;font-size:12.5px;color:#2a1f16}
.evt .expl .ech span{position:absolute;right:4px;transform:translateY(50%);white-space:nowrap}
.evt .expl .ech span.chaos{color:#9b2a1e;font-weight:bold}
.evt .expl .tube .emb{position:absolute;left:0;right:0;bottom:5px;display:flex;justify-content:center;color:#2a1f16}
.evt .expl .tube .emb svg{width:20px;height:20px}
.evt .expl .nom{font-size:14px}
.evt .compact{width:780px;grid-template-columns:136px 1fr;column-gap:18px;padding:22px 26px 20px 22px}
.evt .compact .side img,.evt .compact .side canvas.grav{width:136px;height:136px;margin:0}
`;

const STOCK_DE: Record<string, string> = { or: "or", nou: "nourriture", bois: "bois", pop: "population", argile: "argile", pierre: "pierre", pie: "pierre", fer: "fer", bri: "argile" };

/** Emblèmes des factions (couronne, écu, cloche) et de la Peur (crâne du bandeau). */
const EMB: Record<"a" | "m" | "c" | "p", [string, string]> = {
  a: ['<svg viewBox="0 0 24 24" fill="C"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z"/><rect x="5" y="19" width="14" height="2" rx="1"/></svg>', "#8f6a18"],
  m: ['<svg viewBox="0 0 24 24" fill="none" stroke="C" stroke-width="2" stroke-linejoin="round"><path d="M12 3l7 3v5c0 5-3.2 8.3-7 10-3.8-1.7-7-5-7-10V6z"/><path d="M12 7v10M8.5 11h7"/></svg>', "#3f5c78"],
  c: ['<svg viewBox="0 0 24 24" fill="C"><path d="M12 3a1.4 1.4 0 0 1 1.4 1.4V5a6 6 0 0 1 4.6 5.8V15l2 3H4l2-3v-4.2A6 6 0 0 1 10.6 5v-.6A1.4 1.4 0 0 1 12 3z"/><circle cx="12" cy="20.3" r="1.7"/></svg>', "#74468a"],
  p: ["", "#4a3a2c"],
};
function embleme(k: "a" | "m" | "c" | "p"): string {
  const [s, c] = EMB[k];
  if (k === "p") return `<span style="color:${c};display:inline-flex">${SVG.cri}</span>`;
  return s.replace(/"C"/g, `"${c}"`);
}
const NOM_FAC = { a: "Aristocrates", m: "Miliciens", c: "Clergé" } as const;
const PALIER = ["abandon, sous 15 %", "au-dessus de 50 %", "au-dessus de 70 %", "Chaos, au-dessus de 90 %"];

/** Style de confirmation des choix (proposition A, B ou C ; atelier, 2026-12-18). */
export function styleConfirmation(): "A" | "B" | "C" {
  const v = typeof localStorage !== "undefined" ? localStorage.getItem("dm_confirmation") : null;
  return v === "A" || v === "C" ? v : "B";
}

export class FenetreEvenement {
  readonly root = document.createElement("div");
  ouvert = false;
  private let: HTMLDivElement | null = null;

  /** D456 : options grisées (trop chères ou impossibles) de la dernière fenêtre ouverte. */
  readonly fermees = new Set<number>();
  /** D419 : remèdes en réserve ; un choix qui en donne plus qu'il n'y en a est grisé. */
  remedes: () => number = () => Infinity;
  /** D442 : une escouade libre peut-elle partir pour ce choix ? */
  envoiPossible: (v: { region: number; jours: number }) => boolean = () => true;
  constructor(private stocks: () => Record<string, number>, private jour: () => number = () => 165, _folio: () => number = () => 1) {
    poserRegistre();
    const css = document.createElement("style");
    css.textContent = CSS;
    document.head.appendChild(css);
    this.root.className = "evt";
    this.root.addEventListener("pointerdown", (ev) => {
      if (ev.target === this.root) this.retour();
    });
    document.body.appendChild(this.root);
    window.addEventListener("resize", () => this.ouvert && this.ajuster());
  }

  /** Ouvre l'événement ; `choisir(i)` reçoit l'option prise. */
  ouvrir(e: Evenement, sur: string, choisir: (i: number) => void, refermer?: () => void): void {
    this.ouvert = true;
    this.refermer = refermer ?? null;
    this.fermees.clear();
    const r = this.root;
    r.innerHTML = "";
    const lv = Math.max(0, Math.min(3, e.usure ?? 0));
    const graine = hasard(e.id);
    const L = document.createElement("div");
    L.className = `let lv${lv}`;
    L.style.setProperty("--bord", BORD[lv]);
    L.style.setProperty("--coin", COIN[lv]);
    // bord déchiré : un filtre par niveau, plus fort quand la fiche est usée
    poserFiltres();
    const grain = document.createElement("div");
    grain.className = "grain";
    grain.style.backgroundImage = GRAIN;
    L.appendChild(grain);
    // taches d'eau et de sang dessinées en code retirées de tous les parchemins (Thomas, 2026-12-17 20 h 51 : « pas belles ») ;
    // l'usure ne garde que la teinte du bord et les coins arrachés
    void degats; void graine;
    const [dgb, dgf] = ["", ""];
    if (dgb) L.insertAdjacentHTML("beforeend", dgb);
    // gravure à l'encre de la fiche (rouge pour les lunes de sang)
    const side = document.createElement("div");
    side.className = "side";
    const g = gravure(e) || (e.ty === "L" ? GRAVURES.im[GRAVURES.ix.lune ?? ""] : "");
    if (g) side.appendChild(illustrationGoutte(g));
    const main = document.createElement("div");
    main.className = "main";
    const s = document.createElement("div");
    s.className = "sur";
    s.textContent = ligneDuDessus(e, sur, this.jour());
    const h = document.createElement("h1");
    h.textContent = tr(e.t);
    const p = document.createElement("p");
    poserTexte(p, tr(e.tx), true);
    const leg = document.createElement("div");
    leg.className = "leg grd";
    // C220 (Thomas, 2026-12-19 11 h 22) : ce qu'on paie et ce qu'on reçoit dans deux colonnes séparées
    leg.innerHTML = `<span class="k">${tr("Coût")}</span><span></span><span class="k g">${tr("Gain")}</span><span></span><span class="f">${tr("Factions")}</span><span></span><span class="p">${tr("Peur")}</span>`;
    const lst = document.createElement("div");
    lst.className = "lst";
    // réaction (ty « R ») : pas de décision, juste un bouton ; ni coût, ni factions, ni Peur, un seul toucher
    const reac = e.ty === "R";
    main.append(s, h, p, ...(reac ? [] : [leg]), lst);
    const st = this.stocks();
    // l'option gratuite en dernier
    const ordre = e.o.map((o, i) => ({ o, i })).sort((a, b) => Number(Object.keys(a.o[1]).length === 0) - Number(Object.keys(b.o[1]).length === 0));
    let choisie = -1;
    const pied = document.createElement("div");
    pied.className = "pied";
    for (const { o, i } of ordre) {
      const [nom, cout, eff] = o;
      const b = document.createElement("button");
      const cles = Object.keys(cout);
      b.className = "bil grd";
      // l'action à gauche, coût | factions | Peur à droite sur la même ligne (Thomas, 2026-12-17 21 h 59, remplace « dessous »)
      const n = document.createElement("span");
      n.className = "nm";
      poserTexte(n, tr(nom));
      const c = document.createElement("span");
      c.className = "c";
      let ok = true;
      if (!cles.length) c.innerHTML = `<span class="fr">${tr("gratuit")}</span>`;
      for (const k of cles) {
        const stock = STOCK_DE[k] ?? k;
        const assez = (st[stock] ?? 0) >= cout[k];
        ok &&= assez;
        const sp = document.createElement("span");
        sp.className = assez ? "cc" : "cc non";
        sp.append(icone(stock), `${cout[k]}`);
        c.appendChild(sp);
      }
      // gains de l'option (s02 rév. 22) : colonne à part (C220), « +10 » en vert avec le picto
      const gn = document.createElement("span");
      gn.className = "c gn";
      const gains = ((o as unknown[])[3] as { gain?: Record<string, unknown> } | undefined)?.gain ?? {};
      // C529 (Thomas, 2026-12-21 22 h 15 : « les coûts sont jamais inconnus ; les gains peuvent être inconnus ») :
      // gain_mystere cache seulement les gains ; les pertes restent affichées
      const gainMystere = !!((o as unknown[])[3] as { gain_mystere?: unknown } | undefined)?.gain_mystere;
      if (gainMystere && Object.keys(gains).length) gn.insertAdjacentHTML("beforeend", `<span class="mys">?</span>`);
      for (const [k, v] of gainMystere ? [] : Object.entries(gains)) {
        // C279 (Thomas, 2026-12-19 17 h 24) : un gain « explore » (numéro de région ou lieu_final) n'est pas un nombre
        // pour le joueur : on montre le picto de zone (celui des cases du passage d'âge) et « +1 »
        if (k === "explore") {
          const sp = document.createElement("span");
          sp.className = "cc gain";
          sp.title = tr("Une contrée découverte");
          sp.append(icone("revendiquee"), "+1");
          gn.appendChild(sp);
          continue;
        }
        if (typeof v !== "number" || v === 0) continue;
        const stock = STOCK_DE[k] ?? k;
        const sp = document.createElement("span");
        // s02 rév. 33 : un « gain » négatif est une perte, en rouge « −8 »
        sp.className = v > 0 ? "cc gain" : "cc perte";
        sp.append(icone(stock), v > 0 ? `+${v}` : `−${-v}`);
        gn.appendChild(sp);
      }
      // C485 (Thomas, 2026-12-21 18 h 37 : « raisonner en % de dégât ») : perte_pct, en rouge « −50 % »
      const ppct = ((o as unknown[])[3] as { perte_pct?: Record<string, number>; perte?: Record<string, number> } | undefined);
      for (const [k, v] of Object.entries(ppct?.perte_pct ?? {})) {
        if (!v) continue;
        const sp = document.createElement("span");
        sp.className = "cc perte";
        sp.append(icone(k === "remedes" ? "remede" : STOCK_DE[k] ?? k), `−${Math.abs(v)} %`);
        gn.appendChild(sp);
      }
      for (const [k, v] of Object.entries(ppct?.perte ?? {})) {
        if (!v) continue;
        const sp = document.createElement("span");
        sp.className = "cc perte";
        sp.append(icone(STOCK_DE[k] ?? k), `−${Math.abs(v)}`);
        gn.appendChild(sp);
      }
      // choix durs (FORMAT_SCENARIO, 2026-12-22) : « morts » = habitants tués, en rouge, avant de valider
      const nMorts = ((o as unknown[])[3] as { morts?: number } | undefined)?.morts ?? 0;
      if (nMorts > 0) {
        const sp = document.createElement("span");
        sp.className = "cc perte";
        sp.append(icone("population"), `−${nMorts} †`);
        gn.appendChild(sp);
      }
      // D200 : ce que devient la région touchée, avant de valider
      const pr = ((o as unknown[])[3] as { production?: EffetProduction } | undefined)?.production;
      if (pr && pr.etat !== "intacte") {
        const sp = document.createElement("span");
        sp.className = "cc perte";
        sp.title = pr.etat === "ruine" ? tr("La région ne produit plus rien jusqu'à sa réparation.") : tr("La région produit moitié moins.");
        // même langage que sur la carte : une flèche rouge = la moitié, deux = plus rien (le picto entier est illisible à cette taille)
        sp.style.whiteSpace = "nowrap";
        if (pr.mois) sp.style.fontSize = ".86em";
        const fl = pr.etat === "ruine" ? "↓↓" : "↓";
        sp.append(icone(PICTO_SOURCE[(e as { source?: string }).source ?? ""] ?? "nourriture"), pr.mois ? `${fl} ${pr.mois} ${tr("mois")}` : fl);
        gn.appendChild(sp);
      }
      // campagne 2 (D233) : une issue cachée peut donner ou coûter des remèdes, des habitants, une région : « ? »
      if (((o as unknown[])[3] as { mystere?: { issues: { maladie?: unknown }[] } } | undefined)?.mystere?.issues.some((x) => x.maladie)) gn.insertAdjacentHTML("beforeend", `<span class="mys">?</span>`);
      // D442 : ce choix fait partir une escouade : son picto, et « absente » ; sans escouade libre, il reste fermé
      const envoi = ((o as unknown[])[3] as { envoi?: { region: number; jours: number } } | undefined)?.envoi;
      if (envoi) {
        const sp = document.createElement("span"), libre = this.envoiPossible(envoi);
        if (!libre) ok = false;
        sp.className = libre ? "cc perte" : "cc non";
        sp.append(icone("epees"), tr(libre ? "absente" : "aucune escouade"));
        gn.appendChild(sp);
      }
      // effets connus sur le mal des ardents (remèdes, régions infectées ou guéries)
      const mal = ((o as unknown[])[3] as { maladie?: EffetMaladie } | undefined)?.maladie;
      for (const [cle, v] of [["remede", mal?.remedes ?? 0], ["main_tachee", (mal?.infecter ?? 0) - (mal?.guerir ?? 0)], ["herboristerie", mal?.cueillette !== undefined ? 1 : 0], ["volets", mal?.trouver ?? 0], ["maison_soins", mal?.maison_abimee ? -1 : 0]] as const) {
        if (!v) continue;
        const sp = document.createElement("span");
        // une région infectée de plus est une perte, une région guérie un gain
        sp.className = (cle === "main_tachee" ? v < 0 : v > 0) ? "cc gain" : "cc perte";
        if (cle === "remede" && v < 0 && e.o.length > 1 && this.remedes() < -v) { ok = false; sp.className = "cc non"; }
        // D349 (Thomas, 30/12 : « On devrait mettre la fiole directement ») : une Herboristerie offerte se lit « une fiole, chaque mois »
        sp.append(icone(cle === "herboristerie" ? "remede" : cle), cle === "herboristerie" ? tr("chaque mois") : cle === "volets" ? (v >= 9 ? tr("tous trouvés") : tr("{n} trouvés").replace("{n}", String(v))) : cle === "maison_soins" ? tr("abîmée") : v > 0 ? `+${v}` : `−${-v}`);
        gn.appendChild(sp);
      }
      if (!gn.childElementCount) gn.innerHTML = `<span class="fr">—</span>`;
      // C493 / C529 : option « ? » : l'effet sur les factions et la Peur devient « ? » ; le coût, les gains et les
      // pertes restent affichés (les gains ne se cachent qu'avec gain_mystere)
      const mystere = !!((o as unknown[])[3] as { mystere?: unknown } | undefined)?.mystere;
      if (reac) {
        b.classList.add("reac");
        b.append(n);
      } else {
        b.append(n, sep(), c, sep(), gn, sep());
        for (const k of ["a", "m", "c"] as const) b.insertAdjacentHTML("beforeend", mystere ? `<span class="fx mys">?</span>` : fx(k, eff));
        b.appendChild(sep());
        b.insertAdjacentHTML("beforeend", mystere ? `<span class="fx mys">?</span>` : fx("p", eff));
      }
      b.disabled = !ok;
      if (!ok) this.fermees.add(i);
      // deux temps (Thomas, 2026-12-17) : un premier clic choisit l'option, un second (ou « Confirmer ») la valide
      b.onclick = () => {
        if (this.direct || reac || choisie === i) {
          // signature douce à la validation d'une décision (fil SONS, choix J de Thomas, 2026-12-19)
          window.dispatchEvent(new Event("dm-signature"));
          this.fermer();
          choisir(i);
          return;
        }
        choisie = i;
        lst.querySelectorAll(".bil").forEach((x) => x.classList.toggle("choisie", x === b));
        lst.querySelectorAll(".sceau,.confin").forEach((x) => x.remove());
        const valider = (ev: Event): void => {
          ev.stopPropagation();
          // fil SONS (Thomas, 2026-12-20 18 h 19) : la signature sonne aussi avec « Confirmer »
          window.dispatchEvent(new Event("dm-signature"));
          this.fermer();
          choisir(i);
        };
        // confirmation sans rien déplacer (Thomas, 2026-12-18 10 h 06 : « pas fan du bouton rouge qui déplace tout ») ;
        // trois propositions, réglables dans l'atelier : A pied réservé, B sceau sur la tuile, C bouton dans la tuile
        const mode = styleConfirmation();
        if (mode === "B") {
          // look du repère refait (Thomas, 2026-12-18 10 h 10 : « l'esthétique du sceau de cire n'est pas bonne ») :
          // trois propositions, réglage dm_sceau (1 onglet à l'encre, 2 signet, 3 tuile encrée)
          const v = localStorage.getItem("dm_sceau") ?? "3"; // tuile encrée choisie par Thomas (2026-12-18 12 h 33)
          b.classList.add(`marque${v}`);
          const sc = document.createElement("span");
          sc.className = `sceau v${v}`;
          sc.textContent = v === "2" ? `${tr("Valider")} ✓` : tr("Touchez encore pour valider");
          b.appendChild(sc);
        } else if (mode === "C") {
          const ci = document.createElement("span");
          ci.className = "confin";
          const ok2 = document.createElement("button");
          ok2.textContent = `✓ ${tr("Confirmer")}`;
          ok2.onclick = valider;
          ci.appendChild(ok2);
          b.appendChild(ci);
        } else {
          pied.innerHTML = "";
          const conf = document.createElement("button");
          conf.className = "conf";
          conf.textContent = `${tr("Confirmer")} : ${tr(nom)}`;
          conf.onclick = valider;
          pied.appendChild(conf);
        }
      };
      lst.appendChild(b);
    }
    main.appendChild(pied);
    L.append(side, main);
    // retour à la carte sans choisir (Thomas, 2026-12-17) : une croix, ou un toucher hors de la feuille
    if (refermer) {
      const x = document.createElement("button");
      x.className = "x";
      x.textContent = "×";
      x.title = tr("Revenir à la carte");
      x.onclick = () => this.retour();
      L.appendChild(x);
    }
    if (dgf) L.insertAdjacentHTML("beforeend", dgf);
    r.appendChild(L);
    this.let = L;
    // lune de sang : fenêtre à part, voile rouge sombre et lune rouge au-dessus de la feuille, pour ne pas la confondre
    // avec un événement ordinaire (Thomas, 2026-12-17 20 h 11)
    // la feuille garde son parchemin lisible (Thomas, 2026-12-17 20 h 38 : « totalement illisibles ») : seuls le voile,
    // le liseré rouge, la lune au-dessus et le bord teinté la distinguent
    r.classList.toggle("sang", e.ty === "L");
    // la boule rouge au-dessus de la feuille est retirée (Thomas, 2026-12-17 20 h 47 : « trop violent »). La lune gravée
    // ne sert plus que de repli, quand la fiche n'a pas sa propre gravure : posée par-dessus, elle s'y mélangeait
    // (Thomas, 2026-12-23 11 h 11 : « j'ai une superposition d'illustrations »)
    r.classList.add("on");
    this.ajuster();
    // la taille se recalcule une fois l'illustration et les polices chargées (sur petit téléphone, le premier calcul
    // rendait la feuille deux fois trop petite ; Thomas, 2026-12-17 22 h 07)
    const feuille = this.let;
    const reprendre = (): void => {
      if (this.ouvert && this.let === feuille) this.ajuster();
    };
    requestAnimationFrame(() => requestAnimationFrame(reprendre));
    feuille?.querySelectorAll("img").forEach((im) => im.addEventListener("load", reprendre, { once: true }));
    document.fonts?.ready.then(reprendre);
  }

  /** Place la feuille : les jauges d'influence restent visibles à droite, et la feuille rétrécit sur petit écran. */
  private ajuster(): void {
    const L = this.let;
    if (!L) return;
    const r = this.root;
    let droite = 12;
    const fac = document.querySelector<HTMLElement>(".fac");
    const q = fac?.getBoundingClientRect();
    if (fac && q && q.width > 0) {
      droite = Math.max(12, window.innerWidth - q.left + 12);
      fac.classList.add("audessus");
    }
    r.style.paddingRight = `${droite}px`;
    // la feuille tient entre le bandeau du haut et la barre des ressources, sans jamais les couvrir (Thomas, 2026-12-17) ;
    // sur téléphone les ressources forment une colonne à gauche : la feuille se met à sa droite
    const res = document.querySelector<HTMLElement>(".res")?.getBoundingClientRect();
    const enColonne = !!res && res.width > 0 && res.height > res.width;
    // téléphone (Thomas, 2026-12-17 22 h 07 : « beaucoup trop petits ») : le jeu est en pause et les coûts sont sur la
    // feuille ; elle passe par-dessus la colonne des ressources pour gagner la largeur qui lui manque
    // D115 (Thomas, 2026-12-25 17 h 29) : la conséquence laisse voir les réserves, les influences et la Peur
    const gauche = enColonne ? (L.classList.contains("csq") ? res!.right + 8 : Math.max(8, res!.left)) : 12;
    r.style.paddingLeft = `${gauche}px`;
    const haut = Math.max(12, (document.querySelector<HTMLElement>(".bdo")?.getBoundingClientRect().bottom ?? 0) + (enColonne ? 6 : 10));
    const bas = enColonne ? 6 : !res || res.width === 0 ? 12 : Math.max(12, window.innerHeight - res.top + 10);
    r.style.paddingTop = `${haut}px`;
    r.style.paddingBottom = `${bas}px`;
    r.style.boxSizing = "border-box";
    const W = window.innerWidth - droite - gauche - (enColonne ? 4 : 12), H = window.innerHeight - haut - bas;
    // sans gravure : pas de colonne vide ; petit écran : la gravure reste, en colonne étroite (Thomas, 2026-12-17 21 h 59)
    const img = !!L.querySelector(".side img, .side canvas.grav");
    L.classList.toggle("etroit", !img);
    // illustration en grand (250 px, maquette validée ; Thomas, 2026-12-19 15 h 37) tant que la fiche tient sans trop rapetisser ;
    // sinon colonne étroite (téléphone)
    L.classList.toggle("tel", modeTelephone());
    L.style.zoom = "1";
    L.classList.remove("compact");
    let bw = L.offsetWidth, bh = L.offsetHeight;
    if (img && Math.min(1, W / bw, H / bh) < 0.72) {
      L.classList.add("compact");
      bw = L.offsetWidth;
      bh = L.offsetHeight;
    }
    L.style.zoom = String(Math.max(0.4, Math.min(1, W / bw, H / bh)));
  }

  /** Récit de début de mission : un seul billet, « Commencer ». L'annonce (limite de temps) se lit sous le récit. */
  briefing(sur: string, titre: string, texte: string, fin: () => void, annonce?: string, regles = ""): void {
    this.direct = true;
    this.ouvrir({ id: "arrivee", t: titre, th: "lune", ty: "B", an: [], tx: texte, o: [[tr("Commencer"), {}, {}]] }, sur, () => fin());
    const L = this.let;
    if (!L) return;
    L.classList.add("bref");
    L.querySelector(".leg")?.remove();
    L.querySelector(".pied")?.remove();
    if (annonce) {
      const p = document.createElement("p");
      p.className = "annonce";
      p.textContent = annonce;
      L.querySelector("p")?.after(p);
    }
    // parties libres : les règles en plus de la partie, juste sous le récit
    if (regles) {
      L.classList.add("avecregles");
      L.querySelector("p")?.insertAdjacentHTML("afterend", regles);
    }
    L.querySelectorAll(".bil").forEach((b) => {
      const t = b.firstElementChild;
      b.innerHTML = "";
      if (t) b.appendChild(t);
      b.classList.remove("grd");
    });
    this.ajuster();
  }

  /**
   * Fenêtre d'« explication critique » (C191, Thomas, 2026-12-18 23 h 45), modèle réutilisable : parchemin, gravure en
   * haut à gauche (absente tant qu'elle n'existe pas), « Nouveau », titre et une phrase au centre, un schéma à droite,
   * un seul bouton. Le jeu reste en pause tant qu'elle est ouverte.
   */
  explication(f: { sur?: string; titre: string; texte: string; bouton?: string; illustration?: string }, schema: string, fin: () => void): void {
    this.direct = true;
    const ill = f.illustration ? `claude/maquettes_menus/parchemins_s01/${f.illustration}.png` : undefined;
    this.ouvrir({ id: f.illustration ?? "explication", t: f.titre, th: "lune", ty: "B", an: [], tx: f.texte, o: [[f.bouton ?? tr("Compris"), {}, {}]], gravure: ill }, tr(f.sur ?? "Nouveau"), () => fin());
    const L = this.let;
    if (!L) return;
    L.classList.add("bref", "expl");
    L.querySelector(".leg")?.remove();
    L.querySelector(".pied")?.remove();
    L.querySelectorAll(".bil").forEach((b) => {
      const t = b.firstElementChild;
      b.innerHTML = "";
      if (t) b.appendChild(t);
      b.classList.remove("grd");
    });
    // une rangée : gravure | texte | schéma ; le bouton dessous, sur toute la largeur
    const rang = document.createElement("div");
    rang.className = "rang";
    const txt = document.createElement("div");
    txt.className = "txt";
    const side = L.querySelector(".side");
    txt.append(...[".sur", "h1", "p"].map((q) => L.querySelector(q)).filter((x): x is Element => !!x));
    if (side?.querySelector("img, canvas.grav")) rang.appendChild(side);
    else side?.remove();
    rang.append(txt);
    rang.insertAdjacentHTML("beforeend", schema);
    const lst = L.querySelector(".lst");
    L.querySelector(".main")?.prepend(rang);
    if (lst) L.querySelector(".main")?.appendChild(lst);
    this.ajuster();
  }

  /**
   * Suite d'un choix « ? » (Thomas, 2026-12-22 10 h 52) : une petite fenêtre dit ce qui est arrivé, puis les effets réels.
   * Un seul bouton ; le temps reste arrêté.
   */
  consequence(e: Evenement, i: number, texte: string, r: { effets: Effets; stocks: Record<string, number>; sansLigne?: boolean }, fin: () => void): void {
    this.direct = true;
    // D115 (Thomas, 2026-12-25) : « Conséquence · date » en haut, le choix fait sous le titre
    const d = dateRegistre(this.jour());
    this.ouvrir({ ...e, ty: "B", tx: texte, o: [[tr("Continuer"), {}, {}]] }, `${tr("Conséquence")} · ${d.charAt(0).toLowerCase()}${d.slice(1)}`, () => fin());
    const L = this.let;
    if (!L) return;
    L.classList.add("bref", "csq");
    L.querySelector(".leg")?.remove();
    L.querySelector(".pied")?.remove();
    L.querySelectorAll(".bil").forEach((b) => {
      const t = b.firstElementChild;
      b.innerHTML = "";
      if (t) b.appendChild(t);
      b.classList.remove("grd");
    });
    const ch = document.createElement("div");
    ch.className = "choix";
    poserTexte(ch, tr("Vous avez choisi : {o}").replace("{o}", tr(e.o[i][0])));
    L.querySelector("h1")?.after(ch);
    const rg = document.createElement("div");
    rg.className = "eff";
    for (const [k, v] of Object.entries(r.stocks)) {
      if (!v) continue;
      const sp = document.createElement("span");
      sp.className = v > 0 ? "cc gain" : "cc perte";
      sp.append(icone(STOCK_DE[k] ?? k), v > 0 ? `+${v}` : `−${-v}`);
      rg.appendChild(sp);
    }
    for (const k of ["a", "m", "c", "p"] as const) if (r.effets[k]) rg.insertAdjacentHTML("beforeend", fx(k, r.effets));
    // D114 : une suite sans effet n'affiche aucune ligne d'effets
    if (!rg.childElementCount && !r.sansLigne) rg.innerHTML = `<span class="fr">${tr("Rien ne change.")}</span>`;
    if (rg.childElementCount) L.querySelector("p")?.after(rg);
    this.ajuster();
  }

  /** Une seule option (récit de mission) : pas de confirmation. */
  private direct = false;
  /** Retour à la carte sans choisir, quand l'événement le permet. */
  private refermer: (() => void) | null = null;
  private retour(): void {
    const f = this.refermer;
    if (!f) return;
    this.fermer();
    f();
  }

  fermer(): void {
    this.refermer = null;
    this.direct = false;
    this.ouvert = false;
    this.let = null;
    this.root.classList.remove("on");
    document.querySelector(".fac")?.classList.remove("audessus");
  }
}

/** Ligne du dessus : lune de sang et récit tels quels, palier pour les fiches de faction, sinon la date. */
function ligneDuDessus(e: Evenement, sur: string, jour: number): string {
  const f = (e as Evenement & { fac?: "a" | "m" | "c"; niv?: number }).fac;
  const niv = (e as Evenement & { niv?: number }).niv;
  if (f && niv !== undefined) return `${tr(NOM_FAC[f])} · ${tr(PALIER[niv] ?? "")}`;
  if (e.ty === "L" || e.ty === "B") return sur;
  const d = dateRegistre(jour);
  return `${tr("Événement")} · ${d.charAt(0).toLowerCase()}${d.slice(1)}`;
}

/** Gravure par son nom (« g_fin_m2 » ou « fin_m2 ») : sert à l'écran de fin de mission (s02 rév. 33). Sans fichier : "". */
export function gravureUrl(id: string): string {
  const nom = id.replace(/^g_/, "").replace(/\.png$/, "");
  const cle = GRAVURES.ix[nom];
  return (cle && GRAVURES.im[cle]) || "";
}

/**
 * Illustration en papier découpé (fondu « 8 ») qui apparaît en goutte d'encre (fil illustrations, Thomas, 2026-12-19 15 h 25) :
 * un canevas 420 × 420 posé en multiply à la place de l'image ; sans mouvement si l'appareil demande moins d'animations.
 */
/**
 * Fil perf (2026-12-19) : la goutte calcule chaque pixel en JS, ~100 ms par image en 420 px. Elle se calcule donc en
 * 210 px (affichée à 250 px, 4 fois moins de pixels), à 20 images par seconde, une seule à la fois ; une illustration
 * déjà jouée, la qualité Économique ou le mouvement réduit donnent l'image fixe tout de suite.
 */
const gouttesJouees = new Set<string>();
let goutteEnCours = false;
export function illustrationGoutte(src: string): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 210;
  cv.className = "grav";
  const im = new Image();
  im.onload = () => {
    // C511 (Thomas, 2026-12-21 21 h 53 : « écran de victoire, j'ai une illustration écrasée ») : une gravure qui n'est pas
    // carrée est recadrée au centre en carré, au lieu d'être aplatie dans le carré
    let carre: CanvasImageSource = im;
    if (im.naturalWidth && im.naturalHeight && im.naturalWidth !== im.naturalHeight) {
      const c = Math.min(im.naturalWidth, im.naturalHeight), q = document.createElement("canvas");
      q.width = q.height = c;
      q.getContext("2d")!.drawImage(im, (im.naturalWidth - c) / 2, (im.naturalHeight - c) / 2, c, c, 0, 0, c, c);
      carre = q;
    }
    const calme = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let econome = false;
    try { econome = localStorage.getItem("dm_econome") === "true"; } catch { /* rien */ }
    if (calme || econome || goutteEnCours || gouttesJouees.has(src)) { cv.getContext("2d")!.drawImage(carre, 0, 0, 210, 210); return; }
    gouttesJouees.add(src);
    goutteEnCours = true;
    const draw = goutte(cv, carre, { bord: 0.08, fondu: 9, liquide: 1, auto: false }) as (t: number) => boolean;
    const t0 = performance.now();
    let der = -1e9;
    const f = (n: number): void => {
      if (n - der < 50) { requestAnimationFrame(f); return; }
      der = n;
      if (draw(n - t0) || !cv.isConnected && n - t0 > 500) { goutteEnCours = false; return; }
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  };
  im.src = src;
  return cv;
}

function gravure(e: Evenement): string {
  const nom = e.gravure ? (e.gravure.match(/g_([^/]+)\.png$/)?.[1] ?? e.id) : e.id;
  const cle = GRAVURES.ix[nom] ?? GRAVURES.ix[e.id];
  return (cle && GRAVURES.im[cle]) || "";
}

function sep(): HTMLSpanElement {
  const s = document.createElement("span");
  s.className = "sep";
  return s;
}

/** Une case d'effet : emblème et flèche (doublée si l'effet est fort), point pâle si rien. */
function fx(k: "a" | "m" | "c" | "p", e: Effets): string {
  const v = e[k] ?? 0;
  if (!v) return `<span class="fx vide">·</span>`;
  const monte = v > 0;
  const f = (monte ? "↗" : "↘").repeat(nombreFleches(v));
  const h = `<span class="fx">${embleme(k)}<b class="${bonneNouvelle(v) ? "ok" : "ko"}">${f}</b></span>`;
  return nombreFleches(v) > 2 ? h.replace('"fx"', '"fx trois"') : h;
}

function icone(stock: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  // C545 (fil MENUS, 2026-12-22) : pictos des colonnes plus grands sur téléphone (environ 20 px à l'écran)
  const S = modeTelephone() ? 27 : 21;
  c.width = c.height = Math.round(S * dpr);
  c.style.width = c.style.height = `${S}px`;
  const g = c.getContext("2d")!;
  const trace = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, S, S);
    picto(g, stock, S / 2, S / 2, S * (modeTelephone() ? 0.46 : 0.4), 1, "couleur");
  };
  trace();
  quandPicto(stock, "couleur", trace);
  return c;
}

const GRAIN = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' seed='4'/><feColorMatrix values='0 0 0 0 .45  0 0 0 0 .35  0 0 0 0 .2  0 0 0 .35 0'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>")`;

let filtresPoses = false;
/** Bords déchirés, un filtre par niveau d'usure (déplacement 5, 8, 11, 14). */
function poserFiltres(): void {
  if (filtresPoses) return;
  filtresPoses = true;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.position = "absolute";
  svg.innerHTML = [0, 1, 2, 3]
    .map((lv) => `<filter id='dmEdge${lv}'><feTurbulence baseFrequency='.08' numOctaves='2' seed='${7 + lv}' result='t'/><feDisplacementMap in='SourceGraphic' in2='t' scale='${5 + lv * 3}'/></filter>`)
    .join("");
  document.body.appendChild(svg);
}

/** Graine stable tirée de l'identifiant de la fiche : la même fiche s'use toujours de la même façon. */
function hasard(id: string): number {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
function rng(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5) | 0;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/** Usure (gen.py) : taches d'eau sous le texte, brûlure des bords, sang au-dessus (niveaux 2 et 3). */
function degats(lv: number, seed: number, W = 1060, H = 420): [string, string] {
  const R = rng(seed);
  const u = (a: number, b: number) => a + (b - a) * R();
  let bk = "", fr = "";
  for (let k = 0; k < 2 + lv * 2; k++) {
    const x = u(0, W), y = u(0, H), r = u(25, 70);
    bk += `<circle cx='${x.toFixed(0)}' cy='${y.toFixed(0)}' r='${r.toFixed(0)}' fill='none' stroke='#7a4a1e' stroke-width='${u(2, 5).toFixed(1)}' opacity='${(0.12 + 0.06 * lv).toFixed(2)}' filter='url(#irr${seed})'/><circle cx='${x.toFixed(0)}' cy='${y.toFixed(0)}' r='${(r * 0.9).toFixed(0)}' fill='#8a5a2a' opacity='${(0.04 + 0.03 * lv).toFixed(2)}' filter='url(#irr${seed})'/>`;
  }
  if (lv >= 2) bk += `<rect x='0' y='0' width='${W}' height='${H}' fill='url(#brule${seed})' opacity='${(0.4 * (lv - 1)).toFixed(2)}'/>`;
  if (lv >= 3) {
    const y = u(H * 0.88, H * 0.97), x = u(W * 0.3, W * 0.5);
    bk += `<path d='M${x.toFixed(0)},${y.toFixed(0)} q80,-10 200,4 t180,-6' stroke='#5c0b08' stroke-width='18' stroke-linecap='round' fill='none' opacity='.45' filter='url(#flou${seed})'/>`;
  }
  const nb = lv === 2 ? 2 : lv === 3 ? 4 : 0;
  const taches: [number, number][] = [
    [u(W * 0.4, W * 0.98), u(H * 0.01, H * 0.07)],
    [u(W * 0.96, W * 0.99), u(H * 0.2, H * 0.5)],
    [u(W * 0.02, W * 0.25), u(H * 0.02, H * 0.08)],
    [u(W * 0.05, W * 0.28), u(H * 0.85, H * 0.97)],
  ];
  for (const [x, y] of taches.slice(0, nb)) fr += sang(R, Math.floor(u(8, 19)), x, y, lv < 3 ? u(6, 12) : u(9, 16));
  const defs = `<defs><filter id='irr${seed}'><feTurbulence baseFrequency='.04' numOctaves='3' seed='${seed % 1000}' result='t'/><feDisplacementMap in='SourceGraphic' in2='t' scale='18'/></filter><filter id='flou${seed}'><feGaussianBlur stdDeviation='2'/><feTurbulence baseFrequency='.05' result='t'/><feDisplacementMap in='SourceGraphic' in2='t' scale='14'/></filter><radialGradient id='brule${seed}' cx='50%' cy='50%' r='75%'><stop offset='.7' stop-color='#5a3412' stop-opacity='0'/><stop offset='1' stop-color='#3a1e08' stop-opacity='.9'/></radialGradient></defs>`;
  const sv = (c: string, corps: string) => `<svg class='${c}' viewBox='0 0 ${W} ${H}' preserveAspectRatio='none'>${defs}${corps}</svg>`;
  return [sv("dgb", bk), fr ? sv("dgf", fr) : ""];
}
function sang(R: () => number, n: number, cx: number, cy: number, r0: number, col = "#6e0d0a"): string {
  const u = (a: number, b: number) => a + (b - a) * R();
  let s = `<circle cx='${cx.toFixed(1)}' cy='${cy.toFixed(1)}' r='${r0.toFixed(1)}' fill='${col}' opacity='.85'/>`;
  for (let i = 0; i < n; i++) {
    const a = u(0, 6.28), dd = r0 * u(1.1, 3.2), r = r0 * u(0.05, 0.28);
    s += `<circle cx='${(cx + Math.cos(a) * dd).toFixed(1)}' cy='${(cy + Math.sin(a) * dd).toFixed(1)}' r='${r.toFixed(1)}' fill='${col}' opacity='${u(0.6, 0.9).toFixed(2)}'/>`;
    if (R() < 0.35)
      s += `<line x1='${(cx + Math.cos(a) * r0 * 0.8).toFixed(1)}' y1='${(cy + Math.sin(a) * r0 * 0.8).toFixed(1)}' x2='${(cx + Math.cos(a) * dd).toFixed(1)}' y2='${(cy + Math.sin(a) * dd).toFixed(1)}' stroke='${col}' stroke-width='${(r * 0.7).toFixed(1)}' stroke-linecap='round' opacity='.7'/>`;
  }
  return s;
}
