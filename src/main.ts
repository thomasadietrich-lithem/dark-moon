/**
 * Point d'entrée de la démo : logo du studio au démarrage, puis un écran vide « Dark Moon ».
 * Format portrait, canevas plafonné à une densité de 2 (leçon de Cave Roller, socle §6).
 */
import { newGame, type Game } from "./core/game";
import { setLang, tr } from "./i18n/i18n";

declare const __STUDIO__: string;

const canvas = document.getElementById("screen") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const studio = new Image();
studio.src = __STUDIO__;

let game: Game = newGame(Date.now());
let phase: "studio" | "title" = "studio";
const startedAt = performance.now();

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
    // Une lune noire cerclée de pâle : simple repère, le vrai style se choisira sur planches.
    const cx = w / 2;
    const cy = h * 0.38;
    const rad = Math.min(w, h) * 0.18;
    ctx.fillStyle = "#c9c3d6";
    ctx.beginPath();
    ctx.arc(cx, cy, rad + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0d0b14";
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e6e0f0";
    ctx.textAlign = "center";
    ctx.font = "bold 34px Georgia, serif";
    ctx.fillText(tr("Dark Moon"), cx, h * 0.62);
    ctx.fillStyle = "#8d86a0";
    ctx.font = "16px Georgia, serif";
    ctx.fillText(tr("Le prototype arrive bientôt."), cx, h * 0.68);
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
