import { armesGardees } from "../src/core/armes";
import { S01 } from "../src/data/scenarios/s01";
// Parties du jour du mode libre (fil MODE LIBRE, Thomas, 2026-12-21) : src/world/jour.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { partiesDuJour, resteTexte } from "../src/world/jour";
import { genererPartie, niveauDe, nourritureProche } from "../src/world/generation";
import { CRENEAUX, DECALAGE_H } from "../src/data/libre";
import ESSAI from "./trames/essai.json";
import { genererAvecTrame, problemes } from "../src/world/generation";
import { TRAMES, textesTrame, type Trame } from "../src/data/trames";
import { EN } from "../src/i18n/en";
import { TERRAINS } from "../src/data/generation";
import DESSINS from "../src/data/lieux_libres.json";
import SECRETS from "../src/data/lieux_secrets.json";
import { dessinsDeTrame, LIEUX_SECRETS, secretDe } from "../src/world/secrets";
import { lieuxMission, lieuxPoses, lieuxSecrets, type CarteLieux } from "../src/core/lieux";
import { existsSync } from "node:fs";
import { Jeu } from "../src/core/jeu";
import { jourMeteo } from "../src/core/meteo";
import { caseCible, maillonManquant, type CarteCible, type MesureCible } from "../src/core/cible";
import { casesPrenables, rafraichirTrame, auNiveau, rolesAccessibles } from "../src/world/trames";
import { ESCOUADES_PAR_AGE } from "../src/data/batiments";
import { OBJECTIFS, chargerObjectifs, type EtatObjectif } from "../src/data/objectifs";
import { prochaine, batirCalendrier } from "../src/sim/metteur";
import { EV_INFLUENCE, versionLibre } from "../src/data/scenarios/influence";


const H = 3600_000;

test("parties du jour : trois parties, une de chaque niveau, mêmes pour tous à la même heure", () => {
  const t0 = Date.UTC(2026, 11, 21, 14, 0);
  const a = partiesDuJour(t0), b = partiesDuJour(t0);
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
  assert.deepEqual(a.map((p) => p.niveau).sort(), [1, 2, 3]);
  for (const p of a) {
    assert.equal(niveauDe(p.graine), p.niveau);
    assert.ok(p.debut <= t0 && t0 < p.fin, "la partie est en vie");
    assert.ok(p.fin - p.debut > 19 * H && p.fin - p.debut < 29 * H, "la partie vit jusqu'au renouvellement de sa place le lendemain");
    assert.equal(partiesDuJour(p.fin)[p.place].debut, p.fin, "le compte à rebours tombe pile au renouvellement (audit 23/12, constat 7)");
  }
});

test("parties du jour : chaque place se renouvelle une fois par jour, dans son créneau", () => {
  const t0 = Date.UTC(2026, 11, 21, 0, 0);
  for (let p = 0; p < 3; p++) {
    const vues = new Set<number>();
    for (let m = 0; m < 3 * 24 * 60; m += 10) {
      const x = partiesDuJour(t0 + m * 60_000)[p];
      if (!vues.has(x.debut)) {
        vues.add(x.debut);
        const h = (((x.debut / H + DECALAGE_H) % 24) + 24) % 24;
        assert.ok(h >= CRENEAUX[p][0] && h < CRENEAUX[p][1], `place ${p} renouvelée à ${h} h`);
      }
    }
    assert.ok(vues.size >= 3 && vues.size <= 4, `place ${p} : ${vues.size} parties en 3 jours`);
  }
});

test("niveau d'une partie : venu de la graine, il change les stocks de départ", () => {
  assert.equal(genererPartie(3).niveau, niveauDe(3));
  const graines = Array.from({ length: 60 }, (_, i) => i + 1);
  const or = (n: number) => graines.filter((g) => niveauDe(g) === n).map((g) => Number((genererPartie(g).scenario.depart as Record<string, number> | undefined)?.or ?? 0));
  const moy = (l: number[]) => l.reduce((s, x) => s + x, 0) / l.length;
  assert.ok(moy(or(1)) > moy(or(3)), "une partie douce part plus riche qu'une rude");
  assert.equal(resteTexte(7 * H + 40 * 60_000, 0), "7 h 40");
  assert.equal(resteTexte(5 * 60_000, 0), "5 min");
});

