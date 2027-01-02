// Éléments animés des objectifs, dans les deux sens (Thomas, 2026-12-23) : src/core/guide.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { viserBande, guider, MESURE_ID, mesureDe, MESURES_GUIDEES, pictosMesure, technoDe, terrainDe, type EtatGuide, type MesureGuide } from "../src/core/guide";
import { boutonUtile, caseInutile, elementUtile, recherchesUtiles } from "../scripts/robot/anime";
import { MESURES } from "../src/data/objectifs";
import { CAMPAGNE_2, MISSIONS } from "../src/data/missions";
import { TRAMES } from "../src/data/trames";
import { genererPartie } from "../src/world/generation";
import { TECHNOS } from "../src/data/technologies";
import { BATIMENT_RESSOURCE } from "../src/data/batiments";
import type { Scenario } from "../src/data/scenarios/s01";

interface Obj { ou: string; id: string; texte: string; m: MesureGuide | undefined }
function objectifs(ou: string, sc: Pick<Scenario, "objectifs" | "objectif_final"> & { objectif_final_mesure?: unknown; lieu_final?: unknown }): Obj[] {
  const f = sc.objectif_final_mesure as MesureGuide | undefined;
  const fin = f?.type === "objectif" ? mesureDe({ id: f.id! }) : f ?? (sc.lieu_final ? { type: "lieu", region: 5 } : undefined);
  return [...sc.objectifs.map((o) => ({ ou, id: o.id, texte: o.texte, m: mesureDe(o) })), { ou, id: "final", texte: sc.objectif_final, m: fin }];
}
/** Régions malades de la petite carte (campagne 2). */
const MALADES = [8, 10];
/** Les cases des missions, ramenées sur la petite carte des essais (16 : sous la brume ; 9 : à prendre). */
const ramener = (o: Obj): Obj => (o.m?.type === "piege" ? { ...o, m: { ...o.m, region: 9, depuis: 2 } } : o.m?.type === "piste" ? { ...o, m: { ...o.m, regions: [16, 17] } } : o.m?.regions ? { ...o, m: { ...o.m, regions: MALADES } } : o.m?.type === "sort_village" ? { ...o, m: { ...o.m, region: MALADES[0] } } : o.m?.relier !== undefined ? { ...o, m: { ...o.m, relier: 3 } } : { ...o, m: o.m?.region === undefined ? o.m : { ...o.m, region: o.m.type === "lieu" ? 16 : o.m.type === "renover_lieu" ? 3 : 9 } });
const CAMPAGNE = [...MISSIONS, ...CAMPAGNE_2].flatMap((s) => [...objectifs(`mission ${s.mission}`, s),
  ...(s.fin_selon ? [{ ou: `mission ${s.mission}, village brûlé`, id: "final", texte: s.fin_selon.brulee.texte, m: s.fin_selon.brulee.mesure }] : [])]);
const LIBRES = TRAMES.flatMap((t) => objectifs(`partie libre ${t.id}`, t as never));
const TIREES = Array.from({ length: 60 }, (_, g) => g + 1).flatMap((g) => objectifs(`graine ${g}`, genererPartie(g).scenario));
const TOUS = [...CAMPAGNE, ...LIBRES, ...TIREES].map(ramener);

/**
 * Petite carte en ligne : 0 citadelle ; 1 à 7 à nous, une case par ressource ; 8 à 14 libres, une par ressource, à portée ;
 * 15 à 21 sous la brume. `ages` : âge atteint ; `tout` : recherches faites ; `terres` : cases à nous.
 */
