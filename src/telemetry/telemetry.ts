/**
 * STATISTIQUES DE JEU (Thomas, 2026-12-20 : suivre l'usage des quelques amis à qui il donne le jeu, puis, une fois sur
 * Google Play, les fondations du suivi du jeu). Repris de Cave Roller (même logique de numéro tiré au hasard et de
 * code joueur), avec un envoi qui passe par CloudFront (voir `aws/telemetry/`).
 *
 * Le jeu range de petits événements (« partie perdue, la Peur a gagné, mission 2 ») dans une file gardée sur
 * l'appareil, puis les envoie par lots. Le même code sert au navigateur et à la future appli (Capacitor).
 *
 * Rien de personnel : un numéro tiré au hasard pour l'appareil, un autre pour la partie ; pas de nom, pas d'adresse.
 * Rien ne part sans l'accord du joueur (question au premier lancement, puis Paramètres > Jeu), sauf un bug ou un
 * avis qu'il écrit et envoie lui-même. Sans réseau, les
 * événements attendent (500 au plus) ; un envoi raté ne gêne jamais la partie.
 *
 * Ce module n'est importé que par l'interface (`main.ts`, `ui/`) : la logique du jeu ne le connaît pas. Il ne lit
 * rien en retour ; seuls les repères de comparaison sont lus, à part, par `reperes.ts`.
 */
import { TELEMETRY } from "../data/telemetry";

export type Consent = "yes" | "no" | "unset";

export interface TelemetryEvent {
  /** Nom de l'événement : session, partie_debut, partie_fin, releve, evenement, age, objectif, bug, avis. */
  e: string;
  /** Moment (millisecondes depuis 1970, heure de l'appareil). */
  t: number;
  /** Partie (numéro au hasard, changé à chaque nouvelle partie). */
  run: string;
  /** Le reste : mission, cause, jour, Peur… (nombres et textes courts seulement). */
  [key: string]: string | number | boolean;
}

/** Ce qui ne change pas pendant une session : envoyé avec chaque lot. */
export interface TelemetryContext {
  device: string;
  version: string;
  /** web, android, ios. */
  platform: string;
  /** Version publique, ou démo avec l'atelier (ses parties sont marquées « essai »). */
  build: "demo" | "public";
  lang: string;
}

const KEYS = { consent: "dm_stats", device: "dm_stats_appareil", queue: "dm_stats_file", run: "dm_stats_partie", temps: "dm_stats_temps", messages: "dm_stats_messages", texte: "dm_stats_texte" };

/** Version du texte d'accord. 2 (Thomas, 2026-12-23) : les chiffres servent aussi à situer le joueur parmi les autres. */
const TEXTE_ACCORD = "2";

/** Messages écrits par le joueur (bug, avis) : un texte plus long est gardé sous ce nom seulement. */
export const TEXTE_MAX = 1000;

/** Un numéro au hasard tiré par le navigateur (hors partie : n'utilise pas le hasard à graine du jeu). */
export function randomId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  const b = new Uint8Array(16);
  c?.getRandomValues?.(b);
  if (!c?.getRandomValues) for (let i = 0; i < 16; i++) b[i] = (Date.now() / (i + 1) + performance.now() * 997 * (i + 3)) & 255;
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/**
 * Code joueur : cinq signes tirés du numéro d'appareil, toujours les mêmes pour un appareil. Affiché dans les
 * Paramètres ; un ami le donne à Thomas, qui pose son prénom dessus dans le tableau de bord. Sans 0, O, 1 ni I.
 * Le même calcul est recopié dans `aws/telemetry/cloudformation.yaml` (fonction « mooncrown-stats-bilan »).
 */
export function playerCode(device: string): string {
  const signs = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let h = 0x811c9dc5;
  for (let i = 0; i < device.length; i++) h = Math.imul(h ^ device.charCodeAt(i), 0x01000193) >>> 0;
  let out = "";
  for (let i = 0; i < 5; i++) {
    out += signs[h & 31];
    h >>>= 5;
  }
  return out;
}

