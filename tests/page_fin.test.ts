import { test } from "node:test";
import assert from "node:assert/strict";
import { CSS_PAGE_FIN, milieuHtml } from "../src/ui/page_fin";
import { jaugeFinHtml } from "../src/ui/statistiques";

/** D413 (Thomas, 2026-12-31) : rien ne disparaît de la page de fin, et la jauge ouvre « Vos choix ». */
test("page de fin : chiffres, jauge, succès et avis au milieu, jauge absente sans choix qui compte", () => {
  const jauge = jaugeFinHtml({ score: 70, marquants: [] } as unknown as Parameters<typeof jaugeFinHtml>[0]);
  assert.match(jauge, /data-st="chx"/);
  assert.match(jauge, /left:70%/);
  assert.equal(jaugeFinHtml(null), "");
  const m = milieuHtml("[chiffres]", jauge, "[succes]", "[avis]");
  for (const x of ["[chiffres]", jauge, "[succes]", "[avis]"]) assert.ok(m.includes(x));
  // le parchemin tient dans la scène de 844 × 390
  const [, l, h] = CSS_PAGE_FIN.match(/width:(\d+)px;height:(\d+)px/)!;
  assert.ok(Number(l) <= 844 && Number(h) <= 390);
});
