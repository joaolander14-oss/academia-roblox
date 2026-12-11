/* gym.js — a sala da academia e os equipamentos (modelo + pose do exercício + peso) */
(function () {
'use strict';
const T = THREE;
const V = (x, y, z) => new T.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const UP = V(0, 1, 0);

/* ---------- materiais / blocos ---------- */
const matCache = {};
function M(color, kind) {
  const key = color + (kind || '');
  if (matCache[key]) return matCache[key];
  let m;
  if (kind === 'chrome') m = new T.MeshPhongMaterial({ color, shininess: 90, specular: 0x888888 });
  else if (kind === 'basic') m = new T.MeshBasicMaterial({ color });
  else m = new T.MeshLambertMaterial({ color });
  return (matCache[key] = m);
}
function bx(parent, w, h, d, color, x, y, z, kind) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), M(color, kind));
  m.position.set(x || 0, y || 0, z || 0);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
// cilindro; axis: 'x'|'y'|'z'
function cy(parent, r, len, color, x, y, z, axis, kind, seg) {
  const g = new T.CylinderGeometry(r, r, len, seg || 16);
  if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
  const m = new T.Mesh(g, M(color, kind));
  m.position.set(x || 0, y || 0, z || 0);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
let FRAME = 0x2c3038, CHROME = 0xc9d0d8, PAD = 0x17181b, RED = 0xd23b32, BLUE = 0x2b6be0, YEL = 0xf2c230, GRAY = 0x7d858f, GREEN = 0x2fae55;
function setPalette(p) {
  if (!p) return;
  FRAME = p.FRAME; CHROME = p.CHROME; PAD = p.PAD; RED = p.RED; BLUE = p.BLUE; YEL = p.YEL; GRAY = p.GRAY || 0x7d858f; GREEN = p.GREEN;
}

class Cable {
  constructor(parent, color, r) {
    this.m = new T.Mesh(new T.CylinderGeometry(r || .05, r || .05, 1, 6), M(color || 0x15171a));
    parent.add(this.m);
  }
  set(a, b) {
    const d = new T.Vector3().subVectors(b, a), L = d.length();
    this.m.position.copy(a).addScaledVector(d, .5);
    this.m.scale.set(1, Math.max(L, 1e-3), 1);
    this.m.quaternion.setFromUnitVectors(UP, d.normalize());
  }
}

/* ---------- barras, anilhas, halteres, pilha ---------- */
const PLATES = [[25, 0xd23b32, .92, .3], [20, 0x2b6be0, .92, .27], [15, 0xf2c230, .84, .24], [10, 0x2fae55, .7, .22], [5, 0xf2f2f2, .52, .18], [2.5, 0x2a2a2a, .4, .14]];
const plateGeo = PLATES.map(p => { const g = new T.CylinderGeometry(p[2], p[2], p[3], 28); g.rotateZ(Math.PI / 2); return g; });
function plateList(perSide) {
  const out = [];
  PLATES.forEach((p, i) => { while (perSide >= p[0] - 1e-6) { out.push(i); perSide -= p[0]; } });
  return out;
}
function makeBarbell(len) {
  len = len || 7.6;
  const g = new T.Group();
  cy(g, .1, len, CHROME, 0, 0, 0, 'x', 'chrome', 10);
  [1, -1].forEach(s => cy(g, .15, 2.0, CHROME, s * 2.7, 0, 0, 'x', 'chrome', 12));
  const holder = new T.Group(); g.add(holder);
  g.setLoad = function (total) {
    while (holder.children.length) holder.remove(holder.children[0]);
    const per = Math.max(0, (total - 20) / 2);
    const list = plateList(per);
    [1, -1].forEach(s => {
      let x = 1.78;
      list.forEach(i => {
        const p = PLATES[i];
        const m = new T.Mesh(plateGeo[i], M(p[1]));
        m.castShadow = true;
        m.position.x = s * (x + p[3] / 2);
        holder.add(m);
        x += p[3] + .015;
      });
      cy(holder, .19, .12, 0x333333, s * (x + .08), 0, 0, 'x'); // trava
    });
  };
  g.setLoad(20);
  return g;
}
function makeDumbbell() {
  const g = new T.Group();
  cy(g, .08, 1.0, CHROME, 0, 0, 0, 'x', 'chrome', 8);
  const heads = [1, -1].map(s => {
    const m = cy(g, 1, .34, 0x34383f, s * .6, 0, 0, 'x', null, 6);
    return m;
  });
  g.setWeight = function (kg) {
    const r = .17 + .0085 * kg;
    heads.forEach(h => { h.scale.set(1, r, r); });
    heads[0].position.x = .6; heads[1].position.x = -.6;
  };
  g.setWeight(10);
  return g;
}
function makeStack(parent, x, z, sy) {
  const g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
  const H = 6.6;
  [-.85, .85].forEach(rx => cy(g, .07, H + .4, CHROME, rx, H / 2 + .2, 0, 'y', 'chrome', 8));
  bx(g, 2.3, .25, 1.9, FRAME, 0, .12, 0); bx(g, 2.3, .25, 1.9, FRAME, 0, H + .4, 0);
  const fixed = new T.Group(), moving = new T.Group(); g.add(fixed, moving);
  const plates = [];
  for (let i = 0; i < 20; i++) {
    const p = bx(g, 1.9, .26, 1.5, i % 2 ? 0x8a929c : 0x6a717b, 0, .4 + i * .3, 0);
    plates.push(p);
  }
  const pin = cy(g, .06, 2.2, RED, 0, 0, 0, 'z');
  let n = 5, lift = 0;
  function upd() {
    plates.forEach((p, i) => { (i >= 20 - n ? moving : fixed).add(p); });
    moving.position.y = lift;
    pin.position.set(0, .4 + (20 - n) * .3, 0);
    moving.add(pin);
  }
  g.setWeight = function (kg) { n = Math.max(1, Math.min(20, Math.round(kg / 5))); upd(); };
  g.setLift = function (l) { lift = Math.max(0, l); moving.position.y = lift; };
  g.top = function () { return V(x, .4 + 19 * .3 + .17 + lift, z); };
  g.setWeight(5);
  return g;
}

/* ---------- fábrica de estações ---------- */
const ease = t => .5 - .5 * Math.cos(Math.PI * t);

function base(id, name, o) {
  const st = Object.assign({
    id, name, group: new T.Group(), shares: {}, wtype: 'none', wmin: 0, wmax: 0, wstep: 1, wdef: 0, unit: 'kg',
    cap0: 0, capPer: 0, cost: 5, xp: 12, use: [0, 3], colliders: [], camDir: [.8, .6], camDist: 13, occ: null,
    setWeight() { }, pose() { }, enter() { }, leave() { }, ratioFixed: 0
  }, o || {});
  st.group.userData.station = st;
  return st;
}

/* ===== 1. SUPINO RETO ===== */
function stSupino() {
  const st = base('supino', 'Supino reto', {
    shares: { peito: 1, triceps: .55, ombros: .4 }, wtype: 'plate', wmin: 20, wmax: 300, wstep: 5, wdef: 20,
    cap0: 30, capPer: 9.2, cost: 7, use: [0, 3.9], camDir: [.9, .55], camDist: 12,
    colliders: [[-3.9, -4.6, 3.9, 2.3]]
  });
  const g = st.group;
  const padTop = 1.2;
  bx(g, 2.4, .35, 6.4, PAD, 0, padTop - .17, -1.3);
  bx(g, 2.5, .08, 6.5, RED, 0, padTop - .38, -1.3);
  [-2.6, 1.3].forEach(z => bx(g, .5, 1.05, .5, FRAME, 0, .5, z));
  bx(g, .5, 1.0, 5.2, FRAME, 0, .5, -1.0);
  // rack
  [1, -1].forEach(s => {
    bx(g, .36, 4.6, .36, FRAME, s * 2.2, 2.3, -2.5);
    bx(g, .36, .3, 1.4, FRAME, s * 2.2, .15, -2.5);
    bx(g, .3, .12, .8, CHROME, s * 2.2, 3.62, -2.0, 'chrome'); // gancho
    bx(g, .3, .5, .12, CHROME, s * 2.2, 3.85, -1.62, 'chrome');
  });
  bx(g, 4.8, .3, .3, FRAME, 0, 4.4, -2.5);
  bx(g, 9, .1, 7.4, 0x20242a, 0, .05, -1.2); // tapete
  const bar = makeBarbell(); g.add(bar);
  st.setWeight = w => bar.setLoad(w);
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    const ry = padTop + .5 + d.lieT + .02;
    c.place(0, ry, 0, 0, -Math.PI / 2);
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * .95, padTop + .02, 1.55), V(s * .2, 1, .4)); });
    const s0 = c.sh(0);
    const gx = Math.abs(s0.x) + .38;
    const top = s0.y + 1.72, bot = ry + .5 + d.chestT + .17;
    const y = lerp(top, bot, e), z = lerp(s0.z, s0.z + .3, e);
    c.reachArm(0, V(gx, y, z), V(.9, -.8, .2));
    c.reachArm(1, V(-gx, y, z), V(-.9, -.8, .2));
    bar.position.copy(c.hand(0)).add(c.hand(1)).multiplyScalar(.5);
  };
  st.leave = () => { bar.position.set(0, 3.9, -1.9); };
  st.leave();
  return st;
}

