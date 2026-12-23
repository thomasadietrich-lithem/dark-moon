import { test } from "node:test";
import assert from "node:assert/strict";
import { Camera, GLISSE_VIVE, MH, MW } from "../src/ui/camera";

type Ecouteur = (e: object) => void;

/** Une caméra sur un faux canevas de 844 × 390, et de quoi y poser le doigt. */
function essai(): { cam: Camera; touchers: [number, number][]; geste: (pas: [number, number][], pointerType?: string) => void } {
  const ecouteurs = new Map<string, Ecouteur>();
  const canvas = {
    addEventListener: (type: string, f: Ecouteur) => ecouteurs.set(type, f),
    setPointerCapture: () => undefined,
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
  } as unknown as HTMLCanvasElement;
  const touchers: [number, number][] = [];
  const cam = new Camera(canvas, (x, y) => touchers.push([x, y]));
  Object.assign(cam, { rw: 844, rh: 390, zoom: 2, tz: 2 });
  const geste = (pas: [number, number][], pointerType = "touch"): void => {
    const e = (p: [number, number]): object => ({ pointerId: 1, pointerType, clientX: p[0], clientY: p[1] });
    ecouteurs.get("pointerdown")!(e(pas[0]));
    for (const p of pas.slice(1)) ecouteurs.get("pointermove")!(e(p));
    ecouteurs.get("pointerup")!(e(pas[pas.length - 1]));
  };
  return { cam, touchers, geste };
}

test("toucher : un doigt qui tremble sur place touche la case où il s'est posé", () => {
  const { cam, touchers, geste } = essai();
  const attendu = cam.toMap(400, 200);
  // 24 points parcourus, jamais à plus de 9 points du départ
  geste([[400, 200], [404, 203], [400, 200], [404, 203], [400, 200], [407, 205]]);
  assert.deepEqual(touchers, [attendu]);
});

test("toucher : un vrai glissement déplace la carte et ne touche rien", () => {
  const { cam, touchers, geste } = essai();
  const x = cam.cx;
  geste([[400, 200], [390, 200], [370, 200], [340, 200]]);
  assert.equal(touchers.length, 0);
  assert.ok(cam.cx > x);
});

test("toucher : la souris garde une tolérance plus courte", () => {
  const { touchers, geste } = essai();
  geste([[400, 200], [409, 200]], "mouse");
  assert.equal(touchers.length, 0);
});

test("caméra : le glissement vers une case finit vite, même arrêté par le bord de la carte", () => {
  for (const [x, y] of [[MW / 2 + 150, MH / 2 + 60], [MW, MH]] as const) {
    const { cam } = essai();
    cam.focus(x, y, 2, GLISSE_VIVE);
    let images = 0;
    while (cam.enRoute && images < 120) { cam.update(1 / 60); images++; }
    assert.ok(images <= 24, `${images} images`);
  }
});
