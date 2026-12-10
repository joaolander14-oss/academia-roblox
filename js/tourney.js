/* tourney.js — campeonatos da arena. Tipos: lift (peso), speed (esteira), reps (calistenia), physique (concurso físico) */
(function () {
'use strict';
const T = THREE;
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => .5 - .5 * Math.cos(Math.PI * clamp(t, 0, 1));
const BOTS = ['Bruto_Max', 'Lia_Lift', 'Torre_Bloco', 'Ze_Peso', 'Nina_Power'];
const SHARE = [1, .45, .2, .08];
const SKINS = ['#f2c14e', '#f5cfa0', '#e0ac69', '#c68642', '#8d5524', '#6b3e26'];
const SHORTS = ['#2b6be0', '#d23b32', '#2fae55', '#f2c230', '#222222', '#8a3fb8'];
const KIND = { lift: 2.2, speed: 22, reps: 1.6 };

const Tn = { active: null };
let C = null, bots = null, arena = null;
const _v = new T.Vector3();

function ensureBots() {
  if (bots) return;
  bots = BOTS.map((name, i) => {
    const m = {}; C.Rg.MUSCLES.forEach(k => m[k] = 0.3);
    const c = new C.Rg.Char({ skin: SKINS[i % SKINS.length], shorts: SHORTS[(i * 2 + 1) % SHORTS.length], hair: ['#111', '#3b2a1a', '#d9b24a', '#a33b1f', '#6b6b6b'][i], m });
    c.root.visible = false; C.scene.add(c.root);
    return { name, c, aura: null, tier: 0 };
  });
}
const snapW = (st, v) => clamp(Math.round(v / st.wstep) * st.wstep, st.wmin, st.wmax);
const unitTxt = st => st.unit + (st.wtype === 'dumbbell' ? ' (cada)' : '');

Tn.init = function (ctx) {
  C = ctx; arena = ctx.arena;
  $('tourX').onclick = () => Tn.close();
};
Tn.setArena = a => { arena = a; };

function prep(st, type) {
  if (type === 'reps') { st.wmin = 5; st.wmax = 200; st.wstep = 1; st.unit = 'reps'; }
  return st;
}
function botCap(type, st, lvl) {
  if (type === 'speed') return 6.5 + 13 * lvl * rnd(.6, 1.05);
  if (type === 'reps') return 12 + 170 * lvl * rnd(.4, 1);
  return (st.cap0 + st.capPer * lvl * 24) * (1 + .5 * lvl * rnd(.3, 1));
}

Tn.open = function () {
  if (Tn.active || C.P.state !== 'free') return;
  ensureBots();
  const cfg = C.arenaCfg(), type = cfg.type;
  const t = Tn.active = { cfg, type, phase: 'bid', list: [], stage: null, st: null };
  const lf = C.avgFrac();
  bots.forEach(b => { b.tier = Math.floor(rnd(0, C.G.aura + 1.4)); b.ok = null; });
  if (type === 'physique') {
    bots.forEach(b => {
      const lvl = clamp(lf + rnd(-.22, .3), .05, 1);
      b.score = 100 * (.55 * lvl + .2 * rnd(.5, 1) + .25 * lvl * rnd(.4, 1)) * rnd(.93, 1.07);
    });
  } else {
    const st = t.st = prep(C.makeStation(cfg.pool[(Math.random() * cfg.pool.length) | 0]), type);
    t.bid = snapW(st, C.abilityOf(st, type) * .9);
    bots.forEach(b => {
      const lvl = clamp(lf + rnd(-.22, .3), .05, 1);
      b.cap = botCap(type, st, lvl);
      b.bid = snapW(st, b.cap * rnd(.85, 1.15));
    });
  }
  C.setModal(true);
  render();
  $('tour').classList.remove('hidden');
};

Tn.close = function () {
  const t = Tn.active;
  if (t && t.phase === 'stage') return;
  if (t && t.phase === 'result') return endAll();
  Tn.active = null; $('tour').classList.add('hidden'); C.setModal(false);
};

function render() {
  const t = Tn.active; if (!t) return;
  const B = $('tourBody');
  const head = '<div style="font-size:13px;opacity:.8">' + t.cfg.name + '</div>';
  if (t.type === 'physique') {
    const sc = C.physiqueScore();
    B.innerHTML = head + '<div style="font-size:28px;font-weight:900;color:#ffd23c;margin:6px 0">Concurso de Físico</div>' +
      '<p style="font-size:14px;line-height:1.55;opacity:.92">' + t.cfg.desc + '</p>' +
      '<p style="font-size:14px;margin-top:8px">Sua nota estimada agora: <b style="color:#9dff9d">' + sc.toFixed(1) + ' pts</b> <small style="opacity:.7">(músculos, simetria e tendões/articulações)</small></p>' +
      '<div style="text-align:center;margin-top:14px"><button class="btn" id="tbGo">ENTRAR NO CONCURSO</button><button class="btn red" id="tbNo">Desistir</button></div>';
    $('tbGo').onclick = startPhysique; $('tbNo').onclick = () => Tn.close();
    return;
  }
  const st = t.st, cap = C.abilityOf(st, t.type);
  const what = t.type === 'speed' ? 'velocidade' : t.type === 'reps' ? 'repetições' : 'peso';
  B.innerHTML = head + '<div style="font-size:15px;opacity:.9;margin:8px 0 4px">Prova sorteada:</div>' +
    '<div style="font-size:30px;font-weight:900;color:#ffd23c;margin-bottom:6px">' + st.name + '</div>' +
    '<p style="font-size:14px;opacity:.9;line-height:1.5">' + t.cfg.desc + ' Os <b>4 maiores lances</b> vão ao palco — mas se prometer mais do que aguenta, <b>falha</b> e fica sem prêmio!</p>' +
    '<div style="display:flex;align-items:center;justify-content:center;gap:12px;margin:18px 0">' +
    '<button class="btn blue" id="tb-5">−5×</button><button class="btn blue" id="tb-1">−</button>' +
    '<div style="min-width:170px;text-align:center"><div style="font-size:42px;font-weight:900" id="tbV">' + t.bid + '<small style="font-size:16px"> ' + unitTxt(st) + '</small></div>' +
    '<div style="font-size:12px;opacity:.8">seu limite atual de ' + what + ': <b>' + (Math.floor(cap * 10) / 10) + ' ' + st.unit + '</b></div></div>' +
    '<button class="btn blue" id="tb+1">+</button><button class="btn blue" id="tb+5">+5×</button></div>' +
    '<div style="text-align:center"><button class="btn" id="tbGo">DAR LANCE</button><button class="btn red" id="tbNo">Desistir</button></div>';
  const adj = d => { t.bid = clamp(Math.round((t.bid + d * st.wstep) / st.wstep) * st.wstep, st.wmin, st.wmax); $('tbV').firstChild.nodeValue = t.bid; };
  $('tb-5').onclick = () => adj(-5); $('tb-1').onclick = () => adj(-1); $('tb+1').onclick = () => adj(1); $('tb+5').onclick = () => adj(5);
  $('tbGo').onclick = reveal; $('tbNo').onclick = () => Tn.close();
}

function reveal() {
  const t = Tn.active, st = t.st;
  const list = [{ me: true, name: C.G.name, bid: t.bid }].concat(bots.map(b => ({ b, name: b.name, bid: b.bid })));
  list.forEach(x => x.r = Math.random());
  list.sort((a, b) => b.bid - a.bid || a.r - b.r);
  list.forEach((x, i) => x.fin = i < 4);
  t.list = list; t.phase = 'reveal';
  const me = list.find(x => x.me);
  let h = '<h3 style="margin-bottom:6px">Lances revelados — ' + st.name + '</h3><table class="tt"><tr><th>#</th><th>Competidor</th><th>Lance</th><th></th></tr>';
  list.forEach((x, i) => { h += '<tr class="' + (x.me ? 'me ' : '') + (x.fin ? '' : 'out') + '"><td>' + (i + 1) + '</td><td>' + x.name + '</td><td>' + x.bid + ' ' + st.unit + '</td><td>' + (x.fin ? '✅ vai ao palco' : '❌ eliminado') + '</td></tr>'; });
  h += '</table>';
  if (me.fin) h += '<p style="text-align:center;margin:8px 0">Você está na final! Prometeu <b>' + me.bid + ' ' + st.unit + '</b> — agora cumpra!</p><div style="text-align:center"><button class="btn" id="tbStage">IR PARA O PALCO</button></div>';
  else h += '<p style="text-align:center;margin:8px 0;color:#ff9c9c">Seu lance foi baixo demais — você ficou de fora. Treine e tente de novo!</p><div style="text-align:center"><button class="btn red" id="tbEnd">Fechar</button></div>';
  $('tourBody').innerHTML = h;
  if (me.fin) $('tbStage').onclick = startStage; else $('tbEnd').onclick = () => Tn.close();
}

/* ---------- palco ---------- */
function setupCrowd() {
  const A = arena.stage, P = C.P;
  bots.forEach((b, k) => {
    b.c.root.visible = true; b.onStage = false;
    b.home = new T.Vector3(A.x - 11 + k * 4.4, 0, 56.5);
    C.poseFree(b.c, b.home, Math.PI, 0, 0, 0, false, 0);
    if (b.tier > 0) { b.aura = new C.Aura(b.tier, .7); C.scene.add(b.aura.group); }
  });
  P.state = 'tour'; P.st = null;
  P.pos.set(A.x + 9, 0, 56.5); P.yaw = Math.PI; C.poseFree(P.char, P.pos, P.yaw, 0, 0, 0, false, 0);
  C.hudTour(true);
}

function startStage() {
  const t = Tn.active, st = t.st;
  $('tour').classList.add('hidden');
  t.phase = 'stage';
  const A = arena.stage;
  C.scene.add(st.group);
  st.group.position.set(A.x, A.y, A.z); st.group.rotation.y = Math.PI; st.yaw = Math.PI;
  st.group.updateMatrixWorld(true);
  const fin = t.list.filter(x => x.fin).sort((a, b) => a.bid - b.bid || a.r - b.r);
  t.stage = { q: fin, i: -1, ph: 'none', time: 0 };
  setupCrowd();
  nextLifter();
}

function startPhysique() {
  const t = Tn.active;
  $('tour').classList.add('hidden');
  t.phase = 'stage';
  const list = [{ me: true, name: C.G.name, score: C.physiqueScore() }].concat(bots.map(b => ({ b, name: b.name, score: b.score })));
  list.forEach(x => x.r = Math.random());
  list.sort((a, b) => a.r - b.r);
  t.stage = { q: list, i: -1, ph: 'none', time: 0 };
  setupCrowd();
  nextLifter();
}

function nextLifter() {
  const t = Tn.active, S = t.stage, st = t.st, P = C.P, A = arena.stage;
  if (S.cur) putAway(S.cur);
  S.i++;
  if (S.i >= S.q.length) return finish();
  const x = S.cur = S.q[S.i];
  const c = x.me ? P.char : x.b.c;
  x.c = c; S.ph = 'intro'; S.time = 0;
  if (t.type === 'physique') {
    x.stagePos = new T.Vector3(A.x, 0, A.z);
    if (!x.me) x.b.onStage = true;
    C.flexPose(c, x.stagePos, Math.PI, A.y, 0);
    C.cam.auto = { yaw: Math.PI, pitch: .16, dist: 12, t: 1.2 };
    C.cam.focus = new T.Vector3(A.x, A.y + 3, A.z);
  } else {
    st.setWeight(x.bid);
    st.group.add(c.root);
    x.ok = x.me ? null : (x.b.cap * rnd(.97, 1.03) >= x.bid);
    st.pose(c, 0, 0);
    C.camFor(st);
    C.cam.focus = st.group.localToWorld(new T.Vector3(0, 2, 0));
  }
  c.setFace('smile');
  hud();
}
function putAway(x) {
  const t = Tn.active, st = t.st, P = C.P;
  if (st) { st.leave(x.c); }
  C.scene.add(x.c.root);
  if (x.me) { P.pos.set(arena.stage.x + 9, 0, 56.5); C.poseFree(P.char, P.pos, P.yaw, 0, 0, 0, false, 0); }
  else { x.b.onStage = false; C.poseFree(x.c, x.b.home, Math.PI, 0, 0, 0, false, 0); }
  x.c.setFace(x.ok === false ? 'tired' : 'smile');
}

function hud() {
  const t = Tn.active; if (!t || !t.stage) return;
  const S = t.stage, x = S.cur, st = t.st;
  let m = '';
  if (x && t.type === 'physique') {
    m = S.ph === 'verdict' ? '⭐ ' + x.name + ': ' + x.score.toFixed(1) + ' pts' : x.name + ' sobe ao palco e faz a pose!<small>competidor ' + (S.i + 1) + ' de ' + S.q.length + '</small>';
  } else if (x) {
    if (S.ph === 'intro' && x.me) m = 'SUA VEZ: <b>' + x.bid + ' ' + st.unit + '</b><small>Pressione <b style="background:#fff;color:#111;padding:0 6px;border-radius:4px">ESPAÇO</b> para começar!</small>';
    else if (S.ph === 'verdict') m = (x.ok ? '✅ ' + x.name + ' cumpriu ' + x.bid + ' ' + st.unit + '!' : '❌ ' + x.name + ' não conseguiu ' + x.bid + ' ' + st.unit);
    else m = x.name + ' tenta <b>' + x.bid + ' ' + st.unit + '</b> — ' + st.name + '<small>competidor ' + (S.i + 1) + ' de ' + S.q.length + '</small>';
  }
  $('tourBar').innerHTML = m;
}

Tn.update = function (dt) {
  if (!bots) return;
  bots.forEach(b => {
    if (b.c.root.visible) b.c.tick(dt);
    if (b.aura) { b.c.root.getWorldPosition(_v); b.aura.group.position.set(_v.x, b.onStage && arena ? arena.stage.y : 0, _v.z); b.aura.update(dt); }
  });
  const t = Tn.active; if (!t || t.phase !== 'stage') return;
  const S = t.stage, x = S.cur, st = t.st, c = x && x.c;
  if (!x) return;
  S.time += dt;
  const P = C.P;
  if (t.type === 'physique') {
    if (S.ph === 'intro') { C.flexPose(c, x.stagePos, Math.PI, arena.stage.y, 0); if (S.time > 1) { S.ph = 'lift'; S.time = 0; hud(); } }
    else if (S.ph === 'lift') { C.flexPose(c, x.stagePos, Math.PI + Math.sin(S.time * 1.4) * .25, arena.stage.y, ease(S.time / .7)); if (S.time > 3) { S.ph = 'verdict'; S.time = 0; hud(); } }
    else if (S.ph === 'verdict') { C.flexPose(c, x.stagePos, Math.PI, arena.stage.y, 1); if (S.time > 1.6) nextLifter(); }
    return;
  }
  if (S.ph === 'intro') {
    st.pose(c, 0, dt);
    if (x.me) {
      if (C.keys.Space || S.time > 14) {
        const sf = .75 + .25 * clamp(P.stam / C.maxStam(), 0, 1);
        x.ok = C.abilityOf(st, t.type) * rnd(.97, 1.03) * sf >= x.bid;
        P.stam = Math.max(0, P.stam - st.cost * 2.2);
        S.ph = 'lift'; S.time = 0; c.setFace('effort'); hud();
      }
    } else if (S.time > 1.1) { S.ph = 'lift'; S.time = 0; c.setFace('effort'); hud(); }
  } else if (S.ph === 'lift') {
    const dur = t.type === 'lift' ? 2.8 : t.type === 'reps' ? 7 : 4.5, p = clamp(S.time / dur, 0, 1);
    if (t.type === 'lift') {
      st.pose(c, (x.ok ? 1 : .42) * (.5 - .5 * Math.cos(Math.PI * 2 * p)), dt);
    } else if (t.type === 'reps') {
      const stop = x.ok ? 1 : .55;
      st.pose(c, p < stop ? .5 - .5 * Math.cos(Math.PI * 2 * 6 * p / stop * (x.ok ? 1 : 1)) : 0, dt);
    } else {
      st.setWeight(!x.ok && p > .5 ? st.wmin : x.bid);
      st.pose(c, S.time, dt);
    }
    if (!x.ok && p > .55) c.setFace('tired');
    if (p >= 1) { S.ph = 'verdict'; S.time = 0; hud(); }
  } else if (S.ph === 'verdict') {
    st.pose(c, 0, dt);
    if (S.time > 1.6) nextLifter();
  }
};

function finish() {
  const t = Tn.active, S = t.stage, st = t.st;
  const phys = t.type === 'physique';
  let order, base, valTxt;
  if (phys) {
    order = S.q.slice().sort((a, b) => b.score - a.score);
    base = Math.round((60 + order[0].score * 6) * C.auraMult() * t.cfg.prize);
    order.forEach((x, i) => { x.ok = true; x.prize = i < 4 ? Math.round(base * SHARE[i]) : 0; x.place = i; });
    valTxt = x => x.score.toFixed(1) + ' pts';
  } else {
    const ok = S.q.filter(x => x.ok).sort((a, b) => b.bid - a.bid || a.r - b.r);
    const win = ok[0];
    base = win ? Math.round((30 + win.bid * KIND[t.type]) * C.auraMult() * t.cfg.prize) : 0;
    ok.forEach((x, i) => { x.place = i; x.prize = i < 4 ? Math.round(base * SHARE[i]) : 0; });
    order = ok.concat(S.q.filter(x => !x.ok));
    valTxt = x => x.bid + ' ' + st.unit;
  }
  const me = S.q.find(x => x.me);
  let h = '<h3 style="margin-bottom:6px">Resultado — ' + t.cfg.name + '</h3><table class="tt"><tr><th>#</th><th>Competidor</th><th>' + (phys ? 'Nota' : 'Lance') + '</th><th>Resultado</th><th>Prêmio</th></tr>';
  order.forEach((x, i) => { h += '<tr class="' + (x.me ? 'me' : '') + '"><td>' + (x.ok ? (i + 1) + 'º' : '—') + '</td><td>' + x.name + '</td><td>' + valTxt(x) + '</td><td>' + (phys ? '⭐ jurado' : x.ok ? '✅ cumpriu' : '❌ falhou') + '</td><td>' + (x.prize ? '$ ' + x.prize : '—') + '</td></tr>'; });
  h += '</table>';
  if (me.ok && me.prize) { h += '<p style="text-align:center;font-size:20px;font-weight:800;color:#ffe46b;margin:8px 0">' + (me.place === 0 ? '🏆 CAMPEÃO! ' : '') + 'Você ganhou $ ' + me.prize + '!</p>'; C.addMoney(me.prize); }
  else if (me.ok) h += '<p style="text-align:center;margin:8px 0">Ficou fora do pódio. Treine mais e volte!</p>';
  else h += '<p style="text-align:center;margin:8px 0;color:#ff9c9c">Você prometeu mais do que aguenta! Treine mais (músculos, tendões e articulações) e tente de novo.</p>';
  h += '<div style="text-align:center"><button class="btn" id="tbEnd">Fechar</button></div>';
  $('tourBody').innerHTML = h;
  $('tour').classList.remove('hidden');
  S.cur = null; t.phase = 'result';
  $('tbEnd').onclick = endAll;
  C.cam.focus = null;
}

function endAll() {
  const t = Tn.active, P = C.P;
  if (t && t.st) C.scene.remove(t.st.group);
  if (bots) bots.forEach(b => { b.c.root.visible = false; b.onStage = false; if (b.aura) { b.aura.dispose(); b.aura = null; } });
  P.state = 'free'; P.pos.set(arena.desk[0], 0, arena.desk[1] + 2.5); P.yaw = Math.PI;
  C.poseFree(P.char, P.pos, P.yaw, 0, 0, 0, false, 0);
  C.hudTour(false);
  Tn.active = null; $('tour').classList.add('hidden'); C.setModal(false); C.persist();
}

/* trocar de mapa no meio: derruba tudo */
Tn.reset = function () {
  if (bots) bots.forEach(b => { b.c.root.visible = false; if (b.aura) { b.aura.dispose(); b.aura = null; } });
  Tn.active = null; $('tour').classList.add('hidden');
};

window.Tourney = Tn;
})();
