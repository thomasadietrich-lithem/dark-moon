/**
 * C464 (Thomas, 2026-12-21, « concentre-toi là-dessus ») : les calques pleine carte dessinés par la carte graphique
 * (WebGL) au lieu de Canvas 2D, d'après l'essai du fil AUDIT DE PERFORMANCE (×3,6 sur le PC de Thomas).
 *
 * Deux passes, chacune rendue dans un canevas WebGL caché puis recopiée d'un seul coup sur le canevas du jeu :
 * - « fond » : sol (saisons et neige), éclaircies, ombre du brouillard ; les bâtiments et les troupes viennent dessus ;
 * - « brume » : brouillard vivant, nuages poussés par le vent, éclaircies, trous des combats, pointillés des voisines,
 *   nuages au-delà du bord de la carte.
 * Le reste (bâtiments, troupes, teinte, nuit, météo, territoire, pictos) reste en Canvas 2D, dans le même ordre.
 * Sans WebGL (ou s'il se perd), la carte revient d'elle-même à l'ancien dessin.
 */
const MW = 1280;
const MH = 720;

type Source = HTMLCanvasElement | HTMLImageElement;

const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

// commun aux deux passes : coordonnée carte du pixel, mélange « par-dessus » en alpha prémultiplié
// C468 : précision haute (les coordonnées vont jusqu'à ~3000 pixels ; en « mediump » 16 bits, un téléphone décale tout)
const COMMUN = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 uM;      // pixel écran = uM.x * carte + uM.yz (transformation du canevas 2D après la caméra)
uniform float uH;     // hauteur du canevas en pixels
uniform float t;
vec2 carte(){ vec2 d = vec2(gl_FragCoord.x, uH - gl_FragCoord.y); return (d - uM.yz) / uM.x; }
vec4 over(vec4 d, vec4 s){ return s + d * (1. - s.a); }
bool dedans(vec2 q){ return q.x >= 0. && q.y >= 0. && q.x <= ${MW}. && q.y <= ${MH}.; }
`;

const FS_FOND = COMMUN + `
uniform sampler2D sP, sE, sA, sH, neige, ombre;
uniform vec3 wSol;    // poids printemps, été, automne (déjà normalisés)
uniform float hiver;  // 0 : pas de neige ; 1 : tout blanc
uniform vec2 dSol;    // décalage du sol (profondeur)
uniform vec2 dOmbre;  // décalage de l'ombre (12 + fx, 14 + fy)
uniform float aOmbre;
uniform vec4 L0, L1, L2; // éclaircies : x, y, rayon, intensité
uniform vec4 feux[16];   // braseros : x, y, rayon de neige fondue
uniform float nFeux;
float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float grain(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + vec2(1., 1.)), f.x), f.y); }
// D29 : 1 au pied du brasero (neige fondue), 0 au-delà, avec un bord déchiqueté
float fonte(vec2 q){ float m = 0.;
  for (int i = 0; i < 16; i++) { if (float(i) >= nFeux) break;
    vec2 d = q - feux[i].xy; d.y /= 0.72; float r = length(d) / feux[i].z;
    if (r < 1.7) { float b = grain(q * 0.16) * 0.6 + grain(q * 0.45) * 0.28 + grain(q * 1.3) * 0.12;
      m = max(m, 1. - smoothstep(0.72, 1.0, r + (b - 0.5) * 0.95)); } }
  return m; }
float sl(float b, float s){ float D = b <= 0.25 ? ((16.*b - 12.)*b + 4.)*b : sqrt(b);
  return s <= 0.5 ? b - (1. - 2.*s)*b*(1. - b) : b + (2.*s - 1.)*(D - b); }
vec3 soft(vec3 b, vec3 s){ return vec3(sl(b.r, s.r), sl(b.g, s.g), sl(b.b, s.b)); }
vec3 lumiere(vec3 c, vec2 q, vec4 L){ if (L.w <= 0.) return c; float a = L.w * max(0., 1. - length(q - L.xy) / L.z);
  return mix(c, soft(c, vec3(1., 0.941, 0.824)), a); }
