// Règles du mal des ardents (campagne 2, D233) : src/core/maladie.ts, et chapitres 6 à 8.
import { test } from "node:test";
import assert from "node:assert/strict";
import { avancerMaladie, bruler, fermer, infecter, maladieNeuve, prixSoin, rechuter, soigner, trouver, type ContexteMaladie } from "../src/core/maladie";
import { CUEILLETTE, MALADIE } from "../src/data/maladie";
import { CAMPAGNE_2, chapitreDe, MISSIONS, missionSuivante, scenarioDe } from "../src/data/missions";

/** Une rangée de six régions à nous, 0 = citadelle ; la 5 est une lande. */
const ctx = (o: Partial<ContexteMaladie> = {}): ContexteMaladie => ({
  aNous: (id) => id < 5, voisins: (id) => [id - 1, id + 1].filter((x) => x >= 0 && x < 6), citadelle: 0, exclue: () => false, occupee: () => false,
  herboristerie: true, alea: () => 0.5, candidates: () => [1, 2, 3, 4], ...o,
});

test("une région infectée perd un habitant par mois et gagne sa voisine en deux mois, jamais la citadelle", () => {
  const m = maladieNeuve({ landes: [5], infectees: [{ region: 1 }] }, 0);
  const f = avancerMaladie(m, MALADIE.contagion, ctx());
  assert.equal(f.filter((x) => x.type === "mort").length, 2);
  assert.deepEqual(Object.keys(m.infectees), ["1", "2"]);
  assert.equal(infecter(m, 0, 60, ctx()), false);
});

test("fermer arrête le mal et ses morts, puis il s'éteint seul, sauf dans un village du chapitre ; brûler l'efface", () => {
  const m = maladieNeuve({ landes: [5], infectees: [{ region: 2 }] }, 0);
  assert.ok(fermer(m, 2, 0));
  assert.equal(avancerMaladie(m, MALADIE.finFermee - 1, ctx()).length, 0);
  assert.deepEqual(avancerMaladie(m, MALADIE.finFermee, ctx()), [{ type: "eteinte", region: 2 }]);
  const v = maladieNeuve({ landes: [5], infectees: [{ region: 2 }], villages: [{ region: 2, remedes: 3 }] }, 0);
  fermer(v, 2, 0);
  assert.equal(avancerMaladie(v, 400, ctx()).length, 0);
  infecter(m, 2, 100, ctx());
  assert.ok(bruler(m, 2));
  assert.equal(m.sorts[2], "brulee");
  assert.deepEqual(m.infectees, {});
});

test("soigner coûte des remèdes ; avant les rechutes la région ne retombe jamais malade", () => {
  const m = maladieNeuve({ landes: [5], infectees: [{ region: 2 }], remedes: 1 }, 0);
  assert.equal(soigner(m, 2, 0), false);
  m.remedes = MALADIE.soin;
  assert.ok(soigner(m, 2, 0));
  assert.equal(m.remedes, 0);
  assert.equal(infecter(m, 2, 5000, ctx()), false);
});

test("après le jour des rechutes, un remède tient sa durée, puis le mal revient ; le prolonger coûte moins cher", () => {
  const m = maladieNeuve({ landes: [5], remedes: 9 }, 0);
  rechuter(m, [1, 2, 3], 10, 60);
  assert.ok(soigner(m, 1, 10));
  assert.equal(prixSoin(m, 1), MALADIE.prolonger);
  assert.ok(soigner(m, 1, 60), "prolongé avant la fin");
  assert.ok(!avancerMaladie(m, 100, ctx({ voisins: () => [] })).some((x) => x.type === "rechute"));
  assert.ok(avancerMaladie(m, 120, ctx({ voisins: () => [] })).some((x) => x.type === "rechute" && x.region === 1));
});

test("une lande vidée ne donne plus rien ; une seule suffit aux 10 remèdes du chapitre 2", () => {
  const m = maladieNeuve({ landes: [5] }, 0);
  m.cueillettes[5] = { prochaine: 0 };
  for (let j = 0; j < 1000; j++) avancerMaladie(m, j, ctx());
  assert.equal(m.landes[5], 0);
  assert.equal(m.produits, CUEILLETTE.fruits / CUEILLETTE.rapide.use);
  assert.ok(m.produits >= 10);
  const s = maladieNeuve({ landes: [5] }, 0);
  s.cueillettes[5] = { prochaine: 0 };
  avancerMaladie(s, 100, ctx({ occupee: () => true }));
  assert.equal(s.produits, 0, "des ennemis sur la lande arrêtent la récolte");
});

test("chapitre 4 : la maison de soins arrête les morts, pas la contagion", () => {
  const m = maladieNeuve({ landes: [5], infectees: [{ region: 2 }] }, 0);
  const f = avancerMaladie(m, MALADIE.contagion, ctx({ accueillie: () => true }));
  assert.equal(f.filter((x) => x.type === "mort").length, 0);
  assert.equal(f.filter((x) => x.type === "infection").length, 1);
});

test("chapitre 5 : la Peur cache les malades ; l'escouade ou l'enquête les trouve, et le calme rouvre les volets", () => {
  const m = maladieNeuve({ landes: [5], infectees: [{ region: 1 }, { region: 3 }], remedes: 9 }, 0);
  assert.equal(avancerMaladie(m, 1, ctx({ onSeCache: true })).filter((x) => x.type === "cachee").length, 2);
  assert.equal(soigner(m, 1, 1), false);
  avancerMaladie(m, 2, ctx({ onSeCache: true, gardee: (id) => id === 1 }));
  assert.ok(soigner(m, 1, 2), "l'escouade a trouvé les malades");
  assert.deepEqual(trouver(m, 9), [3]);
  assert.ok(soigner(m, 3, 2), "l'enquête aussi");
  infecter(m, 2, 3, ctx());
  avancerMaladie(m, 4, ctx({ onSeCache: true }));
  avancerMaladie(m, 5, ctx({ onSeCache: false }));
  assert.ok(!m.infectees[2].cachee);
});

test("les chapitres de la campagne 2 suivent la campagne 1 sans s'y mêler", () => {
  assert.deepEqual(chapitreDe(MISSIONS.length), { campagne: 1, chapitre: 5 });
  assert.deepEqual(chapitreDe(6), { campagne: 2, chapitre: 1 });
  assert.equal(missionSuivante(MISSIONS.length), 0);
  assert.equal(missionSuivante(6), 7);
  assert.equal(missionSuivante(5 + CAMPAGNE_2.length), 0);
  assert.equal(scenarioDe("campagne", 8).id, "s08");
});

test("campagne 2 : un choix gratuit reste possible, et chaque événement prévu existe", () => {
  for (const sc of CAMPAGNE_2) {
    const ids = new Set(sc.evenements.map((e) => e.id));
    for (const k of sc.evenements_cles) assert.ok(ids.has(k.id), `${sc.id} : ${k.id}`);
    for (const a of sc.attaques ?? []) if (a.evenement) assert.ok(ids.has(a.evenement), `${sc.id} : ${a.id}`);
    for (const e of sc.evenements) assert.ok(e.o.some((o) => !Object.keys(o[1]).length), `${sc.id} : ${e.id} n'a pas de choix gratuit`);
    // D233 : au moins deux événements par chapitre cachent leurs conséquences
    assert.ok(sc.evenements.filter((e) => e.o.some((o) => o[3]?.mystere)).length >= 2, `${sc.id} : conséquences cachées`);
  }
});
