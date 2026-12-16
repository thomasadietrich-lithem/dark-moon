/**
 * Styles à essayer dans l'atelier (Thomas, 2026-12-16 : « implémente tous les designs de boutons que tu proposes via
 * un bouton dans l'atelier ») : 9 cadres de widgets (A = actuel) et 8 pictos de Peur (A = actuel).
 */
const W = (k: string) => `body.cadre-${k} .bdo .wid,body.cadre-${k} .res button`;

export const CADRES: Record<string, string> = {
  A: "",
  B: `${W("B")}{background:linear-gradient(#e9dcbc,#d6c49a)!important;color:#2c2218!important;border:2px solid #5b4528!important;border-radius:4px!important;box-shadow:inset 0 0 12px rgba(90,60,20,.45),0 2px 6px rgba(0,0,0,.5)!important}
      body.cadre-B .bdo .wid svg,body.cadre-B .tps button{color:#2c2218!important}`,
  C: `${W("C")}{background:linear-gradient(#3e3f46,#26272c)!important;border:2px solid #6c6e76!important;border-radius:3px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.15),0 2px 6px rgba(0,0,0,.6)!important}`,
  D: `${W("D")}{background:linear-gradient(#4a3220,#2e1f14)!important;border:3px solid #7a5634!important;border-radius:6px!important;box-shadow:inset 0 0 0 2px #2a1a0e,inset 0 0 10px rgba(0,0,0,.6),0 2px 6px rgba(0,0,0,.6)!important}`,
  E: `${W("E")}{background:rgba(10,8,18,.82)!important;border:1px solid rgba(200,170,110,.5)!important;border-radius:0!important;outline:2px solid rgba(201,168,106,.35);outline-offset:2px}`,
  F: `${W("F")}{background:none!important;border:0!important;box-shadow:none!important;filter:drop-shadow(0 1px 3px rgba(0,0,0,.95))}`,
  G: `${W("G")}{background:radial-gradient(circle at 30% 20%,rgba(80,50,110,.85),rgba(16,10,28,.9))!important;border:2px solid #2a2036!important;border-radius:10px!important;box-shadow:inset 0 0 0 1px rgba(200,160,255,.25),0 2px 8px rgba(0,0,0,.6)!important}`,
  H: `${W("H")}{background:linear-gradient(#6e6a64,#4d4a45)!important;border:1px solid #2c2a27!important;border-radius:2px!important;box-shadow:inset 0 2px 0 rgba(255,255,255,.18),inset 0 -3px 0 rgba(0,0,0,.25),0 2px 6px rgba(0,0,0,.6)!important}`,
  H2: `${W("H2")}{background:linear-gradient(rgba(110,106,100,.62),rgba(77,74,69,.62))!important;border:1px solid rgba(44,42,39,.8)!important;border-radius:2px!important;box-shadow:inset 0 2px 0 rgba(255,255,255,.16),inset 0 -3px 0 rgba(0,0,0,.2),0 2px 6px rgba(0,0,0,.5)!important;backdrop-filter:blur(2px)}`,
  I: `${W("I")}{background:rgba(18,20,34,.8)!important;border:1px solid rgba(220,226,240,.55)!important;border-radius:31px!important;box-shadow:0 0 12px rgba(200,210,255,.18)!important}`,
};

