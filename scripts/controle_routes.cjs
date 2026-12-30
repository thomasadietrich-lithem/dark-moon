// D303, D317, D318 (Thomas, 2026-12-30 : « Chaque nouvelle région… la route repart dans le brouillard et elle communique
// mal avec les précédentes régions ») : contrôle BLOQUANT des pistes que le jeu trace vers la citadelle. Sur chaque carte
// (Avalune et les îles de la campagne 2), on annexe et on bâtit les régions une à une, comme un joueur, et on vérifie :
//  1. chaque piste reste sur nos terres (ou sur un pont) ;
//  2. une piste déjà tracée ne change pas quand on bâtit ailleurs ;
//  3. chaque piste va jusqu'à la citadelle ;
//  4. aucun petit tronçon isolé (moins de 40 unités) au milieu d'une piste ;
//  5. aucun bout sans issue : chaque tronçon dessiné part de sa case ou d'une route et finit sur une route ou à la citadelle ;
//  6. sur l'image rendue (zoom 3, de jour) : le trait du jeu a la même couleur et la même largeur que les routes peintes
//     (écart à la terre voisine mesuré en travers de la route ; tolérances ÉCART_COULEUR et ÉCART_LARGEUR).
// Usage : node scripts/controle_routes.cjs [url du serveur de la démo] (npm run build, puis servir demo/).
const { chromium } = require(process.env.PW || 'playwright');
const ADRESSE = process.argv[2] || 'http://127.0.0.1:8765/index.html';
const ORIGINE = ADRESSE.split('/').slice(0, 3).join('/');
const CHAPITRES = (process.env.CHAPITRES || '1,5,6,7,8,9,10').split(',').map(Number);
const TRONCON = 40, ETAPES = 9, ECART_COULEUR = 14, ECART_LARGEUR = 0.35;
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
          // région exacte du point (la grille de 4 unités se trompe d'une case le long des frontières)
          const dehors = pts.find((q) => { const g = Math.floor(q[1] / S) * GW + Math.floor(q[0] / S), r = m.regionAt(q[0], q[1]); return r !== null && !G.pont[g] && m.statuts.get(r) !== 'possede'; });
          if (dehors) out.hors.push(`${k} passe par la région ${m.regionAt(dehors[0], dehors[1])} (${dehors.map(Math.round)})`);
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
    // 5. bouts sans issue
    const sansIssue = await p.evaluate(() => {
      const m = darkmoon.map(), c = m.fiches[m.citadelle], R = m.grilleRoutes(), S = 4, GW = Math.ceil(1280 / S), out = [];
      const surRoute = (q) => { const gx = Math.round(q[0] / S), gy = Math.round(q[1] / S); for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) if (R[(gy + oy) * GW + gx + ox]) return true; return false; };
      for (const [k, v] of m.pistes) v.forEach((t, i) => {
        const id = Number(k.split('>')[0]), f = m.fiches[id], a = t[0], z = t[t.length - 1];
        const okA = i === 0 ? Math.hypot(a[0] - f.x, a[1] - f.y) < m.largeurCase() || surRoute(a) : surRoute(a);
        const okZ = surRoute(z) || Math.hypot(z[0] - c.x, z[1] - c.y) < 16;
        if (!okA || !okZ) out.push(`${k} tronçon ${i} sans issue (${okA ? '' : 'début '}${okZ ? '' : 'fin'})`);
      });
      return out;
    });
    for (const x of sansIssue) defauts.push(`chapitre ${ch} : ${x}`);
    // 6. couleur et largeur mesurées sur l'image rendue
    // fermer toute fenêtre ouverte (récit du chapitre, événement) avant de photographier la carte
    for (let k = 0; k < 6; k++) await p.evaluate(() => { try { darkmoon.menu().fermer(); } catch (e) {} for (const b of document.querySelectorAll('button')) if (/^(Commencer|Begin|Continuer|Continue|Fermer|Close|Compris|Understood|OK)$/i.test(b.textContent.trim()) && b.offsetParent) b.click(); }).then(() => p.waitForTimeout(400));
    await p.evaluate(() => { darkmoon.horloge().enPause = true; darkmoon.nuitEssai(0); const m = darkmoon.map(), c = m.fiches[m.citadelle]; darkmoon.camera().focus(c.x, c.y, 3, 0); });
    await p.waitForTimeout(2500);
    const png = (await p.screenshot()).toString('base64');
    const mesure = await p.evaluate(async (png) => {
      const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode();
      const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
      const D = g.getImageData(0, 0, cv.width, cv.height).data, cam = darkmoon.camera(), m = darkmoon.map();
      const E = (x, y) => [cam.rx + cam.rw / 2 + (x - cam.cx) * cam.k, cam.ry + cam.rh / 2 + (y - cam.cy) * cam.k];
      const px = (X, Y) => { X = Math.round(X); Y = Math.round(Y); if (X < 0 || Y < 0 || X >= cv.width || Y >= cv.height) return null; const o = (Y * cv.width + X) * 4; return [D[o], D[o + 1], D[o + 2]]; };
      // profil en travers : écart du centre à la terre (à ±6 unités) et largeur où l'écart dépasse la moitié
      // calque des pistes (2 px par unité) : on ne mesure le trait du jeu que là où il est vraiment dessiné, recentré sur lui
      const CQ = m.pistesCalque, CW = CQ ? CQ.width : 0, CA = CQ ? CQ.getContext('2d').getImageData(0, 0, CQ.width, CQ.height).data : null;
      const aCalque = (x, y) => { const X = Math.round(x * 2), Y = Math.round(y * 2); return CA && X >= 0 && Y >= 0 && X < CW && Y < CQ.height ? CA[(Y * CW + X) * 4 + 3] : 0; };
      const profil = (t0, duJeu) => {
        const res = [], t = t0.map((q) => [...q]);
        for (let i = 2; i < t.length - 2; i += 2) {
          const [ax, ay] = t[i - 1], [bx, by] = t[i + 1], L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L, ny = (bx - ax) / L;
          if (duJeu) {
            let best = 0, bd = 0; for (let d = -4; d <= 4; d += 0.5) { const a = aCalque(t[i][0] + nx * d, t[i][1] + ny * d); if (a > best) { best = a; bd = d; } }
            if (best < 100) continue;
            t[i] = [t[i][0] + nx * bd, t[i][1] + ny * bd];
            if (aCalque(t[i][0] + nx * 6, t[i][1] + ny * 6) > 10 || aCalque(t[i][0] - nx * 6, t[i][1] - ny * 6) > 10) continue;
          }
          if (m.hidden.has(m.regionAt(t[i][0], t[i][1]))) continue;
          // sous les houppiers, la piste est effacée (C188) : on ne mesure que la terre à découvert
          const A = m.canopeeA, sous = (x, y) => A && A[(Math.round(y) * 1280 + Math.round(x)) * 4 + 3] > 40;
          if (sous(t[i][0], t[i][1]) || sous(t[i][0] + nx * 6, t[i][1] + ny * 6) || sous(t[i][0] - nx * 6, t[i][1] - ny * 6)) continue;
          const [cx, cy] = E(t[i][0], t[i][1]), c0 = px(cx, cy), g1 = px(...E(t[i][0] + nx * 6, t[i][1] + ny * 6)), g2 = px(...E(t[i][0] - nx * 6, t[i][1] - ny * 6));
          if (!c0 || !g1 || !g2) continue;
          const terre = g1.map((v, j) => (v + g2[j]) / 2), ec = c0.map((v, j) => v - terre[j]);
          const fort = Math.hypot(...ec); if (fort < 8) continue;
          let w = 0; for (let d = -5; d <= 5; d += 0.25) { const q = px(...E(t[i][0] + nx * d, t[i][1] + ny * d)); if (q && Math.hypot(...q.map((v, j) => v - terre[j])) > fort / 2) w += 0.25; }
          res.push({ ec, w, at: [Math.round(cx), Math.round(cy)] });
        }
        return res;
      };
      const med = (a) => { a = [...a].sort((x, y) => x - y); return a.length ? a[a.length >> 1] : NaN; };
      const resume = (l) => ({ n: l.length, ec: [0, 1, 2].map((j) => Math.round(med(l.map((x) => x.ec[j])))), w: Math.round(med(l.map((x) => x.w)) * 100) / 100 });
      const nous = (q) => m.statuts.get(m.regionAt(q[0], q[1])) === 'possede';
      const jeu = resume([...m.pistes.values()].flat().flatMap((t) => profil(t, true)));
      const rc = darkmoon.routesCarte();
      const peint = rc.peintes ? resume(rc.routes.flatMap((t) => profil(t.filter(nous), false))) : null;
      window.__ech = { jeu: [...m.pistes.values()].flat().flatMap((t) => profil(t, true)).map((x) => x.at), peint: rc.peintes ? rc.routes.flatMap((t) => profil(t.filter(nous), false)).map((x) => x.at) : [] };
      return { jeu, peint };
    }, png);
    if (process.env.ECH) { require('fs').writeFileSync(`${process.env.ECH}_${ch}.png`, Buffer.from(png, 'base64')); require('fs').writeFileSync(`${process.env.ECH}_${ch}.json`, JSON.stringify(await p.evaluate(() => window.__ech))); }
    console.log(`chapitre ${ch} : trait du jeu ${JSON.stringify(mesure.jeu)}${mesure.peint ? ' ; routes peintes ' + JSON.stringify(mesure.peint) : ''}`);
    if (mesure.peint && mesure.jeu.n >= 6 && mesure.peint.n >= 6) {
      const dc = Math.max(...mesure.jeu.ec.map((v, j) => Math.abs(v - mesure.peint.ec[j])));
      if (dc > ECART_COULEUR) defauts.push(`chapitre ${ch} : couleur du trait du jeu ≠ routes peintes (écart ${dc})`);
      if (Math.abs(mesure.jeu.w - mesure.peint.w) > ECART_LARGEUR * mesure.peint.w) defauts.push(`chapitre ${ch} : largeur du trait du jeu ${mesure.jeu.w} ≠ routes peintes ${mesure.peint.w}`);
    }
    console.log(`chapitre ${ch} : ${vues.size} pistes vérifiées`);
    await p.close();
  }
  await b.close();
  const uniques = [...new Set(defauts)];
  if (uniques.length) { console.log(uniques.join('\n')); console.log(`ÉCHEC : ${uniques.length} défaut(s) de route`); process.exit(1); }
  console.log('Routes : tout est raccordé, sur nos terres, stable.');
})();