const RES = ["nourriture", "elevage", "peche", "bois", "argile", "pierre", "fer"];
function monde(o: { age?: number; tout?: boolean; terres?: boolean; escouade?: boolean; bandes?: number[]; choisie?: boolean; region?: number; incendie?: number } = {}): EtatGuide {
  const age = o.age ?? 5;
  const terres = o.terres ?? true;
  const possede = (id: number) => id === 0 || (terres && id >= 1 && id <= 7);
  const cachee = (id: number) => id >= 15;
  return {
    citadelle: 0, cases: Array.from({ length: 22 }, (_, id) => ({ id, biome: "pré", ressource: id ? RES[(id - 1) % 7] : null })),
    possede, cachee, explorable: cachee, prenable: (id) => id >= 8 && id <= 14 || (!terres && id >= 1 && id <= 7), fermee: () => false,
    acces: (id) => [Math.max(0, id - 7)], occupee: () => false, batis: () => 0, brasero: () => false,
    base: () => 0, enChantier: () => false, ageBase: () => 1, age,
    acquis: (t) => { const x = TECHNOS.find((y) => y.id === t)!; return x.ligne === "age" ? x.niveau <= age : !!o.tout && x.age <= age; },
    prevue: () => false, assezDeCases: () => terres, stock: () => 0,
    escouades: o.escouade ? [{ id: 1, tuile: 3, enMarche: false }] : [], escouadesPrevues: o.escouade ? 1 : 0, escouadesMax: age >= 2 ? 1 : 0,
    choisie: o.choisie ? 1 : null, bande: () => o.bandes?.[0], bandes: o.bandes ?? [], attaqueDeLune: () => false, incendie: o.incendie, maillon: 9, familles: [9, 16], pontsVides: [19], apparitions: [9, 16], pousser: [9], temoins: [9, 16], places: [5], aGarder: 9, aEcouter: [9], aSoigner: MALADES, aAccompagner: [9], aBarrer: [9], hameaux: [9, 16], camp: { region: 9, bandes: o.bandes ?? [] }, aRendre: [5], tetesMal: [9], cotes: [9, 16], voleurs: o.bandes ?? [],
    eclaireurEnRoute: false, taxePrete: true, escorte: { ici: 2, devant: 4, seule: true },
    // campagne 2 : 9 est la lande à mandragore
    mal: { infectees: MALADES, aPortee: () => true, assez: () => !!o.tout, rechutees: [8], soignee: () => false, landes: [{ id: 9, cueillette: false, prete: true }] },
  };
}
const MONDES: [string, EtatGuide][] = [
  ["début, rien de cherché", monde({ age: 1 })], ["âge I, sans terres", monde({ age: 1, terres: false })],
  ["âge V, rien de cherché", monde()], ["tout cherché", monde({ tout: true })], ["tout cherché, sans terres", monde({ tout: true, terres: false })],
  ["escouade, bande visible", monde({ tout: true, escouade: true, bandes: [9], incendie: 9 })],
  ["escouade choisie", monde({ tout: true, escouade: true, bandes: [9], incendie: 9, choisie: true })],
];

/** Ce que vise un sélecteur du chemin. */
function lireChemin(q: string): Parameters<typeof boutonUtile>[0] {
  const v = (a: string) => new RegExp(`data-${a}="([^"]+)"`).exec(q)?.[1];
  return { onglet: v("ong"), recherche: v("id"), picto: v("picto"), de: v("de"), roueRecherche: q.includes(".it.rch") };
}

test("objectifs → animations : chaque objectif a une mesure connue du guide", () => {
  for (const o of TOUS) assert.ok(o.m?.type && MESURES_GUIDEES.includes(o.m.type), `${o.ou}, ${o.id} : mesure « ${o.m?.type} » inconnue du guide`);
});

test("objectifs → animations : les mesures recopiées dans le guide ont les chiffres du jeu", () => {
  const CHAMP: Record<string, string> = { nourriture: "vivres", bois: "bois" };
  const TOTAL: Record<string, string> = { regions: "possedees", age: "age", batiment: "maisons" };
  for (const [id, m] of Object.entries(MESURE_ID)) {
    const vrai = MESURES[id];
    if (m.type === "stock") {
      const e = Object.fromEntries(Object.entries(m.ressources!).map(([r, n]) => [CHAMP[r], n]));
      assert.equal(vrai.mesure(e as never), vrai.but, `${id} : rempli avec les chiffres du guide`);
      for (const k of Object.keys(e)) assert.ok(vrai.mesure({ ...e, [k]: e[k] - 1 } as never) < vrai.but, `${id} : le guide demande trop de ${k}`);
    } else if (m.type && TOTAL[m.type] && m.id !== "depot_nourriture") {
      assert.equal(m.but ?? m.niveau, vrai.but, `${id} : but différent de celui du jeu`);
    }
  }
});

