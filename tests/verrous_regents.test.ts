import { test } from "node:test";
import assert from "node:assert/strict";
import { regentDuSucces, verrouDe } from "../src/core/verrous";
import { REGENTS, VERROUS, VERROUS_ACTIFS, type Regent } from "../src/data/regents";
import { SUCCES } from "../src/data/succes";
import { choixRegentHtml } from "../src/ui/regents";

const t = (s: string) => s;
const vide = { compteurs: {}, obtenus: {} };

test("D455 : les verrous sont allumés ; éteints, tous les régents seraient ouverts", () => {
  assert.equal(VERROUS_ACTIFS, true);
  for (const r of REGENTS) assert.equal(verrouDe(r.id, vide, false), null);
  const html = choixRegentHtml("fossoyeuse", t, vide, false);
  assert.ok(html.includes('data-a="regentjouer"') && !html.includes('class="cad"'));
  assert.equal(regentDuSucces("chasseur", false), null);
});

test("D455 : chaque verrou suit un palier d'un succès qui existe, avec le même compteur", () => {
  for (const v of Object.values(VERROUS)) {
    const s = SUCCES.find((x) => x.id === v.succes);
    assert.ok(s, v.succes);
    assert.equal(s.compteur, v.compteur);
    assert.ok(s.seuils?.includes(v.seuil), `${v.succes} ${v.seuil}`);
  }
});

test("D455 : verrous allumés, un régent se gagne au seuil et son succès remplace « Jouer »", () => {
  const avec = (monstres: number) => ({ compteurs: { monstres }, obtenus: {} });
  assert.equal(verrouDe("gouverneur", vide, true), null);
  assert.equal(verrouDe("fossoyeuse", avec(99), true)?.fait, 99);
  assert.equal(verrouDe("fossoyeuse", avec(100), true), null);
  const ferme = choixRegentHtml("fossoyeuse", t, avec(62), true);
  assert.ok(ferme.includes('data-a="regentsucces"') && ferme.includes("62 / 100") && !ferme.includes('data-a="regentjouer"'));
  assert.ok(choixRegentHtml("fossoyeuse", t, avec(100), true).includes('data-a="regentjouer"'));
  assert.equal(regentDuSucces("chasseur", true)?.regent.id, "fossoyeuse");
});

test("D455 : au-delà de six régents, la page passe à quatre par ligne", () => {
  const sept: Regent[] = [...REGENTS, REGENTS[1]];
  assert.ok(!choixRegentHtml("gouverneur", t, vide).includes('class="rc plus"'));
  assert.ok(choixRegentHtml("gouverneur", t, vide, false, sept).includes('class="rc plus"'));
});
