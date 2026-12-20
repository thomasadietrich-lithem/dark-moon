/**
 * Arbre technologique. v0.0.22 (Thomas, 2026-12-16 soir) : une ligne par production, des colonnes par âge ; chaque
 * pastille porte son niveau (chiffre romain dans un petit cercle) et son prix en pictos. Les lignes qui dépendent d'une
 * autre sont rangées sous elle, reliées dans la colonne des noms : aucun trait ne passe devant les pastilles.
 * Fenêtre au style des widgets, large (du bord gauche des widgets à la roue crantée), ressources visibles en haut,
 * défilement vertical. Le temps se met en pause pendant la lecture.
 */
import { enregistrerPanneau, ouvrirSeul } from "./panneaux";
import { marquerBouton, marquerPrix } from "./prixvivants";
import type { Horloge } from "../core/calendrier";
import { tr } from "../i18n/i18n";
import { picto, quandPicto } from "../render/pictos";
import { NOM_STOCK, PICTO_STOCK, STOCKS, type Prix, type Stock } from "../data/batiments";
import { ACQUIS_DEPART, AGE_NOM, CASES_AGE, RECHERCHE_RAPIDE, DEBLOQUE_AGE, LIGNES, ONGLETS, ONGLET_NOM, TECHNOS, niveauLigne, type Ligne, type Onglet, type Techno } from "../data/technologies";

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
  payer(p: Prix): boolean;
  /** Cases possédées (hors citadelle) : un passage d'âge en demande un certain nombre (fiche rythme, 2026-12-18). */
  cases?(): number;
}

/**
 * Durée d'une recherche, en jours (Thomas, 2026-12-17 : « les recherches doivent prendre du temps »). Chiffres d'exemple :
 * niveau I = 15 jours, II = 25, III = 40 ; passage d'âge = 30 jours × l'âge visé ÷ 2. Une seule recherche à la fois.
 */
export function dureeRecherche(t: Techno): number {
  const d = t.ligne === "age" ? 15 * t.niveau : [0, 15, 25, 40][Math.min(3, t.niveau)] ?? 40;
  return t.age <= RECHERCHE_RAPIDE.jusquAge ? Math.max(3, Math.round(d / RECHERCHE_RAPIDE.diviseur)) : d;
}

