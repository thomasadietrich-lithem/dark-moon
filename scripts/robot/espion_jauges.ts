/** Remplace src/render/jauges pour main.ts dans la page du robot : mêmes dessins, notés au passage. */
import * as vrai from "../../src/render/jauges";
import { ecran } from "./espion";

export * from "../../src/render/jauges";

export function dessinerJauge(...a: Parameters<typeof vrai.dessinerJauge>): void {
  if (a[2] === "epees" && (a[1] as { type?: string }).type === "ennemi") ecran.jauges.push({ x: a[3], y: a[4], p: a[5] });
  vrai.dessinerJauge(...a);
}
