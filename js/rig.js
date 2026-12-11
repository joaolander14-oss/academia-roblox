/* rig.js — personagem Roblox R15 (modelo "Roblox-Boy", CC-BY-4.0, Roblox)
   A malha original é uma peça única sem ossos: foi separada em 13 segmentos (tronco, cabeça,
   braço/antebraço, coxa/canela/pé) e montada num esqueleto de ossos com IK de 2 segmentos.
   Os músculos crescem deformando os vértices de cada segmento. */
(function () {
'use strict';
const T = THREE, B = window.BOY;

const MUSCLES = ['peito', 'costas', 'ombros', 'biceps', 'triceps', 'antebraco', 'abdomen', 'quadriceps', 'posterior', 'panturrilha', 'trapezio', 'lombar', 'obliquos', 'pescoco', 'gluteos', 'adutores', 'serratil', 'ombrosPost'];
const MNAME = {
  peito: 'Peito', costas: 'Costas', ombros: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps', antebraco: 'Antebraço',
  abdomen: 'Abdômen', quadriceps: 'Quadríceps', posterior: 'Posterior / Glúteos', panturrilha: 'Panturrilha',
  trapezio: 'Trapézio', lombar: 'Lombar', obliquos: 'Oblíquos',
  pescoco: 'Pescoço', gluteos: 'Glúteos', adutores: 'Adutores', serratil: 'Serrátil', ombrosPost: 'Ombro posterior'
};
const H0 = 2.15;                 // altura do quadril em pé (piso até a pelve)
const ANK = -B.J.leg0.soleY;     // do tornozelo até a sola
const SHY = 1.5;                 // altura do ombro acima da pelve

const bump = (t, c, w) => { const d = (t - c) / w; return Math.max(0, 1 - d * d); };
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
function shade(hex, f) {
  const c = new T.Color(hex);
  c.r = Math.min(1, c.r * f); c.g = Math.min(1, c.g * f); c.b = Math.min(1, c.b * f);
  return c;
}

/* ---------- rostos (canvas 512, mesma UV do modelo; "para cima" = +y; a cor é multiplicada pela pele) ---------- */
const FEX = [168, 200], FEY = 334, FCX = 184, FMY = 276, TAU = Math.PI * 2;
const fEll = (g, x, y, rx, ry, rot) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); g.fill(); };
const fLine = (g, x0, y0, x1, y1, w) => { g.lineWidth = w || 5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
function fStar(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fill();
}
const FE = {   // olhos (estado normal)
  dot: g => FEX.forEach(x => fEll(g, x, FEY, 4, 11)),
  happy: g => FEX.forEach(x => { g.lineWidth = 5; g.beginPath(); g.arc(x, 324, 10, 0, Math.PI); g.stroke(); }),
  big: g => FEX.forEach(x => { g.lineWidth = 3; g.beginPath(); g.arc(x, FEY, 11, 0, TAU); g.stroke(); fEll(g, x, FEY - 1, 6.5, 8); g.fillStyle = '#fff'; fEll(g, x + 2, FEY + 3, 2.4, 2.4); g.fillStyle = '#111'; }),
  half: g => FEX.forEach(x => { fEll(g, x, FEY - 3, 4, 6); fLine(g, x - 9, FEY + 3, x + 9, FEY + 3, 5); }),
  star: g => FEX.forEach(x => fStar(g, x, FEY, 12)),
  wink: g => { fEll(g, FEX[0], FEY, 4, 11); g.lineWidth = 5; g.beginPath(); g.arc(FEX[1], 324, 10, 0, Math.PI); g.stroke(); },
  ring: g => FEX.forEach(x => fEll(g, x, FEY, 3.5, 6)),
  one: g => fEll(g, FEX[1], FEY, 4, 11)
};
const FM = {   // bocas (estado normal); dy desloca para baixo/cima
  smile: (g, dy) => { g.lineWidth = 5; g.beginPath(); g.moveTo(FCX - 22, FMY + 10 + dy); g.quadraticCurveTo(FCX, FMY - 18 + dy, FCX + 22, FMY + 10 + dy); g.stroke(); },
  small: (g, dy) => { g.lineWidth = 5; g.beginPath(); g.moveTo(FCX - 13, FMY + 6 + dy); g.quadraticCurveTo(FCX, FMY - 8 + dy, FCX + 13, FMY + 6 + dy); g.stroke(); },
  smirk: (g, dy) => { g.lineWidth = 5; g.beginPath(); g.moveTo(FCX - 16, FMY + 1 + dy); g.quadraticCurveTo(FCX + 6, FMY - 10 + dy, FCX + 24, FMY + 14 + dy); g.stroke(); },
  flat: (g, dy) => fLine(g, FCX - 16, FMY + dy, FCX + 16, FMY + dy, 5),
  frown: (g, dy) => { g.lineWidth = 5; g.beginPath(); g.moveTo(FCX - 20, FMY - 6 + dy); g.quadraticCurveTo(FCX, FMY + 16 + dy, FCX + 20, FMY - 6 + dy); g.stroke(); },
  open: (g, dy) => {
    g.beginPath(); g.moveTo(FCX - 26, FMY + 14 + dy); g.lineTo(FCX + 26, FMY + 14 + dy); g.quadraticCurveTo(FCX, FMY - 46 + dy, FCX - 26, FMY + 14 + dy); g.fill();
    g.fillStyle = '#fff'; g.fillRect(FCX - 20, FMY + 7 + dy, 40, 7); g.fillStyle = '#111';
  },
  w: (g, dy) => { g.lineWidth = 4; [-7, 7].forEach(o => { g.beginPath(); g.arc(FCX + o, FMY + 6 + dy, 7, Math.PI, TAU); g.stroke(); }); },
  tongue: (g, dy) => { FM.smile(g, dy); g.fillStyle = '#e0404a'; fEll(g, FCX + 7, FMY - 8 + dy, 7, 10); g.fillStyle = '#111'; },
  grid: (g, dy) => { g.lineWidth = 3; g.strokeRect(FCX - 22, FMY - 8 + dy, 44, 18); for (let i = 1; i < 5; i++) fLine(g, FCX - 22 + i * 8.8, FMY - 8 + dy, FCX - 22 + i * 8.8, FMY + 10 + dy, 2.5); fLine(g, FCX - 22, FMY + 1 + dy, FCX + 22, FMY + 1 + dy, 2.5); }
};
const brow = (g, x0, y0, x1, y1, w) => fLine(g, x0, y0, x1, y1, w || 6);
const FD = {   // enfeites (sempre desenhados por cima)
  shades: g => {
    g.fillStyle = '#0a0a0a'; g.fillRect(152, 322, 30, 24); g.fillRect(186, 322, 30, 24); g.fillRect(180, 336, 8, 5); fLine(g, 148, 344, 154, 346, 4); fLine(g, 216, 346, 222, 344, 4);
    g.fillStyle = '#fff'; fLine(g, 158, 342, 166, 330, 3); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(192, 342); g.lineTo(200, 330); g.stroke(); g.fillStyle = '#111'; g.strokeStyle = '#111';
  },
  round: g => { g.lineWidth = 3.5; FEX.forEach(x => { g.beginPath(); g.arc(x, FEY, 14, 0, TAU); g.stroke(); }); fLine(g, 182, FEY + 2, 186, FEY + 2, 3.5); fLine(g, 154, FEY + 2, 148, FEY + 4, 3); fLine(g, 214, FEY + 2, 220, FEY + 4, 3); },
  stache: g => { fEll(g, FCX - 12, FMY + 14, 14, 5.5, -.32); fEll(g, FCX + 12, FMY + 14, 14, 5.5, .32); fEll(g, FCX, FMY + 15, 6, 6); },
  angry: g => { brow(g, 154, 366, 180, 350, 7); brow(g, 214, 366, 188, 350, 7); },
  hero: g => { brow(g, 154, 360, 180, 354, 8); brow(g, 214, 360, 188, 354, 8); },
  flatBrow: g => { brow(g, 155, 358, 180, 358, 6); brow(g, 213, 358, 188, 358, 6); },
  blush: g => { g.fillStyle = '#ff8f98'; fEll(g, 149, 304, 9, 5.5); fEll(g, 219, 304, 9, 5.5); g.fillStyle = '#111'; },
  scar: g => { fLine(g, 158, 358, 182, 312, 4); g.lineWidth = 3; [[165, 345, 175, 349], [169, 335, 179, 339], [173, 325, 183, 329]].forEach(a => fLine(g, a[0], a[1], a[2], a[3], 3)); },
  patch: g => { fLine(g, 150, 356, 218, 340, 4); fEll(g, FEX[0], FEY, 14, 13); },
  visor: g => {
    g.fillStyle = '#0a0a0a'; g.fillRect(150, 322, 68, 25); g.fillStyle = '#3cff6a'; g.fillRect(158, 330, 22, 9); g.fillRect(188, 330, 22, 9); g.fillStyle = '#111';
    fLine(g, 184, 360, 184, 348, 3); fEll(g, 184, 364, 4, 4);
  },
  stripes: g => { [296, 306, 316].forEach(y => { fLine(g, 140, y, 160, y - 2, 4); fLine(g, 208, y - 2, 228, y, 4); }); },
  freckles: g => { g.fillStyle = '#a0522d'; [[146, 308], [153, 301], [157, 311], [215, 311], [219, 301], [226, 308]].forEach(p => fEll(g, p[0], p[1], 2.2, 2.2)); g.fillStyle = '#111'; }
};
const FACES = [
  { n: 'Clássico', e: 'dot', m: 'smile' },
  { n: 'Feliz', e: 'happy', m: 'open' },
  { n: 'Sério', e: 'dot', m: 'flat', d: ['flatBrow'] },
  { n: 'Óculos escuros', hide: 1, m: 'smirk', d: ['shades'] },
  { n: 'Óculos redondos', e: 'ring', m: 'smile', d: ['round'] },
  { n: 'Piscadinha', e: 'wink', m: 'tongue' },
  { n: 'Bigodão', e: 'dot', m: 'small', dy: -9, d: ['stache'] },
  { n: 'Bravo', e: 'dot', m: 'frown', d: ['angry'] },
  { n: 'Fofo', e: 'big', m: 'w', d: ['blush'] },
  { n: 'Sorrisão', e: 'dot', m: 'open' },
  { n: 'Cicatriz', e: 'dot', m: 'smirk', d: ['scar'] },
  { n: 'Robô', hide: 1, m: 'grid', d: ['visor'] },
  { n: 'Pirata', e: 'one', m: 'smirk', d: ['patch'] },
  { n: 'Sonolento', e: 'half', m: 'flat' },
  { n: 'Herói', e: 'dot', m: 'smirk', d: ['hero'] },
  { n: 'Estrelas', e: 'star', m: 'open' },
  { n: 'Guerreiro', e: 'dot', m: 'smirk', d: ['stripes', 'hero'] },
  { n: 'Sardas', e: 'happy', m: 'small', d: ['freckles', 'blush'] }
];
function drawFace(g, kind, fi) {
  const S = FACES[fi] || FACES[0], dy = S.dy || 0;
  g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#111'; g.strokeStyle = '#111'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.save();
  g.translate(0, -8);                  // um pouco mais para baixo: a franja não cobre os olhos
  if (kind === 'effort') {
    if (!S.hide) {
      g.lineWidth = 6;
      g.beginPath(); g.moveTo(160, 316); g.lineTo(178, 326); g.stroke();
      g.beginPath(); g.moveTo(210, 316); g.lineTo(192, 326); g.stroke();
      g.fillRect(163, 336, 16, 5); g.fillRect(191, 336, 16, 5);
    }
    const my = FMY + dy;
    g.fillStyle = '#fff'; g.fillRect(FCX - 20, my - 12, 40, 14);
    g.fillStyle = '#111'; g.lineWidth = 3; g.strokeRect(FCX - 20, my - 12, 40, 14);
    g.beginPath(); g.moveTo(FCX - 20, my - 5); g.lineTo(FCX + 20, my - 5); g.stroke();
  } else if (kind === 'tired') {
    if (!S.hide) { g.lineWidth = 5; fLine(g, 160, 334, 182, 334, 5); fLine(g, 188, 334, 210, 334, 5); }
    fEll(g, FCX, FMY - 6 + dy, 8, 11);
    g.fillStyle = '#6ec6ff'; fEll(g, 222, 316, 4, 8);
  } else {
    if (S.e) FE[S.e](g);
    FM[S.m](g, dy);
  }
  g.fillStyle = '#111'; g.strokeStyle = '#111';
  (S.d || []).forEach(k => FD[k](g));
  g.restore();
}
/* miniatura (para o menu): recorta a região do rosto e vira de cabeça para baixo */
function faceThumb(fi, skin, w, h) {
  const big = document.createElement('canvas'); big.width = big.height = 512;
  drawFace(big.getContext('2d'), 'smile', fi);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = skin; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'multiply';
  g.save(); g.translate(0, h); g.scale(1, -1);
  g.drawImage(big, 136, 248, 96, 118, 0, 0, w, h);
  g.restore();
  return c;
}

/* ---------- IK ---------- */
const _a = new T.Vector3(), _b = new T.Vector3(), _d1 = new T.Vector3(), _d2 = new T.Vector3();
const _S = new T.Vector3(), _E = new T.Vector3(), _T2 = new T.Vector3(), _pp = new T.Vector3(), _f = new T.Vector3();
const _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3();
const _m = new T.Matrix4();
const _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), _pq = new T.Quaternion(), _tq = new T.Quaternion();
const _eu = new T.Euler();
const _ws = new T.Vector3();

