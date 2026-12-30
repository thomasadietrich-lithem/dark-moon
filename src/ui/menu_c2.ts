/**
 * Campagne 2 dans le menu (D233, D297) : la ligne de « Nouvelle partie » et l'écran de la campagne, sur le modèle de celui
 * de La Lune Noire : la carte dessinée, un point par chapitre, et la fiche du chapitre choisi. La carte
 * (art/menus/carte_menu_c2.py) est un dessin à part : refaire les cartes de jeu n'y change rien, sauf la vignette de la fiche.
 */
import { tr } from "../i18n/i18n";
import { CAMPAGNE_2 } from "../data/missions";
import { AVANT, chapitreOuvert, gagneesC2, ORDRE_C2 } from "../data/campagne2";
import { PARTICULARITE } from "../data/cartes";
import { srcPicto } from "../render/pictos";
import { vignetteIle } from "../render/ile";
import PTS from "../../art/menus/points_c2.json";
import { PICTO_MANDRAGORE } from "../render/sprites/boutique_pictos";

declare const __CAMPAGNE2__: { image: string; zones: string[] };
const t = (s: unknown): string => tr(String(s ?? ""));
const GRAVURES = ["arrivee", "premierhiver", "peu_sanslogis", "lie_landes", "lie_cimetiere", "lie_riviere", "horde", "lie_landes", "premierhiver", "horde"];
/** Points des dix chapitres : repère de la carte, art/menus/points_c2.json. */
const [CX, CY] = [4, 52];
const POINTS = PTS.map(([x, y]) => [x + CX, y + CY]);
const LIENS: [number, number, number][] = [[0, 1, -1], [1, 2, -1], [2, 3, -1], [3, 4, -1], [4, 5, -1], [5, 6, -1], [6, 7, 0], [6, 8, 1], [7, 9, 0], [8, 9, 1]];
/** Place du nom, au-dessus ou au-dessous du point, à l'écart du chemin. */
const NOMS = [34, -25, 34, -23, 34, -25, -25, 34, -25, 34];
const VALLEE = "Vallée de Corvaux", PLAINE = "Plaine aux greniers";
const FICHES: { carte: string; atouts: string[] }[] = [
  { carte: PLAINE, atouts: ["nourriture", "bois", "argile"] }, { carte: PLAINE, atouts: ["pierre", "bois", "elevage"] },
  { carte: VALLEE, atouts: ["nourriture", "bois", "argile"] }, { carte: VALLEE, atouts: ["mandragore", "bois", "elevage"] },
  { carte: PLAINE, atouts: ["mandragore", "nourriture", "elevage"] }, { carte: VALLEE, atouts: ["pierre", "bois", "elevage"] },
  { carte: VALLEE, atouts: ["pierre", "nourriture", "peche"] },
  { carte: PLAINE, atouts: ["mandragore", "nourriture", "argile"] },
  { carte: VALLEE, atouts: ["nourriture", "bois", "mandragore"] },
  { carte: PLAINE, atouts: ["nourriture", "mandragore", "pierre"] },
];
/** Chapitres pas encore écrits, par mission : titres et phrases provisoires (NARRATION, D326). */
const A_VENIR: Record<number, { titre: string; tuile: string; ile: string }> = {
  11: { titre: "La récolte du duc", tuile: "Remplissez les greniers du duc avant que l'hiver n'arrive.", ile: "plaine_3" },
  12: { titre: "La route du seigle", tuile: "Escortez le seigle du duc à travers une plaine infestée.", ile: "plaine_3" },
  13: { titre: "Le miel", tuile: "Soignez deux villages voisins, et cherchez lequel guérit vraiment.", ile: "plaine_3" },
  14: { titre: "L'hiver des demi-rations", tuile: "Nourrissez le bourg tout l'hiver, sans marchand ni secours.", ile: "ardents_4" },
  15: { titre: "Les greniers", tuile: "Videz les greniers du duc et tenez jusqu'au printemps.", ile: "plaine_3" },
};
const ecrit = (m: number) => CAMPAGNE_2.find((s) => s.mission === m);
const CHAPITRES = ORDRE_C2.map((m) => ecrit(m) ?? A_VENIR[m]);
const gagnees = (): number[] => gagneesC2(localStorage.getItem("dm_c2_gagnees"), localStorage.getItem("dm_campagne2"));
export const noterGagneeC2 = (mission: number): void => localStorage.setItem("dm_c2_gagnees", JSON.stringify([...new Set([...gagnees(), mission])]));
/** Chapitre montré dans la fiche ; -1 : le prochain à jouer. */
let vue = -1;
export const voirChapitre2 = (i: number): void => void (vue = i);

export const CSS_C2 = `.m5 .c2z{pointer-events:auto}
.m5 .c2z.ok{fill:rgba(214,178,92,.24)}
.m5 .c2z.verr{fill:rgba(20,18,34,.34)}
.m5 .mpts svg{width:24px;height:24px;margin:-3px}
.m5 .mpts svg>circle:first-child{display:none}`;

