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

function icone(k: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.className = "pt";
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const n = 22;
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

/** Remplace le contenu de el par le texte, codes changés en pictos. */
export function poserTexte(el: HTMLElement, texte: string): void {
  if (!aDesPictos(texte)) {
    el.textContent = texte;
    return;
  }
  el.textContent = "";
  let last = 0;
  RE.lastIndex = 0;
  for (let m = RE.exec(texte); m; m = RE.exec(texte)) {
    const debut = m.index + m[1].length;
    el.append(texte.slice(last, debut), icone(CODES[m[2]]));
    last = debut + 2;
  }
  el.append(texte.slice(last));
}

/** Pour un texte déjà échappé et mis en HTML : remplace les codes par des places, à remplir avec hydrater(). */
export function htmlPictos(html: string): string {
  return html.replace(RE, (_m, a: string, k: string) => `${a}<span data-pt="${k}"></span>`);
}

export function hydrater(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>("span[data-pt]").forEach((s) => s.replaceWith(icone(CODES[s.dataset.pt!])));
}
