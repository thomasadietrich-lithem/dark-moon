import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { enReserve, manques } from "../src/core/manque";
import { PRIX_ESCOUADE, STOCKS, type Stock } from "../src/data/batiments";

const stocks = (o: Partial<Record<Stock, number>>) => Object.fromEntries(STOCKS.map((k) => [k, o[k] ?? 0])) as Record<Stock, number>;

test("D424 : ce qui manque est un nombre entier, arrondi au-dessus (la capture de Thomas : 7,418… pour une escouade)", () => {
  assert.deepEqual(manques(PRIX_ESCOUADE, stocks({ population: 20, nourriture: 7.581711999908187 })), [["nourriture", 8]]);
  assert.deepEqual(manques({ or: 10 }, stocks({ or: 9.99 })), [["or", 1]]);
  assert.deepEqual(manques({ or: 10 }, stocks({ or: 10 })), []);
});

test("D424 : réserve affichée + manque = prix, pour toute réserve à virgule", () => {
  for (let i = 0; i < 400; i++) {
    const v = i * 0.0737;
    for (const [, n] of manques({ nourriture: 30 }, stocks({ nourriture: v }))) assert.equal(enReserve(v) + n, 30, `réserve ${v}`);
  }
});

test("D424 : aucun écran n'écrit un prix moins une réserve sans passer par manques()", () => {
  for (const f of readdirSync("src/ui").filter((x) => x.endsWith(".ts"))) {
    assert.doesNotMatch(readFileSync(`src/ui/${f}`, "utf8"), /String\(\(?[\w.]*prix[^)]*\)?\s*-\s*/, f);
  }
});
