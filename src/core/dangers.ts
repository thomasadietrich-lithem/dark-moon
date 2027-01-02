/**
 * D460, n° 5 (Thomas, 2027-01-02 : « Oui, ces trois-là ») : les dangers du moment, déduits de l'état de la partie. La
 * pastille rouge de la cloche ne compte que ceux-là ; un danger disparaît de la liste dès qu'il est réglé.
 */
import type { Stock } from "../data/batiments";
import { INFLUENCE_DECLIN } from "../data/seuils";

export interface Danger {
  /** Une seule ligne par danger. */
  cle: string;
  titre: string;
  texte: string;
  /** Remplace {n} et {c} dans le titre et le texte. */
  n?: number;
  c?: number;
  picto: string;
  /** Ce que « Voir » montre : une région de la carte, ou la page d'une réserve. */
  region?: number;
  reserve?: Stock;
}

/** Ce que la cloche a besoin de savoir de la partie. Seulement ce que le joueur a déjà le droit de voir. */
export interface EtatDangers {
  citadelle: number;
  famine: boolean;
  nourriture: number;
  /** Réserves qui ne tiendront pas l'hiver. */
  hiver: ReadonlySet<Stock>;
  sansAbri: number;
  /** Bandes visibles ; `chezVous` : sur une de vos régions ; `menace` : en marche vers vous, ou libre de venir d'à côté. */
  bandes: { region: number; cranes: number; chezVous: boolean; menace: boolean }[];
  feux: number[];
  infectees: number[];
  isolees: number[];
  influence: { aristocrates: number; miliciens: number; clerge: number } | null;
  enRetard: boolean;
}

function bandes(cle: string, l: EtatDangers["bandes"], texte: string): Danger[] {
  if (!l.length) return [];
  const forte = l.reduce((a, b) => (b.cranes > a.cranes ? b : a));
  const n = l.length, c = forte.cranes;
  const titre = n > 1 ? (l.every((b) => b.cranes === c) ? (c > 1 ? "{n} bandes de {c} crânes" : "{n} bandes de 1 crâne") : "{n} bandes, jusqu'à {c} crânes") : c > 1 ? "Une bande de {c} crânes" : "Une bande de 1 crâne";
  return [{ cle, titre, texte, n, c, picto: "crane", region: forte.region }];
}

/** Du plus pressé au moins pressé. */
export function dangersEnCours(e: EtatDangers): Danger[] {
  const d: Danger[] = [];
  d.push(...bandes("bandes_ici", e.bandes.filter((b) => b.chezVous), "Sur vos terres."));
  if (e.feux.length) d.push({ cle: "feu", titre: "Incendie", texte: e.feux.length > 1 ? "{n} régions brûlent." : "Une région brûle.", n: e.feux.length, picto: "incendie", region: e.feux[0] });
  if (e.famine) d.push({ cle: "faim", titre: e.nourriture > 0 ? "Disette" : "Famine", texte: e.nourriture > 0 ? "Nourriture insuffisante le mois prochain." : "Vos habitants meurent de faim.", picto: "nourriture", reserve: "nourriture" });
  d.push(...bandes("bandes_pres", e.bandes.filter((b) => !b.chezVous && b.menace), "Près de vos terres."));
  if (e.infectees.length) d.push({ cle: "mal", titre: e.infectees.length > 1 ? "{n} régions infectées" : "Une région infectée", texte: "Le mal peut passer aux voisines.", n: e.infectees.length, picto: "remede", region: e.infectees[0] });
  if (e.influence) {
    const noms = { aristocrates: "Les Aristocrates à {n} %", miliciens: "Les Miliciens à {n} %", clerge: "Le Clergé à {n} %" } as const;
    for (const k of ["aristocrates", "miliciens", "clerge"] as const) {
      if (e.influence[k] >= INFLUENCE_DECLIN.alerte) d.push({ cle: k, titre: noms[k], texte: "À 100 %, la partie est perdue.", n: Math.floor(e.influence[k]), picto: "couronne" });
    }
  }
  if (e.hiver.has("nourriture") && !e.famine) d.push({ cle: "hiver_nourriture", titre: "L'hiver approche", texte: "Pas assez de nourriture jusqu'à fin février.", picto: "nourriture", reserve: "nourriture" });
  if (e.hiver.has("bois")) d.push({ cle: "hiver_bois", titre: "L'hiver approche", texte: "Pas assez de bois jusqu'à fin février.", picto: "bois", reserve: "bois" });
  if (e.sansAbri > 0) d.push({ cle: "abri", titre: "Sans-abri", texte: "Il manque des Maisons.", picto: "maison", region: e.citadelle });
  if (e.isolees.length) d.push({ cle: "isolee", titre: e.isolees.length > 1 ? "{n} régions isolées" : "Région isolée", texte: "Coupée de la citadelle, une région ne produit plus.", n: e.isolees.length, picto: "drapeau", region: e.isolees[0] });
  if (e.enRetard) d.push({ cle: "retard", titre: "Le peuple s'impatiente", texte: "Objectif en retard : la Peur monte.", picto: "crane" });
  return d;
}
