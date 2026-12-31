/**
 * Bâtiments peints sur la carte (orientation A « Maquette peinte », validée par Thomas le 2026-12-16 : « Parfait
 * implémente tout »). Chaque groupe (bâtiment, annexes, champs, cours, chemins) est une image calée sur le sol,
 * produite par art/batiments/exporter.py : une par case et par niveau, et pour la citadelle une par couple
 * Citadelle I à III × Maisons I à V (les deux niveaux sont indépendants). Un niveau ajoute sans déplacer.
 * Les lumières s'allument une à une quand la nuit tombe (seuil propre à chaque lumière), avec un léger vacillement.
 */
import { BATIMENTS } from "./ile";
import { imageVariation, metaVariation, variationActive } from "./variation";

/* D328 : lu a chaque appel, l ile peut changer sans recharger la page */
const M = (): typeof BATIMENTS.meta => BATIMENTS.meta;
/** Bâtiments de la variation de carte active d'abord (fil CARTE), sinon ceux de la carte de base. */
/**
 * C314 (Thomas, 2026-12-19 19 h 43 : « Reprends les layouts sur lesquels on s'est positionné ») : la citadelle d'une
 * autre mission (cit<N>_C_M) reprend le dessin de référence (citadelle_C_M, planche v5) posé sur son propre centre,
 * pour qu'un même niveau ait le même aspect et la même taille partout.
 */
const REF_CIT = /^citg?(\d+)_(\d)_(\d)$/;
const ALIAS = new Map<string, MetaImage>();
type MetaImage = { x: number; y: number; w: number; h: number; lumieres: [number, number, string][] };
function metaAlias(nom: string): MetaImage | undefined {
  const a = ALIAS.get(nom);
  if (a) return a;
  // C320 : les niveaux 4 et 5 n'ont pas d'export propre aux autres missions ; on se cale sur le centre du niveau 1
  const r = REF_CIT.exec(nom), propre = metaVariation(nom, M().images) ?? (r ? metaVariation(`cit${r[1]}_1_${r[3]}`, M().images) : undefined);
  const ref = r && M().images[`citadelle_${r[2]}_${r[3]}`];
  if (!r || !propre || !ref || !BATIMENTS.images[`citadelle_${r[2]}_${r[3]}`]) return propre;
  // centre des exports : boîte de 170 calée sur le point de la citadelle, rognée en bas ou à droite au besoin
  const cx = propre.x + 85, cy = propre.y + 85, rx = ref.x + ref.w / 2, ry = ref.y + ref.h / 2;
  const dx = cx - rx, dy = cy - ry;
  const m: MetaImage = { x: ref.x + dx, y: ref.y + dy, w: ref.w, h: ref.h, lumieres: ref.lumieres.map(([x, y, k]) => [x + dx, y + dy, k] as [number, number, string]) };
  ALIAS.set(nom, m);
  return m;
}
const META = {
  get citadelle() { return M().citadelle; },
  images: new Proxy({} as ReturnType<typeof M>["images"], {
    get: (_, nom: string) => metaAlias(nom),
    has: (_, nom: string) => !!metaAlias(nom),
  }),
};
/** Images décodées à la demande : on ne garde en mémoire que les groupes construits. */
const CACHE = new Map<string, HTMLImageElement>();

function image(nom: string): HTMLImageElement | null {
  const r = REF_CIT.exec(nom);
  if (r && ALIAS.has(nom)) nom = `citadelle_${r[2]}_${r[3]}`;
  const v = imageVariation(nom, BATIMENTS.images);
  if (!v) return null;
  let im = CACHE.get(v.cle);
  if (!im) {
    im = new Image();
    im.src = v.src;
    CACHE.set(v.cle, im);
  }
  return im.complete && im.naturalWidth ? im : null;
}

