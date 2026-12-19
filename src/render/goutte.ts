// @ts-nocheck
/* Copie de claude/illustrations/src/goutte.js (fil illustrations, validée par Thomas : fondu « 8 », goutte d'encre). */
// Apparition « goutte d'encre » (Moon Crown) : une goutte bombée tombe, s'étale en tremblant un peu (tension de surface),
// fait loupe sur l'image et porte un reflet, puis sèche : la loupe retombe, il reste un léger bord d'encre plus foncé.
// Des gouttelettes tombent ensuite à gauche, en haut et en bas (jamais côté texte).
// goutte(canvas, image 420x420 RGBA, {graine, bord, fondu, encre:[r,g,b], liquide, auto}) -> draw(t ms)
export function goutte(cv, src, opt = {}) {
  const S = cv.width, ctx = cv.getContext('2d');
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = S;
  const tc = tmp.getContext('2d'); tc.drawImage(src, 0, 0, S, S);
  const base = tc.getImageData(0, 0, S, S), out = ctx.createImageData(S, S);
  let g = opt.graine ?? 11; const rnd = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const clamp = t => Math.min(Math.max(t, 0), 1);
  const ease = t => 1 - Math.pow(1 - clamp(t), 3);
  // étalement « liquide » : dépasse un peu puis revient (ressort amorti)
  const ressort = t => { t = clamp(t); return ease(t) * (1 + .045 * Math.sin(3 * Math.PI * t) * (1 - t)); };
  const BORD = opt.bord ?? 0.12, ENC = opt.encre ?? [42, 31, 22], LIQ = opt.liquide ?? 1, FONDU = opt.fondu ?? 6;
  const bosses = (n, amp) => Array.from({ length: n }, () => ({ k: 2 + Math.floor(rnd() * 7), p: rnd() * 6.28, a: amp * (.4 + rnd() * .6), w: 6 + rnd() * 6 }));
  const gouttes = [{ x: .5, y: .5, r: .39, t0: 0, d: 1300, h: bosses(3, .025).map(h => ({ ...h, k: 2 + (h.k % 4) })) }];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (.55 + rnd() * .9), e = .43 + rnd() * .04;
    gouttes.push({ x: .5 + Math.cos(a) * e, y: .5 + Math.sin(a) * e, r: .008 + rnd() * .014, t0: 600 + i * 180 + rnd() * 100, d: 260 + rnd() * 160, h: bosses(2, .05), encre: true });
  }
  for (const d of gouttes) if (d.encre) {
    let r = 0, gg = 0, b = 0, n = 0;
    const px = Math.floor(S * (.3 + rnd() * .4)), py = Math.floor(S * (.35 + rnd() * .4));
    for (let yy = py - 6; yy <= py + 6; yy++) for (let xx = px - 6; xx <= px + 6; xx++) { const k = (yy * S + xx) * 4; if (base.data[k + 3] > 40) { r += base.data[k]; gg += base.data[k + 1]; b += base.data[k + 2]; n++; } }
    const f = .55 + rnd() * .3;
    d.col = n ? [r / n * f, gg / n * f, b / n * f] : ENC;
  }
  const FIN = Math.max(...gouttes.map(d => d.t0 + d.d), 2400) + 50;
  const B = base.data, O = out.data;
  function draw(t) {
    const st = gouttes.filter(d => t > d.t0).map(d => {
      const u = (t - d.t0) / d.d;
      return { ...d, u, R: d.r * (d.encre ? ease(u) : ressort(u)) * S, cx: d.x * S, cy: d.y * S,
        trem: (1 - clamp(u)) * 0.9 };                       // le bord tremble pendant l'étalement
    });
    const M = st[0];
    // bombé : forte loupe pendant l'étalement, qui retombe en séchant
    const sec = M ? clamp((t - 1100) / 1300) : 1;
    const loupe = LIQ * (0.08 * (1 - sec) + 0.02);
    const reflet = LIQ * (0.3 * (1 - sec) + 0.07);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let m = 0, bord = 0, mi = 0, q = 0, col = ENC;
      for (const d of st) {
        const dx = x - d.cx, dy = y - d.cy, dist = Math.hypot(dx, dy);
        if (dist > d.R * 1.4 + 6) continue;
        const an = Math.atan2(dy, dx);
        let f = 1; for (const h of d.h) f += h.a * Math.sin(h.k * an + h.p + d.trem * Math.sin(h.w * t / 1000));
        const Re = d.R * f, v = (Re - dist) / (d.encre ? 3 : FONDU);
        if (v <= 0) continue;
        const c = Math.min(v, 1);
        if (d.encre) { if (c > mi) { mi = c; col = d.col; } continue; }
        if (c > m) { m = c; q = dist / Math.max(Re, 1); }
        if (d.u < 1 && v < 2) bord = Math.max(bord, (1 - Math.abs(v - 1)) * (1 - d.u));
      }
      const i = (y * S + x) * 4;
      if (!m && !mi) { O[i + 3] = 0; continue; }
      if (!m) { O[i] = col[0]; O[i + 1] = col[1]; O[i + 2] = col[2]; O[i + 3] = 225 * mi; continue; }
      // loupe : on lit l'image plus près du centre (bombé)
      let sx = x, sy = y;
      if (M) { const s = 1 - loupe * (1 - q * q); sx = M.cx + (x - M.cx) * s; sy = M.cy + (y - M.cy) * s; }
      const j = ((Math.round(sy) * S) + Math.round(sx)) * 4;
      // bord d'encre : plus foncé juste à l'intérieur du bord (le liquide s'y accumule, et y reste en séchant)
      const anneau = LIQ * Math.exp(-Math.pow((1 - q) / .07, 2)) * (0.2 * (1 - sec) + 0.1);
      // reflet : tache claire en haut à gauche (moins d'encre = le parchemin transparaît)
      let h = 0;
      if (M) { const hx = (x - (M.cx - M.R * .38)) / (M.R * .32), hy = (y - (M.cy - M.R * .42)) / (M.R * .2); h = reflet * Math.exp(-(hx * hx + hy * hy)); }
      const k = (1 - BORD * bord) * (1 - anneau);
      O[i] = B[j] * k; O[i + 1] = B[j + 1] * k; O[i + 2] = B[j + 2] * k;
      O[i + 3] = Math.min(255, (B[j + 3] + anneau * 160) * m * (1 - h));
    }
    ctx.putImageData(out, 0, 0);
    return t >= FIN;
  }
  if (opt.auto !== false) { const t0 = performance.now(); const f = n => { if (!draw(n - t0)) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  draw.fin = FIN;
  return draw;
}
