// Essais sans AWS des fonctions de la pile « mooncrown-stats » : le code est lu directement dans cloudformation.yaml
// (une seule copie), on lui donne de faux appels et de faux événements, et on vérifie le résultat.
//   node aws/telemetry/test-bilan.mjs     (lancé aussi par npm test)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const yaml = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "cloudformation.yaml"), "utf8");
/** Le bloc de texte qui suit `marque` après `ancre` (code en ligne d'une fonction), sans son retrait. */
function bloc(ancre, marque) {
  const start = yaml.indexOf(marque, yaml.indexOf(ancre));
  assert.ok(start > 0, "introuvable dans le modèle : " + ancre);
  const lines = yaml.slice(start).split("\n").slice(1);
  const indent = lines[0].match(/^ */)[0].length;
  const out = [];
  for (const line of lines) { if (line.trim() && line.length - line.trimStart().length < indent) break; out.push(line.slice(indent)); }
  return out.join("\n");
}
const commande = (type) => class { constructor(i) { this.type = type; this.input = i; } };
function charger(nom) {
  const mod = { exports: {} };
  const faux = (m) => (m === "node:crypto" ? { randomUUID: () => "12345678-1234-4123-8123-123456789abc" } : { S3Client: class {}, PutObjectCommand: commande("Put"), GetObjectCommand: commande("Get"), ListObjectsV2Command: commande("List") });
  new Function("require", "exports", "module", "process", "Buffer", bloc("FunctionName: " + nom + "\n", "ZipFile: |"))(faux, mod.exports, mod, { env: ENV }, Buffer);
  return mod.exports;
}
const ENV = { BUCKET: "b", OUT: "o", ORIGINES: "https://thomasadietrich-lithem.github.io,https://localhost,capacitor://localhost" };

// --- Réception des événements (« mooncrown-stats ») ---
{
  const { handler, lines } = charger("mooncrown-stats");
  const envoyes = [];
  const s3 = { send: async (c) => envoyes.push(c.input) };
  const appel = (method, origin, body) => handler({ requestContext: { http: { method } }, headers: origin ? { origin } : {}, body }, {}, s3);
  const bon = JSON.stringify({ device: "appareil-a", version: "0.0.260", platform: "web", build: "public", lang: "fr", ip: "1.2.3.4", events: [{ e: "partie_debut", run: "r1", t: 1, mission: 2, objet: { x: 1 } }, { e: "Mauvais-Nom", run: "r1" }, { e: "releve", t: 2 }] });
  assert.equal((await appel("GET", "https://localhost", "")).statusCode, 405);
  assert.equal((await appel("POST", "https://pirate.example", bon)).statusCode, 403, "page qui n'est pas le jeu : refusé");
  assert.equal((await appel("POST", "https://localhost", "pas du json")).statusCode, 400);
  assert.equal((await appel("POST", "https://localhost", "x".repeat(70000))).statusCode, 413);
  const r = await appel("POST", "https://thomasadietrich-lithem.github.io", bon);
  assert.equal(r.statusCode, 204);
  assert.equal(r.headers["access-control-allow-origin"], "https://thomasadietrich-lithem.github.io");
  assert.equal(envoyes.length, 1);
  assert.match(envoyes[0].Key, /^events\/dt=\d{4}-\d{2}-\d{2}\/\d{2}-\d{2}-\d{2}-[0-9a-f-]{36}\.jsonl$/);
  const l = envoyes[0].Body.trim().split("\n").map((x) => JSON.parse(x));
  assert.equal(l.length, 1, "seul l'événement bien formé est gardé");
  assert.equal(l[0].mission, 2);
  assert.ok(!("objet" in l[0]) && !("ip" in l[0]), "ni objet, ni champ inconnu du lot");
  assert.equal(lines({ events: Array.from({ length: 80 }, () => ({ e: "releve", run: "x" })) }, 1).length, 50, "50 événements au plus par lot");
  const perf = JSON.parse(lines({ events: [{ e: "releve", run: "x", ms95: 40, lent50: 2, dessin95: 9, "9x": 1 }] }, 1)[0]);
  assert.deepEqual([perf.ms95, perf.lent50, perf.dessin95, perf["9x"]], [40, 2, 9, undefined], "clés à chiffres gardées (pas en tête)");
  const long = JSON.parse(lines({ events: [{ e: "bug", run: "x", texte: "a".repeat(1500), ou: "b".repeat(100) }] }, 1)[0]);
  assert.deepEqual([long.texte.length, long.ou.length], [1000, 80], "texte du joueur : 1000 signes ; autres textes : 80");
  console.log("Réception : tous les essais passent.");
}

