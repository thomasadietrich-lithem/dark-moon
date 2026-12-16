/**
 * Point d'entrée de la démo : logo du studio au démarrage, puis la carte animée (prototype visuel).
 * Format paysage, canevas plafonné à une densité de 2 (leçon de Cave Roller, socle §6).
 */
import { newGame, type Game } from "./core/game";
import { setLang } from "./i18n/i18n";
import { AnimatedMap } from "./render/carte";

declare const __STUDIO__: string;

const canvas = document.getElementById("screen") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const studio = new Image();
studio.src = __STUDIO__;

let game: Game = newGame(Date.now());
let phase: "studio" | "title" = "studio";
const startedAt = performance.now();
const map = new AnimatedMap();
let lastT = performance.now() / 1000;

if (navigator.language && !navigator.language.startsWith("fr")) setLang("en");

function resize(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const r = canvas.getBoundingClientRect();
  canvas.width = Math.round(r.width * dpr);
  canvas.height = Math.round(r.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
}

function draw(): void {
  const r = canvas.getBoundingClientRect();
  const w = r.width;
  const h = r.height;
  ctx.fillStyle = "#07060b";
  ctx.fillRect(0, 0, w, h);
  if (phase === "studio") {
    const scale = Math.max(1, Math.floor(Math.min(w / 80, h / 64) * 0.6));
    if (studio.complete) ctx.drawImage(studio, (w - 80 * scale) / 2, (h - 64 * scale) / 2, 80 * scale, 64 * scale);
    if (performance.now() - startedAt > 2500) phase = "title";
  } else {
    // La carte animée, au format 16/9, centrée.
    const t = performance.now() / 1000;
    const dt = t - lastT;
    lastT = t;
    let mw = w;
    let mh = (w * 9) / 16;
    if (mh > h) {
      mh = h;
      mw = (h * 16) / 9;
    }
    map.draw(ctx, t, dt, (w - mw) / 2, (h - mh) / 2, mw, mh);
  }
  requestAnimationFrame(draw);
}

canvas.addEventListener("pointerdown", () => {
  if (phase === "studio") phase = "title";
});
window.addEventListener("resize", resize);
resize();
requestAnimationFrame(draw);

/** Accès pour les navigateurs automatisés (socle §4). */
(window as unknown as { darkmoon: { game: () => Game; reset: (seed: number) => void } }).darkmoon = {
  game: () => game,
  reset: (seed: number) => {
    game = newGame(seed);
  },
};