export function ligneCampagne2(gravure: (n: string) => string): string {
  return `<div class="ligne"><div class="im"><img src="${gravure("peu_sanslogis")}" alt=""></div><div class="t"><small>${t("Campagne")} 2</small><b>${t("Le mal des ardents")}</b><i>${gagnees().length} / ${CHAPITRES.length} ${t("chapitres")}</i></div><button class="go" data-a="campagne2">${t("Jouer")}</button></div>`;
}

export function campagne2Html(gravure: (n: string) => string, cadenas: string, toutOuvert: boolean): string {
  const g = gagnees(), N = POINTS.length;
  const gagne = (i: number) => g.includes(ORDRE_C2[i]);
  const ouvert = (i: number) => toutOuvert || chapitreOuvert(i, gagne);
  const v = vue < 0 ? Math.max(0, POINTS.findIndex((_, i) => !gagne(i) && ouvert(i))) : vue, sc = CHAPITRES[v];
  const etat = (i: number) => (gagne(i) ? "ok" : ouvert(i) ? "cours" : "verr");
  let svg = `<image href="${__CAMPAGNE2__.image}" x="${CX}" y="${CY}" width="576" height="336"/>`;
  __CAMPAGNE2__.zones.forEach((d, i) => (svg += `<path class="zone c2z ${etat(i)}" data-c2="${i}" transform="translate(${CX} ${CY})" d="${d}"/>`));
  svg += `<path class="zone zsel" style="pointer-events:none" transform="translate(${CX} ${CY})" d="${__CAMPAGNE2__.zones[v]}"/>`;
  for (const [i, j, r] of LIENS) {
    const [a, b] = [POINTS[i], POINTS[j]], k = r < 0 ? (Math.abs(b[1] - a[1]) > 60 ? -0.16 : 0.14) : r === 0 ? -0.12 : 0.12;
    svg += `<path class="chemin${gagne(i) && ouvert(j) ? "" : " ferme"}" d="M${a[0]} ${a[1]} Q${(a[0] + b[0]) / 2 + (b[1] - a[1]) * k} ${(a[1] + b[1]) / 2 - (b[0] - a[0]) * k} ${b[0]} ${b[1]}"/>`;
  }
  for (let i = 0; i < N; i++) {
    const e = etat(i), [x, y] = POINTS[i];
    svg += `<g class="noeud ${e}${i === v ? " sel" : ""}" data-c2="${i}" transform="translate(${x} ${y})"><circle r="${e === "cours" ? 19 : e === "ok" ? 17 : 15}"/>${e === "verr" ? cadenas : `<text y="5.3">${i + 1}</text>`}</g><text class="nomz${e === "verr" ? " sombre" : ""}" x="${x}" y="${y + NOMS[i]}">${t(CHAPITRES[i].titre)}</text>`;
  }
  const f = FICHES[v];
  const atouts = f.atouts.map((k) => (k === "mandragore" ? `<span>${PICTO_MANDRAGORE}${t("Mandragore")}</span>` : `<span><img src="${srcPicto(PARTICULARITE[k].picto)}" alt="">${t(PARTICULARITE[k].nom)}</span>`)).join("");
  const avant = AVANT[v].map((i) => i + 1).join(` ${t("ou")} `);
  const verrou = ouvert(v) ? t("Bientôt disponible") : t("Terminez d'abord le chapitre {n}").replace("{n}", avant);
  const res = gagne(v) ? t("chapitre réussi") : t(ouvert(v) ? "pas encore joué" : "verrouillé");
  return `<div class="titrecamp"><button class="dos" data-a="retour" aria-label="${t("Retour")}">‹</button><div><div class="t1">${t("Le mal des ardents")}</div><div class="t2">${t("Campagne")} 2 · ${t("Les terres de Corvaux")}</div></div></div>
<div class="camp"><svg class="carte" width="844" height="390" viewBox="0 0 844 390">${svg}</svg></div>
<div class="fiche panel"><div class="illu"><img src="${gravure(GRAVURES[v])}" alt=""></div><div class="fc"><div class="kick">${t("Chapitre")} ${v + 1}</div><b>${t(sc.titre)}</b><div class="desc">${t(sc.tuile)}</div><div class="mcarte"><img class="mm" src="${vignetteIle(sc.ile)}" alt=""><div class="nm"><small>${t("Carte")}</small>${t(f.carte)}</div></div><div class="mpts">${atouts}</div><div class="mres">${t("Votre meilleur résultat :")} <span class="pas">${res}</span></div>${ouvert(v) && ecrit(ORDRE_C2[v]) ? `<button class="btn" data-a="c2_${v}">${t("Jouer")}</button>` : `<div class="verrou"><svg width="18" height="20" viewBox="-6 -6 12 14">${cadenas}</svg><span>${verrou}</span></div>`}</div></div>`;
}

/** Boutons « Jouer » des chapitres écrits : c2_0, c2_1… → mission. */
export function actionsCampagne2(jouer: (mission: number) => void): Record<string, () => void> {
  return Object.fromEntries(ORDRE_C2.flatMap((m, i) => (ecrit(m) ? [[`c2_${i}`, () => jouer(m)]] : [])));
}
