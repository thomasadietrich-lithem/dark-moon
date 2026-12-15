import { test } from "node:test";
import assert from "node:assert/strict";
import { Rng } from "../src/core/rng";
import { newGame, save, load } from "../src/core/game";

test("même graine, même suite de hasard", () => {
  const a = new Rng(42);
  const b = new Rng(42);
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});

test("la sauvegarde reprend la même suite de hasard", () => {
  const g = newGame(7);
  g.rng.next();
  const copy = load(save(g))!;
  assert.equal(copy.rng.next(), g.rng.next());
});

test("une sauvegarde d'une autre version est refusée", () => {
  assert.equal(load({ version: -1, seed: 1, rngState: 1 }), null);
});
