/* main.js — jogo: jogador, câmera, resistência, XP/músculos, HUD, NPCs */
(function () {
'use strict';
const T = THREE, Rg = Rig, MUS = Rg.MUSCLES, MN = Rg.MNAME, H0 = Rg.H0;
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => .5 - .5 * Math.cos(Math.PI * clamp(t, 0, 1));
const V = (x, y, z) => new T.Vector3(x, y, z);
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

const SKINS = ['#f2c14e', '#f5cfa0', '#e0ac69', '#c68642', '#8d5524', '#6b3e26', '#9bd16b', '#7ab8f5'];
const SHORTS = ['#2b6be0', '#d23b32', '#2fae55', '#f2c230', '#222222', '#8a3fb8', '#ff7a1a', '#ffffff'];
const HAIRS = ['#3b2a1a', '#111111', '#d9b24a', '#a33b1f', '#6b6b6b', '#f2f2f2'];

/* ---------- progresso salvo ---------- */
const SAVE = 'academia_bloco_v3';
const AU = DATA.AURAS, IT = DATA.ITEMS;
let sv = {};
try { sv = JSON.parse(localStorage.getItem(SAVE)) || {}; } catch (e) { }
const EXTRA = ['tendoes', 'articulacoes'];
const CORE = MUS.slice(0, 10);                       // músculos sempre liberados; os outros vêm das missões
const KEYS = [...MUS, 'porte', ...EXTRA];
const NAME = k => k === 'tendoes' ? 'Tendões' : k === 'articulacoes' ? 'Articulações' : k === 'porte' ? 'Porte (tamanho)' : MN[k];
const G = {
  name: sv.name || 'Bloquinho', face: (sv.face | 0) % Rg.FACES.length, skin: sv.skin || SKINS[0], shorts: sv.shorts || SHORTS[0], lv: {}, w: sv.w || {}, started: false,
  map: sv.map || 'bairro', unlocked: sv.unlocked || 0, money: sv.money !== undefined ? sv.money : 200, aura: sv.aura || 0, stamMax: sv.stamMax || 100, inv: sv.inv || {}, buffs: sv.buffs || {}, rebirths: sv.rebirths || 0,
  unl: sv.unl || {}, trainers: sv.trainers || {}, miss: (sv.miss && sv.miss.maps) ? sv.miss : { maps: {}, done: (sv.miss && sv.miss.done) || 0 }
};
KEYS.forEach(k => { const s = sv.lv && sv.lv[k]; G.lv[k] = { L: s ? s.L : 1, xp: s ? s.xp : 0 }; });
function persist() {
  try { localStorage.setItem(SAVE, JSON.stringify({ name: G.name, face: G.face, skin: G.skin, shorts: G.shorts, lv: G.lv, w: G.w, money: G.money, map: G.map, unlocked: G.unlocked, aura: G.aura, stamMax: G.stamMax, inv: G.inv, buffs: G.buffs, rebirths: G.rebirths, unl: G.unl, trainers: G.trainers, miss: G.miss })); } catch (e) { }
}
const maxL = () => 100;
const need = L => Math.round(30 * Math.pow(1.07, L - 1) * (1 + (L - 1) / 12));
const isOn = k => CORE.includes(k) || EXTRA.includes(k) || !!G.unl[k];
const ACTK = () => KEYS.filter(isOn);
function mval(k) { if (!isOn(k)) return 0; const s = G.lv[k]; if (s.L >= maxL(k)) return 1; return clamp(((s.L - 1) + s.xp / need(s.L)) / (maxL(k) - 1), 0, 1); }
const curIdx = () => Math.max(0, MAPS.findIndex(m => m.id === G.map));
const mapOf = () => MAPS[curIdx()];
function trainerBoost(k) {
  let m = 1; const ids = G.trainers[G.map] || [];
  Extras.trainerPool(curIdx()).forEach(t => { if (ids.includes(t.id) && t.keys.includes(k)) m *= t.boost; });
  return m;
}
const sizeOf = () => 1 + .4 * (G.lv.porte.L - 1 + G.lv.porte.xp / need(G.lv.porte.L)) / 99 * (G.unl.porte ? 1 : 0);
const maxStam = () => G.stamMax;
const auraMult = () => AU[G.aura].mult;
function buff(f) {
  let m = 1;
  for (const id in G.buffs) if (G.buffs[id] > 0) { const it = IT.find(i => i.id === id); if (it && it.fx && it.fx[f]) m *= it.fx[f]; }
  return m;
}
const tjFrac = () => (mval('tendoes') + mval('articulacoes')) / 2;
const actM = () => MUS.filter(isOn);
const avgFrac = () => actM().reduce((a, k) => a + mval(k), 0) / actM().length;
function gainXP(k, amt, raw) {
  if (!isOn(k)) return;
  const s = G.lv[k]; if (s.L >= maxL(k)) return;
  if (!raw) { amt *= auraMult() * buff('xp') * trainerBoost(k) * (P.combo ? P.combo.lvl : 1); if (EXTRA.includes(k)) amt *= buff('tj'); }
  s.xp += amt; let up = false;
  while (s.xp >= need(s.L) && s.L < maxL(k)) { s.xp -= need(s.L); s.L++; up = true; }
  if (s.L >= maxL(k)) s.xp = 0;
  if (up) { toast(NAME(k) + ' nível ' + s.L + '!'); mEvent('lvl', k); if (k === 'porte') applySize(); }
}
function bodyMap() { const m = {}; MUS.forEach(k => m[k] = mval(k)); return m; }
function applySize() { P.char.sz = sizeOf(); }

/* ---------- cena ---------- */
const renderer = new T.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);
const scene = new T.Scene();
scene.background = new T.Color(0x9ec3e6);
const camera = new T.PerspectiveCamera(55, 1, .3, 600);
scene.add(new T.HemisphereLight(0xffffff, 0xaab2bf, 1.25));
const sun = new T.DirectionalLight(0xffffff, .5);
sun.position.set(22, 46, 16); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera; sc.left = -46; sc.right = 46; sc.top = 34; sc.bottom = -34; sc.near = 5; sc.far = 120;
sun.shadow.bias = -.0006;
scene.add(sun); scene.add(sun.target);
const fill = new T.DirectionalLight(0xdfe8ff, .25); fill.position.set(-20, 30, -10); scene.add(fill);

let world = null, stations = [], ARENA = null, WB = null, curMap = MAPS[0];
const dyn = [];          // objetos do mapa atual (rótulos, NPCs fixos, auras de vitrine)
const pedAuras = [];

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

/* ---------- rótulos ---------- */
function makeLabel(text, color) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
  const tex = new T.CanvasTexture(cv);
  const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.scale.set(3.4, .64, 1); sp.renderOrder = 10;
  sp.userData.set = (t, col) => {
    const g = cv.getContext('2d'); g.clearRect(0, 0, 512, 96);
    g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.roundRect ? g.roundRect(8, 14, 496, 68, 24) : g.rect(8, 14, 496, 68); g.fill();
    g.font = '800 46px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = col || '#fff'; g.fillText(t, 256, 50); tex.needsUpdate = true;
  };
  sp.userData.set(text, color);
  scene.add(sp);
  return sp;
}

/* ---------- jogador ---------- */
const P = {
  char: new Rg.Char({ skin: G.skin, shorts: G.shorts, hair: HAIRS[0], face: G.face, m: bodyMap() }),
  pos: V(0, 0, 17), yaw: Math.PI, aura: null, vy: 0, y: 0, ground: true, walkT: 0, amp: 0,
  state: 'free', st: null, rep: null, reps: 0, t: 0, snap: null, w: 0, cont: false, ct: 0,
  stam: 100, flexK: 0, drink: 0, drinkCd: 0, tired: false, repPeak: false, setTime: 0, combo: { n: 0, lvl: 1, t: 0 }
};
scene.add(P.char.root);
P.stam = maxStam();
let modal = false;
function setAura(tier) {
  if (P.aura) P.aura.dispose();
  P.aura = null; if (!tier) return;
  P.aura = new Aura(tier, .7, true); scene.add(P.aura.group);
}
setAura(G.aura);
P.label = makeLabel(G.name, '#fff');

/* ---------- entrada ---------- */
const keys = {};
let jumpReq = false, flexKey = false;
window.addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  if (!G.started) return;
  if (modal) { if (e.code === 'Escape') { closeShop(); closeMaps(); closeTrn(); Tourney.close(); } return; }
  if (P.state === 'tour') return;
  if (e.code === 'Space' && P.state === 'free') jumpReq = true;
  if (e.code === 'KeyE') interact();
  if (e.code.indexOf('Digit') === 0 && invList[+e.code[5] - 1]) useItem(invList[+e.code[5] - 1].id);
  if (e.code === 'Escape' && P.state === 'ex') stopEx();
  if (e.code === 'Tab') bodyPanel.classList.toggle('hidden');
  if (e.code === 'KeyM') { G.mhide = !G.mhide; renderMissions(); }
  if (e.code === 'KeyF' && P.state === 'free') { cam.auto = { yaw: P.yaw, pitch: .25, dist: 9, t: 1.2 }; }
  if (P.state === 'ex') {
    if (['ArrowUp', 'ArrowRight', 'Equal', 'NumpadAdd', 'BracketRight'].includes(e.code)) adjW(1);
    if (['ArrowDown', 'ArrowLeft', 'Minus', 'NumpadSubtract', 'BracketLeft'].includes(e.code)) adjW(-1);
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

const cam = { yaw: 0, pitch: .38, dist: 14, tgt: V(0, 3, 17), auto: null };
let drag = null;
const cv = renderer.domElement;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  cam.yaw -= (e.clientX - drag.x) * .006; cam.pitch = clamp(cam.pitch + (e.clientY - drag.y) * .005, .05, 1.3);
  drag.x = e.clientX; drag.y = e.clientY; cam.auto = null;
});
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('wheel', e => { cam.dist = clamp(cam.dist + e.deltaY * .01, 5, 24); cam.auto = null; e.preventDefault(); }, { passive: false });