test("terrains : chaque carte peinte a son terrain, et les voisines ne traversent ni fleuve ni lac (C471, plus de barques)", async () => {
  const fs = await import("node:fs");
  const { TERRAINS } = await import("../src/data/generation");
  const cartes = ["avalune_0", ...fs.readdirSync("art/export/cartes").filter((d) => fs.existsSync(`art/export/cartes/${d}/regions.json`)), ...TERRAINS.filter((t) => t.ile).map((t) => t.cle)];
  assert.deepEqual(TERRAINS.map((t) => t.cle).sort(), cartes.sort(), "relancer python3 scripts/terrains.py");
  for (const t of TERRAINS) {
    t.voisins.forEach((l, i) => l.forEach((j) => {
      assert.ok(t.voisins[j].includes(i), `${t.cle} : ${i}-${j} à sens unique`);
      assert.ok(!(t.cases[i].b === "lac" && t.cases[j].b === "lac"), `${t.cle} : deux lacs reliés ${i}-${j}`);
    }));
  }
});

test("parties du jour : chaque partie des 40 prochains jours est faisable à pied et respecte la règle des anneaux", async () => {
  const { problemes } = await import("../src/world/generation");
  const t0 = Date.UTC(2026, 11, 21, 22, 0);
  const vues = new Set<number>(), mauvaises: string[] = [];
  for (let h = 0; h < 40 * 24; h += 2) {
    for (const p of partiesDuJour(t0 + h * H)) {
      if (vues.has(p.graine)) continue;
      vues.add(p.graine);
      const pb = problemes(genererPartie(p.graine));
      if (pb.length) mauvaises.push(`${p.graine} : ${pb.join(", ")}`);
    }
  }
  assert.ok(vues.size >= 110, `${vues.size} parties vues`);
  assert.deepEqual(mauvaises, []);
});

test("terrains : src/data/terrains.json a été refait après le dernier changement de carte, d'eau ou de pont", async () => {
  const fs = await import("node:fs");
  const { createHash } = await import("node:crypto");
  const { TERRAINS } = await import("../src/data/generation");
  for (const t of TERRAINS as (typeof TERRAINS[number] & { empreinte?: string })[]) {
    const d = t.cle === "avalune_0" ? "art/export" : `art/export/${t.ile ? "iles" : "cartes"}/${t.cle}`;
    const ou = (f: string) => (fs.existsSync(`${d}/${f}`) ? `${d}/${f}` : `art/export/${f}`);
    const h = createHash("sha1");
    for (const f of [t.ile ? `${d}/regions.png` : "art/export/regions.png", `${d}/regions.json`, ou("ponts.json"), ou("carte_eau.png")]) h.update(fs.readFileSync(f));
    assert.equal(t.empreinte, h.digest("hex").slice(0, 16), `${t.cle} : relancer python3 scripts/terrains.py`);
  }
});

test("partie libre : aucune case fermée héritée de la mission 1 (audit du 21 décembre, case 27 du relais)", () => {
  for (let g = 1; g <= 300; g += 7) {
    const p = genererPartie(g);
    const sc = p.scenario as { regions_fermees?: number[]; fermees_jusqu_a?: unknown; objectif_final_action?: string };
    // seule une trame qui le demande (cordeau : « fermer_au_dela ») ferme des cases
    const tr = TRAMES.find((x) => x.id === p.trame);
    if (tr?.depart?.fermer_au_dela === undefined) assert.deepEqual(sc.regions_fermees ?? [], [], `graine ${g}`);
    // rien de la mission 1 : seulement les lieux que la trame garde pour plus tard (« ferme_jusqu_a »)
    const tard = (tr?.roles ?? []).filter((r) => r.ferme_jusqu_a).map((r) => p.roles![r.id]);
    for (const f of (sc.fermees_jusqu_a ?? []) as { regions: number[] }[]) assert.ok(f.regions.every((r) => tard.includes(r)), `graine ${g}`);
    assert.notEqual(sc.objectif_final_action, "exploration", `graine ${g}`);
  }
});

test("partie libre : chaque objectif tiré demande une action et n'est jamais rempli au départ (Thomas, 2026-12-22)", () => {
  for (let g = 1; g <= 400; g += 3) {
    const p = genererPartie(g);
    assert.ok(p.scenario.recit && p.scenario.recit.length > 20, `graine ${g} : micro-synopsis`);
    for (const o of p.scenario.objectifs) {
      const m = o.mesure as { type?: string; but?: number; id?: string } | undefined;
      if (!p.trame) assert.ok(["age", "batir", "reg6", "reg8"].includes(o.id), `graine ${g} : objectif ${o.id} (pas de réserves à attendre ni de découverte)`);
      assert.ok(!["stock", "decouverte", "explore_ressource"].includes(m?.type ?? ""), `graine ${g} : objectif ${o.id} (pas de réserves à attendre ni de découverte)`);
      if (m?.type === "age") assert.ok((m.but ?? 0) > p.age, `graine ${g} : âge ${m.but} déjà atteint`);
      if (m?.type === "construit") assert.ok(!p.cases.some((c) => c.batiment === m.id), `graine ${g} : ${m.id} déjà bâti`);
      if (o.id === "reg6" || o.id === "reg8") assert.ok(p.cases.length + 1 < Number(o.id.slice(3)), `graine ${g} : ${o.id} déjà rempli`);
    }
  }
});