const S = (p: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
export const PEURS: Record<string, string> = {
  A: S('<path d="M12 2.2c-3.4 0-5.2 2.6-5.2 6.2 0 3.1.9 5.3 1.7 7.4.8 2.2 1.8 4.2 3.5 4.2s2.7-2 3.5-4.2c.8-2.1 1.7-4.3 1.7-7.4 0-3.6-1.8-6.2-5.2-6.2z"/><ellipse cx="9.8" cy="8.6" rx="1.1" ry="1.6" fill="currentColor"/><ellipse cx="14.2" cy="8.6" rx="1.1" ry="1.6" fill="currentColor"/><ellipse cx="12" cy="14.6" rx="1.3" ry="2.3" fill="currentColor"/><path d="M6.8 10.5c-1.6.6-2.6 2.4-2.4 5.2.1 1.6.5 3.3.9 5.6M17.2 10.5c1.6.6 2.6 2.4 2.4 5.2-.1 1.6-.5 3.3-.9 5.6"/>'),
  B: S('<path d="M2 4c3-2 5 1 8-1s5 1 7-1 4 0 5 1M2 7.5c2.5-1.5 4.5.5 6-.5M17 6.5c2 0 3.5.5 5 1.5" opacity=".6"/><path d="M12 6c-2.6 0-4 2-4 4.8 0 2.4.7 4.1 1.3 5.7.6 1.7 1.4 3.3 2.7 3.3s2.1-1.6 2.7-3.3c.6-1.6 1.3-3.3 1.3-5.7C16 8 14.6 6 12 6z"/><ellipse cx="10.4" cy="11" rx=".9" ry="1.3" fill="currentColor"/><ellipse cx="13.6" cy="11" rx=".9" ry="1.3" fill="currentColor"/><ellipse cx="12" cy="15.6" rx="1" ry="1.8" fill="currentColor"/><path d="M8 12.5c-1.3.6-2 2-1.8 4.2.1 1.4.4 2.8.8 4.8M16 12.5c1.3.6 2 2 1.8 4.2-.1 1.4-.4 2.8-.8 4.8"/>'),
  C: S('<path d="M15 3c-4 0-7 3-7 7 0 1.6-1.6 2.6-2.6 3.6l1.8.8-.6 2.2 1.4.4-.3 2.2c.4 1.2 2.4 1.4 4.3 1.1l.5 2.7"/><path d="M15 3c3 0 5.5 2.4 5.5 6 0 3-1.6 5-3 6.5V21"/><circle cx="11.8" cy="8.7" r="1" fill="currentColor"/><path d="M7.5 15.5c.8.3 1.6.2 2-.3"/>'),
  D: S('<path d="M2 12c3-5 7-7.5 10-7.5S19 7 22 12c-3 5-7 7.5-10 7.5S5 17 2 12z"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M5 5l1.2 2M12 2.5V5M19 5l-1.2 2M5 19l1.2-2M19 19l-1.2-2" opacity=".7"/>'),
  E: S('<path d="M12 2.8c-4.6 0-8 3.2-8 7.6 0 2.6 1.2 4.4 2.8 5.5V19c0 .9.7 1.6 1.6 1.6h7.2c.9 0 1.6-.7 1.6-1.6v-3.1c1.6-1.1 2.8-2.9 2.8-5.5 0-4.4-3.4-7.6-8-7.6z"/><circle cx="8.8" cy="11" r="2" fill="currentColor"/><circle cx="15.2" cy="11" r="2" fill="currentColor"/><path d="M12 13.5l-1 2.2h2zM10 20.6v-2.4M12 20.6v-2.4M14 20.6v-2.4"/>'),
  F: S('<circle cx="12" cy="9.5" r="6.2"/><path d="M5.2 21c.2-3.2 1.2-5.4 3.2-6.6M18.8 21c-.2-3.2-1.2-5.4-3.2-6.6"/><path d="M6.4 6.5v6.5M8.4 4.6v8M15.6 4.6v8M17.6 6.5v6.5"/><path d="M8.2 13c1-.6 2-.9 3.8-.9s2.8.3 3.8.9"/>'),
  G: S('<path d="M4.5 4.5c4.5-1.5 10.5-1.5 15 0 .5 6-1 12.5-7.5 15.5C5.5 17 4 10.5 4.5 4.5z"/><path d="M7.5 10.5c.8-1.1 2.2-1.3 3 0M13.5 10.5c.8-1.3 2.2-1.1 3 0"/><path d="M8.6 16.5c1.6-2 5.2-2 6.8 0"/><path d="M9 12.5v1.5M15 12.5v1.5" opacity=".7"/>'),
  H: S('<path d="M2 20.5h20M2 20.5l6-6h14" opacity=".6"/><path d="M11 6.5c-1.8 0-2.6 1.4-2.6 3.1 0 1.4.5 2.4.9 3.4.4 1 .9 1.9 1.7 1.9s1.3-.9 1.7-1.9c.4-1 .9-2 .9-3.4 0-1.7-.8-3.1-2.6-3.1z"/><ellipse cx="11" cy="11.6" rx=".6" ry="1.1" fill="currentColor"/><path d="M8.6 10.5c-.9.5-1.2 1.6-.9 3.2l.6 4.3M13.4 10.5c.9.5 1.2 1.6.9 3.2l-.6 4.3M9.5 15l-.6 5.5M12.5 15l.6 5.5"/><path d="M3 5c3-2 6 0 9-1.5S18 3 21 5" opacity=".55"/>'),
};

let feuille: HTMLStyleElement | null = null;
/** Applique un cadre de widgets (A à I) à toute la page. */
export function choisirCadre(k: string): void {
  if (!feuille) {
    feuille = document.createElement("style");
    feuille.textContent = Object.values(CADRES).join("\n");
    document.head.appendChild(feuille);
  }
  for (const c of Object.keys(CADRES)) document.body.classList.toggle(`cadre-${c}`, c === k);
}
