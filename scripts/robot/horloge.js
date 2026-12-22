// Horloge du robot, posée avant le jeu : le temps de la page n'avance que lorsqu'on le demande, image par image.
// Une partie de 20 minutes se joue ainsi en moins d'une minute, et deux essais de même graine sont identiques.
(() => {
  const intervalle = window.setInterval.bind(window);
  const stop = window.clearInterval.bind(window);
  let t = 0;
  let graine = 1;
  let numero = 1;
  let images = [];
  let minuteries = [];
  let aveugle = true;
  const DateVraie = Date;
  const DEBUT = DateVraie.UTC(2026, 0, 1);
  // la date dépend de la graine : le jeu tire sa partie au sort avec Date.now()
  const maintenant = () => DEBUT + graine * 7919 + Math.floor(t);
  performance.now = () => t;
  window.Date = class extends DateVraie {
    constructor(...a) {
      super(...(a.length ? a : [maintenant()]));
    }
    static now() {
      return maintenant();
    }
  };
  let etat = 1;
  Math.random = () => {
    etat = (etat + 0x6d2b79f5) | 0;
    let x = Math.imul(etat ^ (etat >>> 15), 1 | etat);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  window.requestAnimationFrame = (f) => {
    images.push({ id: ++numero, f });
    return numero;
  };
  window.cancelAnimationFrame = (id) => {
    images = images.filter((x) => x.id !== id);
  };
  const poser = (f, d, repete) => {
    minuteries.push({ id: ++numero, a: t + Math.max(0, Number(d) || 0), f, repete });
    return numero;
  };
  const retirer = (id) => {
    minuteries = minuteries.filter((x) => x.id !== id);
  };
  window.setTimeout = (f, d, ...a) => poser(() => f(...a), d);
  window.setInterval = (f, d, ...a) => poser(() => f(...a), d, Math.max(10, Number(d) || 0));
  window.clearTimeout = retirer;
  window.clearInterval = retirer;
  // une animation d'interface finit dans le temps du robot, pas dans celui de la machine
  Element.prototype.animate = function (_images, o) {
    const anim = { onfinish: null, cancel() { retirer(id); }, finish() {}, play() {}, pause() {} };
    const duree = typeof o === "number" ? o : (o?.duration ?? 0) + (o?.delay ?? 0);
    const id = poser(() => anim.onfinish?.(), duree);
    anim.finished = Promise.resolve(anim);
    return anim;
  };

  const avancer = (ms) => {
    t += ms;
    for (const m of minuteries.filter((x) => x.a <= t).sort((a, b) => a.a - b.a)) {
      if (!minuteries.includes(m)) continue;
      if (m.repete) m.a = t + m.repete;
      else retirer(m.id);
      m.f();
    }
    const lot = images;
    images = [];
    for (const i of lot) i.f(t);
  };
  // pendant le chargement (images, polices), la page vit normalement
  const vie = intervalle(() => avancer(50), 16);
  window.horlogeRobot = {
    avancer,
    /** Coupe la vie normale de la page : ensuite, seul le robot fait avancer le temps. */
    prendreLaMain: () => stop(vie),
    /** Remet tous les hasards de la page à la graine donnée. */
    semer(g) {
      graine = g;
      etat = Math.imul(g, 2654435761);
    },
    /** Met l'heure de la page à une valeur fixe, toujours plus tard que la fin du chargement (jamais de retour en arrière). */
    mettreALHeure() {
      avancer(Math.max(0, 5e6 - t));
    },
    /**
     * Rien n'est peint sur la grande toile : le jeu calcule tout, mais ne dessine pas. Les calques gardés en mémoire
     * (brume, territoire) se peignent quand même si `calques` est vrai, pour qu'une capture reste possible.
     */
    sansDessin(calques = false) {
      const P = CanvasRenderingContext2D.prototype;
      for (const k of ["drawImage", "fill", "stroke", "fillRect", "strokeRect", "clearRect", "fillText", "strokeText", "putImageData", "clip", "arc", "ellipse", "lineTo", "moveTo", "quadraticCurveTo", "bezierCurveTo", "rect", "roundRect", "beginPath", "closePath"]) {
        const vrai = P[k];
        P[k] = calques ? function (...a) { return aveugle && this.canvas.isConnected ? undefined : vrai.apply(this, a); } : () => undefined;
      }
    },
    /** Peint pour de vrai le temps d'une capture. */
    peindre(oui) {
      aveugle = !oui;
    },
  };
})();
