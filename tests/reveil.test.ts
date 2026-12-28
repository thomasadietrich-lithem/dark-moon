import { test } from "node:test";
import assert from "node:assert/strict";

test("D254 : une bande endormie contre nos terres se réveille et attaque, une seule tous les 6 jours", async () => {
  const { Bataille, REVEIL_ECART } = await import("../src/core/combat");
  const B = new Bataille();
  // régions 0 à 9 en ligne ; nous possédons 4 ; deux bandes endormies de part et d'autre (3 et 5)
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10), possede: (id: number) => id === 4, distance: () => 1, citadelle: 4 };
  const a = B.ajouterBande("morts", 1, 3, 0), b = B.ajouterBande("morts", 1, 5, 0);
  for (const x of [a, b]) { x.dort = true; x.repos = 9999; x.corrompt = false; }
  const parti: Record<number, number> = {};
  for (let j = 1; j <= 3 * REVEIL_ECART; j++) {
    B.avance(j, [], 1, carte);
    for (const x of [a, b]) if (parti[x.id] === undefined && (!x.dort || x.vers !== undefined)) parti[x.id] = j;
  }
  const jours = Object.values(parti);
  assert.ok(jours.length >= 1 && Math.min(...jours) <= REVEIL_ECART, `une bande part dans les ${REVEIL_ECART} jours (${JSON.stringify(parti)})`);
  if (jours.length === 2) assert.ok(Math.abs(jours[0] - jours[1]) >= REVEIL_ECART, `pas deux départs le même jour (${JSON.stringify(parti)})`);
});

test("D254 : revendiquer à côté d'une bande la réveille et elle vient sur la région revendiquée", async () => {
  const { Bataille } = await import("../src/core/combat");
  const B = new Bataille();
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10) };
  const a = B.ajouterBande("brigands", 1, 6, 0);
  a.dort = true;
  assert.ok(B.reveilleraPourPrise(5, carte), "le bouton prévient");
  assert.ok(!B.reveilleraPourPrise(2, carte), "rien loin de la bande");
  assert.equal(B.reveillerPourPrise(5, 10, carte), 1);
  assert.ok(!a.dort && (a.eveilJusqu ?? 0) > 10, "réveillée, œil rouge");
});