// --- Porte d'entrée CloudFront (« mooncrown-stats-porte ») ---
{
  const code = bloc("Name: mooncrown-stats-porte", "FunctionCode: !Sub |").replace("${AllowedOrigins}", ENV.ORIGINES);
  const handler = new Function(code + "\nreturn handler;")();
  const req = (method, origin, extra = {}) => handler({ request: { method, headers: { ...(origin ? { origin: { value: origin } } : {}), ...extra } } });
  const hash = { "x-amz-content-sha256": { value: "a".repeat(64) } };
  const pre = req("OPTIONS", "https://localhost");
  assert.equal(pre.statusCode, 204);
  assert.equal(pre.headers["access-control-allow-headers"].value, "content-type,x-amz-content-sha256");
  assert.equal(req("OPTIONS", "https://pirate.example").statusCode, 403);
  assert.equal(req("GET", "https://localhost").statusCode, 405);
  assert.equal(req("POST", "https://pirate.example", hash).statusCode, 403);
  assert.equal(req("POST", "", hash).statusCode, 403, "sans page d'origine : refusé");
  assert.equal(req("POST", "capacitor://localhost").statusCode, 400, "sans empreinte : refusé");
  const ok = req("POST", "capacitor://localhost", { ...hash, authorization: { value: "x" } });
  assert.equal(ok.method, "POST", "envoi du jeu : transmis");
  assert.ok(!ok.headers.authorization);
  console.log("Porte d'entrée : tous les essais passent.");
}

// --- Bilan du tableau de bord (« mooncrown-stats-bilan ») ---
{
  const { build, code: playerCode } = charger("mooncrown-stats-bilan");
  const now = Date.UTC(2026, 11, 20, 12), H = 3600000;
  const ev = (run, e, t, more = {}) => ({ run, e, t: now - t * H, device: "appareil-" + run[0], version: "0.0.260", platform: "web", ...more });
  const out = build([
    ev("a1", "session", 50), ev("a1", "partie_debut", 50, { mode: "campagne", mission: 1 }),
    ev("a1", "evenement", 49, { mode: "campagne", mission: 1, id: "loup", choix: 1 }),
    ev("a1", "objectif", 49, { mode: "campagne", mission: 1, id: "explorer", rang: 1, jour: 20 }),
    ev("a1", "releve", 48.5, { mode: "campagne", mission: 1, jour: 90, peur: 20, pop: 30, age: 1, minutes: 6 }),
    ev("a1", "partie_fin", 48, { mode: "campagne", mission: 1, issue: "victoire", etoiles: 4, jour: 200, peur: 25, age: 2, minutes: 14.5 }),
    ev("a2", "partie_debut", 40, { mode: "campagne", mission: 2 }),
    ev("a2", "partie_fin", 39, { mode: "campagne", mission: 2, issue: "defaite", cause: "peur", peur: 100, minutes: 9 }),
    ev("b1", "partie_debut", 30, { mode: "libre", mission: 1 }), ev("b1", "releve", 29, { jour: 90, minutes: 4 }),
    ev("b2", "partie_debut", 1, { mode: "campagne", mission: 3 }),
    ev("c1", "partie_debut", 5, { mode: "campagne", mission: 1, test: true }),
    ev("d1", "releve", 3, { jour: 400 }),
    ev("s2", "session", 2, { test: true }),
    { e: "verification", run: "deploiement", t: now, test: true, device: "verification-deploiement" },
    { e: "releve", jour: 9 }, null,
  ], now);
  const by = Object.fromEntries(out.runs.map((r) => [r.mode + r.mission + "/" + r.end, r]));
  assert.equal(out.runs.length, 5, "morceau sans début et lignes sans numéro écartés");
  // 01/01/2027 : les essais (mode admin) ne sont plus jetés, ils sont marqués ; l'envoi de vérification reste écarté
  assert.deepEqual(out.runs.filter((r) => r.essai).map((r) => [r.mission, r.end]), [[1, "en cours"]], "partie du mode admin gardée, marquée essai");
  assert.ok(!JSON.stringify(out).includes("verification"), "l'envoi d'essai de la mise à jour GitHub n'apparaît nulle part");
  assert.deepEqual({ etoiles: by["campagne1/victoire"].etoiles, minutes: by["campagne1/victoire"].minutes, age: by["campagne1/victoire"].age, objectifs: by["campagne1/victoire"].objectifs, evenements: by["campagne1/victoire"].evenements, jour: by["campagne1/victoire"].jour }, { etoiles: 4, minutes: 14.5, age: 2, objectifs: 1, evenements: 1, jour: 200 });
  assert.equal(by["campagne2/défaite"].cause, "peur");
  assert.ok(by["libre1/abandon"], "sans nouvelle depuis plus d'un jour : abandon");
  assert.ok(by["campagne3/en cours"], "partie récente sans fin : en cours");
  assert.deepEqual(out.choix.map(({ id, choix, mission, device }) => ({ id, choix, mission, device })), [{ id: "loup", choix: 1, mission: 1, device: "KFJC7" }]);
  assert.equal(out.objectifs.length, 1);
  assert.deepEqual(out.sessions.filter((x) => !x.essai), [{ day: "2026-12-18", device: "KFJC7", version: "0.0.260", platform: "web" }]);
  assert.equal(out.sessions.filter((x) => x.essai).length, 1, "lancement après une partie d'essai : gardé, marqué");
  assert.ok(out.runs.every((r) => /^[A-HJ-NP-Z2-9]{5}$/.test(r.device)), "seul le code joueur sort, jamais le numéro d'appareil");
  assert.ok(!JSON.stringify(out).includes("appareil-"), "aucun numéro d'appareil dans data.json");
  assert.equal(playerCode("appareil-a"), "KFJC7", "même calcul que playerCode dans le jeu");
  assert.equal(out.maj, "2026-12-20T12:00:00.000Z");
  console.log("Bilan : tous les essais passent (" + out.runs.length + " parties).");
}

