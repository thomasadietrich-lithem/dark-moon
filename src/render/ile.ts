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
export let ILE_ACTIVE = lue();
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

export let FICHES: Fiche[];
export let REGIONS: string;
export let EAU: string;
export let GLACE: string;
export let SOLS: Record<string, string>;
export let CANOPEE: string;
export let PONTS: [number, number][];
export let ROUTES: [number, number][][];
export let ROUTES_GROUPES: Chemins;
export let ROUTES_PEINTES: boolean;
export let EMPLACEMENTS: Record<string, [number, number]>;
export let BATIMENTS: Batiments;
/** D328 (30/12) : données de l'île active ; changées sans recharger la page (ES : liaisons vivantes). */
function appliquer(): void {
  const I: DonneesIle | undefined = ILES[ILE_ACTIVE];
  FICHES = I?.fiches ?? __FICHES__;
  REGIONS = I?.regions ?? __REGIONS__;
  EAU = I?.eau ?? __EAU__;
  GLACE = I?.glace ?? __GLACE__;
  SOLS = I?.sols ?? __SOLS__;
  CANOPEE = I?.canopee ?? __CANOPEE__;
  PONTS = I?.ponts ?? __PONTS__;
  ROUTES = I?.routes ?? __ROUTES__;
  ROUTES_GROUPES = I ? I.routesGroupes : __ROUTES_GROUPES__;
  ROUTES_PEINTES = I ? I.routesPeintes !== false : true;
  EMPLACEMENTS = I ? {} : (EMPLACEMENTS_AVALUNE as unknown as Record<string, [number, number]>);
  BATIMENTS = I ? batimentsDe(I) : __BATIMENTS__;
}
appliquer();
/** D328 : passe sur une autre île sans recharger la page (le plein écran reste). */
export function activerIle(ile: string): void {
  choisirIle(ile);
  ILE_ACTIVE = ile in ILES ? ile : "";
  appliquer();
}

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
