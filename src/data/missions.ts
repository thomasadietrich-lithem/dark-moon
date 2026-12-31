/**
 * Missions de la campagne et partie libre (prise en main, claude/PRISE_EN_MAIN.md, validée par Thomas le 2026-12-18).
 * La partie libre reprend la mission 1 et y ajoute le contenu mis de côté (guetteur, lunes de sang) ; tout y est allumé.
 */
import { S01, type Scenario } from "./scenarios/s01";
import { S02 } from "./scenarios/s02";
import { S03 } from "./scenarios/s03";
import { S04 } from "./scenarios/s04";
import { S05 } from "./scenarios/s05";
import { S06 } from "./scenarios/s06";
import { S07 } from "./scenarios/s07";
import { S08 } from "./scenarios/s08";
import { S09 } from "./scenarios/s09";
import { S10 } from "./scenarios/s10";
import { S11 } from "./scenarios/s11";
import { S12 } from "./scenarios/s12";
import { RESERVE } from "./scenarios/reserve";
import { genererPartie, type PartieGeneree } from "../world/generation";
import { ORDRE_C2, TRONC } from "./campagne2";
import { ACQUIS_DEPART } from "./technologies";

export const MISSIONS: Scenario[] = [S01, S02, S03, S04, S05];
/** Campagne 2, « Le mal des ardents » (D233) : chapitres écrits. Leur ordre est dans campagne2.ts. Les menus ne la montrent que si ses îles sont embarquées. */
export const CAMPAGNE_2: Scenario[] = [S06, S07, S08, S09, S10, S11, S12];
const ecrite = (mission: number): boolean => CAMPAGNE_2.some((s) => s.mission === mission);

/** Campagne et chapitre d'une mission : la mission 6 est le chapitre 3 de la campagne 2 (D326). */
export function chapitreDe(mission: number): { campagne: number; chapitre: number } {
  const i = ORDRE_C2.indexOf(mission);
  return i >= 0 ? { campagne: 2, chapitre: i + 1 } : { campagne: 1, chapitre: Math.max(1, mission) };
}
/** Mission du chapitre suivant ; 0 s'il n'y en a pas, s'il n'est pas écrit, ou si le joueur doit choisir sur la carte. */
export function missionSuivante(mission: number): number {
  const { campagne, chapitre } = chapitreDe(mission);
  if (campagne === 1) return chapitre < MISSIONS.length ? mission + 1 : 0;
  const m = chapitre < TRONC ? ORDRE_C2[chapitre] : 0;
  return ecrite(m) ? m : 0;
}

/** Cause de défaite du jeu → nom écrit dans le champ « defaites » des scénarios (le test vérifie chaque nom). */
export const DEF: Record<string, string> = { citadelle: "citadelle", peur: "peur", population: "famine_totale", faction: "faction" };

export const LIBRE: Scenario = {
  ...S01,
  id: "libre",
  evenements: [...S01.evenements, ...RESERVE.evenements],
  lunes_sang: RESERVE.lunes_sang,
  defaites: undefined,
  devoilement: [],
  saisons: { mode: "normal" },
};

/** Scénario d'une partie : la mission n de la campagne (1 à …), ou la partie libre (tirée par sa graine, s'il y en a une). */
export function scenarioDe(mode: "campagne" | "libre", mission: number, graine?: number): Scenario {
  if (mode === "libre") return graine ? partieDe(graine).scenario : LIBRE;
  return CAMPAGNE_2.find((s) => s.mission === mission) ?? MISSIONS[Math.min(MISSIONS.length, Math.max(1, mission)) - 1];
}

/** Partie libre tirée par sa graine (fil MODE LIBRE, 2026-12-20) ; gardée en mémoire, le tirage ne change jamais. */
let derniere: PartieGeneree | null = null;
export function partieDe(graine: number): PartieGeneree {
  if (derniere?.graine !== graine) derniere = genererPartie(graine);
  return derniere;
}

/** Âge de départ : celui du scénario, sinon II dès la mission 3 (la mission 2 s'y termine, C253), sinon I. */
export function ageDepart(sc: Scenario, mode: "campagne" | "libre", mission: number): number {
  return (sc as { age_depart?: number }).age_depart ?? (mode === "campagne" && mission >= 3 ? 2 : 1);
}

/** Recherches acquises au départ (bloc « État de départ » de l'atelier) : acquis de base, âges, puis celles du scénario. */
export function recherchesDepart(sc: Scenario, mode: "campagne" | "libre", mission: number): string[] {
  const r = new Set(ACQUIS_DEPART);
  for (let a = 2; a <= ageDepart(sc, mode, mission); a++) r.add(`age${a}`);
  for (const id of sc.recherches_depart ?? []) r.add(id);
  return [...r];
}
