import test from "node:test";
import assert from "node:assert/strict";
import { placeLieu, MARGE_BORD, RAYON_LIEU, type CarteDessin } from "../src/core/place_lieu";

/** Une région rectangulaire entourée d'une voisine, le bord de la carte en haut (y < haut). */
function carte(l: number, t: number, r: number, b: number, eau = (_x: number, _y: number) => false): CarteDessin {
  return {
    fiches: [{ x: (l + r) / 2, y: (t + b) / 2 }],
    regionAt: (x, y) => (y < t ? null : x >= l && x <= r && y <= b ? 0 : 1), surEau: eau,
  };
}

test("D368 : le dessin d'un lieu garde sa marge avec le bord de la carte", () => {
  // mêmes mesures que la région 6 d'Avalune (la Pierre-Levée) : 112 × 100
  const c = carte(782, 58, 894, 158), [, dy] = placeLieu(c, 0, null);
  assert.ok(c.fiches[0].y + dy - RAYON_LIEU - MARGE_BORD >= 58, `dessin trop près du bord : ${dy}`);
});

test("une grande région loin du bord garde la place d'origine", () => {
  assert.deepEqual(placeLieu(carte(0, 0, 300, 300), 0, null), [-28, 20]);
});

test("le dessin ne se pose ni sur la rivière, ni sur le brasero", () => {
  const riviere = placeLieu(carte(0, 0, 300, 300, (x) => x < 145), 0, null);
  assert.ok(riviere[0] > 0, "sur la rivière");
  const [x, y] = placeLieu(carte(0, 0, 300, 300), 0, null, [122, 170]);
  assert.ok(Math.hypot(150 + x - 122, 150 + y - 170) >= RAYON_LIEU, "sur le brasero");
});