/** Garde seulement des valeurs simples et courtes (jamais un objet entier du jeu). */
export function clean(fields: Record<string, unknown>): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (!/^[A-Za-z_][A-Za-z0-9_]{0,23}$/.test(k)) continue; // audit 23/12 : ms95, lent50, dessin95
    if (typeof v === "number" && Number.isFinite(v)) out[k] = Math.round(v * 100) / 100;
    else if (typeof v === "boolean") out[k] = v;
    else if (typeof v === "string") out[k] = v.slice(0, k === "texte" ? TEXTE_MAX : 80);
  }
  return out;
}

interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem?(k: string): void;
}

export type Poster = (url: string, body: string) => Promise<boolean>;

export class Telemetry {
  private queue: TelemetryEvent[] = [];
  /** Bugs et avis : envoyés parce que le joueur a touché « Envoyer », même sans accord pour les statistiques. */
  private messages: TelemetryEvent[] = [];
  private sending = false;
  /** Numéro de la partie en cours, gardé sur l'appareil : une partie reprise garde le même numéro. */
  private run = "";
  private timer: ReturnType<typeof setInterval> | null = null;
  /** Marque d'essai de la partie en cours (atelier, scénario d'essai) : écartée du tableau de bord. */
  private essai = false;
  /** Temps passé dans la partie : minutes des séances précédentes + début de cette séance (horloge de l'appareil). */
  private base = 0;
  private debut = Date.now();

  constructor(
    private readonly ctx: Omit<TelemetryContext, "device">,
    private readonly store: Store | null = safeStore(),
    private readonly post: Poster = defaultPost,
    private readonly url: () => string = () => TELEMETRY.url,
  ) {
    try {
      this.queue = JSON.parse(this.store?.getItem(KEYS.queue) ?? "[]");
      if (!Array.isArray(this.queue)) this.queue = [];
    } catch {
      this.queue = [];
    }
    try {
      this.messages = JSON.parse(this.store?.getItem(KEYS.messages) ?? "[]");
      if (!Array.isArray(this.messages)) this.messages = [];
    } catch {
      this.messages = [];
    }
    const r = this.store?.getItem(KEYS.run) ?? "";
    this.run = r.startsWith("t:") ? r.slice(2) : r || randomId();
    this.essai = r.startsWith("t:");
    this.base = Number(this.store?.getItem(KEYS.temps) ?? 0) || 0;
  }

  /** Minutes passées dans la partie en cours, séances précédentes comprises (une partie reprise continue le compte). */
  minutes(): number {
    return Math.round((this.base + (Date.now() - this.debut) / 60000) * 10) / 10;
  }

  /** Une adresse est réglée : la question peut être posée. */
  configured(): boolean {
    return !!this.url();
  }

  consent(): Consent {
    const v = this.store?.getItem(KEYS.consent);
    return v === "yes" || v === "no" ? v : "unset";
  }

  /** `texteLu` : le joueur répond à la question elle-même, dont il a lu le texte en cours (et non à l'interrupteur des Paramètres). */
  setConsent(value: "yes" | "no", texteLu = false): void {
    this.store?.setItem(KEYS.consent, value);
    if (texteLu) this.store?.setItem(KEYS.texte, TEXTE_ACCORD);
    if (value === "no") {
      // Refus : on jette ce qui attendait.
      this.queue = [];
      this.save();
    } else void this.flush();
  }

  enabled(): boolean {
    return this.configured() && this.consent() === "yes";
  }

  /** Le joueur a accepté d'être situé parmi les autres : un accord donné sur l'ancien texte ne suffit pas. */
  compare(): boolean {
    return this.enabled() && this.store?.getItem(KEYS.texte) === TEXTE_ACCORD;
  }

  /** La question est à poser : jamais posée, ou acceptée sur un ancien texte. */
  aDemander(): boolean {
    return this.consent() === "unset" || (this.consent() === "yes" && !this.compare());
  }

  /** Une nouvelle partie commence : nouveau numéro de partie. */
  newRun(essai = false): void {
    this.run = randomId();
    this.essai = essai;
    this.base = 0;
    this.debut = Date.now();
    try {
      this.store?.setItem(KEYS.run, (essai ? "t:" : "") + this.run);
    } catch {
      /* rien */
    }
  }

