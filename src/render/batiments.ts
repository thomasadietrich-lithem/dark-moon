/**
 * Bâtiments peints sur la carte (orientation A « Maquette peinte », validée par Thomas le 2026-12-16 : « Parfait
 * implémente tout »). Chaque groupe (bâtiment, annexes, champs, cours, chemins) est une image calée sur le sol,
 * produite par art/batiments/exporter.py : une par case et par niveau, et pour la citadelle une par couple
 * Citadelle I à III × Maisons I à V (les deux niveaux sont indépendants). Un niveau ajoute sans déplacer.
 * Les lumières s'allument une à une quand la nuit tombe (seuil propre à chaque lumière), avec un léger vacillement.
 */
declare const __BATIMENTS__: {
  meta: { citadelle: number; images: Record<string, { x: number; y: number; w: number; h: number; lumieres: [number, number, string][] }> };
  images: Record<string, string>;
};

const META = __BATIMENTS__.meta;
/** Images décodées à la demande : on ne garde en mémoire que les groupes construits. */
const CACHE = new Map<string, HTMLImageElement>();

function image(nom: string): HTMLImageElement | null {
  let im = CACHE.get(nom);
  if (!im) {
    const src = __BATIMENTS__.images[nom];
    if (!src) return null;
    im = new Image();
    im.src = src;
    CACHE.set(nom, im);
  }
  return im.complete && im.naturalWidth ? im : null;
}

/** Nom de l'image d'une case à ressource construite (niveau 1 à 3). */
export function peintureCase(tuile: number, niveau: number): string | null {
  const nom = `case${tuile}_${Math.min(3, Math.max(1, niveau))}`;
  return nom in META.images ? nom : null;
}

/** Nom de l'image de la citadelle (Citadelle 1 à 3, Maisons 0 à 5 ; sans maisons, on montre le premier rang). */
export function peintureCitadelle(tuile: number, citadelle: number, maisons: number): string | null {
  if (tuile !== META.citadelle) return null;
  return `citadelle_${Math.min(3, Math.max(1, citadelle))}_${Math.min(5, Math.max(1, maisons))}`;
}

/** Dessine les groupes construits, en coordonnées de carte (sous le brouillard et la nuit). */
export function dessinerBatiments(g: CanvasRenderingContext2D, noms: Iterable<string>, jachere?: Set<string>, hiver = 0): void {
  for (const nom of noms) {
    const m = META.images[nom];
    const im = m && image(nom);
    if (!im) continue;
    g.drawImage(im, m.x, m.y, m.w, m.h);
    // champs en jachère l'hiver (Thomas, 2026-12-17) : le blé disparaît, la terre reste brune et nue
    if (hiver > 0.01 && jachere?.has(nom)) {
      const f = versionJachere(nom, im);
      g.globalAlpha = Math.min(1, hiver);
      g.drawImage(f, m.x, m.y, m.w, m.h);
      g.globalAlpha = 1;
    }
  }
}

const JACHERE = new Map<string, HTMLCanvasElement>();
function versionJachere(nom: string, im: HTMLImageElement): HTMLCanvasElement {
  let c = JACHERE.get(nom);
  if (!c) {
    c = document.createElement("canvas");
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    const x = c.getContext("2d")!;
    x.filter = "sepia(.6) saturate(.4) brightness(.78) contrast(.92)";
    x.drawImage(im, 0, 0);
    JACHERE.set(nom, c);
  }
  return c;
}

const RAYON: Record<string, number> = { torche: 4.5, brasero: 6.5, four: 8, lanterne: 3, feu: 5, braise: 4 };
function seuil(x: number, y: number): number {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return 0.2 + 0.5 * (s - Math.floor(s));
}

/** Lumières des groupes : elles s'allument une à une avec la nuit (n de 0 à 1), par-dessus l'assombrissement. */
export function dessinerLumieres(g: CanvasRenderingContext2D, noms: Iterable<string>, n: number, t: number): void {
  if (n < 0.2) return;
  g.save();
  g.globalCompositeOperation = "lighter";
  for (const nom of noms) {
    const m = META.images[nom];
    if (!m) continue;
    m.lumieres.forEach(([x, y, s], i) => {
      const k = Math.min(1, Math.max(0, (n - seuil(x, y)) / 0.12)) * (1 + 0.08 * Math.sin(t * 11 + i * 2.3));
      if (k <= 0) return;
      const r = RAYON[s] ?? 4;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      const c = s === "lanterne" ? "255,206,130" : "255,170,90";
      grad.addColorStop(0, `rgba(${c},${(0.85 * k).toFixed(3)})`);
      grad.addColorStop(0.25, `rgba(${c},${(0.35 * k).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    });
  }
  g.restore();
}
