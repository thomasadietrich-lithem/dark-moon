/** Cellules de rive (4 px chacune) qu'une troupe peut franchir pour quitter ou atteindre sa place. */
const RIVE = 4;

/**
 * D444 : une escouade arrêtée l'hiver sur un lac gelé s'y tient au bord ; au dégel, sa place est entourée de cellules d'eau.
 * La recherche ne trouvait aucun chemin : l'escouade restait plantée toute la marche, puis sautait par-dessus l'eau à l'arrivée.
 * On ouvre les deux ou trois cellules qui la séparent de la terre la plus proche, jamais plus : un lac ne se traverse pas.
 */
export function relierRive(ok: Uint8Array, largeur: number, m: number): void {
  ok[m] = ok[m] || 1;
  const x0 = m % largeur, y0 = Math.floor(m / largeur), hauteur = ok.length / largeur;
  let bx = 0, by = 0, bd = Infinity;
  for (let dy = -RIVE; dy <= RIVE; dy++) for (let dx = -RIVE; dx <= RIVE; dx++) {
    const x = x0 + dx, y = y0 + dy, d = dx * dx + dy * dy;
    if (!d || d >= bd || d > RIVE * RIVE || x < 0 || y < 0 || x >= largeur || y >= hauteur || !ok[y * largeur + x]) continue;
    bx = dx; by = dy; bd = d;
  }
  // une voisine directe est déjà ouverte, ou aucune terre tout près
  if (bd <= 2 || bd === Infinity) return;
  const n = Math.max(Math.abs(bx), Math.abs(by));
  for (let i = 1; i < n; i++) {
    const k = (y0 + Math.round((by * i) / n)) * largeur + x0 + Math.round((bx * i) / n);
    ok[k] = ok[k] || 4;
  }
}
