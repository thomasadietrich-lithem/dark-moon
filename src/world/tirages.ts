/**
 * Liste des tirages des parties libres, pour le mode admin (D40, Thomas, 2026-12-23) : le calendrier des prochains
 * jours et, pour chaque intrigue, quelques graines choisies pour montrer ses variantes (carte, âge, saison de départ).
 * Rien n'est écrit à la main : une trame ajoutée à la bibliothèque apparaît seule. Même résultat à chaque ouverture.
 */
import { saisonDu, type Saison } from "../core/calendrier";
import { ESSAIS_HASARD, ESSAIS_TIRAGE, EXEMPLES_TIRAGE } from "../data/libre";
import { GRAINE_MAX } from "../data/generation";
import { FAMILLES, type Trame } from "../data/trames";
import type { IdVariateur } from "../data/variateurs";
import { genererPartie, graineDe, niveauDe, type PartieGeneree } from "./generation";
import { partiesDuJour, type PartieDuJour } from "./jour";

export interface Tirage { graine: number; titre: string; terrain: string; age: number; niveau: number; saison: Saison; trame?: string; variateurs: IdVariateur[] }

export function tirageDe(p: PartieGeneree): Tirage {
  return { graine: p.graine, titre: p.scenario.titre, terrain: p.terrain, age: p.age, niveau: p.niveau, saison: saisonDu(p.scenario.saisons?.debut_jour ?? 165), trame: p.trame, variateurs: p.scenario.variateurs ?? [] };
}

/** Niveau des parties d'une trame : les familles sont réparties entre les trois places du jour (genererPartie). */
export function niveauTrame(t: Trame): number {
  return (FAMILLES.indexOf(t.famille) % 3) + 1;
}

/** Garde les tirages les plus différents entre eux : d'abord une règle en plus ou une carte jamais vue, puis un âge, puis une saison. */
export function varier(candidats: Tirage[], n: number): Tirage[] {
  const reste = [...candidats];
  const pris: Tirage[] = [];
  while (pris.length < n && reste.length) {
    const vus = (f: (x: Tirage) => unknown, c: Tirage) => pris.filter((x) => f(x) === f(c)).length;
    const regles = (c: Tirage) => c.variateurs.reduce((s, v) => s + pris.filter((x) => x.variateurs.includes(v)).length, 0);
    const cout = (c: Tirage) => regles(c) * 3 + vus((x) => x.terrain, c) * 3 + vus((x) => x.age, c) * 2 + vus((x) => x.saison, c);
    let k = 0;
    for (let i = 1; i < reste.length; i++) if (cout(reste[i]) < cout(reste[k])) k = i;
    pris.push(...reste.splice(k, 1));
  }
  return pris;
}

/** Exemples représentatifs des variantes d'une trame : ce sont de vraies graines, celles que le jeu peut tirer. */
export function exemplesTrame(t: Trame, n = EXEMPLES_TIRAGE): Tirage[] {
  const niveau = niveauTrame(t);
  const candidats: Tirage[] = [];
  let essais = 0;
  for (let g = 1; g <= GRAINE_MAX && essais < ESSAIS_TIRAGE; g++) {
    if (niveauDe(g) !== niveau) continue;
    essais++;
    const p = genererPartie(g);
    if (p.trame === t.id) candidats.push(tirageDe(p));
  }
  return varier(candidats, n);
}

/**
 * Graine tirée à partir d'un nombre quelconque (l'heure). Avec une trame, une graine de cette trame-là ; « autre » est
 * la graine à ne pas redonner. D190 (Thomas, 2026-12-26) : le bouton Jouer du mode admin repartait toujours avec la
 * graine 1, donc avec la même intrigue, quelle que soit celle choisie dans la liste.
 */
export function graineAuHasard(depart: number, trame?: Trame, autre = 0): number {
  for (let k = 0; k < ESSAIS_HASARD; k++) {
    const g = graineDe(depart + Math.imul(k, 7919));
    if (g !== autre && (!trame || (niveauDe(g) === niveauTrame(trame) && genererPartie(g).trame === trame.id))) return g;
  }
  return trame ? exemplesTrame(trame, 1)[0].graine : graineDe(depart + 1);
}

/**
 * Les parties en ligne à cette heure, puis les `tours` − 1 renouvellements suivants de chaque place. On suit la fin de
 * chaque partie : l'heure du renouvellement change d'un jour à l'autre, avancer de 24 h en sauterait ou en répéterait.
 */
export function calendrier(maintenant: number, tours: number): PartieDuJour[][] {
  const out = [partiesDuJour(maintenant)];
  while (out.length < tours) out.push(out[out.length - 1].map((p) => partiesDuJour(p.fin)[p.place]));
  return out;
}
