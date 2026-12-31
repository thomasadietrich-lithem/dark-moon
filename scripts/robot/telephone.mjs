// D321 : les écrans d'une partie au format téléphone, à REGARDER avant de dire qu'un chapitre est prêt : départ, chaque fenêtre,
// roue d'une région infectée et ses choix, carte tous les 90 jours. Signale aussi les textes hors de l'écran.
// Après « node scripts/build.mjs --robot » : node scripts/robot/telephone.mjs . dist/telephone 6 8811 150
import { createRequire } from "node:module"; import { spawn } from "node:child_process"; import { mkdirSync } from "node:fs";
const { chromium, devices } = createRequire(import.meta.url)("playwright");
const [,, W, OUT, L, PORT = "8811", JMAX = "420", SANS = ""] = process.argv; mkdirSync(OUT, { recursive: true });
const ILES = { 6: "ardents_1", 7: "ardents_2", 8: "plaine_3", 9: "ardents_4", 10: "ardents_4", 11: "plaine_3", 12: "plaine_3" };
const srv = spawn("python3", ["-m", "http.server", PORT], { cwd: W + "/dist/robot", stdio: "ignore" }); await new Promise(r => setTimeout(r, 900));
const nav = await chromium.launch();
const debord = () => { const r = []; for (const e of document.querySelectorAll("body *")) { if (!e.offsetWidth || e.tagName === "CANVAS" || e.closest("svg")) continue; const s = getComputedStyle(e); if (s.visibility === "hidden" || +s.opacity < .1) continue; const b = e.getBoundingClientRect(); const t = (e.innerText || "").trim().slice(0, 50); if (!t) continue;
  if (e.children.length === 0 && (b.bottom > innerHeight + 2 || b.top < -2 || b.right > innerWidth + 2 || b.left < -2)) r.push("hors écran : " + t);
  else if (e.scrollHeight > e.clientHeight + 6 && /auto|scroll|hidden/.test(s.overflowY)) r.push(`déborde de ${e.scrollHeight - e.clientHeight} px : ` + t);
  if (e.children.length === 0 && parseFloat(s.fontSize) < 10) r.push(`texte de ${parseFloat(s.fontSize)} px : ` + t); } return [...new Set(r)].slice(0, 8); };
