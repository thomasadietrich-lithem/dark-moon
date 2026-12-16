/**
 * Point d'entrée de la démo : logo du studio au démarrage, puis la carte animée (prototype visuel) avec le zoom,
 * la sélection d'une zone, le temps qui passe (saisons, frise des mois et des pleines lunes) et, hors version
 * publique, le ruban d'outils de l'atelier.
 * Format paysage, canevas plafonné à une densité de 2 (leçon de Cave Roller, socle §6).
 */
import { newGame, type Game } from "./core/game";
import { setLang } from "./i18n/i18n";
import { AnimatedMap } from "./render/carte";
import { Camera } from "./ui/camera";
import { Atelier } from "./ui/atelier";
import { Horloge, poids, nuitDeLune, estLuneDeSang } from "./core/calendrier";
import { Ambiance } from "./render/nuit";
import { Bandeau } from "./ui/bandeau";
import { ArbreTechno } from "./ui/arbre";
import { Menu } from "./ui/menu";
import { MW, MH } from "./ui/camera";

declare const __STUDIO__: string;
declare const __PUBLIC__: boolean;

const canvas = document.getElementById("screen") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const studio = new Image();
studio.src = __STUDIO__;

let game: Game = newGame(Date.now());
let phase: "studio" | "carte" = "studio";
const startedAt = performance.now();
if (navigator.language && !navigator.language.startsWith("fr")) setLang("en");

const map = new AnimatedMap();
const horloge = new Horloge();
let bandeau: Bandeau | null = null;
let arbre: ArbreTechno | null = null;
let menu: Menu | null = null;
const hiddenDepart = new Set(map.hidden);
const ambiance = new Ambiance();

/** Appui en mode jeu (et dans la version publique) : on explore une case voisine, on sélectionne une case visible. */
function jeuTap(mx: number, my: number): void {
  const id = map.regionAt(mx, my);
  if (id === null) map.select(null);
  else if (map.hidden.has(id)) {
    if (map.explorable(id)) map.setHidden(id, false);
  } else map.select(map.selected === id ? null : id);
}
let atelier: Atelier | null = null;
const cam = new Camera(canvas, (mx, my) => {
  if (phase !== "carte" || menu?.ouvert || arbre?.ouvert) return;
  if (atelier && atelier.mode !== "jeu") atelier.tap(mx, my);
  else jeuTap(mx, my);
});
let lastT = performance.now() / 1000;

function resize(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const r = canvas.getBoundingClientRect();
  canvas.width = Math.round(r.width * dpr);
  canvas.height = Math.round(r.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function draw(): void {
  const r = canvas.getBoundingClientRect();
  const w = r.width;
  const h = r.height;
  ctx.fillStyle = "#07060b";
  ctx.fillRect(0, 0, w, h);
  const t = performance.now() / 1000;
  const dt = t - lastT;
  lastT = t;
  if (phase === "studio") {
    ctx.imageSmoothingEnabled = false;
    const scale = Math.max(1, Math.floor(Math.min(w / 80, h / 64) * 0.6));
    if (studio.complete) ctx.drawImage(studio, (w - 80 * scale) / 2, (h - 64 * scale) / 2, 80 * scale, 64 * scale);
    if (performance.now() - startedAt > 2500) startMap();
  } else {
    let mw = w;
    let mh = (w * 9) / 16;
    if (mh > h) {
      mh = h;
      mw = (h * 16) / 9;
    }
    cam.rx = (w - mw) / 2;
    cam.ry = (h - mh) / 2;
    cam.rw = mw;
    cam.rh = mh;
    cam.update(Math.min(dt, 0.1));
    horloge.avance(Math.min(dt, 0.1));
    map.poids = poids(horloge.jour);
    map.nuit = nuitDeLune(horloge.jour);
    map.sang = estLuneDeSang(horloge.jour);
    map.draw(ctx, cam, t, dt);
    ambiance.draw(ctx, cam.rx, cam.ry, cam.rw, cam.rh, map.nuit, map.sang, t, Math.min(dt, 0.1));
    // bandeau : tient en largeur (lune 168 + 2 boutons + temps 52 + frise 300 + roue, et les écarts)
    const fs = Math.min(1.3, Math.max(0.55, (cam.rw - 20) / 940));
    if (bandeau) {
      bandeau.place(cam.rx, cam.ry, cam.rw, fs);
      bandeau.draw(horloge.jour, map.nuit);
    }
  }
  requestAnimationFrame(draw);
}

/** Bouton de centrage : la vue glisse sur l'ensemble des cases découvertes, au zoom qui les montre toutes. */
function centrer(): void {
  const z = map.zoneDecouverte();
  if (!z) return cam.reset();
  const w = z.x1 - z.x0 + 1;
  const h = z.y1 - z.y0 + 1;
  // marge pour le bandeau du haut
  const zoom = Math.min(MW / (w * 1.2), MH / (h * 1.35));
  cam.focus((z.x0 + z.x1) / 2, (z.y0 + z.y1) / 2 - h * 0.04, zoom);
}

function startMap(): void {
  if (phase === "carte") return;
  phase = "carte";
  arbre = new ArbreTechno(horloge);
  menu = new Menu(horloge, map, {
    nouvellePartie: () => {
      map.select(null);
      map.setAllHidden(false);
      for (const f of map.fiches) map.setHidden(f.id, hiddenDepart.has(f.id));
      cam.reset();
    },
  });
  bandeau = new Bandeau(horloge, {
    centrer: centrer,
    arbre: () => arbre?.basculer(cam.rx, cam.ry, cam.rw, cam.rh),
    parametres: () => menu?.ouvrirParametres(),
  });
  if (!__PUBLIC__) atelier = new Atelier(map, cam, horloge);
  menu.ouvrir();
}

canvas.addEventListener("pointerdown", () => {
  if (phase === "studio") startMap();
});
window.addEventListener("resize", resize);
resize();
requestAnimationFrame(draw);

/** Accès pour les navigateurs automatisés (socle §4). */
(window as unknown as { darkmoon: object }).darkmoon = {
  game: () => game,
  reset: (seed: number) => {
    game = newGame(seed);
  },
  map: () => map,
  camera: () => cam,
  horloge: () => horloge,
  menu: () => menu,
  arbre: () => arbre,
  centrer,
};
