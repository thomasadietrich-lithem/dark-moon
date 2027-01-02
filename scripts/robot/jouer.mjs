// Fait jouer le robot : npm run robot -- 1,2,3,4,5 --graines 3 --profil habile --journal
// Une mission de campagne par son numéro, une partie libre par « libre:<graine> ». Sort une ligne « TABLEAU {…} » par
// partie. Avec --controle : une ligne « DÉFAUT {…} » par défaut trouvé (regles.ts), une capture chacun dans dist/controle/,
// rapport.md, et un code de sortie 1 s'il y a un défaut nouveau (absent de connus.json). « intrigues » = une partie (ou
// --graines N) de chaque intrigue libre. Il faut Playwright (et son Chromium) sur la machine ; il n'est pas dans
// package.json, le jeu n'en a pas besoin.
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { controlerTrajets } from "./trajets.mjs";
import { controlerCroisements } from "./croisements.mjs";
import { controlerTirages } from "./tirages.mjs";
import { controlerReleve } from "./releve.mjs";
import { controlerCycle } from "./cycle.mjs";
import { aRejouer, bloque, jugerDurees, nouveautesDebut, mediane, objectifsLongs, PARTIES_SI_DEFAITE, rapportDurees } from "./durees.mjs";

const arg = (nom, defaut) => {
  const i = process.argv.indexOf(`--${nom}`);
  return i < 0 ? defaut : process.argv[i + 1];
};
const missions = (process.argv[2]?.startsWith("--") ? undefined : process.argv[2] ?? "1,2,3,4,5")?.split(",") ?? ["1", "2", "3", "4", "5"];
const graine0 = Number(arg("premiere", 1)), graines = Number(arg("graines", 1)), profil = arg("profil", "habile");
const JOURS = Number(arg("jours", 1500)), EN_MEME_TEMPS = Number(arg("paralleles", 3));
const journal = process.argv.includes("--journal");
// D27 : --regent marechal|fossoyeuse|pisteuse|arpenteuse|chasseur (le Gouverneur par défaut)
const regent = arg("regent", undefined);
// D350 : --option 0, 1 ou 2 : le robot prend toujours ce choix
const option = arg("option", undefined);
const controle = process.argv.includes("--controle");
// D444 : --durees juge la durée « textes connus » de chaque chapitre joué (durees.mjs) ; un chapitre trop court fait échouer
const durees = process.argv.includes("--durees");
// D444 : --sans-communs saute les essais qui ne dépendent pas des chapitres joués (trajets, rencontres, tirages), déjà faits
// par le contrôle de la campagne 1
const communs = controle && !process.argv.includes("--sans-communs");
// D267 (29/12) : passage de nuit seulement. Une défaite du robot y va en « À relire » ; l'échec reste si plus de
// N % des parties sont perdues (nuits du 23 au 29/12 : 0 à 9 % perdues, d'où 10 %). Le contrôle de mise en ligne ne passe pas
// cette option : toute défaite y bloque toujours.
const DEFAITES_TOLEREES = arg("defaites-tolerees", undefined) === undefined ? null : Number(arg("defaites-tolerees"));
const ILES = { 6: "ardents_1", 7: "ardents_2", 8: "plaine_3", 9: "ardents_4", 10: "ardents_4", 11: "plaine_3", 12: "plaine_3" };
const CAPTURES = "dist/controle";
if (controle) mkdirSync(CAPTURES, { recursive: true });
const RACINE = "dist/robot";
if (!existsSync(`${RACINE}/index.html`)) throw new Error("Construire d'abord : node scripts/build.mjs --robot");

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const serveur = createServer(async (q, r) => {
  const chemin = normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).replace(/^(\.\.[\\/])+/, "");
  try {
    const d = await readFile(join(RACINE, chemin === "/" ? "index.html" : chemin));
    r.writeHead(200, { "content-type": TYPES[extname(chemin === "/" ? ".html" : chemin)] ?? (chemin === "/" ? "text/html" : "application/octet-stream") });
    r.end(d);
  } catch {
    r.writeHead(404);
    r.end();
  }
});
await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
const adresse = `http://127.0.0.1:${serveur.address().port}`;
const { chromium } = createRequire(import.meta.url)("playwright");
const nav = await chromium.launch();

