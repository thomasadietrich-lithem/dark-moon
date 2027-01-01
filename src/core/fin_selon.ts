/** Campagne 2, « Le dernier village » : la fin du chapitre dépend de ce que le joueur a fait du village (soigné ou brûlé). */
import type { MesureGuide } from "./guide";
export interface FinEcrite { texte: string; mesure: MesureGuide & { type: string }; action: string }
export interface FinSelon { region: number; soignee: FinEcrite; brulee: FinEcrite }
interface AvecFin { fin_selon?: FinSelon; objectif_final: string }

/** Le scénario avec la fin qui suit ce choix ; le même objet si rien ne change. */
export function scenarioSelon<T extends AvecFin>(sc: T, sort: (region: number) => "soignee" | "brulee" | undefined): T {
  const s = sc.fin_selon && sort(sc.fin_selon.region), f = s && sc.fin_selon![s];
  return !f || sc.objectif_final === f.texte ? sc : { ...sc, objectif_final: f.texte, objectif_final_mesure: f.mesure, objectif_final_action: f.action };
}