test("objectifs → animations : tant qu'il reste un geste à faire, quelque chose l'indique", () => {
  for (const o of TOUS) for (const [nom, e] of MONDES) {
    const g = guider(o.m, e);
    // déjà rempli dans ce petit monde : plus rien à montrer
    const m = o.m!;
    if (m.type === "escouades" && e.escouadesPrevues || m.type === "age" && e.age >= (m.but ?? 1) || m.type === "recherche" && e.acquis(technoDe(m)!.id)) continue;
    // objectif « au choix » : déjà rempli dès qu'une de ses recherches est acquise
    if (m.voies && m.voies.filter((v) => v.mesure.type === "recherche" && e.acquis(technoDe(v.mesure)!.id)).length >= (m.but ?? 1)) continue;
    // une escouade est déjà sur une case à ressource
    if (m.type === "escouade_postee" && e.escouades.length) continue;
    // sans bande en vue, une escouade prête attend
    assert.ok(g.ui.length + g.cases.length, `${o.ou}, ${o.id} (${nom}) : rien ne s'anime`);
  }
});

test("animations → objectifs : rien ne s'anime sans servir l'objectif", () => {
  for (const o of TOUS) for (const [nom, e] of MONDES) {
    const g = guider(o.m, e), ici = `${o.ou}, « ${o.texte} » (${nom})`;
    for (const n of g.ui) assert.ok(elementUtile(n, o.m!), `${ici} : ${n} s'anime sans rapport`);
    for (const q of g.chemin) assert.ok(boutonUtile(lireChemin(q), o.m!), `${ici} : le bouton ${q} s'anime sans rapport`);
    for (const id of g.cases) {
      const non = caseInutile({ id, ressource: e.cases[id].ressource, aNous: e.possede(id), cachee: e.cachee(id), citadelle: id === 0, batie: false, brasero: false, escouade: e.escouades.some((x) => x.tuile === id), ennemi: e.bandes.includes(id), feu: e.incendie === id, charrette: id === e.escorte?.ici || id === e.escorte?.devant, escouadesLevees: e.escouades.length > 0 }, o.m!, !e.assezDeCases(e.age + 1));
      assert.equal(non, null, `${ici} : la case ${id} s'éclaire, mais ${non}`);
    }
  }
});

test("recherche demandée : l'onglet et la case de cette recherche, pas ceux de l'âge", () => {
  const g = guider({ type: "recherche", id: "moulin1" }, monde({ age: 2 }));
  assert.ok(g.chemin.some((q) => q.includes('data-ong="economie"')) && g.chemin.some((q) => q.includes('data-id="champs1"')), "Moulin I attend les Champs I");
  const e = monde({ age: 2 }), avec = { ...e, acquis: (t: string) => t === "champs1" || e.acquis(t) };
  assert.ok(guider({ type: "recherche", id: "moulin1" }, avec).chemin.some((q) => q.includes('data-id="moulin1"')));
  const t2 = guider({ type: "recherche", id: "troupes2" }, { ...monde({ age: 3 }), acquis: (t) => t !== "troupes2" });
  assert.ok(t2.chemin.some((q) => q.includes('data-ong="militaire"')) && t2.chemin.some((q) => q.includes('data-id="troupes2"')) && !t2.chemin.some((q) => q.includes("lumiere")));
});