/* ---------- HUD ---------- */
const bodyPanel = $('body');
const bodyRows = {};
(function buildBody() {
  let h = '<h3>CORPO <small>Tab</small></h3>';
  KEYS.forEach(k => {
    h += '<div class="mrow' + (EXTRA.includes(k) ? ' tj' : '') + '" id="mr_' + k + '"><div class="t"><span>' + NAME(k) + '</span><i></i></div><div class="mb"><div></div></div></div>';
  });
  bodyPanel.innerHTML = h;
  KEYS.forEach(k => { const r = $('mr_' + k); bodyRows[k] = { row: r, lv: r.querySelector('i'), bar: r.querySelector('.mb div') }; });
})();
function refreshBody() {
  KEYS.forEach(k => {
    const s = G.lv[k], r = bodyRows[k];
    r.row.style.display = isOn(k) ? '' : 'none';
    r.lv.textContent = 'nív. ' + s.L + (s.L >= maxL(k) ? ' MAX' : '');
    r.bar.style.width = (s.L >= maxL(k) ? 100 : s.xp / need(s.L) * 100) + '%';
    const st = P.st;
    r.row.classList.toggle('act', !!(st && ((st.shares && st.shares[k]) || (st.extra && st.extra[k] && st.wtype !== 'speed'))));
  });
  $('moneyV').textContent = '$ ' + G.money;
  const A = AU[G.aura];
  $('aurName').textContent = A.name; $('aurName').style.color = A.color; $('aurMul').textContent = '×' + A.mult + ' treino';
  const md = media(); $('mediaV').textContent = md.toFixed(1); renderMissions();
  for (let i = G.unlocked + 1; i < MAPS.length; i++) if (md >= MAPS[i].need) { G.unlocked = i; toast('🚌 Nova academia liberada: ' + MAPS[i].name + '!'); persist(); }
}
function toast(msg) {
  const d = document.createElement('div'); d.textContent = msg; $('toast').appendChild(d);
  setTimeout(() => d.remove(), 2700);
  while ($('toast').children.length > 3) $('toast').firstChild.remove();
}
function popup(msg) {
  const d = document.createElement('div'); d.textContent = msg; $('pops').appendChild(d);
  setTimeout(() => d.remove(), 1700);
  while ($('pops').children.length > 4) $('pops').firstChild.remove();
}

/* ---------- menu ---------- */
(function menu() {
  function sw(id, arr, cur, cb) {
    const el = $(id); el.innerHTML = '';
    arr.forEach(c => { const i = document.createElement('i'); i.style.background = c; if (c === cur) i.className = 'on'; i.onclick = () => { [...el.children].forEach(x => x.className = ''); i.className = 'on'; cb(c); }; el.appendChild(i); });
  }
  const faces = () => {
    const el = $('swFace'); el.innerHTML = '';
    Rg.FACES.forEach((f, i) => {
      const cv = Rg.faceThumb(i, G.skin, 46, 56); cv.title = f.n; if (i === G.face) cv.className = 'on';
      cv.onclick = () => { [...el.children].forEach(x => x.className = ''); cv.className = 'on'; G.face = i; P.char.setFaceStyle(i); };
      el.appendChild(cv);
    });
  };
  sw('swSkin', SKINS, G.skin, c => { G.skin = c; P.char.setColors(c); faces(); });
  faces();
  sw('swShorts', SHORTS, G.shorts, c => { G.shorts = c; P.char.setColors(null, c); });
  $('nameIn').value = G.name;
  $('go').onclick = () => {
    G.name = ($('nameIn').value || 'Bloquinho').slice(0, 14); P.label.userData.set(G.name);
    G.started = true; $('menu').classList.add('hidden'); $('hud').classList.remove('hidden');
    cam.dist = 14; cam.yaw = P.yaw + Math.PI; cam.pitch = .38; persist(); refreshBody();
  };
  $('reset').onclick = () => { try { localStorage.removeItem(SAVE); } catch (e) { } location.reload(); };
})();

/* ---------- capacidade / XP ---------- */
function capOf(st) {
  let s = 0, sh = 0;
  for (const k in st.shares) { s += st.shares[k] * (G.lv[k].L - 1); sh += st.shares[k]; }
  const base = st.cap0 + st.capPer * .42 * (s / sh);
  return base * (1 + .6 * tjFrac()) * buff('cap');   // tendões e articulações liberam mais carga
}
function speedCap() { return 7 + .03 * (G.stamMax - 100); }
function ratioOf(st, w) {
  if (st.wtype === 'none') return st.ratioFixed;
  if (st.wtype === 'speed') return w / speedCap();
  return Math.min(curMap.unl ? 3 : 1.3, w / capOf(st));
}
const repCost = (st, ratio) => st.cost * (.55 + .9 * Math.min(ratio, curMap.unl ? 2.2 : 1.2)) * buff('cost') * (1 - .3 * mval('articulacoes'));

/* ---------- colisão ---------- */
function pushOut(p, r, rc) {
  const cx = clamp(p.x, rc[0], rc[2]), cz = clamp(p.z, rc[1], rc[3]);
  const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
  if (d2 < r * r) {
    if (d2 > 1e-6) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
    else {
      const l = p.x - rc[0], rr = rc[2] - p.x, t = p.z - rc[1], b = rc[3] - p.z, m = Math.min(l, rr, t, b);
      if (m === l) p.x = rc[0] - r; else if (m === rr) p.x = rc[2] + r; else if (m === t) p.z = rc[1] - r; else p.z = rc[3] + r;
    }
  }
}
function collide(p, r, skip) {
  p.x = clamp(p.x, WB.x0, WB.x1); p.z = clamp(p.z, WB.z0, WB.z1);
  for (const rc of world.rects) pushOut(p, r, rc);
  for (const st of stations) {
    if (st === skip) continue;
    for (const rc of st.rects) pushOut(p, r, rc);
  }
}

/* ---------- poses livres ---------- */
function poseFree(c, pos, yaw, y, t, amp, run, time) {
  c.resetLimbs();
  c.fk(t, amp, run, time);
  const z = c.sz || 1;
  const bob = amp > .05 ? Math.abs(Math.sin(t)) * (run ? .16 : .08) * amp : 0;
  c.root.scale.setScalar(z);
  c.root.position.set(pos.x, (H0 + y + bob) * z, pos.z);
  c.root.rotation.set(0, yaw, 0);
  c.root.updateMatrixWorld(true);
}
function applyFlex(c, pos, yaw) {
  const d = c.dim;
  const zs = c.sz || 1;
  const wo = (x, z) => V(pos.x + (x * Math.cos(yaw) + z * Math.sin(yaw)) * zs, 0, pos.z + (-x * Math.sin(yaw) + z * Math.cos(yaw)) * zs);
  [0, 1].forEach(i => {
    const s = i ? -1 : 1;
    const p = wo(s * (d.legPx + .4), .05); c.reachLeg(i, p, V(Math.sin(yaw) * 0 + s * .3, .2, 1).applyAxisAngle(V(0, 1, 0), yaw));
  });
  c.torso.rotation.x = -.04;
  [0, 1].forEach(i => {
    const s = i ? -1 : 1;
    c.reachArm(i, c.tpt(s * (d.px + .85), 2.35, .15), c.tdir(s * 1, -.5, -.3));
  });
}

/* ---------- exercício ---------- */
function interact() {
  if (P.state === 'ex') { stopEx(); return; }
  if (P.state !== 'free') return;
  const sp = nearSpot();
  if (!sp) return;
  if (sp.type === 'bus') openMaps();
  else if (sp.type === 'trn') openTrn();
  else if (sp.type === 'shop') openShop();
  else if (sp.type === 'arena') Tourney.open();
  else startEx(sp.st);
}
function nearStation() {
  let best = null, bd = 3.6;
  for (const st of stations) {
    const d = Math.hypot(P.pos.x - st.useW.x, P.pos.z - st.useW.z);
    if (d < bd) { bd = d; best = st; }
  }
  return best;
}
function nearSpot() {
  const st = nearStation();
  if (st) return { type: 'st', st };
  const sh = world.shop.use, ar = world.arena.desk, bu = world.bus.use, tc = stations.trainer;
  if (tc && Math.hypot(P.pos.x - tc.use[0], P.pos.z - tc.use[1]) < 4.2) return { type: 'trn' };
  if (Math.hypot(P.pos.x - bu[0], P.pos.z - bu[1]) < 4.2) return { type: 'bus' };
  if (Math.hypot(P.pos.x - sh[0], P.pos.z - sh[1]) < 4.2) return { type: 'shop' };
  if (Math.hypot(P.pos.x - ar[0], P.pos.z - ar[1]) < 4.2) return { type: 'arena' };
  return null;
}
function startEx(st) {
  if (st.kind === 'water') {
    if (P.drinkCd > 0) { toast('Aguarde um pouco para beber de novo'); return; }
    P.drink = 2.2; P.drinkCd = 6; toast('Glub glub... 💧'); return;
  }
  if (st.lockKey && !G.unl[st.lockKey]) { toast('🔒 Treino bloqueado — conclua missões (M) para liberar ' + NAME(st.lockKey)); return; }
  if (st.occ && st.occ.remote) { toast('Ocupado por ' + st.occ.name); return; }
  if (st.occ && st.occ !== P && st.occ.evict) st.occ.evict();
  st.occ = P; P.st = st; P.state = 'enter'; P.t = 0;
  P.combo = { n: 0, lvl: 1, t: 0 };
  const c = P.char;
  c.sz = sizeOf(); st.group.scale.setScalar(c.sz); st.group.updateMatrixWorld(true);
  c.root.updateMatrixWorld(true);
  st.group.attach(c.root);
  P.snap = c.snapshot();
  P.w = G.w[st.id] !== undefined ? G.w[st.id] : st.wdef;
  P.w = clamp(P.w, st.wmin, st.wmax);
  st.setWeight(P.w);
  P.rep = null; P.reps = 0; P.cont = !!st.continuous; P.ct = 0; P.setTime = 0;
  camFor(st);
  showTrain(true);
}
function camFor(st) {
  const cd = V(st.camDir[0], 0, st.camDir[1]).normalize();
  const wx = cd.x * Math.cos(st.yaw) + cd.z * Math.sin(st.yaw), wz = -cd.x * Math.sin(st.yaw) + cd.z * Math.cos(st.yaw);
  cam.auto = { yaw: Math.atan2(wx, wz), pitch: .3, dist: st.camDist * (P.char.sz || 1), t: 1.4 };
}
function stopEx() {
  const st = P.st; if (!st) return;
  const c = P.char;
  c.root.updateMatrixWorld(true);
  scene.attach(c.root);
  st.group.scale.setScalar(1); st.group.updateMatrixWorld(true);
  P.snap = c.snapshot(); P.combo = { n: 0, lvl: 1, t: 0 };
  st.leave(c); st.occ = null;
  P.pos.copy(st.useW); P.yaw = st.yaw; P.y = 0; P.vy = 0; P.ground = true;
  P.state = 'exit'; P.t = 0; P.rep = null;
  P.st = null; showTrain(false); refreshBody(); persist();
  c.setFace('smile');
}
function adjW(dir) {
  const st = P.st; if (!st || st.wtype === 'none') return;
  let step = st.wstep;
  if (curMap.unl && st.wtype !== 'speed') step = Math.max(st.wstep, Math.pow(10, Math.floor(Math.log10(Math.max(P.w, 10))) - 1));
  P.w = clamp(Math.round((P.w + dir * step) / st.wstep) * st.wstep, st.wmin, st.wmax);
  G.w[st.id] = P.w; st.setWeight(P.w); persist();
}
$('wIn').onchange = () => {
  const st = P.st; if (!st || st.wtype === 'none' || st.wtype === 'speed') return;
  const v = parseFloat($('wIn').value); if (!isFinite(v)) return;
  P.w = clamp(Math.round(v / st.wstep) * st.wstep, st.wmin, st.wmax);
  G.w[st.id] = P.w; st.setWeight(P.w); persist();
};
$('wMinus').onclick = () => adjW(-1);
$('wPlus').onclick = () => adjW(1);

