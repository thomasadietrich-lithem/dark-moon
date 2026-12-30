/**
 * Ruban d'outils de l'atelier de création (Thomas, 2026-12-16 : « Il ne sera pas dans le jeu final »).
 * Absent de la version publique (__PUBLIC__). Ruban repliable en haut à gauche, rangé en groupes :
 * Carte, Temps, Affichage, Vue. Échap le referme. Le mode jeu se comporte comme le jeu : on n'ouvre qu'une case
 * voisine d'une case découverte, on sélectionne une case visible.
 */
import { tr } from "../i18n/i18n";
import { STATUTS, STATUT_NOM, type Statut } from "../data/carte";
import type { AnimatedMap, Options } from "../render/carte";
import type { Camera } from "./camera";
import { SAISONS, SAISON_NOM, type Horloge } from "../core/calendrier";
import { CADRES, PEURS, choisirCadre } from "./styles";
import { choisirStylePictos, stylePictos } from "../render/pictos";

export type Mode = "selection" | "explorer" | "jeu" | "statut";

export class Atelier {
  mode: Mode = "jeu";
  private pinceau: Statut | null = "possede";
  private root = document.createElement("div");

  /** D328 : nouvelle carte quand l'île change sans recharger la page. */
  changerCarte(m: AnimatedMap): void { this.map = m; }
  constructor(private map: AnimatedMap, private cam: Camera, private horloge: Horloge, private jeu: () => { infini: boolean; chantiers: { debut: number; duree: number }[]; age: number; rangMilitaire: number }, private peur: (svg: string) => void) {
    const css = document.createElement("style");
    css.textContent = `
      .atl{position:fixed;bottom:0;left:8px;z-index:10;display:flex;flex-direction:column-reverse;align-items:flex-start;font:12px/1.2 system-ui,sans-serif;color:#ece8f6}
      .atl .bar{display:flex;flex-wrap:wrap;gap:6px;padding:6px;background:rgba(20,16,32,.9);border:1px solid #5a4e78;border-bottom:0;border-radius:8px 8px 0 0;max-width:calc(100vw - 24px);min-width:280px}
      .atl.ferme .bar{display:none}
      .atl .grp{display:flex;flex-direction:column;gap:3px;padding:4px 6px;border:1px solid #3c3256;border-radius:6px}
      .atl .grp b{font-weight:600;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#bfb2dc}
      .atl .row{display:flex;flex-wrap:wrap;gap:3px}
      .atl button{font:inherit;color:inherit;background:#2c2444;border:1px solid #5a4e78;border-radius:5px;padding:5px 8px;min-height:30px;cursor:pointer}
      .atl button.on{background:#6b5a2a;border-color:#ffd678}
      .atl .tog{display:block;margin:0;border-radius:8px 8px 0 0;border-bottom:0;padding:3px 14px;min-height:22px}`;
    document.head.appendChild(css);
    this.root.className = "atl ferme";
    const bar = document.createElement("div");
    bar.className = "bar";
    const tog = document.createElement("button");
    tog.className = "tog";
    tog.textContent = tr("Atelier") + " ▴";
    const setOpen = (open: boolean) => {
      this.root.classList.toggle("ferme", !open);
      tog.textContent = tr("Atelier") + (open ? " ▾" : " ▴");
    };
    tog.onclick = () => setOpen(this.root.classList.contains("ferme"));
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });

    // Carte : sélection ou exploration (seulement les cases voisines d'une case découverte), tout révéler / cacher
    const carte = this.group(bar, "Carte");
    const modes: [Mode, string][] = [["jeu", "Mode jeu"], ["selection", "Sélection"], ["explorer", "Explorer / cacher"]];
    const modeBtns: HTMLButtonElement[] = [];
    for (const [m, label] of modes) {
      const b = this.btn(carte, label, () => {
        this.mode = m;
        modeBtns.forEach((x, i) => x.classList.toggle("on", modes[i][0] === m));
        if (m === "jeu") setOpen(false);
      });
      modeBtns.push(b);
    }
    modeBtns[0].classList.add("on");
    this.btn(carte, "Tout révéler", () => this.map.setAllHidden(false));
    this.btn(carte, "Tout cacher", () => this.map.setAllHidden(true));

    // Statuts : choisir un pinceau, puis toucher une case découverte pour lui donner ce statut
    const stat = this.group(bar, "Statut des régions");
    const pins: [Statut | null, string][] = [[null, "Explorée"], ...STATUTS.map((k) => [k, STATUT_NOM[k]] as [Statut, string])];
    const pinBtns: HTMLButtonElement[] = [];
    pins.forEach(([k, label], i) => {
      const b = this.btn(stat, label, () => {
        this.mode = "statut";
        this.pinceau = k;
        modeBtns.forEach((x) => x.classList.remove("on"));
        pinBtns.forEach((x, j) => x.classList.toggle("on", j === i));
      });
      pinBtns.push(b);
    });
    for (const b of modeBtns) b.addEventListener("click", () => pinBtns.forEach((x) => x.classList.remove("on")));

    // Jeu : ressources infinies (Thomas, 2026-12-16), finir les chantiers en cours
    const jeuG = this.group(bar, "Jeu");
    const inf = this.btn(jeuG, "Ressources infinies", () => {
      const j = this.jeu();
      j.infini = !j.infini;
      inf.classList.toggle("on", j.infini);
    });
    this.btn(jeuG, "Finir les chantiers", () => {
      for (const c of this.jeu().chantiers) c.debut = this.horloge.jour - c.duree;
    });
    // escouades : l'âge fixe leur nombre maximum, la recherche Militaire leur rang (à essayer sans l'arbre)
    const ages: HTMLButtonElement[] = [];
    for (const a of [1, 2, 3]) {
      const b = this.btn(jeuG, `Âge ${["I", "II", "III"][a - 1]}`, () => {
        this.jeu().age = a;
        ages.forEach((x, i) => x.classList.toggle("on", i === a - 1));
      });
      ages.push(b);
    }
    ages[0].classList.add("on");
    const rangs: HTMLButtonElement[] = [];
    ["Militaire I", "Militaire II", "Militaire III"].forEach((label, r) => {
      const b = this.btn(jeuG, label, () => {
        this.jeu().rangMilitaire = r;
        rangs.forEach((x, i) => x.classList.toggle("on", i === r));
      });
      rangs.push(b);
    });
    rangs[0].classList.add("on");

    // Styles à essayer : cadres des widgets, picto de la Peur, pictos des ressources
    const sty = this.group(bar, "Styles");
    const choix = (prefixe: string, cles: string[], fn: (k: string) => void, actif: string) => {
      const bs: HTMLButtonElement[] = [];
      for (const k of cles) {
        const b = this.btn(sty, `${prefixe} ${k}`, () => {
          fn(k);
          bs.forEach((x) => x.classList.toggle("on", x === b));
        });
        b.classList.toggle("on", k === actif);
        bs.push(b);
      }
    };
    choix("Cadre", Object.keys(CADRES), choisirCadre, "A");
    choix("Peur", Object.keys(PEURS), (k) => this.peur(PEURS[k]), "A");
    choix("Pictos", ["Verre", "Contour", "3D"], (k) => choisirStylePictos(k === "3D" ? "3d" : k === "Verre" ? "verre" : "contour"), stylePictos === "3d" ? "3D" : stylePictos === "verre" ? "Verre" : "Contour");

    // Temps : aller à une saison ou à la prochaine pleine lune (en avance rapide, donc avec les transitions)
    const saisons = this.group(bar, "Temps");
    for (const s of SAISONS) this.btn(saisons, SAISON_NOM[s], () => this.horloge.allerA(s));
    this.btn(saisons, "Pleine lune", () => this.horloge.allerAPleineLune());

    // Affichage
    const aff = this.group(bar, "Affichage");
    const opts: [keyof Options, string][] = [["numeros", "Numéros des régions"], ["pictos", "Pictos"], ["oiseaux", "Oiseaux"], ["voiles", "Voiles"], ["eclaircies", "Éclaircies"], ["meteo", "Météo"], ["profondeur", "Profondeur"], ["brouillardVivant", "Brouillard vivant"]];
    for (const [k, label] of opts) {
      const b = this.btn(aff, label, () => {
        this.map.options[k] = !this.map.options[k];
        b.classList.toggle("on", this.map.options[k]);
      });
      b.classList.toggle("on", this.map.options[k]);
    }

    // Vue
    const vue = this.group(bar, "Vue");
    this.btn(vue, "−", () => this.cam.zoomBy(1 / 1.5));
    this.btn(vue, "+", () => this.cam.zoomBy(1.5));
    this.btn(vue, "Vue entière", () => this.cam.reset());

    this.root.append(bar, tog);
    document.body.appendChild(this.root);
  }

  private group(parent: HTMLElement, title: string): HTMLElement {
    const g = document.createElement("div");
    g.className = "grp";
    const b = document.createElement("b");
    b.textContent = tr(title);
    const row = document.createElement("div");
    row.className = "row";
    g.append(b, row);
    parent.appendChild(g);
    return row;
  }

  private btn(parent: HTMLElement, label: string, fn: () => void): HTMLButtonElement {
    const b = document.createElement("button");
    b.textContent = tr(label);
    b.onclick = fn;
    parent.appendChild(b);
    return b;
  }

  /** Appui sur la carte, selon le mode de l'atelier. On n'explore qu'une case voisine d'une case découverte. */
  tap(mx: number, my: number): void {
    const id = this.map.regionAt(mx, my);
    if (id === null) return;
    if (this.mode === "statut") {
      if (!this.map.hidden.has(id)) this.map.setStatut(id, this.pinceau);
    } else if (this.mode === "explorer") {
      if (!this.map.hidden.has(id)) this.map.setHidden(id, true);
      else if (this.map.explorable(id)) this.map.setHidden(id, false);
    } else {
      this.map.select(this.map.hidden.has(id) || this.map.selected === id ? null : id);
    }
  }
}