/** Image peinte et sa place sur la carte (reflet de fin de chantier) ; null tant qu'elle n'est pas chargée. */
export function imagePeinte(nom: string): { im: HTMLImageElement; x: number; y: number; w: number; h: number; murs: { x: number; y: number; w: number; h: number } } | null {
  const m = META.images[nom], im = m && image(nom);
  return im ? { im, x: m.x, y: m.y, w: m.w, h: m.h, murs: murs(nom, im, m) } : null;
}
/** Cœur du bâtiment peint : les pixels opaques sans les 10 % les plus écartés (un arbre ou un chemin isolé ne compte pas). */
const MURS = new Map<string, { x: number; y: number; w: number; h: number }>();
function murs(nom: string, im: HTMLImageElement, m: { x: number; y: number; w: number; h: number }): { x: number; y: number; w: number; h: number } {
  const cle = `${variationActive()}:${nom}`;
  const deja = MURS.get(cle);
  if (deja) return deja;
  const L = 48, H = 48;
  const c = document.createElement("canvas");
  c.width = L; c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(im, 0, 0, L, H);
  const d = x.getImageData(0, 0, L, H).data;
  const col = new Array<number>(L).fill(0), lig = new Array<number>(H).fill(0);
  let n = 0;
  for (let i = 0; i < L * H; i++) if (d[i * 4 + 3] > 150) { col[i % L]++; lig[Math.floor(i / L)]++; n++; }
  const bornes = (t: number[]): [number, number] => {
    let s = 0, a = 0, b = t.length;
    for (let i = 0; i < t.length; i++) { if (s <= n * 0.1) a = i; s += t[i]; if (s < n * 0.9) b = i + 2; }
    return [a / t.length, Math.min(1, b / t.length)];
  };
  const [x0, x1] = bornes(col), [y0, y1] = bornes(lig);
  const r = n ? { x: m.x + x0 * m.w, y: m.y + y0 * m.h, w: (x1 - x0) * m.w, h: (y1 - y0) * m.h } : m;
  MURS.set(cle, r);
  return r;
}

/**
 * D364 (Thomas, 2026-12-31 : « les cabanes de pêcheurs sont sur la rive opposée à celle de la citadelle ») : la
 * citadelle change de région selon le chapitre ; une case de Pêcheurs a une image par côté du lac (case8_2_c5…),
 * et pecheurs_cotes (batiments.json) dit quelle image sert quelle citadelle. Sans entrée : l'image de base.
 */
let citadelleCote = -1;
export function choisirCitadellePeintures(id: number): void { citadelleCote = id; }
function suffixeCote(tuile: number): string {
  const c = (M() as { pecheurs_cotes?: Record<string, Record<string, number[]>> }).pecheurs_cotes?.[tuile];
  if (!c || citadelleCote < 0) return "";
  for (const [suf, cits] of Object.entries(c)) if (cits.includes(citadelleCote)) return suf;
  return "";
}

/** Nom de l'image d'une case à ressource construite (niveau 1 à 3). */
export function peintureCase(tuile: number, niveau: number): string | null {
  const nom = `case${tuile}_${Math.min(3, Math.max(1, niveau))}`, cote = nom + suffixeCote(tuile);
  if (cote !== nom && cote in META.images) return cote;
  return nom in META.images ? nom : null;
}

/** Place que prend le bâtiment peint d'une case (niveau 1), en unités de carte. */
export function boiteCase(tuile: number): { x: number; y: number; w: number; h: number } | null {
  const nom = peintureCase(tuile, 1);
  return nom ? META.images[nom] : null;
}
/** C571 : ruine d'une case détruite par le feu (même cadrage que le bâtiment intact), ou null si elle n'existe pas. */
export function peintureRuine(tuile: number, niveau: number): string | null {
  const base = `case${tuile}_${Math.min(3, Math.max(1, niveau))}`, nom = `${base}_ruine`, cote = `${base}${suffixeCote(tuile)}_ruine`;
  if (cote !== nom && cote in META.images) return cote;
  return nom in META.images ? nom : null;
}
/**
 * C571 (fil BÂTIMENTS) : rectangle des pixels de la ruine à plus de 50 % d'opacité, en coordonnées de carte, calculé une
 * fois l'image chargée puis gardé ; sert à poser la petite clairière de cendre pâle sous les murs.
 */
const BOITES = new Map<string, { x: number; y: number; w: number; h: number } | null>();
export function cadreRuine(nom: string): { x: number; y: number; w: number; h: number } | undefined {
  if (BOITES.has(nom)) return BOITES.get(nom) ?? undefined;
  const m = META.images[nom], im = m && image(nom);
  if (!m || !im) return undefined;
  const c = document.createElement("canvas");
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  const cx = c.getContext("2d", { willReadFrequently: true });
  if (!cx) return undefined;
  cx.drawImage(im, 0, 0);
  const d = cx.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 127) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const kx = m.w / c.width, ky = m.h / c.height;
  const b = x1 < 0 ? null : { x: m.x + x0 * kx, y: m.y + y0 * ky, w: (x1 - x0 + 1) * kx, h: (y1 - y0 + 1) * ky };
  BOITES.set(nom, b);
  return b ?? undefined;
}
/**
 * D132 : masque d'opacité d'un dessin (1/4 de sa taille), pour savoir si un point de la carte tombe sur ce qui est peint
 * (maison, champ) et pas seulement dans son rectangle. undefined tant que l'image n'est pas chargée.
 */