async function jouer(quoi, graine, bruit = 0) {
  const page = await nav.newPage({ viewport: { width: 1000, height: 500 }, locale: "fr-FR" });
  const erreurs = [];
  if (option !== undefined) await page.addInitScript((n) => { window.__option = n; }, Number(option));
  page.on("pageerror", (e) => erreurs.push(e.message));
  // rien ne sort de la machine : une partie de robot ne doit pas compter dans les statistiques des joueurs
  await page.route((u) => !u.href.startsWith(adresse), (x) => x.abort());
  await page.addInitScript({ path: "scripts/robot/horloge.js" });
  // campagne 2 (D233) : la page s'ouvre directement sur l'île du chapitre, une partie de robot ne recharge jamais la page
  const ile = ILES[quoi];
  if (ile) await page.addInitScript((i) => localStorage.setItem("dm_ile", i), ile);
  try {
    await page.goto(adresse);
    await page.waitForFunction(() => window.darkmoon?.map()?.ready && window.darkmoon.menu(), null, { polling: 200, timeout: 60000 });
    if (quoi === "intrigues") return await page.evaluate(([d, n]) => window.robot.intrigues(d, n), [graine0, graines]);
    const libre = quoi.startsWith("libre:") ? Number(quoi.slice(6)) : null;
    // D379 : partie libre sur une île de la campagne 2 : la page se rouvre sur cette île, comme pour un chapitre
    const ileLibre = libre === null ? "" : await page.evaluate((g) => window.robot.ileDe(g), libre);
    if (ileLibre) {
      await page.addInitScript((i) => localStorage.setItem("dm_ile", i), ileLibre);
      await page.goto(adresse);
      await page.waitForFunction(() => window.darkmoon?.map()?.ready && window.darkmoon.menu(), null, { polling: 200, timeout: 60000 });
    }
    // aucun chapitre ne se joue sur l'île des parties libres (il ferait changer d'île) : la partie libre elle-même est lancée une
    // première fois, avec le dessin, car le mode rapide coupe le dessin dont la carte a besoin pour se préparer
    const avant = ileLibre ? null : ile ? Number(quoi) : libre === null && Number(quoi) === 1 ? 2 : 1;
    await page.evaluate(([m, g, l]) => {
      window.horlogeRobot.semer(g);
      // une autre mission d'abord, comme un joueur qui sort de la campagne : rien d'elle ne doit rester (cadenas fantôme)
      if (m) window.darkmoon.mission("campagne", m);
      else window.darkmoon.mission("libre", 1, l);
    }, [avant, graine, libre]);
    await page.waitForTimeout(1500);
    await page.waitForFunction(() => window.darkmoon.map().ready, null, { polling: 200, timeout: 60000 });
    await page.evaluate(([l, m, g, pr, ct, rg, br]) => {
      window.horlogeRobot.prendreLaMain();
      window.horlogeRobot.mettreALHeure();
      window.horlogeRobot.semer(g);
      window.darkmoon.mission(l === null ? "campagne" : "libre", l === null ? m : 1, l ?? undefined, rg);
      window.darkmoon.menu().fermer();
      window.horlogeRobot.sansDessin(ct);
      window.robot.preparer(pr, g, br);
    }, [libre, Number(quoi), graine, profil, controle, regent, bruit]);
    const defauts = [];
    const lignes = [];
    for (;;) {
      const r = await page.evaluate(([max, connus]) => {
        const fin = window.robot.jour() + 30;
        for (let i = 0; i < 1500 && !window.robot.fini() && window.robot.jour() < Math.min(fin, max) && window.robot.defauts().length <= connus; i++) {
          window.horlogeRobot.avancer(100);
          window.robot.image();
        }
        return { defauts: window.robot.defauts(), fini: window.robot.fini() || window.robot.jour() >= max, jour: Math.round(window.robot.jour()), etat: window.robot.etat() };
      }, [JOURS, controle ? defauts.length : Infinity]);
      if (controle && r.defauts.length > defauts.length) {
        for (const d of r.defauts.slice(defauts.length)) defauts.push({ ...d, capture: await capturer(page, quoi, graine, d) });
        if (!r.fini) continue;
      }
      lignes.push(`   — j${r.jour} ${r.etat}`);
      if (r.fini || (lignes.length > 8 && lignes.slice(-8).every((x) => x.startsWith(`   — j${r.jour} `)))) break;
    }
    const b = await page.evaluate(() => ({ bilan: window.robot.bilan(), journal: window.robot.journal() }));
    b.bilan.mission = quoi;
    b.bilan.intrigue = await page.evaluate((l) => (l === null ? null : window.robot.trameDe(l)), libre);
    if (controle) {
      // le nombre de fois n'est connu qu'à la fin de la partie
      const fin = await page.evaluate(() => window.robot.defauts());
      b.bilan.defauts = defauts.map((d, i) => ({ ...d, fois: fin[i].fois }));
      for (const e of new Set(erreurs)) b.bilan.defauts.push({ regle: "erreur", titre: "Le jeu a planté", bloque: true, detail: e, jour: null, objectif: "", case: null, fois: 1, capture: null });
      // D444 : trois règles sur ce qui frustre bloquent aussi (pas pour le joueur immobile, qui attend exprès)
      if (profil !== "immobile") for (const g of b.bilan.frustration?.graves ?? []) b.bilan.defauts.push({ ...g, bloque: true, jour: b.bilan.jours, objectif: "", case: null, fois: 1, capture: null });
      for (const d of b.bilan.defauts) console.log(`DÉFAUT ${JSON.stringify({ partie: quoi, intrigue: b.bilan.intrigue, graine, ...d })}`);
    }
    if (erreurs.length) b.bilan.erreurs = [...new Set(erreurs)].slice(0, 3);
    if (journal) {
      const j = (l) => Number(/j(\d+)/.exec(l)?.[1] ?? 0);
      console.log([...b.journal, ...lignes].map((l, i) => ({ l, i })).sort((x, y) => j(x.l) - j(y.l) || x.i - y.i).map((x) => x.l).join("\n"));
    }
    if (regent) b.bilan.regent = await page.evaluate(() => { const j = window.darkmoon.jeu(); return { regent: j.regent, morts: j.escouades.filter((e) => e.mort).length, escouades: j.escouades.length, pisteurs: j.pisteurs, or: Math.round(j.stocks.or) }; }).catch(() => null);
    for (const x of b.bilan.frustration?.points ?? []) console.log(`FRUSTRANT mission ${quoi}, graine ${graine} : ${x}`);
    console.log(`TABLEAU ${JSON.stringify(b.bilan)}`);
    return b.bilan;
  } finally {
    await page.close();
  }
}

