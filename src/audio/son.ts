/**
 * Sons de Dark Moon (paquet SONS & MUSIQUE v1, recette /mnt/project-files/son/jeu_v1/RECETTE.md, 2026-12-18).
 * Trois bus : ambiance, effets, musique, sous un compresseur léger. Les fichiers sont servis à côté de la page
 * (sons/<nom>.mp3) et chargés après le premier toucher, pour ne pas alourdir la page.
 * Réglages : son_general, son_musique, son_bruitages (0 à 10, Paramètres > Son) ; l'ambiance suit les bruitages.
 */

export type Effet =
  | "ui_clic" | "ui_ouvrir" | "ui_fermer" | "or_depense" | "chantier_lance" | "batiment_termine" | "chantier_annule" | "recherche_acquise"
  | "case_exploree" | "action_impossible" | "alerte" | "peur_monte" | "peur_descend" | "influence" | "victoire" | "evt_pleine_lune" | "evt_lune_de_sang" | "notification" | "revendication" | "ressource_trouvee" | "signature" | "mort_villageois" | "alarme" | "defaite" | "provocation" | "maladie_gagne";

type Ciel = "jour" | "nuit" | "lune";

const BOUCLES = ["amb_vent", "amb_grillons", "amb_lune", "peur_bourdon", "peur_foule", "boucle_combat", "boucle_combat_2", "boucle_marche"];
const PONCTUELS = ["ev_oiseau1", "ev_oiseau2", "ev_oiseau_nuit"];
/**
 * Musique en deux banques (Thomas, 2026-12-19 13 h 18) : calme par défaut, angoissante quand la Peur ou une faction
 * atteint 70 ; jamais de silence ; ordre au hasard, pas deux fois le même de suite.
 */
const BANQUES: Record<"calme" | "tension", string[]> = { calme: ["calme_v2_2"] /* Thomas, 2026-12-20 18 h 39 : Island of the Lost (OB-LIX) seul, en boucle */, tension: ["tension_3"] /* D63, Thomas, 2026-12-24 13 h 26 : Horror Piano (KonstantinPazuzuStudio) seul ; Dark Forest et Dark Heart retirés */ };
const MUSIQUES = [...BANQUES.calme, ...BANQUES.tension];
const EFFETS: Effet[] = ["ui_clic", "ui_ouvrir", "ui_fermer", "or_depense", "chantier_lance", "batiment_termine", "chantier_annule", "recherche_acquise", "case_exploree", "action_impossible", "alerte", "peur_monte", "peur_descend", "influence", "victoire", "evt_pleine_lune", "evt_lune_de_sang", "notification", "revendication", "ressource_trouvee", "signature", "mort_villageois", "alarme", "defaite", "provocation", "maladie_gagne"];

/** Hasard propre au son (affichage seulement, jamais la logique du jeu). */
let graine = 0x2f6b1d;
function alea(): number {
  graine = (graine * 1664525 + 1013904223) >>> 0;
  return graine / 4294967296;
}
const entre = (a: number, b: number) => a + alea() * (b - a);

function lireReglage(cle: string, def: number): number {
  try {
    if (localStorage.getItem("dm_" + cle + "_on") === "false") return 0; // case décochée (C115)
    const v = localStorage.getItem("dm_" + cle);
    return v === null ? def : Math.max(0, Math.min(10, Number(JSON.parse(v))));
  } catch {
    return def;
  }
}

const SECOURS = "https://thomasadietrich-lithem.github.io/dark-moon/sons/";
/**
 * D183 : les morceaux Pixabay (licence : pas de distribution à part) sont rangés brouillés en .dmz par
 * scripts/sons/emballer.mjs ; le jeu les remet en clair en mémoire avant de les jouer.
 */
const PAQUET = new Set(["calme_v2_2", "tension_3", "provocation"]);
const CLE_PAQUET = "MoonCrown-LTH-paquet-sons-2026";
function debrouiller(ab: ArrayBuffer): ArrayBuffer {
  const out = new Uint8Array(ab.slice(0));
  let s = 0x9e3779b9;
  for (let i = 0; i < out.length; i++) {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + CLE_PAQUET.charCodeAt(i % CLE_PAQUET.length)) >>> 0;
    out[i] ^= s & 0xff;
  }
  return out.buffer;
}

interface Boucle { src: AudioBufferSourceNode; g: GainNode }