/* ===== 2. ROSCA DIRETA ===== */
function stRosca() {
  const st = base('rosca', 'Rosca direta (barra)', {
    shares: { biceps: 1, antebraco: .45 }, wtype: 'plate', wmin: 20, wmax: 120, wstep: 5, wdef: 20,
    cap0: 16, capPer: 3.8, cost: 4, use: [0, 3.2], camDir: [.9, .5], camDist: 11,
    colliders: [[-4, -2.4, 4, 1.6]]
  });
  const g = st.group;
  bx(g, 8.4, .14, 5.0, 0x20242a, 0, .07, -.2);
  bx(g, 8.4, .02, .3, YEL, 0, .15, 1.9, 'basic');
  // suporte de barras ao fundo
  [1, -1].forEach(s => { bx(g, .3, 3.2, .3, FRAME, s * 3.2, 1.6, -2.0); bx(g, .9, .2, .3, CHROME, s * 3.2, 2.7, -1.85, 'chrome'); });
  bx(g, 6.9, .25, .3, FRAME, 0, 3.2, -2.0);
  // árvore de anilhas
  cy(g, .12, 3.4, FRAME, -4.2, 1.7, -1.4, 'y');
  [[0, 0xd23b32], [.5, 0x2b6be0], [1, 0xf2c230]].forEach(a => cy(g, .75 - a[0] * .12, .24, a[1], -4.2, .6 + a[0] * 1.0, -1.4, 'y'));
  const bar = makeBarbell(6.2); g.add(bar);
  st.setWeight = w => bar.setLoad(w);
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    c.place(0, .14 + 2.0, .1, 0, 0);
    c.torso.rotation.x = -.08 * e;
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * (d.legPx + .02), .14, .1), V(s * .1, .2, 1)); });
    const s0 = c.sh(0);
    const gx = Math.abs(s0.x) + .05;
    const zDown = .75 + d.absT * .6 + d.thighT * .1, zUp = .85 + d.chestT + .15;
    const y = lerp(.14 + 2.0 - .05, .14 + 2.0 + 1.25, e);
    const z = lerp(zDown, zUp, e);
    c.reachArm(0, V(gx, y, z), V(0, -.35, -1));
    c.reachArm(1, V(-gx, y, z), V(0, -.35, -1));
    bar.position.copy(c.hand(0)).add(c.hand(1)).multiplyScalar(.5);
  };
  st.leave = () => { bar.position.set(0, 2.9, -1.8); };
  st.leave();
  return st;
}

/* ===== torre de cabos ===== */
function stTriceps() {
  const st = base('triceps', 'Tríceps na polia', {
    shares: { triceps: 1, antebraco: .2 }, wtype: 'stack', wmin: 5, wmax: 100, wstep: 5, wdef: 10,
    cap0: 14, capPer: 4.2, cost: 4, use: [0, 3], camDir: [.9, -.1], camDist: 11, camSide: true,
    colliders: [[-3.2, -4.4, 3.2, -1.2]]
  });
  const g = st.group;
  bx(g, 8, .14, 5.6, 0x20242a, 0, .07, -1);
  // torre
  [1, -1].forEach(s => bx(g, .4, 9.4, .4, FRAME, s * 1.4, 4.7, -1.5));
  bx(g, 3.2, .45, .45, FRAME, 0, 9.3, -1.5);
  bx(g, 3.4, .5, 3.4, FRAME, 0, .25, -3.0);
  bx(g, 3.2, 9.4, .2, 0x3a3f48, 0, 4.7, -4.2);
  bx(g, 3.0, 1.1, .1, RED, 0, 8.3, -1.28);
  const stack = makeStack(g, 0, -3.0);
  const pul = V(0, 8.9, -1.5), pul2 = V(0, 8.9, -3.0);
  cy(g, .28, .2, CHROME, 0, 8.9, -1.5, 'x', 'chrome'); cy(g, .28, .2, CHROME, 0, 8.9, -3.0, 'x', 'chrome');
  const cA = new Cable(g), cB = new Cable(g), cC = new Cable(g);
  const handle = new T.Group(); g.add(handle);
  cy(handle, .06, 1.2, CHROME, 0, 0, 0, 'x', 'chrome', 8);
  bx(handle, .16, .24, .16, 0x15171a, .0, .15, 0);
  let d0 = null;
  st.setWeight = w => stack.setWeight(w);
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    c.place(0, 2.0, .1, Math.PI, 0);
    c.torso.rotation.x = .16;
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * (d.legPx + .15), 0, .1), V(s * .1, .1, -1)); });
    const gx = .62;
    const yUp = 2.0 + 1.0, yDn = 2.0 - .02;
    const zUp = -(.95 + d.chestT * .9), zDn = -(.9 + d.absT);
    const y = lerp(yUp, yDn, e), z = lerp(zUp, zDn, e);
    c.reachArm(0, V(gx, y, z), V(.15, -.2, 1));
    c.reachArm(1, V(-gx, y, z), V(-.15, -.2, 1));
    const hm = c.hand(0).add(c.hand(1)).multiplyScalar(.5);
    handle.position.copy(hm);
    const dd = hm.distanceTo(pul);
    if (d0 === null) d0 = dd;
    stack.setLift(dd - d0);
    cA.set(pul, hm); cB.set(pul, pul2); cC.set(pul2, stack.top());
  };
  st.leave = () => {
    d0 = null;
    const hm = V(0, 3.3, -1.5);
    handle.position.copy(hm); stack.setLift(0);
    cA.set(pul, hm); cB.set(pul, pul2); cC.set(pul2, stack.top());
  };
  st.leave();
  return st;
}

/* ===== BARRA FIXA ===== */
function stBarraFixa() {
  const st = base('barrafixa', 'Barra fixa', {
    shares: { costas: 1, biceps: .5, antebraco: .3 }, wtype: 'none', ratioFixed: .72,
    cost: 6.5, xp: 13, use: [0, 3], camDir: [.7, .75], camDist: 14,
    colliders: [[-3.6, -.5, 3.6, 1.4]]
  });
  const g = st.group;
  bx(g, 9, .12, 4.6, 0x20242a, 0, .06, .5);
  [1, -1].forEach(s => { bx(g, .45, 7.4, .45, FRAME, s * 3.3, 3.7, .6); bx(g, .45, .3, 2.6, FRAME, s * 3.3, .15, .6); });
  cy(g, .12, 7.0, CHROME, 0, 7.05, .55, 'x', 'chrome', 10);
  bx(g, 6.5, .3, .3, FRAME, 0, 7.4, .6);
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    const py = lerp(3.25, 5.15, e);
    c.place(0, py, -.25, 0, 0);
    c.torso.rotation.x = -.12 * e;
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * .55, py - 1.55, -1.0), V(s * .1, -.1, 1), false); });
    const s0 = c.sh(0);
    const gx = Math.abs(s0.x) + .45;
    c.reachArm(0, V(gx, 7.05, .55), V(.5, -1, -.1));
    c.reachArm(1, V(-gx, 7.05, .55), V(-.5, -1, -.1));
  };
  return st;
}

/* ===== AGACHAMENTO ===== */
function stAgacho() {
  const st = base('agacho', 'Agachamento livre', {
    shares: { quadriceps: 1, posterior: .8, costas: .25 }, wtype: 'plate', wmin: 20, wmax: 280, wstep: 5, wdef: 20,
    cap0: 40, capPer: 10.5, cost: 9, xp: 13, use: [0, 3.4], camDir: [1, .4], camDist: 13,
    colliders: [[-4, -4.2, 4, -1.6]]
  });
  const g = st.group;
  bx(g, 9, .14, 6.4, 0x20242a, 0, .07, -.4);
  bx(g, 9, .04, .3, RED, 0, .16, 2.4, 'basic');
  [1, -1].forEach(s => {
    bx(g, .45, 6.0, .45, FRAME, s * 2.4, 3, -3.0);
    bx(g, .45, .3, 2.4, FRAME, s * 2.4, .15, -2.4);
    bx(g, .3, .12, .9, CHROME, s * 2.4, 4.4, -2.55, 'chrome');
    bx(g, .3, .5, .12, CHROME, s * 2.4, 4.62, -2.1, 'chrome');
    bx(g, .3, 1.1, 1.8, YEL, s * 2.4, 1.9, -1.3); // braços de segurança
  });
  bx(g, 5.2, .35, .35, FRAME, 0, 6.0, -3.0);
  const bar = makeBarbell(); g.add(bar);
  st.setWeight = w => bar.setLoad(w);
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    const fz = .15, fx = .9;
    const py = lerp(2.0, 1.1, e), pz = lerp(fz, fz - .8, e);
    c.place(0, py, pz, 0, 0);
    c.torso.rotation.x = lerp(.04, .55, e);
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * fx, 0, fz), V(s * .5, .25, 1)); });
    const by = 1.98 + .45 * c.m.costas, bz = -(.64 + .5 * c.m.costas);
    const bp = c.tpt(0, by, bz);
    const tgt0 = c.tpt(2.05, by, bz - .05), tgt1 = c.tpt(-2.05, by, bz - .05);
    c.reachArm(0, tgt0, c.tdir(.3, -1, -.6));
    c.reachArm(1, tgt1, c.tdir(-.3, -1, -.6));
    bar.position.copy(bp);
  };
  st.leave = () => { bar.position.set(0, 4.8, -2.4); };
  st.leave();
  return st;
}