/** Photo de l'écran au moment du défaut, la case en cause entourée. C'est l'image suivante de la partie qui est peinte, pas
 * une image de plus : la même graine donne ainsi la même partie avec ou sans photo. */
async function capturer(page, quoi, graine, d) {
  const nom = `${CAPTURES}/${quoi.replace(":", "_")}_g${graine}_j${d.jour}_${d.regle}.png`;
  if (existsSync(nom)) return nom;
  await page.evaluate((c) => {
    window.horlogeRobot.peindre(true);
    if (!window.robot.fini()) {
      window.horlogeRobot.avancer(100);
      window.robot.image();
    }
    window.horlogeRobot.peindre(false);
    window.robot.entourer(c);
  }, d.case);
  await page.screenshot({ path: nom });
  await page.evaluate(() => window.robot.entourer(null));
  return nom;
}

if (missions.includes("intrigues")) missions.splice(missions.indexOf("intrigues"), 1, ...(await jouer("intrigues", 1)).map((g) => `libre:${g}`));
const file = missions.flatMap((m) => (m.startsWith("libre:") ? [[m, 1]] : null) ?? Array.from({ length: graines }, (_, i) => [m, graine0 + i]));
const bilans = [];
const attendues = file.length;
await Promise.all(Array.from({ length: Math.min(EN_MEME_TEMPS, file.length) }, async () => {
  while (file.length) {
    const [m, g] = file.shift();
    try { bilans.push(await jouer(m, g)); } catch (e) { console.log(`ÉCHEC mission ${m}, graine ${g} : ${e.message}`); }
  }
}));
// D420 (accord de Thomas, 31/12 17 h 51) : une partie libre perdue est rejouée trois fois par le même joueur, avec de petites
// hésitations ; elle ne bloque que si elle est encore perdue au moins deux fois. Un chapitre perdu bloque toujours.
const REPRISES = 3, HESITATION = 0.06;
if (controle && DEFAITES_TOLEREES === null && profil !== "immobile") {
  for (const b of bilans.filter((x) => x.issue === "défaite" && x.mission.startsWith("libre:"))) {
    b.reprises = await Promise.all(Array.from({ length: REPRISES }, async (_, i) => {
      try { return await jouer(b.mission, 101 + i, HESITATION); } catch (e) { console.log(`ÉCHEC reprise ${b.mission}, essai ${i + 1} : ${e.message}`); return null; }
    }));
    // un essai qui n'aboutit pas ne prouve rien : il compte comme perdu
    b.reperdues = b.reprises.filter((x) => x?.issue !== "victoire").length;
    // un défaut bloquant vu pendant une reprise est un vrai défaut
    for (const x of b.reprises) for (const d of x?.defauts ?? []) if (d.bloque && !b.defauts.some((y) => y.regle === d.regle)) b.defauts.push(d);
    delete b.reprises;
    console.log(`Partie ${b.mission} perdue, rejouée ${REPRISES} fois : encore perdue ${b.reperdues} fois`);
  }
}
// D444 : trois parties suffisent si elles sont toutes gagnées et loin du plancher ; sinon le chapitre est rejoué jusqu'à neuf
// parties, pour savoir s'il est vraiment trop perdu, trop court ou trop long (le contrôle « honnête » ne le voit pas)
if (durees) {
  const cibles = JSON.parse(await readFile("scripts/robot/cibles.json", "utf8")), { version } = JSON.parse(await readFile("package.json", "utf8"));
  const longs = profil === "moyen" ? objectifsLongs(bilans, missions, cibles.frustration.objectif_long).map((x) => x.mission) : [];
  await Promise.all([...new Set([...aRejouer(jugerDurees(bilans, missions, profil, cibles, version)), ...longs])].map(async (m) => {
    for (let g = graine0 + graines; g < graine0 + PARTIES_SI_DEFAITE; g++) {
      try { bilans.push(await jouer(m, g)); } catch (e) { console.log(`ÉCHEC mission ${m}, graine ${g} : ${e.message}`); }
    }
  }));
}
// C576 : contrôle des trajets (ponts, eau, brume), bloquant comme les autres défauts
const trajets = communs ? await controlerTrajets(nav, adresse) : null;
// Thomas, 23/12 18 h 06 : contrôle des rencontres (deux troupes qui se touchent se battent), bloquant aussi
const croisements = communs ? await controlerCroisements(nav, adresse) : null;
// D190 : chaque partie libre lancée ouvre bien l'intrigue choisie, bloquant aussi
const tirages = communs ? await controlerTirages(nav, adresse) : null;
// D237 : la relève des morts de la Fossoyeuse rend bien l'escouade, bloquant aussi
const releve = controle && missions.includes("3") ? await controlerReleve(nav, adresse) : null;
// D118 (Thomas, 25/12 13 h 46 : « cimenter le démarrage et fin de game ») : rien d'une partie ne passe dans la suivante
const cycle = controle && missions.includes("1") ? await controlerCycle(`${adresse}/`) : [];
await nav.close();
serveur.close();
console.log("");
for (const m of missions) {
  const b = bilans.filter((x) => x.mission === m);
  const v = b.filter((x) => x.issue === "victoire");
  const causes = b.filter((x) => x.issue !== "victoire").map((x) => `${x.cause ?? "bloqué"} à « ${x.bloque} » (${x.objectif}/${x.objectifs}, j${x.jours})`);
  console.log(`Mission ${m} : ${v.length} victoires sur ${b.length}${v.length ? `, en ${Math.min(...v.map((x) => x.jours))} à ${Math.max(...v.map((x) => x.jours))} jours` : ""}${causes.length ? ` ; ${causes.join(" ; ")}` : ""}`);
}

