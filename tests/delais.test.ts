import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";

/** Suites qui arrivent bien sur le moment : le texte raconte le geste lui-même. */
const SUR_LE_MOMENT = ["cendres_camp", "cairn", "tb_pierre", "dm_boue", "in_veillee", "pp_veille"];
/** Mot du récit → jours d'attente au moins. */
const DUREES: [RegExp, number][] = [[/\b(un|le) mois\b/i, 28], [/deux semaines/i, 14], [/une semaine/i, 7], [/trois jours/i, 3], [/le lendemain|au matin|jusqu'à l'aube|toute la nuit|fin de la nuit/i, 1]];

type O = Record<string, unknown>;
interface Suite { ou: string; jours: [number, number]; texte: string; fenetre: boolean }

/** Les fichiers de scénario sont lus par leurs données, pour suivre tout nouveau chapitre sans liste à tenir. */
function suites(ou: string, o: unknown, ev = "", l: Suite[] = []): Suite[] {
  if (Array.isArray(o)) o.forEach((x) => suites(ou, x, ev, l));
  else if (o && typeof o === "object") {
    const x = o as O, id = x.o && typeof x.id === "string" ? x.id : ev;
    const m = x.mystere as { jours?: [number, number]; issues?: { jours?: [number, number]; texte?: string }[] } | undefined;
    for (const i of m?.issues ?? []) if (i.texte) l.push({ ou: `${ou} ${id}`, jours: i.jours ?? m!.jours ?? [0, 0], texte: i.texte, fenetre: true });
    const r = x.retour as { jours?: [number, number]; texte?: string; ecran?: boolean } | undefined;
    if (r?.texte) l.push({ ou: `${ou} ${id}`, jours: r.jours ?? [30, 45], texte: r.texte, fenetre: !!r.ecran });
    Object.values(x).forEach((v) => suites(ou, v, id, l));
  }
  return l;
}

test("D343 : une conséquence n'arrive jamais avant le temps que son récit demande", async () => {
  const S: Record<string, unknown> = { ...(await import("../src/data/missions")), generiques: await import("../src/data/scenarios/generiques"), influence: await import("../src/data/scenarios/influence"), production: await import("../src/data/scenarios/production"), reserve: await import("../src/data/scenarios/reserve") };
  const l = suites("campagnes", S);
  for (const f of readdirSync("src/data/trames")) if (f.endsWith(".json")) suites(f, JSON.parse(readFileSync(`src/data/trames/${f}`, "utf8")), "", l);
  assert.ok(existsSync("src/data/trames") && l.length > 300, `${l.length} suites lues`);
  assert.ok(l.some((x) => x.ou.includes("c2_porte_clouee")), "campagne 2 lue");
  for (const s of l) {
    if (s.jours[1] === 0) assert.ok(SUR_LE_MOMENT.includes(s.ou.split(" ")[1]), `${s.ou} : « ${s.texte} » s'ouvre juste après le choix ; donner « jours », ou l'ajouter à SUR_LE_MOMENT`);
    if (s.fenetre) for (const [mot, min] of DUREES) if (mot.test(s.texte)) { assert.ok(s.jours[0] >= min, `${s.ou} : « ${s.texte} » arrive après ${s.jours[0]} jours, il en faut ${min}`); break; }
  }
});