/* ===== PANTURRILHA (halteres no degrau) ===== */
function stPanturrilha() {
  const st = base('panturrilha', 'Panturrilha em pé', {
    shares: { panturrilha: 1, quadriceps: .15 }, wtype: 'dumbbell', wmin: 4, wmax: 80, wstep: 2, wdef: 8,
    cap0: 12, capPer: 3.2, cost: 3, xp: 12, use: [0, 2.8], camDir: [.9, .5], camDist: 10,
    colliders: [[-2.8, -2.2, 2.8, 1.2]]
  });
  const g = st.group;
  bx(g, 7, .12, 5, 0x20242a, 0, .06, -.3);
  bx(g, 3.4, .5, 2.2, 0x353a43, 0, .37, 0);
  bx(g, 3.4, .05, .3, YEL, 0, .65, .95, 'basic');
  // rack de halteres ao fundo
  bx(g, 6, .3, 1.2, FRAME, 0, 1.4, -2.2);
  [1, -1].forEach(s => { bx(g, .3, 1.4, .3, FRAME, s * 2.9, .7, -2.2); });
  [0, 1, 2, 3, 4].forEach(i => { const d = makeDumbbell(); d.setWeight(4 + i * 6); d.position.set(-2.2 + i * 1.1, 1.8, -2.2); g.add(d); });
  const db = [makeDumbbell(), makeDumbbell()]; db.forEach(d => g.add(d));
  const h = .5;
  st.setWeight = w => db.forEach(d => d.setWeight(w));
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    const lift = .55 * e;
    c.place(0, h + 2.0 + lift, 0, 0, 0);
    [0, 1].forEach(i => {
      const s = i ? -1 : 1;
      c.reachLeg(i, V(s * (d.legPx + .12), h + lift, 0), V(0, 0, 1));
      c.legs[i].foot.rotation.set(.9 * e, 0, 0);
    });
    [0, 1].forEach(i => {
      const sp = c.sh(i);
      c.reachArm(i, V(sp.x + (i ? -.12 : .12), sp.y - 1.8, sp.z + .05), V(0, 0, -1));
      db[i].position.copy(c.hand(i));
    });
  };
  st.leave = () => { db[0].position.set(-.9, .9, -1.4); db[1].position.set(.9, .9, -1.4); };
  st.leave();
  return st;
}

/* ===== ENCOLHIMENTO (trapézio) ===== */
function stEncolhimento() {
  const st = base('encolhimento', 'Encolhimento (trapézio)', {
    shares: { trapezio: 1, ombros: .25, antebraco: .3 }, wtype: 'dumbbell', wmin: 4, wmax: 120, wstep: 2, wdef: 10,
    cap0: 14, capPer: 3.4, cost: 4, xp: 13, use: [0, 2.8], camDir: [.9, .5], camDist: 10,
    colliders: [[-2.8, -2.2, 2.8, 1.2]]
  });
  const g = st.group;
  bx(g, 7, .12, 5, 0x20242a, 0, .06, -.3);
  bx(g, 3.4, .5, 2.2, 0x353a43, 0, .37, 0);
  bx(g, 3.4, .05, .3, YEL, 0, .65, .95, 'basic');
  bx(g, 6, .3, 1.2, FRAME, 0, 1.4, -2.2);
  [1, -1].forEach(s => bx(g, .3, 1.4, .3, FRAME, s * 2.9, .7, -2.2));
  [0, 1, 2, 3, 4].forEach(i => { const d = makeDumbbell(); d.setWeight(10 + i * 14); d.position.set(-2.2 + i * 1.1, 1.8, -2.2); g.add(d); });
  const db = [makeDumbbell(), makeDumbbell()]; db.forEach(d => g.add(d));
  st.setWeight = w => db.forEach(d => d.setWeight(Math.min(w, 140)));
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    c.place(0, .5 + 2.0, 0, 0, 0);
    c.head.rotation.x = .08 * e;
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * (d.legPx + .12), .5, 0), V(0, 0, 1)); });
    [0, 1].forEach(i => {
      const sp = c.sh(i);
      c.reachArm(i, V(sp.x + (i ? -.12 : .12), sp.y - 1.9 + .5 * e, sp.z + .05), V(0, 0, -1));
      db[i].position.copy(c.hand(i));
    });
  };
  st.leave = () => { db[0].position.set(-.9, .9, -1.4); db[1].position.set(.9, .9, -1.4); };
  st.leave();
  return st;
}

/* ===== BOM DIA (lombar, barra nas costas) ===== */
function stBomDia() {
  const st = base('bomdia', 'Bom dia (lombar)', {
    shares: { lombar: 1, posterior: .45, costas: .25 }, wtype: 'plate', wmin: 20, wmax: 200, wstep: 5, wdef: 20,
    cap0: 20, capPer: 5.2, cost: 5.5, xp: 13, use: [0, 3.2], camDir: [.9, .5], camDist: 11,
    colliders: [[-4, -2.4, 4, 1.6]]
  });
  const g = st.group;
  bx(g, 8.4, .14, 5.0, 0x20242a, 0, .07, -.2);
  bx(g, 8.4, .02, .3, YEL, 0, .15, 1.9, 'basic');
  [1, -1].forEach(s => { bx(g, .3, 3.6, .3, FRAME, s * 3.2, 1.8, -2.0); bx(g, .9, .2, .3, CHROME, s * 3.2, 3.2, -1.85, 'chrome'); });
  bx(g, 6.9, .25, .3, FRAME, 0, 3.6, -2.0);
  const bar = makeBarbell(6.2); g.add(bar);
  st.setWeight = w => bar.setLoad(w);
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    c.place(0, .14 + 2.0, -.15 * e, 0, 0);
    c.torso.rotation.x = lerp(.02, 1.2, e);
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * (d.legPx + .02), .14, -.1), V(s * .1, .3, 1)); });
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachArm(i, c.tpt(s * 1.55, 1.78, -.42), c.tdir(s * .2, -.6, -1)); });
    bar.position.copy(c.hand(0)).add(c.hand(1)).multiplyScalar(.5);
  };
  st.leave = () => { bar.position.set(0, 3.3, -1.8); };
  st.leave();
  return st;
}

/* ===== FLEXÃO LATERAL (oblíquos) ===== */
function stObliquo() {
  const st = base('obliquo', 'Flexão lateral (oblíquos)', {
    shares: { obliquos: 1, abdomen: .3, lombar: .15 }, wtype: 'dumbbell', wmin: 4, wmax: 100, wstep: 2, wdef: 8,
    cap0: 10, capPer: 2.8, cost: 3.5, xp: 12, use: [0, 2.8], camDir: [.9, .55], camDist: 10,
    colliders: [[-2.4, -1.8, 2.4, 1.6]]
  });
  const g = st.group;
  bx(g, 6, .12, 5, 0x20242a, 0, .06, 0);
  bx(g, 3.2, .35, 3.2, 0x8a3fb8, 0, .3, 0);
  bx(g, 3.3, .05, .3, YEL, 0, .5, 1.5, 'basic');
  cy(g, .5, .5, 0x34383f, 2.6, .4, -1.8, 'z');
  const db = makeDumbbell(); g.add(db);
  st.setWeight = w => db.setWeight(Math.min(w, 140));
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    c.place(0, .5 + 2.0, 0, 0, 0);
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * (d.legPx + .35), .5, 0), V(0, 0, 1)); });
    c.torso.rotation.z = -.55 * e;
    const sp = c.sh(0);
    c.reachArm(0, c.tpt(1.35, 1.5 - 1.9, .08), c.tdir(.1, -1, 0));
    c.reachArm(1, c.tpt(-.5, 2.05, 0), c.tdir(-1, 0, -.6));
    db.position.copy(c.hand(0)); db.rotation.set(0, Math.PI / 2, 0);
  };
  st.leave = () => { db.position.set(2.2, .9, -.5); db.rotation.set(0, 0, 0); };
  st.leave();
  return st;
}

/* ===== ABDOMINAL ===== */
function stAbdominal() {
  const st = base('abdominal', 'Abdominal no banco', {
    shares: { abdomen: 1, posterior: .1 }, wtype: 'none', ratioFixed: .6,
    cost: 3, xp: 11, use: [0, 3.9], camDir: [.9, .5], camDist: 10,
    colliders: [[-2, -4.4, 2, 2.6]]
  });
  const g = st.group;
  const padTop = .5;
  bx(g, 8, .1, 8, 0x20242a, 0, .05, -.8);
  bx(g, 2.6, .3, 6.8, PAD, 0, padTop - .15, -.6);
  bx(g, 2.8, .1, 6.9, BLUE, 0, padTop - .35, -.6);
  [-2.2, 1.6].forEach(z => bx(g, .5, .3, .5, FRAME, 0, .15, z));
  bx(g, 3, .3, 1.3, 0x3a3f48, 0, .15, 3.7); // bola/mat
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    c.place(0, padTop + .5 + d.lieT + .02, 0, 0, -Math.PI / 2);
    c.torso.rotation.x = lerp(.02, 1.0, e);
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * .7, padTop + .02, 1.5), V(s * .1, 1, .3)); });
    [0, 1].forEach(i => {
      const s = i ? -1 : 1;
      c.reachArm(i, c.tpt(s * .62, 2.45, -.5), c.tdir(s * 1, .1, .5));
    });
    c.head.rotation.x = .35 * e;
  };
  return st;
}