// durées pour un joueur, en minutes réelles (hypothèses : chrono.ts), sur les parties gagnées
{
  const trier = (l) => [...l].sort((a, b) => a - b), milieu = (l) => { const t = trier(l), n = t.length; return n % 2 ? t[(n - 1) / 2] : (t[n / 2 - 1] + t[n / 2]) / 2; };
  const cles = [...new Set(bilans.map((b) => b.intrigue ?? b.mission))];
  const durees = cles.map((c) => {
    const l = bilans.filter((b) => (b.intrigue ?? b.mission) === c), v = l.filter((b) => b.issue === "victoire"), m = v.map((b) => b.minutes.total);
    if (!v.length) return { partie: c, parties: l.length, victoires: 0 };
    const objectifs = Object.fromEntries(Object.keys(v[0].minutes.objectifs).map((o) => [o, Math.round(milieu(v.map((b) => b.minutes.objectifs[o] ?? 0)) * 10) / 10]));
    return { partie: c, parties: l.length, victoires: v.length, mediane: milieu(m), min: Math.min(...m), max: Math.max(...m), rejouee: milieu(v.map((b) => b.minutes.rejouee)), objectifs };
  });
  console.log("");
  for (const d of durees) console.log(d.victoires ? `Durée ${d.partie} (${profil}) : ${d.mediane.toFixed(1)} min, de ${d.min.toFixed(1)} à ${d.max.toFixed(1)} ; ${d.rejouee.toFixed(1)} si on connaît les textes | ${Object.entries(d.objectifs).map(([k, x]) => `${k} ${x}`).join(", ")}` : `Durée ${d.partie} (${profil}) : aucune victoire`);
  mkdirSync("dist", { recursive: true });
  writeFileSync(`dist/durees_${profil}.json`, JSON.stringify({ profil, durees, parties: bilans }, null, 1));
}

