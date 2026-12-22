/** Remplace src/render/troupes pour main.ts dans la page du robot : mêmes dessins, notés au passage. */
import * as vrai from "../../src/render/troupes";
import { ecran } from "./espion";

export * from "../../src/render/troupes";

export function dessinerBande(...a: Parameters<typeof vrai.dessinerBande>): void {
  // sous la brume, la troupe est peinte sur une toile à part puis posée en ombre grise sur la carte
  const ombre = !a[0].canvas.isConnected;
  if (!ombre || !ecran.bandes.has(a[6])) ecran.bandes.set(a[6], { x: a[3], y: a[4], a: a[0].globalAlpha, marche: false, ombre });
  vrai.dessinerBande(...a);
}

export function dessinerColonne(...a: Parameters<typeof vrai.dessinerColonne>): void {
  const [x, y] = a[3](0);
  if (a[0].canvas.isConnected) ecran.bandes.set(a[5], { x, y, a: a[0].globalAlpha, marche: true, ombre: false });
  vrai.dessinerColonne(...a);
}
