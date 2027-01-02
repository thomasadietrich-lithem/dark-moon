// Branche le robot d'essai dans le jeu, à la construction seulement (npm run robot) : main.ts n'est pas modifié,
// on ajoute à sa suite l'appel qui donne au robot les mêmes boutons que le joueur.
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const AVANT = `import { installerRobot } from "../scripts/robot/cerveau";
import { ecran as ecranRobot } from "../scripts/robot/espion";
import { SELECTEURS as SELECTEURS_ROBOT } from "./ui/cibles";
import { genererPartie as genererRobot } from "./world/generation";
import { LIEUX_SECRETS } from "./world/secrets";
`;
const APRES = `
const annonceVraie = dessinerAnnonce;
dessinerAnnonce = (g, b, ch, jour) => { ecranRobot.annonces.push({ id: b.id, de: b.tuile, vers: b.vers }); annonceVraie(g, b, ch, jour); };
installerRobot({
  jeu: () => jeu, map: () => map, horloge: () => horloge, arbre: () => arbre, sc: () => SC, menu: () => menu,
  dev: () => dev, evenement: () => evenement, objectif: () => objectif, objectifs: () => OBJECTIFS,
  etat: etatObjectifs, choixPour, choixExplorer, choixRevendiquer, ouvrirAlerte, secrets: secretsATrouver, ouvrirSecret, atteignable, ennemiSur, envoyerEclaireur, cibleEclaireur,
  // ce que dit le bouton gris d'une case (0.0.363 : la raison exacte ; avant : « Ennemis sur la case » dans tous les cas)
  raison: (id: number) => { const c = choixRevendiquer(id); return ennemiSur(id) ? (c.nom !== tr("Revendiquer") ? c.nom : c.bloque) : c.bloque; },
  // « Purifier » de la roue d'un foyer (absent des versions d'avant la 0.0.360)
  purifier: (id: number) => (typeof choixPurifier === "function" ? choixPurifier(id) : null),
  provoquer: (id: number) => (typeof choixProvoquer === "function" ? choixProvoquer(id) : null),
  toucher: jeuTap, prendreEscouade: (id: number) => { escouadeChoisie = id; }, vitesse: (n: number) => { horloge.vitesse = VITESSES[n - 1]; },
  regionDe: (x: number, y: number) => map.regionAt(x * 0.8, y * 0.8),
  evenements: () => [...SC.evenements, ...(SC.lunes_sang ?? []), ...EV_INFLUENCE, EV_GATEE, ...EV_GENERIQUES, ...EV_PRODUCTION, ...EV_RESERVES, ...LIEUX_SECRETS.map((l) => l.evenement)],
  // le chevron (ou la flèche au bord) peint depuis la dernière lecture : ce qu'il montre à l'écran, sinon rien
  chevron: () => { const [x, y] = flecheDbg; flecheDbg = [NaN, NaN]; return Number.isFinite(x) ? [x, y] : null; },
  // éléments animés à cet instant : cases éclairées par l'objectif, et tout ce qui gigote dans la page
  ecouter: () => village.aEcouter(true),
  animes: () => ({ cases: cartesDbg?.ids ?? [], mesure: mesureEnCours(), bloque: !!cartesDbg?.bloque, notions: cibles.pousseesEnCours(), etat: etatGuide(),
    boutons: [...document.querySelectorAll(".gigote")].map((el) => ({ el, noms: Object.entries(SELECTEURS_ROBOT).filter(([, q]) => el.matches(q)).map(([n]) => n) })) }),
  centreEcran: (id: number) => map.centreEcran(id, cam),
  noire: () => noireCourante,
  escouades: positions, trameDe: (g: number) => genererRobot(g).trame ?? "sans trame",
  ileDe: (g: number) => genererRobot(g).scenario.ile ?? "",
});
`;

export const brancherRobot = {
  name: "robot",
  setup(b) {
    // main.ts peint les troupes et les jauges à travers l'espion du contrôle (scripts/robot/espion.ts)
    b.onResolve({ filter: /^\.\/render\/(troupes|jauges)$/ }, (a) => (/src[\\/]main\.ts$/.test(a.importer) ? { path: resolve(`scripts/robot/espion_${a.path.split("/").pop()}.ts`) } : undefined));
    b.onLoad({ filter: /src[\\/]main\.ts$/ }, async (a) => ({ contents: AVANT + (await readFile(a.path, "utf8")) + APRES, loader: "ts" }));
  },
};