test("un geste fait se tait : recherche lancée, chantier ouvert, escouade en marche, réserve en travaux", () => {
  const e = monde({ tout: true, escouade: true, bandes: [9] });
  const rien = (m: MesureGuide, x: Partial<EtatGuide>) => { const g = guider(m, { ...e, ...x }); assert.deepEqual([g.ui, g.chemin, g.cases], [[], [], []], JSON.stringify(m)); };
  rien({ type: "recherche", id: "moulin1" }, { acquis: () => false, prevue: () => true });
  rien({ type: "construit", id: "scierie", but: 2 }, { batis: () => 2 });
  rien({ type: "batiment", id: "depot_nourriture", niveau: 2 }, { enChantier: () => true });
  rien({ type: "bandes_detruites", but: 1 }, { escouades: [{ id: 1, tuile: 3, enMarche: true }] });
  rien({ type: "explore_ressource", ressource: "argile" }, { cases: [], eclaireurEnRoute: true });
});

test("combat : recruter seulement sans escouade ; ensuite l'escouade, puis sa cible", () => {
  const m = { type: "attaque_detruite", attaque: "x" };
  assert.deepEqual(guider(m, monde({ tout: true, bandes: [9] })).cases, [0]);
  assert.deepEqual(guider(m, monde({ tout: true, bandes: [9], escouade: true })).cases, [3]);
  assert.deepEqual(guider(m, monde({ tout: true, bandes: [9], escouade: true, choisie: true })).cases, [9]);
});

test("D243 : la bande tient un lieu nommé dans la brume, on éclaire le chemin pour l'explorer, puis la bande", () => {
  const m = { type: "attaque_detruite", attaque: "x" }, e = monde({ tout: true, escouade: true });
  assert.deepEqual(guider(m, { ...e, lieuAttaque: () => 16 }).cases, [16]);
  assert.deepEqual(guider(m, { ...monde({ tout: true, escouade: true, bandes: [9] }), lieuAttaque: () => 16 }).cases, [3]);
});

test("D263 : purifier : l'escouade et toutes les régions qui restent, puis le bouton, puis plus rien", () => {
  const m = { type: "purifier", regions: [9, 10] }, e = monde({ tout: true, escouade: true });
  assert.deepEqual(guider(m, monde({ tout: true })).cases, [0]);
  assert.deepEqual(guider(m, e).cases, [3, 9, 10]);
  assert.deepEqual(guider(m, { ...monde({ tout: true, escouade: true, choisie: true }), purifiee: (id) => id === 9 }).cases, [10]);
  const sur = { ...e, escouades: [{ id: 1, tuile: 9, enMarche: false }] }, g = guider(m, sur);
  assert.ok(g.chemin[0].includes('data-picto="purifier"') && g.cases[0] === 9 && g.cases.length === 1);
  assert.deepEqual(guider(m, { ...sur, enPurification: () => true }).cases, []);
  assert.deepEqual(guider(m, { ...e, purifiee: () => true }).cases, []);
});

test("le texte de l'objectif nomme ce que sa mesure demande", () => {
  const NOMS: [RegExp, (m: MesureGuide) => boolean][] = [
    [/[ÂâAa]ge (II|III|IV|V)\b/, () => true],
    [/\bChamps?\b(?! de bataille)/i, (m) => m.id === "champs" || m.id === "moulin1" || m.id === "champs2"], [/Scierie/i, (m) => m.id === "scierie"], [/Briqueterie/i, (m) => m.id === "briqueterie"],
    [/Pêcheurs/i, (m) => m.id === "pecheurs"], [/Élevage/i, (m) => m.id === "elevage" || (m.type === "recherche" && /^elevage\d$/.test(m.id ?? ""))], [/Ouvrir une Carrière|construire une carrière/i, (m) => m.id === "carriere"],
    [/Bâtir une Forge|construire une forge/i, (m) => m.id === "mine"], [/Maisons/i, (m) => m.id === "maisons"], [/Réserve de nourriture/i, (m) => m.id === "depot_nourriture"],
    [/braseros/i, (m) => m.id === "brasero" || m.type === "peur_sous"], [/taxe/i, (m) => m.type === "impots_leves"],
    [/recherche /i, (m) => m.type === "recherche"], [/poster/i, (m) => m.type === "escouade_postee"], [/éclaireur/i, (m) => m.type === "explore_ressource"],
  ];
  for (const o of TOUS) {
    for (const [mot, bon] of NOMS) if (mot.test(o.texte)) assert.ok(bon(o.m!) || (o.m!.type === "stock" && mot.source.includes("ge (II")), `${o.ou}, « ${o.texte} » : la mesure est ${JSON.stringify(o.m)}`);
    const age = /^(?:Atteindre|Passer à) l'[Ââ]ge (II|III|IV|V)$/i.exec(o.texte);
    if (age) assert.equal(o.m!.but, ["", "I", "II", "III", "IV", "V"].indexOf(age[1]), o.texte);
    const rech = /recherche (.+)$/i.exec(o.texte);
    if (rech) assert.equal(technoDe(o.m!)?.nom.replace(/^Soldats$/, "Troupes II"), rech[1], o.texte);
  }
});