void main(){
  vec2 m = carte();
  vec4 c = vec4(0.);
  vec2 q = m - dSol;
  if (dedans(q)) {
    vec2 uv = q / vec2(${MW}., ${MH}.);
    vec3 s = vec3(0.);
    float fond = nFeux > 0. && hiver > 0.001 ? fonte(q) : 0.;
    if (hiver < 0.999 || fond > 0.) {
      if (wSol.x > 0.) s += wSol.x * texture2D(sP, uv).rgb;
      if (wSol.y > 0.) s += wSol.y * texture2D(sE, uv).rgb;
      if (wSol.z > 0.) s += wSol.z * texture2D(sA, uv).rgb;
    }
    if (hiver > 0.001) {
      float a = hiver >= 0.999 ? 1. : clamp((hiver * 1.5 - 0.25 - texture2D(neige, uv).r) * 5., 0., 1.);
      // terre détrempée sous la neige fondue, et liseré de neige mouillée, plus sombre et bleutée
      s *= 1. - 0.3 * fond * a;
      vec3 blanc = texture2D(sH, uv).rgb * mix(vec3(1.), vec3(0.66, 0.74, 0.86), smoothstep(0., 0.45, fond));
      s = mix(s, blanc, a * (1. - smoothstep(0.25, 0.8, fond)));
    }
    s = lumiere(s, q, L0); s = lumiere(s, q, L1); s = lumiere(s, q, L2);
    c = vec4(s, 1.);
  }
  if (aOmbre > 0. && dedans(m)) {
    vec2 r = m - dOmbre;
    if (dedans(r)) c = over(c, texture2D(ombre, r / vec2(${MW}., ${MH}.)) * aOmbre);
  }
  gl_FragColor = c;
}`;

const FS_BRUME = COMMUN + `
uniform sampler2D brume, bruit, front, lignes, nuages;
uniform vec2 dBrume;  // décalage du brouillard (fx, fy)
uniform float vivant; // 1 : brouillard vivant (bruit, vent, éclaircies)
uniform vec2 vent;    // chemin parcouru par les nuages, en parts de carte
uniform vec4 E0, E1, E2; // éclaircies : x, y, rayon, transparence au cœur
uniform vec4 T0, T1, T2, T3; // trous des combats : x, y, rayon, force (0 à 1)
float trou(vec2 q, vec4 h){ if (h.w <= 0.) return 1.; float d = length(q - h.xy);
  return 1. - h.w * 0.85 * clamp((h.z - d) / (h.z * 0.75), 0., 1.); }
float eclaircie(vec2 q, vec4 e, float n){ if (e.w <= 0.) return 1.;
  return 1. - e.w * (1. - smoothstep(0.3, 1., length(q - e.xy) / e.z + (n - 0.3) * 0.9)); }
// les nuages se répètent sans couture ; le bruit, qui ne se raccorde pas, se lit en miroir
vec2 miroir(vec2 u){ return abs(fract(u * 0.5 + 0.5) * 2. - 1.); }
vec4 nuage(vec2 u){ vec2 b = min(abs(u - 0.5) * 2., 1.); b *= b;
  return vec4(texture2D(nuages, fract(u - vent)).rgb * (1.1 - 0.16 * (b.x + b.y)), 1.); }
