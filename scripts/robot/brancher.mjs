// Branche le robot d'essai dans le jeu, à la construction seulement (npm run robot) : main.ts n'est pas modifié,
// on ajoute à sa suite l'appel qui donne au robot les mêmes boutons que le joueur.
import { readFile } from "node:fs/promises";

const AVANT = `import { installerRobot } from "../scripts/robot/cerveau";\n`;
const APRES = `
installerRobot({
  jeu: () => jeu, map: () => map, horloge: () => horloge, arbre: () => arbre, sc: () => SC, menu: () => menu,
  dev: () => dev, evenement: () => evenement, objectif: () => objectif, objectifs: () => OBJECTIFS,
  etat: etatObjectifs, choixPour, choixExplorer, choixRevendiquer, ouvrirAlerte, atteignable, ennemiSur, envoyerEclaireur,
  toucher: jeuTap, prendreEscouade: (id: number) => { escouadeChoisie = id; }, vitesse: (n: number) => { horloge.vitesse = VITESSES[n - 1]; },
  regionDe: (x: number, y: number) => map.regionAt(x * 0.8, y * 0.8),
  evenements: () => [...SC.evenements, ...(SC.lunes_sang ?? []), ...EV_INFLUENCE, EV_GATEE, ...EV_GENERIQUES],
});
`;

export const brancherRobot = {
  name: "robot",
  setup(b) {
    b.onLoad({ filter: /src[\\/]main\.ts$/ }, async (a) => ({ contents: AVANT + (await readFile(a.path, "utf8")) + APRES, loader: "ts" }));
  },
};