// --- Bugs et avis dans le bilan ---
{
  const { build } = charger("mooncrown-stats-bilan");
  const now = Date.UTC(2026, 11, 20, 20), M = 60000;
  const b = { device: "appareil-a", version: "0.0.282", platform: "web" };
  const out = build([
    { ...b, e: "partie_debut", run: "p1", t: now - 60 * M, mode: "campagne", mission: 2, graine: 1234 },
    { ...b, e: "partie_fin", run: "p1", t: now - 30 * M, mode: "campagne", mission: 2, issue: "victoire", etoiles: 3 },
    { ...b, e: "avis", run: "p1", t: now - 29 * M, mode: "campagne", mission: 2, graine: 1234, note: 4, texte: "", issue: "victoire" },
    { ...b, e: "avis", run: "p1", t: now - 28 * M, mode: "campagne", mission: 2, graine: 1234, note: 5, texte: "Super mission", issue: "victoire" },
    { ...b, e: "avis", run: "p2", t: now - 20 * M, mode: "libre", mission: 1, graine: 99, note: 9, texte: "<b>trop dur</b>", issue: "defaite" },
    { ...b, e: "bug", run: "p1", t: now - 10 * M, mode: "campagne", mission: 2, graine: 1234, jour: 140, ou: "partie", texte: "La barque reste bloquée" },
    { ...b, e: "bug", run: "t1", t: now - 5 * M, test: true, ou: "menu", texte: "essai atelier" },
    { ...b, e: "avis", run: "t2", t: now - 5 * M, test: true, note: 1 },
  ], now);
  assert.equal(out.runs[0].graine, 1234, "la graine de la partie est gardée");
  assert.equal(out.avis.length, 3, "un avis par partie (le dernier), essais gardés");
  assert.deepEqual(out.avis[0], { day: out.avis[0].day, device: "KFJC7", version: out.avis[0].version, platform: out.avis[0].platform, mode: "campagne", mission: 0, graine: 0, note: 1, issue: "défaite", texte: "", essai: true }, "avis d'essai marqué");
  out.avis.shift();
  assert.deepEqual([out.avis[1].note, out.avis[1].texte, out.avis[1].mission], [5, "Super mission", 2]);
  assert.deepEqual([out.avis[0].mode, out.avis[0].graine, out.avis[0].note, out.avis[0].issue], ["libre", 99, 5, "défaite"], "note bornée à 5");
  assert.equal(out.bugs.length, 2, "les bugs d'essai restent (marqués)");
  assert.deepEqual([out.bugs[0].essai, out.bugs[1].texte, out.bugs[1].jour, out.bugs[1].device], [true, "La barque reste bloquée", 140, "KFJC7"]);
  assert.ok(!JSON.stringify(out).includes("appareil-") && !JSON.stringify(out).includes('"run"'), "ni numéro d'appareil ni numéro de partie dans data.json");
  console.log("Bugs et avis : tous les essais passent.");
}

