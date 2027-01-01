// D444 (Thomas, 2027-01-01 : « Trop de consignes donc tu ignores ? ») : des règles écrites que rien ne vérifiait.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { CAMPAGNE_2, LIBRE, MISSIONS } from "../src/data/missions";
import { TRAMES } from "../src/data/trames";
import COMMUNS from "../src/data/trames/communs.json";
import SECRETS from "../src/data/lieux_secrets.json";
import { EV_INFLUENCE } from "../src/data/scenarios/influence";
import { EV_PRODUCTION } from "../src/data/scenarios/production";
import { EV_RESERVES } from "../src/data/scenarios/reserves_hautes";
import { EV_GENERIQUES } from "../src/data/scenarios/generiques";
import { REMPLISSAGE } from "../src/data/rythme_trames";
import { EN } from "../src/i18n/en";

/** Textes d'un contenu : sans les notes de travail, ni les noms techniques (un texte a une espace). */
function textes(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") { if (v.includes(" ")) out.push(v); }
  else if (Array.isArray(v)) for (const x of v) textes(x, out);
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!/^_?note|_note|^(en|defaite_note|role)$/.test(k)) textes(x, out);
  return out;
}
const fichiers = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? fichiers(`${d}/${f}`) : [`${d}/${f}`]));

/** Mot interdit, en français et en anglais, avec la règle de Thomas. */
const INTERDITS: [string, RegExp, RegExp][] = [
  ["« nourriture », jamais « vivres »", /\bvivres\b/i, /\bvictuals\b/i],
  ["« région », jamais « case » ni « tuile » (24/12)", /(?<!\{)\b(cases?|tuiles?)\b(?!\})/i, /\btiles?\b/i],
  ["« chapitre », jamais « mission » (23/12)", /\bmissions?\b/i, /\bmissions?\b/i],
  ["aucun nom en « Saint… »", /\bSainte?[ -]/, /\bSaint\b/],
];

test("mots interdits par Thomas : aucun dans un texte que le joueur peut lire, en français et en anglais", () => {
  const en = EN as Record<string, string>;
  // un texte d'interface est une clé de la traduction encore écrite dans le code ; les autres sont d'anciens textes
  const code = fichiers("src").filter((f) => !f.includes("/i18n/") && !f.includes("/scenarios/") && f.endsWith(".ts")).map((f) => readFileSync(f, "utf8")).join("\n").replace(/\$\{[^{}]*\}/g, "{}");
  const vivante = (k: string): boolean => { const x = k.replace(/\{[^{}]*\}/g, "{}"); return [`"${x}"`, `\`${x}\``, `>${x}<`].some((y) => code.includes(y)); };
  const vus = new Set([...Object.keys(en).filter(vivante), ...textes([...MISSIONS, ...CAMPAGNE_2, LIBRE, TRAMES, COMMUNS, SECRETS, EV_INFLUENCE, EV_PRODUCTION, EV_RESERVES, EV_GENERIQUES]).filter((t) => en[t] !== undefined)]);
  assert.ok(vus.size > 1500, `seulement ${vus.size} textes relus`);
  for (const [r, fr] of INTERDITS) assert.ok(["Gardez vos vivres", "Une case à vous", "La mission", "Saint-Aubin"].some((t) => fr.test(t)), r);
  const fautes = [...vus].flatMap((t) => INTERDITS.filter(([, fr, an]) => fr.test(t) || an.test(en[t] ?? "")).map(([r]) => `${r} : ${t} | ${en[t]}`));
  assert.deepEqual(fautes, []);
});

/** Objectifs de remplissage déjà en ligne, avec leur chapitre. Ne pas en ajouter sans une réponse de Thomas qui cite l'objectif. */
const REMPLISSAGE_ACCEPTE = new Set(["s01:stock30", "s02:grenier50", "s05:pierre30", "s05:reserve80", "s06:terres"]);

test("campagnes : aucun nouvel objectif de remplissage (Thomas, 2026-12-23 : « c'est un peu remplissage »)", () => {
  const trouves = [...MISSIONS, ...CAMPAGNE_2].flatMap((s) => (s.objectifs as { id: string; mesure?: { type?: string } }[])
    .filter((o) => [...REMPLISSAGE, "regions"].includes(o.mesure?.type ?? "") || /^stock/.test(o.id)).map((o) => `${s.id}:${o.id}`));
  assert.deepEqual(trouves.filter((x) => !REMPLISSAGE_ACCEPTE.has(x)), [], "objectif d'attente ou de stock : refaire le chapitre, ou demander à Thomas");
  assert.deepEqual([...REMPLISSAGE_ACCEPTE].filter((x) => !trouves.includes(x)), [], "objectif retiré : l'enlever aussi de cette liste");
});

/** D442 : choix de la campagne 1 qui annoncent un départ que le jeu ne fait pas encore. À vider, jamais à allonger. */
const DEPARTS_A_CORRIGER = ["s03:brebis", "s04:lac", "s05:rouge_cote"];

test("un choix qui envoie des soldats fait partir une escouade (D442, Thomas, 2027-01-01)", () => {
  const trouves = new Set<string>();
  const lire = (v: unknown, ou: string): void => {
    if (Array.isArray(v)) {
      const [choix, , , suite] = v as [unknown, unknown, unknown, { envoi?: unknown } | undefined];
      if (typeof choix === "string" && v.length >= 3 && /^envoyer .*\b(escouades?|soldats?|troupes?|milice|garnison|patrouille)\b/i.test(choix) && !suite?.envoi) trouves.add(ou);
      for (const x of v) lire(x, ou);
    } else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (k !== "en") lire(x, "o" in v && "id" in v ? `${ou.split(":")[0]}:${String(v.id)}` : ou);
  };
  // les chapitres 1 et 2 de la campagne 2 ont leur propre test, livré avec D442 (mission6.test.ts)
  for (const s of [...MISSIONS, ...CAMPAGNE_2.filter((x) => ![11, 12].includes(x.mission ?? 0))]) lire(s, s.id);
  for (const t of TRAMES) lire(t, t.id);
  for (const [n, x] of Object.entries({ COMMUNS, EV_INFLUENCE, EV_PRODUCTION, EV_RESERVES, EV_GENERIQUES })) lire(x, n);
  assert.deepEqual([...trouves].sort(), DEPARTS_A_CORRIGER);
});

test("chaque fichier de test est lancé par npm test (il faut l'importer dans sim.test.ts)", () => {
  const importes = fichiers("tests").filter((f) => f.endsWith(".ts")).map((f) => readFileSync(f, "utf8")).join("\n");
  assert.deepEqual(readdirSync("tests").filter((f) => f.endsWith(".test.ts") && f !== "sim.test.ts" && !importes.includes(`import "./${f.slice(0, -3)}";`)), []);
});