function tryRep() {
  const st = P.st;
  const ratio = ratioOf(st, P.w);
  if (!curMap.unl && st.wtype !== 'none' && st.wtype !== 'speed' && P.w > capOf(st) + .01) { if (!P.warnT || P.warnT <= 0) { toast('Peso pesado demais para você!'); P.warnT = 1.5; } return; }
  const cost = repCost(st, ratio);
  if (P.stam < cost) { if (!P.warnT || P.warnT <= 0) { toast('Sem fôlego! Descanse um pouco'); P.warnT = 1.5; } return; }
  const fat = 1 + (1 - P.stam / maxStam()) * .7;
  P.stam -= cost;
  P.rep = { p: 0, dur: (1.25 + 1.1 * Math.min(ratio, curMap.unl ? 1.8 : 1.2)) * fat, ratio };
  P.char.setFace('effort');
}
function finishRep() {
  const st = P.st, r = P.rep;
  P.rep = null; P.reps++;
  const cb = P.combo; cb.n++; cb.t = 3.8;
  const nl = cb.n >= 12 ? 3 : cb.n >= 5 ? 2 : 1;
  if (nl > cb.lvl) { cb.lvl = nl; toast('🔥 COMBO ×' + nl + '!'); mEvent('combo', nl); }
  const amt = st.xp * (.35 + 1.1 * Math.min(r.ratio, curMap.unl ? 2.4 : 1.1));
  const parts = [];
  const mm = auraMult() * buff('xp') * cb.lvl;
  mEvent('reps', null, 1); for (const k in st.shares) if (st.shares[k] >= .4) mEvent('repsK', k, 1);
  for (const k in st.shares) { const a = amt * st.shares[k]; gainXP(k, a); if (isOn(k)) parts.push(NAME(k) + ' +' + (a * mm * trainerBoost(k)).toFixed(1)); }
  if (st.extra) for (const k of EXTRA) gainXP(k, st.xp * st.extra[k] * (.3 + .9 * Math.min(r.ratio, 1.1)));
  P.char.pumpUp(Object.keys(st.shares).filter(k => MUS.includes(k)), .035);
  P.char.setMuscles(bodyMap());
  popup(parts.slice(0, 2).join('  '));
  refreshBody();
  if (P.reps % 4 === 0) persist();
}

/* ---------- câmera ---------- */
function interiorAt(x, z) { return world.interiors.find(r => !r.open && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1); }
function updateCamera(dt) {
  const c = P.char;
  let tx, ty, tz;
  if (!G.started) {
    cam.yaw = P.yaw + Math.sin(performance.now() / 3000) * .5 - .35; cam.pitch = .12; cam.dist = 11;
    tx = P.pos.x; tz = P.pos.z; ty = 3.4;
  } else if (cam.focus) {
    tx = cam.focus.x; ty = cam.focus.y; tz = cam.focus.z;
  } else {
    const rp = c.root.getWorldPosition(new T.Vector3());
    tx = rp.x; tz = rp.z; ty = P.state === 'free' || P.state === 'exit' ? rp.y + 1.0 : rp.y + .9;
  }
  const k = 1 - Math.exp(-10 * dt);
  cam.tgt.x = lerp(cam.tgt.x, tx, k); cam.tgt.y = lerp(cam.tgt.y, ty, k); cam.tgt.z = lerp(cam.tgt.z, tz, k);
  if (cam.auto) {
    const a = cam.auto, kk = 1 - Math.exp(-5 * dt);
    cam.yaw += angDiff(cam.yaw, a.yaw) * kk; cam.pitch = lerp(cam.pitch, a.pitch, kk); cam.dist = lerp(cam.dist, a.dist, kk);
    a.t -= dt; if (a.t <= 0) cam.auto = null;
  }
  const cp = Math.cos(cam.pitch);
  let x = cam.tgt.x + Math.sin(cam.yaw) * cp * cam.dist, y = cam.tgt.y + Math.sin(cam.pitch) * cam.dist, z = cam.tgt.z + Math.cos(cam.yaw) * cp * cam.dist;
  const inn = interiorAt(cam.tgt.x, cam.tgt.z);
  if (inn) {
    x = clamp(x, inn.x0 + .8, inn.x1 - .8); z = clamp(z, inn.z0 + .8, inn.z1 - .8);
    const dh = Math.hypot(x - cam.tgt.x, z - cam.tgt.z), want = Math.cos(cam.pitch) * cam.dist;
    if (dh < want) y = Math.max(y, cam.tgt.y + Math.sqrt(Math.max(0, cam.dist * cam.dist - dh * dh)) * .8);
    y = Math.min(y, inn.ymax - .6);
  } else {
    for (const r of world.interiors) {
      if (r.open) continue;
      if (x > r.x0 - .5 && x < r.x1 + .5 && z > r.z0 - .5 && z < r.z1 + .5 && y < r.ymax + 1) {
        const d = [x - r.x0, r.x1 - x, z - r.z0, r.z1 - z], m = Math.min(...d), i = d.indexOf(m);
        if (i === 0) x = r.x0 - .6; else if (i === 1) x = r.x1 + .6; else if (i === 2) z = r.z0 - .6; else z = r.z1 + .6;
      }
    }
    x = clamp(x, WB.x0 - 20, WB.x1 + 20); z = clamp(z, WB.z0 - 20, WB.z1 + 20);
  }
  y = clamp(y, .6, 60);
  camera.position.set(x, y, z);
  camera.lookAt(cam.tgt);
}

/* ---------- atualização do jogador ---------- */
function updatePlayer(dt, time) {
  const c = P.char;
  P.warnT = Math.max(0, (P.warnT || 0) - dt);
  P.drinkCd = Math.max(0, P.drinkCd - dt);
  const mst = maxStam();
  let regen = 0;
  const regenMul = Math.pow(mst / 100, .6) * buff('regen');
  const kk = modal ? {} : keys;
  if (P.state === 'tour') { P.stam = clamp(P.stam + 3 * regenMul * dt, 0, mst); return; }

  if (!G.started) {
    poseFree(c, P.pos, P.yaw, 0, 0, 0, false, time);
    return;
  }

  if (P.state === 'free' || P.state === 'exit') {
    let dx = 0, dz = 0;
    if (P.state === 'free') {
      const f = (kk.KeyW || kk.ArrowUp ? 1 : 0) - (kk.KeyS || kk.ArrowDown ? 1 : 0);
      const r = (kk.KeyD || kk.ArrowRight ? 1 : 0) - (kk.KeyA || kk.ArrowLeft ? 1 : 0);
      const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
      dx = fx * f + rx * r; dz = fz * f + rz * r;
    }
    const moving = dx * dx + dz * dz > .01;
    const flexing = kk.KeyF && !moving && P.state === 'free';
    P.flexK = clamp(P.flexK + (flexing ? 1 : -1) * dt * 3.2, 0, 1);
    let run = false;
    if (moving) {
      const l = Math.hypot(dx, dz); dx /= l; dz /= l;
      run = (kk.ShiftLeft || kk.ShiftRight) && P.stam > 6;
      const sp = run ? 19 : 12;
      P.pos.x += dx * sp * dt; P.pos.z += dz * sp * dt;
      collide(P.pos, 1.0);
      const ty = Math.atan2(dx, dz);
      P.yaw += angDiff(P.yaw, ty) * (1 - Math.exp(-14 * dt));
      P.walkT += dt * (run ? 14 : 10.5);
      P.amp = lerp(P.amp, 1, 1 - Math.exp(-12 * dt));
      if (run) P.stam -= 4 * dt;
      regen = run ? 0 : 2.2;
    } else {
      P.amp = lerp(P.amp, 0, 1 - Math.exp(-12 * dt));
      regen = P.flexK > .1 ? 4.5 : 6;
    }
    if (P.state === 'free') {
      if (jumpReq && P.ground) { P.vy = 22; P.ground = false; }
      jumpReq = false;
    }
    if (!P.ground) { P.vy -= 70 * dt; P.y += P.vy * dt; if (P.y <= 0) { P.y = 0; P.vy = 0; P.ground = true; } }
    poseFree(c, P.pos, P.yaw, P.y, P.walkT, P.amp, run, time);
    if (P.flexK > 0 && P.state === 'free') {
      const sn = c.snapshot();
      applyFlex(c, P.pos, P.yaw);
      c.blendFrom(sn, ease(P.flexK));
      c.setFace('effort');
    } else if (P.state === 'free') c.setFace(P.stam < mst * .18 ? 'tired' : 'smile');
    if (P.state === 'exit') {
      P.t += dt;
      c.blendFrom(P.snap, 1 - ease(P.t / .5));
      if (P.t >= .5) P.state = 'free';
    }
    if (P.drink > 0) { P.drink -= dt; P.stam += mst * .2 * dt; }
  } else if (P.state === 'enter') {
    P.t += dt;
    const st = P.st;
    st.pose(c, 0, dt);
    c.blendFrom(P.snap, ease(P.t / .55));
    if (P.t >= .55) P.state = 'ex';
  } else if (P.state === 'ex') {
    const st = P.st;
    P.setTime += dt;
    if (P.cont) {
      const spd = P.w, ratio = ratioOf(st, spd);
      P.ct += dt;
      P.stam -= (.9 + 3.4 * Math.pow(ratio, 1.5)) * dt * buff('cost');
      const before = Math.floor(G.stamMax / 10);
      G.stamMax = Math.min(1000, G.stamMax + (.15 + .55 * Math.min(ratio, 1.2)) * auraMult() * buff('xp') * dt);
      if (Math.floor(G.stamMax / 10) > before) { toast('Resistência máxima: ' + Math.floor(G.stamMax)); P.stam += 4; mEvent('stam'); }
      for (const k in st.shares) gainXP(k, ratio * st.shares[k] * .8 * dt);
      for (const k of EXTRA) gainXP(k, ratio * st.extra[k] * .8 * dt);
      st.pose(c, P.ct, dt); P.eNow = P.ct;
      c.setFace(ratio > .85 ? 'effort' : 'smile');
      P.char.setMuscles(bodyMap());
      if (P.stam <= 0) { P.stam = 0; toast('Sem fôlego! Esteira parada'); stopEx(); return; }
      if (Math.floor(P.ct) % 3 === 0 && !P._rb) { P._rb = true; refreshBody(); } else if (Math.floor(P.ct) % 3 !== 0) P._rb = false;
    } else {
      if (kk.Space && !P.rep) tryRep();
      if (!P.rep && P.combo.n > 0) { P.combo.t -= dt; if (P.combo.t <= 0) { P.combo.n = 0; P.combo.lvl = 1; } }
      let e = 0;
      if (P.rep) {
        P.rep.p += dt / P.rep.dur;
        e = .5 - .5 * Math.cos(Math.PI * 2 * Math.min(1, P.rep.p));
        if (P.rep.p >= 1) { finishRep(); e = 0; if (kk.Space) tryRep(); }
      } else {
        regen = 5.5;
        c.setFace(P.stam < mst * .18 ? 'tired' : 'smile');
      }
      if (!P.rep && P.stam < mst * .18) e = 0;
      st.pose(c, e, dt); P.eNow = e;
    }
  }
  if (P.state === 'free' || P.state === 'exit' || (P.state === 'ex' && !P.cont)) P.stam += regen * regenMul * dt;
  P.stam = clamp(P.stam, 0, mst);
}

