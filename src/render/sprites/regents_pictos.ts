/** Pictos provisoires des régents (fil des régents, mq.cjs) ; les portraits viendront plus tard. */
const P = (d: string): string =>
  `<svg viewBox="-50 -50 100 100"><circle r="46" fill="#1a1624" stroke="#fac42c" stroke-width="4"/><g fill="none" stroke="#f0e6cd" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
const OR = 'stroke="#fac42c"', PLEIN_OR = 'fill="#fac42c" stroke="none"', PLEIN = 'fill="#f0e6cd" stroke="none"';

export const PICTO_REGENT: Record<string, string> = {
  gouverneur: P(`<path ${PLEIN_OR} d="M-26 18L-30-16L-13-2L0-24L13-2L30-16L26 18Z"/>`),
  marechal: P(`<path d="M0-28L22-20V2C22 16 10 24 0 29C-10 24-22 16-22 2V-20Z"/><path ${OR} d="M-10 8L0-2L10 8M-10-4L0-14L10-4"/>`),
  fossoyeuse: P(`<path d="M14-28L-6 8"/><path ${PLEIN} d="M-14 2L4 12L-8 30C-18 28-24 20-22 14Z"/><path ${OR} d="M12 26H28M20 14V26"/>`),
  pisteuse: P(`<circle r="24"/><path ${PLEIN_OR} d="M12-12L4 5L-12 12L-4-5Z"/>`),
  arpenteuse: P(`<path d="M0-28L-18 26M0-28L18 26M-12 8H12"/><circle cy="-28" r="5" ${PLEIN_OR}/>`),
  chasseur: P(`<path ${PLEIN} d="M0-26C-20-26-25-10-21 2L-12 8V18H12V8L21 2C25-10 20-26 0-26Z"/><circle cx="-8" cy="-6" r="5" fill="#1a1624" stroke="none"/><circle cx="8" cy="-6" r="5" fill="#1a1624" stroke="none"/><circle cx="20" cy="20" r="10" ${PLEIN_OR}/>`),
  // D454, provisoires comme les autres
  batisseur: P(`<path d="M-24 24V-2L0-22L24-2V24Z"/><path ${PLEIN_OR} d="M-7 24V6H7V24Z"/>`),
  savante: P(`<path d="M0-14C-8-21-20-21-28-18V18C-20 15-8 15 0 22C8 15 20 15 28 18V-18C20-21 8-21 0-14ZM0-14V22"/><path ${OR} d="M-19-6H-9M-19 4H-9M9-6H19M9 4H19"/>`),
  capitaine: P(`<path d="M-14 30V-28"/><path ${PLEIN_OR} d="M-14-28H24L13-14L24 0H-14Z"/>`),
  fondateur: P(`<path d="M-27 6L-15-22L14-24L28-2L14 24L-16 24Z"/><path ${OR} d="M0-10V12M-11 1H11"/>`),
  guetteur: P(`<path d="M-28 0C-14-20 14-20 28 0C14 20-14 20-28 0Z"/><circle r="9" ${PLEIN_OR}/>`),
};