export class ArbreTechno {
  /** Recherche en cours : une seule à la fois. */
  enCours: { id: string; debut: number; fin: number } | null = null;
  /** C331 (Thomas, 2026-12-20, carte : « Oui, payer au démarrage ») : recherches en file d'attente (2 au plus derrière celle
   *  en cours). Chacune se paie quand elle démarre ; s'il manque des ressources, la file attend. */
  file: string[] = [];
  private fileEl = document.createElement("div");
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
      .arb{position:fixed;z-index:20;display:none;flex-direction:column;gap:8px;box-sizing:border-box;color:#f2ecdc;font:13px Georgia,serif}
      .arb.on{display:flex}
      .arb .w{background:rgba(14,12,24,.86);border:1px solid rgba(255,214,120,.35);border-radius:8px;box-shadow:0 2px 10px rgba(0,0,0,.45);backdrop-filter:blur(3px)}
      .arb .hd{display:flex;align-items:center;gap:8px;padding:8px 12px}
      .arb .hd h2{font-size:17px;font-weight:normal;margin:0 auto 0 0;letter-spacing:.04em}
      .arb .fq{display:flex;gap:6px;align-items:center;font-size:13px}
      .arb .fq:empty{display:none}
      .arb .fq .ch{display:flex;align-items:center;gap:5px;padding:3px 9px;border-radius:14px;background:rgba(10,8,18,.55);border:1px solid rgba(255,214,120,.6)}
      .arb .fq .ch b{color:#ffd678}
      .arb .fq .ch .jg{display:inline-block;width:54px;height:6px;border-radius:3px;background:#333;overflow:hidden}
      .arb .fq .ch .jg i{display:block;height:6px;background:#ffd678}
      .arb .fq .ch button{padding:0 2px!important;border:0!important;background:none!important;font-size:13px;opacity:.8;min-width:0}
      .arb button{font:inherit;color:inherit;background:rgba(255,214,120,.06);border:1px solid rgba(255,214,120,.35);border-radius:8px;padding:5px 12px;cursor:pointer}
      .arb button:hover:not(:disabled){background:rgba(255,214,120,.16)}
      .arb button.on{background:rgba(255,214,120,.28);border-color:#ffd678}
      .arb .bd{position:relative;flex:1;display:flex;gap:8px;min-height:0}
      .arb .st{flex:1;overflow-y:auto;overflow-x:hidden;min-width:0;scrollbar-width:thin;scrollbar-color:rgba(255,214,120,.55) transparent}
      .arb .st::-webkit-scrollbar{width:10px}
      .arb .st::-webkit-scrollbar-track{background:rgba(255,214,120,.05);border-radius:5px;margin:34px 0 6px}
      .arb .st::-webkit-scrollbar-thumb{background:linear-gradient(180deg,rgba(255,214,120,.65),rgba(200,160,80,.5));border-radius:5px;border:2px solid rgba(14,12,24,.86)}
      .arb .st::-webkit-scrollbar-thumb:hover{background:#ffd678}
      .arb table{border-collapse:collapse;width:100%;table-layout:fixed}
      .arb th{position:sticky;top:0;z-index:2;background:rgba(20,17,32,.98);font-weight:normal;font-size:12px;letter-spacing:.08em;text-transform:uppercase;padding:8px 0;color:rgba(242,236,220,.7);border-bottom:1px solid rgba(255,214,120,.25)}
      .arb th:first-child{border-top-left-radius:8px}
      .arb th:last-child{border-top-right-radius:8px}
      .arb th.cour{color:#ffd678}
      .arb td{padding:0;height:86px;text-align:center;vertical-align:middle;border-bottom:1px solid rgba(255,214,120,.08)}
      .arb td.age{border-left:1px solid rgba(255,214,120,.08)}
      .arb tr.grp td{height:26px;text-align:left;padding-left:12px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#ffd678;background:rgba(255,214,120,.05)}
      .arb td.nm{width:170px;text-align:left;position:relative;padding-left:14px}
      .arb td.nm div{display:flex;align-items:center;gap:6px;font-size:13px;line-height:1.15}
      .arb td.nm.fils{padding-left:40px}
      .arb td.nm.fils:before{content:"";position:absolute;left:22px;top:-1px;height:50%;width:12px;border-left:1px solid rgba(255,214,120,.45);border-bottom:1px solid rgba(255,214,120,.45);border-bottom-left-radius:6px}
      .arb .nd{position:relative;display:inline-flex;flex-direction:column;align-items:center;gap:3px;background:none!important;border:0!important;padding:2px;cursor:pointer}
      .arb .nd .rd{position:relative;width:48px;height:48px;border-radius:8px;background:rgba(14,12,24,.74);border:1px solid rgba(255,214,120,.35);display:flex;align-items:center;justify-content:center}
      .arb .nd .rm{position:absolute;right:-8px;top:-7px;min-width:20px;height:20px;border-radius:10px;background:#1c1830;border:1px solid rgba(255,214,120,.45);font-size:11px;font-weight:bold;line-height:18px;text-align:center;padding:0 2px;box-sizing:border-box}
      .arb .nd.acq .rd{border-color:#ffd678;background:rgba(255,214,120,.16);box-shadow:0 0 10px rgba(255,214,120,.35)}
      .arb .nd.acq .rm{border-color:#ffd678;color:#ffd678}
      .arb .nd.dis .rd{border-color:rgba(242,236,220,.9)}
      .arb .nd.ver{opacity:.4}
      .arb .nd.enc .rd{border-color:#8fd0ff;box-shadow:0 0 12px rgba(143,208,255,.55);animation:rchp 1.6s ease-in-out infinite}
      @keyframes rchp{50%{box-shadow:0 0 4px rgba(143,208,255,.2)}}
      .arb small.enc{color:#8fd0ff}
      .arb .nd.sel .rd{box-shadow:0 0 0 2px #ffd678}
      .arb .pz{display:flex;gap:6px;justify-content:center;font-size:11px;font-weight:bold}
      .arb .pz span{display:inline-flex;align-items:center;gap:1px}
      .arb .pz span.non{filter:grayscale(1);opacity:.55}
      .arb .nd.acq .pz{visibility:hidden}
      .arb .fi{width:220px;padding:14px;display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center;overflow:auto}
      .arb .fi h3{margin:0;font-weight:normal;font-size:16px}
      .arb .fi p{margin:0;opacity:.9}
      .arb .fi small{opacity:.65}
      .arb .fi .pz{font-size:14px;gap:10px}
      .arb .fi .tt{width:100%;margin:2px 0 -2px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.6}
      .arb .fi hr{width:80%;border:0;border-top:1px solid rgba(255,214,120,.35);margin:4px 0}
      .arb .pz span.cr svg{display:block}`;
    document.head.appendChild(css);
    this.root.className = "arb";
    const hd = document.createElement("div");
    hd.className = "hd w";
    const h2 = document.createElement("h2");
    h2.textContent = tr("Arbre technologique");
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
    hd.appendChild(this.fileEl);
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
    const bottom = (bas.length ? Math.min(...bas.map((r) => r.top)) : ry + rh) - 8;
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

  /** C331 : mettre une recherche en file d'attente (3 en tout avec celle en cours). */
  mettreEnFile(t: Techno): boolean {
    if (!this.enCours || this.enCours.id === t.id || this.file.includes(t.id) || this.file.length >= 2 || this.etat(t) !== "dis") return false;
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

  /** Avancement de la recherche en cours (0 à 1), ou null. */
  progres(jour: number): number | null {
    const r = this.enCours;
    return r ? Math.min(1, Math.max(0, (jour - r.debut) / (r.fin - r.debut))) : null;
  }

  /** Prochain passage d'âge, proposé aussi dans la roue de la citadelle (Thomas, 2026-12-18, C116). */
  ageSuivant(): { t: Techno; raison?: string; cases?: { n: number; a: number } } | null {
    const t = TECHNOS.find((x) => x.ligne === "age" && !this.acquis.has(x.id) && x.age === this.age + 1);
    if (!t) return null;
    let raison: string | undefined;
    if (this.enCours) raison = this.enCours.id === t.id ? tr("Recherche en cours") : tr("Une recherche à la fois");
    else if (this.bloquee(t)) raison = tr("Pas dans cette mission.");
    else if (this.etat(t) !== "dis") raison = !this.assezDeCases(t) ? tr("{n} régions requises").replace("{n}", String(this.casesPour(t.age))) : tr("Recherches requises");
    // C245 (Thomas, 2026-12-19 13 h 48) : la condition de cases se voit (picto case revendiquée), comme les coûts
    const n = this.casesPour(t.age), a = this.lien.cases?.() ?? 0;
    return { t, raison, cases: a < n ? { n, a } : undefined };
  }

  /** Lance une recherche (paie le prix) ; faux si impossible. */
  lancer(t: Techno): boolean {
    if (this.enCours || this.etat(t) !== "dis" || !this.lien.payer(t.prix)) return false;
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
    s.title = tr("Cases revendiquées");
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
    for (const k of STOCKS) {
      const v = p[k];
      if (!v) continue;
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
    const lignes = LIGNES.filter((l) => l.onglet === this.onglet);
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
    rd.appendChild(icone(t.picto, 40, "couleur", e === "ver" ? 0.7 : 1));
    const rm = document.createElement("span");
    rm.className = "rm";
    rm.textContent = ROMAIN[t.niveau];
    rd.appendChild(rm);
    b.append(rd, this.prixEl(t.prix, 14, t.ligne === "age" ? this.casesPour(t.age) : 0));
    // ce qu'un âge ouvre n'est plus sous le bouton (frise trop chargée) mais dans la fiche à droite (Thomas, 2026-12-17 20 h 33)
    b.onclick = () => {
      this.choisi = this.choisi === t ? null : t;
      this.render();
    };
    return b;
  }

  private renderFiche(): void {
    const f = this.fiche;
    f.innerHTML = "";
    const t = this.choisi;
    if (!t) {
      const p = document.createElement("p");
      p.textContent = tr("Touchez une pastille pour lire sa description.");
      const s = document.createElement("small");
      s.textContent = tr("Un niveau débloqué ici se construit ensuite sur la carte.");
      f.append(p, s);
      return;
    }
    const h = document.createElement("h3");
    h.textContent = nomT(t);
    const p = document.createElement("p");
    p.textContent = tr(t.desc);
    const e = this.etat(t);
    const st = document.createElement("small");
    if (e === "acq") st.textContent = tr("Acquise");
    else if (e === "dis") st.textContent = tr("Disponible");
    else if (this.bloquee(t)) st.textContent = `🔒 ${tr("Pas dans cette mission.")}`;
    else if (!t.requis.every((r) => this.acquis.has(r))) st.textContent = `${tr("Demande")} : ${t.requis.map((r) => nomT(TECHNOS.find((x) => x.id === r)!)).join(", ")}`;
    else if (!this.assezDeCases(t)) st.textContent = `${tr("Demande")} : ${tr("{n} cases revendiquées").replace("{n}", String(this.casesPour(t.age)))} (${this.lien.cases?.() ?? 0} / ${this.casesPour(t.age)})`;
    else st.textContent = `${tr("Demande")} : ${tr(AGE_NOM[t.ligne === "age" ? t.age - 1 : t.age])}`;
    f.append(icone(t.picto, 80, "couleur"), h);
    // C232 (Thomas, 2026-12-19) : la fiche rappelle le coût (ressources + cases revendiquées), puis un trait,
    // puis ce que la recherche apporte
    const nCases = t.ligne === "age" ? this.casesPour(t.age) : 0;
    if (e !== "acq") {
      const tc = document.createElement("div");
      tc.className = "tt";
      tc.textContent = tr("Coût");
      f.append(tc, this.prixEl(t.prix, 22, nCases));
      if (e !== "dis" || this.enCours?.id === t.id) {
        const du = document.createElement("small");
        du.textContent = tr("Durée : {n} jours").replace("{n}", String(dureeRecherche(t)));
        if (this.enCours?.id !== t.id) f.appendChild(du);
      }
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
      s.textContent = `${tr("Recherche en cours")} · ${Math.round(pr * 100)} % · ${tr("encore {n} jours").replace("{n}", String(Math.ceil(this.enCours.fin - this.horloge.jour)))}`;
      f.appendChild(s);
    } else if (e === "dis") {
      const duree = document.createElement("small");
      duree.textContent = tr("Durée : {n} jours").replace("{n}", String(dureeRecherche(t)));
      f.appendChild(duree);
      const st2 = this.lien.stocks();
      const ok = STOCKS.every((k) => (t.prix[k] ?? 0) <= st2[k]);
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
        marquerBouton(b, t.prix, false, true);
        b.onclick = () => {
          if (this.enCours || !this.lien.payer(t.prix)) return;
          const j = this.horloge.jour;
          this.enCours = { id: t.id, debut: j, fin: j + dureeRecherche(t) };
          this.render();
        };
      }
      f.appendChild(b);
    }
  }
}