const MASQUES = new Map<string, { l: number; h: number; a: Uint8Array } | null>();
/** D382 : cadre d'un dessin de bâtiment, en coordonnées de carte. */
export function cadrePeint(nom: string): { x: number; y: number; w: number; h: number } | null {
  const m = META.images[nom];
  return m ? { x: m.x, y: m.y, w: m.w, h: m.h } : null;
}
export function peintEn(nom: string, x: number, y: number): boolean | undefined {
  let mq = MASQUES.get(nom);
  const m = META.images[nom];
  if (!m) return false;
  if (mq === undefined) {
    const im = image(nom);
    if (!im) {
      // image introuvable (chargement fini sans pixels) : rien de peint ici
      const v = imageVariation(nom, BATIMENTS.images), c = v && CACHE.get(v.cle);
      return !v || (c && c.complete && !c.naturalWidth) ? false : undefined;
    }
    const l = Math.max(1, Math.round(im.naturalWidth / 4)), h = Math.max(1, Math.round(im.naturalHeight / 4));
    const c = document.createElement("canvas");
    c.width = l; c.height = h;
    const cx = c.getContext("2d", { willReadFrequently: true });
    if (!cx) return undefined;
    cx.drawImage(im, 0, 0, l, h);
    const d = cx.getImageData(0, 0, l, h).data, a = new Uint8Array(l * h);
    for (let i = 0; i < l * h; i++) a[i] = d[i * 4 + 3] > 90 ? 1 : 0;
    mq = { l, h, a };
    MASQUES.set(nom, mq);
  }
  if (!mq) return false;
  const u = Math.floor(((x - m.x) / m.w) * mq.l), v = Math.floor(((y - m.y) / m.h) * mq.h);
  return u >= 0 && v >= 0 && u < mq.l && v < mq.h && mq.a[v * mq.l + u] === 1;
}
/** C571 : foyers de fumée d'une ruine (3 au plus), en coordonnées de carte. */
export function fumeesRuine(nom: string): [number, number][] {
  return ((META.images[nom] as { fumees?: [number, number][] } | undefined)?.fumees) ?? [];
}

/** Nom de l'image de la citadelle (Citadelle 1 à 3, Maisons 0 à 5 ; sans maisons, cour vide : chaque niveau de Maisons ajoute un anneau, C110). */
export function peintureCitadelle(tuile: number, citadelle: number, maisons: number, centre?: [number, number]): string | null {
  const c = Math.min(5, Math.max(1, citadelle)), m = Math.min(5, Math.max(0, maisons));
  if (tuile === META.citadelle) return `citadelle_${c}_${m}`;
  // citadelle d'une autre mission (mission 2 : région 27), peinte par exporter.py (CITADELLES_EN_PLUS)
  const nom = `cit${tuile}_${c}_${m}`;
  if (nom in META.images) return nom;
  // fil MODE LIBRE (Thomas, 2026-12-20 : « j'ai le pictogramme, mais pas de citadelle ») : partie tirée par une graine,
  // citadelle sur une case sans export propre : le dessin de référence posé sur le centre de la case
  const ref = M().images[`citadelle_${c}_${m}`];
  if (!centre || !ref) return null;
  const gen = `citg${tuile}_${c}_${m}`;
  if (!ALIAS.has(gen)) {
    const dx = centre[0] - (ref.x + ref.w / 2), dy = centre[1] - (ref.y + ref.h / 2);
    ALIAS.set(gen, { x: ref.x + dx, y: ref.y + dy, w: ref.w, h: ref.h, lumieres: ref.lumieres.map(([x, y, k]) => [x + dx, y + dy, k] as [number, number, string]) });
  }
  return gen;
}

/** D361 : centre peint de la citadelle (le donjon, au milieu de ses braseros), en coordonnées de carte. */
export function centrePeint(nom: string): [number, number] | null {
  const m = META.images[nom];
  if (!m) return null;
  const br = m.lumieres.filter((l) => l[2] === "brasero");
  if (br.length) return [br.reduce((a, l) => a + l[0], 0) / br.length, br.reduce((a, l) => a + l[1], 0) / br.length];
  return [m.x + m.w / 2, m.y + m.h / 2];
}

