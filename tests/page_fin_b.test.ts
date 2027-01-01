import test from "node:test";
import assert from "node:assert/strict";
import { chiffresHtml, choixFinHtml, jaugeFinHtml, statsFinHtml, type StatsPartie } from "../src/ui/statistiques";

const morale = { score: 72, justes: 3, durs: 1, impitoyables: 0, marquants: [] };
const s: StatsPartie = {
  points: [[0, 10, 10, 10, 10, 10, 10], [300, 45, 20, 30, 62, 41, 38]] as unknown as StatsPartie["points"], lunes: [], secondes: 600, jours: 300, terres: 5, combats: 2, bandes: 1, morts: 0,
  peurMax: 72, produit: { or: 10 }, peurActive: true, influenceActive: true, peur: 45, factions: [62, 41, 38], morale,
};
test("D450 : la pastille des choix est la même sur la page de fin et sur « Vos choix »", () => {
  for (const h of [jaugeFinHtml(morale), choixFinHtml(morale)]) assert.match(h, /<b style="left:72%;/);
  assert.equal(jaugeFinHtml(null), "");
});
test("D451, D452 : trois jauges d'influence, et plus de « Top X % » sur les pages de fin", () => {
  const h = chiffresHtml(s);
  for (const v of [62, 41, 38]) assert.ok(h.includes(`height:${v}%`));
  assert.doesNotMatch(h + statsFinHtml(s, null), /Top/);
});
