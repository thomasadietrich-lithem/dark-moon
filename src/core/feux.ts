/**
 * Campagne 2, « Le dernier village » : chaque soir, le garde de Corvaux allume un, deux ou trois feux. Leur nombre dit de
 * quel côté les squelettes arriveront la nuit ; eux restent cachés dans la brume. Une escouade de ce côté les arrête ;
 * sinon ils passent, et un malade du village meurt. Rien ne dessine ici, et le hasard est celui de la partie.
 */
import { FEUX } from "../data/maladie";

export interface EtatFeux { objectif: string; /** Rang du côté annoncé : 0 = un feu. */ cote: number; /** Jour où la nuit tombe. */ nuit: number; /** La bande sortie cette nuit-là. */ bande?: number; arretees: number; passees: number }
export interface ContexteFeux {
  cotes: number[];
  gardee(region: number): boolean;
  /** Fait sortir la bande dans cette région ; rend son identifiant. */
  sortir(region: number): number;
  /** Où en est la bande : battue, devant la barrière, ou encore debout ailleurs. */
  bande(id: number): "battue" | "barriere" | "debout";
  alea(): number;
}
export type FaitFeux = { type: "sortie" | "arretee" | "passee"; region: number };

const tirer = (n: number, sauf: number | undefined, alea: () => number): number => { const l = Array.from({ length: n }, (_, i) => i).filter((i) => i !== sauf); return l[Math.floor(alea() * l.length) % l.length]; };
export const feuxNeufs = (objectif: string, cotes: number, jour: number, alea: () => number): EtatFeux => ({ objectif, cote: tirer(cotes, undefined, alea), nuit: jour + FEUX.premiere, arretees: 0, passees: 0 });

/** Assez de nuits arrêtées, ou trop de nuits manquées : le garde n'allume plus rien. */
export const feuxFinis = (e: { arretees: number; passees: number }, but: number): boolean => e.arretees >= but || e.passees >= FEUX.manquees;

export function avancerFeux(e: EtatFeux, jour: number, but: number, c: ContexteFeux): FaitFeux[] {
  if (feuxFinis(e, but)) return [];
  const region = c.cotes[e.cote];
  const suite = (type: "arretee" | "passee"): FaitFeux[] => {
    if (type === "arretee") e.arretees++; else e.passees++;
    e.bande = undefined;
    // jamais deux nuits de suite du même côté : il faut lire les feux, pas attendre sur place
    e.cote = tirer(c.cotes.length, e.cote, c.alea);
    e.nuit = jour + FEUX.soir;
    return [{ type, region }];
  };
  if (e.bande !== undefined) { const b = c.bande(e.bande); return b === "debout" ? [] : suite(b === "battue" ? "arretee" : "passee"); }
  if (jour < e.nuit) return [];
  if (!c.gardee(region)) return suite("passee");
  e.bande = c.sortir(region);
  return [{ type: "sortie", region }];
}
