/* world.js — fora da academia: casca do prédio, rua, casas decorativas, loja e arena do torneio */
(function () {
'use strict';
const T = THREE;
const rects = [];      // colisões [x0,z0,x1,z1]
const interiors = [];  // para limitar a câmera quando o jogador está dentro de um prédio
const addRect = (x0, z0, x1, z1) => rects.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);

function tex(w, h, draw, rep) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new T.CanvasTexture(cv); t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const mats = {};
function L(c) { return mats[c] || (mats[c] = new T.MeshLambertMaterial({ color: c })); }
function box(parent, w, h, d, c, x, y, z, shadow) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), typeof c === 'object' && c.isMaterial ? c : L(c));
  m.position.set(x, y, z); m.castShadow = !!shadow; m.receiveShadow = true; parent.add(m); return m;
}
function plane(parent, w, h, mat, x, y, z, rx, ry) {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); m.receiveShadow = true; parent.add(m); return m;
}
function sign(parent, text, sub, w, h, x, y, z, ry, c1, c2, fc) {
  const t = tex(1024, Math.round(1024 * h / w), (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 14; g.strokeRect(12, 12, W - 24, H - 24);
    g.fillStyle = fc || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 ' + Math.round(H * (sub ? .46 : .6)) + 'px Arial Black, Arial';
    g.fillText(text, W / 2, sub ? H * .42 : H * .52);
    if (sub) { g.font = '700 ' + Math.round(H * .17) + 'px Arial'; g.fillText(sub, W / 2, H * .78); }
  });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = ry || 0; parent.add(m); return m;
}

/* parede com a face de dentro texturizada (faceIdx: 0=+x 1=-x 4=+z 5=-z) */
function innerTex(len, base, stripe, line) {
  const t = tex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.fillStyle = stripe; g.fillRect(0, h * .78, w, h * .22);
    g.fillStyle = line; g.fillRect(0, h * .76, w, h * .02);
  });
  t.wrapS = T.RepeatWrapping; t.repeat.set(len / 14, 1);
  return new T.MeshLambertMaterial({ map: t });
}
function shellWall(parent, w, h, d, x, y, z, outer, inner, face) {
  const ms = [outer, outer, outer, outer, outer, outer];
  if (face >= 0) ms[face] = inner;
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), ms);
  m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m;
}