/** Dessine les groupes construits, en coordonnées de carte (sous le brouillard et la nuit). */
export function dessinerBatiments(g: CanvasRenderingContext2D, noms: Iterable<string>, jachere?: Set<string>, hiver = 0, enCours?: Map<string, number>): void {
  for (const nom of noms) {
    if (enCours?.has(nom)) continue;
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

/**
 * Chantier en cours (Thomas, 2026-12-17 : « les constructions doivent apparaître progressivement, pas en bloc ») :
 * le groupe du niveau visé monte du sol au fil du chantier, avec un bord adouci et une légère transparence au début.
 * Un niveau ajoute sans déplacer : le niveau d'avant reste dessiné dessous.
 */
export function dessinerChantiers(g: CanvasRenderingContext2D, enCours: Map<string, number>): void {
  for (const [nom, p0] of enCours) {
    const m = META.images[nom];
    const im = m && image(nom);
    if (!im || p0 <= 0) continue;
    const p = Math.min(1, p0);
    const haut = m.y + m.h * (1 - p);
    const bord = Math.min(10, m.h * 0.12);
    g.save();
    g.globalAlpha = 0.45 + 0.55 * p;
    g.beginPath();
    g.rect(m.x, haut, m.w, m.y + m.h - haut);
    g.clip();
    g.drawImage(im, m.x, m.y, m.w, m.h);
    g.restore();
    // bord adouci : deux bandes de plus en plus pâles au-dessus de la ligne de chantier
    for (let k = 1; k <= 2; k++) {
      const y0 = haut - (bord * k) / 2;
      g.save();
      g.globalAlpha = (0.45 + 0.55 * p) * (k === 1 ? 0.45 : 0.18);
      g.beginPath();
      g.rect(m.x, Math.max(m.y, y0), m.w, haut - Math.max(m.y, y0));
      g.clip();
      g.drawImage(im, m.x, m.y, m.w, m.h);
      g.restore();
    }
  }
}

const JACHERE = new Map<string, HTMLCanvasElement>();
function versionJachere(nom: string, im: HTMLImageElement): HTMLCanvasElement {
  const cle = `${variationActive()}:${nom}`;
  let c = JACHERE.get(cle);
  if (!c) {
    c = document.createElement("canvas");
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    const x = c.getContext("2d")!;
    x.filter = "sepia(.6) saturate(.4) brightness(.78) contrast(.92)";
    x.drawImage(im, 0, 0);
    JACHERE.set(cle, c);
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

/**
 * Pose un groupe peint centré sur (cx, cy) en coordonnées de carte (C176, Thomas, 2026-12-18 22 h 32) : la tour de
 * Malbuisson suit le lieu final du scénario, où qu'on l'ait déplacée dans l'atelier.
 */
export function centrerGroupe(nom: string, cx: number, cy: number, echelle = 1): void {
  const m = META.images[nom];
  if (!m) return;
  // D70 : groupe réduit autour de son pied (le bas reste où il était), lumières comprises ; idempotent
  if (echelle !== 1) {
    const mm = m as typeof m & { w0?: number; h0?: number; l0?: [number, number, string][] };
    const ls = (m as { lumieres?: [number, number, string][] }).lumieres ?? [];
    if (mm.w0 === undefined) { mm.w0 = m.w; mm.h0 = m.h; mm.l0 = ls.map(([x, y, k]) => [x - (m.x + m.w / 2), y - (m.y + m.h / 2), k]); }
    const w = mm.w0 * echelle, h = mm.h0! * echelle, yc = cy + (mm.h0! - h) / 2;
    m.w = w; m.h = h; m.x = cx - w / 2; m.y = yc - h / 2;
    mm.l0!.forEach(([x, y], i) => { if (ls[i]) { ls[i][0] = cx + x * echelle; ls[i][1] = yc + y * echelle; } });
    return;
  }
  const dx = cx - (m.x + m.w / 2), dy = cy - (m.y + m.h / 2);
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;
  m.x += dx;
  m.y += dy;
  for (const l of (m as { lumieres?: [number, number, string][] }).lumieres ?? []) { l[0] += dx; l[1] += dy; }
}

/** D328 : l'île change sans recharger la page ; les dessins et masques calculés pour l'ancienne sont oubliés. */
export function viderCachesBatiments(): void {
  for (const m of [ALIAS, CACHE, MURS, BOITES, MASQUES, JACHERE] as Map<string, unknown>[]) m.clear();
}