// Bibliothèque des trames (fil MODE LIBRE, 2026-12-22) : une trame se pose sur n'importe quelle carte tirée

test("trames : rôles placés, « @ » remplacés, âge relatif, crânes selon le niveau, rien de la campagne", () => {
  const tr = ESSAI as unknown as Trame;
  let posees = 0;
  for (let g = 1; g <= 300; g += 7) {
    const p = genererAvecTrame(g, undefined as never, tr) ?? null;
    if (!p) continue;
    posees++;
    const sc = p.scenario as typeof p.scenario & { trame?: string; peur_depart?: number };
    assert.equal(p.trame, "essai");
    assert.ok(!JSON.stringify(sc).includes('"@'), `graine ${g} : un « @ » reste`);
    assert.ok(p.age >= 1 && p.age <= 3, "âge de la trame");
    const age = sc.objectifs.find((o) => o.id === "essai_age")!;
    assert.equal(age.mesure!.but, p.age + 1);
    assert.equal(age.texte, "Passer à l'âge suivant");
    assert.deepEqual(sc.evenements.map((e) => e.id).slice(0, 2), ["essai_ouv", "essai_fond"]);
    assert.ok(sc.evenements.slice(2).every((e) => e.id.startsWith("fd_")), "seulement des événements de fond communs en plus");
    assert.equal(sc.attaques![0].famille, "squelettes");
    assert.equal(sc.attaques![0].cranes, Math.max(1, 2 + p.niveau - 2));
    assert.equal(sc.attaques![0].tuile, p.roles!.repaire);
    assert.ok(sc.cases_depart!.some((c) => c.region === p.roles!.avant_poste), "avant-poste à vous");
    assert.ok(sc.regions_visibles!.includes(p.roles!.repaire) && !sc.regions_visibles!.includes(p.roles!.cache) || sc.cases_depart!.some((c) => c.region === p.roles!.cache) || p.anneaux[p.roles!.cache] === 1);
    assert.equal(sc.peur_depart, 10);
    assert.deepEqual(problemes(p), [], `graine ${g}`);
    // le metteur ouvre l'événement d'ouverture du premier objectif
    const cal = batirCalendrier(g, sc.metteur!);
    const e = prochaine(cal, sc.metteur!, { jour: 0, saison: "ete", faits: new Set(), jourFait: {}, options: {}, objectif: "essai_age", objectifFinal: false, peur: 0, aides: [], classee: false, difficulte: "normale" });
    assert.deepEqual(e, { id: "essai_ouv", reserve: "ouverture" });
  }
  assert.ok(posees >= 30, `la trame se pose sur la plupart des graines (${posees}/43)`);
});

test("trames : chaque trame de la bibliothèque se pose, sans « @ » restant ni texte sans traduction", () => {
  for (const tr of TRAMES) {
    let n = 0;
    for (let g = 1; g <= 120; g += 3) {
      const p = genererAvecTrame(g, undefined as never, tr);
      if (!p) continue;
      n++;
      assert.ok(!JSON.stringify(p.scenario).includes('"@'), `${tr.id}, graine ${g}`);
      assert.deepEqual(problemes(p), [], `${tr.id}, graine ${g}`);
      for (const o of p.scenario.objectifs) assert.ok(o.mesure, `${tr.id} : objectif ${o.id} sans mesure`);
    }
    assert.ok(n >= 20, `${tr.id} se pose sur ${n}/40 graines seulement`);
    const manquants = textesTrame(tr).filter((x) => !(tr.en ?? {})[x] && !EN[x]);
    assert.deepEqual(manquants, [], `${tr.id} : textes sans anglais`);
    const ids = new Set(tr.evenements.map((e) => e.id));
    for (const p of tr.metteur.evenements) assert.ok(ids.has(p.id), `${tr.id} : le metteur cite ${p.id}, absent de la trame`);
  }
});

test("trames : les trois niveaux puisent dans trois groupes de familles différents", () => {
  const base = ESSAI as unknown as Trame;
  const fam = ["tenir", "reprendre", "etendre", "survivre"].map((f, i) => ({ ...base, id: `t${i}`, famille: f }));
  for (let g = 1; g <= 60; g++) {
    const p = genererPartie(g, undefined, fam);
    const f = fam.find((t) => t.id === p.trame)!.famille;
    const groupe = ["tenir", "reprendre", "etendre", "survivre", "gouverner", "enqueter", "batir", "courir"].indexOf(f) % 3;
    if (p.trame) assert.equal(groupe, niveauDe(g) - 1, `graine ${g} : ${f}`);
  }
});