// --- Fluidité dans le bilan ---
{
  const { build } = charger("mooncrown-stats-bilan");
  const now = Date.UTC(2026, 11, 21, 12), M = 60000;
  const b = { device: "appareil-a", version: "0.0.314", platform: "android" };
  const out = build([
    { ...b, e: "session", run: "s1", t: now - 90 * M, dpr: 2.75, coeurs: 8, memoire: 4 },
    { ...b, e: "partie_debut", run: "p1", t: now - 60 * M, mode: "campagne", mission: 1 },
    { ...b, e: "releve", run: "p1", t: now - 50 * M, images: 3000, ips: 60, lent: 1, lent50: 0, dessin: 4, dessin95: 9, ms95: 20, sacc: 0, pire: 60, qual: 0, eco: false, banc: 0.8, px: 2000000, batt: 80, secteur: false },
    { ...b, e: "partie_fin", run: "p1", t: now - 40 * M, issue: "victoire", etoiles: 3, images: 1000, ips: 40, lent: 9, lent50: 2, dessin: 12, dessin95: 30, ms95: 45, sacc: 3, pire: 180, qual: 1, eco: false, px: 1000000, batt: 74, secteur: false },
  ], now);
  assert.deepEqual(out.runs[0].perf, { images: 4000, ips: 55, lent: 3, lent50: 0.5, dessin: 6, ms95: 45, dessin95: 30, sacc: 3, pire: 180, qual: 1, eco: false, banc: 0.8, px: 1000000, batt: 74, secteur: false }, "moyennes pondérées par les images, pires valeurs gardées");
  assert.deepEqual([out.sessions[0].dpr, out.sessions[0].coeurs, out.sessions[0].memoire], [2.75, 8, 4]);
  console.log("Fluidité : tous les essais passent.");
}

// --- Bilan incrémental : chaque fichier n'est lu qu'une fois ---
{
  const { handler } = charger("mooncrown-stats-bilan");
  const H = 3600000, t0 = Date.UTC(2026, 11, 20, 12);
  const seau = new Map([
    ["events/dt=2026-12-20/a.jsonl", JSON.stringify({ run: "r1", e: "partie_debut", t: t0 - H, device: "x", mode: "campagne", mission: 1 })],
    ["events/dt=2026-12-20/b.jsonl", JSON.stringify({ run: "r1", e: "partie_fin", t: t0 - H / 2, device: "x", mode: "campagne", mission: 1, issue: "victoire" })],
  ]);
  const lectures = [];
  const s3 = { send: async (c) => {
    const { Key, Body, Prefix } = c.input;
    if (c.type === "List") return { Contents: [...seau.keys()].filter((k) => k.startsWith(Prefix)).map((Key) => ({ Key })) };
    if (c.type === "Get") { lectures.push(Key); if (!seau.has(Key)) throw new Error("NoSuchKey"); const v = seau.get(Key); return { Body: { transformToString: async () => v } }; }
    if (c.type === "Put") { if (Key.startsWith("cache/")) seau.set(Key, Body); else seau.set("OUT/" + Key, Body); return {}; }
  } };
  let r = await handler({}, {}, s3, t0);
  assert.deepEqual([r.lus, r.refait], [2, true], "premier passage : tout est lu");
  assert.equal(JSON.parse(seau.get("OUT/data.json")).runs.length, 1);
  assert.equal(seau.get("OUT/api/reperes.json"), "{}", "repères écrits, vides tant que les joueurs sont peu nombreux");
  lectures.length = 0;
  r = await handler({}, {}, s3, t0 + 10 * 60000);
  assert.deepEqual([r.lus, r.refait], [0, false], "rien de nouveau : aucun fichier relu, bilan gardé");
  assert.deepEqual(lectures, ["cache/bilan.json"], "seule la mémoire du bilan est lue");
  seau.set("events/dt=2026-12-20/c.jsonl", JSON.stringify({ run: "r2", e: "partie_debut", t: t0, device: "y", mode: "libre", mission: 1 }));
  lectures.length = 0;
  r = await handler({}, {}, s3, t0 + 20 * 60000);
  assert.deepEqual([r.lus, r.refait], [1, true], "seul le nouveau fichier est lu");
  assert.equal(lectures.filter((k) => k.startsWith("events/")).length, 1);
  assert.equal(JSON.parse(seau.get("OUT/data.json")).runs.length, 2);
  seau.delete("events/dt=2026-12-20/a.jsonl");
  r = await handler({}, {}, s3, t0 + 30 * 60000);
  assert.deepEqual([r.lus, r.refait], [0, true], "fichier expiré : retiré du bilan");
  assert.equal(Object.keys(JSON.parse(seau.get("cache/bilan.json")).fichiers).length, 2);
  r = await handler({}, {}, s3, t0 + 2 * H);
  assert.equal(r.refait, true, "bilan refait au moins une fois par heure");
  console.log("Bilan incrémental : tous les essais passent.");
}