if (durees) {
  const cibles = JSON.parse(await readFile("scripts/robot/cibles.json", "utf8")), { version } = JSON.parse(await readFile("package.json", "utf8"));
  const lignes = jugerDurees(bilans, missions, profil, cibles, version);
  const nom = (m) => cibles.connus?.[m]?.nom ?? `mission ${m}`, graves = bilans.flatMap((b) => (b.frustration?.graves ?? []).map((g) => `- ${nom(b.mission)}, graine ${b.graine} : ${g.titre}. ${g.detail}`));
  const longs = profil === "moyen" ? objectifsLongs(bilans, missions, cibles.frustration.objectif_long) : [];
  const neuf = nouveautesDebut(bilans, missions, cibles.ordre, cibles.frustration.nouveautes);
  const listeNeuf = neuf.map((x) => `- ${nom(x.mission)} : ${x.juge ? `${x.noms.length}${x.bloque ? ", BLOQUE" : ""}${x.noms.length ? ` (${x.noms.join(", ")})` : ""}` : "pas jugé, il faut jouer aussi les chapitres plus tôt"}`).join("\n");
  const suivis = Object.entries(cibles.frustration.a_surveiller).map(([cle, note]) => {
    const [m, id] = cle.split(":"), j = bilans.filter((b) => b.mission === m && b.menace?.[id]).map((b) => b.menace[id].jours);
    return j.length ? `- ${nom(m)}, « ${id} » : ${Math.round(mediane(j))} jours ici ; ${note}` : "";
  }).filter(Boolean).join("\n");
  const texte = `${rapportDurees(lignes, profil, nom)}${graves.length ? `\n\n**Ce qui frustre, BLOQUE**\n${[...new Set(graves)].join("\n")}` : ""}${longs.length ? `\n\n**Objectifs de plus de ${cibles.frustration.objectif_long.max} jours${longs[0].bloque ? ", BLOQUE" : " (à corriger, ne bloque pas encore)"}**\n${longs.map((x) => `- ${nom(x.mission)}, « ${x.id} » : ${Math.round(x.jours)} jours`).join("\n")}` : ""}\n\n**Nouveautés des dix premiers jours, ${cibles.frustration.nouveautes.max} au plus**\n${listeNeuf}${suivis ? `\n\n**À surveiller, ne bloque pas**\n${suivis}` : ""}`;
  mkdirSync(CAPTURES, { recursive: true });
  writeFileSync(`${CAPTURES}/durees_${profil}.md`, `${texte}\n`);
  console.log(`\n${texte}`);
  if (bloque(lignes) || graves.length || longs.some((x) => x.bloque) || neuf.some((x) => x.bloque)) process.exitCode = 1;
}