test("partie libre : aucun personnage de la campagne dans ce que le joueur peut lire (Thomas, fil ÉVÉNEMENTS 2026-12-22)", () => {
  const noms = /Ysolde|Gautier|Odon|Enguerrand|Aymeric/;
  const texte = (e: { t: string; tx: string; o?: unknown[] }) => [e.t, e.tx, ...(e.o ?? []).map((o) => (Array.isArray(o) ? o[0] : ""))].join(" | ");
  for (const e of EV_INFLUENCE) assert.ok(!noms.test(texte(versionLibre(e))), `influence ${e.id} : ${texte(versionLibre(e))}`);
  for (let g = 1; g <= 120; g++) {
    const sc = genererPartie(g).scenario;
    for (const e of [...sc.evenements, ...(sc.lunes_sang ?? [])]) assert.ok(!noms.test(texte(e)), `graine ${g}, ${e.id}`);
    for (const o of sc.objectifs) assert.ok(!noms.test(o.texte), `graine ${g}, objectif ${o.id}`);
    assert.ok(!noms.test(`${sc.titre} ${sc.recit} ${sc.objectif_final} ${sc.fin_texte ?? ""}`), `graine ${g}`);
  }
});

test("trames : un objectif « attaque détruite » en milieu de partie se remplit quand sa bande tombe", () => {
  const avec = TRAMES.filter((t) => t.objectifs.some((o) => o.mesure?.type === "attaque_detruite"));
  assert.ok(avec.length >= 2);
  for (const tr of avec) {
    chargerObjectifs(genererAvecTrame(3, undefined, tr)!.scenario);
    for (const o of tr.objectifs) {
      const m = o.mesure as { type: string; attaque?: string };
      if (m.type !== "attaque_detruite") continue;
      assert.ok(tr.attaques!.some((a) => a.id === m.attaque), `${tr.id} : attaque ${m.attaque} absente`);
      const x = OBJECTIFS.find((y) => y.id === o.id)!;
      assert.equal(x.mesure({ attaquesDetruites: [] } as unknown as EtatObjectif), 0);
      assert.equal(x.mesure({ attaquesDetruites: [m.attaque!] } as unknown as EtatObjectif), 1);
    }
  }
});

test("trames : aucun objectif de garde si l'âge de départ ne permet pas d'escouade", () => {
  for (const tr of TRAMES) {
    const i = tr.objectifs.findIndex((o) => o.mesure?.type === "escouade_postee");
    if (i < 0) continue;
    const gagnes = tr.objectifs.slice(0, i).filter((o) => o.mesure?.type === "age").length;
    const age = (tr.depart?.age ?? [1, 5])[0] + gagnes;
    assert.ok(ESCOUADES_PAR_AGE[Math.min(5, age)] > 0, `${tr.id} : garde demandée à l'âge ${age}, sans escouade possible`);
  }
});

test("parties libres : chaque objectif de lieu se réalise (600 graines) et le chevron montre sa case", () => {
  for (let g = 1; g <= 600; g++) {
    const p = genererPartie(g);
    assert.deepEqual(problemes(p), [], `graine ${g} (${p.trame})`);
    const t = TERRAINS.find((x) => x.cle === p.terrain)!;
    const miennes = new Set([p.citadelle, ...p.cases.map((c) => c.region)]);
    const reliees = casesPrenables({ ...t, voisins: t.voisins.map((v) => v.filter((j) => miennes.has(j))) }, [p.citadelle]);
    const carte: CarteCible = {
      citadelle: p.citadelle, possede: (i) => miennes.has(i), fermee: () => false, biome: (i) => t.cases[i].b, voisins: (i) => t.voisins[i],
      isolees: [...miennes].filter((i) => !reliees.has(i)), bande: () => 0,
    };
    for (const m of [...p.scenario.objectifs.map((o) => o.mesure), p.scenario.objectif_final_mesure] as (MesureCible | undefined)[]) {
      if (!["possede", "lieu", "aucune_case_isolee", "attaque_detruite"].includes(m?.type ?? "")) continue;
      const c = caseCible(m, { ...carte, aRelier: m!.relier });
      assert.ok(c !== undefined && c >= 0 && c < t.cases.length, `graine ${g} (${p.trame}) : pas de chevron pour ${JSON.stringify(m)}`);
      if (m!.type === "aucune_case_isolee") assert.equal(c, m!.relier, "D251 : le chemin est au choix, le chevron montre où aller");
      if (m!.type === "possede" || m!.type === "lieu") assert.ok((p.scenario as { noms_lieux?: Record<number, string> }).noms_lieux?.[c], `${p.trame} : lieu ${c} sans nom`);
    }
  }
});