/* ---------- NPCs (bots da academia) ----------
   Totalmente determinísticos: posição, treino, força e aparência saem da semente (academia + bot + janela de 80 s) e do
   relógio comum da sala. Assim TODOS os jogadores online veem o mesmo bot, no mesmo lugar, no mesmo equipamento. */
const NPC_NAMES = ['Bloco_Maromba', 'LuizGym99', 'Noob_do_Treino', 'Sarah_Fit', 'Tiozao_Halter'];
const NPC_SLOT = 80;
const hashS = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const roomNow = () => Net.now() / 1000;
const npcs = [];
function makeNpc(i) {
  const r = Extras.mulberry(hashS('npc' + i));
  const c = new Rg.Char({ skin: SKINS[(r() * SKINS.length) | 0], shorts: SHORTS[(r() * SHORTS.length) | 0], hair: HAIRS[(r() * HAIRS.length) | 0], face: (r() * Rg.FACES.length) | 0, m: {} });
  scene.add(c.root);
  const n = { i, c, name: NPC_NAMES[i], pos: V(0, 0, 14), yaw: 0, walkT: 0, st: null, plan: null, planKey: '', label: makeLabel(NPC_NAMES[i], '#cfe6ff'), speakT: 0, aura: null, snap: null, mode: 'free', snapT: -1 };
  n.evict = () => { npcDetach(n); n.blockSlot = n.planKey; n.label.userData.set('Pode usar!', '#9dff9d'); n.speakT = 2.5; };
  npcs.push(n);
}
/* aparência dependente da academia: força e aura */
function npcSetup() {
  npcs.forEach(n => {
    npcDetach(n);
    const r = Extras.mulberry(hashS(G.map + 'f' + n.i)), idx = curIdx();
    const lvl = n.i === 2 ? 0 : clamp(.08 + idx * .07 + r() * .45, 0, 1);
    const m = {}; MUS.forEach(k => { m[k] = n.i === 2 ? 0 : clamp(lvl + (r() - .5) * .3, 0, 1); });
    n.c.setMuscles(m, true);
    if (n.aura) { n.aura.dispose(); n.aura = null; }
    const tr = Math.min(AU.length - 1, Math.floor(r() * (1.5 + idx * .5)));
    if (tr > 0) { n.aura = new Aura(tr, .7); scene.add(n.aura.group); }
    n.planKey = ''; n.plan = null; n.blockSlot = '';
  });
}
function npcDetach(n) {
  const st = n.st; if (!st) return;
  const c = n.c; c.root.updateMatrixWorld(true);
  scene.attach(c.root); n.snap = c.snapshot();
  st.leave(c); if (st.occ === n) st.occ = null;
  n.st = null; n.mode = 'free'; n.exitT = 0;
  c.setFace('smile');
}
const NPC_CAND = () => stations.filter(s => s.kind !== 'water' && s.useW);
function npcPlan(n, slot) {
  const r = Extras.mulberry(hashS(G.map + 'p' + n.i + ':' + slot));
  const home = V(-9 + ((n.i * 4.7 + hashS(G.map + n.i) % 7) % 18), 0, 5 + (n.i * 3.3 + hashS(G.map + 'z' + n.i) % 5) % 12);
  const cand = NPC_CAND().filter((s, j) => j % npcs.length === n.i);
  let st = cand.length && r() > .12 ? cand[(r() * cand.length) | 0] : null;
  const tIdle = 2 + r() * 8, life = 20 + r() * 20;
  const hub = V(-8 + r() * 16, 0, r() * 12);
  let pts = [home], len = 0;
  if (st) pts = [home, hub, st.useW.clone()];
  const seg = []; for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z); seg.push(d); len += d; }
  const w = st && st.wtype !== 'none' ? clamp(Math.round((st.wmin + (Math.max(st.wmin, Math.min(st.wmax, st.cap0 + st.capPer * (1 + r() * 13))) - st.wmin) * (.3 + r() * .4)) / st.wstep) * st.wstep, st.wmin, st.wmax) : 0;
  return { st, tIdle, life, pts, seg, len, walk: len / 9, w, home };
}
function npcAlong(p, d, back) {
  const pts = back ? p.pts.slice().reverse() : p.pts, seg = back ? p.seg.slice().reverse() : p.seg;
  for (let k = 0; k < seg.length; k++) {
    if (d <= seg[k] || k === seg.length - 1) { const f = seg[k] > 0 ? Math.min(1, d / seg[k]) : 1; return { x: pts[k].x + (pts[k + 1].x - pts[k].x) * f, z: pts[k].z + (pts[k + 1].z - pts[k].z) * f, yaw: Math.atan2(pts[k + 1].x - pts[k].x, pts[k + 1].z - pts[k].z), mv: f < 1 }; }
  }
  return { x: pts[0].x, z: pts[0].z, yaw: 0, mv: false };
}
function updateNpc(n, dt, time) {
  const c = n.c;
  n.speakT -= dt; if (n.speakT < 0 && n.label.userData.txt !== n.name) { n.label.userData.set(n.name, '#cfe6ff'); n.label.userData.txt = n.name; }
  const T0 = roomNow() + n.i * 17.3, slot = Math.floor(T0 / NPC_SLOT), u = T0 - slot * NPC_SLOT, key = G.map + slot;
  if (n.planKey !== key) { npcDetach(n); n.plan = npcPlan(n, slot); n.planKey = key; }
  const p = n.plan, st = p.st;
  const tEnter = p.tIdle + p.walk, tTrain = tEnter + .55, tExit = tTrain + p.life, tBack = tExit + .5, tEnd = tBack + p.walk;
  const blocked = st && (n.blockSlot === key || (st.occ && st.occ !== n));
  const inStn = st && u >= tEnter && u < tExit && !blocked;
  if (!inStn && n.st) npcDetach(n);
  if (inStn) {
    if (!n.st) {
      c.root.updateMatrixWorld(true);
      poseFree(c, st.useW, st.yaw, 0, 0, 0, false, 0);
      st.group.attach(c.root); n.snap = c.snapshot();
      st.occ = n; n.st = st; if (st.wtype !== 'none') st.setWeight(p.w);
    }
    const tt = u - tTrain;
    if (tt < 0) { st.pose(c, 0, dt); c.blendFrom(n.snap, ease((u - tEnter) / .55)); }
    else if (st.continuous) { st.pose(c, tt, dt); c.setFace('smile'); }
    else {
      const cyc = tt % 22.4;
      if (cyc >= 18.4) { st.pose(c, 0, dt); c.setFace('tired'); }
      else { const e = .5 - .5 * Math.cos(Math.PI * 2 * ((cyc % 2.3) / 2.3)); st.pose(c, e, dt); c.setFace('effort'); }
    }
    return;
  }
  // fora do equipamento: andando, parado em casa ou de pé ao lado do equipamento (quando ocupado)
  let x, z, yaw, mv = false;
  if (!st || u < p.tIdle || u >= tEnd) { x = p.home.x; z = p.home.z; yaw = n.yaw; }
  else if (u < tEnter) { const a = npcAlong(p, (u - p.tIdle) * 9, false); x = a.x; z = a.z; yaw = a.yaw; mv = a.mv; }
  else if (u < tExit) { x = st.useW.x + Math.cos(st.yaw) * 1.8; z = st.useW.z - Math.sin(st.yaw) * 1.8; yaw = st.yaw + 2.4; }
  else if (u < tBack) { x = st.useW.x; z = st.useW.z; yaw = st.yaw; }
  else { const a = npcAlong(p, (u - tBack) * 9, true); x = a.x; z = a.z; yaw = a.yaw; mv = a.mv; }
  const dn = Math.hypot(x - n.pos.x, z - n.pos.z);
  if (dn > 4) n.pos.set(x, 0, z); else { n.pos.x += (x - n.pos.x) * Math.min(1, dt * 14); n.pos.z += (z - n.pos.z) * Math.min(1, dt * 14); }
  n.yaw += angDiff(n.yaw, yaw) * Math.min(1, dt * 10);
  if (mv) n.walkT += dt * 9;
  poseFree(c, n.pos, n.yaw, 0, n.walkT, mv ? 1 : 0, false, time + n.i * 3.1);
  c.setFace('smile');
  if (u >= tExit && u < tBack && n.snap) c.blendFrom(n.snap, 1 - ease((u - tExit) / .5));
}
for (let i = 0; i < 5; i++) makeNpc(i);