function basisQuat(d, zsrc, out) {
  _y.copy(d).negate();
  _z.copy(zsrc).addScaledVector(d, -zsrc.dot(d));
  if (_z.lengthSq() < 1e-8) {
    _z.set(0, 0, 1).addScaledVector(d, -d.z);
    if (_z.lengthSq() < 1e-8) _z.set(1, 0, 0).addScaledVector(d, -d.x);
  }
  _z.normalize();
  _x.crossVectors(_y, _z);
  _m.makeBasis(_x, _y, _z);
  return out.setFromRotationMatrix(_m);
}

const V3 = a => new T.Vector3(a[0], a[1], a[2]);

class Char {
  constructor(o) {
    o = o || {};
    this.opts = { skin: o.skin || '#f2c14e', shorts: o.shorts || '#2a6fdb', hair: o.hair || '#3b2a1a' };
    this.m = {}; this.pump = {};
    this.mT = {};
    MUSCLES.forEach(k => { this.m[k] = this.mT[k] = (o.m && o.m[k]) || 0; this.pump[k] = 0; });
    this.faceStyle = (o.face | 0) % FACES.length;
    this.dim = {};
    this.faceKind = 'smile';
    this.dirty = true;
    this.root = new T.Group();
    this.root.rotation.order = 'YXZ';
    this._build();
    this._initCaps();
    this._initBlobs();
    this.sz = 1;
    this.applyMuscles();
  }