void main(){
  vec2 q = carte() - dBrume;
  vec2 S = vec2(${MW}., ${MH}.);
  if (!dedans(q)) {
    // au-delà du bord : les mêmes nuages, sans fin
    if (q.x < -S.x || q.y < -S.y || q.x > 2. * S.x || q.y > 2. * S.y) { gl_FragColor = vec4(0.); return; }
    gl_FragColor = nuage(q / S);
    return;
  }
  vec2 uv = q / S;
  // du brouillard peint on ne garde que la forme ; les nuages qui la remplissent glissent avec le vent
  vec4 f = nuage(uv) * texture2D(brume, uv).a;
  if (vivant > 0.5) {
    float n = texture2D(bruit, miroir(uv - vent * 1.4)).a;
    f *= 1. - n * texture2D(front, uv).a * (0.2 + 0.06 * sin(t * 0.4));
    f *= eclaircie(q, E0, n) * eclaircie(q, E1, n) * eclaircie(q, E2, n);
  }
  f *= trou(q, T0) * trou(q, T1) * trou(q, T2) * trou(q, T3);
  gl_FragColor = over(f, texture2D(lignes, uv));
}`;

/**
 * D28 : halo d'un brasero, dans un petit carré (couleur et alpha prémultiplié), redessiné à chaque image.
 * style 1 : foyer (bord mouvant) ; 2 : cercle de garde (anneau de braise, onde lente) ; 3 : fanal (rayons).
 */
const FS_HALO = `precision highp float;
uniform float t, cote, style;
float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float grain(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + vec2(1., 1.)), f.x), f.y); }
void main(){
  vec2 p = gl_FragCoord.xy / cote * 2. - 1.;
  float r = length(p);
  vec2 dir = p / max(r, 0.001);
  float n = grain(dir * 2.2 + vec2(t * 0.7, -t * 0.45)) * 0.6 + grain(p * 5. + vec2(-t * 0.8, t * 0.6)) * 0.4;
  float bord = 1. - smoothstep(0.8, 1., r);
  float k = pow(max(0., 1. - (r + (n - 0.5) * 0.28)), 1.45);
  vec3 c = mix(vec3(0.96, 0.36, 0.09), vec3(1., 0.54, 0.18), smoothstep(0.05, 0.5, k));
  c = mix(c, vec3(1., 0.72, 0.42), smoothstep(0.55, 1., k));
  if (style > 1.5 && style < 2.5) {
    k *= 0.8;
    // anneau de braises : épaisseur et éclat irréguliers, jamais un trait net (il ressemblerait à une sélection)
    float rr = r + (grain(dir * 6. + 3.) - 0.5) * 0.07 + (n - 0.5) * 0.04;
    float br = smoothstep(0.25, 0.8, grain(dir * 16. + vec2(t * 0.25, -t * 0.2)));
    float anneau = exp(-pow((rr - 0.8) / (0.018 + 0.022 * br), 2.)) * (0.2 + 0.8 * br) + 0.32 * exp(-pow((rr - 0.78) / 0.085, 2.));
    float f = fract(t * 0.28);
    float onde = exp(-pow((rr - 0.8 * f) / 0.035, 2.)) * f * (1. - f) * 1.6;
    c = mix(c, vec3(1., 0.5, 0.12), min(1., anneau));
    k = max(k, max(anneau * 0.95, onde));
  }
  if (style > 2.5) {
    float ray = grain(dir * 3.2 + vec2(t * 0.3, -t * 0.24)) * 0.6 + grain(dir * 6.5 - vec2(t * 0.4, t * 0.15)) * 0.4;
    k = max(k * 0.8, smoothstep(0.42, 0.78, ray) * pow(max(0., 1. - r), 0.75) * 0.8);
  }
  k = clamp(k * bord, 0., 1.);
  gl_FragColor = vec4(c * k, k);
}`;
const COTE_HALO = 256;

interface Prog { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> }

export class CarteGL {
  readonly canvas = document.createElement("canvas");
  private gl: WebGLRenderingContext;
  private gl2: boolean;
  private fond: Prog;
  private brume: Prog;
  private halo: Prog | null = null;
  private haloImage: HTMLCanvasElement | null = null;
  private dernierSol = { printemps: 0, ete: 0, automne: 1 };
  private tex = new Map<Source, { t: WebGLTexture; v: number }>();
  private perdu = false;
  private neigeTex: WebGLTexture | null = null;

  /** force : même sur une carte graphique imitée par le processeur (essais seulement, « ?gl=1 »). */
  static creer(force = false): CarteGL | null {
    try {
      const c = new CarteGL();
      // sans vraie carte graphique (SwiftShader, llvmpipe…), le shader est 2 à 3 fois plus lent que Canvas 2D
      if (!force && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(c.carteGraphique)) return null;
      return c.perdu ? null : c;
    } catch {
      return null;
    }
  }

  private constructor() {
    const o = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false };
    const g2 = this.canvas.getContext("webgl2", o) as WebGLRenderingContext | null;
    const gl = g2 ?? (this.canvas.getContext("webgl", o) as WebGLRenderingContext | null);
    if (!gl) throw new Error("pas de WebGL");
    this.gl = gl;
    this.gl2 = !!g2;
    this.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.perdu = true; });
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.fond = this.programme(FS_FOND, ["uM", "uH", "t", "sP", "sE", "sA", "sH", "neige", "ombre", "wSol", "hiver", "dSol", "dOmbre", "aOmbre", "L0", "L1", "L2", "feux", "nFeux"]);
    this.brume = this.programme(FS_BRUME, ["uM", "uH", "t", "brume", "bruit", "front", "lignes", "nuages", "dBrume", "vent", "E0", "E1", "E2", "vivant", "T0", "T1", "T2", "T3"]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.disable(gl.BLEND);
  }

  /** Nom de la carte graphique, tel que le navigateur le donne. */
  get carteGraphique(): string {
    const gl = this.gl;
    const e = gl.getExtension("WEBGL_debug_renderer_info");
    return String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  }

  /** Vrai tant que la carte graphique répond. */
  get actif(): boolean {
    return !this.perdu && !this.gl.isContextLost();
  }

  private programme(fs: string, noms: string[]): Prog {
    const gl = this.gl;
    const sh = (ty: number, s: string) => {
      const o = gl.createShader(ty)!;
      gl.shaderSource(o, s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) ?? "shader");
      return o;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, "p");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "programme");
    const u = new Map(noms.map((n) => [n, gl.getUniformLocation(p, n)] as const));
    return { p, u };
  }

  /** Envoie (ou renvoie si version a changé) une image à la carte graphique. */
  private texture(src: Source, version = 0, repete = false): WebGLTexture {
    const gl = this.gl;
    const e = this.tex.get(src);
    if (e && e.v === version) return e.t;
    const t = e?.t ?? gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    // REPEAT et mipmaps : en WebGL 1, seulement pour une taille en puissances de 2 ; on retaille alors l'image
    const p2 = (n: number) => (n & (n - 1)) === 0;
    let img: Source = src;
    const mip = src instanceof HTMLImageElement && src.width > MW; // les sols peints (2560 × 1440), vus de loin
    if (!this.gl2 && (repete || mip) && !(p2(src.width) && p2(src.height))) {
      const c = document.createElement("canvas");
      c.width = repete ? 512 : 2048;
      c.height = repete ? 256 : 1024;
      c.getContext("2d")!.drawImage(src, 0, 0, c.width, c.height);
      img = c;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const w = repete ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    this.tex.set(src, { t, v: version });
    return t;
  }

  /** Bruit de la neige (320 × 180, valeurs 0 à 1), envoyé une fois. */
  private neige(bruit: Float32Array): WebGLTexture {
    if (this.neigeTex) return this.neigeTex;
    const gl = this.gl;
    const d = new Uint8Array(320 * 180 * 4);
    for (let i = 0; i < 320 * 180; i++) {
      const v = Math.round(Math.max(0, Math.min(1, bruit[i])) * 255);
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
      d[i * 4 + 3] = 255;
    }
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 320, 180, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.neigeTex = t;
    return t;
  }

  private commencer(pr: Prog, g: CanvasRenderingContext2D, t: number): void {
    const gl = this.gl;
    const W = g.canvas.width, H = g.canvas.height;
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    gl.viewport(0, 0, W, H);
    gl.useProgram(pr.p);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const m = g.getTransform();
    gl.uniform3f(pr.u.get("uM")!, m.a, m.e, m.f);
    gl.uniform1f(pr.u.get("uH")!, H);
    gl.uniform1f(pr.u.get("t")!, t);
  }

  private lier(pr: Prog, nom: string, unite: number, t: WebGLTexture): void {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unite);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(pr.u.get(nom)!, unite);
  }

  /** Recopie le rendu sur le canevas du jeu, pixel pour pixel (le découpage de la caméra reste celui de g). */
  private poser(g: CanvasRenderingContext2D): void {
    const gl = this.gl;
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.drawImage(this.canvas, 0, 0);
    g.restore();
  }

  dessinerFond(g: CanvasRenderingContext2D, t: number, o: {
    sols: { printemps: Source; ete: Source; automne: Source; hiver: Source };
    poids: { printemps: number; ete: number; automne: number; hiver: number };
    neige: Float32Array; ombre: Source; versionBrume: number;
    dSol: [number, number]; dOmbre: [number, number]; aOmbre: number;
    lumieres: { x: number; y: number; r: number }[]; li: number;
    /** Braseros qui font fondre la neige (16 au plus). */
    feux?: { x: number; y: number; r: number }[];
  }): void {
    const gl = this.gl, pr = this.fond;
    this.commencer(pr, g, t);
    const p = o.poids;
    // comme le dessin 2D : les deux saisons les plus fortes (hors hiver), fondues l'une dans l'autre
    const k = (["printemps", "ete", "automne"] as const).filter((s) => p[s] > 0.001).sort((a, b) => p[b] - p[a]);
    const feux = p.hiver > 0.001 ? (o.feux ?? []).slice(0, 16) : [];
    let w = { printemps: 0, ete: 0, automne: 0 };
    // plein hiver : sous la neige fondue, on retrouve le sol d'avant la neige
    if (!k.length && feux.length) w = { ...this.dernierSol };
    else if (!k.length) w.ete = 1;
    else if (k.length === 1) w[k[0]] = 1;
    else { const b = p[k[1]] / (p[k[0]] + p[k[1]]); w[k[0]] = 1 - b; w[k[1]] = b; }
    if (k.length) this.dernierSol = { ...w };
    const sousNeige = p.hiver < 0.999 || feux.length > 0;
    // une saison qui ne compte pas n'est pas envoyée (chaque sol peint pèse ~20 Mo en mémoire graphique)
    const vide = this.neige(o.neige);
    this.lier(pr, "sP", 0, w.printemps > 0 && sousNeige ? this.texture(o.sols.printemps) : vide);
    this.lier(pr, "sE", 1, w.ete > 0 && sousNeige ? this.texture(o.sols.ete) : vide);
    this.lier(pr, "sA", 2, w.automne > 0 && sousNeige ? this.texture(o.sols.automne) : vide);
    this.lier(pr, "sH", 3, p.hiver > 0.001 ? this.texture(o.sols.hiver) : vide);
    this.lier(pr, "neige", 4, vide);
    this.lier(pr, "ombre", 5, this.texture(o.ombre, o.versionBrume));
    gl.uniform3f(pr.u.get("wSol")!, w.printemps, w.ete, w.automne);
    gl.uniform1f(pr.u.get("hiver")!, p.hiver);
    gl.uniform2f(pr.u.get("dSol")!, o.dSol[0], o.dSol[1]);
    gl.uniform2f(pr.u.get("dOmbre")!, o.dOmbre[0], o.dOmbre[1]);
    gl.uniform1f(pr.u.get("aOmbre")!, o.aOmbre);
    ["L0", "L1", "L2"].forEach((n, i) => {
      const l = o.lumieres[i];
      gl.uniform4f(pr.u.get(n)!, l?.x ?? 0, l?.y ?? 0, l?.r ?? 1, l ? o.li : 0);
    });
    gl.uniform1f(pr.u.get("nFeux")!, feux.length);
    if (feux.length) gl.uniform4fv(pr.u.get("feux")!, new Float32Array(feux.flatMap((f) => [f.x, f.y, f.r, 0])));
    this.poser(g);
  }

  /** Image du halo des braseros à l'instant t : un seul petit calcul par image, posé ensuite sous chaque feu. */
  dessinerHalo(t: number, style: number): HTMLCanvasElement {
    const gl = this.gl, n = COTE_HALO;
    this.halo ??= this.programme(FS_HALO, ["t", "cote", "style"]);
    this.haloImage ??= Object.assign(document.createElement("canvas"), { width: n, height: n });
    gl.viewport(0, 0, n, n);
    gl.useProgram(this.halo.p);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(this.halo.u.get("t")!, t);
    gl.uniform1f(this.halo.u.get("cote")!, n);
    gl.uniform1f(this.halo.u.get("style")!, style);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const x = this.haloImage.getContext("2d")!;
    x.clearRect(0, 0, n, n);
    x.drawImage(this.canvas, 0, this.canvas.height - n, n, n, 0, 0, n, n);
    return this.haloImage;
  }

  dessinerBrume(g: CanvasRenderingContext2D, t: number, o: {
    brume: Source; bruit: Source; front: Source; lignes: Source; nuages: Source; version: number;
    dBrume: [number, number]; vivant: boolean; vent: [number, number]; eclaircies: { x: number; y: number; r: number; a: number }[]; trous: { x: number; y: number; r: number; a: number }[];
  }): void {
    const gl = this.gl, pr = this.brume;
    this.commencer(pr, g, t);
    this.lier(pr, "brume", 0, this.texture(o.brume, o.version));
    this.lier(pr, "bruit", 1, this.texture(o.bruit, 0, true));
    this.lier(pr, "front", 2, this.texture(o.front, o.version));
    this.lier(pr, "lignes", 3, this.texture(o.lignes, o.version));
    this.lier(pr, "nuages", 4, this.texture(o.nuages, 0, true));
    gl.uniform2f(pr.u.get("dBrume")!, o.dBrume[0], o.dBrume[1]);
    gl.uniform2f(pr.u.get("vent")!, o.vent[0], o.vent[1]);
    ["E0", "E1", "E2"].forEach((n, i) => {
      const e = o.eclaircies[i];
      gl.uniform4f(pr.u.get(n)!, e?.x ?? 0, e?.y ?? 0, e?.r ?? 1, e?.a ?? 0);
    });
    gl.uniform1f(pr.u.get("vivant")!, o.vivant ? 1 : 0);
    ["T0", "T1", "T2", "T3"].forEach((n, i) => {
      const h = o.trous[i];
      gl.uniform4f(pr.u.get(n)!, h?.x ?? 0, h?.y ?? 0, h?.r ?? 1, h?.a ?? 0);
    });
    this.poser(g);
  }
}