/* ===== DESENVOLVIMENTO (halteres, sentado) ===== */
function stDesenv() {
  const st = base('desenv', 'Desenvolvimento (halteres)', {
    shares: { ombros: 1, triceps: .5, peito: .1 }, wtype: 'dumbbell', wmin: 4, wmax: 60, wstep: 2, wdef: 8,
    cap0: 9, capPer: 2.2, cost: 6, xp: 12, use: [0, 3], camDir: [.8, .6], camDist: 12,
    colliders: [[-2, -2.2, 2, 2.5]]
  });
  const g = st.group;
  bx(g, 7, .12, 6, 0x20242a, 0, .06, -.2);
  bx(g, 2.2, .35, 2.4, PAD, 0, .68, .3);
  bx(g, 2.3, .1, 2.5, GREEN, 0, .46, .3);
  bx(g, 2.2, 3.4, .35, PAD, 0, 2.6, -1.15);
  bx(g, .5, 1.1, .5, FRAME, 0, .5, .3);
  bx(g, .5, 3.4, .4, FRAME, 0, 2.2, -1.5);
  bx(g, .8, .3, 2.2, FRAME, 0, .15, -.4);
  const db = [makeDumbbell(), makeDumbbell()]; db.forEach(d => g.add(d));
  st.setWeight = w => db.forEach(d => d.setWeight(w));
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    const pz = -1.0 + .5 + d.backT;
    c.place(0, 1.35, pz, 0, 0);
    c.torso.rotation.x = -.06;
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * .85, 0, pz + 1.55), V(s * .1, .4, 1)); });
    [0, 1].forEach(i => {
      const s = i ? -1 : 1;
      const sp = c.sh(i);
      const lo = V(sp.x + s * .95, sp.y + .85, sp.z + .05), hi = V(sp.x + s * .3, sp.y + 1.78, sp.z + .1);
      const t = e;
      c.reachArm(i, V(lerp(lo.x, hi.x, t), lerp(lo.y, hi.y, t), lerp(lo.z, hi.z, t)), V(s * 1, -.9, -.2));
      db[i].position.copy(c.hand(i));
    });
  };
  st.leave = () => { db[0].position.set(-1.6, .9, 1.9); db[1].position.set(1.6, .9, 1.9); };
  st.leave();
  return st;
}

/* ===== PUXADA ALTA ===== */
function stPuxada() {
  const st = base('puxada', 'Puxada alta', {
    shares: { costas: 1, biceps: .4, antebraco: .2 }, wtype: 'stack', wmin: 5, wmax: 100, wstep: 5, wdef: 15,
    cap0: 20, capPer: 3.4, cost: 5, xp: 12, use: [0, 3.3], camDir: [.9, .5], camDist: 13,
    colliders: [[-3.2, -4.2, 3.2, 1.8]]
  });
  const g = st.group;
  bx(g, 8, .14, 8, 0x20242a, 0, .07, -.9);
  [1, -1].forEach(s => { bx(g, .4, 9.6, .4, FRAME, s * 2.9, 4.8, -.6); });
  bx(g, 6.2, .5, .5, FRAME, 0, 9.5, -.6);
  bx(g, 3.4, .5, 3.4, FRAME, 0, .25, -3.4);
  bx(g, 2.2, .35, 2.4, PAD, 0, .68, .1);
  bx(g, .5, .5, 3.4, FRAME, 0, .25, -1.3);
  bx(g, .5, 1.1, .5, FRAME, 0, .5, .1);
  [1, -1].forEach(s => bx(g, .8, .4, 1.2, PAD, s * 1.2, 2.0, 1.15)); // apoio das coxas
  bx(g, .4, 1.6, .4, FRAME, 1.2, 1.2, 1.15); bx(g, .4, 1.6, .4, FRAME, -1.2, 1.2, 1.15);
  const stack = makeStack(g, 0, -3.4);
  const pul = V(0, 9.1, .45), pul2 = V(0, 9.1, -3.4);
  cy(g, .3, .22, CHROME, 0, 9.1, .45, 'x', 'chrome'); cy(g, .3, .22, CHROME, 0, 9.1, -3.4, 'x', 'chrome');
  const cA = new Cable(g), cB = new Cable(g), cC = new Cable(g), cL = new Cable(g, 0x15171a, .04), cR = new Cable(g, 0x15171a, .04);
  const bar = new T.Group(); g.add(bar);
  cy(bar, .09, 5.0, CHROME, 0, 0, 0, 'x', 'chrome', 10);
  [1, -1].forEach(s => cy(bar, .1, .9, 0x15171a, s * 2.1, 0, 0, 'x', null, 10));
  let d0 = null;
  st.setWeight = w => stack.setWeight(w);
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    c.place(0, 1.35, -.1, 0, 0);
    c.torso.rotation.x = -.18 - .12 * e;
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * .85, 0, 1.65), V(s * .1, .5, 1)); });
    const s0 = c.sh(0);
    const gx = Math.abs(s0.x) + 1.0;
    const yTop = s0.y + 1.72, yBot = s0.y - .3;
    const y = lerp(yTop, yBot, e), z = lerp(s0.z + .45, s0.z + .5 + d.chestT * .8, e);
    c.reachArm(0, V(gx, y, z), V(.4, -1, -.7));
    c.reachArm(1, V(-gx, y, z), V(-.4, -1, -.7));
    const hm = c.hand(0).add(c.hand(1)).multiplyScalar(.5);
    bar.position.copy(hm);
    const dd = hm.distanceTo(pul);
    if (d0 === null) d0 = dd;
    stack.setLift(dd - d0);
    cA.set(pul, hm); cB.set(pul, pul2); cC.set(pul2, stack.top());
  };
  st.leave = () => {
    d0 = null;
    const hm = V(0, 6.6, .9);
    bar.position.copy(hm); stack.setLift(0);
    cA.set(pul, hm); cB.set(pul, pul2); cC.set(pul2, stack.top());
  };
  st.leave();
  return st;
}

/* ===== LEVANTAMENTO TERRA ===== */
function stTerra() {
  const st = base('terra', 'Levantamento terra', {
    shares: { costas: .8, posterior: 1, antebraco: .5, quadriceps: .35 }, wtype: 'plate', wmin: 20, wmax: 300, wstep: 5, wdef: 20,
    cap0: 50, capPer: 11.5, cost: 10, xp: 13, use: [0, 3.2], camDir: [1, .35], camDist: 12.5,
    colliders: [[-4.6, -3, 4.6, 0]]
  });
  const g = st.group;
  const plat = .16;
  bx(g, 9.4, plat, 5.6, 0x6b4a2b, 0, plat / 2, .3);
  bx(g, 3.0, plat + .02, 5.6, 0x7b5733, 0, plat / 2, .3);
  bx(g, .8, .4, .5, 0xffffff, 3.6, .35, -1.8); // giz
  const bar = makeBarbell(); g.add(bar);
  st.setWeight = w => bar.setLoad(w);
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    const k = ease(Math.min(1, e));
    const th = lerp(.85, .03, k);
    const by = lerp(.92, 2.0, k) + plat;
    const bz = lerp(.78, .62 + d.quadT + d.thighT * .35, k);
    const py = lerp(1.55, 2.0, k) + plat, pz = lerp(-.62, .2, k);
    c.place(0, py, pz, 0, 0);
    c.torso.rotation.x = th;
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * .85, plat, .22), V(s * .3, .2, 1)); });
    const sx = d.px;
    c.reachArm(0, V(sx + .04, by, bz), V(0, .1, -1));
    c.reachArm(1, V(-sx - .04, by, bz), V(0, .1, -1));
    bar.position.copy(c.hand(0)).add(c.hand(1)).multiplyScalar(.5);
    if (bar.position.y < .92 + plat) bar.position.y = .92 + plat;
  };
  st.leave = () => { bar.position.set(0, .92 + plat, .78); };
  st.leave();
  return st;
}

/* ===== ROSCA DE PUNHO ===== */
function stPunho() {
  const st = base('punho', 'Rosca de punho (antebraço)', {
    shares: { antebraco: 1 }, wtype: 'dumbbell', wmin: 2, wmax: 40, wstep: 2, wdef: 4,
    cap0: 6, capPer: 1.4, cost: 2.5, xp: 12, use: [0, 3.4], camDir: [.9, .6], camDist: 9,
    colliders: [[-1.8, -1.6, 1.8, 2.6]]
  });
  const g = st.group;
  bx(g, 6, .12, 6, 0x20242a, 0, .06, 0);
  bx(g, 2.4, .35, 2.6, PAD, 0, .68, 0);
  bx(g, 2.5, .1, 2.7, YEL, 0, .46, 0);
  bx(g, .5, 1.0, .5, FRAME, 0, .5, 0);
  bx(g, 1.4, .3, .4, FRAME, 0, .15, 0);
  const db = [makeDumbbell(), makeDumbbell()]; db.forEach(d => g.add(d));
  st.setWeight = w => db.forEach(d => d.setWeight(w));
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    c.place(0, 1.35, 0, 0, 0);
    c.torso.rotation.x = .5;
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * .7, 0, 1.45), V(s * .1, .4, 1)); });
    [0, 1].forEach(i => {
      const s = i ? -1 : 1;
      c.reachArm(i, V(s * .75, 2.02 + .4 * e + d.thighT * .15, 1.95), V(s * .15, -1, -.2));
      db[i].position.copy(c.hand(i));
    });
  };
  st.leave = () => { db[0].position.set(-.9, .9, 1.9); db[1].position.set(.9, .9, 1.9); };
  st.leave();
  return st;
}