/* ---------- painel de anatomia (qual músculo está sendo treinado) ---------- */
const ANAT = (function () {
  const el = (cx, cy, rx, ry, k, rot) => '<ellipse class="mz" data-m="' + k + '" cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '"' + (rot ? ' transform="rotate(' + rot + ' ' + cx + ' ' + cy + ')"' : '') + '/>';
  const ci = (cx, cy, r, k) => '<circle class="mz" data-m="' + k + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
  const jt = (cx, cy, k) => '<circle class="jt ' + (k === 'tendoes' ? 't' : 'a') + '" data-m="' + k + '" cx="' + cx + '" cy="' + cy + '" r="6"/>';
  const body = (x) => '<g transform="translate(' + x + ' 0)"><circle cx="0" cy="38" r="24" fill="#2a303c"/><rect x="-10" y="58" width="20" height="14" fill="#2a303c"/>' +
    '<path d="M-48 76 L48 76 L26 205 L40 232 L-40 232 L-26 205 Z" fill="#2a303c"/>' +
    '<rect x="-40" y="228" width="34" height="170" rx="14" fill="#2a303c"/><rect x="6" y="228" width="34" height="170" rx="14" fill="#2a303c"/>' +
    '<rect x="-72" y="84" width="22" height="130" rx="10" fill="#2a303c" transform="rotate(8 -61 84)"/><rect x="50" y="84" width="22" height="130" rx="10" fill="#2a303c" transform="rotate(-8 61 84)"/></g>';
  const front = '<g transform="translate(110 0)">' +
    ci(-48, 84, 17, 'ombros') + ci(48, 84, 17, 'ombros') +
    '<rect class="mz" data-m="peito" x="-34" y="84" width="32" height="38" rx="12"/><rect class="mz" data-m="peito" x="2" y="84" width="32" height="38" rx="12"/>' +
    [0, 1, 2, 3].map(r => [-1, 1].map(sx => '<rect class="mz" data-m="abdomen" x="' + (sx < 0 ? -21 : 2) + '" y="' + (128 + r * 18) + '" width="19" height="16" rx="5"/>').join('')).join('') +
    el(-30, 160, 7, 24, 'obliquos', 6) + el(30, 160, 7, 24, 'obliquos', -6) + el(-37, 132, 5, 13, 'serratil', 8) + el(37, 132, 5, 13, 'serratil', -8) + el(0, 66, 10, 9, 'pescoco') +
    el(-9, 292, 6, 30, 'adutores') + el(9, 292, 6, 30, 'adutores') +
    el(-64, 122, 11, 26, 'biceps', 8) + el(64, 122, 11, 26, 'biceps', -8) +
    el(-76, 176, 10, 28, 'antebraco', 8) + el(76, 176, 10, 28, 'antebraco', -8) +
    el(-20, 272, 18, 46, 'quadriceps') + el(20, 272, 18, 46, 'quadriceps') +
    el(-23, 354, 12, 34, 'panturrilha') + el(23, 354, 12, 34, 'panturrilha') +
    jt(-70, 150, 'articulacoes') + jt(70, 150, 'articulacoes') + jt(-46, 84, 'articulacoes') + jt(46, 84, 'articulacoes') +
    jt(-84, 208, 'tendoes') + jt(84, 208, 'tendoes') + jt(-20, 228, 'articulacoes') + jt(20, 228, 'articulacoes') +
    jt(-22, 320, 'articulacoes') + jt(22, 320, 'articulacoes') + jt(-23, 392, 'tendoes') + jt(23, 392, 'tendoes') + '</g>';
  const back = '<g transform="translate(330 0)">' +
    ci(-48, 84, 17, 'ombros') + ci(48, 84, 17, 'ombros') +
    '<path class="mz" data-m="costas" d="M-38 90 L38 90 L24 150 L-24 150 Z"/>' +
    '<path class="mz" data-m="trapezio" d="M-12 62 L12 62 L38 88 L-38 88 Z"/>' +
    el(0, 164, 20, 14, 'lombar') +
    el(-64, 122, 11, 26, 'triceps', 8) + el(64, 122, 11, 26, 'triceps', -8) +
    el(-76, 176, 10, 28, 'antebraco', 8) + el(76, 176, 10, 28, 'antebraco', -8) +
    el(-17, 214, 19, 20, 'gluteos') + el(17, 214, 19, 20, 'gluteos') + el(0, 66, 10, 9, 'pescoco') + ci(-28, 106, 9, 'ombrosPost') + ci(28, 106, 9, 'ombrosPost') + el(-20, 276, 16, 38, 'posterior') + el(20, 276, 16, 38, 'posterior') +
    el(-23, 354, 12, 34, 'panturrilha') + el(23, 354, 12, 34, 'panturrilha') +
    jt(-70, 150, 'articulacoes') + jt(70, 150, 'articulacoes') + jt(-84, 208, 'tendoes') + jt(84, 208, 'tendoes') +
    jt(-22, 320, 'articulacoes') + jt(22, 320, 'articulacoes') + jt(-23, 392, 'tendoes') + jt(23, 392, 'tendoes') + '</g>';
  return '<svg viewBox="0 0 440 410" width="100%">' + body(110) + body(330) + front + back +
    '<text x="110" y="408" font-size="15" fill="#9aa4b2" text-anchor="middle" font-weight="700">FRENTE</text><text x="330" y="408" font-size="15" fill="#9aa4b2" text-anchor="middle" font-weight="700">COSTAS</text></svg>';
})();
let anatKey = '';
function showAnat(on) {
  const a = $('anat'); a.classList.toggle('hidden', !on); bodyPanel.style.display = on ? 'none' : '';
  if (!on) return;
  a.innerHTML = '<div id="anTitle"></div><div id="anFig">' + ANAT + '</div><div id="anRows"></div>';
  anatKey = '';
}
function updateAnat() {
  const st = P.st; if (!st) return;
  const act = {};
  for (const k in st.shares) act[k] = st.shares[k];
  const tj = st.extra && st.wtype !== 'speed';
  if (tj) EXTRA.forEach(k => act[k] = st.extra[k] * 1.4);
  if (st.endurance) EXTRA.forEach(k => act[k] = .6);
  const mx = Math.max(...Object.values(act), .001);
  $('anFig').querySelectorAll('[data-m]').forEach(e => {
    const v = act[e.dataset.m];
    e.classList.toggle('on', !!v); e.classList.toggle('beat', !!v && !!P.rep);
    e.style.opacity = v ? (.55 + .45 * Math.min(1, v / mx)) : '';
  });
  const keys = Object.keys(act).filter(k => !EXTRA.includes(k)).sort((a, b) => act[b] - act[a]).concat(EXTRA.filter(k => act[k]));
  const key = keys.join() + '|' + st.id + '|' + keys.map(k => G.lv[k].L + ':' + Math.floor(G.lv[k].xp)).join();
  if (key === anatKey) return; anatKey = key;
  const main = keys.filter(k => !EXTRA.includes(k));
  $('anTitle').innerHTML = '<small>TREINANDO</small>' + (main.length ? main.map(k => NAME(k).toUpperCase()).join(' · ') : 'RESISTÊNCIA');
  $('anRows').innerHTML = keys.map(k => {
    const s = G.lv[k], pct = s.L >= maxL(k) ? 100 : s.xp / need(s.L) * 100, isx = EXTRA.includes(k);
    return '<div class="ar' + (isx ? ' x' : '') + '"><div class="t"><b>' + NAME(k) + '</b><span>' + (isx ? '' : Math.round(act[k] * 100) + '% · ') + 'nív. ' + s.L + '</span></div><div class="mb"><div style="width:' + pct + '%"></div></div></div>';
  }).join('');
}


/* ---------- missões: 16 por academia, cada jogador sorteia 5, uma ativa por vez (aceita no centro de treinadores) ---------- */
function mState(id) {
  id = id || G.map;
  const M = G.miss.maps = G.miss.maps || {};
  if (!M[id]) {
    const idx = Math.max(0, MAPS.findIndex(m => m.id === id)), pool = Extras.missionPool(idx).slice();
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    M[id] = { picks: pool.slice(0, 5).map(q => q.id), done: [], active: null, prog: 0 };
  }
  return M[id];
}
const mDef = (id, mapId) => Extras.missionPool(Math.max(0, MAPS.findIndex(m => m.id === (mapId || G.map)))).find(q => q.id === id);
function activeM() { const st = mState(); return st.active ? mDef(st.active) : null; }
function mProg(q, st) {
  if (q.kind === 'lvl') return G.lv[q.key].L;
  if (q.kind === 'stam') return Math.floor(G.stamMax);
  return st.prog;
}
function mEvent(kind, key, n) {
  const st = mState(), q = activeM(); if (!q) return;
  let hit = false;
  if (kind === 'reps' && q.kind === 'reps') { st.prog += n; hit = true; }
  else if (kind === 'repsK' && q.kind === 'repsK' && q.key === key) { st.prog += n; hit = true; }
  else if (kind === 'combo' && ((q.kind === 'combo2' && key >= 2) || (q.kind === 'combo3' && key >= 3))) { st.prog += 1; hit = true; }
  else if (kind === 'tour' && q.kind === 'tour') { st.prog = 1; hit = true; }
  else if (kind === 'podium' && q.kind === 'podium') { st.prog = 1; hit = true; }
  else if (kind === 'earn' && q.kind === 'earn') { st.prog += n; hit = true; }
  else if ((kind === 'lvl' && q.kind === 'lvl') || (kind === 'stam' && q.kind === 'stam') || kind === 'chk') hit = true;
  if (!hit) return;
  if (mProg(q, st) >= q.target) {
    G.money += q.reward; G.miss.done++; st.done.push(q.id); st.active = null; st.prog = 0;
    toast('✅ Missão cumprida! +$ ' + q.reward);
    Extras.TIERS.forEach(t => { if (G.miss.done >= t.n && !G.unl[t.key]) { G.unl[t.key] = true; toast('🔓 Liberado: ' + t.txt); P.char.setMuscles(bodyMap()); } });
    persist();
    if (!$('trn').classList.contains('hidden')) renderTrn();
  }
  renderMissions();
}
let missKey = '';
function renderMissions() {
  const el = $('missions'); if (!el) return;
  const st = mState(), q = activeM(), nxt = Extras.TIERS.find(t => !G.unl[t.key]);
  const pr = q ? Math.min(mProg(q, st), q.target) : 0;
  const key = G.mhide + '|' + G.map + '|' + G.miss.done + '|' + (q ? q.id + pr : '-') + '|' + st.done.length;
  if (key === missKey) return; missKey = key;
  if (G.mhide) { el.innerHTML = '<h3><span>📜 MISSÃO</span><small>M abrir</small></h3>'; el.onclick = () => { G.mhide = false; renderMissions(); }; return; }
  el.onclick = null;
  el.innerHTML = '<h3><span>📜 MISSÃO (' + st.done.length + '/5 aqui)</span><small>M fechar</small></h3>' + (q ?
    '<div class="ms"><div class="t"><span>' + q.text + '</span><b>$' + q.reward + '</b></div><div class="mb"><div style="width:' + Math.min(100, pr / q.target * 100) + '%"></div></div><div style="opacity:.7">' + pr + ' / ' + q.target + '</div></div>' :
    '<div style="opacity:.8">' + (st.done.length >= 5 ? '✅ Você concluiu as 5 missões desta academia!' : 'Nenhuma missão ativa — pegue uma no <b>Centro de Treinadores</b>.') + '</div>') +
    (nxt ? '<div style="opacity:.7;margin-top:4px">Próximo desbloqueio: ' + Math.max(0, nxt.n - G.miss.done) + ' missão(ões) — ' + nxt.txt + '</div>' : '');
}