test("D131 : relier une région, le chevron la montre sans imposer de chemin (D251), et la bande n'y change rien", () => {
  // 0 (citadelle) - 1 - 2 - 3 (à relier)
  const carte = (miennes: number[], isolees: number[], aRelier?: number): CarteCible => ({
    citadelle: 0, possede: (i) => miennes.includes(i), fermee: () => false, biome: () => "pre", voisins: (i) => [i - 1, i + 1].filter((j) => j >= 0 && j <= 3),
    isolees, aRelier, bande: () => 9,
  });
  const m: MesureCible = { type: "aucune_case_isolee", relier: 3 };
  assert.equal(caseCible(m, carte([0, 3], [3], 3)), 3);
  assert.equal(caseCible(m, carte([0, 1], [], 3)), 3, "tombée : on va toujours vers elle");
  assert.equal(caseCible(m, carte([0, 1, 2], [], 3)), 3, "tombée : elle se reprend");
  assert.equal(caseCible(m, carte([0, 1, 2, 3], [])), undefined, "reliée : plus rien à montrer, pas même la bande");
  assert.equal(maillonManquant(carte([0, 3], [3], 3)), 1, "le robot, lui, suit le chemin le plus court");
  assert.equal(caseCible({ type: "aucune_case_isolee" }, carte([0, 1], [])), 9, "campagne : la bande qui coupe la route");
});

test("une partie libre commencée reprend les textes corrigés sans changer de cases", () => {
  const p = genererPartie(4);
  const vieux = structuredClone(p.scenario) as typeof p.scenario & { trame: string; noms_lieux?: Record<number, string> };
  delete vieux.noms_lieux;
  vieux.objectifs[0].texte = "Reprendre la ferme";
  assert.ok(rafraichirTrame(vieux as unknown as Parameters<typeof rafraichirTrame>[0], TRAMES));
  assert.deepEqual(vieux.objectifs, p.scenario.objectifs);
  // seuls les lieux que visent un objectif ou la fin se retrouvent dans une vieille sauvegarde
  const vises = new Set([...p.scenario.objectifs.map((o) => o.mesure), p.scenario.objectif_final_mesure].map((m) => (m as { region?: number } | undefined)?.region).filter((r) => r !== undefined));
  assert.deepEqual(vieux.noms_lieux, Object.fromEntries(Object.entries((p.scenario as { noms_lieux?: Record<number, string> }).noms_lieux ?? {}).filter(([r]) => vises.has(Number(r)))));
});

test("lieux dessinés : chaque lieu nommé des trames a son dessin, dans le bon état", () => {
  const D = DESSINS.lieux as Record<string, { role: string; aussi?: string[]; etats: Record<string, boolean> }>;
  for (const tr of TRAMES) for (const r of tr.roles ?? []) if (r.nom && !r.ressources?.includes("fer")) assert.ok(Object.values(D).some((l) => l.role === `${tr.id}.${r.id}` || l.aussi?.includes(`${tr.id}.${r.id}`)), `${tr.id}.${r.id} sans dessin`);
  for (const [k, l] of Object.entries(D)) for (const [e, lum] of Object.entries(l.etats)) {
    assert.ok(existsSync(`art/export/lieux_libres/${k}_${e}.webp`), `${k}_${e}`);
    assert.ok(existsSync(`art/export/lieux_libres/${k}_${e}_hiver.webp`), `${k}_${e}_hiver`);
    if (lum) assert.ok(existsSync(`art/export/lieux_libres/${k}_${e}_lumieres.webp`), `${k}_${e}_lumieres`);
  }
  const etats = (trame: string, c: Partial<CarteLieux>) => {
    const tr = TRAMES.find((x) => x.id === trame)!;
    const noms_lieux = Object.fromEntries((tr.roles ?? []).filter((r) => r.nom).map((r, i) => [i, r.nom!]));
    return lieuxPoses({ trame, noms_lieux }, TRAMES, { cachee: () => false, possede: () => false, isolee: () => false, tenue: () => false, ...c }).map((l) => l.etat);
  };
  assert.deepEqual(new Set(etats("pays_perdu", { tenue: () => true })), new Set(["occupe"]));
  assert.deepEqual(new Set(etats("pays_perdu", {})), new Set(["souille"]));
  assert.deepEqual(new Set(etats("pays_perdu", { possede: () => true })), new Set(["repris"]));
  assert.ok(etats("deux_moities", { possede: () => true, isolee: () => true }).includes("coupe"));
  assert.ok(etats("porte", {}).includes("trouve"));
  assert.deepEqual(etats("porte", { cachee: () => true }), []);
});