/* ===== ESTEIRA ===== */
function stEsteira(idx) {
  const st = base('esteira' + idx, 'Esteira', {
    shares: { panturrilha: .35, quadriceps: .25 }, wtype: 'speed', wmin: 4, wmax: 18, wstep: 1, wdef: 6, unit: 'km/h',
    cost: 0, use: [0, 3.2], camDir: [.9, .4], camDist: 10, continuous: true, endurance: true,
    colliders: [[-1.6, -3.4, 1.6, 3]]
  });
  const g = st.group;
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
  const cg = cv.getContext('2d');
  cg.fillStyle = '#25282d'; cg.fillRect(0, 0, 64, 256);
  cg.fillStyle = '#34383f'; for (let i = 0; i < 8; i++) cg.fillRect(0, i * 32, 64, 14);
  const bt = new T.CanvasTexture(cv); bt.wrapS = bt.wrapT = T.RepeatWrapping; bt.repeat.set(1, 3);
  bx(g, 2.8, .35, 6.6, FRAME, 0, .4, .2);
  const belt = new T.Mesh(new T.PlaneGeometry(2.3, 6.2), new T.MeshLambertMaterial({ map: bt }));
  belt.rotation.x = -Math.PI / 2; belt.position.set(0, .58, .2); belt.receiveShadow = true; g.add(belt);
  [1, -1].forEach(s => { bx(g, .2, .5, 6.6, 0x555b66, s * 1.4, .65, .2); bx(g, .22, 3.2, .22, FRAME, s * 1.5, 2.1, -2.6); });
  bx(g, 3.2, 1.2, .5, 0x1a1c20, 0, 4.0, -2.8);
  bx(g, 2.6, .8, .08, 0x38c3ff, 0, 4.1, -2.53, 'basic');
  [1, -1].forEach(s => bx(g, .18, .18, 2.6, CHROME, s * 1.5, 3.2, -1.4, 'chrome'));
  let off = 0, spd = 6, ph = 0;
  st.setWeight = w => { spd = w; };
  st.pose = (c, t, dt) => {
    const d = c.dim;
    const run = spd >= 9;
    ph += (dt || 0) * (spd * .75 + 4.5);
    off += (dt || 0) * spd * .16;
    bt.offset.y = off;
    c.resetLimbs();
    c.fk(ph, 1, run, ph);
    const bob = Math.abs(Math.sin(ph)) * (run ? .22 : .1);
    c.place(0, .58 + 2.0 + bob - (run ? .05 : 0), .1, Math.PI, 0);
    c.torso.rotation.x = run ? .2 : .06;
    // mão no corrimão no andar leve
    if (!run) {
      c.arms[0].up.rotation.set(-.5 + Math.sin(ph) * .0, 0, .1); c.arms[1].up.rotation.set(-.5, 0, -.1);
      c.arms[0].lo.rotation.set(-.2, 0, 0); c.arms[1].lo.rotation.set(-.2, 0, 0);
    }
  };
  return st;
}


/* ===== ALONGAMENTO / MOBILIDADE (articulações e tendões) ===== */
function stAlongamento() {
  const st = base('alonga', 'Alongamento e mobilidade', {
    shares: { posterior: .15 }, wtype: 'none', ratioFixed: .55, extra: { tendoes: .8, articulacoes: 1.1 },
    cost: 2, xp: 10, use: [0, 3.2], camDir: [.9, .7], camDist: 9,
    colliders: [[-2.2, -2.6, 2.2, 2.8]]
  });
  const g = st.group;
  bx(g, 5.4, .1, 6.4, 0x20242a, 0, .05, .2);
  bx(g, 3.2, .14, 5.4, 0x8a3fb8, 0, .17, .2);
  bx(g, 3.3, .04, .3, 0xffffff, 0, .26, 2.7, 'basic');
  cy(g, .45, 3.2, 0x2fae55, 3.4, .45, -2.2, 'z');           // rolo de espuma
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    c.place(0, .24 + 1.02 + (d.thighT || 0) * .5, -1.1, 0, 0);
    c.torso.rotation.x = lerp(.05, 1.15, e);
    c.head.rotation.x = .25 * e;
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * .6, .5, .95), V(s * .1, 1, 0)); });
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachArm(i, V(s * .55, lerp(1.5, .65, e), lerp(-.2, .85, e)), V(s * 1, .3, -.3)); });
  };
  return st;
}

/* ===== BEBEDOURO ===== */
function stAgua() {
  const st = base('agua', 'Bebedouro', { kind: 'water', use: [0, 2.4], colliders: [[-1.2, -1.2, 1.2, 1.2]] });
  const g = st.group;
  bx(g, 2, 3.2, 1.6, 0xdfe6ee, 0, 1.6, 0);
  bx(g, 2.05, .3, 1.65, 0x2b6be0, 0, 3.3, 0);
  const bottle = cy(g, .75, 2.2, 0x8fd3ff, 0, 4.5, 0, 'y'); bottle.material = new T.MeshPhongMaterial({ color: 0x8fd3ff, transparent: true, opacity: .55, shininess: 80 });
  cy(g, .35, .35, 0x2b6be0, 0, 5.7, 0, 'y');
  bx(g, .4, .3, .5, 0x2b6be0, 0, 2.3, .85);
  bx(g, 1.4, .08, .8, 0x9aa4af, 0, 1.5, .85);
  return st;
}

/* ---------- decoração e sala ---------- */
function canvasTex(w, h, draw, rep) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new T.CanvasTexture(cv);
  t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function poster(scene, text, sub, x, y, z, ry, w, h, c1, c2) {
  const tex = canvasTex(512, Math.round(512 * h / w), (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.95)'; g.textAlign = 'center'; g.font = '900 ' + Math.round(W / (text.length * .66 + 2)) + 'px Arial Black, Arial';
    g.fillText(text, W / 2, H * .5);
    g.font = '700 ' + Math.round(W / 14) + 'px Arial'; g.fillStyle = 'rgba(255,255,255,.8)';
    g.fillText(sub, W / 2, H * .72);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 8; g.strokeRect(8, 8, W - 16, H - 16);
  });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }));
  m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
  return m;
}