/* ---------- casas ---------- */
let HOUSE_COLORS = [0xf2d29b, 0xe9a8a0, 0xa9d3e8, 0xb8e0a8, 0xf4e48a, 0xd9b3e6, 0xf0b27a, 0xcfd8dc];
let ROOF_COLORS = [0x8b3a2f, 0x3b4a6b, 0x4d6b3b, 0x5a4636, 0x6b3b5a];
function house(parent, x, z, w, d, h, yaw, i) {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; parent.add(g);
  const body = HOUSE_COLORS[i % HOUSE_COLORS.length], roof = ROOF_COLORS[i % ROOF_COLORS.length];
  box(g, w, h, d, body, 0, h / 2, 0);
  const shape = new T.Shape(); const rw = w / 2 + .8, rh = h * .5;
  shape.moveTo(-rw, 0); shape.lineTo(rw, 0); shape.lineTo(0, rh); shape.closePath();
  const rg = new T.ExtrudeGeometry(shape, { depth: d + 1.6, bevelEnabled: false });
  const rm = new T.Mesh(rg, L(roof)); rm.position.set(0, h, -(d + 1.6) / 2); g.add(rm);
  box(g, 1.6, 2.4, 1.6, 0x7a5a48, w * .28, h + 2.6, 0);
  box(g, 1.8, 3.2, .3, 0x6b4a2f, 0, 1.6, d / 2 + .05);          // porta
  box(g, .25, .25, .2, 0xffd23c, .6, 1.6, d / 2 + .22);
  const wm = new T.MeshBasicMaterial({ color: 0xbfe6ff });
  [-1, 1].forEach(s => { box(g, 2.2, 2.2, .2, wm, s * w * .3, h * .55, d / 2 + .03); box(g, 2.6, .3, .3, 0xffffff, s * w * .3, h * .55 - 1.25, d / 2 + .1); });
  const ax = Math.abs(Math.sin(yaw)) > .5;
  addRect(x - (ax ? d : w) / 2, z - (ax ? w : d) / 2, x + (ax ? d : w) / 2, z + (ax ? w : d) / 2);
  return g;
}
let TREE_C = [0x2f9a45, 0x3aa655];
function tree(parent, x, z, s) {
  s = s || 1;
  const g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
  const tr = new T.Mesh(new T.CylinderGeometry(.35 * s, .5 * s, 3 * s, 8), L(0x7a5230)); tr.position.y = 1.5 * s; tr.castShadow = true; g.add(tr);
  [[0, 4.2, 0, 2.2], [0, 5.9, 0, 1.7], [0, 7.2, 0, 1.1]].forEach(a => {
    const f = new T.Mesh(new T.SphereGeometry(a[3] * s, 10, 8), L(a[1] > 5 ? TREE_C[1] : TREE_C[0])); f.position.set(a[0], a[1] * s, a[2]); f.castShadow = true; g.add(f);
  });
  addRect(x - .6, z - .6, x + .6, z + .6);
}
function lamp(parent, x, z, yaw) {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = yaw || 0; parent.add(g);
  box(g, .35, 9, .35, 0x3a3f48, 0, 4.5, 0);
  box(g, .3, .3, 2.2, 0x3a3f48, 0, 9, 1.0);
  box(g, 1.1, .3, .8, 0xfff2b0, 0, 8.8, 2.0).material = new T.MeshBasicMaterial({ color: 0xfff2b0 });
  addRect(x - .3, z - .3, x + .3, z + .3);
}
function car(parent, x, z, yaw, color) {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; parent.add(g);
  box(g, 7, 1.6, 3.3, color, 0, 1.2, 0, true);
  box(g, 3.6, 1.4, 3.0, color, -.3, 2.6, 0, true);
  const gl = new T.MeshBasicMaterial({ color: 0x9fd3f2 });
  box(g, 3.65, .9, 3.05, gl, -.3, 2.65, 0);
  [[-2.2, 1.6], [2.2, 1.6], [-2.2, -1.6], [2.2, -1.6]].forEach(p => { const w = new T.Mesh(new T.CylinderGeometry(.7, .7, .5, 14), L(0x1a1a1a)); w.rotation.x = Math.PI / 2; w.position.set(p[0], .7, p[1]); g.add(w); });
  const ax = Math.abs(Math.sin(yaw)) > .5;
  addRect(x - (ax ? 1.8 : 3.6), z - (ax ? 3.6 : 1.8), x + (ax ? 1.8 : 3.6), z + (ax ? 3.6 : 1.8));
}
function bench(parent, x, z, yaw) {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; parent.add(g);
  box(g, 4, .3, 1.3, 0x8b5a2b, 0, 1.3, 0); box(g, 4, 1.1, .25, 0x8b5a2b, 0, 2.1, -.6);
  [-1.6, 1.6].forEach(s => box(g, .25, 1.3, 1.1, 0x333333, s, .65, 0));
}

