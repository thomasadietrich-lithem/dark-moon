/**
 * Arbre technologique. v0.0.22 (Thomas, 2026-12-16 soir) : une ligne par production, des colonnes par âge ; chaque
 * pastille porte son niveau (chiffre romain dans un petit cercle) et son prix en pictos. Les lignes qui dépendent d'une
 * autre sont rangées sous elle, reliées dans la colonne des noms : aucun trait ne passe devant les pastilles.
 * Fenêtre au style des widgets, large (du bord gauche des widgets à la roue crantée), ressources visibles en haut,
 * défilement vertical. Le temps se met en pause pendant la lecture.
 */
import type { Horloge } from "../core/calendrier";
import { tr } from "../i18n/i18n";
import { picto, quandPicto } from "../render/pictos";
import { NOM_STOCK, PICTO_STOCK, STOCKS, type Prix, type Stock } from "../data/batiments";
import { ACQUIS_DEPART, AGE_NOM, LIGNES, ONGLETS, ONGLET_NOM, TECHNOS, niveauLigne, type Ligne, type Onglet, type Techno } from "../data/technologies";

const ROMAIN = ["", "I", "II", "III", "IV", "V"];
const nomT = (t: Techno): string => (t.ligne === "age" ? tr(AGE_NOM[t.niveau]) : `${tr(LIGNES.find((l) => l.id === t.ligne)!.nom)} ${ROMAIN[t.niveau]}`);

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
}

export class ArbreTechno {
  private root = document.createElement("div");
  private res = document.createElement("div");
  private stage = document.createElement("div");
  private fiche = document.createElement("div");
  private onglet: Onglet = "economie";
  private choisi: Techno | null = null;
  private pauseAvant = false;
  private onglets: HTMLButtonElement[] = [];
  acquis = new Set(ACQUIS_DEPART);
  /** Appelé quand une technologie est acquise (le jeu en tire l'âge et le rang des escouades). */
  quandAcquis?: (id: string) => void;
  ouvert = false;

  constructor(private horloge: Horloge, private lien: LienArbre) {
    const css = document.createElement("style");
    css.textContent = `
      .arb{position:fixed;z-index:20;display:none;flex-direction:column;box-sizing:border-box;background:rgba(14,12,24,.97);border:1px solid rgba(255,214,120,.35);border-radius:8px;color:#f2ecdc;font:13px Georgia,serif;overflow:hidden;box-shadow:0 6px 30px rgba(0,0,0,.5)}
      .arb.on{display:flex}
      .arb .hd{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid rgba(255,214,120,.25);flex-wrap:wrap}
      .arb .hd h2{font-size:17px;font-weight:normal;margin:0 6px 0 0;letter-spacing:.04em}
      .arb button{font:inherit;color:inherit;background:rgba(255,214,120,.08);border:1px solid rgba(255,214,120,.35);border-radius:6px;padding:4px 10px;cursor:pointer}
      .arb button.on{background:rgba(255,214,120,.3)}
      .arb .rs{display:flex;gap:10px;margin-left:auto;align-items:center}
      .arb .rs span{display:inline-flex;align-items:center;gap:2px;font-weight:bold;font-size:13px}
      .arb .bd{position:relative;flex:1;display:flex;min-height:0}
      .arb .st{flex:1;overflow:auto;min-width:0}
      .arb table{border-collapse:collapse;width:100%;min-width:640px;table-layout:fixed}
      .arb th{position:sticky;top:0;z-index:2;background:rgba(20,17,32,.97);font-weight:normal;font-size:12px;letter-spacing:.08em;text-transform:uppercase;padding:7px 0;color:rgba(242,236,220,.7)}
      .arb th.cour{color:#ffd678}
      .arb td{padding:0;height:86px;text-align:center;vertical-align:middle;border-bottom:1px solid rgba(255,214,120,.08)}
      .arb td.age{border-left:1px solid rgba(255,214,120,.08)}
      .arb tr.grp td{height:26px;text-align:left;padding-left:12px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#ffd678;background:rgba(255,214,120,.05)}
      .arb td.nm{width:170px;text-align:left;position:relative;padding-left:14px}
      .arb td.nm div{display:flex;align-items:center;gap:6px;font-size:13px;line-height:1.15}
      .arb td.nm.fils{padding-left:40px}
      .arb td.nm.fils:before{content:"";position:absolute;left:22px;top:-1px;height:50%;width:12px;border-left:1px solid rgba(255,214,120,.45);border-bottom:1px solid rgba(255,214,120,.45);border-bottom-left-radius:6px}
      .arb .nd{position:relative;display:inline-flex;flex-direction:column;align-items:center;gap:3px;background:none;border:0;padding:2px;cursor:pointer}
      .arb .nd .rd{position:relative;width:48px;height:48px;border-radius:50%;background:rgba(40,34,60,.95);border:2px solid rgba(242,236,220,.3);display:flex;align-items:center;justify-content:center}
      .arb .nd .rm{position:absolute;right:-8px;top:-6px;min-width:20px;height:20px;border-radius:10px;background:#1c1830;border:1.5px solid rgba(242,236,220,.45);font-size:11px;font-weight:bold;line-height:17px;text-align:center;padding:0 2px;box-sizing:border-box}
      .arb .nd.acq .rd{border-color:#ffd678;box-shadow:0 0 10px rgba(255,214,120,.45)}
      .arb .nd.acq .rm{border-color:#ffd678;color:#ffd678}
      .arb .nd.dis .rd{border-color:rgba(242,236,220,.95)}
      .arb .nd.ver{opacity:.4}
      .arb .nd.sel .rd{box-shadow:0 0 0 3px rgba(255,214,120,.85)}
      .arb .pz{display:flex;gap:6px;justify-content:center;font-size:11px;font-weight:bold}
      .arb .pz span{display:inline-flex;align-items:center;gap:1px}
      .arb .pz span.non{filter:grayscale(1);opacity:.55}
      .arb .nd.acq .pz{visibility:hidden}
      .arb .fi{width:220px;padding:14px;border-left:1px solid rgba(255,214,120,.25);display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center;overflow:auto}
      .arb .fi h3{margin:0;font-weight:normal;font-size:16px}
      .arb .fi p{margin:0;opacity:.9}
      .arb .fi small{opacity:.65}
      .arb .fi .pz{font-size:14px;gap:10px}`;
    document.head.appendChild(css);
    this.root.className = "arb";
    const hd = document.createElement("div");
    hd.className = "hd";
    const h2 = document.createElement("h2");
    h2.textContent = tr("Arbre technologique");
    hd.append(h2);
    for (const k of ONGLETS) {
      const b = document.createElement("button");
      b.textContent = tr(ONGLET_NOM[k]);
      b.onclick = () => {
        this.onglet = k;
        this.choisi = null;
        this.render();
      };
      this.onglets.push(b);
      hd.appendChild(b);
    }
    this.res.className = "rs";
    const close = document.createElement("button");
    close.textContent = "✕";
    close.title = tr("Fermer");
    close.onclick = () => this.fermer();
    hd.append(this.res, close);
    const bd = document.createElement("div");
    bd.className = "bd";
    this.stage.className = "st";
    this.fiche.className = "fi";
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
    const age = t.ligne === "age" ? t.age - 1 : t.age;
    return t.requis.every((r) => this.acquis.has(r)) && age <= this.age ? "dis" : "ver";
  }