function buildRoom(scene, th) {
  th = th || {};
  const FL = th.floor || ['#4a4e55', '#42464d'], WD = th.wood || ['#b98a54', '#c4955d', '#ad7f4a'];
  const W = 80, D = 56, H = 17;
  const room = new T.Group(); scene.add(room);
  // piso
  const floorTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = FL[0]; g.fillRect(0, 0, w, h);
    g.fillStyle = FL[1]; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
    g.strokeRect(w / 2, 0, 1, h); g.strokeRect(0, h / 2, w, 1);
    for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(255,255,255,' + Math.random() * .05 + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  }, [W / 8, D / 8]);
  const floor = new T.Mesh(new T.PlaneGeometry(W, D), new T.MeshLambertMaterial({ map: floorTex }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; room.add(floor);
  // faixa de piso central (madeira)
  const wood = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = WD[0]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? WD[1] : WD[2]; g.fillRect(0, i * 32, w, 30); }
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 8; i++) g.fillRect(0, i * 32 + 30, w, 2);
  }, [5, 2.2]);
  const wf = new T.Mesh(new T.PlaneGeometry(40, 17), new T.MeshLambertMaterial({ map: wood }));
  wf.rotation.x = -Math.PI / 2; wf.position.set(0, .02, 3); wf.receiveShadow = true; room.add(wf);
  const wfb = new T.Mesh(new T.PlaneGeometry(40.6, 17.6), new T.MeshBasicMaterial({ color: 0x1f2227 }));
  wfb.rotation.x = -Math.PI / 2; wfb.position.set(0, .015, 3); room.add(wfb);

  // paredes
  const wallTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e9edf2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2c5fb8'; g.fillRect(0, h * .78, w, h * .22);
    g.fillStyle = '#f2c230'; g.fillRect(0, h * .76, w, h * .02);
  }, null);
  function wall(w, x, z, ry) {
    const t = wallTex.clone(); t.needsUpdate = true; t.wrapS = T.RepeatWrapping; t.repeat.set(w / 14, 1);
    const m = new T.Mesh(new T.PlaneGeometry(w, H), new T.MeshLambertMaterial({ map: t }));
    m.position.set(x, H / 2, z); m.rotation.y = ry; m.receiveShadow = true; room.add(m); return m;
  }
  // teto
  const ceil = new T.Mesh(new T.PlaneGeometry(W, D), new T.MeshBasicMaterial({ color: th.ceil || 0xd9dde3, side: T.DoubleSide }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = H; room.add(ceil);
  for (let x = -30; x <= 30; x += 15) for (let z = -18; z <= 18; z += 12) {
    const l = new T.Mesh(new T.PlaneGeometry(8, 1.6), new T.MeshBasicMaterial({ color: 0xffffff }));
    l.rotation.x = Math.PI / 2; l.position.set(x, H - .05, z); room.add(l);
  }
  for (let x = -40; x <= 40; x += 20) bx(room, .6, .8, D, 0x9aa1ab, x, H - .4, 0);

  // espelhos (paredes laterais) e janelas (parede frontal)
  function mirror(x, z, ry, w) {
    const m = new T.Mesh(new T.PlaneGeometry(w, 6.5), new T.MeshPhongMaterial({ color: 0xaecfe8, shininess: 100, specular: 0xffffff, transparent: true, opacity: .8 }));
    m.position.set(x, 5.2, z); m.rotation.y = ry; room.add(m);
    const f = new T.Mesh(new T.PlaneGeometry(w + .4, 6.9), new T.MeshBasicMaterial({ color: 0x20242a }));
    f.position.set(x + Math.sin(ry) * -.02, 5.2, z + Math.cos(ry) * -.02); f.rotation.y = ry; room.add(f);
  }
  [-18, 18].forEach(z => { mirror(-W / 2 + .05, z, Math.PI / 2, 14); });
  [-18, 18].forEach(x => { mirror(x, D / 2 - .05, Math.PI, 14); });
  const PS = th.posters || { title: ['BLOCO GYM', 'academia oficial dos blocos', '#1f4fb5', '#0e2a66'], p: [['NO PAIN', 'NO GAIN', '#c0392b', '#7d1f17'], ['NO PAIN', 'NO GAIN', '#c0392b', '#7d1f17'], ['RESISTÊNCIA', 'treine, descanse, evolua', '#1c8f4a', '#0e5a2c'], ['LEG DAY', 'nunca pule!', '#7a3fb8', '#3f1f66'], ['MAIS UM!', 'só mais uma repetição', '#e08a00', '#8a4d00']] };
  poster(room, PS.p[0][0], PS.p[0][1], -30, 7.5, -D / 2 + .05, 0, 8, 5, PS.p[0][2], PS.p[0][3]);
  poster(room, PS.p[1][0], PS.p[1][1], 30, 7.5, -D / 2 + .05, 0, 8, 5, PS.p[1][2], PS.p[1][3]);
  poster(room, PS.title[0], PS.title[1], 0, 11, -D / 2 + .05, 0, 22, 4.5, PS.title[2], PS.title[3]);
  poster(room, PS.p[2][0], PS.p[2][1], 18, 9.5, -D / 2 + .05, 0, 9, 4, PS.p[2][2], PS.p[2][3]);
  poster(room, PS.p[3][0], PS.p[3][1], -18, 9.5, -D / 2 + .05, 0, 9, 4, PS.p[3][2], PS.p[3][3]);
  poster(room, PS.p[4][0], PS.p[4][1], W / 2 - .05, 9, -6, -Math.PI / 2, 8, 4.5, PS.p[4][2], PS.p[4][3]);
  // decoração: halterofilista de parede, plantas e bancos
  function plant(x, z) { cy(room, .8, 1.2, 0x8b5a2b, x, .6, z, 'y'); const b = new T.Mesh(new T.SphereGeometry(1.3, 10, 8), M(0x2f9a45)); b.position.set(x, 2.2, z); b.castShadow = true; room.add(b); }
  plant(-37, 25); plant(37, 25); plant(-37, -26); plant(0, -26.4);
  // racks de halteres decorativos (parede frontal)
  [-22, -10, 10, 22].forEach(x => {
    bx(room, 6, .3, 1.5, FRAME, x, 1.7, 26.9); [1, -1].forEach(s => bx(room, .3, 1.7, 1.2, FRAME, x + s * 2.8, .85, 26.9));
    for (let i = 0; i < 6; i++) { const d = makeDumbbell(); d.setWeight(6 + i * 6); d.rotation.y = Math.PI / 2; d.position.set(x - 2.2 + i * .9, 2.0, 26.9); room.add(d); }
  });
  // bancos soltos e bolas no meio
  [[-9, 12], [9, 12]].forEach(p => { bx(room, 2, .35, 5, PAD, p[0], .9, p[1]); bx(room, .5, .8, .5, FRAME, p[0], .4, p[1] - 1.8); bx(room, .5, .8, .5, FRAME, p[0], .4, p[1] + 1.8); });
  [[-3, 22, 0xd23b32], [0, 23, 0x2b6be0], [3, 22, 0x2fae55]].forEach(b => { const s = new T.Mesh(new T.SphereGeometry(1.1, 16, 12), M(b[2])); s.position.set(b[0], 1.1, b[1]); s.castShadow = true; room.add(s); });
  return room;
}

/* ===== FLEXÃO DE PESCOÇO COM CINTA (pescoço) ===== */
function stPonte() {
  const st = base('ponte', 'Cinta de pescoço', {
    shares: { pescoco: 1, trapezio: .3 }, wtype: 'plate', wmin: 5, wmax: 100, wstep: 5, wdef: 5,
    cap0: 6, capPer: 1.8, cost: 3.5, xp: 12, use: [0, 3], camDir: [.9, .45], camDist: 10,
    colliders: [[-2.4, -2.2, 2.4, 2.6]]
  });
  const g = st.group;
  bx(g, 7, .12, 6, 0x20242a, 0, .06, -.2);
  bx(g, 2.2, .35, 2.4, PAD, 0, .68, .3);
  bx(g, 2.3, .1, 2.5, 0xe08a00, 0, .46, .3);
  bx(g, 2.2, 3.4, .35, PAD, 0, 2.6, -1.15);
  bx(g, .5, 1.1, .5, FRAME, 0, .5, .3);
  bx(g, .5, 3.4, .4, FRAME, 0, 2.2, -1.5);
  bx(g, .8, .3, 2.2, FRAME, 0, .15, -.4);
  bx(g, 1.2, .5, .1, 0xd23b32, 2.6, 2.2, -1.9, 'basic');       // plaquinha
  const strap = bx(g, 1.3, .18, 1.3, 0x15171a, 0, 3, 0);       // cinta na testa
  const plate = new T.Group(); g.add(plate);
  const pm = cy(plate, 1, .3, 0x2b6be0, 0, 0, 0, 'x', null, 20);
  const chain = new Cable(g, 0x9aa0a8, .05);
  st.setWeight = w => { const r = .38 + .0068 * Math.min(w, 120); pm.scale.set(1, r, r); };
  const hpt = V(0, 0, 0), pp = V(0, 0, 0);
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    const pz = -1.0 + .5 + d.backT;
    c.place(0, 1.35, pz, 0, 0);
    c.torso.rotation.x = -.06;
    c.head.rotation.x = lerp(-.05, .75, e);
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * .85, 0, pz + 1.55), V(s * .1, .4, 1)); });
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachArm(i, V(s * .9, 1.95, pz + 1.15), V(s * .6, -.5, -.5)); });
    c.head.updateMatrixWorld(true);
    hpt.copy(g.worldToLocal(c.head.localToWorld(V(0, .95, .66))));
    strap.position.copy(hpt); strap.rotation.x = c.head.rotation.x;
    pp.set(0, hpt.y - 2.3, hpt.z + .45 + .4 * e);
    plate.position.copy(pp);
    chain.set(hpt, pp);
  };
  st.leave = () => { strap.position.set(1.6, .6, 1.2); strap.rotation.x = 0; plate.position.set(2.6, .35, 1.2); chain.set(V(1.6, .6, 1.2), V(2.6, .35, 1.2)); };
  st.leave();
  return st;
}

/* ===== ELEVAÇÃO PÉLVICA (glúteos) ===== */
function stHipThrust() {
  const st = base('hipthrust', 'Elevação pélvica', {
    shares: { gluteos: 1, posterior: .5, quadriceps: .25 }, wtype: 'plate', wmin: 20, wmax: 300, wstep: 5, wdef: 20,
    cap0: 30, capPer: 9.5, cost: 6.5, xp: 12, use: [0, 2.8], camDir: [.95, .5], camDist: 12,
    colliders: [[-3, -4.4, 3, 2.4]]
  });
  const g = st.group;
  const benchY = .62, shZ = -2.5;
  bx(g, 8, .12, 8, 0x20242a, 0, .06, -.6);
  bx(g, 2.8, benchY - .12, 1.7, PAD, 0, (benchY + .12) / 2, shZ - .5);
  bx(g, 2.9, .08, 1.8, 0x8a3fb8, 0, benchY - .02, shZ - .5);
  [1, -1].forEach(s => bx(g, .3, .6, 1.4, FRAME, s * 1.2, .3, shZ - .5));
  bx(g, 8, .02, .3, YEL, 0, .13, 3.2, 'basic');
  const bar = makeBarbell(); g.add(bar);
  st.setWeight = w => bar.setLoad(w);
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    const axisY = benchY + .5 + d.lieT + .02;
    const a = lerp(-.3, .32, e);
    c.place(0, axisY + 1.5 * Math.sin(a), shZ + 1.5 * Math.cos(a), 0, -Math.PI / 2 - a);
    c.head.rotation.x = a * .8;
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * .85, .14, shZ + 2.55), V(s * .3, 1, .2)); });
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachArm(i, c.tpt(s * 1.25, .1, .78), V(s * .7, .4, -.2)); });
    bar.position.copy(c.hand(0)).add(c.hand(1)).multiplyScalar(.5);
  };
  st.leave = () => { bar.position.set(0, .45, 1.6); };
  st.leave();
  return st;
}