export class Son {
  private ac: AudioContext | null = null;
  private maitre!: GainNode;
  private amb!: GainNode;
  private sfx!: GainNode;
  private mus!: GainNode;
  private tampons = new Map<string, AudioBuffer>();
  private boucles = new Map<string, Boucle>();
  private ciel: Ciel | null = null;
  private sang = false;
  private prochainCri = 0;
  private combat = false;
  private marche = false;
  private tension = false;
  // musique : les morceaux s'enchaînent en fondu de 3 s (le silence de 60 à 180 s est en suspens, 2026-12-19)
  private morceau: { nom: string; banque: "calme" | "tension"; src: AudioBufferSourceNode; g: GainNode; debut: number; offset: number; fondu: number } | null = null;
  // premier morceau dès que les sons sont chargés, sur le menu principal (Thomas, 2026-12-18 : sans à-coup au lancement)
  private prochainMorceau = 0;
  private dernierEffet = new Map<string, number>();

  constructor(private base = "sons/") {
    const demarrer = () => {
      this.demarrer();
      window.removeEventListener("pointerdown", demarrer, true);
      window.removeEventListener("keydown", demarrer, true);
    };
    window.addEventListener("pointerdown", demarrer, true);
    window.addEventListener("keydown", demarrer, true);
    document.addEventListener("visibilitychange", () => {
      if (!this.ac) return;
      if (document.hidden) void this.ac.suspend();
      else void this.ac.resume();
    });
  }

  private demarrer(): void {
    if (this.ac) return;
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return;
    const ac = new C();
    this.ac = ac;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.ratio.value = 3;
    comp.connect(ac.destination);
    this.maitre = ac.createGain();
    this.maitre.connect(comp);
    this.amb = ac.createGain();
    this.sfx = ac.createGain();
    this.mus = ac.createGain();
    for (const b of [this.amb, this.sfx, this.mus]) b.connect(this.maitre);
    this.reglerVolumes();
    // effets d'abord (courts), puis ambiances, puis musique ; les gros fichiers un par un et en priorité basse, pour
    // laisser passer les images de la carte sur un réseau lent (fil AUDIT DE PERFORMANCE, 2026-12-23)
    void this.charger([...EFFETS, ...PONCTUELS])
      .then(() => this.charger([BANQUES.calme[0]], true))
      .then(() => this.charger(BOUCLES, true))
      .then(() => this.charger(MUSIQUES, true));
  }

  /** Charge des sons ; `unParUn` : à la suite et en priorité basse (ambiances et musiques, de 0,1 à 9 Mo chacune). */
  private async charger(noms: string[], unParUn = false): Promise<void> {
    const ac = this.ac;
    if (!ac) return;
    const init = (unParUn ? { priority: "low" } : {}) as RequestInit;
    const un = async (n: string): Promise<void> => {
      if (this.tampons.has(n)) return;
      try {
        // à côté de la page (appli web), sinon depuis l'appli publiée (démo ouverte ailleurs)
        const ext = PAQUET.has(n) ? ".dmz" : ".mp3";
        let r = await fetch(this.base + n + ext, init).catch(() => null);
        if (!r?.ok) r = await fetch(SECOURS + n + ext, init).catch(() => null);
        if (!r?.ok) return;
        const brut = await r.arrayBuffer();
        const buf = await ac.decodeAudioData(PAQUET.has(n) ? debrouiller(brut) : brut);
        this.tampons.set(n, buf);
      } catch {
        /* son absent : le jeu continue en silence */
      }
    };
    if (unParUn) for (const n of noms) await un(n);
    else await Promise.all(noms.map(un));
  }

  /** Relit les curseurs de Paramètres > Son (0 à 10). Ambiance 70 %, effets 80 %, musique 30 % au cran 10 / 10 / 3. */
  reglerVolumes(): void {
    if (!this.ac) return;
    const t = this.ac.currentTime;
    const gen = lireReglage("son_general", 10) / 10;
    const bru = lireReglage("son_bruitages", 10) / 10;
    const mus = lireReglage("son_musique", 3) / 10;
    this.maitre.gain.setTargetAtTime(gen, t, 0.1);
    this.amb.gain.setTargetAtTime(0.7 * bru, t, 0.1);
    this.sfx.gain.setTargetAtTime(0.8 * bru, t, 0.1);
    // Thomas, 2026-12-20 18 h 18 : musique un peu plus basse en général (70 %, environ −3 dB), curseurs inchangés
    this.mus.gain.setTargetAtTime(0.7 * mus, t, 0.1);
  }

