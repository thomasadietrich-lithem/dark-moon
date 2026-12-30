/**
 * Île affichée (campagne 2, D233). Avalune est l'île de la campagne 1 et des parties libres ; la campagne 2 se joue sur
 * d'autres îles, avec leurs propres régions, eaux, ponts et sols. L'île est choisie une fois, au chargement de la page
 * (clé « dm_ile ») : en changer recharge la page (nouvellePartie, src/main.ts). Les îles ne sont embarquées qu'avec
 * l'option --c2 de scripts/build.mjs ; sans elle, tout reste sur Avalune.
 */
import type { Fiche } from "../data/carte";
import EMPLACEMENTS_AVALUNE from "../../art/export/defense_emplacements.json";

type Lumiere = [number, number, string];
export type MetaImage = { x: number; y: number; w: number; h: number; lumieres: Lumiere[]; fumees?: [number, number][] };
type Batiments = { meta: { citadelle: number; images: Record<string, MetaImage> }; images: Record<string, string> };
type Chemins = Record<string, [number, number][][]>;
interface DonneesIle {
  fiches: Fiche[]; regions: string; eau: string; glace: string; sols: Record<string, string>; canopee: string;
  ponts: [number, number][]; routes: [number, number][][]; routesGroupes: Chemins; routesPeintes?: boolean; batiments?: { citadelle: number; images: Record<string, MetaImage>; src: Record<string, string> };
}

declare const __ILES__: Record<string, DonneesIle>;
declare const __FICHES__: Fiche[];
declare const __REGIONS__: string;
declare const __EAU__: string;
declare const __GLACE__: string;
declare const __SOLS__: Record<string, string>;
declare const __CANOPEE__: string;
declare const __PONTS__: [number, number][];
declare const __ROUTES__: [number, number][][];
declare const __ROUTES_GROUPES__: Chemins;
declare const __BATIMENTS__: Batiments;

const ILES = __ILES__;
/** Vrai si la version embarque les îles de la campagne 2. */
export const ILES_PRESENTES = Object.keys(ILES).length > 0;

const CLE = "dm_ile";
function lue(): string {
  const v = localStorage.getItem(CLE) ?? "";
  return v in ILES ? v : "";
}
/** Île de cette page : "" pour Avalune. */
export const ILE_ACTIVE = lue();
/** Île demandée pour le prochain chargement de la page. */
export function choisirIle(ile: string): void {
  if (ile) localStorage.setItem(CLE, ile); else localStorage.removeItem(CLE);
}
/** Vignette d'une île (fiche du chapitre, menu de la campagne 2). */
export const vignetteIle = (ile: string | undefined): string => ILES[ile ?? ""]?.sols.ete ?? "";
/** Île à charger pour un scénario : la sienne si elle est embarquée, sinon Avalune. */
export function ileDe(ile: string | undefined): string {
  return ile && ile in ILES ? ile : "";
}

const I: DonneesIle | undefined = ILES[ILE_ACTIVE];
export const FICHES: Fiche[] = I?.fiches ?? __FICHES__;
export const REGIONS: string = I?.regions ?? __REGIONS__;
export const EAU: string = I?.eau ?? __EAU__;
export const GLACE: string = I?.glace ?? __GLACE__;
export const SOLS: Record<string, string> = I?.sols ?? __SOLS__;
export const CANOPEE: string = I?.canopee ?? __CANOPEE__;
export const PONTS: [number, number][] = I?.ponts ?? __PONTS__;
export const ROUTES: [number, number][][] = I?.routes ?? __ROUTES__;
export const ROUTES_GROUPES: Chemins = I ? I.routesGroupes : __ROUTES_GROUPES__;
/** D318 : les sols portent-ils déjà les routes peintes ? Sinon le jeu dessine toute la piste, d'un seul trait. */
export const ROUTES_PEINTES: boolean = I ? I.routesPeintes !== false : true;
export const EMPLACEMENTS: Record<string, [number, number]> = I ? {} : (EMPLACEMENTS_AVALUNE as unknown as Record<string, [number, number]>);
export const BATIMENTS: Batiments = I ? batimentsDe(I) : __BATIMENTS__;

/**
 * Bâtiments d'une île : ceux peints pour elle, sinon ceux d'une région d'Avalune de même ressource, posés à la même place
 * par rapport au centre de la région. La citadelle reprend le dessin de référence (citg…, src/render/batiments.ts).
 */
function batimentsDe(ile: DonneesIle): Batiments {
  const base = __BATIMENTS__;
  const images: Record<string, MetaImage> = {}, src: Record<string, string> = {};
  const donneuses = new Map<string, number[]>();
  for (const f of __FICHES__) if (f.ressource && base.meta.images[`case${f.id}_1`]) donneuses.set(f.ressource, [...(donneuses.get(f.ressource) ?? []), f.id]);
  for (const nom of Object.keys(base.meta.images)) if (!nom.startsWith("case") && !/^cit\d/.test(nom)) { images[nom] = base.meta.images[nom]; src[nom] = base.images[nom]; }
  if (!ile.batiments) for (const f of ile.fiches) {
    const liste = f.ressource ? donneuses.get(f.ressource) : undefined;
    if (!liste) continue;
    const d = __FICHES__[liste[f.id % liste.length]], dx = f.x - d.x, dy = f.y - d.y;
    for (const suffixe of ["1", "2", "3", "1_ruine", "2_ruine", "3_ruine"]) {
      const m = base.meta.images[`case${d.id}_${suffixe}`], s = base.images[`case${d.id}_${suffixe}`];
      if (!m || !s) continue;
      const nom = `case${f.id}_${suffixe}`;
      images[nom] = { ...m, x: m.x + dx, y: m.y + dy, lumieres: m.lumieres.map(([x, y, k]) => [x + dx, y + dy, k] as Lumiere), fumees: m.fumees?.map(([x, y]) => [x + dx, y + dy] as [number, number]) };
      src[nom] = s;
    }
  }
  return { meta: { citadelle: ile.batiments?.citadelle ?? -1, images: { ...images, ...ile.batiments?.images } }, images: { ...src, ...ile.batiments?.src } };
}