/* ---------- centro de treinadores (treinadores + missões) ---------- */
let trnTab = 'tr';
function openTrn() { modal = true; $('trn').classList.remove('hidden'); renderTrn(); }
function closeTrn() { if ($('trn').classList.contains('hidden')) return; $('trn').classList.add('hidden'); modal = false; }
$('trnX').onclick = closeTrn;
function renderTrn() {
  const pool = Extras.trainerPool(curIdx()), ids = G.trainers[G.map] || [], st = mState();
  $('trnMoney').textContent = '$ ' + G.money;
  let h = '<div class="tabs"><button data-tab="tr" class="' + (trnTab === 'tr' ? 'on' : '') + '">🧑‍🏫 Treinadores</button><button data-tab="ms" class="' + (trnTab === 'ms' ? 'on' : '') + '">📜 Missões (' + st.done.length + '/5)</button></div>';
  if (trnTab === 'tr') {
    h += '<p style="font-size:13px;opacity:.85;margin-bottom:10px">Contrate até <b>3 treinadores</b>: eles <b>seguem você</b> como mascotes e multiplicam o XP da especialidade deles enquanto você treina <b>nesta academia</b>. Contratados: <b>' + ids.length + ' / 3</b></p><div class="grid">' +
      pool.map(t => {
        const hh = ids.includes(t.id);
        return '<div class="card tcard' + (hh ? ' hired' : '') + '"><h4>🧑‍🏫 ' + t.name + '</h4><div class="foc">Especialidade: ' + t.keys.map(NAME).join(' + ') + '</div><p>Treino <b style="color:#9dff9d">×' + t.boost + '</b> de XP nessa especialidade.</p><div class="pr"><span>' + (hh ? 'contratado' : '$ ' + t.price) + '</span><button data-t="' + t.id + '"' + (!hh && (G.money < t.price || ids.length >= 3) ? ' disabled' : '') + (hh ? ' style="background:#d23b32"' : '') + '>' + (hh ? 'Dispensar' : 'Contratar') + '</button></div></div>';
      }).join('') + '</div>';
  } else {
    const q = activeM();
    h += '<p style="font-size:13px;opacity:.85;margin-bottom:10px">Cada academia tem <b>5 missões</b> sorteadas só para você (de um total de 16). Só dá para fazer <b>uma por vez</b>. Missões concluídas pagam dinheiro e liberam músculos novos.</p><div class="grid">' +
      st.picks.map((id, i) => {
        const d = mDef(id), done = st.done.includes(id), act = st.active === id;
        return '<div class="card' + (done ? ' hired' : act ? ' cur' : '') + '"><h4>Missão ' + (i + 1) + '</h4><p>' + d.text + '</p><div class="pr"><span>$ ' + d.reward + '</span>' + (done ? '<span>✅ concluída</span>' : act ? '<span>em andamento</span>' : '<button data-q="' + id + '"' + (q ? ' disabled' : '') + '>Aceitar</button>') + '</div></div>';
      }).join('') + '</div>' + (q ? '<p style="margin-top:10px;font-size:13px;opacity:.8">Termine a missão ativa para pegar outra.</p>' : '');
  }
  $('trnBody').innerHTML = h;
  $('trnBody').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { trnTab = b.dataset.tab; renderTrn(); });
  $('trnBody').querySelectorAll('[data-q]').forEach(b => b.onclick = () => { st.active = b.dataset.q; st.prog = 0; toast('📜 Missão aceita!'); persist(); mEvent('chk'); renderMissions(); renderTrn(); });
  $('trnBody').querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    const t = pool.find(x => x.id === b.dataset.t), L = G.trainers[G.map] = G.trainers[G.map] || [];
    const i = L.indexOf(t.id);
    if (i >= 0) L.splice(i, 1);
    else if (L.length < 3 && G.money >= t.price) { G.money -= t.price; L.push(t.id); toast('🧑‍🏫 ' + t.name + ' contratado!'); }
    refreshBody(); persist(); renderTrn(); placeTrainers();
  });
}
/* treinadores = mascotes que seguem o jogador */
let pets = [];
function placeTrainers() {
  pets.forEach(p => { scene.remove(p.c.root); scene.remove(p.lb); });
  pets = [];
  const ids = G.trainers[G.map] || [], pool = Extras.trainerPool(curIdx());
  ids.forEach((id, i) => {
    const t = pool.find(x => x.id === id); if (!t) return;
    const m = {}; MUS.forEach(k => m[k] = .5 + .35 * (i / 2));
    const c = new Rg.Char({ skin: SKINS[t.skin], shorts: SHORTS[t.shorts], hair: HAIRS[t.hair % HAIRS.length], face: (t.skin * 5 + t.hair * 3 + t.shorts) % Rg.FACES.length, m });
    scene.add(c.root);
    const lb = makeLabel(t.name.split(' ').slice(-2).join(' ') + ' ×' + t.boost, '#9dd3ff'); scene.add(lb); lb.scale.set(3.6, .6, 1);
    const ang = [1.3, -1.3, 2.6][i];
    pets.push({ c, lb, i, ang, pos: V(P.pos.x + Math.sin(ang) * 2.5, 0, P.pos.z + Math.cos(ang) * 2.5), yaw: 0, walkT: 0, amp: 0, t });
  });
}
function updatePets(dt, time) {
  pets.forEach(p => {
    const away = P.state === 'tour';
    const ex = P.state === 'ex' && P.st;
    const base = ex ? P.st.useW : P.pos;
    const bx = base.x + Math.sin(P.yaw + p.ang) * (ex ? 2.8 : 2.2), bz = base.z + Math.cos(P.yaw + p.ang) * (ex ? 2.8 : 2.2);
    p.c.root.visible = p.lb.visible = !away;
    if (away) return;
    const dx = bx - p.pos.x, dz = bz - p.pos.z, d = Math.hypot(dx, dz);
    if (d > 14) { p.pos.set(bx, 0, bz); }
    else if (d > .25) { const sp = Math.min(d * 4, d > 3 ? 9 : 5.5) * dt; p.pos.x += dx / d * sp; p.pos.z += dz / d * sp; p.yaw += angDiff(p.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 10); }
    else p.yaw += angDiff(p.yaw, P.yaw) * Math.min(1, dt * 4);
    const mv = d > .4;
    p.amp += ((mv ? 1 : 0) - p.amp) * Math.min(1, dt * 8);
    if (mv) p.walkT += dt * (d > 3 ? 14 : 10);
    poseFree(p.c, p.pos, p.yaw, 0, p.walkT, p.amp, d > 3, time + p.i);
    p.c.setFace('smile'); p.c.tick(dt);
    const h = p.c.headWorld(); p.lb.position.set(h.x, h.y + .2, h.z);
  });
}

/* ---------- itens, loja, mapas ---------- */
function track(o) { dyn.push(o); return o; }
function makeFixed(name, x, z, yaw, col) {
  const m = {}; MUS.forEach(k => m[k] = .5);
  const c = new Rg.Char({ skin: SKINS[2], shorts: col, hair: HAIRS[1], m });
  scene.add(c.root); track(c.root);
  poseFree(c, V(x, 0, z), yaw, 0, 0, 0, false, 0);
  const lb = track(makeLabel(name, '#ffe46b'));
  const h = c.headWorld(); lb.position.set(h.x, h.y + .2, h.z);
}
function disposeTree(o) { o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); }
const shopItems = () => curMap.shop.map(id => IT.find(i => i.id === id));
const media = () => { const ks = ACTK().filter(k => k !== 'porte'); return ks.reduce((a, k) => a + G.lv[k].L, 0) / ks.length; };

function loadMap(id, travel) {
  const idx = Math.max(0, MAPS.findIndex(m => m.id === id)), m = MAPS[idx];
  if (world) {
    if (P.state === 'ex') stopEx();
    Tourney.reset(); P.state = 'free'; closeTrn(); $('tourBar').classList.add('hidden'); cam.focus = null;
    npcs.forEach(n => npcDetach(n));
    Net.clearOcc();
    scene.remove(world.root); disposeTree(world.root);
    scene.remove(stations.root); disposeTree(stations.root);
    dyn.forEach(o => { scene.remove(o); }); dyn.length = 0;
    pedAuras.forEach(a => a.dispose()); pedAuras.length = 0;
  }
  curMap = m; G.map = m.id;
  world = World.build(scene, m.world);
  stations = Gym.buildGym(scene, World, { pal: m.pal, room: m.room, eq: Object.assign({}, m.eq, { unl: !!m.unl }), equip: m.equip });
  ARENA = world.arena; WB = world.bounds;
  Tourney.setArena(ARENA);
  makeFixed('Vendedor', world.shop.cashier[0], world.shop.cashier[1], Math.PI, '#e08a00');
  makeFixed('Juiz do Torneio', ARENA.desk[0], ARENA.desk[1] + 3.9, Math.PI, '#d23b32');
  world.shop.peds.forEach(p => {
    const a = new Aura(p.tier, .42); a.group.position.set(p.x, 1.1, p.z); scene.add(a.group); pedAuras.push(a);
    const A = AU[p.tier];
    const lb = track(makeLabel(A.name + '  $' + A.cost, A.color)); lb.position.set(p.x, 4.9, p.z); lb.scale.set(4.2, .8, 1);
  });
  placeTrainers(); npcSetup();
  stations.forEach(st => { if (st.lockKey) { const lb = track(makeLabel('🔒 ' + NAME(st.lockKey), '#ffcc66')); lb.position.set(st.group.position.x, 7.4, st.group.position.z); lb.scale.set(3, .56, 1); lb.userData.lock = st; } });
  if (travel) { P.pos.set(world.bus.use[0] + 3, 0, world.bus.use[1] - 1); P.yaw = Math.PI; }
  else if (!G.started) { P.pos.set(0, 0, 17); P.yaw = Math.PI; }
  poseFree(P.char, P.pos, P.yaw, 0, 0, 0, false, 0);
  cam.tgt.set(P.pos.x, 3, P.pos.z);
  if (shopOpen()) renderShop();
  persist();
}
const shopOpen = () => !$('shop').classList.contains('hidden');

function openMaps() { modal = true; $('maps').classList.remove('hidden'); renderMaps(); }
function closeMaps() { if ($('maps').classList.contains('hidden')) return; $('maps').classList.add('hidden'); modal = false; }
$('mapsX').onclick = closeMaps;
function renderMaps() {
  const md = media();
  $('mapsBody').innerHTML = '<div style="margin-bottom:10px;font-size:15px">Sua média de nível: <b style="color:#ffe46b;font-size:20px">' + md.toFixed(1) + '</b> <small style="opacity:.7">(média de músculos, tendões e articulações)</small></div><div class="grid">' +
    MAPS.map((m, i) => {
      const open = i <= G.unlocked || md >= m.need, cur = m.id === curMap.id;
      return '<div class="card' + (cur ? ' cur' : '') + '" style="' + (open ? '' : 'opacity:.6') + '"><h4>' + m.icon + ' ' + m.name + '</h4><p>' + m.sub + '<br><small>Campeonato: ' + m.arena.name + ' · Loja: ' + (m.world.shopSign ? m.world.shopSign[0] : 'LOJA DO BLOCO') + '<br>Equipamentos: XP ×' + m.eq.xp + ', carga ×' + m.eq.cap + '</small></p><div class="pr"><span style="font-size:13px">' + (open ? 'liberada' : '🔒 média ' + m.need) + '</span><button data-m="' + m.id + '"' + (!open || cur ? ' disabled' : '') + '>' + (cur ? 'Você está aqui' : 'Viajar') + '</button></div></div>';
    }).join('') + '</div>';
  $('mapsBody').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { closeMaps(); loadMap(b.dataset.m, true); toast('🚌 Chegou em ' + curMap.name); });
}

/* inventário dinâmico: só mostra o que você tem (teclas 1-9) */
let invList = [], invKey = '';
function refreshInv() {
  const owned = IT.filter(it => (G.inv[it.id] || 0) > 0).slice(0, 9);
  const key = owned.map(i => i.id + ':' + G.inv[i.id]).join(',');
  if (key !== invKey) {
    invKey = key; invList = owned;
    const inv = $('inv'); inv.innerHTML = '';
    owned.forEach((it, i) => {
      const d = document.createElement('div'); d.className = 'slot'; d.title = it.name + ' — ' + it.desc;
      d.innerHTML = '<i>' + (i + 1) + '</i>' + it.icon + '<b>' + G.inv[it.id] + '</b>';
      d.onclick = () => useItem(it.id); inv.appendChild(d);
    });
  }
  const bh = Object.keys(G.buffs).filter(id => G.buffs[id] > 0).map(id => { const it = IT.find(i => i.id === id); return '<div>' + it.icon + ' ' + it.name + ' ' + Math.ceil(G.buffs[id]) + 's</div>'; }).join('');
  if ($('buffs').innerHTML !== bh) $('buffs').innerHTML = bh;
}
function useItem(id) {
  const it = IT.find(i => i.id === id);
  if (!it || !(G.inv[id] > 0)) { toast('Você não tem ' + (it ? it.name : 'esse item')); return; }
  if (it.instant) {
    if (it.instant.stamFull) P.stam = maxStam();
    if (it.instant.stam) P.stam = Math.min(maxStam(), P.stam + it.instant.stam);
    if (it.instant.stamMax) { G.stamMax = Math.min(1000, G.stamMax + it.instant.stamMax); P.stam += it.instant.stamMax; }
  }
  if (it.dur) G.buffs[id] = it.dur;
  G.inv[id]--; toast(it.icon + ' ' + it.name + ' usado!'); refreshInv(); persist();
}
function addMoney(n) { G.money += n; refreshBody(); persist(); }

