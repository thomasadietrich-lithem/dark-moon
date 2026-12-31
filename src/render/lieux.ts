/** Dessins des lieux des parties libres (fil BÂTIMENTS), au sol : sous les bâtiments, la nuit et la brume. */
import { EMPLACEMENTS } from "./ile";
import DONNEES from "../data/lieux_libres.json";
import type { LieuPose } from "../core/lieux";
import { boiteCase } from "./batiments";
import { placeLieu, type CarteDessin } from "../core/place_lieu";

declare const __LIEUX_LIBRES__: Record<string, string>;
const CACHE = new Map<string, HTMLImageElement>();
function image(nom: string): HTMLImageElement | null {
  const src = __LIEUX_LIBRES__[nom];
  if (!src) return null;
  let im = CACHE.get(nom);
  if (!im) { im = new Image(); im.src = src; CACHE.set(nom, im); }
  return im.complete && im.naturalWidth ? im : null;
}

/** Place du dessin autour du centre de sa région (règles : src/core/place_lieu.ts), calculée une fois par carte. */
let placesDe: CarteDessin["fiches"] | null = null;
const places = new Map<number, [number, number]>();
/** L'eau de la carte vient de changer (variation, chargement) : les places sont à recalculer. */
export function oublierPlaces(): void { places.clear(); }
function place(c: CarteDessin, id: number): [number, number] {
  if (placesDe !== c.fiches) { places.clear(); placesDe = c.fiches; } // autre carte
  let p = places.get(id);
  if (!p) {
    // le brasero et la tour de guet de la case ont leur emplacement fixe (px sol 2560 → ×0,5)
    const e = EMPLACEMENTS[String(id)];
    p = placeLieu(c, id, boiteCase(id), e && [e[0] * 0.5, e[1] * 0.5]);
    places.set(id, p);
  }
  return p;
}

/** D70 (Thomas, 2026-12-24 16 h 33 : « le relais de chasse, il est physiquement beaucoup trop grand ») : taille par dessin. */
// D153 (Thomas, 2026-12-26 : « le village de Mahaut, il a l'air énorme ») : chaque dessin ramené à la même taille visible
// (environ 140 px de son image de 256), à côté de la citadelle ; le relais (loge) garde sa réduction de D70
const ECHELLE_LIEU: Record<string, number> = {
  ferme: 0.7, village_puits: 0.64, bourg: 0.62, loge: 0.6, tombe: 0.71, mare_gelee: 0.71, terres_grasses: 0.62, camp: 0.71,
  bois_fagots: 0.8, hautecombe: 0.69, croisee: 0.72, clos_neuf: 0.65, derniere_borne: 0.76, garenne: 0.74, tour_de_trop: 0.76,
};

/**
 * D108 (Thomas, 2026-12-25 : « l'échelle vis à vis de la citadelle. Les lieux secrets doivent être visibles, mais pas non
 * plus énormes ») : taille des lieux secrets, par dessin.
 */
const ECHELLE_SECRET = 0.7;
const ECHELLE_SECRETS: Record<string, number> = { terres_grasses: 0.5, camp: 0.6, village_puits: 0.5, ferme: 0.55, hautecombe: 0.55, croisee: 0.5 };
/** Sol assombri sous un lieu secret : la friche est terne, un camp ou une tombe s'y perdait. */
function assombrir(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const d = g.createRadialGradient(x, y, r * 0.2, x, y, r);
  d.addColorStop(0, "rgba(28,24,16,.38)");
  d.addColorStop(1, "rgba(28,24,16,0)");
  g.fillStyle = d;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function poser(g: CanvasRenderingContext2D, im: HTMLImageElement, c: CarteDessin, id: number, lieu = "", secret = false): void {
  const k = (0.5 / DONNEES.px_par_px_sol_2560) * (secret ? ECHELLE_SECRETS[lieu] ?? ECHELLE_SECRET : ECHELLE_LIEU[lieu] ?? 1); // px d'image → unités de carte
  const w = im.naturalWidth * k, h = im.naturalHeight * k;
  const [dx, dy] = place(c, id), f = c.fiches[id];
  g.drawImage(im, f.x + dx - w / 2, f.y + dy - h / 2, w, h);
}

export function dessinerLieux(g: CanvasRenderingContext2D, lieux: LieuPose[], carte: CarteDessin, hiver: number): void {
  for (const l of lieux) {
    const im = image(`${l.lieu}_${l.etat}`);
    if (im && l.secret) {
      const [dx, dy] = place(carte, l.region), f = carte.fiches[l.region];
      assombrir(g, f.x + dx, f.y + dy, im.naturalWidth * 0.5 * (0.5 / DONNEES.px_par_px_sol_2560) * (ECHELLE_SECRETS[l.lieu] ?? ECHELLE_SECRET));
    }
    if (im && hiver < 0.999) poser(g, im, carte, l.region, l.lieu, l.secret);
    // la version enneigée arrive et repart avec la neige du sol
    const nei = hiver > 0.01 ? image(`${l.lieu}_${l.etat}_hiver`) : null;
    if (nei) {
      g.globalAlpha = Math.min(1, hiver);
      poser(g, nei, carte, l.region, l.lieu, l.secret);
      g.globalAlpha = 1;
    }
  }
}

/** Fenêtres et feux allumés, par-dessus la nuit (n : 0 jour, 1 nuit de pleine lune). */
export function dessinerLumieresLieux(g: CanvasRenderingContext2D, lieux: LieuPose[], carte: CarteDessin, n: number): void {
  g.save();
  g.globalCompositeOperation = "screen";
  g.globalAlpha = Math.min(1, n);
  for (const l of lieux) {
    const im = l.lumieres ? image(`${l.lieu}_${l.etat}_lumieres`) : null;
    if (im) poser(g, im, carte, l.region, l.lieu, l.secret);
  }
  g.restore();
}