if (controle) {
  const connus = JSON.parse(await readFile("scripts/robot/connus.json", "utf8"));
  const connu = (d) => connus.find((c) => c.regle === d.regle && (c.ou === "*" || c.ou === d.partie || c.ou === d.intrigue));
  // la durée médiane d'une mission gagnée, comparée à sa cible : à relire, ne bloque pas
  // les profils sans allure à eux (honnête, neutre) sont chronométrés comme un joueur habile
  const cibles = profil === "debutant" ? {} : JSON.parse(await readFile("scripts/robot/cibles.json", "utf8"))[profil === "moyen" ? "moyen" : "habile"];
  for (const m of new Set(missions)) {
    const v = bilans.filter((b) => b.mission === m && b.issue === "victoire").sort((a, b) => a.minutes.total - b.minutes.total);
    const b = v[Math.floor(v.length / 2)], cible = cibles[m];
    if (!cible || !b || (b.minutes.total >= cible[0] && b.minutes.total <= cible[1])) continue;
    b.defauts.push({ regle: "duree_hors_cible", titre: "La mission sort de sa durée visée", bloque: false, detail: `${b.minutes.total.toFixed(1)} min estimées (médiane de ${v.length} parties gagnées), pour ${cible[0]} à ${cible[1]} visées.`, jour: b.jours, objectif: "", case: null, fois: 1, capture: null });
  }
  // audit D42 (2026-12-23) : le contrôle annonçait 0 défaut pendant que le chapitre 2 était perdu ; une partie perdue
  // par le robot honnête est un défaut bloquant, et une partie que la limite de jours coupe avant sa fin est à relire
  for (const b of bilans) {
    // D178 : le joueur « immobile » doit perdre ; s'il gagne, le chapitre se gagne en attendant
    if (profil === "immobile") {
      if (b.issue === "victoire") b.defauts.push({ regle: "gagne_en_attendant", titre: "La partie se gagne sans rien faire", bloque: true, detail: "victoire sans déplacer une troupe pendant la Lune Noire", jour: b.jours, objectif: "final", case: null, fois: 1, capture: null });
    } else if (b.issue === "défaite") b.defauts.push({ regle: "defaite", titre: "Le robot a perdu la partie", bloque: DEFAITES_TOLEREES === null && !(b.reperdues < 2), detail: `${b.reperdues === undefined ? "" : `encore perdue ${b.reperdues} fois sur ${REPRISES} en rejouant ; `}perdue par « ${b.cause ?? "?"} » à l'objectif ${b.objectif}/${b.objectifs} (« ${b.bloque ?? "?"} »).`, jour: b.jours, objectif: b.bloque ?? "", case: null, fois: 1, capture: null });
    // D112 (Thomas, 2026-12-25 13 h 40 : « Le robot doit vérifier la durée et les étoiles ») : une partie gagnée sans
    // ses 5 étoiles est à relire, avec ce qui les a retirées
    if (b.issue === "victoire" && b.etoiles && b.etoiles.n < 5) {
      const e = b.etoiles, pourquoi = [];
      if (e.jours > e.reference * 1.2) pourquoi.push(`durée ${e.jours} jours pour ${e.reference} visés`);
      if (e.peur >= 40) pourquoi.push(`Peur ${e.peur} à la fin`);
      if (e.morts >= 5) pourquoi.push(`${e.morts} morts (${Object.entries(e.causes ?? {}).map(([k, v]) => `${k} ${v}`).join(", ")})`);
      if (e.sabliers > 0) pourquoi.push(`${e.sabliers} sablier(s) écoulé(s)`);
      b.defauts.push({ regle: "etoiles", titre: "Gagnée sans toutes les étoiles", bloque: false, detail: `${e.n} étoiles : ${pourquoi.join(" ; ")}.`, jour: b.jours, objectif: "", case: null, fois: 1, capture: null });
    }
    if (b.issue === "pas fini") b.defauts.push({ regle: "pas_fini", titre: "La partie n'est pas allée au bout", bloque: false, detail: `arrêtée au jour ${b.jours}, objectif ${b.objectif}/${b.objectifs} (« ${b.bloque ?? "?"} »).`, jour: b.jours, objectif: b.bloque ?? "", case: null, fois: 1, capture: null });
  }
  if (DEFAITES_TOLEREES !== null && profil !== "immobile") {
    const perdues = bilans.filter((b) => b.issue === "défaite").length;
    const taux = bilans.length ? (100 * perdues) / bilans.length : 0;
    console.log(`Parties perdues : ${perdues} sur ${bilans.length} (${taux.toFixed(1)} %), seuil ${DEFAITES_TOLEREES} %`);
    if (taux > DEFAITES_TOLEREES) bilans[0]?.defauts.push({ regle: "trop_de_defaites", titre: "Trop de parties perdues par le robot", bloque: true, detail: `${perdues} parties perdues sur ${bilans.length} (${taux.toFixed(1)} %), au-delà de ${DEFAITES_TOLEREES} %.`, jour: 0, objectif: "", case: null, fois: 1, capture: null });
  }
  const tous = bilans.flatMap((b) => b.defauts.map((d) => ({ partie: b.mission, intrigue: b.intrigue, graine: b.graine, ...d })))
    .map((d) => ({ ...d, etat: !d.bloque ? "à voir" : connu(d) ? "connu" : "nouveau", rejouer: `npm run robot -- ${d.partie} --premiere ${d.graine} --profil ${profil} --controle` }));
  for (const f of trajets?.defauts ?? []) tous.push({ partie: f.partie, graine: 0, regle: "trajet", titre: "Trajet d'escouade sur l'eau, en barque ou sous la brume", detail: `de la case ${f.a} à la case ${f.b} : ${f.quoi} vers (${f.x}, ${f.y}).`, etat: "nouveau", rejouer: "node scripts/robot/jouer.mjs 1 --premiere 1 --controle" });
  for (const f of releve?.defauts ?? []) tous.push({ partie: "3", graine: 0, regle: "releve", titre: "La relève des morts de la Fossoyeuse ne rend pas l'escouade", detail: `${f.quoi}.`, etat: "nouveau", rejouer: "npm run controle" });
  for (const f of tirages?.defauts ?? []) tous.push({ partie: "libre", graine: 0, regle: "tirage", titre: "Une partie libre lancée n'ouvre pas l'intrigue choisie", detail: `${f.quoi}.`, etat: "nouveau", rejouer: "npm run controle" });
  for (const f of croisements?.defauts ?? []) tous.push({ partie: f.qui, graine: 0, regle: "croisement", titre: "Une escouade et une bande se croisent sans se battre", detail: `${f.quoi}.`, etat: "nouveau", rejouer: "node scripts/robot/jouer.mjs 1 --premiere 1 --controle" });
  for (const e of cycle) tous.push({ partie: "1", graine: 0, regle: "cycle", titre: "Une partie garde un reste de la précédente", detail: `${e}.`, etat: "nouveau", rejouer: "node scripts/robot/cycle.mjs" });
  console.log(`Cycle des parties contrôlé : ${cycle.length} écart(s)`);
  console.log(`Croisements contrôlés : ${croisements?.cas ?? 0} cas, ${croisements?.contacts ?? 0} contacts, ${croisements?.defauts.length ?? 0} défauts`);
  console.log(`Tirages contrôlés : ${tirages?.lancements ?? 0} parties lancées, ${tirages?.defauts.length ?? 0} défauts`);
  console.log(`Trajets contrôlés : ${trajets?.paires ?? 0} paires de cases, ${trajets?.defauts.length ?? 0} défauts`);
  writeFileSync(`${CAPTURES}/defauts.json`, JSON.stringify(tous, null, 1));
  writeFileSync(`${CAPTURES}/rapport.md`, rapport(tous, bilans.length, bilans));
  console.log(`\n${rapport(tous, bilans.length, bilans)}`);
  if (tous.some((d) => d.etat === "nouveau") || bilans.length < attendues) process.exitCode = 1;
}

