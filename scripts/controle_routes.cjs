// D303, D317, D318 (Thomas, 2026-12-30 : « Chaque nouvelle région… la route repart dans le brouillard et elle communique
// mal avec les précédentes régions ») : contrôle BLOQUANT des pistes que le jeu trace vers la citadelle. Sur chaque carte
// (Avalune et les îles de la campagne 2), on annexe et on bâtit les régions une à une, comme un joueur, et on vérifie :
//  1. chaque piste reste sur nos terres (ou sur un pont) ;
//  2. une piste déjà tracée ne change pas quand on bâtit ailleurs ;
//  3. chaque piste va jusqu'à la citadelle ;
//  4. aucun petit tronçon isolé (moins de 40 unités) au milieu d'une piste.
// Usage : node scripts/controle_routes.cjs [url du serveur de la démo] (npm run build, puis servir demo/).
const { chromium } = require(process.env.PW || 'playwright');
const ADRESSE = process.argv[2] || 'http://127.0.0.1:8765/index.html';
const ORIGINE = ADRESSE.split('/').slice(0, 3).join('/');
const CHAPITRES = (process.env.CHAPITRES || '1,5,6,7,8,9,10').split(',').map(Number);
const TRONCON = 40, ETAPES = 9;
(async () => {
  const b = await chromium.launch(process.env.PWEXE ? { executablePath: process.env.PWEXE, args: ['--no-sandbox'] } : {});
  const defauts = [];
  for (const ch of CHAPITRES) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    await p.addInitScript(() => { localStorage.setItem('dm_stats', 'no'); });
    await p.route((u) => !u.href.startsWith(ORIGINE), (r) => r.abort());
    await p.goto(ADRESSE); await p.waitForTimeout(4000);
    await p.evaluate((ch) => { try { darkmoon.menu().fermer(); } catch (e) {} darkmoon.mission('campagne', ch, 7); }, ch).catch(() => {});
    await p.waitForTimeout(8000);
    await p.evaluate(() => { try { darkmoon.menu().fermer(); } catch (e) {} darkmoon.horloge().enPause = true; darkmoon.camera().focus(640, 360, 1); });
    const vues = new Map();
    for (let e = 0; e < ETAPES; e++) {
      const id = await p.evaluate(() => {
        const d = darkmoon, m = d.map(), J = d.jeu(), V = d.voisinsJoueur();
        const nous = [...m.statuts].filter(([, s]) => s === 'possede').map(([i]) => i);
        const T = { nourriture: 'champs', peche: 'peche', bois: 'scierie', argile: 'briqueterie', pierre: 'carriere', fer: 'mine', elevage: 'elevage' };
        for (const o of nous) for (const v of V[o]) if (!nous.includes(v) && T[m.fiches[v].ressource] && !m.fermees.has(v) && !m.grises.has(v)) {
          m.statuts.set(v, 'possede'); m.setHidden(v, false); J.batiments.set(v, { id: T[m.fiches[v].ressource], niveau: 1 }); return v;
        }
        return -1;
      });
      if (id < 0) break;
      await p.waitForTimeout(2500);
      const r = await p.evaluate((TRONCON) => {
        const m = darkmoon.map(), c = m.fiches[m.citadelle], S = 4, GW = Math.ceil(1280 / S);
        const G = m.grilleBase(), lg = (t) => t.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - t[i - 1][0], q[1] - t[i - 1][1]) : 0), 0);
        const out = { brutes: {}, hors: [], loin: [], miettes: [] };
        for (const [k, pts] of m.pistesBrutes) {
          out.brutes[k] = pts.length + ':' + pts[0].map(Math.round) + ':' + pts[pts.length - 1].map(Math.round);
          const dehors = pts.find((q) => { const g = Math.round(q[1] / S) * GW + Math.round(q[0] / S), rid = G.rid[g]; return rid && !G.pont[g] && m.statuts.get(rid - 1) !== 'possede'; });
          if (dehors) out.hors.push(`${k} passe par la région ${G.rid[Math.round(dehors[1] / S) * GW + Math.round(dehors[0] / S)] - 1}`);
          const fin = pts[pts.length - 1];
          if (Math.hypot(fin[0] - c.x, fin[1] - c.y) > 14) out.loin.push(`${k} finit à ${Math.round(Math.hypot(fin[0] - c.x, fin[1] - c.y))} unités de la citadelle`);
          (m.pistes.get(k) || []).forEach((t, i) => { if (i > 0 && lg(t) < TRONCON) out.miettes.push(`${k} tronçon de ${Math.round(lg(t))} unités`); });
        }
        return out;
      }, TRONCON);
      for (const [k, v] of vues) if (r.brutes[k] && r.brutes[k] !== v) defauts.push(`chapitre ${ch} : la piste ${k} a changé quand on a bâti la région ${id}`);
      for (const [k, v] of Object.entries(r.brutes)) if (!vues.has(k)) vues.set(k, v);
      for (const x of [...r.hors, ...r.loin, ...r.miettes]) defauts.push(`chapitre ${ch}, après la région ${id} : ${x}`);
    }
    console.log(`chapitre ${ch} : ${vues.size} pistes vérifiées`);
    await p.close();
  }
  await b.close();
  const uniques = [...new Set(defauts)];
  if (uniques.length) { console.log(uniques.join('\n')); console.log(`ÉCHEC : ${uniques.length} défaut(s) de route`); process.exit(1); }
  console.log('Routes : tout est raccordé, sur nos terres, stable.');
})();
