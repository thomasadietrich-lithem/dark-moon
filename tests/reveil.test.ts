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

test("D367 : deux bandes ne partagent jamais une région (revendication entre deux bandes, provocation vers un combat)", async () => {
  const { Bataille } = await import("../src/core/combat");
  // ligne 0 à 9 ; nous possédons 5 ; deux bandes de part et d'autre (4 et 6) : revendiquer 5 n'en envoie qu'une
  const B = new Bataille();
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10), possede: (id: number) => id === 5, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0 };
  const a = B.ajouterBande("morts", 1, 4, 0), b = B.ajouterBande("morts", 1, 6, 0);
  for (const x of [a, b]) { x.repos = 9999; x.corrompt = false; }
  assert.equal(B.reveillerPourPrise(5, 1, carte), 1, "une seule bande part vers la région revendiquée");
  // une escouade au repos sur 5 ; on la fait combattre, puis on provoque la deuxième bande vers 5
  const e = { id: 1, tuile: 5, pv: 400, pvMax: 400, xp: 0 };
  const pres = (j0: number, j1: number) => {
    for (let j = j0; j <= j1; j += 0.25) {
      B.avance(j, [e], 0, carte);
      const L = B.bandes.filter((x) => x.pv > 0 && x.vers === undefined);
      for (const x of L) for (const y of L) if (x !== y) assert.notEqual(x.tuile, y.tuile, `jour ${j} : bandes ${x.id} et ${y.id} sur la même région ${x.tuile}`);
    }
  };
  pres(1, 12);
  const libre = [a, b].find((x) => x.tuile !== 5 && x.pv > 0);
  if (libre) {
    assert.ok(B.provoquer(libre, 5, 12, carte, [e]), "la deuxième bande se laisse attirer");
    pres(12.25, 40);
  }
});

test("D421 : une vieille bande faible au repos grossit jusqu'au niveau du moment ; jamais une bande exclue ou en marche", async () => {
  const { Bataille } = await import("../src/core/combat");
  const B = new Bataille();
  const a = B.ajouterBande("morts", 1, 3, 0), b = B.ajouterBande("morts", 1, 5, 0), c = B.ajouterBande("morts", 1, 7, 80), d = B.ajouterBande("morts", 1, 1, 0);
  d.vers = 2;
  const n = B.rajeunir(100, 3, 90, new Set([b.id]));
  assert.equal(n, 1);
  assert.equal(a.cranes, 3, "vieille et faible : grossit");
  assert.equal(b.cranes, 1, "bande écrite : jamais");
  assert.equal(c.cranes, 1, "trop jeune");
  assert.equal(d.cranes, 1, "en marche");
  assert.equal(a.pv, a.pvMax);
});

test("D411 : environ 6 % de coups critiques (dégâts doublés) et 6 % de ratés (aucun dégât), des deux côtés", async () => {
  const { Bataille } = await import("../src/core/combat");
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10), possede: (id: number) => id <= 6, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0 };
  let crit = 0, rate = 0, n = 0;
  const camps = new Set<string>();
  for (let g = 0; g < 40; g++) {
    const B = new Bataille(); B.rngEtat = 77 + g * 131;
    const b = B.ajouterBande("morts", 4, 5, 5); b.ne = -5;
    const e = { id: 1, tuile: 5 } as { id: number; tuile: number; pv?: number };
    for (let j = 5.25; j <= 60; j += 0.25) B.avance(j, (e.pv ?? 1) > 0 ? [e as never] : [], 0, carte);
    for (const k of B.coups) { n++; if (k.crit) { crit++; camps.add(k.camp); } if (k.rate) { rate++; assert.equal(k.degats, 0); } }
  }
  assert.ok(n > 300, `${n} coups`);
  assert.ok(crit / n > 0.03 && crit / n < 0.09, `critiques ${Math.round(1000 * crit / n) / 10} %`);
  assert.ok(rate / n > 0.03 && rate / n < 0.09, `ratés ${Math.round(1000 * rate / n) / 10} %`);
  assert.equal(camps.size, 2, "des deux côtés");
});

test("D417 : une Milice à l'Armement I perd le plus souvent seule contre des squelettes de 5 crânes, gagne contre 4", async () => {
  const { Bataille, ARMES_DEGATS } = await import("../src/core/combat");
  const duel = (cranes: number, g: number) => {
    const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10), possede: (id: number) => id <= 6, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0 };
    const B = new Bataille(); B.rngEtat = 1000 + g * 7919; B.armes = ARMES_DEGATS[1];
    const b = B.ajouterBande("morts", cranes, 5, 5); b.ne = -5;
    const e = { id: 1, tuile: 5 } as { id: number; tuile: number; pv?: number };
    let vu = false;
    for (let j = 5.25; j <= 150; j += 0.25) {
      B.avance(j, (e.pv ?? 1) > 0 ? [e as never] : [], 0, carte);
      if (B.combatSur(5)) vu = true; else if (vu) break;
    }
    return (e.pv ?? 0) > 0 ? 1 : 0;
  };
  let v5 = 0, v4 = 0;
  for (let g = 0; g < 60; g++) { v5 += duel(5, g); v4 += duel(4, g); }
  assert.ok(v5 / 60 < 0.3, `5 crânes : ${Math.round(100 * v5 / 60)} % de victoires`);
  assert.ok(v4 / 60 > 0.85, `4 crânes : ${Math.round(100 * v4 / 60)} % de victoires`);
});