  private prixEl(p: Prix, taille: number): HTMLDivElement {
    const d = document.createElement("div");
    d.className = "pz";
    const st = this.lien.stocks();
    for (const k of STOCKS) {
      const v = p[k];
      if (!v) continue;
      const s = document.createElement("span");
      if (st[k] < v) s.className = "non";
      s.title = tr(NOM_STOCK[k]);
      const b = document.createElement("b");
      b.textContent = String(v);
      s.append(icone(PICTO_STOCK[k], taille, "couleur"), b);
      d.appendChild(s);
    }
    return d;
  }

  private majRessources(): void {
    this.res.innerHTML = "";
    const st = this.lien.stocks();
    for (const k of STOCKS) {
      if (k === "population") continue;
      const v = st[k];
      if (!v && k !== "or") continue;
      const s = document.createElement("span");
      s.title = tr(NOM_STOCK[k]);
      const b = document.createElement("b");
      b.textContent = Number.isFinite(v) ? String(Math.floor(v)) : "∞";
      s.append(icone(PICTO_STOCK[k], 20, "couleur"), b);
      this.res.appendChild(s);
    }
  }

  private render(): void {
    this.onglets.forEach((b, i) => b.classList.toggle("on", ONGLETS[i] === this.onglet));
    this.majRessources();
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
      dv.append(icone(l.picto, 26, "couleur"), ns);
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
    b.className = `nd ${e}${this.choisi === t ? " sel" : ""}`;
    b.title = nomT(t);
    const rd = document.createElement("div");
    rd.className = "rd";
    rd.appendChild(icone(t.picto, 40, "couleur", e === "ver" ? 0.7 : 1));
    const rm = document.createElement("span");
    rm.className = "rm";
    rm.textContent = ROMAIN[t.niveau];
    rd.appendChild(rm);
    b.append(rd, this.prixEl(t.prix, 14));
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
    else if (!t.requis.every((r) => this.acquis.has(r))) st.textContent = `${tr("Demande")} : ${t.requis.map((r) => nomT(TECHNOS.find((x) => x.id === r)!)).join(", ")}`;
    else st.textContent = `${tr("Demande")} : ${tr(AGE_NOM[t.ligne === "age" ? t.age - 1 : t.age])}`;
    f.append(icone(t.picto, 80, "couleur"), h, p, st);
    if (e === "dis") {
      f.appendChild(this.prixEl(t.prix, 22));
      const st2 = this.lien.stocks();
      const ok = STOCKS.every((k) => (t.prix[k] ?? 0) <= st2[k]);
      const b = document.createElement("button");
      b.textContent = tr("Rechercher");
      b.disabled = !ok;
      if (!ok) b.style.opacity = "0.45";
      b.onclick = () => {
        if (!this.lien.payer(t.prix)) return;
        this.acquis.add(t.id);
        this.quandAcquis?.(t.id);
        this.render();
      };
      f.appendChild(b);
    }
  }
}