let shopTab = 'c', confirmId = null;
function openShop() { $('shTitle').textContent = '🛒 ' + (curMap.world.shopSign ? curMap.world.shopSign[0] : 'LOJA DO BLOCO'); modal = true; shopTab = 'c'; confirmId = null; $('shop').classList.remove('hidden'); renderShop(); }
function closeShop() { if ($('shop').classList.contains('hidden')) return; $('shop').classList.add('hidden'); modal = false; confirmId = null; }
$('shX').onclick = closeShop;
$('tabC').onclick = () => { shopTab = 'c'; confirmId = null; renderShop(); };
$('tabA').onclick = () => { shopTab = 'a'; confirmId = null; renderShop(); };
function renderShop() {
  $('shMoney').textContent = '$ ' + G.money;
  $('tabC').className = shopTab === 'c' ? 'on' : ''; $('tabA').className = shopTab === 'a' ? 'on' : '';
  let h = '';
  if (shopTab === 'c') {
    h = '<div class="grid">' + shopItems().map((it, i) => '<div class="card"><h4>' + it.icon + ' ' + it.name + '</h4><p>' + it.desc + '</p><div class="pr"><span>$ ' + it.price + '</span><button data-b="' + it.id + '"' + (G.money < it.price ? ' disabled' : '') + '>Comprar</button></div><div style="font-size:11px;opacity:.7;margin-top:4px">Você tem: ' + (G.inv[it.id] || 0) + '</div></div>').join('') + '</div>';
  } else {
    h = '<div class="warn">⚠ Comprar uma aura <b>zera TODO o seu progresso</b> (músculos, tendões, articulações, resistência máxima e pesos). Você mantém o dinheiro. Quanto mais lendária a aura, mais rápido você treina de novo.</div><div class="grid">' +
      AU.slice(1).map(A => {
        const cur = G.aura === A.id, low = A.id < G.aura;
        const label = cur ? 'Equipada' : low ? 'Superada' : confirmId === A.id ? 'Confirmar!' : 'Comprar';
        return '<div class="card' + (cur ? ' cur' : '') + '"><div class="rar" style="color:' + A.color + '">' + A.rar.toUpperCase() + '</div><h4 style="color:' + A.color + '">' + A.name + '</h4><p>Treino <b>×' + A.mult + '</b> mais rápido (XP e resistência máxima).</p><div class="pr"><span>$ ' + A.cost + '</span><button data-a="' + A.id + '"' + (cur || low || G.money < A.cost ? ' disabled' : '') + (confirmId === A.id ? ' style="background:#d23b32"' : '') + '>' + label + '</button></div></div>';
      }).join('') + '</div>';
  }
  $('shBody').innerHTML = h;
  $('shBody').querySelectorAll('[data-b]').forEach(b => b.onclick = () => {
    const it = IT.find(i => i.id === b.dataset.b); if (G.money < it.price) return;
    G.money -= it.price; G.inv[it.id] = (G.inv[it.id] || 0) + 1; refreshInv(); refreshBody(); persist(); renderShop();
  });
  $('shBody').querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    const id = +b.dataset.a;
    if (confirmId !== id) { confirmId = id; renderShop(); return; }
    buyAura(id); renderShop();
  });
}
function buyAura(id) {
  const A = AU[id]; if (G.money < A.cost || id <= G.aura) return;
  G.money -= A.cost; G.aura = id; G.rebirths++;
  KEYS.forEach(k => { G.lv[k].L = 1; G.lv[k].xp = 0; });
  G.stamMax = 100; G.w = {}; P.stam = 100; confirmId = null;
  P.char.setMuscles(bodyMap()); setAura(id); refreshBody(); persist();
  toast('✨ Aura ' + A.name + '! Tudo voltou ao nível zero — agora você treina ×' + A.mult + ' mais rápido');
}


/* ---------- jogadores online ---------- */
const remotes = {};
const mapObj = a => { const o = {}; MUS.forEach((k, i) => o[k] = a[i] || 0); return o; };
function dropRemote(u) {
  const r = remotes[u]; if (!r) return;
  relRemote(r); scene.remove(r.c.root); scene.remove(r.label); if (r.aura) r.aura.dispose();
  delete remotes[u];
}
function relRemote(r) {
  if (r.st) { r.st.group.scale.setScalar(1); r.st.group.updateMatrixWorld(true); scene.add(r.c.root); r.st.leave(r.c); if (r.st.occ === r) r.st.occ = null; r.st = null; }
}
Net.onLeave = u => { toast((remotes[u] ? remotes[u].name : 'Jogador') + ' saiu'); dropRemote(u); updateNetTag(); };
Net.onClear = () => Object.values(remotes).forEach(relRemote);
Net.onX = (u, d) => Tourney.onX(u, d);
Net.onState = (u, d) => {
  let r = remotes[u];
  if (!r) {
    const c = new Rg.Char({ skin: d.skin, shorts: d.shorts, hair: HAIRS[2], face: d.fc | 0, m: d.m ? mapObj(d.m) : {} });
    scene.add(c.root);
    r = remotes[u] = { uid: u, remote: true, name: d.name, c, label: makeLabel(d.name, '#9dd3ff'), aura: null, tier: -1, pos: V(d.x, 0, d.z), yaw: d.yaw, walkT: 0, amp: 0, st: null, d, tt: 0 };
    toast('🌐 ' + d.name + ' entrou na sala'); updateNetTag();
  }
  r.d = d; r.tt = 0; r.name = d.name;
  if (d.m) r.c.setMuscles(mapObj(d.m));
};
function updateRemotes(dt, time) {
  for (const u in remotes) {
    const r = remotes[u], d = r.d, c = r.c;
    r.tt += dt;
    if (r.tt > 10) { dropRemote(u); continue; }
    const here = d.map === curMap.id;
    c.root.visible = here && !d.tr; r.label.visible = here && !d.tr;
    if (r.aura) r.aura.group.visible = here && !d.tr;
    if (d.tr) { c.tick(dt); continue; }
    if (!here) { relRemote(r); continue; }
    c.setFaceStyle(d.fc | 0);
    if (r.tier !== d.a) { if (r.aura) r.aura.dispose(); r.aura = null; r.tier = d.a; if (d.a) { r.aura = new Aura(d.a, .7); scene.add(r.aura.group); } }
    const k = 1 - Math.exp(-12 * dt);
    const st = d.s ? stations.find(q => q.id === d.s) : null;
    if (st && st.occ && st.occ !== r && st.occ.evict) st.occ.evict();      // jogador real tem prioridade sobre o bot
    else if (st && st.occ && st.occ !== r) { relRemote(r); }
    if (st && (!st.occ || st.occ === r)) {
      if (r.st !== st) { relRemote(r); r.st = st; st.occ = r; st.group.add(c.root); }
      if (r.w !== d.w) { r.w = d.w; st.setWeight(d.w); }
      c.sz = 1; c.root.scale.setScalar(1); st.group.scale.setScalar(d.sz || 1); st.group.updateMatrixWorld(true);   // mesmo tamanho de quando está livre
      st.pose(c, d.e || 0, dt); c.setFace((d.e || 0) > .05 && !st.continuous ? 'effort' : 'smile');
      r.pos.copy(st.useW);
    } else {
      relRemote(r);
      const lead = Math.min(r.tt, .35), tx = d.x + (d.vx || 0) * lead, tz = d.z + (d.vz || 0) * lead;   // prevê o movimento entre pacotes
      if (Math.hypot(tx - r.pos.x, tz - r.pos.z) > 6) { r.pos.x = tx; r.pos.z = tz; }
      r.pos.x += (tx - r.pos.x) * k; r.pos.z += (tz - r.pos.z) * k; r.yaw += angDiff(r.yaw, d.yaw) * k;
      const moving = Math.hypot(d.x - r.pos.x, d.z - r.pos.z) > .15 || d.amp > .3 || Math.hypot(d.vx || 0, d.vz || 0) > .5;
      r.amp += ((moving ? 1 : 0) - r.amp) * k;
      if (moving) r.walkT += dt * (d.run ? 14 : 10.5);
      c.sz = d.sz || 1; poseFree(c, r.pos, r.yaw, 0, r.walkT, r.amp, !!d.run, time);
      c.setFace('smile');
    }
    c.tick(dt);
    const h = c.headWorld(); r.label.position.set(h.x, h.y + .2, h.z);
    if (r.aura) { const rp = c.root.getWorldPosition(new T.Vector3()); r.aura.group.position.set(rp.x, 0, rp.z); r.aura.update(dt); }
  }
}
let netT = 0, netM = 0, netPrev = null;
function netTick(dt) {
  if (!Net.role) return;
  netT += dt; if (netT < .08) return; netT = 0;
  const rp = P.char.root.getWorldPosition(new T.Vector3());
  const d = { name: G.name, skin: G.skin, shorts: G.shorts, map: curMap.id, x: rp.x, z: rp.z, yaw: P.yaw, amp: P.amp, run: !!(keys.ShiftLeft || keys.ShiftRight), a: G.aura, fc: G.face, sz: +sizeOf().toFixed(3), tr: P.state === 'tour' ? 1 : 0 };
  if (netPrev) { const dtp = Math.max(.05, (performance.now() - netPrev.t) / 1000); d.vx = +((rp.x - netPrev.x) / dtp).toFixed(2); d.vz = +((rp.z - netPrev.z) / dtp).toFixed(2); } else { d.vx = 0; d.vz = 0; }
  netPrev = { x: rp.x, z: rp.z, t: performance.now() };
  if (P.state === 'ex' && P.st) { d.s = P.st.id; d.e = +(P.eNow || 0).toFixed(3); d.w = P.w; }
  netM -= .1; if (netM <= 0) { netM = 3; d.m = MUS.map(k => +mval(k).toFixed(3)); }
  Net.send(d);
}
function updateNetTag() {
  const t = $('netTag');
  if (!Net.role) { t.classList.add('hidden'); return; }
  t.classList.remove('hidden'); t.innerHTML = '🌐 Sala <b>' + Net.code + '</b> · ' + Net.count() + ' jogador(es)';
}
Net.onStatus = () => updateNetTag();

