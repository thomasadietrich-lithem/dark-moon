// D118 (Thomas, 2026-12-25 13 h 46 : « Faudrait cimenter le démarrage et fin de game ») : contrôle bloquant du cycle
// d'une partie. Une partie est jouée un peu, salie (recherches, bâtiment, morts, objectif, victoire, bilan caché),
// puis on en recommence une par chaque chemin : nouvelle partie, « Rejouer », reprise après rechargement. Rien de la
// partie d'avant ne doit rester : bouton « Revenir au bilan », écran de fin, recherches, bâtiments, morts, temps arrêté.
// Lancé par `npm run controle` (après le robot) ; sort avec le code 1 au premier écart.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

export async function controlerCycle(url) {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 915, height: 412 } });
  const erreurs = [];
  p.on("pageerror", (e) => erreurs.push(String(e)));
  await p.goto(url, { waitUntil: "networkidle" });
  await p.waitForTimeout(1500);
  const non = await p.$('[data-a="accordnon"]');
  if (non) { await non.click(); await p.waitForTimeout(400); }
  const etat = () => p.evaluate(() => {
    const d = window.darkmoon, j = d.jeu(), a = d.arbre(), m = d.map(), h = d.horloge(), me = d.menu();
    const bats = m.batiments instanceof Map ? [...m.batiments.keys()] : Object.keys(m.batiments ?? {});
    return {
      acquis: a ? [...a.acquis].sort().join(",") : "", enCours: a?.enCours?.id ?? null, file: a?.file?.length ?? 0,
      batiments: bats.length, morts: j.mortsMission, objectif: j.objectif, victoire: !!j.victoire, infini: !!j.infini,
      fin: !!me?.fin, boutonBilan: document.querySelectorAll(".bilanfin").length, jour: h.jour - j.debutPartie,
    };
  });
  const debut = async (n) => {
    await p.evaluate((x) => window.darkmoon.mission("campagne", x), n);
    await p.waitForTimeout(800);
    await p.evaluate(() => window.darkmoon.menu()?.fermer());
    return etat();
  };
  const salir = () => p.evaluate(() => {
    const d = window.darkmoon, j = d.jeu(), a = d.arbre();
    a?.acquis.add("champs2"); a?.acquis.add("armes1");
    j.mortsMission = 4; j.objectif = 2; j.victoire = true; j.infini = true;
    d.menu()?.ouvrirVictoire(d.horloge().jour, 3, {});
  });
  const ecarts = [];
  const comparer = (chemin, ref, e) => {
    for (const k of ["acquis", "enCours", "file", "batiments", "morts", "objectif", "victoire", "infini", "fin", "boutonBilan"]) {
      if (ref[k] !== e[k]) ecarts.push(`${chemin} : « ${k} » vaut ${JSON.stringify(e[k])} au lieu de ${JSON.stringify(ref[k])}`);
    }
  };
  const ref = await debut(1);
  // le temps avance dans une partie neuve
  const avance = async (chemin) => {
    await p.evaluate(() => window.darkmoon.menu()?.fermer());
    const j0 = (await etat()).jour; await p.waitForTimeout(2500); const j1 = (await etat()).jour;
    if (!(j1 > j0)) ecarts.push(`${chemin} : le temps ne passe pas (jour ${j0} puis ${j1})`);
  };
  // 1. victoire, « Voir la carte », menu, puis nouvelle partie
  await salir();
  await p.waitForTimeout(600);
  const voir = await p.$('[data-a="voircarte"]');
  if (voir) { await voir.click(); await p.waitForTimeout(300); } else ecarts.push("écran de fin : pas de bouton « Voir la carte »");
  if ((await etat()).boutonBilan !== 1) ecarts.push("carte d'une partie finie : le bouton « Revenir au bilan » manque");
  await p.evaluate(() => window.darkmoon.menu()?.ouvrir());
  await p.waitForTimeout(300);
  if ((await etat()).boutonBilan !== 0) ecarts.push("menu ouvert : le bouton « Revenir au bilan » reste affiché");
  comparer("nouvelle partie après une victoire", ref, await debut(1));
  await avance("nouvelle partie après une victoire");
  // 2. victoire puis « Rejouer »
  await salir();
  await p.waitForTimeout(600);
  const rej = await p.$('[data-a="rejouer"]');
  if (rej) { await rej.click(); await p.waitForTimeout(900); await p.evaluate(() => window.darkmoon.menu()?.fermer()); comparer("« Rejouer »", ref, await etat()); await avance("« Rejouer »"); }
  else ecarts.push("écran de fin : pas de bouton « Rejouer »");
  // 3. nouvelle partie, rechargement, reprise
  await debut(1);
  await p.waitForTimeout(1500);
  await p.reload({ waitUntil: "networkidle" });
  await p.waitForTimeout(1500);
  const cont = await p.$('[data-a="continuer"]');
  if (cont) { await cont.click(); await p.waitForTimeout(800); }
  const repris = await etat();
  comparer("reprise après rechargement", { ...ref, jour: repris.jour }, repris);
  await b.close();
  for (const e of new Set(erreurs)) ecarts.push(`le jeu a planté : ${e}`);
  return ecarts;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const ecarts = await controlerCycle(process.argv[2] ?? "http://127.0.0.1:8765/");
  console.log(`Cycle des parties : ${ecarts.length} écart(s)`);
  for (const e of ecarts) console.log(`- ${e}`);
  if (ecarts.length) process.exitCode = 1;
}
