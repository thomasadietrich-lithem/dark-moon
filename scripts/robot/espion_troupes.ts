/** Remplace src/render/troupes pour main.ts dans la page du robot : mêmes dessins, notés au passage. */
import * as vrai from "../../src/render/troupes";
import { ecran } from "./espion";

export * from "../../src/render/troupes";

export function dessinerBande(...a: Parameters<typeof vrai.dessinerBande>): void {
  // sous la brume, la troupe est peinte sur une toile à part puis posée en ombre grise sur la carte
  const ombre = !a[0].canvas.isConnected;
  // D446 : où se tiennent ses hommes, sous l'étendard
  const c = Math.min(5, Math.max(1, a[2])), l = [0, 6, 8, 10, 12, 15][c], h = [0, 8, 10, 13, 16, 20][c];
  const pieds: [number, number][] = [];
  for (const u of [-1, 0, 1]) for (const v of [0, 0.5, 1]) pieds.push([a[3] + u * l, a[4] + 4 + v * h]);
  if (!ombre || !ecran.bandes.has(a[6])) ecran.bandes.set(a[6], { x: a[3], y: a[4], a: a[0].globalAlpha, marche: false, ombre, pieds });
  vrai.dessinerBande(...a);
}

export function dessinerColonne(...a: Parameters<typeof vrai.dessinerColonne>): void {
  const [x, y] = a[3](0);
  if (a[0].canvas.isConnected) ecran.bandes.set(a[5], { x, y, a: a[0].globalAlpha, marche: true, ombre: false, pieds: Array.from({ length: a[2] + 1 }, (_, i) => a[3](i ? 8 + i * 4.5 : 0).slice(0, 2) as [number, number]) });
  vrai.dessinerColonne(...a);
}
