/** Remplace src/render/troupes pour main.ts dans la page du robot : mêmes dessins, notés au passage. */
import * as vrai from "../../src/render/troupes";
import { ecran } from "./espion";

export * from "../../src/render/troupes";

export function dessinerBande(...a: Parameters<typeof vrai.dessinerBande>): void {
  // la passe des ombres peint sur une toile à part : elle ne montre pas la bande au joueur
  if (a[0].canvas.isConnected) ecran.bandes.set(a[6], { x: a[3], y: a[4], a: a[0].globalAlpha, marche: false });
  vrai.dessinerBande(...a);
}

export function dessinerColonne(...a: Parameters<typeof vrai.dessinerColonne>): void {
  const [x, y] = a[3](0);
  if (a[0].canvas.isConnected) ecran.bandes.set(a[5], { x, y, a: a[0].globalAlpha, marche: true });
  vrai.dessinerColonne(...a);
}