/** Le rapport court : par sorte de défaut, où, quand, et comment le revoir. */
function rapport(tous, parties, bilans = []) {
  const lignes = [`# Contrôle du robot : ${parties} parties sur ${attendues}, ${tous.length} défauts`];
  // D112 : la durée et les étoiles de chaque partie, en tête du rapport
  const avecEt = bilans.filter((b) => b.etoiles);
  if (avecEt.length) {
    lignes.push("", "## Durée et étoiles", "", "| Partie | Graine | Issue | Étoiles | Jours / visés | Minutes | Peur | Morts | Sabliers |", "|---|---|---|---|---|---|---|---|---|");
    for (const b of avecEt) lignes.push(`| ${b.intrigue ?? `Mission ${b.mission}`} | ${b.graine} | ${b.issue} | ${b.etoiles.n} | ${b.etoiles.jours} / ${b.etoiles.reference} | ${b.minutes?.total?.toFixed?.(1) ?? "?"} | ${b.etoiles.peur} | ${b.etoiles.morts} | ${b.etoiles.sabliers} |`);
  }
  for (const [etat, titre] of [["nouveau", "Nouveaux défauts, ils bloquent la mise en ligne"], ["connu", "Défauts déjà connus"], ["à voir", "À relire, sans bloquer"]]) {
    const l = tous.filter((d) => d.etat === etat);
    if (!l.length) continue;
    lignes.push("", `## ${titre} (${l.length})`);
    for (const t of new Set(l.map((d) => d.titre))) {
      lignes.push("", `**${t}**`);
      for (const d of l.filter((x) => x.titre === t)) lignes.push(`- ${d.intrigue ? `${d.intrigue}, ${d.partie}` : `Mission ${d.partie}, graine ${d.graine}`}, jour ${d.jour ?? "?"} : ${d.detail} Capture : ${d.capture ?? "aucune"}. Revoir : \`${d.rejouer}\``);
    }
  }
  return lignes.join("\n");
}
