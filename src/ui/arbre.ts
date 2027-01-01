/**
 * Arbre technologique. v0.0.22 (Thomas, 2026-12-16 soir) : une ligne par production, des colonnes par âge ; chaque
 * pastille porte son niveau (chiffre romain dans un petit cercle) et son prix en pictos. Les lignes qui dépendent d'une
 * autre sont rangées sous elle, reliées dans la colonne des noms : aucun trait ne passe devant les pastilles.
 * Fenêtre au style des widgets, large (du bord gauche des widgets à la roue crantée), ressources visibles en haut,
 * défilement vertical. Le temps se met en pause pendant la lecture.
 */
import { enregistrerPanneau, ouvrirSeul } from "./panneaux";
import { marquerBouton, marquerPrix } from "./prixvivants";
import { modeTelephone, zonesSures } from "./ecran";
import type { Horloge } from "../core/calendrier";
import { tr } from "../i18n/i18n";
import { picto, quandPicto } from "../render/pictos";
import { NOM_STOCK, PICTO_STOCK, STOCKS, type Prix, type Stock } from "../data/batiments";
import { ACQUIS_DEPART, AGE_NOM, CASES_AGE, MAITRES_ARTISANS, RECHERCHE_RAPIDE, DEBLOQUE_AGE, LIGNES, ONGLETS, ONGLET_NOM, TECHNOS, niveauLigne, prochainAge, type Ligne, type Onglet, type Techno } from "../data/technologies";

const ROMAIN = ["", "I", "II", "III", "IV", "V"];
// une ligne d'un seul niveau qui porte son propre nom (Deuxième artisan) le garde, sans chiffre romain
export const nomT = (t: Techno): string => {
  if (t.ligne === "age") return tr(AGE_NOM[t.niveau]);
  const l = LIGNES.find((x) => x.id === t.ligne)!;
  return l.ages.length === 1 && l.noms ? tr(l.noms[0]) : `${tr(l.nom)} ${ROMAIN[t.niveau]}`;
};

function icone(p: string, d: number, style?: string, alpha = 1): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = Math.round(d * dpr);
  c.style.width = c.style.height = `${d}px`;
  const g = c.getContext("2d")!;
  const trace = (): void => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, d, d);
    picto(g, p, d / 2, d / 2, d * 0.38, alpha, style);
  };
  trace();
  if (style) quandPicto(p, style, trace);
  return c;
}

export interface LienArbre {
  stocks(): Record<Stock, number>;
  /** `t` : la recherche payée (le régent peut l'offrir, D454). */
  payer(p: Prix, t: Techno): boolean;
  /** D454 : recherche offerte par le régent. */
  offerte?(t: Techno): boolean;
  /** Cases possédées (hors citadelle) : un passage d'âge en demande un certain nombre (fiche rythme, 2026-12-18). */
  cases?(): number;
  /** Le chapitre a la maladie (campagne 2) : l'arbre montre l'Herboristerie. */
  maladie?(): boolean;
}

/**
 * Durée d'une recherche, en jours (Thomas, 2026-12-17 : « les recherches doivent prendre du temps »). Chiffres d'exemple :
 * niveau I = 15 jours, II = 25, III = 40 ; passage d'âge = 30 jours × l'âge visé ÷ 2. Une seule recherche à la fois.
 */
export function dureeRecherche(t: Techno): number {
  let d = t.ligne === "age" ? 15 * t.niveau : [0, 15, 25, 40][Math.min(3, t.niveau)] ?? 40;
  // Thomas, carte du 2026-12-22 12 h 36 (fil EQUILIBRAGE) : la recherche Mine de l'âge IV prend deux fois moins de temps
  if (t.ligne === "mine" && t.age === 4) d = Math.round(d / 2);
  // audit D42 (2026-12-24) : Taille de pierre I (Carrière, âge III) prend aussi deux fois moins de temps
  if (t.ligne === "taille" && t.niveau === 1) d = Math.round(d / 2);
  // D283 : Maîtres artisans, 45 jours
  if (t.ligne === "artisans" && t.niveau === 2) d = MAITRES_ARTISANS.jours;
  return t.age <= RECHERCHE_RAPIDE.jusquAge ? Math.max(3, Math.round(d / RECHERCHE_RAPIDE.diviseur)) : d;
}

export class ArbreTechno {
  /** Recherche en cours : une seule à la fois. */
  enCours: { id: string; debut: number; fin: number } | null = null;
  /** C331 (Thomas, 2026-12-20, carte : « Oui, payer au démarrage ») : recherches en file d'attente (2 au plus derrière celle
   *  en cours). Chacune se paie quand elle démarre ; s'il manque des ressources, la file attend. */
  file: string[] = [];
  private fileEl = document.createElement("div");
  /** C373 : en jeu, la recherche en cours et la file, en carrés empilés à côté du bouton Domaine. */
  private pile = document.createElement("div");
  private pileOuverte = false;
  private pileSig = "";
  private root = document.createElement("div");
  private stage = document.createElement("div");
  private fiche = document.createElement("div");
  private onglet: Onglet = "economie";
  private choisi: Techno | null = null;
  private onglets: HTMLButtonElement[] = [];
  acquis = new Set(ACQUIS_DEPART);
  /** Appelé quand une technologie est acquise (le jeu en tire l'âge et le rang des escouades). */
  quandAcquis?: (id: string) => void;
  ouvert = false;