test("pictos de l'encadré : chaque objectif a le sien, et il existe", () => {
  const code = readFileSync("src/ui/objectif.ts", "utf8");
  const main = /const PICTOS_OBJ[^=]*= (\{[\s\S]*?\n\});/.exec(code.replace(/^\s*\/\/.*$/gm, ""))![1];
  const choisis = new Function(`return ${main}`)() as Record<string, string[]>;
  const dessins = ["src/render/pictos.ts", "src/render/pictos_extra.ts", "src/render/maladie.ts", "scripts/build.mjs"].map((f) => readFileSync(f, "utf8")).join("\n");
  for (const o of TOUS) {
    const l = choisis[o.id] ?? pictosMesure(o.m);
    assert.ok(l.length, `${o.ou}, ${o.id} : pas de picto`);
    for (const p of l) assert.ok(p.startsWith("#") ? code.includes(`"${p}"`) || p === "#fleche" : new RegExp(`\\b${p.replace(/^t_/, "")}\\b`).test(dessins), `${o.ou}, ${o.id} : picto « ${p} » inconnu`);
    // un picto choisi à la main ne montre pas une autre ressource que celle de l'objectif
    const res = l.filter((p) => ["nourriture", "bois", "argile", "pierre", "fer"].includes(p));
    const bonnes = [...pictosMesure(o.m), ...(o.m!.id && terrainDe(o.m!.id) ? [BATIMENT_RESSOURCE[terrainDe(o.m!.id)!.ressource].produit!] : [])];
    for (const r of res) assert.ok(bonnes.includes(r), `${o.ou}, ${o.id} : picto « ${r} » sans rapport avec l'objectif`);
  }
});

test("chaque nom animé par le guide ou par une notion existe à l'écran", () => {
  const code = readFileSync("src/ui/cibles.ts", "utf8"), noms = new Set([...code.slice(code.indexOf("SELECTEURS")).split("};")[0].matchAll(/^\s+(\w+): /gm)].map((x) => x[1]));
  for (const o of TOUS) for (const [, e] of MONDES) for (const n of guider(o.m, e).ui) assert.ok(noms.has(n), `« ${n} » (${o.ou}, ${o.id}) n'existe pas dans SELECTEURS`);
  const CARTE = new Set(["c_inc", "c_vois", "c_bat", "c_argile", "defense", "citadelle", "stockage", "eclaireur", "direction"]); // la carte est au guide : ignorés
  for (const s of Object.values(MISSIONS)) for (const d of s.devoilement ?? []) for (const n of d.cibles ?? []) assert.ok(noms.has(n) || CARTE.has(n), `mission ${s.mission}, notion ${d.el} : « ${n} » n'existe pas`);
  assert.ok(recherchesUtiles({ type: "recherche", id: "mine1" }).has("age4"));
});

test("attaque à plusieurs bandes : la mesure suit la première qui n'est pas battue (D326)", () => {
  const m = { type: "attaque_detruite", attaque: "a", attaques: ["a", "b"] };
  assert.equal(viserBande(m, () => false)?.attaque, "a");
  assert.equal(viserBande(m, (x) => x === "a")?.attaque, "b");
  assert.equal(viserBande(m, () => true)?.attaque, "b");
});
