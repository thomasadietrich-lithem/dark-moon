/**
 * Escouades sur la carte (Thomas, 2026-12-16) : un groupe de soldats peints mené par un grand porte-étendard.
 * Rang 1 à 3 = recherche Militaire I à III : 6, 10 puis 15 hommes, sans chevaux. La bannière ondule (6 images en
 * fondu). Images : art/escouades/escouades.py (dessin du fil troupes, style « Maquette peinte »).
 */
import { ajouterPictos, type Ctx } from "./pictos";
import { avecHalo, socleTroupe } from "./troupes";

type MetaRang = { w: number; h: number; ax: number; ay: number; hommes: number };
declare const __ESCOUADES__: { meta: { u: number; phases: number; rangs: Record<string, MetaRang>; morts: Record<string, MetaRang> }; images: Record<string, string[]>; morts: Record<string, string[]> };

/** Un pas de soldat vaut 6 unités de carte : la bannière se voit bien, même en vue d'ensemble. */
const U_CARTE = 6;
const META = __ESCOUADES__.meta;
const K = U_CARTE / META.u; // unités de carte par pixel d'image
const charger = (src: string): HTMLImageElement => {
  const im = new Image();
  im.src = src;
  im.decode?.().catch(() => {});
  return im;
};
const IMAGES: Record<number, HTMLImageElement[]> = {};
// D27 (Thomas, 2026-12-27 18 h 25 : « TB ») : morts relevés par la Fossoyeuse, squelettes sous notre étendard bleu (fil TROUPES)
const IMAGES_MORTS: Record<number, HTMLImageElement[]> = {};
for (const r of [1, 2, 3]) {
  IMAGES[r] = __ESCOUADES__.images[r].map(charger);
  IMAGES_MORTS[r] = __ESCOUADES__.morts[r].map(charger);
}

/** Rang affiché (1 à 3) à partir du rang de recherche (0 à 2). */
export function rangDe(rangMilitaire: number): number {
  return Math.min(3, Math.max(1, rangMilitaire + 1));
}

/** Rectangle de l'escouade sur la carte (pour toucher) ; x, y = pied du porte-étendard. */
export function boiteEscouade(rang: number, x: number, y: number): { x0: number; y0: number; x1: number; y1: number } {
  const m = META.rangs[rang];
  return { x0: x - m.ax * K, y0: y - m.ay * K, x1: x + (m.w - m.ax) * K, y1: y + (m.h - m.ay) * K };
}

/** Dessine une escouade, coordonnées de carte. */
export function dessinerEscouade(g: Ctx, rang: number, x: number, y: number, t: number, decalage: number, mort = false): void {
  const m = mort ? META.morts[rang] : META.rangs[rang];
  const ims = mort ? IMAGES_MORTS[rang] : IMAGES[rang];
  const ph = (t * 4 + decalage) % META.phases;
  const k = Math.floor(ph);
  const a = ims[k];
  const b = ims[(k + 1) % META.phases];
  if (!a.complete || !a.naturalWidth) return;
  const x0 = x - m.ax * K;
  const y0 = y - m.ay * K;
  const w = m.w * K;
  const h = m.h * K;
  // C546 : ombre douce et halo doré sous nos escouades
  socleTroupe(g, x0 + w * 0.5, y0 + h * 0.9, Math.max(30, w * 0.62), true, 1.3);
  // les soldats sont identiques d'une image à l'autre : seul le gonfanon change, le fondu ne laisse pas de double
  // liseré clair (contraste sous la météo) : copies avec halo, faites une fois
  const ha = avecHalo(a), hb = avecHalo(b);
  const pa = ha === a ? 0 : (6 * w) / a.naturalWidth, pb = hb === b ? 0 : (6 * w) / (b.naturalWidth || 1);
  g.drawImage(ha, x0 - pa, y0 - pa * (h / w) * (a.naturalWidth / a.naturalHeight), w + 2 * pa, h + 2 * pa * (h / w) * (a.naturalWidth / a.naturalHeight));
  if (b.complete && b.naturalWidth) {
    const s = g.globalAlpha;
    g.globalAlpha = s * (ph - k);
    g.drawImage(hb, x0 - pb, y0 - pb * (h / w) * (b.naturalWidth / b.naturalHeight), w + 2 * pb, h + 2 * pb * (h / w) * (b.naturalWidth / b.naturalHeight));
    g.globalAlpha = s;
  }
}

/** Picto « escouade » (menu de la citadelle) : l'escouade de Milice, réduite. */
let rangPicto = 1;
export function rangDuPicto(r: number): void {
  rangPicto = r;
}
ajouterPictos({
  escouade: (g) => {
    const m = META.rangs[rangPicto];
    const im = IMAGES[rangPicto][0];
    if (!im.complete || !im.naturalWidth) return;
    const s = 2.3 / Math.max(m.w, m.h);
    g.drawImage(im, -m.w * s / 2, -m.h * s / 2 - 0.05, m.w * s, m.h * s);
  },
});
