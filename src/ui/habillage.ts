/**
 * Habillage « C2 · Veines de pierre sur verre » (Thomas, 2026-12-18) : veines de pierre claires sur le fond transparent
 * des widgets, relief gravé et coins biseautés. Chaque widget reçoit son propre décalage de veines (tirage fixe par
 * widget, sans Math.random) pour qu'aucun ne ressemble à son voisin.
 *
 * Les coins biseautés passent par `corner-shape: bevel` : contrairement à un clip-path, il ne coupe ni les pastilles
 * (cloche), ni les halos dorés du dévoilement. Un navigateur qui ne le connaît pas garde de petits coins arrondis.
 */
import { HABILLAGE as H } from "../data/habillage";

declare const __PIERRE_VEINES__: string;

/** Petits widgets du jeu : bandeau du haut, colonne de droite, ressources, objectif, cloche. */
const WIDGETS = [".bdo .wid", ".bdc button", ".res button", ".obj", ".jnb"];
/** Grands panneaux (économie, fiche de la roue, fenêtres du bandeau) : mêmes veines, fond opaque inchangé. */
const PANNEAUX = [".eco", ".rad .fi", ".grand .box"];

const VEINES = `url(${__PIERRE_VEINES__}) var(--vx,0px) var(--vy,0px)/${H.texture}px`;
const RELIEF = "inset 2px 2px 0 rgba(255,255,255,.16),inset -2px -2px 0 rgba(0,0,0,.38)";

/**
 * Chaque sélecteur reçoit « :not(#_) », qui pèse autant qu'un identifiant : l'habillage passe devant les règles
 * ordinaires des widgets sans « !important ». Les animations (halo doré du dévoilement, stock plein) gardent donc la
 * main sur l'ombre, comme avant.
 */
const fort = (l: string[]) => l.map((x) => `${x}:not(#_)`).join(",");

function css(): string {
  const w = fort(WIDGETS), p = fort(PANNEAUX);
  return `
${w}{background:${VEINES},${H.voile};backdrop-filter:blur(${H.flou}px);-webkit-backdrop-filter:blur(${H.flou}px);border:0;box-shadow:${RELIEF};text-shadow:0 1px 0 rgba(0,0,0,.85)}
${p}{background-image:linear-gradient(${H.voilePanneau},${H.voilePanneau}),url(${__PIERRE_VEINES__});background-position:0 0,var(--vx,0px) var(--vy,0px);background-size:auto,${H.texture}px;box-shadow:${RELIEF},0 4px 14px rgba(0,0,0,.5)}
@supports (corner-shape:bevel){${w},${p}{border-radius:${H.biseau}px;corner-shape:bevel}}
@supports not (corner-shape:bevel){${w},${p}{border-radius:3px}}`;
}

/** Tirage fixe (suite de Weyl + mélange) : le n-ième widget a toujours le même décalage. */
function tirage(n: number): [number, number] {
  const m = (x: number) => {
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  };
  return [Math.round(m(2 * n + 1) * H.decalage), Math.round(m(2 * n + 2) * H.decalage)];
}

let compte = 0;
const SEL = [...WIDGETS, ...PANNEAUX].join(",");

function varier(el: Element): void {
  if (!(el instanceof HTMLElement) || el.dataset.veines) return;
  const [x, y] = tirage(compte++);
  el.dataset.veines = "1";
  el.style.setProperty("--vx", `${-x}px`);
  el.style.setProperty("--vy", `${-y}px`);
}

function parcourir(racine: ParentNode): void {
  if (racine instanceof Element && racine.matches(SEL)) varier(racine);
  racine.querySelectorAll(SEL).forEach(varier);
}

/** Pose la feuille de style et donne ses veines à chaque widget, y compris ceux créés plus tard. */
export function installerHabillage(): void {
  const st = document.createElement("style");
  st.textContent = css();
  document.head.appendChild(st);
  parcourir(document.body);
  new MutationObserver((ms) => {
    for (const m of ms) m.addedNodes.forEach((n) => n instanceof Element && parcourir(n));
  }).observe(document.body, { childList: true, subtree: true });
}