  /** Un effet d'un coup. Le même effet n'est pas rejoué plus de deux fois par seconde. */
  /** Heure du dernier effet qui n'est pas un son d'interface (le clic se tait s'il vient d'en sonner un). */
  dernierAutre = -1;
  /** Fil SONS (Thomas, 2026-12-20 18 h 19) : le clic n'écrase plus les autres sons. */
  autreRecent(): boolean {
    return !!this.ac && this.ac.currentTime - this.dernierAutre < 0.15;
  }
  jouer(n: Effet, gain = 1): void {
    const ac = this.ac;
    const b = this.tampons.get(n);
    if (!ac || !b) return;
    const t = ac.currentTime;
    if (t - (this.dernierEffet.get(n) ?? -1) < 0.45) return;
    this.dernierEffet.set(n, t);
    if (!n.startsWith("ui_")) this.dernierAutre = t;
    this.unCoup(b, this.sfx, gain);
  }

  private unCoup(b: AudioBuffer, bus: GainNode, gain: number, pan = 0): void {
    const ac = this.ac!;
    const s = ac.createBufferSource();
    s.buffer = b;
    const g = ac.createGain();
    g.gain.value = gain;
    s.connect(g);
    if (pan && ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      p.connect(bus);
    } else g.connect(bus);
    s.start();
  }

  /** Boucle de fond : se crée au premier besoin, puis on ne fait que régler son gain (fondu). */
  private boucle(n: string, cible: number, tau: number, bus = this.amb): Boucle | null {
    const ac = this.ac;
    if (!ac) return null;
    let l = this.boucles.get(n);
    if (!l) {
      if (cible <= 0.001) return null;
      const b = this.tampons.get(n);
      if (!b) return null;
      const src = ac.createBufferSource();
      src.buffer = b;
      src.loop = true;
      src.loopStart = 0.06;
      src.loopEnd = b.duration - 0.06;
      const g = ac.createGain();
      g.gain.value = 0;
      src.connect(g);
      g.connect(bus);
      src.start(0, alea() * Math.max(0, b.duration - 1));
      l = { src, g };
      this.boucles.set(n, l);
    }
    l.g.gain.setTargetAtTime(cible, ac.currentTime, tau);
    return l;
  }

  /**
   * À chaque image : ciel (jour, nuit, pleine lune ou lune de sang), Peur 0 à 100, combat à l'écran, escouade en marche.
   * `calme` : faux quand le jeu est en pause ou qu'un menu couvre la carte (l'ambiance baisse, la musique continue).
   */
  maj(o: { nuit: number; pleineLune: boolean; sang: boolean; peur: number; combat: boolean; /** Nombre de combats en cours (2 et plus : boucle_combat_2). */ combats?: number; marche: boolean; actif: boolean; menu?: boolean; influence?: number; menaceSang?: boolean }): void {
    const ac = this.ac;
    if (!ac) return;
    const t = ac.currentTime;
    const ciel: Ciel = o.pleineLune || o.sang ? "lune" : o.nuit > 0.5 ? "nuit" : "jour";
    const k = o.actif ? 1 : 0.35;
    // lune de sang : son propre (cœur et bourdon) à la place des corbeaux de la pleine lune (SONS, 2026-12-18)
    const evtLune: Effet = o.sang ? "evt_lune_de_sang" : "evt_pleine_lune";
    if (ciel !== this.ciel || o.sang !== this.sang) {
      this.ciel = ciel;
      this.sang = o.sang;
      this.prochainCri = t + entre(4, 10);
      if (ciel === "lune") this.jouer(evtLune, 0.5);
    }
    // ambiances (fondu 2 à 3 s)
    const vent = (ciel === "jour" ? 0.5 : ciel === "nuit" ? 0.5 : 0.6) * k;
    this.boucle("amb_vent", vent, 1);
    this.boucle("amb_grillons", (ciel === "nuit" ? 1.8 : 0) * k, 1);
    this.boucle("amb_lune", (ciel === "lune" ? 1 : 0) * k, 1);
    if (o.actif && t >= this.prochainCri) {
      if (ciel === "jour") {
        const b = this.tampons.get(alea() < 0.5 ? "ev_oiseau1" : "ev_oiseau2");
        if (b) this.unCoup(b, this.amb, 0.15, entre(-0.6, 0.6));
        this.prochainCri = t + entre(25, 45);
      } else if (ciel === "nuit") {
        const b = this.tampons.get("ev_oiseau_nuit");
        if (b) this.unCoup(b, this.amb, 0.35, entre(-0.6, 0.6));
        this.prochainCri = t + entre(10, 22);
      } else {
        // C204 (Thomas, 2026-12-19 10 h 39) : un seul cri de corbeaux par pleine lune (joué à son début), plus de répétition
        this.prochainCri = Infinity;
      }
    }
    // couche de Peur
    const v = Math.max(0, Math.min(100, o.peur));
    this.boucle("peur_bourdon", Math.pow(Math.max(0, v - 15) / 85, 1.4) * 0.8 * k, 0.5);
    this.boucle("peur_foule", (v < 70 ? 0 : ((v - 70) / 30) * 0.7) * k, 0.6);
    // combat et marche (bus effets)
    if (o.combat !== this.combat) this.combat = o.combat;
    // fil SONS (Thomas, 2026-12-19 14 h 17) : E pour un combat, F pour deux ou plus, fondu croisé d'environ 1 s
    const deux = (o.combats ?? (o.combat ? 1 : 0)) >= 2;
    this.boucle("boucle_combat", o.combat && o.actif && !deux ? 0.9 : 0, o.combat ? 0.33 : 0.66, this.sfx);
    this.boucle("boucle_combat_2", o.combat && o.actif && deux ? 0.9 : 0, o.combat ? 0.33 : 0.66, this.sfx);
    if (o.marche !== this.marche) this.marche = o.marche;
    this.boucle("boucle_marche", o.marche && o.actif ? 0.25 : 0, 0.5, this.sfx);
    // musique par moments
    // sur le menu principal, rien ne coupe la musique ; elle continue telle quelle quand la partie démarre
    // banque angoissante : Peur ≥ 70 ou une faction à 70 % ou plus (la lune et les combats ne jouent plus)
    this.tension = !o.menu && (v >= 70 || (o.influence ?? 0) >= 70 || !!o.menaceSang);
    this.musique(t);
  }

