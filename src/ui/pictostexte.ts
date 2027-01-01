/**
 * Pictos dans les textes (s01 rév. 26, ÉVÉNEMENTS, 2026-12-18) : un code /lettre devient le picto couleur de la
 * ressource, à la hauteur du texte, en français comme en anglais. Seulement après un espace (ou en début de texte),
 * et pas suivi d'une lettre. Codes : /f nourriture, /w bois, /g or, /s pierre, /b briques, /i fer, /p population.
 */
import { picto, quandPicto } from "../render/pictos";

const CODES: Record<string, string> = { f: "nourriture", w: "bois", g: "or", s: "pierre", b: "argile", i: "fer", p: "population" };
const RE = /(^|\s)\/([fwgsbip])(?![\p{L}])/gu;

/** Le texte contient-il au moins un code ? */
export function aDesPictos(t: string): boolean {
  RE.lastIndex = 0;
  return RE.test(t);
}

/** Picto en couleur d'une taille donnée, en pixels (fil d'actualité, D373). */
export function imagePicto(k: string, px: number): HTMLCanvasElement {
  const c = icone(k, px);
  Object.assign(c.style, { width: `${px}px`, height: `${px}px`, verticalAlign: "", margin: "0" });
  return c;
}

function icone(k: string, n = 22): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.className = "pt";
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = Math.round(n * dpr);
  Object.assign(c.style, { width: "1.15em", height: "1.15em", verticalAlign: "-0.22em", display: "inline-block", margin: "0 .08em" });
  const g = c.getContext("2d")!;
  const trace = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, n, n);
    picto(g, k, n / 2, n / 2, n * 0.42, 1, "couleur");
  };
  trace();
  quandPicto(k, "couleur", trace);
  return c;
}

/** Chefs de faction : en gras, à l'encre de leur camp, sur parchemin (Thomas, 2026-12-23). */
const NOMS = /(?:[Dd]ame|Lady) Ysolde|(?:capitaine|Captain) Gautier|(?:prêtre|Priest) Odon/gu;
const ENCRES: Record<string, string> = { Ysolde: "#7d560c", Gautier: "#2f5678", Odon: "#6d3b8a" };

function avecNoms(texte: string): (string | HTMLElement)[] {
  const out: (string | HTMLElement)[] = [];
  let last = 0;
  for (const m of texte.matchAll(NOMS)) {
    const b = document.createElement("b");
    b.textContent = m[0];
    b.style.color = ENCRES[m[0].split(" ")[1]];
    out.push(texte.slice(last, m.index), b);
    last = m.index + m[0].length;
  }
  out.push(texte.slice(last));
  return out;
}

/**
 * Remplace le contenu de el par le texte, codes changés en pictos. `noms` met les chefs de faction en couleur :
 * réservé aux briefs (texte d'un événement, récit de départ), jamais aux options, qui ont déjà les pictos de faction.
 */
export function poserTexte(el: HTMLElement, texte: string, noms = false): void {
  const pose = (t: string) => el.append(...(noms ? avecNoms(t) : [t]));
  el.textContent = "";
  let last = 0;
  RE.lastIndex = 0;
  for (let m = RE.exec(texte); m; m = RE.exec(texte)) {
    const debut = m.index + m[1].length;
    pose(texte.slice(last, debut));
    el.append(icone(CODES[m[2]]));
    last = debut + 2;
  }
  pose(texte.slice(last));
}

/** Pour un texte déjà échappé et mis en HTML : remplace les codes par des places, à remplir avec hydrater(). */
export function htmlPictos(html: string): string {
  return html.replace(RE, (_m, a: string, k: string) => `${a}<span data-pt="${k}"></span>`);
}

export function hydrater(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>("span[data-pt]").forEach((s) => s.replaceWith(icone(CODES[s.dataset.pt!])));
}