// --- Repères de « Mieux que X % des joueurs » ---
{
  const { reperes } = charger("mooncrown-stats-bilan");
  const fin = (i, score, plus = {}) => ({ e: "partie_fin", run: "r" + i, device: "appareil-" + i, received: 1000 + i, issue: score >= 1000 ? "victoire" : "defaite", jour: 300, cle: "c5b1", score, ...plus });
  const cent = Array.from({ length: 100 }, (_, i) => fin(i, 1000 + i));
  assert.deepEqual(reperes(cent.slice(0, 49)), {}, "moins de 50 joueurs : rien n'est publié");
  const r = reperes([...cent, null, fin(3, 1900, { received: 9999 }), fin(200, 1999, { test: true }), fin(201, 1999, { jour: 2 }), fin(202, 5, { issue: "victoire" }), fin(203, 9999), fin(204, 1500, { cle: "../x" })]);
  assert.deepEqual(Object.keys(r), ["c5b1"]);
  assert.deepEqual([r.c5b1.length, r.c5b1[0], r.c5b1[49], r.c5b1[98]], [99, 1001, 1050, 1099], "première partie seulement ; essais et scores impossibles écartés");
  assert.ok(!JSON.stringify(r).includes("appareil"), "aucun appareil dans le fichier public");
  assert.deepEqual(Object.keys(reperes(cent.map((e) => ({ ...e, cle: "c5b1rmarechal" })))), ["c5b1rmarechal"], "chaque régent a ses repères");
  console.log("Repères : tous les essais passent.");
}

// --- Étiquettes (« mooncrown-stats-etiquettes ») ---
{
  const { clean, handler } = charger("mooncrown-stats-etiquettes");
  assert.deepEqual(clean({ KFJC7: "  Florian  ", S9GCP: "" }), { KFJC7: "Florian" }, "prénom nettoyé, étiquette vide retirée");
  assert.deepEqual(clean({ KFJC7: "<img src=x onerror=alert(1)>" }), { KFJC7: "img src=x onerror=alert(1)" }, "signes dangereux retirés");
  assert.equal(clean({ "../x": "a" }), null, "code invalide : tout est refusé");
  assert.equal(clean({ KFJC7: 12 }), null);
  assert.equal(clean([1, 2]), null);
  const envoyes = [];
  const s3 = { send: async (c) => envoyes.push(c.input) };
  const call = (method, headers, body) => handler({ requestContext: { http: { method } }, headers, body }, {}, s3);
  assert.equal((await call("POST", { "content-type": "application/json" }, "{}")).statusCode, 405);
  assert.equal((await call("PUT", { "content-type": "text/plain" }, "{}")).statusCode, 415);
  assert.equal((await call("PUT", { "content-type": "application/json", "sec-fetch-site": "cross-site" }, "{}")).statusCode, 403);
  assert.equal((await call("PUT", { "content-type": "application/json" }, "pas du json")).statusCode, 400);
  assert.equal((await call("PUT", { "content-type": "application/json" }, JSON.stringify({ KFJC7: "Léa" }))).statusCode, 200);
  assert.equal(envoyes[0].Key, "tags.json");
  console.log("Étiquettes : tous les essais passent.");
}
