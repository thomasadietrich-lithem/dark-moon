// D187 (Thomas, 2026-12-26 : « J'ai de la collision et du crop entre les zones de texte et les illustrations sur mobile »).
// Ouvre les fenêtres illustrées (début de partie, événements aux textes les plus longs, conséquence, lune de sang) en
// français et en anglais, à 667×375, 844×390 et 915×412, et vérifie que le dessin de l'illustration est entier dans la
// feuille et ne touche aucun texte (8 px d'écart au moins). Usage : node illustrations.cjs [url] (serveur de la démo).
const { chromium } = require(process.env.PW || 'playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8765/index.html';
const TAILLES = [[667, 375], [844, 390], [915, 412]];
const ECART = 8, BORD = 6;
(async () => {
  const b = await chromium.launch(process.env.PWEXE ? { executablePath: process.env.PWEXE, args: ['--no-sandbox'] } : {});
  const defauts = []; let vus = 0;
  for (const langue of ['fr-FR', 'en-US']) for (const [w, h] of TAILLES) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: langue });
    await p.addInitScript(() => { localStorage.setItem('dm_stats', 'no'); });
    await p.goto(URL); await p.waitForTimeout(4000);
    const parties = [['campagne', 1], ['campagne', 3], ['campagne', 5], ['libre', 0], ['libre', 3], ['libre', 6]];
    for (const [mode, n] of parties) {
      await p.evaluate(([m, n]) => { darkmoon.menu().fermer(); darkmoon.mission(m, n, 7); }, [mode, n]); await p.waitForTimeout(2500);
      const cas = [{ nom: `${mode} ${n} début` }];
      const evts = await p.evaluate(() => {
        const S = darkmoon.scenarioComplet(), L = (e) => (e.tx || '').length + (e.t || '').length;
        const ev = [...(S.evenements || [])].filter((e) => e.o && e.o.length).sort((a, b) => L(b) - L(a)).slice(0, 2).map((e) => e.id);
        const ls = (S.lunes_sang || []).slice(0, 1).map((e) => e.id);
        return { ev, ls };
      });
      for (const id of evts.ev) cas.push({ nom: `${mode} ${n} événement ${id}`, id });
      for (const id of evts.ls) cas.push({ nom: `${mode} ${n} lune de sang ${id}`, id, lune: true });
      if (n === 1 || n === 0) cas.push({ nom: `${mode} ${n} conséquence`, csq: evts.ev[0] });
      for (const c of cas) {
        const r = await p.evaluate(async (c) => {
          const S = darkmoon.scenarioComplet(), ev = darkmoon.evenement();
          const trouve = (id) => (S.evenements || []).find((x) => x.id === id) || (S.lunes_sang || []).find((x) => x.id === id);
          if (c.id) ev.ouvrir(trouve(c.id), 'Événement', () => {});
          else if (c.csq) { const e = trouve(c.csq); ev.consequence(e, 0, (e.tx || '') + ' ' + (e.tx || ''), { effets: { c: -3, p: 2 }, stocks: { nourriture: 6, population: -1 } }, () => {}); }
          await new Promise((ok) => setTimeout(ok, 900));
          const L = document.querySelector('.evt.on .let') || document.querySelector('.evt .let');
          const cv = L && L.querySelector('.side canvas.grav, .side img');
          if (!L || !cv || !cv.getBoundingClientRect().width) return { rien: true };
          // le dessin réel : pixels opaques de l'illustration
          let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
          if (cv.tagName === 'CANVAS') {
            const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
            for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x / cv.width); x1 = Math.max(x1, (x + 1) / cv.width); y0 = Math.min(y0, y / cv.height); y1 = Math.max(y1, (y + 1) / cv.height); }
          } else { x0 = 0; y0 = 0; x1 = 1; y1 = 1; }
          const q = cv.getBoundingClientRect();
          const des = { l: q.left + x0 * q.width, t: q.top + y0 * q.height, r: q.left + x1 * q.width, b: q.top + y1 * q.height };
          const f = L.getBoundingClientRect();
          const textes = [...L.querySelectorAll('.main>.sur, .main>h1, .main>p, .main>.regles, .main>.leg, .main>.lst, .main>.pied, .main>*')].filter((e) => e.getBoundingClientRect().height > 0 && (e.textContent || '').trim());
          const touche = [];
          for (const e of textes) {
            // chaque ligne de texte, pas la boîte entière
            const rg = document.createRange(); rg.selectNodeContents(e);
            for (const z of rg.getClientRects()) {
              if (z.width < 2) continue;
              const ix = Math.min(des.r + 8, z.right) - Math.max(des.l - 8, z.left), iy = Math.min(des.b + 8, z.bottom) - Math.max(des.t - 8, z.top);
              if (ix > 0 && iy > 0) { touche.push(((e.textContent || '').trim().slice(0, 30))); break; }
            }
          }
          const coupe = des.l < f.left + 6 || des.t < f.top + 6 || des.r > f.right - 6 || des.b > f.bottom - 6;
          return { touche: [...new Set(touche)], coupe, des: [des.l, des.t, des.r, des.b].map(Math.round), feuille: [f.left, f.top, f.right, f.bottom].map(Math.round) };
        }, c);
        await p.evaluate(() => { const e = darkmoon.evenement(); e.fermer ? e.fermer() : null; document.querySelectorAll('.evt.on').forEach((x) => x.classList.remove('on')); });
        if (r.rien) continue;
        vus++;
        if (r.coupe || r.touche.length) {
          defauts.push(`${langue} ${w}×${h} ${c.nom} : ${r.coupe ? 'coupée ' + JSON.stringify(r.des) + ' feuille ' + JSON.stringify(r.feuille) + ' ' : ''}${r.touche.length ? 'touche « ' + r.touche.join(' », « ') + ' »' : ''}`);
          if (process.env.CAPTURES) await p.screenshot({ path: `${process.env.CAPTURES}/${langue}_${w}_${c.nom.replace(/\W+/g, '_')}.png` });
        }
      }
    }
    await p.close();
  }
  await b.close();
  console.log(`Illustrations vérifiées : ${vus} fenêtres, ${defauts.length} défauts`);
  for (const d of defauts) console.log('  ' + d);
  process.exit(defauts.length ? 1 : 0);
})();
