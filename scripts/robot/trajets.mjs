// C576 (Thomas, 22/12 : « ils ont toujours une barque… là où il y a très clairement un pont », « 11/12e fois ») :
// contrôle des trajets, lancé par `npm run controle` et bloquant. Sur chaque mission et 6 parties libres, ~20 cases
// ouvertes autour de la citadelle, chaque paire reliée à pied : le trajet d'escouade ne doit jamais
// - rester sans chemin (la troupe attendait, ou traversait l'eau en ligne droite) ;
// - passer sur une case de terre sous la brume ;
// - passer sur l'eau hors d'un pont, ni se dessiner en barque sans la recherche « Barques » ;
// - s'écarter de plus de 4 px de l'axe d'un pont sur son tablier (chaque homme de la file est sur le trajet ou à terre).
export const PARTIES_TRAJETS = ["1", "2", "3", "4", "5", "L1", "L2", "L3", "L4", "L5", "L6"];

export async function controlerTrajets(nav, adresse) {
  const page = await nav.newPage({ viewport: { width: 1000, height: 500 }, locale: "fr-FR" });
  await page.route((u) => !u.href.startsWith(adresse), (x) => x.abort());
  const defauts = [];
  let paires = 0;
  try {
    await page.goto(adresse);
    await page.waitForFunction(() => window.darkmoon?.map()?.ready && window.darkmoon.menu(), null, { polling: 200, timeout: 60000 });
    for (const qui of PARTIES_TRAJETS) {
      await page.evaluate((q) => (q.startsWith("L") ? window.darkmoon.mission("libre", 1, Number(q.slice(1))) : window.darkmoon.mission("campagne", Number(q))), qui);
      await page.waitForFunction(() => window.darkmoon.map()?.ready, null, { polling: 200, timeout: 60000 });
      await page.waitForTimeout(1500);
      const r = await page.evaluate(() => {
        const m = window.darkmoon.map();
        const out = { paires: 0, fautes: [] };
        const file = [m.citadelle], vu = new Set(file);
        while (file.length && vu.size < 22) { const a = file.shift(); for (const v of m.voisinsAPied(a, false)) if (!vu.has(v) && !m.fermees.has(v)) { vu.add(v); file.push(v); } }
        for (const id of vu) m.setHidden(id, false);
        const vis = [...vu];
        const lie = (a, c) => { const s = new Set([a]), f = [a]; while (f.length) { const x = f.shift(); if (x === c) return true; for (const v of m.voisinsAPied(x)) if (!s.has(v) && !m.hidden.has(v) && !m.fermees.has(v)) { s.add(v); f.push(v); } } return false; };
        const dSeg = (x, y, P, Q) => { const vx = Q[0] - P[0], vy = Q[1] - P[1], l2 = vx * vx + vy * vy || 1; const u = Math.max(0, Math.min(1, ((x - P[0]) * vx + (y - P[1]) * vy) / l2)); return Math.hypot(P[0] + u * vx - x, P[1] + u * vy - y); };
        for (const a of vis) for (const b of vis) {
          if (b <= a || !lie(a, b)) continue;
          out.paires++;
          m.budgetChemin = 99;
          const fa = m.fiches[a], fb = m.fiches[b];
          const [x0, y0] = m.terreProche(fa.x, fa.y + 6, a), [x1, y1] = m.terreProche(fb.x, fb.y + 6, b);
          const ch = m.chemin(x0, y0, x1, y1, a, b, true);
          const faute = (quoi, x, y) => out.fautes.push({ a, b, quoi, x: Math.round(x), y: Math.round(y) });
          if (ch.pts.length <= 2 && Math.hypot(x1 - x0, y1 - y0) > 40) { faute("sans chemin", x0, y0); continue; }
          for (let u = 0; u <= 1; u += 0.01) {
            const [x, y] = m.pointSur(ch, u);
            const r = m.regionAt(x, y);
            const surPont = m.ponts.some(([px, py]) => (px - x) ** 2 + (py - y) ** 2 < 60 * 60);
            if (r !== null && r >= 0 && m.hidden.has(r) && !(surPont && m.caseDEau(r))) { faute("brume", x, y); break; }
            if (m.enBarque(x, y)) { faute("barque", x, y); break; }
            // l'hiver, un lac gelé se traverse à pied (C471) : l'axe du pont ne compte pas sur la glace
            const glace = m.gele && r !== null && r >= 0 && m.caseDEau(r);
            if (m.surEau(x, y) && surPont && !glace && Math.min(...m.axesPonts.map(([A, C, B]) => Math.min(dSeg(x, y, A, C), dSeg(x, y, C, B)))) > 4) { faute("hors de l'axe du pont", x, y); break; }
            if (m.surEau(x, y) && !m.gele && !m.ponts.some(([px, py]) => (px - x) ** 2 + (py - y) ** 2 < 22 * 22)) { faute("eau", x, y); break; }
          }
        }
        return out;
      });
      paires += r.paires;
      for (const f of r.fautes) defauts.push({ partie: qui, ...f });
    }
  } finally {
    await page.close();
  }
  return { paires, defauts };
}
