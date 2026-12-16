/**
 * Styles à essayer dans l'atelier (Thomas, 2026-12-16 : « implémente tous les designs de boutons que tu proposes via
 * un bouton dans l'atelier ») : 9 cadres de widgets (A = actuel) et 8 pictos de Peur (A = actuel).
 */
const W = (k: string) => `body.cadre-${k} .bdo .wid,body.cadre-${k} .res button,body.cadre-${k} .rad .fi.court,body.cadre-${k} .obj`;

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
  // v0.0.14 : autour du Cri, du crâne et de l'œil (Thomas, 2026-12-16)
  I: S('<path d="M2 5.5c2-1.6 3.6.4 5.4-.8S10.6 3 12 3.6M15.5 3.4c1.8-.6 3.4.4 6.5 2M2 9c1.6-1 2.8 0 3.8-.4M18.4 8.4c1.3-.2 2.4.1 3.6.9" opacity=".55"/><path d="M12 6.2c-2.9 0-4.4 2.3-4.4 5.4 0 2.6.8 4.4 1.5 6.1.7 1.8 1.6 3.5 2.9 3.5s2.2-1.7 2.9-3.5c.7-1.7 1.5-3.5 1.5-6.1 0-3.1-1.5-5.4-4.4-5.4z"/><ellipse cx="10.3" cy="11" rx="1" ry="1.5" fill="currentColor"/><ellipse cx="13.7" cy="11" rx="1" ry="1.5" fill="currentColor"/><ellipse cx="12" cy="16.2" rx="1.15" ry="2.1" fill="currentColor"/>'),
  J: S('<path d="M12 2.6c-3.3 0-5 2.6-5 6.2 0 3 .9 5.2 1.7 7.2.8 2.1 1.8 4.4 3.3 4.4s2.5-2.3 3.3-4.4c.8-2 1.7-4.2 1.7-7.2 0-3.6-1.7-6.2-5-6.2z"/><ellipse cx="10.1" cy="8.8" rx="1.1" ry="1.7" fill="currentColor"/><ellipse cx="13.9" cy="8.8" rx="1.1" ry="1.7" fill="currentColor"/><ellipse cx="12" cy="14.6" rx="1.2" ry="2.4" fill="currentColor"/><path d="M7.4 7.2C5 7.6 3.6 9.4 3.8 12.4l.4 5.4M5.2 10l-1-3.2M6.6 9.2l-.6-3.4"/><path d="M16.6 7.2c2.4.4 3.8 2.2 3.6 5.2l-.4 5.4M18.8 10l1-3.2M17.4 9.2l.6-3.4"/>'),
  K: S('<path d="M2 21.5L22 11M2 17.5L22 7" opacity=".6"/><path d="M5 18.8v-3.6M9 16.8v-3.8M13 14.8v-3.9M17 12.7V9" opacity=".45"/><path d="M8.2 4.2c-1.7 0-2.6 1.3-2.6 3.1 0 1.5.5 2.6.9 3.6.4 1 .9 2 1.7 2s1.3-1 1.7-2c.4-1 .9-2.1.9-3.6 0-1.8-.9-3.1-2.6-3.1z"/><ellipse cx="7.3" cy="7" rx=".55" ry=".9" fill="currentColor"/><ellipse cx="9.1" cy="7" rx=".55" ry=".9" fill="currentColor"/><ellipse cx="8.2" cy="10" rx=".6" ry="1.2" fill="currentColor"/><path d="M5.8 6.2c-1.3.4-1.6 2-1 3.6M10.6 6.2c1.3.4 1.6 2 1 3.6"/>'),
  L: S('<path d="M12 2.8c-4.4 0-7.6 3-7.6 7.2 0 2.5 1.1 4.2 2.6 5.3v2.9c0 .8.6 1.4 1.4 1.4h7.2c.8 0 1.4-.6 1.4-1.4v-2.9c1.5-1.1 2.6-2.8 2.6-5.3 0-4.2-3.2-7.2-7.6-7.2z"/><path d="M6.8 10.6c0-1.6 1.1-2.5 2.4-2.5s2.2 1 2.2 2.4-1.2 2-2.4 2-2.2-.4-2.2-1.9zM17.2 10.6c0-1.6-1.1-2.5-2.4-2.5s-2.2 1-2.2 2.4 1.2 2 2.4 2 2.2-.4 2.2-1.9z" fill="currentColor"/><path d="M12 13l-1.1 2.2h2.2z" fill="currentColor"/><path d="M9.6 19.6v2M12 19.6v2M14.4 19.6v2M8.4 21.6h7.2"/>'),
  M: S('<path d="M12 2.6c-4.2 0-7.2 2.9-7.2 6.9 0 2.2.8 3.8 2 5l.8 4.2c.4 1.9 2.2 3 4.4 3s4-1.1 4.4-3l.8-4.2c1.2-1.2 2-2.8 2-5 0-4-3-6.9-7.2-6.9z"/><ellipse cx="9.2" cy="9.4" rx="1.8" ry="2.3" fill="currentColor"/><ellipse cx="14.8" cy="9.4" rx="1.8" ry="2.3" fill="currentColor"/><path d="M12 12.2l-.9 1.8h1.8z" fill="currentColor"/><ellipse cx="12" cy="17.4" rx="1.9" ry="2.6" fill="currentColor"/><path d="M10.4 15.4v.8M13.6 15.4v.8"/>'),
  N: S('<path d="M15.5 2.6a9.6 9.6 0 1 0 6 16.6A8 8 0 0 1 15.5 2.6z" opacity=".55"/><path d="M11 6.4c-3.1 0-5.3 2.1-5.3 5.1 0 1.8.8 3 1.8 3.8v2c0 .6.4 1 1 1h5c.6 0 1-.4 1-1v-2c1-.8 1.8-2 1.8-3.8 0-3-2.2-5.1-5.3-5.1z"/><circle cx="9" cy="11.6" r="1.4" fill="currentColor"/><circle cx="13" cy="11.6" r="1.4" fill="currentColor"/><path d="M11 13.4l-.7 1.4h1.4z" fill="currentColor"/><path d="M9.6 18.3v-1.4M11 18.3v-1.4M12.4 18.3v-1.4"/>'),
  O: S('<path d="M1.8 12c3-4.6 6.6-6.8 10.2-6.8S19.2 7.4 22.2 12c-3 4.6-6.6 6.8-10.2 6.8S4.8 16.6 1.8 12z"/><circle cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="1" fill="currentColor"/><path d="M12 1.6v2.2M6.2 3.2l1.2 2M17.8 3.2l-1.2 2M2.6 6.4l1.8 1.4M21.4 6.4l-1.8 1.4" opacity=".75"/>'),
  P: S('<path d="M2 11c3-4.4 6.6-6.5 10-6.5s7 2.1 10 6.5c-3 4.4-6.6 6.5-10 6.5S5 15.4 2 11z"/><circle cx="12" cy="11" r="3.6"/><circle cx="12" cy="11" r="1.5" fill="currentColor"/><path d="M4.6 10.4l2.4.4-1.6 1.4M19.4 10.4l-2.4.4 1.6 1.4" opacity=".6"/><path d="M14.6 17.2c.6 1.4 1.6 2.6 1.6 3.6a1.6 1.6 0 0 1-3.2 0c0-1 .9-2.2 1.6-3.6z" fill="currentColor"/>'),
  Q: S('<circle cx="12" cy="12" r="9.6" opacity=".5"/><path d="M4.6 12c2.2-3.2 4.8-4.8 7.4-4.8s5.2 1.6 7.4 4.8c-2.2 3.2-4.8 4.8-7.4 4.8S6.8 15.2 4.6 12z"/><circle cx="12" cy="12" r="2.8"/><ellipse cx="12" cy="12" rx=".7" ry="2" fill="currentColor"/>'),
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
