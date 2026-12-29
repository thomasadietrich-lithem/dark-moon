// D246, D248, D258 (fil TROUPES, accord de Thomas le 28/12 17 h 32) : 16 orientations × 3 poses par type, squelettes
// équipés selon le niveau de la bande, jamais plus d'un cran d'orientation par image.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cranActuel, cranDe, cranLisse, poseMarche, poseMelee, POSE } from "../src/core/orientation";

const ORIENT = JSON.parse(readFileSync("art/export/troupes/orient/orient.json", "utf8")) as { orientations: number; poses: string[]; types: Record<string, { w: number; h: number; cases: number[][] }> };
const META = JSON.parse(readFileSync("art/export/troupes/troupes.json", "utf8")) as { images: Record<string, unknown> };

test("chaque planche a 16 crans × 5 poses (garde, coup, élan, deux pas) dans ses bornes", () => {
  for (const t of ["milice", "soldats", "chevaliers", "brigands", "betes", "fideles", "morts_n1", "morts_n2", "morts_n3", "morts_n4", "morts_n5"]) {
    const o = ORIENT.types[t];
    assert.ok(o, `planche ${t}`);
    assert.equal(o.cases.length, ORIENT.orientations * ORIENT.poses.length, `${t} : 16 × 5 cases`);
    for (const [x, y, w, h] of o.cases) assert.ok(x >= 0 && y >= 0 && x + w <= o.w && y + h <= o.h, `${t} : case dans la planche`);
  }
});

test("D270 : un porte-étendard orienté par famille (16 crans × 3 temps du drap) et un étendard planté pour la mêlée", () => {
  assert.equal(ORIENT.poses.length, 5);
  for (const f of ["milice", "soldats", "chevaliers", "morts", "brigands", "betes", "fideles"]) {
    const o = ORIENT.types[`${f}_porteur`];
    assert.ok(o, `planche ${f}_porteur`);
    assert.equal(o.cases.length, 16 * 3, `${f}_porteur : 48 cases`);
    for (let i = 0; i < 6; i++) assert.ok(META.images[`${f}_plante${i}`], `${f}_plante${i}`);
  }
});

test("D270 : la marche alterne deux pas et la garde", () => {
  const vus = new Set(Array.from({ length: 128 }, (_, i) => poseMarche(i / 100, 0)));
  assert.deepEqual([...vus].sort(), [POSE.garde, POSE.pas1, POSE.pas2].sort());
  assert.equal(poseMarche(0.5, 0, 3), POSE.garde, "sans images de pas : garde");
});

test("D272 : la rotation suit le temps, pas le nombre de dessins, et garde son cap sans cible", () => {
  cranLisse("d272", 0, 0);
  for (let i = 0; i < 6; i++) cranLisse("d272", 8, 0);          // même instant, dessiné 6 fois : ne tourne pas
  assert.equal(cranActuel("d272"), 0);
  cranLisse("d272", 8, 1 / 12);
  assert.equal(cranActuel("d272"), 1, "un cran en 1/12 s");
  cranLisse("d272", 8, 1);
  assert.equal(cranActuel("d272"), 8, "arrivé en moins d'une seconde");
  assert.equal(cranLisse("d272", undefined, 2), 8, "à l'arrêt, garde le cap");
});

test("un squelette par niveau de bande, avec ses trois poses et son mort", () => {
  for (let n = 1; n <= 5; n++) for (const p of ["homme0", "homme1", "homme2", "mort"]) assert.ok(META.images[`morts_n${n}_${p}`], `morts_n${n}_${p}`);
});

test("crans : bas 0, gauche 4, haut 8, droite 12", () => {
  assert.equal(cranDe(0, 1), 0);
  assert.equal(cranDe(-1, 0), 4);
  assert.equal(cranDe(0, -1), 8);
  assert.equal(cranDe(1, 0), 12);
});

test("jamais plus d'un cran par image, par le chemin le plus court", () => {
  assert.equal(cranLisse("essai", 0), 0);
  const vus = [0];
  for (let i = 0; i < 12; i++) vus.push(cranLisse("essai", 8));
  for (let i = 1; i < vus.length; i++) {
    const d = Math.min((vus[i] - vus[i - 1] + 16) % 16, (vus[i - 1] - vus[i] + 16) % 16);
    assert.ok(d <= 1, "un cran au plus");
  }
  assert.equal(vus[vus.length - 1], 8, "arrive au cran visé");
  assert.equal(cranLisse("essai2", 15), 15);
  assert.equal(cranLisse("essai2", 1), 0, "de 15 à 1 en passant par 0");
});

test("mêlée : élan, puis coup, puis garde, sur 1,1 s", () => {
  const poses = Array.from({ length: 110 }, (_, i) => poseMelee(i / 100, 0));
  assert.ok(poses.includes(0) && poses.includes(1) && poses.includes(2));
  assert.equal(poseMelee(0.5, 0), 2);
  assert.equal(poseMelee(0.8, 0), 1);
  assert.equal(poseMelee(0.2, 0), 0);
});
