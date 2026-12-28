/**
 * Campagne 2 dans le menu (D233) : la ligne de « Nouvelle partie » et la liste de ses chapitres. Écran provisoire, montré
 * seulement en mode admin (Thomas, 2026-12-28 : « Tu peux les mettre dans le jeu ») ; tous les chapitres écrits y sont ouverts. L'écran définitif se dessinera avec
 * Thomas, sur image (D236).
 */
import { tr } from "../i18n/i18n";
import { CAMPAGNE_2, MISSIONS } from "../data/missions";

const t = (s: unknown): string => tr(String(s ?? ""));
const GRAVURES = ["peu_sanslogis", "lie_landes", "lie_cimetiere", "lie_riviere", "horde"];
const gagnes = (): number => Math.min(CAMPAGNE_2.length, Number(localStorage.getItem("dm_campagne2") ?? 0) || 0);

export const CSS_C2 = `.c2{position:absolute;left:0;right:0;top:64px;bottom:20px;display:flex;gap:14px;justify-content:center;padding:0 24px}
.c2 .ch{width:236px;min-width:0;display:flex;flex-direction:column;overflow:hidden;padding:0}
.c2 .ch img{width:100%;height:96px;object-fit:cover}
.c2 .ch .fc2{flex:1;display:flex;flex-direction:column;gap:4px;padding:8px 12px 12px}
.c2 .ch .fc2 span{flex:1;font-size:13px;line-height:1.25}`;

export function ligneCampagne2(gravure: (n: string) => string): string {
  return `<div class="ligne"><div class="im"><img src="${gravure("peu_sanslogis")}" alt=""></div><div class="t"><small>${t("Campagne")} 2</small><b>${t("Le mal des ardents")}</b><i>${gagnes()} / ${CAMPAGNE_2.length} ${t("chapitres")}</i></div><button class="go" data-a="campagne2">${t("Jouer")}</button></div>`;
}

export function campagne2Html(gravure: (n: string) => string): string {
  const g = gagnes();
  return `<div class="titrecamp"><button class="dos" data-a="retour" aria-label="${t("Retour")}">‹</button></div><div class="haut kick">${t("Campagne")} 2 · ${t("Le mal des ardents")}</div>
<div class="c2">${CAMPAGNE_2.map((s, i) => `<div class="ch panel"><img src="${gravure(GRAVURES[i])}" alt=""><div class="fc2"><div class="kick">${t("Chapitre")} ${i + 1}${i < g ? " ✓" : ""}</div><b>${t(s.titre)}</b><span>${t(s.tuile)}</span><button class="btn" data-a="c2_${i}">${t("Jouer")}</button></div></div>`).join("")}</div>`;
}

/** Boutons « Jouer » des chapitres : c2_0, c2_1… → mission 6, 7… */
export function actionsCampagne2(jouer: (mission: number) => void): Record<string, () => void> {
  return Object.fromEntries(CAMPAGNE_2.map((_, i) => [`c2_${i}`, () => jouer(MISSIONS.length + 1 + i)]));
}