test("lieux dessinés : le relais de chasse de la mission 1, caché sous la brume, trouvé puis repris", () => {
  const vu = (cachee: boolean, possede: boolean) => lieuxMission(S01 as Parameters<typeof lieuxMission>[0], { cachee: () => cachee, possede: () => possede });
  assert.deepEqual(vu(true, false), []);
  assert.deepEqual(vu(false, false), [{ region: 27, lieu: "loge", etat: "trouve", lumieres: false }]);
  assert.deepEqual(vu(false, true), [{ region: 27, lieu: "loge", etat: "repris", lumieres: true }]);
});

test("partie du jour : même graine, même météo et mêmes tirages, quelle que soit l'heure de lancement", () => {
  const lancer = (graine: number | undefined, heure: number) => {
    const j = new Jeu();
    j.graine = graine;
    j.commencer("libre", heure);
    for (let k = 0; k < 720; k++) jourMeteo(j.meteo, k, true);
    return JSON.stringify([j.meteo, j.alea(), j.alea(), j.stocks.or]);
  };
  assert.equal(lancer(12345, 1), lancer(12345, 2));
  assert.notEqual(lancer(12345, 1), lancer(12346, 1));
  assert.notEqual(lancer(undefined, 1), lancer(undefined, 2), "sans graine, chaque partie reste différente");
});

test("choix moraux des parties libres : trois par intrigue, sortie neutre, conséquence, jamais sautés", () => {
  type Suite = { role?: string; retour?: { texte?: string } } | undefined;
  for (const t of TRAMES) {
    const choix = t.evenements.filter((e) => (e as { critique?: boolean }).critique);
    if (!choix.length) continue; // trame d'essai
    assert.equal(choix.length, 3, `${t.id} : ${choix.map((e) => e.id)}`);
    for (const e of choix) {
      const roles = e.o.map((o) => (o[3] as Suite)?.role);
      assert.ok(roles.includes("dur") && roles.includes("neutre"), `${e.id} : ${roles}`);
      // appelé par la fin d'un chantier (« La tour de trop ») : il vient toujours
      if (t.objectifs.some((o) => (o.mesure as { appelle?: string[] } | undefined)?.appelle?.includes(e.id))) continue;
      const piece = t.metteur.evenements.find((x) => x.id === e.id)!;
      assert.ok(piece.reserve === "histoire" || (piece.reserve === "ouverture" && piece.rattrape), `${e.id} peut être sauté`);
    }
  }
  // objectif passé avant l'ouverture : la fiche vient quand même, au créneau suivant
  const m = { evenements: [{ id: "a", reserve: "ouverture" as const, objectif: "o1", rattrape: true }, { id: "b", reserve: "ouverture" as const, objectif: "o1" }] };
  const etat = { jour: 200, saison: "ete" as const, faits: new Set<string>(), jourFait: {}, options: {}, objectif: "o2", objectifsPasses: new Set(["o1"]), objectifFinal: false, peur: 0, aides: [], classee: false, difficulte: "normale" as const };
  const cal = batirCalendrier(7, m);
  assert.equal(prochaine(cal, m, etat)?.id, "a");
  assert.equal(prochaine(cal, m, { ...etat, faits: new Set(["a"]) }), null, "sans rattrape, l'ouverture passée ne revient pas");
});

test("conséquences des parties libres (D114) : une option neutre n'est jamais punie, un écran a toujours un effet, tout est traduit", () => {
  type Retour = { texte: string; jours?: [number, number]; ecran?: boolean; effets?: Record<string, number>; gain?: Record<string, number> };
  const lots = [...TRAMES.map((t) => t.evenements), LIEUX_SECRETS.map((l) => l.evenement)];
  for (const evs of lots) for (const e of evs) {
    for (const o of e.o) {
      const s = o[3] as { role?: string; retour?: Retour } | undefined, r = s?.retour;
      if (!r) continue;
      assert.ok(r.texte.split(/\s+/).length <= 30, `${e.id} : suite trop longue`);
      const immediat = r.jours?.[1] === 0;
      if (r.ecran && !immediat) assert.ok(Object.keys({ ...r.effets, ...r.gain }).length, `${e.id} : écran sans effet`);
      if (r.effets || r.gain) assert.ok(r.ecran && !immediat, `${e.id} : effet jamais montré au joueur`);
      if (s!.role === "neutre") {
        assert.ok(Object.values(r.effets ?? {}).every((v) => v < 0), `${e.id} : sortie neutre punie (Peur ou faction)`);
        assert.ok(Object.values(r.gain ?? {}).every((v) => v > 0), `${e.id} : sortie neutre punie (perte)`);
      }
    }
  }
  // presque tout événement a une suite : c'est la demande de Thomas (2026-12-25)
  const tous = lots.flat(), avec = tous.filter((e) => e.o.some((o) => (o[3] as { retour?: Retour } | undefined)?.retour));
  assert.ok(avec.length / tous.length > 0.95, `${avec.length} sur ${tous.length}`);
});

