// Écrit src/data/references.ts (« Top X % des parties de référence », D249) à partir de vraies parties du robot :
//   node scripts/build.mjs --robot && node scripts/robot/references.mjs --graines 5
// Chaque partie finie s'ajoute à dist/references.jsonl : une commande coupée reprend où elle en était. --ecrire : sans jouer.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const arg = (nom, defaut) => {
  const i = process.argv.indexOf(`--${nom}`);
  return i < 0 ? defaut : Number(process.argv[i + 1]);
};
const SORTIE = "dist/references.jsonl", RACINE = "dist/robot", JOURS = 1500;
// « honnete » joue comme « habile » partie pour partie : il compterait double
const PROFILS = ["debutant", "moyen", "habile"], CHAPITRES = 5, LIBRES = 4;
const lire = () => (existsSync(SORTIE) ? readFileSync(SORTIE, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);

async function jouer(nav, adresse, [quoi, g, p]) {
  const page = await nav.newPage({ viewport: { width: 915, height: 412 }, locale: "fr-FR" });
  // rien ne sort de la machine : une partie de robot ne doit pas compter dans les statistiques des joueurs
  await page.route((u) => !u.href.startsWith(adresse), (x) => x.abort());
  await page.addInitScript({ path: "scripts/robot/horloge.js" });
  try {
    await page.goto(adresse);
    await page.waitForFunction(() => window.darkmoon?.map()?.ready && window.darkmoon.menu(), null, { polling: 200, timeout: 60000 });
    const l = quoi.startsWith("libre:") ? Number(quoi.slice(6)) : null, a = [l, l === null ? Number(quoi) : 1, g, p];
    await page.evaluate(([l, m, g]) => {
      window.horlogeRobot.semer(g);
      window.darkmoon.mission(l === null ? "campagne" : "libre", m, l ?? undefined);
    }, a);
    await page.waitForTimeout(1500);
    await page.waitForFunction(() => window.darkmoon.map().ready, null, { polling: 200, timeout: 60000 });
    await page.evaluate(([l, m, g, p]) => {
      const H = window.horlogeRobot;
      H.prendreLaMain();
      H.mettreALHeure();
      H.semer(g);
      window.darkmoon.mission(l === null ? "campagne" : "libre", m, l ?? undefined);
      window.darkmoon.menu().fermer();
      H.sansDessin();
      window.robot.preparer(p, g);
    }, a);
    for (let avant = -1, bloque = 0; bloque <= 8;) {
      const r = await page.evaluate((max) => {
        const fin = window.robot.jour() + 30;
        for (let i = 0; i < 1500 && !window.robot.fini() && window.robot.jour() < Math.min(fin, max); i++) {
          window.horlogeRobot.avancer(100);
          window.robot.image();
        }
        return { fini: window.robot.fini() || window.robot.jour() >= max, jour: Math.round(window.robot.jour()) };
      }, JOURS);
      if (r.fini) break;
      bloque = r.jour === avant ? bloque + 1 : 0;
      avant = r.jour;
    }
    const o = await page.evaluate(() => ({ issue: window.robot.bilan().issue, note: window.darkmoon.jeu().note ?? null }));
    appendFileSync(SORTIE, `${JSON.stringify({ quoi, g, p, ...o })}\n`);
  } catch (e) {
    console.log(`ÉCHEC ${quoi}, graine ${g}, ${p} : ${e.message}`);
  } finally {
    await page.close();
  }
}

if (!process.argv.includes("--ecrire")) {
  const TYPES = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2" };
  const serveur = createServer(async (q, r) => {
    const chemin = normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).replace(/^(\.\.[\\/])+/, "");
    const f = chemin === "/" ? "index.html" : chemin;
    try {
      const d = await readFile(join(RACINE, f));
      r.writeHead(200, { "content-type": TYPES[extname(f)] ?? "application/octet-stream" });
      r.end(d);
    } catch {
      r.writeHead(404);
      r.end();
    }
  });
  await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
  const nav = await createRequire(import.meta.url)("playwright").chromium.launch();
  const faites = new Set(lire().map((o) => [o.quoi, o.g, o.p].join()));
  const file = [];
  for (let g = 1; g <= arg("graines", 5); g++)
    PROFILS.forEach((p, i) => {
      for (let m = 1; m <= CHAPITRES; m++) file.push([String(m), g, p]);
      for (let k = 0; k < LIBRES; k++) file.push([`libre:${1000 + ((g - 1) * PROFILS.length * LIBRES + i * LIBRES + k) * 37}`, 1, p]);
    });
  const reste = file.filter((f) => !faites.has(f.join()));
  await Promise.all(Array.from({ length: arg("paralleles", 3) }, async () => {
    while (reste.length) await jouer(nav, `http://127.0.0.1:${serveur.address().port}`, reste.shift());
  }));
  await nav.close();
  serveur.close();
}

const parCle = {};
for (const o of lire()) if (o.issue === "victoire" && o.note) (parCle[o.note.cle.replace(/^l\d+/, "l")] ??= []).push(o.note.score);
let texte = `/**
 * Références de « Top X % des parties de référence » (D249, Thomas, 2026-12-28) : 99 centiles des scores (src/core/score.ts)
 * de vraies victoires jouées par le robot, de débutant à habile, sur chaque chapitre, et sur les parties libres réunies.
 * Fichier écrit par \`node scripts/robot/references.mjs\`, jamais à la main ; à refaire si les règles changent beaucoup.
 */
export const REFERENCES: Record<string, number[]> = {
`;
for (const cle of Object.keys(parCle).sort()) {
  const l = parCle[cle].sort((a, b) => a - b);
  console.log(`${cle} : ${l.length} victoires, scores ${l[0]} à ${l.at(-1)}`);
  texte += `  // ${l.length} victoires\n  ${cle}: [${Array.from({ length: 99 }, (_, i) => l[Math.floor(((i + 1) * l.length) / 100)]).join(", ")}],\n`;
}
writeFileSync("src/data/references.ts", `${texte}};\n`);
