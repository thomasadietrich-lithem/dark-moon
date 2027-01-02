/**
 * D466 (Thomas, 2027-01-01 : « Oui, A, B, C et E ») : ce qu'un choix va changer, calculé avec les vraies règles du jeu,
 * avant de le payer. Le solde du mois est le même partout : sous les réserves, dans la roue et dans la page Économie.
 */
import { MAISONS, STOCKS, type Batiment, type Prix, type Stock } from "../data/batiments";
import { moisHiver } from "./calendrier";
import type { Jeu } from "./jeu";

/** Ce qui rentre moins ce qui sort, en un mois, arrondi comme à l'écran. */
export function soldeMois(production: number, consommation: number): number {
  return Math.round(production - consommation) || 0; // jamais « −0 »
}

/** « +6 », « −4 » ou « 0 ». */
export function signe(v: number): string {
  return v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0";
}

/** Un effet d'un chantier : solde du mois d'une ressource, ou places (habitants, réserve). */
export interface Gain { stock: Stock; avant: number; apres: number; genre: "mois" | "places"; /** Champs et pêche en plein hiver : chiffre hors hiver. */ horsHiver?: boolean }

type Partie = Pick<Jeu, "batiments" | "base" | "stocks" | "moisEnCours" | "production" | "consommation" | "logement" | "capacite">;

/**
 * Effets du chantier `bat`, une fois fini au niveau `niveau`. La partie est changée le temps du calcul, puis remise
 * exactement comme avant.
 */
export function apercuChantier(j: Partie, tuile: number, bat: Batiment, niveau: number): Gain[] {
  const deBase = bat.id in j.base;
  const depot = bat.id.startsWith("depot_") ? (bat.id.slice(6) as Stock) : null;
  const saison = (bat.id === "champs" || bat.id === "pecheurs") && moisHiver(j.moisEnCours);
  const lire = () => {
    const p = j.production(saison ? false : undefined), c = j.consommation();
    return { solde: Object.fromEntries(STOCKS.map((k) => [k, soldeMois(p[k], c[k])])) as Record<Stock, number>, logis: j.logement(), place: depot ? j.capacite(depot) : 0 };
  };
  const a = lire();
  const base = j.base[bat.id], debout = j.batiments.get(tuile);
  if (deBase) j.base[bat.id] = niveau;
  else j.batiments.set(tuile, { ...debout, id: bat.id, niveau, produit: bat.produit });
  let b: ReturnType<typeof lire>;
  try {
    b = lire();
  } finally {
    if (deBase) j.base[bat.id] = base;
    else if (debout) j.batiments.set(tuile, debout);
    else j.batiments.delete(tuile);
  }
  if (depot) return [{ stock: depot, avant: a.place, apres: b.place, genre: "places" }];
  if (bat.id === MAISONS.id) {
    const r: Gain[] = [{ stock: "population", avant: a.logis, apres: b.logis, genre: "places" }];
    for (const k of ["or", "bois"] as Stock[]) if (a.solde[k] !== b.solde[k]) r.push({ stock: k, avant: a.solde[k], apres: b.solde[k], genre: "mois" });
    return r;
  }
  return bat.produit ? [{ stock: bat.produit, avant: a.solde[bat.produit], apres: b.solde[bat.produit], genre: "mois", ...(saison ? { horsHiver: true } : {}) }] : [];
}

/** Ce qui restera de chaque réserve payée (négatif : ce qui manque). Les réserves que le prix ne touche pas n'y sont pas. */
export function resteApres(prix: Prix, stocks: Record<Stock, number>): Partial<Record<Stock, number>> {
  const r: Partial<Record<Stock, number>> = {};
  for (const k of STOCKS) if ((prix[k] ?? 0) > 0) r[k] = Math.floor(stocks[k]) - (prix[k] ?? 0);
  return r;
}

/** D460 F : ce que toute une ligne gagne par mois quand sa recherche la fait passer au niveau `niveau` (D461). */
export interface GainLigne { bat: string; stock: Stock; nb: number; gain: number }
export function apercuLigne(j: Pick<Jeu, "batiments" | "moisEnCours" | "production">, bat: Batiment, niveau: number): GainLigne | null {
  if (!bat.produit) return null;
  const l = [...j.batiments.values()].filter((b) => b.id === bat.id && b.niveau > 0 && b.niveau < niveau);
  const saison = (bat.id === "champs" || bat.id === "pecheurs") && moisHiver(j.moisEnCours) ? false : undefined;
  const avant = j.production(saison)[bat.produit], niveaux = l.map((b) => b.niveau);
  let apres: number;
  try {
    for (const b of l) b.niveau = niveau;
    apres = j.production(saison)[bat.produit];
  } finally {
    l.forEach((b, i) => { b.niveau = niveaux[i]; });
  }
  return { bat: bat.id, stock: bat.produit, nb: l.length, gain: Math.round(apres - avant) };
}