test("parties libres : chaque événement qui tue garde une option sans mort (D99), et la course a ses quatre arrivées", () => {
  for (const t of TRAMES) for (const e of t.evenements) {
    const morts = e.o.map((o) => (o[3] as { morts?: number } | undefined)?.morts ?? 0);
    assert.ok(Math.min(...morts) === 0, `${t.id} ${e.id} : toutes les options tuent`);
  }
  const course = TRAMES.find((t) => t.id === "course")!;
  const arrivees = (course.attaques ?? []).filter((a) => a.si_libre);
  // D243 : la bande des Trois-Routes arrive toujours la première, son objectif est de la battre
  assert.equal(arrivees.length, 3);
  for (const a of arrivees) {
    assert.equal(a.but, "annexer");
    assert.ok(course.objectifs.some((o) => o.mesure?.region === (a.tuile as unknown)), `${a.id} : village sans objectif`);
  }
});

test("lieux des objectifs : jamais barrés par un lieu encore fermé", () => {
  for (let g = 5001; g < 8000; g++) {
    const p = genererPartie(g), tr = TRAMES.find((x) => x.id === p.trame);
    if (tr) assert.ok(rolesAccessibles(TERRAINS.find((x) => x.cle === p.terrain)!, p.anneaux.indexOf(0), auNiveau(tr, p.niveau), p.roles ?? {}, p.age), `graine ${g}, ${tr.id}`);
  }
});

test("D331 : « La route d'Hautecombe » se relie toujours sans passer par une région encore fermée (graines 5, 89, 488 bloquées en 0.0.466)", () => {
  const tr = TRAMES.find((x) => x.id === "deux_moities")!;
  let n = 0;
  for (let g = 1; g < 3000; g++) {
    const p = genererPartie(g);
    if (p.trame !== "deux_moities" || !p.roles) continue;
    n++;
    const t = TERRAINS.find((x) => x.cle === p.terrain)!;
    const fermees = new Set((tr.roles ?? []).filter((r) => r.ferme_jusqu_a).map((r) => p.roles![r.id]));
    assert.ok(casesPrenables(t, [p.anneaux.indexOf(0)], fermees, true).has(p.roles.hautecombe), `graine ${g} : Hautecombe coupée par une région fermée`);
  }
  assert.ok(n > 100, `seulement ${n} parties « deux_moities »`);
});

test("lieux secrets (D108) : une friche sur deux environ, un ou deux rares, jamais sur un lieu de l'intrigue, tirés par la graine", () => {
  let vides = 0;
  for (let g = 1; g <= 300; g++) {
    const p = genererPartie(g), t = TERRAINS.find((x) => x.cle === p.terrain)!, s = p.scenario.secrets!;
    assert.deepEqual(s, genererPartie(g).scenario.secrets, "même graine, mêmes lieux");
    if (!s.length) { vides++; continue; }
    const visibles = new Set(p.scenario.regions_visibles), roles = new Set(Object.values(p.roles ?? {}));
    for (const x of s) {
      assert.equal(t.cases[x.region].b, "friche");
      assert.ok(!visibles.has(x.region) && !roles.has(x.region) && p.anneaux[x.region] > 0, `graine ${g} : ${x.id} mal placé`);
    }
    assert.equal(new Set(s.map((x) => x.region)).size, s.length);
    const dessins = s.map((x) => secretDe(x.id)!.dessin), pris = dessinsDeTrame(p.trame ?? "");
    assert.equal(new Set(dessins).size, dessins.length, "deux lieux du même dessin");
    assert.ok(dessins.every((d) => !pris.has(d)), `graine ${g} : dessin de l'intrigue`);
    const rares = s.filter((x) => secretDe(x.id)!.rare).length;
    assert.ok(rares >= 1 && rares <= 2, `graine ${g} : ${rares} rares`);
  }
  // une trame qui ferme presque toute la carte (« Pas une terre de plus ») peut n'avoir aucune friche libre
  assert.ok(vides < 45, `${vides} parties sans lieu secret`);
  for (const l of LIEUX_SECRETS) {
    assert.ok(l.dessin in DESSINS.lieux && l.evenement.o.length === 2 && l.evenement.id === l.id, l.id);
    for (const x of [l.evenement.t, l.evenement.tx, ...l.evenement.o.map((o) => o[0])]) assert.ok((SECRETS.en as Record<string, string>)[x], `sans anglais : ${x}`);
    // caché, puis trouvé, puis soigné ou vidé
    const pose = (cachee: boolean, choix: Record<string, number>) => lieuxSecrets([{ region: 3, id: l.id }], (id) => secretDe(id)?.dessin, choix, { cachee: () => cachee });
    assert.deepEqual(pose(true, {}), []);
    assert.equal(pose(false, { [l.id]: 0 })[0].etat, "repris");
    assert.notEqual(pose(false, { [l.id]: 1 })[0].etat, "repris");
  }
});