  track(name: string, fields: Record<string, unknown> = {}): void {
    if (!this.enabled()) return;
    const ev: TelemetryEvent = { ...clean(fields), e: name, t: Date.now(), run: this.run };
    if (this.essai) ev.test = true;
    this.queue.push(ev);
    if (this.queue.length > TELEMETRY.maxQueue) this.queue.splice(0, this.queue.length - TELEMETRY.maxQueue);
    this.save();
    if (this.queue.length >= TELEMETRY.batchSize) void this.flush();
  }

  /**
   * Bug signalé ou avis sur un scénario : le joueur l'écrit et touche « Envoyer », c'est son accord pour CE message.
   * Il part donc même si les statistiques sont refusées (avec le même numéro d'appareil, pour que Thomas puisse
   * répondre « merci » à un ami). Sans réseau, il attend (20 au plus) et repart à l'essai suivant.
   */
  message(name: string, fields: Record<string, unknown>): void {
    if (!this.configured()) return;
    const ev: TelemetryEvent = { ...clean(fields), e: name, t: Date.now(), run: this.run };
    if (this.essai) ev.test = true;
    this.messages.push(ev);
    if (this.messages.length > 20) this.messages.splice(0, this.messages.length - 20);
    this.save();
    void this.flush();
  }

  /** Envoie la file par lots ; ce qui n'est pas parti reste pour la fois suivante. */
  async flush(): Promise<void> {
    if (this.sending) return;
    if (this.configured() && this.messages.length > 0) {
      this.sending = true;
      try {
        const lot = this.messages.slice(0, 5);
        if (await this.post(this.url(), JSON.stringify({ ...this.context(), events: lot }))) {
          this.messages.splice(0, lot.length);
          this.save();
        }
      } finally {
        this.sending = false;
      }
    }
    if (!this.enabled() || this.sending || this.queue.length === 0) return;
    this.sending = true;
    try {
      while (this.queue.length > 0) {
        const batch = this.queue.slice(0, TELEMETRY.batchSize);
        const ok = await this.post(this.url(), JSON.stringify({ ...this.context(), events: batch }));
        if (!ok) break;
        this.queue.splice(0, batch.length);
        this.save();
      }
    } finally {
      this.sending = false;
    }
  }

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => void this.flush(), TELEMETRY.flushSeconds * 1000);
  }

  pending(): number {
    return this.queue.length;
  }

  /** Bugs et avis pas encore partis. */
  messagesEnAttente(): number {
    return this.messages.length;
  }

  private device(): string {
    let device = this.store?.getItem(KEYS.device) ?? "";
    if (!device) {
      device = randomId();
      this.store?.setItem(KEYS.device, device);
    }
    return device;
  }

  code(): string {
    return playerCode(this.device());
  }

  private context(): TelemetryContext {
    return { ...this.ctx, device: this.device() };
  }

  private save(): void {
    try {
      this.store?.setItem(KEYS.temps, String(this.minutes()));
      this.store?.setItem(KEYS.queue, JSON.stringify(this.queue));
      this.store?.setItem(KEYS.messages, JSON.stringify(this.messages));
    } catch {
      /* stockage plein ou refusé : la file reste en mémoire */
    }
  }
}

function safeStore(): Store | null {
  try {
    return (globalThis as { localStorage?: Store }).localStorage ?? null;
  } catch {
    return null;
  }
}

/** Empreinte SHA-256 en hexadécimal (exigée par AWS derrière CloudFront : en-tête x-amz-content-sha256). */
export async function sha256Hex(text: string): Promise<string | null> {
  const subtle = (globalThis as { crypto?: Crypto }).crypto?.subtle;
  if (!subtle) return null;
  const digest = await subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function defaultPost(url: string, body: string): Promise<boolean> {
  try {
    const hash = await sha256Hex(body);
    if (!hash) return false; // page hors HTTPS : on garde les événements pour plus tard
    // `keepalive` : l'envoi survit à la fermeture de la page (mise en arrière-plan du téléphone).
    const res = await fetch(url, { method: "POST", headers: { "content-type": "text/plain", "x-amz-content-sha256": hash }, body, keepalive: body.length < 60000, credentials: "omit" });
    return res.ok;
  } catch {
    return false;
  }
}

/** web, android ou ios : l'appli Capacitor le dit ; sinon c'est le navigateur. */
export function detectPlatform(): string {
  const cap = (globalThis as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
  return cap?.getPlatform?.() ?? "web";
}