/* ===== CADEIRA ADUTORA (adutores) ===== */
function stAdutora() {
  const st = base('adutora', 'Cadeira adutora', {
    shares: { adutores: 1, quadriceps: .2 }, wtype: 'stack', wmin: 5, wmax: 100, wstep: 5, wdef: 10,
    cap0: 14, capPer: 3.0, cost: 4.5, xp: 12, use: [0, 3], camDir: [.9, .55], camDist: 12,
    colliders: [[-3, -4.4, 3, 2.4]]
  });
  const g = st.group;
  bx(g, 7.4, .12, 8, 0x20242a, 0, .06, -1.2);
  bx(g, 2.2, .35, 2.4, PAD, 0, .68, .3);
  bx(g, 2.3, .1, 2.5, 0x2fae55, 0, .46, .3);
  bx(g, 2.2, 3.4, .35, PAD, 0, 2.6, -1.15);
  bx(g, .5, 1.1, .5, FRAME, 0, .5, .3);
  bx(g, .5, 3.4, .4, FRAME, 0, 2.2, -1.5);
  bx(g, 3.2, .3, 2.2, FRAME, 0, .15, .6);
  [1, -1].forEach(s => { bx(g, .3, .3, 1.4, FRAME, s * 1.35, 1.3, .1); bx(g, .25, 1.0, .25, CHROME, s * 1.35, 1.75, .85, 'chrome'); });
  const pads = [0, 1].map(() => bx(g, .45, 1.05, 1.2, PAD, 0, 1.7, 1));
  const stack = makeStack(g, 0, -3.6);
  st.setWeight = w => stack.setWeight(w);
  const kp = V(0, 0, 0);
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    const pz = -1.0 + .5 + d.backT;
    c.place(0, 1.35, pz, 0, 0);
    c.torso.rotation.x = -.06;
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * lerp(1.7, .55, e), 0, pz + 1.5), V(s * 1.0, .2, .8)); });
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachArm(i, V(s * 1.35, 1.95, pz + 1.1), V(s * .8, -.4, -.4)); });
    [0, 1].forEach(i => {
      const s = i ? -1 : 1;
      c.legs[i].lo.updateWorldMatrix(true, false);
      kp.copy(g.worldToLocal(c.legs[i].lo.getWorldPosition(new T.Vector3())));
      pads[i].position.set(kp.x + s * .62, kp.y, kp.z + .55);
    });
    stack.setLift(e * 1.2);
  };
  st.leave = () => { pads[0].position.set(1.6, 1.7, 1.2); pads[1].position.set(-1.6, 1.7, 1.2); stack.setLift(0); };
  st.leave();
  return st;
}

/* ===== PULLOVER (serrátil) ===== */
function stPullover() {
  const st = base('pullover', 'Pullover (halter)', {
    shares: { serratil: 1, peito: .35, costas: .35 }, wtype: 'dumbbell', wmin: 4, wmax: 80, wstep: 2, wdef: 8,
    cap0: 9, capPer: 2.4, cost: 4.5, xp: 12, use: [0, 3.9], camDir: [.9, .55], camDist: 12,
    colliders: [[-2.6, -4.6, 2.6, 2.3]]
  });
  const g = st.group;
  const padTop = 1.2;
  bx(g, 2.4, .35, 6.4, PAD, 0, padTop - .17, -1.3);
  bx(g, 2.5, .08, 6.5, 0x2b6be0, 0, padTop - .38, -1.3);
  [-2.6, 1.3].forEach(z => bx(g, .5, 1.05, .5, FRAME, 0, .5, z));
  bx(g, .5, 1.0, 5.2, FRAME, 0, .5, -1.0);
  bx(g, 9, .1, 7.4, 0x20242a, 0, .05, -1.2);
  const db = makeDumbbell(); g.add(db);
  st.setWeight = w => db.setWeight(Math.min(w, 140));
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    const ry = padTop + .5 + d.lieT + .02;
    c.place(0, ry, 0, 0, -Math.PI / 2);
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * .95, padTop + .02, 1.55), V(s * .2, 1, .4)); });
    const s0 = c.sh(0), th = lerp(.1, 1.4, e);
    [0, 1].forEach(i => {
      const s = i ? -1 : 1;
      c.reachArm(i, V(s * .3, s0.y + 1.75 * Math.cos(th), s0.z - 1.75 * Math.sin(th) + .2 * (1 - e)), V(s * .8, .3, .6));
    });
    db.position.copy(c.hand(0)).add(c.hand(1)).multiplyScalar(.5);
  };
  st.leave = () => { db.position.set(2.2, .9, 2.4); };
  st.leave();
  return st;
}

/* ===== VOADOR INVERSO (ombro posterior) ===== */
function stVoador() {
  const st = base('voador', 'Voador inverso', {
    shares: { ombrosPost: 1, trapezio: .3, costas: .25 }, wtype: 'dumbbell', wmin: 2, wmax: 50, wstep: 2, wdef: 4,
    cap0: 5, capPer: 1.5, cost: 3.5, xp: 12, use: [0, 3], camDir: [.9, .5], camDist: 11,
    colliders: [[-3, -2.4, 3, 1.8]]
  });
  const g = st.group;
  bx(g, 8, .14, 5.6, 0x20242a, 0, .07, -.2);
  bx(g, 8, .02, .3, YEL, 0, .15, 2.1, 'basic');
  bx(g, 6, .3, 1.2, FRAME, 0, 1.4, -2.3);
  [1, -1].forEach(s => bx(g, .3, 1.4, .3, FRAME, s * 2.9, .7, -2.3));
  [0, 1, 2, 3, 4].forEach(i => { const d = makeDumbbell(); d.setWeight(4 + i * 6); d.position.set(-2.2 + i * 1.1, 1.8, -2.3); g.add(d); });
  const db = [makeDumbbell(), makeDumbbell()]; db.forEach(d => g.add(d));
  st.setWeight = w => db.forEach(d => d.setWeight(Math.min(w, 80)));
  st.pose = (c, e) => {
    const d = c.dim;
    c.resetLimbs();
    c.place(0, .14 + 2.0, -.1, 0, 0);
    c.torso.rotation.x = 1.1;
    c.head.rotation.x = -.7;
    [0, 1].forEach(i => { const s = i ? -1 : 1; c.reachLeg(i, V(s * (d.legPx + .02), .14, -.1), V(s * .1, .3, 1)); });
    const ph = lerp(.05, 1.2, e);
    [0, 1].forEach(i => {
      const s = i ? -1 : 1, sp = c.sh(i);
      c.reachArm(i, V(sp.x + s * 1.8 * Math.sin(ph), sp.y - 1.8 * Math.cos(ph), sp.z + .1), V(s * .3, .2, -1));
      db[i].position.copy(c.hand(i)); db[i].rotation.set(0, Math.PI / 2, 0);
    });
  };
  st.leave = () => { db[0].position.set(-.9, .9, -1.4); db[1].position.set(.9, .9, -1.4); db.forEach(x => x.rotation.set(0, 0, 0)); };
  st.leave();
  return st;
}