test("parties libres : peu d'événements ordinaires (D121), la tour monte étage par étage", () => {
  for (let g = 5001; g < 5060; g++) {
    const m = (genererPartie(g) as unknown as { scenario?: { metteur?: { reglages?: { fondMax?: number; fondApres?: number } } } }).scenario?.metteur;
    if (m) assert.ok((m.reglages?.fondMax ?? 9) <= 1 && (m.reglages?.fondApres ?? 0) >= 90, `graine ${g}`);
  }
  const tour = (etages: number, aNous: boolean): string => lieuxPoses({ trame: "tour", noms_lieux: { 3: "La tour sans toit" } }, TRAMES, { cachee: () => false, possede: () => aNous, isolee: () => false, tenue: () => false, etages })[0].etat;
  assert.deepEqual([tour(0, false), tour(0, true), tour(2, true), tour(2, false), tour(5, true)], ["abandon", "e0", "e2", "e2", "repris"]);
});

test("une histoire qui fait garder son or commence toujours près de la nourriture", () => {
  let vues = 0;
  for (let g = 1; g <= 1500; g++) {
    const p = genererPartie(g);
    if (!p.scenario.objectifs.some((o) => { const m = o.mesure as { type?: string; ressource?: string }; return m?.type === "garder" && m.ressource === "or"; })) continue;
    vues++;
    const t = TERRAINS.find((x) => x.cle === p.terrain)!;
    assert.ok(nourritureProche(t, p.citadelle, p.exigences), `graine ${g} : nourriture trop loin (région ${p.citadelle})`);
  }
  assert.ok(vues > 50);
});

test("D379 : « Le cordeau » garde assez de régions ouvertes pour ses six braseros (contrôle du 1er janvier 2027)", () => {
  // 4140 et 8568 : place 12 de la plaine, la palissade n'en laissait que cinq
  for (const g of [21, 4140, 8568]) assert.deepEqual(problemes(genererPartie(g)), []);
});

test("D443 : aucune bande d'une partie libre ne naît derrière une région encore fermée (« Qui a ouvert la porte ? », 930131)", () => {
  for (const g of [930131, 900093, 900546, 900703, 902633, 903893]) assert.deepEqual(problemes(genererPartie(g)), [], `graine ${g}`);
});

test("D448 : aucune histoire libre ne commence avant l'âge des premières escouades (Thomas, 1er janvier 2027)", () => {
  for (const tr of TRAMES) assert.ok(ESCOUADES_PAR_AGE[tr.depart?.age?.[0] ?? 1] > 0, `${tr.id} : des ennemis peuvent venir, aucun soldat à recruter`);
});

test("D465 : une partie libre sur deux mène à l'Âge V, et rien ne l'y rend impossible", () => {
  let capitale = 0;
  const N = 1200;
  for (let g = 900000; g < 900000 + N; g++) {
    const p = genererPartie(g), sc = p.scenario as { age_depart?: number; variateurs?: string[]; objectifs: { mesure?: { type?: string; but?: number } }[] };
    if (!sc.objectifs.some((o) => o.mesure?.type === "age" && o.mesure.but === 5)) continue;
    capitale++;
    assert.equal(p.age, 4, `graine ${g} : départ à l'Âge IV`);
    for (const v of ["partir_hiver", "dix_terres", "lunes_rapprochees"]) assert.ok(!sc.variateurs?.includes(v), `graine ${g} : ${v}`);
    if (sc.objectifs.some((o) => o.mesure?.type === "escouades")) assert.ok(!sc.variateurs?.includes("une_escouade"), `graine ${g} : une_escouade`);
  }
  assert.ok(capitale / N > 0.42 && capitale / N < 0.58, `${capitale} sur ${N}`);
  // les escouades laissent dans la réserve les armes que l'Âge V demande
  const age5 = [{ mesure: { type: "age", but: 5 } }];
  assert.equal(armesGardees(age5, 4), 3);
  assert.equal(armesGardees(age5, 5), 0);
  assert.equal(armesGardees([{ mesure: { type: "lieu" } }], 4), 0);
});