/* ---------- construção principal ---------- */
const DEF = {
  sky: 0x9fd0f5, fog: 0xbfe0f7, grass: ['#5fb04a', '#6cc055', '#54a342'], asphalt: '#3b3f46', trim: 0xf2c230,
  gymOuter: 0xd9dfe8, gymRoof: 0x2f3b57, gymIn: ['#e9edf2', '#2c5fb8', '#f2c230'],
  gymSign: ['ACADEMIA BLOCO', 'treine · descanse · evolua', '#1f4fb5', '#0e2a66', '#ffd23c'],
  shopOuter: 0xf5c26b, shopIn: ['#fff2cc', '#e08a00', '#ffffff'], shopRoof: 0x9c5a14, shopCounter: [0xe08a00, 0xfff2cc], shopTrim: 0xe08a00,
  shopSign: ['LOJA DO BLOCO', 'consumíveis & auras lendárias', '#e08a00', '#8a4d00', '#fff'],
  plaza: '#8a4b3c', arenaSign: ['TORNEIO DO BLOCO', 'quem levanta mais?', '#d23b32', '#6e1612', '#ffd23c'],
  deskSign: ['INSCRIÇÕES', 'torneio · pesos & glória', '#d23b32', '#6e1612', '#fff'], deskColor: 0xd23b32,
  houses: [0xf2d29b, 0xe9a8a0, 0xa9d3e8, 0xb8e0a8, 0xf4e48a, 0xd9b3e6, 0xf0b27a, 0xcfd8dc], roofs: [0x8b3a2f, 0x3b4a6b, 0x4d6b3b, 0x5a4636, 0x6b3b5a],
  tree: [0x2f9a45, 0x3aa655], busName: 'PONTO DE ÔNIBUS'
};
function build(scene, th) {
  th = Object.assign({}, DEF, th || {});
  rects.length = 0; interiors.length = 0;
  HOUSE_COLORS = th.houses; ROOF_COLORS = th.roofs; TREE_C = th.tree;
  const W = new T.Group(); scene.add(W);
  scene.background = new T.Color(th.sky);
  scene.fog = new T.Fog(th.fog, 140, 360);

  // chão de grama
  const grass = tex(128, 128, (g, w, h) => {
    g.fillStyle = th.grass[0]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { g.fillStyle = Math.random() > .5 ? th.grass[1] : th.grass[2]; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  }, [60, 60]);
  plane(W, 500, 500, new T.MeshLambertMaterial({ map: grass }), 0, -.08, 20, -Math.PI / 2, 0);

  /* --- casca da academia (interior x±40, z±28) --- */
  const outerG = L(th.gymOuter), roofM = L(th.gymRoof);
  const GI = th.gymIn;
  const inA = innerTex(82, GI[0], GI[1], GI[2]);
  const inB = innerTex(58, GI[0], GI[1], GI[2]);
  const inC = innerTex(38, GI[0], GI[1], GI[2]);
  shellWall(W, 82, 17, 1, 0, 8.5, -28.5, outerG, inA, 4);        // fundo (face interna +z)
  shellWall(W, 1, 17, 58, -40.5, 8.5, 0, outerG, inB, 0);       // esquerda
  shellWall(W, 1, 17, 58, 40.5, 8.5, 0, outerG, inB, 1);        // direita
  shellWall(W, 37.8, 17, 1, -22.1, 8.5, 28.5, outerG, inC, 5);  // frente esq.
  shellWall(W, 37.8, 17, 1, 22.1, 8.5, 28.5, outerG, inC, 5);   // frente dir.
  shellWall(W, 6.4, 8, 1, 0, 13, 28.5, outerG, inC, 5);         // verga da porta
  box(W, 84, 1, 60, roofM, 0, 17.6, 0, true);
  box(W, 84.6, .6, .6, th.trim, 0, 17.0, 29.0); box(W, .6, .6, 60, th.trim, 41.7, 17.0, 0); box(W, .6, .6, 60, th.trim, -41.7, 17.0, 0);
  [[-41, -29, 41, -28], [-41, -29, -40, 29], [40, -29, 41, 29], [-41, 28, -3.2, 29], [3.2, 28, 41, 29]].forEach(r => addRect(r[0], r[1], r[2], r[3]));
  // batente e placa
  [-1, 1].forEach(s => box(W, .5, 9, 1.3, th.trim, s * 3.45, 4.5, 28.5));
  box(W, 7.4, .6, 1.3, th.trim, 0, 9.2, 28.5);
  sign(W, th.gymSign[0], th.gymSign[1], 26, 4.6, 0, 12.6, 29.15, 0, th.gymSign[2], th.gymSign[3], th.gymSign[4]);
  const glass = new T.MeshPhongMaterial({ color: 0x9fd3f2, transparent: true, opacity: .55, shininess: 90 });
  [-24, -12, 12, 24].forEach(x => { box(W, 8, 5, .2, glass, x, 6, 29.1); box(W, 8.4, .4, .3, 0xffffff, x, 3.4, 29.1); box(W, 8.4, .4, .3, 0xffffff, x, 8.6, 29.1); });
  plane(W, 9, 3.5, L(0x2a2f37), 0, .03, 30.8, -Math.PI / 2, 0);   // tapete da entrada
  interiors.push({ x0: -40, x1: 40, z0: -28, z1: 28, ymax: 16.4, name: 'gym' });

  /* --- rua --- */
  const asph = tex(256, 256, (g, w, h) => {
    g.fillStyle = th.asphalt; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(255,255,255,' + (Math.random() * .06) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  }, [60, 3]);
  plane(W, 300, 11, new T.MeshLambertMaterial({ map: asph }), 0, .015, 38, -Math.PI / 2, 0);
  const concrete = tex(128, 128, (g, w, h) => { g.fillStyle = '#b8bcc4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9ea3ab'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }, [100, 1.2]);
  const sw = new T.MeshLambertMaterial({ map: concrete });
  plane(W, 300, 3.5, sw, 0, .02, 30.75, -Math.PI / 2, 0);
  plane(W, 300, 3.5, sw, 0, .02, 45.25, -Math.PI / 2, 0);
  box(W, 300, .25, .4, 0xe0e3e8, 0, .1, 32.6); box(W, 300, .25, .4, 0xe0e3e8, 0, .1, 43.4);
  const dash = tex(64, 16, (g, w, h) => { g.fillStyle = '#f2c230'; g.fillRect(0, 5, 40, 6); });
  dash.wrapS = T.RepeatWrapping; dash.repeat.set(36, 1);
  const dm = new T.MeshBasicMaterial({ map: dash, transparent: true });
  plane(W, 300, 1, dm, 0, .03, 38, -Math.PI / 2, 0);
  // faixas de pedestre
  [0, 45].forEach(x => { for (let i = -4; i <= 4; i++) box(W, 1.2, .02, 10.4, 0xffffff, x + i * 2, .03, 38); });
  [-1, 1].forEach(s => { for (let i = 0; i < 8; i++) { const lx = -105 + i * 30 + (s > 0 ? 0 : 15); if (Math.abs(lx) < 8 || Math.abs(lx - 46) < 8) continue; lamp(W, lx, s > 0 ? 31.2 : 44.8, s > 0 ? Math.PI : 0); } });
  [-70, -30, 30, 70, 100].forEach((x, i) => { car(W, x, 34.6 + (i % 2) * 0, 0, [0xd23b32, 0x2b6be0, 0xf2c230, 0x2fae55, 0xffffff][i]); });
  [-90, -50, 55, 90].forEach((x, i) => car(W, x, 41.4, Math.PI, [0x8a3fb8, 0xff7a1a, 0x222222, 0x44aaff][i]));
  [-16, 16, -60, 60, -90, 90].forEach(x => { bench(W, x, 30.3, Math.PI); bench(W, x + 6, 45.8, 0); });
  for (let x = -100; x <= 100; x += 14) { if (Math.abs(x) < 8) continue; tree(W, x, 31.2); tree(W, x + 7, 44.8); }
  // barreiras nas pontas da rua
  [-118, 118].forEach(x => { box(W, 1, 3, 11, 0xd23b32, x, 1.5, 38); box(W, 1.05, 1, 11, 0xffffff, x, 2.2, 38); });

  /* --- loja (interior x±22, z 48..72) --- */
  const sOut = L(th.shopOuter);
  const sIn = (len) => innerTex(len, th.shopIn[0], th.shopIn[1], th.shopIn[2]);
  shellWall(W, 46, 11, 1, 0, 5.5, 72.5, sOut, sIn(44), 5);   // fundo (face -z)
  shellWall(W, 1, 11, 26, -22.5, 5.5, 60, sOut, sIn(24), 0);
  shellWall(W, 1, 11, 26, 22.5, 5.5, 60, sOut, sIn(24), 1);
  shellWall(W, 19.5, 11, 1, -12.75, 5.5, 47.5, sOut, sIn(20), 4);
  shellWall(W, 19.5, 11, 1, 12.75, 5.5, 47.5, sOut, sIn(20), 4);
  shellWall(W, 6, 3.5, 1, 0, 9.25, 47.5, sOut, sIn(6), 4);
  box(W, 48, 1, 28, th.shopRoof, 0, 11.6, 60, true);
  [[-23, 47, -3, 48], [3, 47, 23, 48], [-23, 47, -22, 73], [22, 47, 23, 73], [-23, 72, 23, 73]].forEach(r => addRect(r[0], r[1], r[2], r[3]));
  [-1, 1].forEach(s => box(W, .5, 8, 1.3, th.shopTrim, s * 3.25, 4, 47.5));
  sign(W, th.shopSign[0], th.shopSign[1], 26, 4.6, 0, 12.8, 46.8, Math.PI, th.shopSign[2], th.shopSign[3], th.shopSign[4]);
  [-14, 14].forEach(x => { box(W, 9, 5.5, .2, glass, x, 5, 46.9); box(W, 9.4, .4, .3, 0xffffff, x, 2.2, 46.9); box(W, 9.4, .4, .3, 0xffffff, x, 7.8, 46.9); });
  const wood = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#c99a62'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#d3a56d' : '#bd8e57'; g.fillRect(0, i * 32, w, 30); }
  }, [6, 3]);
  plane(W, 45, 25, new T.MeshLambertMaterial({ map: wood }), 0, .03, 60, -Math.PI / 2, 0);
  plane(W, 46, 26, new T.MeshBasicMaterial({ color: 0xfff6e0 }), 0, 11.0, 60, Math.PI / 2, 0);
  for (let x = -15; x <= 15; x += 15) { const l = plane(W, 6, 1.4, new T.MeshBasicMaterial({ color: 0xffffff }), x, 10.95, 60, Math.PI / 2, 0); }
  interiors.push({ x0: -22, x1: 22, z0: 48, z1: 72, ymax: 10.4, name: 'shop' });
  // balcão
  box(W, 15, 3.4, 2.6, th.shopCounter[0], 0, 1.7, 56, true); box(W, 15.6, .35, 3.2, th.shopCounter[1], 0, 3.5, 56, true);
  addRect(-8, 54.6, 8, 57.4);
  const reg = box(W, 2.2, 1.3, 1.4, 0x222831, 4.5, 4.3, 56.3); box(W, 2.0, .9, .1, 0x38c3ff, 4.5, 4.5, 55.6).material = new T.MeshBasicMaterial({ color: 0x38c3ff });
  // prateleiras com produtos nas paredes laterais
  const prod = [0xd23b32, 0x2b6be0, 0xf2c230, 0x2fae55, 0x8a3fb8, 0xff7a1a];
  [-1, 1].forEach(s => {
    for (let z = 50; z <= 70; z += 5) {
      box(W, 2, 6.4, 3.6, 0x8b5a2b, s * 21.3, 3.2, z, true);
      [1.2, 2.9, 4.6].forEach((y, r) => { for (let k = 0; k < 3; k++) box(W, .9, 1.1, .8, prod[(z + r * 2 + k + (s > 0 ? 1 : 0)) % 6 | 0 ? (Math.abs(z + r + k) % 6) : 0], s * 20.1, y + .55, z - 1.1 + k * 1.1); });
    }
    addRect(s > 0 ? 19.7 : -23, 48.4, s > 0 ? 23 : -19.7, 72);
  });
  // pedestais das auras (fundo da loja)
  const peds = [];
  for (let i = 1; i <= 8; i++) {
    const x = -17.5 + (i - 1) * 5;
    const cyl = new T.Mesh(new T.CylinderGeometry(1.8, 2.1, 1, 20), L(0x39414d)); cyl.position.set(x, .5, 69); cyl.receiveShadow = true; W.add(cyl);
    const top = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, .15, 20), L(0xf2c230)); top.position.set(x, 1.05, 69); W.add(top);
    peds.push({ x, z: 69, tier: i });
  }
  addRect(-20, 67, 20, 71);
  sign(W, 'AURAS', '← quanto mais lendária, mais rápido você treina →', 22, 3, 0, 9.0, 72.0, Math.PI, '#6a2fb8', '#2f1466', '#ffd23c');

  /* --- arena do torneio (ao lado da loja) --- */
  const plaza = tex(128, 128, (g, w, h) => { g.fillStyle = th.plaza; g.fillRect(0, 0, w, h); g.strokeStyle = '#6e3a2d'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }, [8, 6]);
  plane(W, 36, 26, new T.MeshLambertMaterial({ map: plaza }), 46, .03, 60, -Math.PI / 2, 0);
  const stage = new T.Mesh(new T.BoxGeometry(18, .7, 12), L(0x33394a)); stage.position.set(46, .35, 63); stage.castShadow = true; stage.receiveShadow = true; W.add(stage);
  box(W, 18.4, .2, 12.4, 0xf2c230, 46, .72, 63).scale.y = .5;
  box(W, 30, 14, 1, 0x2c2f3a, 46, 7, 72.6, true);
  sign(W, th.arenaSign[0], th.arenaSign[1], 22, 5, 46, 9.5, 72.0, Math.PI, th.arenaSign[2], th.arenaSign[3], th.arenaSign[4]);
  [-1, 1].forEach(s => { box(W, .5, 12, .5, 0x3a3f48, 46 + s * 11, 6, 69); box(W, 1.4, 1.4, 1.4, 0xfff2b0, 46 + s * 11, 12.3, 69).material = new T.MeshBasicMaterial({ color: 0xfff2b0 }); });
  // arquibancadas
  [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) box(W, 4, .8 + i * .8, 12, i % 2 ? 0x8a929c : 0x6a717b, 46 + s * (13.5 + i * 1.6) + s * 2, (.8 + i * .8) / 2, 63, true); addRect(46 + s * 15 - 2, 57, 46 + s * 22 + 2, 69); });
  // balcão de inscrição
  box(W, 7, 3.2, 2, th.deskColor, 46, 1.6, 52.5, true); box(W, 7.4, .3, 2.5, 0xffffff, 46, 3.3, 52.5);
  sign(W, th.deskSign[0], th.deskSign[1], 7, 1.6, 46, 5.2, 52.4, 0, th.deskSign[2], th.deskSign[3], th.deskSign[4]);
  addRect(42.3, 51.4, 49.7, 53.6);
  [30, 62].forEach(x => { tree(W, x, 49.5, 1.1); });
  interiors.push({ x0: 28, x1: 64, z0: 48, z1: 73, ymax: 40, name: 'arena', open: true });

  /* --- casas decorativas --- */
  let hi = 0;
  const H = (x, z, yaw, w, d, h) => house(W, x, z, w || 14, d || 11, h || 9, yaw, hi++);
  for (let x = -92; x <= 92; x += 24) H(x + (hi % 3) * 2, -48, 0, 15 + hi % 3 * 2, 11, 8 + hi % 3);
  [-24, -2, 20].forEach(z => { H(-64, z, Math.PI / 2, 13, 12); H(64, z, -Math.PI / 2, 13, 12); });
  [-90, 90].forEach(x => H(x, 18, 0, 14, 11, 9));
  [-42, -66, -90, -112].forEach(x => H(x, 60, Math.PI, 14, 11, 9));
  [72, 94, 114].forEach(x => H(x, 60, Math.PI, 14, 11, 9));
  [-84, -60, -36, -12, 12, 36, 60, 84].forEach(x => H(x, 88, Math.PI, 14, 11, 9));
  [-1, 1].forEach(s => { for (let k = 0; k < 6; k++) { tree(W, s * (48 + k * 11), -34 + (k % 2) * 4, 1 + (k % 3) * .15); tree(W, s * (46 + k * 12), 78, 1.1); } });
  [-52, -34, 34, 52].forEach(x => tree(W, x, -35, 1.2));
  // nuvens
  const cm = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 });
  for (let i = 0; i < 12; i++) { const c = new T.Mesh(new T.SphereGeometry(9, 10, 8), cm); c.scale.set(2.4, .6, 1.2); c.position.set(-150 + i * 28, 70 + (i % 3) * 8, -40 + (i * 37 % 120)); W.add(c); }

  // ponto de ônibus (viagem entre academias)
  box(W, 7, .3, 3, 0x3a3f48, -30, 6.6, 46.2); box(W, .3, 6.4, 3, 0x3a3f48, -33.3, 3.3, 46.2); box(W, .3, 6.4, 3, 0x3a3f48, -26.7, 3.3, 46.2);
  box(W, 6.4, 5, .2, glass, -30, 3.6, 47.4); box(W, 4, .3, 1.1, 0x8b5a2b, -30, 1.4, 46.6);
  sign(W, th.busName, 'viaje para outra academia', 6.6, 1.5, -30, 7.7, 44.7, Math.PI, '#1f8fff', '#0a4a99', '#fff');
  addRect(-33.6, 45, -26.4, 47.6);
  return {
    root: W, bus: { use: [-30, 43.6] },
    rects, interiors,
    shop: { use: [0, 52.3], cashier: [0, 58.4, Math.PI], peds },
    arena: { desk: [46, 50.3], stage: { x: 46, y: .72, z: 63, yaw: Math.PI }, spawn: [46, 55.5] },
    bounds: { x0: -112, x1: 112, z0: -62, z1: 92 }
  };
}

window.World = { build, tex, box, plane, sign, addRect, rects };
})();