  _part(name, parent, matr) {
    const d = B.parts[name];
    const g = new T.BufferGeometry();
    const pos = new Float32Array(d.p);
    g.setAttribute('position', new T.BufferAttribute(pos.slice(), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(d.n), 3));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(d.u), 2));
    g.setIndex(d.i);
    const mesh = new T.Mesh(g, matr || this.mat);
    mesh.castShadow = true; mesh.frustumCulled = false;
    parent.add(mesh);
    const rec = { mesh, rest: pos, cz: d.cz, geo: g };
    this.parts[name] = rec;
    return rec;
  }

  _build() {
    const O = this.opts, R = this.root, J = B.J;
    this.faceCv = document.createElement('canvas'); this.faceCv.width = this.faceCv.height = 512;
    this.faceTex = new T.CanvasTexture(this.faceCv);
    this.faceTex.flipY = false; this.faceTex.anisotropy = 4;
    drawFace(this.faceCv.getContext('2d'), 'smile', this.faceStyle);
    this.mat = new T.MeshLambertMaterial({ color: O.skin, map: this.faceTex, side: T.DoubleSide });
    this.mShorts = new T.MeshLambertMaterial({ color: O.shorts });
    this.mHair = new T.MeshLambertMaterial({ color: O.hair });
    this.mShoe = new T.MeshLambertMaterial({ color: 0xf2f2f2 });
    this.mSkin = new T.MeshLambertMaterial({ color: O.skin });
    this.parts = {};

    const tp = this.torso = new T.Group(); R.add(tp);
    this._part('torso', tp);
    this.waist = new T.Mesh(new T.BoxGeometry(1, 1, 1), this.mShorts); this.waist.castShadow = true; tp.add(this.waist);

    const head = this.head = new T.Group(); head.position.set(J.head[0], J.head[1], J.head[2]); tp.add(head);
    this._part('head', head);
    const hairTop = new T.Mesh(new T.BoxGeometry(1.3, .34, 1.3), this.mHair); hairTop.position.set(0, 1.02, 0);
    const hairBack = new T.Mesh(new T.BoxGeometry(1.3, .75, .3), this.mHair); hairBack.position.set(0, .72, -.58);
    const hairFront = new T.Mesh(new T.BoxGeometry(1.3, .1, .3), this.mHair); hairFront.position.set(0, 1.0, .5);
    [hairTop, hairBack, hairFront].forEach(m => { m.castShadow = true; head.add(m); });

    this.arms = [];
    [0, 1].forEach(s => {
      const A = J['arm' + s];
      const up = new T.Group(); up.position.set(A.sh[0], A.sh[1], A.sh[2]); tp.add(up);
      const a = { s: s ? -1 : 1, up, L1: A.L1, L2: A.L2, x0: A.sh[0] };
      this._part('armU' + s, up);
      const lo = a.lo = new T.Group(); lo.position.set(A.elb[0], A.elb[1], A.elb[2]); up.add(lo);
      this._part('armL' + s, lo);
      a.hand = new T.Object3D(); a.hand.position.set(A.hand[0], A.hand[1], A.hand[2]); lo.add(a.hand);
      this.arms.push(a);
    });

    this.legs = [];
    [0, 1].forEach(s => {
      const Lg = J['leg' + s];
      const up = new T.Group(); up.position.set(Lg.hip[0], Lg.hip[1], Lg.hip[2]); R.add(up);
      const l = { s: s ? -1 : 1, up, L1: Lg.L1, L2: Lg.L2, x0: Lg.hip[0] };
      this._part('legU' + s, up);
      l.short = new T.Mesh(new T.BoxGeometry(1, 1, 1), this.mShorts); l.short.castShadow = true; up.add(l.short);
      const lo = l.lo = new T.Group(); lo.position.set(Lg.knee[0], Lg.knee[1], Lg.knee[2]); up.add(lo);
      this._part('legL' + s, lo);
      const foot = l.foot = new T.Group(); foot.position.set(Lg.ankle[0], Lg.ankle[1], Lg.ankle[2]); lo.add(foot);
      this._part('foot' + s, foot, this.mShoe);
      this.legs.push(l);
    });
  }

  setColors(skin, shorts, hair) {
    if (skin) { this.opts.skin = skin; this.mat.color.set(skin); this.mSkin.color.set(skin); }
    if (shorts) { this.opts.shorts = shorts; this.mShorts.color.set(shorts); }
    if (hair) { this.opts.hair = hair; this.mHair.color.set(hair); }
  }
  setFace(kind, force) {
    if (kind === this.faceKind && !force) return;
    this.faceKind = kind;
    drawFace(this.faceCv.getContext('2d'), kind, this.faceStyle);
    this.faceTex.needsUpdate = true;
  }
  setFaceStyle(i) { i = (i | 0) % FACES.length; if (i === this.faceStyle) return; this.faceStyle = i; this.setFace(this.faceKind, true); }
  // músculos crescem suavemente até o novo valor (snap = true: instantâneo)
  setMuscles(m, snap) { MUSCLES.forEach(k => { this.mT[k] = m[k] || 0; if (snap) this.m[k] = this.mT[k]; }); this.dirty = true; }
  pumpUp(keys, amt) { keys.forEach(k => { this.pump[k] = Math.min(.14, this.pump[k] + amt); }); this.dirty = true; }
  tick(dt) {
    let any = false;
    const kk = Math.min(1, dt * 3.5);
    for (const k of MUSCLES) {
      if (this.pump[k] > 0) { this.pump[k] = Math.max(0, this.pump[k] - dt * .0018); any = true; }
      const df = this.mT[k] - this.m[k];
      if (df !== 0) { this.m[k] = Math.abs(df) < 4e-4 ? this.mT[k] : this.m[k] + df * kk; any = true; }
    }
    if (any || this.dirty) this.applyMuscles();
  }

  /* deforma os vértices de um segmento: sx = largura, sf = frente (+Z), sb = costas (-Z) em função de y */
  _def(name, fn) {
    const r = this.parts[name], a = r.geo.attributes.position.array, s = r.rest, cz = r.cz;
    const sc = [0, 0, 0];
    for (let i = 0; i < a.length; i += 3) {
      const y = s[i + 1];
      fn(y, sc);
      const z = s[i + 2] - cz;
      a[i] = s[i] * sc[0];
      a[i + 1] = y;
      a[i + 2] = cz + z * (z > 0 ? sc[1] : sc[2]);
    }
    r.geo.attributes.position.needsUpdate = true;
  }
  _ext(name, f) { // extremos de z numa faixa de y
    const a = this.parts[name].geo.attributes.position.array;
    let mx = -9, mn = 9;
    for (let i = 0; i < a.length; i += 3) if (f(a[i + 1])) { if (a[i + 2] > mx) mx = a[i + 2]; if (a[i + 2] < mn) mn = a[i + 2]; }
    return [mn, mx];
  }

  applyMuscles() {
    this.dirty = false;
    // crescimento com curva suave: aparece cedo e continua até o máximo
    const Mv = k => Math.pow(Math.max(0, Math.min(1.15, this.m[k] + this.pump[k])), .85);
    const pe = Mv('peito'), ba = Mv('costas'), de = Mv('ombros'), bi = Mv('biceps'), tr = Mv('triceps'), fo = Mv('antebraco');
    const ab = Mv('abdomen'), qu = Mv('quadriceps'), po = Mv('posterior'), ca = Mv('panturrilha');
    const tp = Mv('trapezio'), lo = Mv('lombar'), ob = Mv('obliquos');
    const pc = Mv('pescoco'), gl = Mv('gluteos'), ad = Mv('adutores'), se = Mv('serratil'), dp = Mv('ombrosPost');
    const D = this.dim, J = B.J;
    // base "magrinho", mas nenhuma parte fica menor que o modelo original em mais de ~10%
    const TB = .94, AB = .9, LB = .9;

    // tronco
    this._def('torso', (y, s) => {
      const cp = bump(y, 1.25, .62), ap = bump(y, .38, .5), bp = bump(y, 1.1, .75), gp = bump(y, .0, .4);
      s[0] = (TB + .1) + .3 * ba * bump(y, 1.05, .7) + .06 * pe * cp + .34 * ob * bump(y, .4, .38) + .2 * tp * bump(y, 1.7, .28) + .12 * se * bump(y, .8, .45) + .1 * gl * gp + .1 * dp * bump(y, 1.45, .3);
      s[1] = TB + .08 + .7 * pe * cp + .56 * ab * ap + .12 * ob * ap + .1 * se * bump(y, .8, .4);
      s[2] = TB + .08 + .7 * ba * bp + .75 * po * gp + .5 * gl * gp + .45 * lo * bump(y, .25, .45) + .2 * tp * bump(y, 1.65, .3) + .22 * dp * bump(y, 1.45, .3);
    });
    // braços
    const armU = (y, s) => {
      const t = cl(-y / .854, 0, 1), b = bump(t, .5, .62), dl = bump(t, .02, .45);
      s[0] = AB + .6 * ((bi + tr) / 2) * b + .66 * de * dl;
      s[1] = AB + .95 * bi * b + .6 * de * dl;
      s[2] = AB + 1.0 * tr * b + .6 * de * dl + .3 * dp * dl;
    };
    const armL = (y, s) => {
      const t = cl(-y / .75, 0, 1), fb = bump(t, .35, .62) * (y > -.9 ? 1 : 0) * cl((-.62 - y) / -.3 + 1, 0, 1);
      const hd = cl((-y - .85) / .25, 0, 1);                 // a mão cresce junto com o antebraço
      const k = (1 + (-.04 + .95 * fo) * fb) * (1 + .3 * fo * hd);
      s[0] = k; s[1] = k; s[2] = k;
    };
    const legU = (y, s) => {
      const t = cl(-y / 1.1, 0, 1), b = bump(t, .58, .6);
      s[0] = LB + .55 * ((qu + po) / 2) * b + .3 * ad * b;
      s[1] = LB + .95 * qu * b;
      s[2] = LB + .95 * po * b + .3 * gl * bump(t, .1, .35);
    };
    const legL = (y, s) => {
      const t = cl(-y / .64, 0, 1), b = bump(t, .3, .5);
      s[0] = LB + .1 + .5 * ca * b;
      s[1] = LB + .1 + .3 * ca * b;
      s[2] = LB + .1 + 1.1 * ca * b;
    };
    const foot = (y, s) => { s[0] = 1 + .22 * ca; s[1] = 1 + .14 * ca; s[2] = 1 + .06 * ca; };
    [0, 1].forEach(i => {
      this._def('armU' + i, armU); this._def('armL' + i, armL);
      this._def('legU' + i, legU); this._def('legL' + i, legL);
      this._def('foot' + i, foot);
    });

    // pescoço: a cabeça sobe e um cilindro de pele aparece por baixo dela
    const lift = .3 * pc;
    this.head.position.y = J.head[1] + lift;
    const nh = .08 + lift, nr = .27 + .24 * pc;
    this.neck.visible = pc > .03;
    this.neck.scale.set(nr, nh, nr * .95);
    this.neck.position.set(0, 1.7 + nh / 2, 0);

    // posições dos pivôs conforme a largura
    const dsh = Math.max(.17 * ba + .02, .3 * de * .5);
    this.arms.forEach(a => { a.up.position.x = a.x0 + (a.x0 > 0 ? 1 : -1) * dsh; });
    const dleg = .13 * ((qu + po) / 2) + .05 * ad;
    this.legs.forEach(l => { l.up.position.x = l.x0 + (l.x0 > 0 ? 1 : -1) * dleg; });

    // extremos reais (para poses)
    const cz = this.parts.torso.cz;
    const fc = this._ext('torso', y => y > .85 && y < 1.7)[1], fa = this._ext('torso', y => y > .1 && y < .8)[1];
    const bu = this._ext('torso', y => y > .5 && y < 1.7)[0], bg = this._ext('torso', y => y < .4)[0];
    D.frontChest = fc; D.frontAbs = fa; D.backUp = -bu; D.backLow = -bg;
    D.chestT = fc - .5; D.absT = fa - .5; D.backT = -bu - .5; D.gluteT = -bg - .5;
    D.lieT = Math.max(D.backT, D.gluteT);
    const tq = this._ext('legU0', y => y < -.1 && y > -.9);
    D.quadT = tq[1] - .5; D.hamT = -tq[0] - .5; D.thighT = (tq[1] - tq[0]);
    D.px = this.arms[0].up.position.x; D.legPx = this.legs[0].up.position.x;
    D.girth = Math.max(bi, tr, de, ba, pe, qu);

    // shorts / cintura (acompanham a musculatura)
    const wF = cz + (.6 - cz) * (TB + .08 + .45 * ab * bump(.15, .38, .5)) + .04;
    const wB = cz - (cz + .51) * (TB + .08 + .75 * po * bump(.15, 0, .4) + .5 * gl * bump(.15, 0, .4)) - .04;
    D.waistB = wB;
    this.waist.scale.set(1.86 * (TB + .1) + .08 + .1 * gl, .55, wF - wB);
    this.waist.position.set(0, .07, (wF + wB) / 2);
    this.legs.forEach(l => {
      const t = .25;
      const bb = bump(t, .58, .6), sx = LB + .55 * ((qu + po) / 2) * bb + .3 * ad * bb, sf = LB + .95 * qu * bb, sb = LB + .95 * po * bb + .3 * gl * bump(t, .1, .35);
      const czl = this.parts['legU0'].cz;
      const F = czl + (.38 - czl) * sf + .04, Bk = czl + (-.38 - czl) * sb - .04;
      l.short.scale.set(.76 * sx + .08, .72, F - Bk);
      l.short.position.set(0, -.2, (F + Bk) / 2);
    });
    this._caps();
    this._blobGrow();
  }



  /* ---------- volumes extras (peitoral, deltoide, trapézio, abdômen, glúteo, coxa, panturrilha, antebraço...) — elipsoides que crescem com o músculo ---------- */
  _initBlobs() {
    const geo = new T.SphereGeometry(1, 18, 12);
    this.blobs = [];
    const add = (parent, key, pos, base, grow, thr, mat) => {
      const m = new T.Mesh(geo, mat || this.mSkin); m.castShadow = true; m.frustumCulled = false; parent.add(m);
      this.blobs.push({ m, key, pos, base, grow, thr: thr || 0, parent });
    };
    const tp = this.torso;
    [1, -1].forEach(s => {
      add(tp, 'peito', [s * .37, 1.14, .38], [.1, .08, .06], [.3, .24, .2], .06);
      add(tp, 'peito', [s * .33, 1.4, .3], [.06, .04, .04], [.25, .12, .15], .3);          // peitoral superior
      add(tp, 'peito', [s * .32, .97, .36], [.06, .04, .04], [.24, .1, .13], .4);          // parte baixa
      add(tp, 'trapezio', [s * .3, 1.76, -.12], [.06, .05, .08], [.3, .3, .2], .05);
      add(tp, 'trapezio', [s * .16, 1.55, -.22], [.05, .08, .05], [.2, .28, .13], .3);
      add(tp, 'posterior', [s * .3, .02, -.34], [.14, .12, .06], [.18, .16, .22], .12);
      add(tp, 'gluteos', [s * .3, -.03, -.38], [.1, .1, .05], [.28, .24, .24], .06, this.mShorts);
      add(tp, 'obliquos', [s * .66, .46, .0], [.05, .2, .2], [.1, .08, .06], .12);
      add(tp, 'obliquos', [s * .6, .2, .1], [.04, .1, .1], [.12, .12, .1], .3);
      add(tp, 'costas', [s * .62, 1.0, -.3], [.06, .14, .08], [.28, .28, .1], .15);
      add(tp, 'costas', [s * .55, .66, -.34], [.05, .12, .06], [.22, .22, .08], .35);     // dorsal baixo ("asas")
      add(tp, 'costas', [s * .44, 1.3, -.38], [.05, .08, .05], [.2, .2, .1], .25);        // redondo maior
      add(tp, 'ombrosPost', [s * .56, 1.4, -.4], [.06, .06, .04], [.2, .14, .1], .06);    // deltoide posterior (costas)
    });
    [0, 1].forEach(i => {
      const ar = this.arms[i], lg = this.legs[i], sg = ar.x0 > 0 ? 1 : -1;
      add(ar.up, 'ombros', [0, -.12, 0], [.2, .16, .2], [.2, .17, .19], .04);
      add(ar.up, 'ombrosPost', [0, -.12, -.2], [.12, .12, .08], [.12, .12, .12], .06);
      add(ar.up, 'biceps', [0, -.5, .2], [.12, .2, .1], [.16, .12, .14], .1);
      add(ar.up, 'biceps', [0, -.38, .24], [.06, .08, .05], [.12, .1, .12], .35);          // pico do bíceps
      add(ar.up, 'triceps', [0, -.5, -.22], [.12, .2, .1], [.16, .12, .14], .1);
      add(ar.up, 'triceps', [sg * .14, -.42, -.2], [.06, .12, .05], [.1, .14, .1], .35);   // cabeça lateral
      add(ar.lo, 'antebraco', [0, -.38, .09], [.12, .26, .12], [.14, .1, .14], .06);
      add(ar.lo, 'antebraco', [0, -.2, .12], [.08, .1, .08], [.14, .1, .12], .3);
      add(lg.up, 'quadriceps', [0, -.78, .26], [.16, .26, .1], [.16, .12, .16], .08);
      add(lg.up, 'quadriceps', [sg * .2, -.72, .22], [.08, .2, .06], [.1, .12, .1], .3);   // vasto lateral
      add(lg.up, 'posterior', [0, -.78, -.3], [.14, .24, .08], [.14, .12, .14], .12);
      add(lg.up, 'adutores', [-sg * .2, -.78, .0], [.08, .26, .1], [.1, .12, .1], .06);
      add(lg.lo, 'panturrilha', [-.12, -.26, -.24], [.1, .18, .06], [.1, .1, .14], .06);
      add(lg.lo, 'panturrilha', [.12, -.26, -.24], [.1, .18, .06], [.1, .1, .14], .06);
    });
    add(tp, 'lombar', [0, .35, -.36], [.18, .3, .06], [.2, .1, .14], .1);
    // abdômen: reto abdominal em 4 fileiras x 2 colunas (oito gomos)
    [-1, 1].forEach(sx => [0, 1, 2, 3].forEach(r => add(tp, 'abdomen', [sx * .17, .85 - r * .14, .47], [.1, .06, .04], [.05, .035, .075 - r * .006], .2 + r * .05)));
    // serrátil: dentes ao lado das costelas
    [-1, 1].forEach(sx => [0, 1, 2].forEach(r => add(tp, 'serratil', [sx * (.5 - r * .03), .98 - r * .17, .3], [.05, .06, .05], [.07, .05, .08], .06 + r * .03)));
    // pescoço (cilindro que aparece por baixo da cabeça)
    this.neck = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 16), this.mSkin); this.neck.castShadow = true; this.neck.frustumCulled = false; tp.add(this.neck);
  }
  _blobGrow() {
    const Mv = k => Math.pow(Math.max(0, Math.min(1.15, this.m[k] + this.pump[k])), .85);
    for (const b of this.blobs) {
      const v = Mv(b.key), t = Math.max(0, (v - b.thr) / (1 - b.thr));
      const e = t * t * (3 - 2 * t);
      b.m.visible = e > .02;
      if (b.m.visible) {
        const D = this.dim; let z = b.pos[2];
        if (b.parent === this.torso && D.frontAbs !== undefined) {
          if (b.key === 'abdomen') z = D.frontAbs - .03;
          else if (b.key === 'peito') z = D.frontChest - (b.pos[1] > 1.3 ? .12 : b.pos[1] < 1.0 ? .1 : .07);
          else if (b.key === 'costas' || b.key === 'trapezio') z = -D.backUp + .07;
          else if (b.key === 'ombrosPost') z = -D.backUp + .06;
          else if (b.key === 'lombar') z = -(D.backUp + D.backLow) / 2 + .07;
          else if (b.key === 'posterior') z = -D.backLow + .07;
          else if (b.key === 'gluteos') z = D.waistB + .1;
          else if (b.key === 'obliquos' && b.pos[2] > .2) z = D.frontAbs - .22;
        }
        b.m.position.set(b.pos[0], b.pos[1], z); b.m.scale.set(b.base[0] * (.4 + .6 * e) + b.grow[0] * e, b.base[1] * (.4 + .6 * e) + b.grow[1] * e, b.base[2] * (.4 + .6 * e) + b.grow[2] * e); }
    }
  }

  /* ---------- tampas de junta: esferas de pele que preenchem as frestas nos cotovelos, joelhos etc. ---------- */
  _initCaps() {
    const J = B.J, geo = new T.SphereGeometry(1, 12, 9);
    this.caps = [];
    const sel = (part, f) => { const a = this.parts[part].rest, ids = []; for (let i = 0; i < a.length; i += 3) if (f(a[i + 1])) ids.push(i); return ids; };
    const add = (grp, srcs) => {
      const mesh = new T.Mesh(geo, this.mSkin); mesh.castShadow = true; mesh.frustumCulled = false; grp.add(mesh);
      this.caps.push({ mesh, srcs });
    };
    [0, 1].forEach(s => {
      const A = J['arm' + s], Lg = J['leg' + s];
      const arm = this.arms[s], leg = this.legs[s];
      add(arm.up, [{ p: 'armU' + s, ids: sel('armU' + s, y => y > -.12), off: [0, 0, 0] }]);
      add(arm.lo, [{ p: 'armU' + s, ids: sel('armU' + s, y => y < A.elb[1] + .1), off: A.elb }, { p: 'armL' + s, ids: sel('armL' + s, y => y > -.1), off: [0, 0, 0] }]);
      add(leg.up, [{ p: 'legU' + s, ids: sel('legU' + s, y => y > -.12), off: [0, 0, 0] }]);
      add(leg.lo, [{ p: 'legU' + s, ids: sel('legU' + s, y => y < Lg.knee[1] + .1), off: Lg.knee }, { p: 'legL' + s, ids: sel('legL' + s, y => y > -.1), off: [0, 0, 0] }]);
      add(leg.foot, [{ p: 'legL' + s, ids: sel('legL' + s, y => y < Lg.ankle[1] + .1), off: Lg.ankle }, { p: 'foot' + s, ids: sel('foot' + s, y => y > -.12), off: [0, 0, 0] }]);
    });
  }
  _caps() {
    for (const c of this.caps) {
      let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
      for (const sr of c.srcs) {
        const a = this.parts[sr.p].geo.attributes.position.array, o = sr.off;
        for (const i of sr.ids) {
          const x = a[i] - o[0], z = a[i + 2] - o[2];
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z;
        }
      }
      const hx = (x1 - x0) / 2 * .94, hz = (z1 - z0) / 2 * .94;
      c.mesh.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
      c.mesh.scale.set(hx, Math.min(hx, hz) * .98, hz);
    }
  }

  /* ---------- poses ---------- */
  place(x, y, z, yaw, rx) {
    this.root.position.set(x, y, z);
    this.root.rotation.set(rx || 0, yaw || 0, 0);
    this.root.updateMatrixWorld(true);
  }
  resetLimbs() {
    this.torso.rotation.set(0, 0, 0);
    this.head.rotation.set(0, 0, 0);
    this.arms.forEach(a => { a.up.rotation.set(0, 0, 0); a.lo.rotation.set(0, 0, 0); });
    this.legs.forEach(l => { l.up.rotation.set(0, 0, 0); l.lo.rotation.set(0, 0, 0); l.foot.rotation.set(0, 0, 0); });
  }
  fk(t, amp, run, time) {
    const s = Math.sin(t), c = Math.cos(t);
    const g = this.dim.girth || 0;
    const abd = .05 + .1 * g;
    const A = run ? 1.05 : .72;
    const L = this.legs, R = this.arms;
    // pernas: quadril + joelho dobra na fase de balanço + tornozelo mantém a sola quase plana
    const hip = [-s * A * amp, s * A * amp];
    const kn = [Math.max(0, c), Math.max(0, -c)].map((v, i) => amp * ((run ? 1.5 : .8) * Math.pow(v, .8) + (run ? .18 : .08) * (1 - v)));
    for (let i = 0; i < 2; i++) {
      L[i].up.rotation.set(hip[i], 0, (i ? -1 : 1) * .02 * amp);
      L[i].lo.rotation.set(kn[i], 0, 0);
      L[i].foot.rotation.set(-(hip[i] + kn[i]) * .55 + (run ? -.12 : 0) * amp, 0, 0);
    }
    // braços: ombro balança contra a perna; cotovelo flexiona mais quando o braço vai à frente
    const idle = (1 - amp) * .03 * Math.sin((time || 0) * 1.6);
    const sw = [s * A * .9 * amp + idle, -s * A * .9 * amp - idle];
    for (let i = 0; i < 2; i++) {
      const fw = Math.max(0, -sw[i]) / Math.max(.3, A * .9);
      R[i].up.rotation.set(sw[i], 0, (i ? -1 : 1) * (abd + .05 * amp * Math.abs(c)));
      R[i].lo.rotation.set(-(run ? 1.0 + .5 * fw : .12 + amp * (.2 + .5 * fw)) * (amp > .02 ? 1 : .3) - (1 - amp) * .1, 0, 0);
    }
    // tronco: torção contrária ao quadril, leve inclinação e balanço lateral; cabeça estabiliza
    const tw = -s * (run ? .3 : .17) * amp;
    this.torso.rotation.set(run ? .2 * amp : .03 * amp, tw, .035 * c * amp);
    this.head.rotation.set(-(run ? .12 : .02) * amp, -tw * .7, -.035 * c * amp);
  }

  _toWorld(v, out) { return this.root.parent ? this.root.parent.localToWorld(out.copy(v)) : out.copy(v); }
  _dirWorld(v, out) { return this.root.parent ? out.copy(v).transformDirection(this.root.parent.matrixWorld) : out.copy(v).normalize(); }
  _toLocal(v) { return this.root.parent ? this.root.parent.worldToLocal(v) : v; }

  _ik(limb, tgt, pole, leg) {
    const up = limb.up, lo = limb.lo;
    this.root.updateWorldMatrix(true, false);
    const ks = this.root.getWorldScale(_ws).x;     // personagem maior/menor: comprimento dos ossos acompanha
    const L1 = limb.L1 * ks, L2 = limb.L2 * ks;
    const sign = leg ? 1 : -1;
    up.getWorldPosition(_S);
    this._toWorld(tgt, _a);
    this._dirWorld(pole, _pp);
    _b.subVectors(_a, _S);
    let dist = _b.length();
    if (dist < 1e-5) { _b.set(0, -1, 0); dist = 1e-5; } else _b.multiplyScalar(1 / dist);
    const maxR = L1 + L2 - 1e-3, minR = Math.abs(L1 - L2) + 1e-2;
    dist = Math.min(maxR, Math.max(minR, dist));
    const aa = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(L1 * L1 - aa * aa, 0));
    _pp.addScaledVector(_b, -_pp.dot(_b));
    if (_pp.lengthSq() < 1e-6) { _pp.set(0, 0, 1).addScaledVector(_b, -_b.z); if (_pp.lengthSq() < 1e-6) _pp.set(1, 0, 0); }
    _pp.normalize();
    _E.copy(_S).addScaledVector(_b, aa).addScaledVector(_pp, h);
    _T2.copy(_S).addScaledVector(_b, dist);
    _d1.subVectors(_E, _S).normalize();
    _d2.subVectors(_T2, _E).normalize();
    _f.copy(_pp).multiplyScalar(sign);
    basisQuat(_d1, _f, _q1);
    up.parent.getWorldQuaternion(_pq);
    up.quaternion.copy(_pq).invert().multiply(_q1);
    basisQuat(_d2, _f, _q2);
    lo.quaternion.copy(_q1).invert().multiply(_q2);
  }
  reachArm(i, tgt, pole) { this.torso.updateWorldMatrix(true, false); this._ik(this.arms[i], tgt, pole, false); }
  // tgt = posição da SOLA do pé
  reachLeg(i, tgt, pole, flat) {
    this.root.updateWorldMatrix(true, false);
    const l = this.legs[i];
    this._ik(l, new T.Vector3(tgt.x, tgt.y + ANK * this.root.scale.x, tgt.z), pole, true);
    if (flat !== false) {
      l.lo.updateWorldMatrix(true, false);
      l.lo.getWorldQuaternion(_q1);
      const par = this.root.parent ? this.root.parent.getWorldQuaternion(_tq) : _tq.identity();
      _eu.setFromQuaternion(par, 'YXZ');
      const yaw = _eu.y + this.root.rotation.y;
      _q2.setFromEuler(_eu.set(0, yaw, 0));
      l.foot.quaternion.copy(_q1).invert().multiply(_q2);
    } else l.foot.rotation.set(.5, 0, 0);
  }
  sh(i) { this.torso.updateWorldMatrix(true, false); const v = this.arms[i].up.getWorldPosition(new T.Vector3()); return this._toLocal(v); }
  hand(i) { const v = this.arms[i].hand.getWorldPosition(new T.Vector3()); return this._toLocal(v); }
  tpt(x, y, z) { this.torso.updateWorldMatrix(true, false); return this._toLocal(this.torso.localToWorld(new T.Vector3(x, y, z))); }
  tdir(x, y, z) {
    this.torso.updateWorldMatrix(true, false);
    const v = new T.Vector3(x, y, z).transformDirection(this.torso.matrixWorld);
    if (this.root.parent) { const iq = this.root.parent.getWorldQuaternion(new T.Quaternion()).invert(); v.applyQuaternion(iq); }
    return v;
  }
  headWorld() { return this.head.localToWorld(new T.Vector3(0, 1.3, 0)); }

  _nodes() {
    if (this._nl) return this._nl;
    const l = [this.root, this.torso, this.head];
    this.arms.forEach(a => l.push(a.up, a.lo));
    this.legs.forEach(g => l.push(g.up, g.lo, g.foot));
    return (this._nl = l);
  }
  snapshot() { return this._nodes().map(n => ({ p: n.position.clone(), q: n.quaternion.clone() })); }
  blendFrom(snap, k) {
    const nl = this._nodes();
    for (let i = 0; i < nl.length; i++) {
      const n = nl[i], s = snap[i];
      _q1.copy(n.quaternion);
      n.quaternion.slerpQuaternions(s.q, _q1, k);
      if (i === 0) n.position.lerpVectors(s.p, n.position.clone(), k);
    }
    this.root.updateMatrixWorld(true);
  }
}

window.Rig = { Char, MUSCLES, MNAME, H0, ANK, SHY, FACES, faceThumb };
})();
