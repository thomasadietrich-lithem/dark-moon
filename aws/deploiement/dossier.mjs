// Assemble le dossier « AWS » du PC de Thomas (même organisation que Cave Roller) :
//   TOUT_DEPLOYER.bat, LISEZ-MOI.txt, A_DEPLOYER\1_AWS\cloudformation.yaml, A_DEPLOYER\2_TableauDeBord\…, Outils\…
//   node aws/deploiement/dossier.mjs <dossier de sortie>
// Seuls les fichiers à mettre en ligne partent : jamais data.json ni tags.json d'exemple.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
// titres à jour des missions, événements et objectifs (noms.json, lu par la page)
await import("../telemetry/dashboard/noms.mjs");
const out = process.argv[2];
if (!out) throw new Error("Donner le dossier de sortie.");
rmSync(join(out, "A_DEPLOYER"), { recursive: true, force: true });
for (const d of ["A_DEPLOYER/1_AWS", "A_DEPLOYER/2_TableauDeBord", "Outils"]) mkdirSync(join(out, d), { recursive: true });
for (const f of ["TOUT_DEPLOYER.bat", "LISEZ-MOI.txt"]) cpSync(join(ici, f), join(out, f));
for (const f of ["acces.yaml", "commun.ps1", "TOUT_DEPLOYER.ps1", "INSTALLER_ACCES.ps1", "INSTALLER_ACCES.bat", "CHANGER_REGLAGES.ps1", "CHANGER_REGLAGES.bat"]) cpSync(join(ici, "Outils", f), join(out, "Outils", f));
cpSync(join(ici, "../telemetry/cloudformation.yaml"), join(out, "A_DEPLOYER/1_AWS/cloudformation.yaml"));
for (const f of ["index.html", "noms.json", "logo_studio.png", "logo_jeu.png"]) cpSync(join(ici, "../telemetry/dashboard", f), join(out, "A_DEPLOYER/2_TableauDeBord", f));
console.log("Dossier prêt :", out);
