/** D441, « La racine » : la récolte de nuit, les routes à fermer, la terre rendue à la lande. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { arracher, cranesReveilles, finirNuit, minimumCetteNuit, nuitTombe, peutArreter, recolteFinie, recolteNeuve, regionDepart } from "../src/core/recolte";
import { avancerRoutes, basculerRoute, fermee, reculer, routesNeuves, routesVues, type ContexteRoutes, type EtatRoutes } from "../src/core/routes_mal";
import { RECOLTE, ROUTES_MAL } from "../src/data/racine";
import { S07 } from "../src/data/scenarios/s07";

const V: Record<number, number[]> = { 2: [1, 3, 17, 18], 1: [0, 2, 3], 3: [1, 2, 4], 17: [2, 15, 18, 28], 18: [2, 17, 19], 0: [1, 15], 4: [3, 6], 7: [6, 8, 9, 19, 20, 21], 15: [0, 17], 19: [7, 18, 20], 28: [16, 17, 27, 29], 6: [4, 7, 8], 20: [7, 19] };
const c: ContexteRoutes = { citadelle: 2, voisins: (r) => V[r] ?? [] };
const entrees = (S07.objectifs.find((o) => o.id === "routes")!.mesure as { entrees: number[] }).entrees, BUT = 40;
type Joueur = (e: EtatRoutes, jour: number) => void;
function partie(joue: Joueur): { e: EtatRoutes; jour: number } {
  const e = routesNeuves("routes", entrees, 0);
  let j = 0;
  while (!e.finie && j < 400) { j += 0.5; avancerRoutes(e, j, BUT, c); joue(e, j); }
  return { e, jour: j };
}
/** Ferme la route annoncée quand elle mène à la citadelle, et rouvre la plus ancienne s'il le faut. */
const attentif: Joueur = (e, j) => {
  for (const t of e.tetes) {
    if (t.vers === undefined || t.arrive - j > 4 || t.vers !== 2) continue;
    if (e.fermees.length >= ROUTES_MAL.max) { const f = e.fermees.filter((x) => !e.tetes.some((y) => y.region === x.a || y.region === x.b) && j >= x.jour + ROUTES_MAL.tenue)[0] ?? e.fermees[0]; basculerRoute(e, f.a, f.b, j, f.loin); }
    basculerRoute(e, t.region, t.vers, j, t.region);
  }
};

test("récolte : neuf racines en trois nuits, quoi que fasse le joueur, et le tableau dit vrai", () => {
  for (const plein of [true, false]) {
    const e = recolteNeuve("recolte", 0, () => 0.3);
    let jour = 0, nuits = 0, remedes = 0;
    while (!recolteFinie(e, 9) && jour < 500) {
      jour++;
      if (!nuitTombe(e, jour, 9, () => false)) continue;
      e.ouverte = true; nuits++;
      while (e.racines < 9 && (plein ? e.cetteNuit < 5 : !peutArreter(e, 9))) remedes += Number(arracher(e, 9));
      const annonce = cranesReveilles(e);
      assert.equal(finirNuit(e, jour).reduce((a, b) => a + b, 0), annonce);
    }
    assert.equal(e.racines, 9);
    assert.equal(nuits, plein ? 2 : 3);
    assert.equal(remedes, 3);
  }
  const e = recolteNeuve("recolte", 0, () => 0);
  assert.equal(minimumCetteNuit(e, 9), 0);
  assert.ok(!nuitTombe({ ...e, bandes: [4] }, RECOLTE.premiere - 1, 9, () => true));
});
test("routes : sans rien fermer, le mal arrive ; un joueur attentif tient quarante jours", () => {
  const rien = partie(() => undefined), bien = partie(attentif);
  assert.ok(rien.e.atteintes >= 2, `atteintes : ${rien.e.atteintes}`);
  assert.ok(bien.e.atteintes <= 1, `atteintes : ${bien.e.atteintes}`);
  assert.ok(bien.jour < rien.jour);
  assert.equal(bien.e.fermees.length, 0, "les routes rouvrent à la fin");
});
test("routes : trois fermées au plus, jamais traversées, et rouvertes après quelques jours seulement", () => {
  const e = routesNeuves("routes", entrees, 0);
  avancerRoutes(e, 1, BUT, c);
  const l = routesVues(e, c).filter((r) => !r.fermee).slice(0, 4);
  assert.deepEqual(l.map((r) => basculerRoute(e, r.a, r.b, 1, r.a)), ["fermee", "fermee", "fermee", "trop"]);
  assert.equal(basculerRoute(e, l[0].b, l[0].a, 2, l[0].a), "tenue");
  assert.equal(basculerRoute(e, l[0].b, l[0].a, 1 + ROUTES_MAL.tenue, l[0].a), "ouverte");
  for (let j = 2; j < 30; j += 0.5) { avancerRoutes(e, j, BUT, c); for (const t of e.tetes) assert.ok(t.vers === undefined || !fermee(e, t.region, t.vers)); }
  const t = e.tetes[0];
  t.de = 7; reculer(e, t.region, 30);
  assert.equal(t.region, 7);
});
test("final : la bande de la région rendue sort d'elle, même sans lande demandée ; les autres gardent leur sortie", () => {
  assert.equal(regionDepart(15, 28, false, 6), 28);
  assert.equal(regionDepart(15, undefined, true, 6), 6);
  assert.equal(regionDepart(15, undefined, true, null), 15);
  assert.equal(regionDepart(15, undefined, false, 6), 15);
  const a = S07.attaques!.find((x) => x.id === "nuit_recolte_3") as { origine?: string };
  assert.equal(a.origine, "sacrifice");
});
