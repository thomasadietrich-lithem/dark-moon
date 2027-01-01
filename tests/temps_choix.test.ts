import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// ces deux écrans se dessinent dans la page : on garde ici les règles de Thomas écrites dans leur source
const lire = (f: string) => readFileSync(`src/ui/${f}.ts`, "utf8");

test("D457 : aucune option d'événement n'a son propre fond ni son propre bord", () => {
  const s = lire("evenement");
  assert.ok(!/\.bil\.free/.test(s) && !/"bil grd free"| free"/.test(s));
  assert.match(s, /\.evt \.bil \.ok,\.evt \.bil \.ko\{color:#4a3826\}/);
});

test("D458 : le bouton montre ce qu'il va faire, et changer la vitesse ne relance pas le jeu", () => {
  const s = lire("temps");
  assert.match(s, /enPause \? LECTURE : PAUSE/);
  const vite = s.slice(s.indexOf("this.fast.onclick"), s.indexOf("this.play.className"));
  assert.ok(vite.includes("VITESSES") && !vite.includes("enPause"));
});
