/**
 * D446 (Thomas, 1/1/2027 : « J'ai encore des collisions de troupes ennemies ») : où se tiennent deux bandes dans une même
 * région quand l'une ne fait que passer (un raid qui sort de son camp ou y rentre) : elle du côté de sa route, l'autre à
 * l'opposé. Si l'eau ou le bord gêne, on tourne autour du centre jusqu'à trouver deux places sûres.
 */
export type Place = [number, number];
const TOURS = [0, 25, -25, 50, -50, 75, -75, 100, -100, 130, -130, 160, -160];
/** Écart voulu entre les deux étendards ; le vertical compte un peu plus, les hommes sont devant leur étendard. */
const ECART = 50;

export function placesDeuxBandes(centre: Place, vers: Place, libre: (x: number, y: number) => boolean): { passe: Place; reste: Place } {
  const base = Math.atan2(vers[1] - centre[1], vers[0] - centre[0]);
  let mieux: { passe: Place; reste: Place } | null = null, note = -1;
  for (const da of TOURS) for (const r of [1, 0.8]) {
    const a = base + (da * Math.PI) / 180, cx = Math.cos(a), cy = Math.sin(a) * 0.9;
    const passe: Place = [centre[0] + cx * 34 * r, centre[1] - 8 + cy * 34 * r], reste: Place = [centre[0] - cx * 24 * r, centre[1] - 8 - cy * 24 * r];
    const pieds = (p: Place) => [[0, 2], [-13, 8], [13, 8], [-13, 20], [13, 20]].filter(([x, y]) => libre(p[0] + x, p[1] + y)).length;
    const n = pieds(passe) + pieds(reste) - Math.abs(da) / 400 + (Math.hypot(passe[0] - reste[0], passe[1] - reste[1]) >= ECART ? 0.3 : 0);
    if (n > note) { note = n; mieux = { passe, reste }; }
  }
  return mieux!;
}

/**
 * D446 (contrôle 0.0.476, chapitre 5) : trois bandes ou plus dans une même région (l'une reste après un combat, les autres
 * repartent) : en cercle, assez loin les unes des autres, chacune si possible du côté où elle part. `vers` : où va chaque
 * bande (absent = elle reste).
 */
export function placesPlusieurs(centre: Place, vers: (Place | undefined)[], libre: (x: number, y: number) => boolean): Place[] {
  const n = vers.length, but = vers.map((v) => (v ? Math.atan2(v[1] - centre[1], v[0] - centre[0]) : undefined));
  let mieux: Place[] = [], note = -Infinity;
  for (const r of [44, 36, 28]) for (let k = 0; k < 24; k++) {
    const places = Array.from({ length: n }, (_, i): Place => {
      const a = (k * Math.PI) / 12 + (i * Math.PI * 2) / n;
      return [centre[0] + Math.cos(a) * r, centre[1] - 8 + Math.sin(a) * r * 0.9];
    });
    const pieds = places.reduce((s, p) => s + [[0, 2], [-13, 8], [13, 8], [-13, 20], [13, 20]].filter(([x, y]) => libre(p[0] + x, p[1] + y)).length, 0);
    let pres = Infinity;
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) pres = Math.min(pres, Math.hypot(places[i][0] - places[j][0], (places[i][1] - places[j][1]) * 1.2));
    const cote = but.reduce<number>((s, b, i) => s + (b === undefined ? 0 : Math.cos(Math.atan2(places[i][1] - centre[1] + 8, places[i][0] - centre[0]) - b)), 0);
    const v = pieds + Math.min(pres, ECART) / 5 + cote * 0.5;
    if (v > note) { note = v; mieux = places; }
  }
  return mieux;
}
