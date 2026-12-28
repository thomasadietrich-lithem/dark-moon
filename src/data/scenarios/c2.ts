/** Campagne 2, « Le mal des ardents » (D233) : ce que ses chapitres ont en commun. */
import FICHES_1 from "../../../art/export/iles/ardents_1/regions.json";
import FICHES_2 from "../../../art/export/iles/ardents_2/regions.json";
import FICHES_3 from "../../../art/export/iles/plaine_3/regions.json";
import FICHES_4 from "../../../art/export/iles/ardents_4/regions.json";
import type { RegleDevoilement } from "./s01";

export const CAMPAGNE = "Le mal des ardents";
const ILES: Record<string, { id: number; x: number; y: number }[]> = { ardents_1: FICHES_1, ardents_2: FICHES_2, plaine_3: FICHES_3, ardents_4: FICHES_4 };

/** Place de la citadelle : le centre de sa région, en coordonnées de l'atelier (1600 × 900). */
export function citadelle(ile: string, region: number): { el: string; x: number; y: number; region: number }[] {
  const f = ILES[ile].find((x) => x.id === region)!;
  return [{ el: "base", x: f.x / 0.8, y: f.y / 0.8, region }];
}

/** Le joueur connaît déjà le jeu : tout est ouvert d'emblée, sauf la lune de sang, absente de ces chapitres. */
export const TOUT_OUVERT: RegleDevoilement[] = [
  ...["carte", "economie", "calendrier", "saisons", "hiver", "pleine_lune", "arbre", "briques", "influence", "escouade", "attaques", "peur", "paliers_influence", "evenements_influence", "impot_exceptionnel", "pierre"]
    .map((el): RegleDevoilement => ({ el, depart: "allume", allume: null })),
  { el: "lune_sang", depart: "cache", allume: null },
];

/** Fiche « Nouveau », ouverte en fenêtre quand sa condition est remplie. */
export function fiche(el: string, titre: string, texte: string, allume: RegleDevoilement["allume"], illustration: string): RegleDevoilement {
  return { el, depart: "cache", allume, cibles: [], astuces: [], fenetre: { modele: "explication_critique", sur: "Nouveau", titre, texte, bouton: "Compris", illustration } };
}