  constructor(private horloge: Horloge, private lien: LienArbre) {
    enregistrerPanneau("arbre", () => { if (this.ouvert) this.fermer(); });
    const css = document.createElement("style");
    css.textContent = `
      .arb .nd .deb{display:flex;justify-content:center;gap:2px;margin-top:3px;opacity:.85}
      .arb .fi .debf{display:flex;justify-content:center;gap:12px;margin:6px 0}
      .arb .fi .debf span{display:flex;flex-direction:column;align-items:center;gap:2px}
      .arb .fi .debf small{opacity:.75}
      .arb{position:fixed;z-index:20;display:none;flex-direction:column;gap:8px;box-sizing:border-box;color:#f2ecdc;font:16.5px Georgia,serif}
      .arb.on{display:flex}
      .arb .w{background:rgba(14,12,24,.86);border:1px solid rgba(255,214,120,.35);border-radius:8px;box-shadow:0 2px 10px rgba(0,0,0,.45);backdrop-filter:blur(3px)}
      .arb .hd{display:flex;align-items:center;gap:10px;padding:12px 16px;min-height:52px;box-sizing:border-box}
      .arb .hd h2{font-size:22px;font-weight:normal;margin:0 auto 0 0;letter-spacing:.04em}
      .arb .fq{display:flex;gap:6px;align-items:center;font-size:13px}
      .arb .fq:empty{display:none}
      .arb .fq .ch{display:flex;align-items:center;gap:5px;padding:3px 9px;border-radius:14px;background:rgba(10,8,18,.55);border:1px solid rgba(255,214,120,.6)}
      .arb .fq .ch b{color:#ffd678}
      .arb .fq .ch .jg{display:inline-block;width:54px;height:6px;border-radius:3px;background:#333;overflow:hidden}
      .arb .fq .ch .jg i{display:block;height:6px;background:#ffd678}
      .arb .fq .ch button{padding:0 2px!important;border:0!important;background:none!important;font-size:13px;opacity:.8;min-width:0}
      .arb button{font:inherit;color:inherit;background:rgba(255,214,120,.06);border:1px solid rgba(255,214,120,.35);border-radius:8px;padding:8px 16px;cursor:pointer;font-size:16px}
      .arb button:hover:not(:disabled){background:rgba(255,214,120,.16)}
      .arb button.on{background:rgba(255,214,120,.28);border-color:#ffd678}
      .arb .bd{position:relative;flex:1;display:flex;gap:8px;min-height:0}
      .arb .st{flex:1;overflow-y:auto;overflow-x:hidden;min-width:0;scrollbar-width:thin;scrollbar-color:rgba(255,214,120,.55) transparent}
      .arb .st::-webkit-scrollbar{width:10px}
      .arb .st::-webkit-scrollbar-track{background:rgba(255,214,120,.05);border-radius:5px;margin:34px 0 6px}
      .arb .st::-webkit-scrollbar-thumb{background:linear-gradient(180deg,rgba(255,214,120,.65),rgba(200,160,80,.5));border-radius:5px;border:2px solid rgba(14,12,24,.86)}
      .arb .st::-webkit-scrollbar-thumb:hover{background:#ffd678}
      .arb table{border-collapse:collapse;width:100%;table-layout:fixed}
      .arb th{position:sticky;top:0;z-index:2;background:rgba(20,17,32,.98);font-weight:normal;font-size:16px;letter-spacing:.08em;text-transform:uppercase;padding:12px 0;color:rgba(242,236,220,.7);border-bottom:1px solid rgba(255,214,120,.25)}
      .arb th:first-child{border-top-left-radius:8px}
      .arb th:last-child{border-top-right-radius:8px}
      .arb th.cour{color:#ffd678}
      .arb td{padding:0;height:104px;text-align:center;vertical-align:middle;border-bottom:1px solid rgba(255,214,120,.08)}
      .arb td.age{border-left:1px solid rgba(255,214,120,.08)}
      .arb tr.grp td{height:30px;text-align:left;padding-left:12px;font-size:14px;letter-spacing:.1em;text-transform:uppercase;color:#ffd678;background:rgba(255,214,120,.05)}
      .arb td.nm{width:190px;text-align:left;position:relative;padding-left:14px}
      .arb td.nm div{display:flex;align-items:center;gap:6px;font-size:16px;line-height:1.15}
      .arb td.nm.fils{padding-left:40px}
      .arb td.nm.fils:before{content:"";position:absolute;left:22px;top:-1px;height:50%;width:12px;border-left:1px solid rgba(255,214,120,.45);border-bottom:1px solid rgba(255,214,120,.45);border-bottom-left-radius:6px}
      .arb .nd{position:relative;display:inline-flex;flex-direction:column;align-items:center;gap:3px;background:none!important;border:0!important;padding:2px;cursor:pointer}
      .arb .nd .rd{position:relative;width:60px;height:60px;border-radius:8px;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);display:flex;align-items:center;justify-content:center}
      .arb .nd .rm{position:absolute;right:-9px;top:-8px;min-width:23px;height:23px;border-radius:12px;background:#1c1830;border:1px solid rgba(255,214,120,.45);font-size:13px;font-weight:bold;line-height:21px;text-align:center;padding:0 2px;box-sizing:border-box}
      .arb .nd.acq .rd{border-color:#ffd678;background:rgba(255,214,120,.16);box-shadow:0 0 10px rgba(255,214,120,.35)}
      .arb .nd.acq .rm{border-color:#ffd678;color:#ffd678}
      .arb .nd.dis .rd{border-color:rgba(242,236,220,.9)}
      .arb .nd.enc .rd{border-color:#8fd0ff;box-shadow:0 0 12px rgba(143,208,255,.55);animation:rchp 1.6s ease-in-out infinite}
      @keyframes rchp{50%{box-shadow:0 0 4px rgba(143,208,255,.2)}}
      .arb small.enc{color:#8fd0ff}
      .arb .nd.sel .rd{box-shadow:0 0 0 2px #ffd678}
      .arb .pz{display:flex;gap:6px;justify-content:center;font-size:13px;font-weight:bold;flex-wrap:wrap;row-gap:2px}
      .arb .pz i.br{flex-basis:100%;height:0}
      .arb .pz span{display:inline-flex;align-items:center;gap:1px}
      .arb .pz span.non{filter:grayscale(1);opacity:.55}
      .arb .nd.acq .pz{visibility:hidden}
      .arb .fi{width:250px;padding:14px;display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center;overflow:auto}
      .arb .fi h3{margin:0;font-weight:normal;font-size:19px}
      .arb .fi p{margin:0;opacity:.9}
      .arb .fi small{opacity:.65}
      .arb .fi .pz{font-size:16px;gap:10px}
      .arb .fi .tt{width:100%;margin:2px 0 -2px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;opacity:.6}
      .arb .fi hr{width:80%;border:0;border-top:1px solid rgba(255,214,120,.35);margin:4px 0}
      .arb .pz span.cr svg{display:block}
      .arb .nd .pz{min-height:18px}
      .arb .nd .ord{position:absolute;left:-9px;top:-8px;min-width:23px;height:23px;border-radius:12px;background:#12324a;border:1px solid #8fd0ff;color:#cfeaff;font-size:13px;font-weight:bold;line-height:21px;text-align:center}
      .arb .nd.ver{opacity:.55}
      .arb .nd.ver .rd{background:repeating-linear-gradient(135deg,rgba(14,12,24,.74) 0 6px,rgba(242,236,220,.045) 6px 8px);border-style:dashed;border-color:rgba(242,236,220,.3)}
      .arb .nd.cher .rd{border-color:rgba(255,154,60,.7)}
      .arb .fl{width:100%;display:flex;flex-direction:column;gap:10px;align-items:stretch}
      .arb .fl .tt{text-align:center}
      .arb .fl .it{position:relative;display:flex;align-items:center;gap:10px;padding:8px;border-radius:8px;background:rgba(10,8,18,.5);border:1px solid rgba(255,214,120,.45);text-align:left}
      .arb .fl .it.vide{border-style:dashed;border-color:rgba(255,214,120,.22);min-height:56px;background:none}
      .arb .fl .it.c{border-color:#8fd0ff;box-shadow:0 0 10px rgba(143,208,255,.35)}
      .arb .fl .it b{position:absolute;left:-8px;top:-8px;width:20px;height:20px;border-radius:10px;background:#1c1830;border:1px solid rgba(255,214,120,.6);font-size:12px;line-height:18px;text-align:center;color:#ffd678}
      .arb .fl .it .tx{flex:1;display:flex;flex-direction:column;gap:4px;min-width:0}
      .arb .fl .it .tx span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .arb .fl .it .jg{height:6px;border-radius:3px;background:rgba(242,236,220,.15);overflow:hidden}
      .arb .fl .it .jg i{display:block;height:6px;background:#8fd0ff}
      .arb .fl .it button.x{padding:2px 8px!important;font-size:14px}
      .arb .fi .tete{display:flex;align-items:center;gap:12px;width:100%;text-align:left}
      .arb .fi .tete .ic{position:relative;flex:none}
      .arb .fi .tete .ic .rm{position:absolute;right:-6px;top:-6px;min-width:24px;height:24px;border-radius:12px;background:#1c1830;border:1px solid #ffd678;color:#ffd678;font-size:13px;font-weight:bold;line-height:22px;text-align:center}
      .arb .fi .tete small{display:block;opacity:.7;font-size:13px;margin-top:2px}
      .arb .fi .lc{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap}
      .arb .fi > button{width:100%;padding:9px 12px;font-size:16px}
      .arb th:first-child{width:190px}
      @media (max-height:520px){.arb td{height:90px}.arb th:first-child{width:118px}.arb td.nm{width:118px;box-sizing:border-box;padding:0 8px 0 8px;overflow:hidden}.arb td.nm.fils{padding-left:22px}.arb td.nm.fils:before{left:9px;width:8px}.arb td.nm div{gap:5px;font-size:15px}.arb td.nm div > :first-child{width:16px!important;height:16px!important;flex:none}.arb td.nm span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-width:0;overflow-wrap:anywhere;hyphens:auto}.arb td.age .nd{margin:0 6px}.arb .nd .pz{font-size:14px;font-weight:bold}.arb .nd .pz b{color:#ffd678}.arb .nd .pz span.non{filter:none;opacity:1}.arb .nd .pz span.non b{color:#ff8a70}.arb .nd.ver .pz b{color:#9a95a8}.arb .nd.ver .pz span{filter:grayscale(1);opacity:.7}.arb .fl .it .tx span{font-size:15px}.arb .fl .it .jg,.arb .fl .it .jg i{height:8px;border-radius:4px}.arb th{font-size:13px;letter-spacing:.04em;padding:9px 0}.arb td.age .nd{max-width:calc(100% - 12px)}.arb .nd .pz{flex-wrap:wrap;gap:0 6px;line-height:1.15}.arb .fi{width:190px;padding:10px}.arb .nd .rd{width:56px;height:56px}}
      /* D422 (Thomas, 2026-12-31 22 h 42) : au téléphone, arbre un peu dézoomé et fiche de droite sans défilement */
      @media (max-height:520px){
      body:has(.arb.on) .jnb{visibility:hidden!important}
      .arb .hd{min-height:42px;padding:4px 8px 4px 14px;gap:8px}.arb .hd h2{font-size:18px}.arb .hd button{padding:6px 15px;font-size:15px}
      .arb th{padding:5px 0;font-size:12px}.arb tr.grp td{height:22px;font-size:12px}
      .arb td{height:67px}.arb td.nm div{font-size:14px}
      .arb .nd{gap:1px;padding:1px}.arb .nd .rd{width:44px;height:44px;border-radius:7px}.arb .nd .rd > canvas{width:39px!important;height:39px!important}
      .arb .nd .rm,.arb .nd .ord{min-width:18px;height:18px;border-radius:9px;font-size:11px;line-height:16px;top:-6px;right:-7px}.arb .nd .ord{right:auto;left:-7px}
      .arb .nd .pz{min-height:16px;font-size:13px}
      .arb .fi{width:216px;padding:8px 10px;gap:5px}.arb .fi h3{font-size:17px;line-height:1.15}
      .arb .fi .tete{gap:12px}.arb .fi .tete .ic canvas{width:42px!important;height:42px!important}.arb .fi .tete .ic .rm{min-width:20px;height:20px;font-size:12px;line-height:18px}.arb .fi .tete small{font-size:12px;margin-top:0}
      .arb .fi .tt{display:none}.arb .fi .fl .tt{display:block;margin:0;font-size:12px}.arb .fi hr{margin:1px 0}
      .arb .fi .lc{gap:3px 12px}.arb .fi .pz{font-size:15px;gap:2px 8px}
      .arb .fi p{font-size:14px;line-height:1.2}.arb .fi small{font-size:12.5px;line-height:1.2}
      .arb .fi .debf{gap:4px 10px;margin:1px 0;flex-wrap:wrap}.arb .fi .debf canvas{width:24px!important;height:24px!important}.arb .fi .debf small{font-size:11.5px}.arb .fi .debf span{gap:3px;flex-direction:row}
      .arb .fi .etat:has(~ button){display:none}.arb td.age{padding:4px 0 2px;box-sizing:border-box}
      .arb .fi > button{padding:7px 8px;font-size:15px;margin-top:auto;flex:none}
      .arb .fl{gap:8px}.arb .fl .it{padding:6px 8px;box-sizing:border-box;min-height:58px}.arb .fl .it > canvas{width:34px!important;height:34px!important}
      }
      @media (max-height:380px){.arb .fi{gap:3px}.arb .fi hr{display:none}}
      @media (max-height:520px) and (max-width:760px){.arb .fi{width:158px}.arb th{font-size:12px;letter-spacing:.02em}}`;
    document.head.appendChild(css);
    this.root.className = "arb";
    const hd = document.createElement("div");
    hd.className = "hd w";
    const h2 = document.createElement("h2");
    h2.textContent = tr("Recherche");
    hd.append(h2);
    for (const k of ONGLETS) {
      const b = document.createElement("button");
      b.textContent = tr(ONGLET_NOM[k]);
      b.dataset.ong = k;
      b.onclick = () => {
        this.onglet = k;
        this.choisi = null;
        this.render();
      };
      this.onglets.push(b);
      hd.appendChild(b);
    }
    this.fileEl.className = "fq";
    // C373 : la file ne se lit plus en petit dans l'en-tête, mais en grand à droite (et en jeu sous Domaine)
    const close = document.createElement("button");
    close.textContent = "✕";
    close.title = tr("Fermer");
    close.onclick = () => this.fermer();
    hd.append(close);
    const bd = document.createElement("div");
    bd.className = "bd";
    this.stage.className = "st w";
    this.fiche.className = "fi w";
    bd.append(this.stage, this.fiche);
    this.root.append(hd, bd);
    document.body.appendChild(this.root);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.ouvert) this.fermer();
    });
  }

  /** Âge atteint (ligne « Âges de la colonie »). */
  get age(): number {
    return Math.max(1, niveauLigne(this.acquis, "age"));
  }

  ouvrir(rx: number, ry: number, rw: number, rh: number): void {
    // fenêtre large : du bord gauche des widgets (pleine lune, objectif) à la roue crantée (Thomas, 2026-12-16 soir)
    const R = (sel: string) => Array.from(document.querySelectorAll<HTMLElement>(sel)).map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
    const haut = R(".bdo .wid").filter((r) => r.top < ry + rh / 3);
    const bas = R(".res, .obj").filter((r) => r.top > ry + rh / 2);
    const m = 10;
    const left = haut.length ? Math.min(...haut.map((r) => r.left)) : rx + m;
    const right = haut.length ? Math.max(...haut.map((r) => r.right)) : rx + rw - m;
    const top = (haut.length ? Math.max(...haut.map((r) => r.bottom)) : ry) + 8;
    // D422 : au téléphone, la barre d'objectif et la cloche s'effacent sous l'arbre, il descend donc jusqu'en bas
    const bottom = (modeTelephone() ? ry + rh - zonesSures().b : bas.length ? Math.min(...bas.map((r) => r.top)) : ry + rh) - 8;
    const s = this.root.style;
    s.left = `${left}px`;
    s.top = `${top}px`;
    s.width = `${Math.max(320, right - left)}px`;
    s.height = `${Math.max(240, bottom - top)}px`;
    ouvrirSeul("arbre");
    this.horloge.bloquer("arbre", true);
    this.ouvert = true;
    this.root.classList.add("on");
    this.render();
  }

  fermer(): void {
    this.ouvert = false;
    this.root.classList.remove("on");
    this.horloge.bloquer("arbre", false);
  }

  /** D453 (Thomas, 2027-01-01) : l'arbre s'ouvre sur cette recherche, sa fiche déjà dépliée à droite. */
  ouvrirSur(t: Techno, rx: number, ry: number, rw: number, rh: number): void {
    this.onglet = t.onglet;
    this.choisi = t;
    this.dernierToucher = null;
    // le même toucher finit en « clic » sur la pastille apparue sous le doigt : il ne doit rien choisir d'autre
    const avaler = (e: Event): void => { e.stopPropagation(); e.preventDefault(); };
    this.root.addEventListener("click", avaler, true);
    setTimeout(() => this.root.removeEventListener("click", avaler, true), 350);
    this.ouvrir(rx, ry, rw, rh);
    const b = this.stage.querySelector<HTMLElement>(`[data-id="${t.id}"]`);
    if (b) this.stage.scrollTop += b.getBoundingClientRect().top + b.offsetHeight / 2 - this.stage.getBoundingClientRect().top - this.stage.clientHeight / 2;
  }

  basculer(rx: number, ry: number, rw: number, rh: number): void {
    if (this.ouvert) this.fermer();
    else this.ouvrir(rx, ry, rw, rh);
  }

  /** Avance la recherche en cours ; rend son id quand elle s'achève. */
  avancer(jour: number): string | null {
    const r = this.enCours;
    if (!r) { this.suivante(); return null; }
    if (jour < r.fin) return null;
    this.enCours = null;
    this.acquis.add(r.id);
    this.quandAcquis?.(r.id);
    this.suivante();
    if (this.ouvert) this.render();
    return r.id;
  }

  /** C331 : démarre la première recherche de la file si elle est payable ; une recherche devenue impossible en sort. */
  private suivante(): void {
    while (!this.enCours && this.file.length) {
      const t = TECHNOS.find((x) => x.id === this.file[0]);
      if (!t || this.acquis.has(t.id) || this.etat(t) !== "dis") { this.file.shift(); continue; }
      if (!this.lancer(t)) return;
      this.file.shift();
      if (this.ouvert) this.render();
    }
  }

  private dernierToucher: { id: string; t: number } | null = null;

  /** C331 : mettre une recherche en file d'attente (3 en tout avec celle en cours). */
  mettreEnFile(t: Techno): boolean {
    if (!this.enCours || this.enCours.id === t.id || this.file.includes(t.id) || this.file.length >= 2 || (this.etat(t) !== "dis" && !this.apresFile(t))) return false;
    this.file.push(t.id);
    if (this.ouvert) this.render();
    return true;
  }

  private renderFile(): void {
    this.fileEl.replaceChildren();
    if (!this.enCours && !this.file.length) return;
    const lab = document.createElement("span");
    lab.textContent = tr("File :");
    lab.style.opacity = "0.8";
    this.fileEl.appendChild(lab);
    const ids = [...(this.enCours ? [this.enCours.id] : []), ...this.file];
    ids.forEach((id, i) => {
      const t = TECHNOS.find((x) => x.id === id);
      if (!t) return;
      const ch = document.createElement("span");
      ch.className = "ch";
      ch.title = nomT(t);
      const n = document.createElement("b");
      n.textContent = String(i + 1);
      ch.append(n, icone(t.picto, 22, "couleur"));
      if (i === 0 && this.enCours) {
        const jg = document.createElement("span");
        jg.className = "jg";
        const f = document.createElement("i");
        f.style.width = `${Math.round((this.progres(this.horloge.jour) ?? 0) * 100)}%`;
        jg.appendChild(f);
        ch.appendChild(jg);
      } else {
        const x = document.createElement("button");
        x.textContent = "✕";
        x.title = tr("Retirer de la file");
        x.onclick = (e) => { e.stopPropagation(); this.file = this.file.filter((k) => k !== id); this.render(); };
        ch.appendChild(x);
      }
      this.fileEl.appendChild(ch);
    });
  }

  /**
   * C373 (Thomas, 2026-12-20 9 h 40 et 15 h 47) : en jeu, les recherches en cours et en file, en carrés empilés à
   * gauche du bouton Domaine ; un toucher les sépare, chacune en file avec sa croix pour l'annuler.
   */
  placerPile(droite: number, haut: number, taille: number): void {
    const p = this.pile;
    if (!p.isConnected) {
      p.className = "rpile";
      const st = document.createElement("style");
      st.textContent = `.rpile{position:fixed;z-index:9;display:flex;flex-direction:row-reverse;align-items:flex-start;cursor:pointer}
.rpile .sq{position:relative;box-sizing:border-box;border-radius:8px;background:rgba(14,12,24,.86);border:1px solid rgba(255,214,120,.55);display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,.5);transition:margin .25s ease}
.rpile .sq.c{border-color:#8fd0ff;box-shadow:0 0 10px rgba(143,208,255,.45)}
.rpile .sq .jg{position:absolute;left:4px;right:4px;bottom:3px;height:6px;border-radius:2px;background:rgba(242,236,220,.15);overflow:hidden}
.rpile .sq .jg i{display:block;height:6px;background:#8fd0ff}
.rpile .sq .x{position:absolute;right:-7px;top:-7px;width:20px;height:20px;border-radius:10px;border:1px solid rgba(255,214,120,.6);background:#2a1a1a;color:#ffb0a0;font:12px Georgia,serif;line-height:18px;text-align:center;padding:0;cursor:pointer}
.rpile .sq .n{position:absolute;left:-7px;top:-7px;width:19px;height:19px;border-radius:10px;background:#1c1830;border:1px solid rgba(255,214,120,.6);color:#ffd678;font:bold 13px Georgia,serif;line-height:17px;text-align:center}`;
      document.head.appendChild(st);
      document.body.appendChild(p);
      p.onclick = () => { this.pileOuverte = !this.pileOuverte; this.pileSig = ""; };
    }
    const ids = [...(this.enCours ? [this.enCours.id] : []), ...this.file];
    p.style.display = ids.length && !this.ouvert ? "flex" : "none";
    if (!ids.length) { this.pileOuverte = false; return; }
    const c = Math.round(taille);
    p.style.left = `${Math.round(droite - (this.pileOuverte ? ids.length * (c + 10) : c + (ids.length - 1) * 6))}px`;
    p.style.top = `${Math.round(haut)}px`;
    const pr = Math.round((this.progres(this.horloge.jour) ?? 0) * 100);
    const sig = `${ids.join(",")}|${this.pileOuverte}|${c}|${this.enCours ? pr : -1}`;
    if (sig === this.pileSig) return;
    this.pileSig = sig;
    p.replaceChildren();
    ids.forEach((id, i) => {
      const t = TECHNOS.find((x) => x.id === id);
      if (!t) return;
      const q = document.createElement("div");
      const enCours = i === 0 && !!this.enCours;
      q.className = enCours ? "sq c" : "sq";
      q.style.width = q.style.height = `${c}px`;
      q.style.zIndex = String(10 - i);
      // fermée : les carrés se recouvrent (décalés de 6 px) ; ouverte : côte à côte, avec un écart
      q.style.marginRight = i === 0 ? "0" : this.pileOuverte ? "10px" : `${-c + 6}px`;
      q.style.marginTop = this.pileOuverte || i === 0 ? "0" : `${i * 4}px`;
      q.appendChild(icone(t.picto, Math.round(c * 0.7), "couleur"));
      q.title = nomT(t);
      if (enCours) {
        const jg = document.createElement("span");
        jg.className = "jg";
        const fi = document.createElement("i");
        fi.style.width = `${pr}%`;
        jg.appendChild(fi);
        q.appendChild(jg);
      }
      if (this.pileOuverte) {
        const n = document.createElement("span");
        n.className = "n";
        n.textContent = String(i + 1);
        q.appendChild(n);
        if (!enCours) {
          const x = document.createElement("button");
          x.className = "x";
          x.textContent = "✕";
          x.title = tr("Retirer de la file");
          x.onclick = (e) => { e.stopPropagation(); this.file = this.file.filter((k) => k !== id); this.pileSig = ""; };
          q.appendChild(x);
        }
      }
      p.appendChild(q);
    });
  }

  /** Avancement de la recherche en cours (0 à 1), ou null. */
  progres(jour: number): number | null {
    const r = this.enCours;
    return r ? Math.min(1, Math.max(0, (jour - r.debut) / (r.fin - r.debut))) : null;
  }

  /** Prochain passage d'âge, proposé aussi dans la roue de la citadelle (Thomas, 2026-12-18, C116). */
  ageSuivant(): { t: Techno; raison?: string; cases?: { n: number; a: number } } | null {
    const t = prochainAge(this.acquis);
    if (!t) return null;
    let raison: string | undefined;
    if (this.enCours) raison = this.enCours.id === t.id ? tr("Recherche en cours") : tr("Une recherche à la fois");
    else if (this.bloquee(t)) raison = tr("Pas dans ce chapitre.");
    else if (this.etat(t) !== "dis") raison = !this.assezDeCases(t) ? tr("{n} régions requises").replace("{n}", String(this.casesPour(t.age))) : tr("Recherches requises");
    // C245 (Thomas, 2026-12-19 13 h 48) : la condition de cases se voit (picto case revendiquée), comme les coûts
    const n = this.casesPour(t.age), a = this.lien.cases?.() ?? 0;
    return { t, raison, cases: a < n ? { n, a } : undefined };
  }

  /** Prix d'une recherche ; rien si le régent l'offre (D454). */
  prixDe(t: Techno): Prix {
    return this.lien.offerte?.(t) ? {} : t.prix;
  }

  /** Lance une recherche (paie le prix) ; faux si impossible. */
  lancer(t: Techno): boolean {
    if (this.enCours || this.etat(t) !== "dis" || !this.lien.payer(t.prix, t)) return false;
    const j = this.horloge.jour;
    this.enCours = { id: t.id, debut: j, fin: j + dureeRecherche(t) };
    if (this.ouvert) this.render();
    return true;
  }

  /** C315 : cases demandées pour passer un âge, réglables par mission (champ cases_age du scénario). */
  casesAge: Record<number, number> = {};
  casesPour(age: number): number {
    return this.casesAge[age] ?? CASES_AGE[age] ?? 0;
  }

  /** Recherches impossibles dans la mission en cours (s02 rév. 18, Thomas 2026-12-19 10 h 29). */
  bloquees: { onglets?: string[]; ids?: string[] } = {};
  bloquee(t: Techno): boolean {
    return !!this.bloquees.ids?.includes(t.id) || !!this.bloquees.onglets?.includes(t.onglet);
  }

  /** C379 : la recherche peut-elle partir (ou entrer en file) maintenant ? */
  disponible(t: Techno): boolean {
    return this.etat(t) === "dis" && this.enCours?.id !== t.id && !this.file.includes(t.id) && (!this.enCours || this.file.length < 2);
  }
  /** D256 : recherche qui sera possible dès que celles déjà lancées ou en file seront finies (Tour de guet derrière le
   * Brasero). */
  apresFile(t: Techno): boolean {
    if (this.acquis.has(t.id) || this.bloquee(t) || t.age > this.age || !this.assezDeCases(t)) return false;
    const vient = (r: string) => this.acquis.has(r) || this.enCours?.id === r || this.file.includes(r);
    return t.requis.every(vient) && !t.requis.every((r) => this.acquis.has(r));
  }
  /** C379 : déjà lancée ou en file. */
  prevue(t: Techno): boolean {
    return this.enCours?.id === t.id || this.file.includes(t.id);
  }

  private etat(t: Techno): "acq" | "dis" | "ver" {
    if (this.acquis.has(t.id)) return "acq";
    if (this.bloquee(t)) return "ver";
    const age = t.ligne === "age" ? t.age - 1 : t.age;
    return t.requis.every((r) => this.acquis.has(r)) && age <= this.age && this.assezDeCases(t) ? "dis" : "ver";
  }

  /** Passage d'âge : assez de cases possédées ? */
  private assezDeCases(t: Techno): boolean {
    return t.ligne !== "age" || (this.lien.cases?.() ?? 999) >= (this.casesPour(t.age));
  }

  /** C232 : picto « case revendiquée » R2 (parcelle bornée, fanion or ; fil PICTOS, 2026-12-19). */
  private caseEl(n: number, taille: number): HTMLSpanElement {
    const s = document.createElement("span");
    s.className = "cr";
    const a = this.lien.cases?.() ?? 0;
    if (a < n) s.classList.add("non");
    s.title = tr("Régions revendiquées");
    s.appendChild(icone("revendiquee", taille, "couleur"));
    const b = document.createElement("b");
    b.textContent = String(n);
    s.appendChild(b);
    return s;
  }

  private prixEl(p: Prix, taille: number, cases = 0): HTMLDivElement {
    const d = document.createElement("div");
    d.className = "pz";
    const st = this.lien.stocks();
    // D282 (Thomas, 29/12 : château de l'Âge IV décentré par ses coûts) : plus de 3 prix, deux lignes, les ressources
    // en haut, l'or et les régions en dessous
    const nb = STOCKS.filter((k) => p[k]).length + (cases > 0 ? 1 : 0);
    const deuxLignes = nb > 3 && !!p.or && STOCKS.some((k) => k !== "or" && p[k]);
    const ordre = deuxLignes ? [...STOCKS.filter((k) => k !== "or"), "or" as Stock] : STOCKS;
    for (const k of ordre) {
      const v = p[k];
      if (!v) continue;
      if (deuxLignes && k === "or") { const br = document.createElement("i"); br.className = "br"; d.appendChild(br); }
      const s = document.createElement("span");
      if (st[k] < v) s.className = "non";
      marquerPrix(s, k, v);
      s.title = tr(NOM_STOCK[k]);
      const b = document.createElement("b");
      b.textContent = String(v);
      s.append(icone(PICTO_STOCK[k], taille, "couleur"), b);
      d.appendChild(s);
    }
    if (cases > 0) d.appendChild(this.caseEl(cases, taille + 2));
    return d;
  }

  private render(): void {
    this.renderFile();
    this.onglets.forEach((b, i) => {
      b.classList.toggle("on", ONGLETS[i] === this.onglet);
      // onglet entièrement bloqué dans la mission : grisé (on peut encore le regarder)
      b.style.opacity = this.bloquees.onglets?.includes(ONGLETS[i]) ? "0.45" : "";
    });
    const scroll = this.stage.scrollTop;
    this.stage.innerHTML = "";
    const tab = document.createElement("table");
    const hr = document.createElement("tr");
    hr.appendChild(document.createElement("th"));
    for (let a = 1; a <= 5; a++) {
      const th = document.createElement("th");
      th.textContent = tr(AGE_NOM[a]);
      if (a === this.age) th.className = "cour";
      hr.appendChild(th);
    }
    tab.appendChild(hr);
    const lignes = LIGNES.filter((l) => l.onglet === this.onglet && (!l.maladie || this.lien.maladie?.()));
    // ordre : chaque ligne suivie des lignes qui en dépendent
    const ordre: Ligne[] = [];
    const poser = (l: Ligne): void => {
      ordre.push(l);
      for (const f of lignes.filter((x) => x.parent === l.id)) poser(f);
    };
    for (const l of lignes.filter((x) => !x.parent || !lignes.some((y) => y.id === x.parent))) poser(l);
    let groupe = "";
    for (const l of ordre) {
      if (l.groupe !== groupe && this.onglet !== "societe") {
        groupe = l.groupe;
        const g = document.createElement("tr");
        g.className = "grp";
        const td = document.createElement("td");
        td.colSpan = 6;
        td.textContent = tr(l.groupe);
        g.appendChild(td);
        tab.appendChild(g);
      }
      const ligne = document.createElement("tr");
      const nm = document.createElement("td");
      nm.className = l.parent ? "nm fils" : "nm";
      const dv = document.createElement("div");
      const ns = document.createElement("span");
      ns.textContent = tr(l.nom);
      dv.append(icone(l.pictos?.[0] ?? l.picto, 26, "couleur"), ns);
      nm.appendChild(dv);
      ligne.appendChild(nm);
      const techs = TECHNOS.filter((t) => t.ligne === l.id);
      for (let a = 1; a <= 5; a++) {
        const td = document.createElement("td");
        td.className = "age";
        for (const t of techs.filter((x) => x.age === a)) td.appendChild(this.pastille(t));
        ligne.appendChild(td);
      }
      tab.appendChild(ligne);
    }
    this.stage.appendChild(tab);
    this.stage.scrollTop = scroll;
    this.renderFiche();
  }

  private pastille(t: Techno): HTMLButtonElement {
    const e = this.etat(t);
    const b = document.createElement("button");
    b.className = `nd ${e}${this.choisi === t ? " sel" : ""}${this.enCours?.id === t.id ? " enc" : ""}`;
    b.title = nomT(t);
    b.dataset.id = t.id;
    const rd = document.createElement("div");
    rd.className = "rd";
    rd.appendChild(icone(t.picto, 50, "couleur", e === "ver" ? 0.7 : 1));
    const rm = document.createElement("span");
    rm.className = "rm";
    rm.textContent = ROMAIN[t.niveau];
    rd.appendChild(rm);
    // C377 (Thomas, 2026-12-20 16 h 03) : l'ordre de la file se lit sur les pastilles (1 = en cours, 2, 3)
    const rang = this.enCours?.id === t.id ? 0 : this.file.indexOf(t.id) + (this.enCours ? 1 : 0);
    if (this.enCours?.id === t.id || this.file.includes(t.id)) {
      const o = document.createElement("span");
      o.className = "ord";
      o.textContent = String(rang + 1);
      rd.appendChild(o);
    }
    // C377 : « trop cher » (disponible mais pas les moyens) ne se confond plus avec « inaccessible » (raturé)
    if (e === "dis" && this.enCours?.id !== t.id && !STOCKS.every((k) => (this.prixDe(t)[k] ?? 0) <= this.lien.stocks()[k])) b.classList.add("cher");
    b.append(rd, this.prixEl(this.prixDe(t), 16, t.ligne === "age" ? this.casesPour(t.age) : 0));
    // ce qu'un âge ouvre n'est plus sous le bouton (frise trop chargée) mais dans la fiche à droite (Thomas, 2026-12-17 20 h 33)
    b.onclick = () => {
      // C367 (Thomas, 2026-12-20 15 h 31) : deux touchers rapides = lancer la recherche, ou la mettre en file d'attente
      const maintenant = performance.now();
      if (this.dernierToucher && this.dernierToucher.id === t.id && maintenant - this.dernierToucher.t < 450) {
        this.dernierToucher = null;
        this.choisi = t;
        if (!this.enCours) this.lancer(t);
        else this.mettreEnFile(t);
        this.render();
        return;
      }
      this.dernierToucher = { id: t.id, t: maintenant };
      this.choisi = this.choisi === t ? null : t;
      this.render();
    };
    return b;
  }

  /** C373 : la file d'attente en grand dans la colonne de droite : en cours (jauge, jours), puis les suivantes (✕). */
  private fileGrande(): HTMLElement {
    const d = document.createElement("div");
    d.className = "fl";
    const tt = document.createElement("div");
    tt.className = "tt";
    tt.textContent = tr("File d'attente");
    d.appendChild(tt);
    const ids = [...(this.enCours ? [this.enCours.id] : []), ...this.file];
    for (let i = 0; i < 3; i++) {
      const it = document.createElement("div");
      const t = TECHNOS.find((x) => x.id === ids[i]);
      if (!t) {
        it.className = "it vide";
        d.appendChild(it);
        continue;
      }
      const enCours = i === 0 && !!this.enCours;
      it.className = enCours ? "it c" : "it";
      const n = document.createElement("b");
      n.textContent = String(i + 1);
      const tx = document.createElement("div");
      tx.className = "tx";
      const nom = document.createElement("span");
      nom.textContent = nomT(t);
      tx.appendChild(nom);
      it.append(n, icone(t.picto, 40, "couleur"), tx);
      if (enCours && this.enCours) {
        const jg = document.createElement("div");
        jg.className = "jg";
        const fi = document.createElement("i");
        fi.style.width = `${Math.round((this.progres(this.horloge.jour) ?? 0) * 100)}%`;
        jg.appendChild(fi);
        tx.append(jg);
      } else {
        const x = document.createElement("button");
        x.className = "x";
        x.textContent = "✕";
        x.title = tr("Retirer de la file");
        const id = t.id;
        x.onclick = (e) => { e.stopPropagation(); this.file = this.file.filter((k) => k !== id); this.render(); };
        it.appendChild(x);
      }
      it.onclick = () => { this.choisi = t; this.render(); };
      d.appendChild(it);
    }
    return d;
  }

  private renderFiche(): void {
    const f = this.fiche;
    f.innerHTML = "";
    const t = this.choisi;
    // C373 (Thomas, 2026-12-20 15 h 47) : plus de texte d'aide ici ; sans pastille choisie, la file d'attente en grand
    if (!t) {
      f.appendChild(this.fileGrande());
      return;
    }
    const h = document.createElement("h3");
    h.textContent = nomT(t);
    const p = document.createElement("p");
    p.textContent = tr(t.desc);
    const e = this.etat(t);
    const st = document.createElement("small");
    st.className = "etat";
    if (e === "acq") st.textContent = tr("Acquise");
    else if (e === "dis") st.textContent = tr("Disponible");
    else if (this.bloquee(t)) st.textContent = `🔒 ${tr("Pas dans ce chapitre.")}`;
    else if (!t.requis.every((r) => this.acquis.has(r))) st.textContent = `${tr("Demande")} : ${t.requis.map((r) => nomT(TECHNOS.find((x) => x.id === r)!)).join(", ")}`;
    else if (!this.assezDeCases(t)) st.textContent = `${tr("Demande")} : ${tr("{n} régions revendiquées").replace("{n}", String(this.casesPour(t.age)))} (${this.lien.cases?.() ?? 0} / ${this.casesPour(t.age)})`;
    else st.textContent = `${tr("Demande")} : ${tr(AGE_NOM[t.ligne === "age" ? t.age - 1 : t.age])}`;
    // C373 : en-tête de fiche : la pastille avec son niveau, le nom, l'âge
    const tete = document.createElement("div");
    tete.className = "tete";
    const ic = document.createElement("div");
    ic.className = "ic";
    ic.appendChild(icone(t.picto, 64, "couleur"));
    if (t.ligne !== "age") {
      const rm = document.createElement("span");
      rm.className = "rm";
      rm.textContent = ROMAIN[t.niveau];
      ic.appendChild(rm);
    }
    const nm = document.createElement("div");
    const ag = document.createElement("small");
    ag.textContent = tr(AGE_NOM[t.age]);
    nm.append(h, ag);
    tete.append(ic, nm);
    f.append(tete);
    // C232 (Thomas, 2026-12-19) : la fiche rappelle le coût (ressources + cases revendiquées), puis un trait,
    // puis ce que la recherche apporte
    const nCases = t.ligne === "age" ? this.casesPour(t.age) : 0;
    if (e !== "acq") {
      const tc = document.createElement("div");
      tc.className = "tt";
      tc.textContent = tr("Coût");
      const lc = document.createElement("div");
      lc.className = "lc";
      // D430 (Thomas, 31/12 : « retire toujours les durées des menus ») : ni durée ni jours restants dans l'arbre
      lc.append(this.prixEl(this.prixDe(t), 22, nCases));
      f.append(tc, lc);
    }
    if (e !== "acq") f.appendChild(document.createElement("hr"));
    const ta = document.createElement("div");
    ta.className = "tt";
    ta.textContent = tr("Apporte");
    f.append(ta, p);
    if (t.ligne === "age" && DEBLOQUE_AGE[t.age]?.length) {
      const d = document.createElement("div");
      d.className = "debf";
      for (const x of DEBLOQUE_AGE[t.age]) {
        const it = document.createElement("span");
        const lb = document.createElement("small");
        lb.textContent = tr(x.nom);
        it.append(icone(x.picto, 30, "couleur", 0.75), lb);
        d.appendChild(it);
      }
      f.appendChild(d);
    }
    f.appendChild(st);
    if (this.enCours?.id === t.id) {
      const pr = this.progres(this.horloge.jour) ?? 0;
      const s = document.createElement("small");
      s.className = "enc";
      s.textContent = `${tr("Recherche en cours")} · ${Math.round(pr * 100)} %`;
      f.appendChild(s);
    } else if (e === "dis") {
      const st2 = this.lien.stocks();
      const ok = STOCKS.every((k) => (this.prixDe(t)[k] ?? 0) <= st2[k]);
      const b = document.createElement("button");
      b.textContent = tr("Rechercher");
      const occupe = !!this.enCours;
      const rang = this.file.indexOf(t.id);
      if (occupe) {
        // C331 : file d'attente, payée au démarrage
        if (rang >= 0) {
          b.textContent = tr("En file d'attente ({n}e)").replace("{n}", String(rang + 2));
          b.disabled = true;
          b.style.opacity = "0.6";
        } else if (this.file.length >= 2) {
          b.textContent = tr("File d'attente pleine");
          b.disabled = true;
          b.style.opacity = "0.45";
        } else {
          b.textContent = tr("Mettre en file d'attente ({n}e)").replace("{n}", String(this.file.length + 2));
          b.onclick = () => { this.mettreEnFile(t); };
        }
        // C339 (Thomas, 2026-12-20 9 h 48) : dire quelle recherche occupe déjà les savants, et sur quel onglet elle se trouve
        const ec = TECHNOS.find((x) => x.id === this.enCours?.id);
        if (ec) {
          const s = document.createElement("small");
          s.className = "enc";
          s.textContent = tr("Déjà en cours : {r} ({p} %)").replace("{r}", nomT(ec)).replace("{p}", String(Math.round((this.progres(this.horloge.jour) ?? 0) * 100)));
          f.appendChild(s);
        }
      } else {
        b.disabled = !ok;
        if (!ok) b.style.opacity = "0.45";
        marquerBouton(b, this.prixDe(t), false, true);
        b.onclick = () => {
          if (this.enCours || !this.lien.payer(t.prix, t)) return;
          const j = this.horloge.jour;
          this.enCours = { id: t.id, debut: j, fin: j + dureeRecherche(t) };
          this.render();
        };
      }
      f.appendChild(b);
    }
  }
}
