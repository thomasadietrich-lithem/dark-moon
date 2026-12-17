/**
 * Incendie réaliste (Thomas, 2026-12-17 20 h 53 : « des flammes plus réalistes, de la fumée »).
 * Particules sur des sprites dégradés précalculés : flammes en mode additif (cœur blanc-jaune,
 * puis orange, puis rouge sombre en montant), braises, et une colonne de fumée noire qui monte,
 * s'élargit et dérive avec le vent. Tout est déterministe (temps + graine) : rien à stocker.
 */
type Ctx = CanvasRenderingContext2D;

const T = 64;
let sprites: { coeur: HTMLCanvasElement; orange: HTMLCanvasElement; rouge: HTMLCanvasElement; fumee: HTMLCanvasElement; braise: HTMLCanvasElement } | null = null;

function blob(stops: [number, string][]): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = T;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(T / 2, T / 2, 0, T / 2, T / 2, T / 2);
  for (const [o, col] of stops) gr.addColorStop(o, col);
  g.fillStyle = gr;
  g.fillRect(0, 0, T, T);
  return c;
}

function preparer(): NonNullable<typeof sprites> {
  sprites ??= {
    coeur: blob([[0, "rgba(255,230,150,.85)"], [0.3, "rgba(255,170,60,.55)"], [0.7, "rgba(240,100,20,.15)"], [1, "rgba(220,80,10,0)"]]),
    orange: blob([[0, "rgba(250,140,40,.75)"], [0.4, "rgba(220,80,20,.35)"], [1, "rgba(180,40,10,0)"]]),
    rouge: blob([[0, "rgba(220,70,20,.75)"], [0.4, "rgba(150,30,10,.35)"], [1, "rgba(90,15,5,0)"]]),
    fumee: blob([[0, "rgba(38,33,34,.9)"], [0.45, "rgba(46,40,40,.55)"], [1, "rgba(60,54,52,0)"]]),
    braise: blob([[0, "rgba(255,240,190,1)"], [0.3, "rgba(255,170,60,.8)"], [1, "rgba(255,90,20,0)"]]),
  };
  return sprites;
}

function h(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Un foyer centré en (x, y) au sol. `z` : taille (1 = bâtiment, ~2,5 = citadelle dans le chaos).
 * `force` : 0 à 1, baisse quand le bâtiment est presque consumé.
 */
export function dessinerFeu(g: Ctx, x: number, y: number, z: number, t: number, graine: number, force = 1): void {
  const S = preparer();
  g.save();
  // lueur au sol qui vacille
  const fl = 0.75 + 0.25 * Math.sin(t * 9.1 + graine) * Math.sin(t * 5.3);
  const lu = g.createRadialGradient(x, y, 0, x, y, 34 * z);
  lu.addColorStop(0, `rgba(255,120,40,${(0.32 * fl * force).toFixed(3)})`);
  lu.addColorStop(1, "rgba(255,120,40,0)");
  g.fillStyle = lu;
  g.beginPath();
  g.ellipse(x, y, 34 * z, 22 * z, 0, 0, Math.PI * 2);
  g.fill();

  // colonne de fumée : monte, s'élargit, dérive vers la droite, s'éclaircit
  const NF = Math.round(22 * Math.sqrt(z));
  for (let k = 0; k < NF; k++) {
    const per = 4.2 + h(k + graine) * 2.2;
    const u = ((t + h(k * 7 + graine) * per) % per) / per;
    const vent = u * u * 34 * z + Math.sin(t * 0.6 + k) * 3 * z;
    const px = x + (h(k * 3 + graine) - 0.5) * 10 * z + vent;
    const py = y - 10 * z - u * 95 * z;
    const r = (7 + u * 26) * z;
    g.globalAlpha = 0.8 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * (0.6 + 0.4 * force);
    g.drawImage(S.fumee, px - r, py - r, r * 2, r * 2);
  }

  // flammes : additif, du cœur clair au rouge sombre en montant
  g.globalCompositeOperation = "lighter";
  const NL = Math.round(20 * z * (0.5 + 0.5 * force));
  for (let k = 0; k < NL; k++) {
    const per = 0.55 + h(k * 11 + graine) * 0.5;
    const u = ((t + h(k * 13 + graine) * per) % per) / per;
    const bx = (h(k * 17 + graine) - 0.5) * 2;
    // la base s'étale, les langues se resserrent vers le haut et ondulent
    const px = x + bx * 11 * z * (1 - u * 0.7) + Math.sin(t * 6 + k * 1.7) * 2.5 * z * u;
    const py = y - 2 - u * (26 + 16 * h(k * 5 + graine)) * z * (0.7 + 0.3 * force);
    const r = (5.5 - 3.8 * u) * z * (0.8 + 0.4 * h(k * 23 + graine));
    const sp = u < 0.3 ? S.coeur : u < 0.65 ? S.orange : S.rouge;
    g.globalAlpha = Math.min(1, (1 - u) * 1.2) * 0.8 * (0.55 + 0.45 * force);
    g.drawImage(sp, px - r, py - r * 1.8, r * 2, r * 3.6);
  }
  // braises qui s'échappent
  const NB = Math.round(9 * z);
  for (let k = 0; k < NB; k++) {
    const per = 1.4 + h(k * 29 + graine) * 1.4;
    const u = ((t + h(k * 31 + graine) * per) % per) / per;
    const px = x + (h(k * 37 + graine) - 0.5) * 22 * z + Math.sin(t * 4 + k * 2.1) * 4 * z * u + u * 10 * z;
    const py = y - 8 * z - u * 55 * z;
    const r = (1.6 + h(k * 41) * 1.4) * Math.sqrt(z);
    g.globalAlpha = (1 - u) * (0.6 + 0.4 * Math.sin(t * 20 + k));
    g.drawImage(S.braise, px - r * 2, py - r * 2, r * 4, r * 4);
  }
  g.restore();
}