async function un(m) {
  const page = await nav.newPage({ ...devices["iPhone 13 landscape"], defaultBrowserType: undefined, deviceScaleFactor: 1, viewport: { width: 844, height: 390 }, locale: "fr-FR" });
  await page.route(u => !u.href.startsWith("http://127.0.0.1"), x => x.abort()); await page.addInitScript({ path: W + "/scripts/robot/horloge.js" }); await page.addInitScript(i => localStorage.setItem("dm_ile", i), ILES[m]);
  await page.goto(`http://127.0.0.1:${PORT}/index.html`); await page.waitForFunction(() => window.darkmoon?.map()?.ready && window.darkmoon.menu(), null, { polling: 200, timeout: 60000 });
  await page.evaluate(m => { horlogeRobot.semer(61); darkmoon.mission("campagne", m); }, m); await page.waitForTimeout(1500); await page.waitForFunction(() => darkmoon.map().ready, null, { polling: 200 });
  await page.evaluate(m => { const h = horlogeRobot; h.prendreLaMain(); h.mettreALHeure(); h.semer(61); darkmoon.mission("campagne", m); darkmoon.menu().fermer(); h.sansDessin(true); robot.preparer("moyen", 61); const f = robot.prises.evenement(), o = f.ouvrir.bind(f); f.ouvrir = (e, ...a) => { window.evq = e.id ?? e.t; o(e, ...a); }; }, m);
  let n = 0; const photo = async nom => { await page.evaluate(() => { const h = horlogeRobot; h.peindre(true); for (let i = 0; i < 4; i++) h.avancer(30); h.peindre(false); }); await page.waitForTimeout(250);
    const f = `c${m - 5}_${String(n++).padStart(2, "0")}_${nom}.png`; await page.screenshot({ path: `${OUT}/${f}` }); console.log(f, JSON.stringify(await page.evaluate(debord))); };
  await page.evaluate(() => { for (let i = 0; i < 30; i++) horlogeRobot.avancer(30); }); await photo("depart");
  let vus = [], roue = false, jalon = 60, morts = 0;
  for (let t = 0; t < 4000; t++) {
    const r = await page.evaluate(([vus, roue, jalon, morts]) => { const p = robot.prises; for (let i = 0; i < 400; i++) { horlogeRobot.avancer(100); const e = p.evenement(); if (e?.ouvert) { const c = window.evq; if (!vus.includes(c)) return { ev: c, j: robot.jour() }; } 
      const mal = p.jeu().maladie, inf = Object.keys(mal?.infectees ?? {}).map(Number).find(x => !p.map().hidden.has(x) && p.choixPour(x).some(c => /Soigner/.test(c.nom))); if (!roue && inf !== undefined && !e?.ouvert && robot.jour() > 2) return { inf, j: robot.jour() };
      robot.image(); { const J=p.jeu(); const jj=Math.floor(robot.jour()); if (window.__dj!==jj) { window.__dj=jj; (window.__tr??=[]).push([jj,Math.round(J.stocks.nourriture),Math.round(J.stocks.population),JSON.stringify(J.causesMorts)]); } const B=J.bataille.bandes.filter(b=>b.pv>0&&!b.gardien).map(b=>String(b.attaque??b.id)); window.__vb??=new Set(); const nv=B.filter(b=>!window.__vb.has(b)); if (nv.length) { nv.forEach(b=>window.__vb.add(b)); for (let q=0;q<8;q++) horlogeRobot.avancer(100); return { bande: nv.join(), j: robot.jour() }; } } const mm = (p.jeu().causesMorts?.maladie ?? 0) + (p.jeu().causesMorts?.region_tombee ?? 0); if (mm > morts) { for (let q = 0; q < 6; q++) horlogeRobot.avancer(100); return { mort: mm, j: robot.jour() }; } if (robot.fini()) return { fin: 1, j: robot.jour() }; if (robot.jour() > jalon) return { jalon: 1, j: robot.jour() }; } return { j: robot.jour() }; }, [vus, roue, jalon, morts]);
    if (r.ev) { vus.push(r.ev); if (!SANS) await photo(`j${Math.round(r.j)}_${r.ev}`); await page.evaluate(() => robot.image()); }
    else if (r.inf !== undefined) { roue = true; await photo(`j${Math.round(r.j)}_infection`); const ok = await page.evaluate(i => { const h = horlogeRobot, t = n => { for (let k = 0; k < n; k++) h.avancer(30); }; const c = darkmoon.cam(); for (let e = 0; e < 4; e++) { c.reset?.(); t(40); const q = robot.prises.centreEcran(i); darkmoon.tap(...c.toMap(q[0], q[1])); t(20); if (/Soigner|Brûler/.test(document.querySelector(".rad.on")?.innerText ?? "")) return e + 1; } return 0; }, r.inf); console.log("roue ouverte", ok); await photo("roue_infectee");
      const k = await page.evaluate(() => document.querySelectorAll(".rad .it").length); for (let i = 0; i < Math.min(k, 4); i++) { await page.evaluate(i => { document.querySelectorAll(".rad .it")[i]?.click(); for (let q = 0; q < 15; q++) horlogeRobot.avancer(30); }, i); await photo("roue_choix" + i); }
      await page.evaluate(() => { darkmoon.tap(5, 200); for (let i = 0; i < 10; i++) horlogeRobot.avancer(30); }); }
    else if (r.mort) { morts = r.mort; await photo(`j${Math.round(r.j)}_mort`); }
    else if (r.bande) { await photo(`j${Math.round(r.j)}_bande_${r.bande.replace(/\W/g,"")}`); }
    else if (r.jalon) { jalon += 90; await photo(`j${Math.round(r.j)}_carte`); }
    if (r.fin || r.j > +JMAX) { await page.evaluate(() => { for (let i = 0; i < 60; i++) horlogeRobot.avancer(100); }); await photo("fin"); console.log("TR", JSON.stringify(await page.evaluate(() => window.__tr))); break; }
  }
  await page.close();
}
const f = L.split(",").map(Number); await Promise.all([0].map(async () => { while (f.length) { const m = f.shift(); try { await un(m); } catch (e) { console.log(m, String(e).slice(0, 300)); } } })); await nav.close(); srv.kill(); process.exit(0);
