// Fabrique noms.json pour le tableau de bord : titres des missions, des événements (avec le texte de chaque choix) et
// des objectifs, lus dans le jeu lui-même (src/data/missions.ts). Ainsi la page montre « Le loup blanc » plutôt que
// « s01_loup ». Lancé par npm test et avant chaque mise en ligne :  node aws/telemetry/dashboard/noms.mjs
import { build } from "esbuild";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), "noms-"));
try {
  const out = join(tmp, "missions.mjs");
  await build({ entryPoints: [join(ici, "../../../src/data/missions.ts")], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "warning", loader: { ".json": "json" } });
  const { MISSIONS, LIBRE } = await import(pathToFileURL(out).href);
  const noms = { missions: {}, evenements: {}, objectifs: {} };
  for (const sc of [...MISSIONS, LIBRE]) {
    if (sc !== LIBRE) noms.missions[sc.mission] = sc.titre;
    // même id dans deux missions : « 2:id » donne la bonne fiche, « id » la première rencontrée
    const m = sc === LIBRE ? "libre" : String(sc.mission);
    for (const e of [...(sc.evenements ?? []), ...(sc.lunes_sang ?? [])]) {
      const n = { t: e.t, o: (e.o ?? []).map((o) => String(o[0] ?? "")) };
      noms.evenements[m + ":" + e.id] = n;
      noms.evenements[e.id] ??= n;
    }
    for (const o of sc.objectifs ?? []) {
      noms.objectifs[m + ":" + o.id] = o.texte;
      noms.objectifs[o.id] ??= o.texte;
    }
  }
  writeFileSync(join(ici, "noms.json"), JSON.stringify(noms));
  console.log("noms.json :", Object.keys(noms.missions).length, "missions,", Object.keys(noms.evenements).length, "événements,", Object.keys(noms.objectifs).length, "objectifs");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