/* ---------- setores, montagem ---------- */
const WORLD = { w: 80, d: 56 };
const FACT = {
  supino: stSupino, rosca: stRosca, triceps: stTriceps, barrafixa: stBarraFixa, agacho: stAgacho, panturrilha: stPanturrilha,
  abdominal: stAbdominal, desenv: stDesenv, puxada: stPuxada, terra: stTerra, punho: stPunho, alonga: stAlongamento,
  encolhimento: stEncolhimento, bomdia: stBomDia, obliquo: stObliquo,
  ponte: stPonte, hipthrust: stHipThrust, adutora: stAdutora, pullover: stPullover, voador: stVoador
};
const LOCK = { encolhimento: 'trapezio', bomdia: 'lombar', obliquo: 'obliquos', suspensao: 'porte', ponte: 'pescoco', hipthrust: 'gluteos', adutora: 'adutores', pullover: 'serratil', voador: 'ombrosPost' };
function defaultExtra(st) {
  const t = { plate: [.45, .45], stack: [.3, .4], dumbbell: [.35, .4], none: [.3, .4], speed: [.1, .3] }[st.wtype] || [.3, .4];
  return { tendoes: t[0], articulacoes: t[1] };
}
const VAR = {
  supinoInc: { b: 'supino', name: 'Supino inclinado', shares: { peito: .8, ombros: .7, triceps: .4 }, cap: .85, xp: 1.1 },
  agachoSmith: { b: 'agacho', name: 'Agachamento Smith', shares: { quadriceps: 1, posterior: .4, panturrilha: .2 }, cap: 1.15 },
  terraSumo: { b: 'terra', name: 'Levantamento sumô', shares: { posterior: 1, quadriceps: .6, costas: .5 }, cap: 1.05, xp: 1.1 },
  roscaScott: { b: 'rosca', name: 'Rosca Scott', shares: { biceps: 1.15, antebraco: .25 }, cap: .85, xp: 1.15 },
  desenvArn: { b: 'desenv', name: 'Arnold press', shares: { ombros: 1, triceps: .35, costas: .1 }, cap: .95, xp: 1.1 },
  remada: { b: 'puxada', name: 'Remada alta', shares: { costas: 1, biceps: .4, ombros: .3 }, cap: 1, xp: 1.1 },
  suspensao: { b: 'barrafixa', name: 'Suspensão de crescimento', shares: { porte: 1 }, xp: 1.4 }
};
function makeStation(id, eq) {
  const v = VAR[id], bid = v ? v.b : id;
  const st = bid.indexOf('esteira') === 0 ? stEsteira(+bid.slice(7)) : FACT[bid]();
  if (v) {
    st.id = id; st.name = v.name; if (v.shares) st.shares = v.shares;
    if (v.cap) { st.cap0 *= v.cap; st.capPer *= v.cap; } if (v.xp) st.xp *= v.xp;
  }
  if (eq) {
    if (eq.xp) st.xp *= eq.xp;
    if (eq.cap && st.cap0) { st.cap0 *= eq.cap; st.capPer *= eq.cap; if (st.wtype !== 'speed' && st.wmax) st.wmax = Math.round(st.wmax * eq.cap / st.wstep) * st.wstep; }
  }
  if (st.wtype !== 'speed' && st.wtype !== 'none' && st.wmax) st.wmax = Math.round(st.wmax * 2.4 / st.wstep) * st.wstep;
  if (eq && eq.unl && st.wtype !== 'speed' && st.wtype !== 'none') st.wmax = 1e7;
  st.base = bid; st.lockKey = LOCK[id] || LOCK[bid] || null;
  st.extra = st.extra || defaultExtra(st);
  return st;
}

function buildSectors(scene, World, th) {
  const SEC = (th && th.sectors) || [['SETOR A', 'PESOS LIVRES', '#e08a00', '#8a4d00', 0xe08a00], ['SETOR B', 'MÁQUINAS E FUNCIONAL', '#2b6be0', '#123a8f', 0x2b6be0], ['SETOR C', 'CARDIO E RECUPERAÇÃO', '#2fae55', '#176a32', 0x2fae55]];
  const g = new T.Group(); scene.add(g);
  // piso colorido de cada setor
  [[-27, SEC[0][4]], [0, SEC[1][4]], [27, SEC[2][4]]].forEach(a => {
    const m = new T.Mesh(new T.PlaneGeometry(a[0] === 0 ? 27.4 : 25.4, 32), new T.MeshBasicMaterial({ color: a[1], transparent: true, opacity: .16, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(a[0], .035, -12); g.add(m);
  });
  // divisórias de vidro com moldura (z de -28 a 4, com passagem entre -10 e -2)
  [-14, 14].forEach(x => {
    [[-28, -10], [-2, 4]].forEach(r => {
      const len = r[1] - r[0], cz = (r[0] + r[1]) / 2;
      bx(g, .5, 3.4, len, (th && th.divider) || 0x2c5fb8, x, 1.7, cz);
      const gl = bx(g, .2, 5.2, len, 0x9fd3f2, x, 6, cz);
      gl.material = new T.MeshPhongMaterial({ color: 0x9fd3f2, transparent: true, opacity: .3, shininess: 90 });
      bx(g, .6, .5, len, YEL, x, 8.7, cz);
      World.addRect(x - .3, r[0], x + .3, r[1]);
    });
    [-28, -10, -2, 4].forEach(z => bx(g, .7, 8.9, .7, YEL, x, 4.45, z));
  });
  // faixas de setor (visíveis da entrada)
  const banner = (txt, sub, x, c1, c2) => {
    const w = 25, h = 3.6;
    const t = World.tex(1024, 147, (c, W, H) => {
      const gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
      c.fillStyle = gr; c.fillRect(0, 0, W, H); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(6, 6, W - 12, H - 12);
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 62px Arial Black, Arial'; c.fillText(txt, W / 2, H * .42);
      c.font = '700 30px Arial'; c.fillText(sub, W / 2, H * .8);
    });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }));
    m.position.set(x, 12.2, 4.4); g.add(m);
    [-1, 1].forEach(s => { const r = bx(g, .1, 4, .1, 0x333333, x + s * 11, 14.2, 4.4); });
  };
  banner(SEC[0][0], SEC[0][1], -27, SEC[0][2], SEC[0][3]);
  banner(SEC[1][0], SEC[1][1], 0, SEC[1][2], SEC[1][3]);
  banner(SEC[2][0], SEC[2][1], 27, SEC[2][2], SEC[2][3]);
  return g;
}


/* ---------- centro de treinadores (canto da frente, à esquerda) ---------- */
function buildTrainerCenter(root, World) {
  const g = new T.Group(); root.add(g);
  const X = -31, Z = 25.6;
  bx(g, 9.4, 1.5, 2.2, FRAME, X, .75, Z);
  bx(g, 9.6, .22, 2.5, YEL, X, 1.6, Z);
  bx(g, .3, 6.2, .3, FRAME, X - 4.6, 3.1, Z + .6); bx(g, .3, 6.2, .3, FRAME, X + 4.6, 3.1, Z + .6);
  const t = World.tex(1024, 220, (c, W, H) => {
    const gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#1f3f8f'); gr.addColorStop(1, '#2b6be0');
    c.fillStyle = gr; c.fillRect(0, 0, W, H); c.strokeStyle = '#ffd23c'; c.lineWidth = 10; c.strokeRect(8, 8, W - 16, H - 16);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 76px Arial Black, Arial'; c.fillText('CENTRO DE TREINADORES', W / 2, H * .4);
    c.font = '700 40px Arial'; c.fillText('contrate até 3 para turbinar seu treino', W / 2, H * .75);
  });
  const sg = new T.Mesh(new T.PlaneGeometry(9.2, 2), new T.MeshBasicMaterial({ map: t, side: T.DoubleSide })); sg.position.set(X, 6, Z + .6); sg.rotation.y = Math.PI; g.add(sg);
  World.addRect(X - 4.8, Z - 1.2, X + 4.8, Z + 1.2);
  return { use: [X, Z - 3.4], pos: [X, Z], spots: [[X - 3.2, Z - 1.9], [X, Z - 1.9], [X + 3.2, Z - 1.9]], group: g };
}

const XL = { supino: -35.4, agacho: -35.8, terra: -37, rosca: -37.2 };
const ZB = { desenv: -25.4, punho: -25, triceps: -23.8, puxada: -23.6, barrafixa: -25.2, alonga: -24 };
function buildGym(scene, World, th) {
  th = th || {};
  setPalette(th.pal);
  const root = new T.Group(); scene.add(root);
  buildRoom(root, th.room);
  buildSectors(root, World, th.room);
  const list = [];
  const eq = th.eq || {};
  function put(st, wx, wz, yaw) {
    st.group.position.set(wx, 0, wz);
    st.group.rotation.y = yaw;
    root.add(st.group);
    st.group.updateMatrixWorld(true);
    st.yaw = yaw;
    st.rects = st.colliders.map(r => {
      const pts = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map(p => {
        const v = st.group.localToWorld(V(p[0], 0, p[1])); return [v.x, v.z];
      });
      return [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
    });
    const u = st.group.localToWorld(V(st.use[0], 0, st.use[1]));
    st.useW = V(u.x, 0, u.z);
    st.setWeight(st.wdef);
    list.push(st);
    return st;
  }
  const PI2 = Math.PI / 2;
  const E = th.equip;
  const uniq = st => { const n = list.filter(q => q.base === st.base || q.id === st.id).length; if (n) st.id = st.id + (n + 1); };
  const mk = id => makeStation(id, eq);
  E.L.forEach((id, i) => { if (id) { const st = mk(id); put(st, XL[st.base] || -36.5, [-19, -7, 5, 17][i], PI2); } });
  E.B.forEach((id, i) => { if (id) { const st = mk(id); const x = [-30, -21, -8.5, -1, 7, 21, 30][i]; uniq(st); put(st, x, ZB[st.base] || -24.5, 0); } });
  E.M.forEach((id, i) => { if (id) put(mk(id), [-7, 7.5][i], -6, 0); });
  E.R.forEach((id, i) => { if (id) { const st = mk(id); uniq(st); put(st, 36.6, [-20, -12, -4, 4][i], -PI2); } });
  (E.F || []).forEach((id, i) => { if (id) put(mk(id), [-22, -12.5, 14, 23][i], 20.5, Math.PI); });
  (E.G || ['ponte', 'hipthrust', 'adutora', 'pullover', 'voador']).forEach((id, i) => { if (id) put(mk(id), [-21, -9.5, 0, 9.5, 21][i], -15, 0); });   // fileira dos músculos extras (liberados por missões)
  put(stAgua(), 38.3, 17, -PI2);
  list.trainer = buildTrainerCenter(root, World);
  root.updateMatrixWorld(true);
  list.root = root;
  return list;
}

window.Gym = { buildGym, makeStation, WORLD, ease, VAR, LOCK };
})();