  /** C384 (Thomas, 2026-12-20 18 h 17) : fin de partie : la musique s'efface en douceur (~4 s) et reste coupée. */
  muette = false;
  private musique(t: number): void {
    if (this.muette) {
      this.morceau?.g.gain.setTargetAtTime(0, t, 1.3);
      return;
    }
    const voulu: "calme" | "tension" = this.tension ? "tension" : "calme";
    const m = this.morceau;
    if (m) {
      const reste = (m.src.buffer?.duration ?? 0) - (m.offset + (t - m.debut));
      if (m.banque !== voulu) this.enchainer(m, voulu, 1.6, t);          // bascule : fondu croisé d'environ 5 s
      else if (reste < 3) this.enchainer(m, voulu, 0.9, t);              // morceau suivant : fondu d'environ 3 s
      else m.g.gain.setTargetAtTime(1, t, m.fondu);
      return;
    }
    if (t < this.prochainMorceau) return;
    this.enchainer(null, voulu, 1, t);
  }

  /** Efface le morceau en cours (s'il y en a un) et lance un morceau de la banque, tiré au hasard. */
  private enchainer(m: Son["morceau"], banque: "calme" | "tension", fondu: number, t: number): void {
    const dispo = BANQUES[banque].filter((n) => this.tampons.has(n));
    if (!dispo.length) return;
    const choix = dispo.length > 1 ? dispo.filter((n) => n !== m?.nom && n !== this.dernierMorceau) : dispo;
    const nom = (choix.length ? choix : dispo)[Math.floor(Math.random() * (choix.length ? choix : dispo).length)];
    if (m) {
      m.src.onended = null;
      m.g.gain.setTargetAtTime(0, t, fondu);
      try { m.src.stop(t + fondu * 4); } catch { /* déjà arrêté */ }
    }
    this.dernierMorceau = nom;
    this.lancerMorceau(nom, banque, 0, fondu, t);
  }

  private dernierMorceau = "";

  private lancerMorceau(nom: string, banque: "calme" | "tension", offset: number, fondu: number, t: number): void {
    const ac = this.ac!;
    const b = this.tampons.get(nom);
    if (!b) return;
    const src = ac.createBufferSource();
    src.buffer = b;
    const g = ac.createGain();
    g.gain.value = 0;
    src.connect(g);
    g.connect(this.mus);
    src.start(0, Math.min(offset, b.duration - 0.1));
    const m = { nom, banque, src, g, debut: t, offset, fondu };
    this.morceau = m;
    src.onended = () => {
      if (this.morceau === m) {
        this.morceau = null;
        this.prochainMorceau = this.ac?.currentTime ?? 0;
      }
    };
  }
}