/* menu online */
(function () {
  const st = m => { $('onSt').textContent = m; };
  $('onHost').onclick = () => {
    const nm = ($('nameIn').value || 'Bloquinho').slice(0, 14);
    st('Criando sala…');
    Net.host(nm).then(code => { $('onCode').value = code; st('Sala criada! Passe o código ' + code + ' para os amigos e clique em ENTRAR NA ACADEMIA.'); }).catch(e => st(e.message));
  };
  $('onJoin').onclick = () => {
    const nm = ($('nameIn').value || 'Bloquinho').slice(0, 14);
    st('Conectando…');
    Net.join($('onCode').value, nm).then(code => st('Conectado à sala ' + code + '! Clique em ENTRAR NA ACADEMIA.')).catch(e => st(e.message));
  };
})();

/* ---------- HUD por frame ---------- */
let lastTrain = '';
function showTrain(on) {
  $('train').classList.toggle('hidden', !on);
  showAnat(on);
  if (!on) return;
  const st = P.st;
  $('trName').textContent = st.name;
  $('trChips').innerHTML = Object.keys(st.shares).map(k => '<span class="chip">' + MN[k] + '</span>').join('') +
    (st.extra && st.wtype !== 'speed' ? '<span class="chip" style="background:#5a2d8f;border-color:#c58bff">Tendões</span><span class="chip" style="background:#5a2d8f;border-color:#c58bff">Articulações</span>' : '') +
    (st.endurance ? '<span class="chip" style="background:#1f4f8f;border-color:#6fb4ff">Resistência máxima ↑</span>' : '');
  const wc = st.wtype === 'none';
  $('trW').style.display = wc ? 'none' : 'flex';
  $('wIn').classList.toggle('hidden', !(curMap.unl && !wc && st.wtype !== 'speed'));
  $('trKeys').innerHTML = st.grow ? '' : st.continuous
    ? '<b>↑↓</b> velocidade &nbsp; <b>E</b>/<b>Esc</b> descer &nbsp; (cada segundo aumenta sua resistência máxima)'
    : '<b>Espaço</b> (segure) repetir &nbsp; ' + (wc ? '' : '<b>↑↓</b> peso &nbsp; ') + '<b>E</b>/<b>Esc</b> sair';
  refreshBody();
}
function updateHUD(dt) {
  const mst = maxStam();
  const pct = P.stam / mst;
  $('stFill').style.width = (pct * 100) + '%';
  $('stFill').style.background = pct > .5 ? 'linear-gradient(#7dff8a,#25b83a)' : pct > .22 ? 'linear-gradient(#ffe46b,#e0a800)' : 'linear-gradient(#ff8a8a,#d12c2c)';
  $('stTxt').textContent = Math.round(P.stam) + ' / ' + Math.floor(mst);
  $('stLv').textContent = 'máx. ' + Math.floor(mst);
  $('stam').classList.toggle('low', pct < .15);
  $('stState').textContent = P.drink > 0 ? 'Hidratando...' : pct < .15 ? 'Exausto! Descanse ou beba água' : P.state === 'free' ? 'Descansando recupera mais rápido' : '';
  const hint = $('hint');
  if (P.state === 'free' && G.started && !modal) {
    const sp = nearSpot();
    if (sp) {
      const st = sp.st, busy = st && st.occ && st.occ !== P;
      hint.innerHTML = '<b>E</b>' + (sp.type === 'trn' ? 'Centro de treinadores (contratar até 3)' : sp.type === 'bus' ? 'Pegar o ônibus (trocar de academia)' : sp.type === 'shop' ? 'Abrir a loja' : sp.type === 'arena' ? 'Inscrever-se no torneio' : st.kind === 'water' ? 'Beber água' : 'Treinar: ' + st.name) + (busy ? ' <small>(ocupado — pedir o lugar)</small>' : '');
      hint.classList.remove('hidden');
    } else hint.classList.add('hidden');
  } else hint.classList.add('hidden');
  if (P.state === 'ex' && P.st) {
    const st = P.st;
    const wv = st.wtype === 'none' ? '' : P.w;
    const ratio = ratioOf(st, P.w);
    let cap = '';
    if (st.wtype === 'speed') cap = 'seu ritmo ideal: ' + speedCap().toFixed(1) + ' km/h';
    else if (st.wtype !== 'none') cap = (curMap.unl ? 'referência (limite normal): ' : 'seu limite aqui: ') + Math.floor(capOf(st)) + ' kg' + (curMap.unl ? ' — aqui vale QUALQUER peso' : '');
    if (curMap.unl && $('wIn') !== document.activeElement && st.wtype !== 'none' && st.wtype !== 'speed') $('wIn').value = P.w;
    const over = !curMap.unl && st.wtype !== 'none' && st.wtype !== 'speed' && P.w > capOf(st) + .01;
    const key = [wv, cap, P.reps, Math.round(P.ct), over, Math.round(G.stamMax)].join('|');
    if (key !== lastTrain) {
      lastTrain = key;
      $('wVal').innerHTML = wv + '<small>' + st.unit + (st.wtype === 'dumbbell' ? ' (cada)' : '') + '</small>';
      $('wCap').textContent = over ? 'pesado demais! (' + cap + ')' : cap; $('wCap').className = over ? 'over' : '';
      const cost = st.continuous ? 0 : repCost(st, ratio);
      $('trInfo').innerHTML = st.continuous ? 'Tempo: <b>' + Math.floor(P.ct) + ' s</b>' : 'Repetições: <b>' + P.reps + '</b> &nbsp;·&nbsp; custo por rep: <b>' + cost.toFixed(1) + '</b> de resistência';
    }
    $('trBarF').style.width = (P.rep ? Math.min(1, P.rep.p) * 100 : 0) + '%';
    updateAnat();
  }
  // rótulos
  const hw = P.char.headWorld(); P.label.position.set(hw.x, hw.y + .2, hw.z); P.label.visible = G.started;
  npcs.forEach(n => { const h = n.c.headWorld(); n.label.position.set(h.x, h.y + .2, h.z); });
  // auras
  if (P.aura) { const rp = P.char.root.getWorldPosition(new T.Vector3()); P.aura.group.position.set(rp.x, P.state === 'tour' ? ARENA.stage.y : 0, rp.z); P.aura.update(dt); }
  npcs.forEach(n => { if (n.aura) { const rp = n.c.root.getWorldPosition(new T.Vector3()); n.aura.group.position.set(rp.x, 0, rp.z); n.aura.update(dt); } });
  pedAuras.forEach(a => a.update(dt));
  dyn.forEach(o => { if (o.userData && o.userData.lock) o.visible = !G.unl[o.userData.lock.lockKey]; });
  // combo
  const cmb = $('combo'), cb = P.combo;
  if (P.state === 'ex' && cb && cb.n >= 2) { cmb.classList.remove('hidden'); cmb.className = 'c' + cb.lvl; cmb.innerHTML = '<div class="cx">COMBO ×' + cb.lvl + '</div><div style="font-size:14px">' + cb.n + ' reps seguidas' + (cb.lvl < 3 ? ' · ' + (cb.lvl === 1 ? 5 : 12) + ' para ×' + (cb.lvl + 1) : ' · MÁXIMO!') + '</div><div class="cb"><div style="width:' + (P.rep ? 100 : Math.max(0, cb.t / 3.8 * 100)) + '%"></div></div>'; } else cmb.classList.add('hidden');
}

/* ---------- laço ---------- */
let time = 0, last = performance.now();
function step(dt) {
  time += dt;
  for (const id in G.buffs) { if (G.buffs[id] > 0) { G.buffs[id] -= dt; if (G.buffs[id] <= 0) { delete G.buffs[id]; toast('Efeito acabou'); } } }
  sun.position.set(cam.tgt.x + 22, 46, cam.tgt.z + 16); sun.target.position.copy(cam.tgt); sun.target.updateMatrixWorld();
  if (G.started) Tourney.update(dt);
  updatePlayer(dt, time);
  npcs.forEach(n => updateNpc(n, dt, time));
  updateRemotes(dt, time); updatePets(dt, time); netTick(dt);
  P.char.tick(dt); npcs.forEach(n => n.c.tick(dt));
  updateCamera(dt);
  updateHUD(dt);
  if (!P._bt) P._bt = 0; P._bt += dt; if (P._bt > .5) { P._bt = 0; if (G.started) { refreshBody(); refreshInv(); } }
}
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  step(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
Tourney.init({
  scene, Rg, Aura, G, P, cam, keys, arena: { stage: { x: 46, y: .72, z: 63 }, desk: [46, 50.3] }, makeStation: id => Gym.makeStation(id, Object.assign({}, curMap.eq, { unl: false })), capOf, avgFrac, maxStam, auraMult,
  uid: () => Net.uid, mulberry: Extras.mulberry, mapId: () => curMap.id, mapIdx: curIdx, mapNeed: () => curMap.need || 0, size: sizeOf, muscles: () => MUS.map(k => +mval(k).toFixed(3)),
  sendX: d => { if (Net.role) Net.sendX(d); }, auraMultOf: x => AU[(x.reg ? x.reg.a : x.bot ? Math.min(x.bot.tier, AU.length - 1) : 0) || 0].mult,
  toast, mEvent, stopEx: () => stopEx(),
  arenaCfg: () => curMap.arena,
  abilityOf: (st, type) => type === 'speed' ? speedCap() * 1.15 : type === 'reps' ? repsCap() : capOf(st),
  physiqueScore,
  flexPose: (c, pos, yaw, y, k) => { poseFree(c, pos, yaw, y, 0, 0, false, 0); if (k > 0) { const sn = c.snapshot(); applyFlex(c, pos, yaw); c.blendFrom(sn, k); } c.setFace(k > .3 ? 'effort' : 'smile'); },
  poseFree, camFor, addMoney, persist, setModal: v => { modal = v; }, sfx: () => { },
  hudTour: on => { $('tourBar').classList.toggle('hidden', !on); }
});
const repsCap = () => 12 + (G.stamMax - 100) * .12 + 45 * avgFrac() + 20 * tjFrac();
function physiqueScore() {
  const v = MUS.map(mval), avg = v.reduce((a, b) => a + b, 0) / v.length, spread = Math.max(...v) - Math.min(...v);
  return 100 * (.55 * avg + .2 * (1 - spread) + .25 * tjFrac());
}
$('netTag').classList.add('hidden'); $('netVer').textContent = Net.build;
loadMap(G.map);
refreshInv(); refreshBody(); updateNetTag();
requestAnimationFrame(frame);

window.GYMDBG = {
  get world() { return world; }, get stations() { return stations; }, get pedAuras() { return pedAuras; }, loadMap, openMaps, remotes, Net, MAPS, media, get curMap() { return curMap; }, openShop, closeShop, buyAura, useItem, addMoney, Tourney, setAura,
  P, G, cam, npcs, step, scene, camera, renderer, keys,
  render: () => renderer.render(scene, camera),
  setAll(l) { KEYS.forEach(k => { G.lv[k].L = l; G.lv[k].xp = 0; }); P.char.setMuscles(bodyMap()); refreshBody(); },
  start() { $('go').onclick(); },
  use(id) { const st = stations.find(s => s.id === id); P.pos.copy(st.useW); startEx(st); },
  stop: stopEx, tryRep
};
})();
