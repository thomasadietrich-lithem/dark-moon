/**
 * Campagne 2, « Le jour des rechutes » : les hommes payés reviennent pour la racine, sur les deux landes à la fois. Une
 * bande qui atteint une Herboristerie sans défense arrache un sac, puis quitte la plaine ; la battre rend le sac, qui
 * donne un remède. La marche et le combat restent dans combat.ts.
 */
import { RACINE } from "../data/brigands";
import type { Bande } from "./combat";

export interface EtatRacine {
  /** Ce qu'il est advenu de chaque bande envoyée sur une lande. */
  issues: Record<string, "gardee" | "volee">;
  /** Sacs repris depuis le début, et au début de l'objectif en cours. */
  repris: number;
  reprisDebut?: number;
  /** Jour depuis lequel il n'y a plus de voleur dans la plaine : d'autres viennent plus tard. */
  vide?: number;
}
export const racineNeuve = (): EtatRacine => ({ issues: {}, repris: 0 });

/** Lit le sort des bandes envoyées ; rend celles qui viennent de se régler. */
export function lireLandes(e: EtatRacine, attaques: string[], bandeDe: (a: string) => number | undefined, bandes: Bande[]): { attaque: string; issue: "gardee" | "volee" }[] {
  const out: { attaque: string; issue: "gardee" | "volee" }[] = [];
  for (const a of attaques) {
    const id = bandeDe(a);
    if (id === undefined || e.issues[a]) continue;
    const b = bandes.find((x) => x.id === id && x.pv > 0);
    if (b && !b.racine) continue;
    out.push({ attaque: a, issue: (e.issues[a] = b ? "volee" : "gardee") });
  }
  return out;
}
/** Tout est volé, et plus un voleur dans la plaine : ils reviendront, sinon laisser faire suffirait. */
export const toutVole = (e: EtatRacine, attaques: string[]): boolean => attaques.every((a) => e.issues[a] === "volee");

/** Landes réglées : il faut en avoir gardé une au moins pour que la dernière compte. */
export const landesReglees = (e: EtatRacine | undefined, attaques: string[]): number =>
  !e ? 0 : Math.min(attaques.filter((a) => e.issues[a]).length, toutVole(e, attaques) ? attaques.length - 1 : attaques.length);

/** Une bande sur sa lande arrache la racine quelques jours ; rend vrai quand son sac est plein. */
export function arracher(b: Bande, jour: number): boolean {
  b.pilleDepuis ??= jour;
  if (jour - b.pilleDepuis < RACINE.arrachage) return false;
  b.racine = 1;
  return true;
}
export const voleurs = (bandes: Bande[]): Bande[] => bandes.filter((b) => b.pv > 0 && !!b.racine);
