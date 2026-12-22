// Fait jouer le robot : npm run robot -- 1,2,3,4,5 --graines 3 --profil habile --journal
// Une mission de campagne par son numéro, une partie libre par « libre:<graine> ». Sort une ligne « TABLEAU {…} » par
// partie. Il faut Playwright (et son Chromium) sur la machine ; il n'est pas dans package.json, le jeu n'en a pas besoin.
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const arg = (nom, defaut) => {
  const i = process.argv.indexOf(`--${nom}`);
  return i < 0 ? defaut : process.argv[i + 1];
};
const missions = (process.argv[2]?.startsWith("--") ? undefined : process.argv[2] ?? "1,2,3,4,5")?.split(",") ?? ["1", "2", "3", "4", "5"];
const graine0 = Number(arg("premiere", 1)), graines = Number(arg("graines", 1)), profil = arg("profil", "habile");
const JOURS = Number(arg("jours", 1500)), EN_MEME_TEMPS = Number(arg("paralleles", 3));
const journal = process.argv.includes("--journal");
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

async function jouer(quoi, graine) {
  const page = await nav.newPage({ viewport: { width: 1000, height: 500 }, locale: "fr-FR" });
  const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  // rien ne sort de la machine : une partie de robot ne doit pas compter dans les statistiques des joueurs
  await page.route((u) => !u.href.startsWith(adresse), (x) => x.abort());
  await page.addInitScript({ path: "scripts/robot/horloge.js" });
  try {
    await page.goto(adresse);
    await page.waitForFunction(() => window.darkmoon?.map()?.ready && window.darkmoon.menu(), null, { polling: 200, timeout: 60000 });
    const libre = quoi.startsWith("libre:") ? Number(quoi.slice(6)) : null;
    await page.evaluate(([l, m, g]) => {
      window.horlogeRobot.semer(g);
      window.darkmoon.mission(l === null ? "campagne" : "libre", l === null ? m : 1, l ?? undefined);
    }, [libre, Number(quoi), graine]);
    await page.waitForTimeout(1500);
    await page.waitForFunction(() => window.darkmoon.map().ready, null, { polling: 200, timeout: 60000 });
    await page.evaluate(([l, m, g, pr]) => {
      window.horlogeRobot.prendreLaMain();
      window.horlogeRobot.mettreALHeure();
      window.horlogeRobot.semer(g);
      window.darkmoon.mission(l === null ? "campagne" : "libre", l === null ? m : 1, l ?? undefined);
      window.darkmoon.menu().fermer();
      window.horlogeRobot.sansDessin();
      window.robot.preparer(pr, g);
    }, [libre, Number(quoi), graine, profil]);
    const lignes = [];
    for (;;) {
      const r = await page.evaluate((max) => {
        const fin = window.robot.jour() + 30;
        for (let i = 0; i < 1500 && !window.robot.fini() && window.robot.jour() < Math.min(fin, max); i++) {
          window.horlogeRobot.avancer(100);
          window.robot.image();
        }
        return { fini: window.robot.fini() || window.robot.jour() >= max, jour: Math.round(window.robot.jour()), etat: window.robot.etat() };
      }, JOURS);
      lignes.push(`   — j${r.jour} ${r.etat}`);
      if (r.fini || (lignes.length > 8 && lignes.slice(-8).every((x) => x.startsWith(`   — j${r.jour} `)))) break;
    }
    const b = await page.evaluate(() => ({ bilan: window.robot.bilan(), journal: window.robot.journal() }));
    b.bilan.mission = quoi;
    if (erreurs.length) b.bilan.erreurs = [...new Set(erreurs)].slice(0, 3);
    if (journal) {
      const j = (l) => Number(/j(\d+)/.exec(l)?.[1] ?? 0);
      console.log([...b.journal, ...lignes].map((l, i) => ({ l, i })).sort((x, y) => j(x.l) - j(y.l) || x.i - y.i).map((x) => x.l).join("\n"));
    }
    console.log(`TABLEAU ${JSON.stringify(b.bilan)}`);
    return b.bilan;
  } finally {
    await page.close();
  }
}

const file = missions.flatMap((m) => Array.from({ length: graines }, (_, i) => [m, graine0 + i]));
const bilans = [];
await Promise.all(Array.from({ length: Math.min(EN_MEME_TEMPS, file.length) }, async () => {
  while (file.length) {
    const [m, g] = file.shift();
    try { bilans.push(await jouer(m, g)); } catch (e) { console.log(`ÉCHEC mission ${m}, graine ${g} : ${e.message}`); }
  }
}));
await nav.close();
serveur.close();
console.log("");
for (const m of missions) {
  const b = bilans.filter((x) => x.mission === m);
  const v = b.filter((x) => x.issue === "victoire");
  const causes = b.filter((x) => x.issue !== "victoire").map((x) => `${x.cause ?? "bloqué"} à « ${x.bloque} » (${x.objectif}/${x.objectifs}, j${x.jours})`);
  console.log(`Mission ${m} : ${v.length} victoires sur ${b.length}${v.length ? `, en ${Math.min(...v.map((x) => x.jours))} à ${Math.max(...v.map((x) => x.jours))} jours` : ""}${causes.length ? ` ; ${causes.join(" ; ")}` : ""}`);
}
