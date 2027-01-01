/** D441, « La piste » : sur chaque région explorée, ce que les traces y disent, tant que le camp n'est pas trouvé. */
export interface TraceDessinee { x: number; y: number; texte: string; fraiche: boolean }

export function dessinerPiste(g: CanvasRenderingContext2D, l: TraceDessinee[]): void {
  g.save();
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "bold 15px Georgia, serif";
  for (const t of l) {
    const w = g.measureText(t.texte).width + 20;
    g.fillStyle = "rgba(14,12,24,.82)";
    g.strokeStyle = t.fraiche ? "rgba(255,214,120,.9)" : "rgba(160,150,175,.6)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(t.x - w / 2, t.y - 12, w, 24, 7);
    g.fill();
    g.stroke();
    g.fillStyle = t.fraiche ? "#ffd678" : "#cfc6da";
    g.fillText(t.texte, t.x, t.y + 0.5);
  }
  g.restore();
}
