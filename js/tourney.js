/* tourney.js — torneios PERIÓDICOS e sincronizados.
   Cada academia tem um torneio que repete a cada N minutos (relógio real, o mesmo em todos os computadores).
   Tudo que importa vem de uma semente (academia + número do torneio): prova sorteada, bots (nome, força, lance, posição)
   e o roteiro. Os jogadores online que se inscrevem mandam seus dados (lance/força/aparência) pela rede e todos
   calculam o MESMO resultado e veem o MESMO palco. Tipos: lift (peso), speed (esteira), reps (calistenia),
   physique (concurso físico), mix (sorteia qualquer treino do jogo; sem lances: vence quem fizer o maior). */
(function () {
'use strict';
const T = THREE;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => .5 - .5 * Math.cos(Math.PI * clamp(t, 0, 1));
const BOTS = ['Bruto_Max', 'Lia_Lift', 'Torre_Bloco', 'Ze_Peso', 'Nina_Power'];
const SHARE = [1, .45, .2, .08];
const SKINS = ['#f2c14e', '#f5cfa0', '#e0ac69', '#c68642', '#8d5524', '#6b3e26'];
const SHORTS = ['#2b6be0', '#d23b32', '#2fae55', '#f2c230', '#222222', '#8a3fb8'];
const HAIRS = ['#111', '#3b2a1a', '#d9b24a', '#a33b1f', '#6b6b6b'];
const KIND = { lift: 2.2, speed: 22, reps: 1.6 };
const REG_END = 52, ROSTER = 60;
const TURN = { lift: 7, speed: 9.5, reps: 11.5, physique: 7 };
const MIXPOOL = ['supino', 'agacho', 'terra', 'rosca', 'desenv', 'puxada', 'triceps', 'punho', 'panturrilha', 'supinoInc', 'agachoSmith', 'terraSumo', 'roscaScott', 'desenvArn', 'remada', 'esteira1', 'abdominal', 'barrafixa', 'encolhimento', 'bomdia', 'obliquo'];

const Tn = { ev: null };
let C = null, arena = null;
const _v = new T.Vector3();
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const nowMs = () => (Tn.dbgNow ? Tn.dbgNow() : (window.Net ? Net.now() : Date.now()));
const myId = () => (C && C.uid()) || 'eu';
const snapW = (st, v) => clamp(Math.round(v / st.wstep) * st.wstep, st.wmin, st.wmax);
const unitTxt = st => st.unit + (st.wtype === 'dumbbell' ? ' (cada)' : '');
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

Tn.init = function (ctx) { C = ctx; arena = ctx.arena; $('tourX').onclick = () => Tn.close(); };
Tn.setArena = a => { arena = a; };

/* ---------- agenda ---------- */
function sched() {
  const cfg = C.arenaCfg(), every = Math.round(cfg.every * 60000), mid = C.mapId();
  const off = hash(mid) % every, now = nowMs();
  const slot = Math.floor((now - off) / every), t = (now - off - slot * every) / 1000;
  return { cfg, every, slot, t, left: every / 1000 - t, mid };
}

function crowdSlot(i) {
  const A = arena.stage, side = i & 1, k = i >> 1, col = k % 2, row = Math.floor(k / 2);
  const x = side ? A.x + 12 + col * 3 : A.x - 12 - col * 3, z = 58.2 + row * 2.9;
  return { p: new T.Vector3(x, 0, z), yaw: Math.atan2(A.x - x, A.z - z) };
}

function prep(st, type) { if (type === 'reps') { st.wmin = 5; st.wmax = 300; st.wstep = 1; st.unit = 'reps'; } return st; }
function botAbility(type, st, f, r) {
  const L = 1 + f * 99, tj = f * .9, stam = 100 + f * 600;
  if (type === 'speed') return (7 + .03 * (stam - 100)) * 1.15 * r;
  if (type === 'reps') return (12 + (stam - 100) * .12 + 45 * f + 20 * tj) * r;
  return (st.cap0 + st.capPer * .42 * (L - 1)) * (1 + .6 * tj) * r;
}

function mkEvent(S) {
  const rng = C.mulberry(hash(S.mid + ':' + S.slot)), cfg = S.cfg;
  const ev = { slot: S.slot, map: S.mid, cfg, live: S.t < 45, regs: {}, list: null, phase: 'reg', rng, bots: [], chars: {}, chars2: [], reg: null, results: null, turn: -1, shown: false };
  let type = cfg.type, st = null;
  if (type === 'mix') {
    const pool = MIXPOOL.filter(id => id !== 'agua');
    st = C.makeStation(pool[Math.floor(rng() * pool.length)]);
    type = st.wtype === 'speed' ? 'speed' : st.wtype === 'none' ? 'reps' : 'lift';
    ev.mix = true;
  } else if (type !== 'physique') st = C.makeStation(cfg.pool[Math.floor(rng() * cfg.pool.length)]);
  if (st) prep(st, type);
  ev.type = type; ev.st = st;
  const base = clamp(C.mapNeed() / 100 + .1, .08, .95);
  BOTS.forEach((name, i) => {
    const f = clamp(base + (rng() - .5) * .3, .04, 1), tier = Math.floor(rng() * (1 + C.mapIdx() * .55)), r = .88 + rng() * .24;
    const b = { name, f, tier: Math.min(tier, 8), skin: SKINS[Math.floor(rng() * 6)], shorts: SHORTS[Math.floor(rng() * 6)], hair: HAIRS[i % 5], face: Math.floor(rng() * C.Rg.FACES.length), r: rng() };
    if (type === 'physique') b.score = 100 * (.55 * f + .2 * (.5 + rng() * .5) + .25 * f * (.5 + rng() * .5)) * (.93 + rng() * .14);
    else if (ev.mix) { b.cap = botAbility(type, st, f, r); b.score = b.cap; }
    else { b.cap = botAbility(type, st, f, r); b.bid = snapW(st, b.cap * (.85 + rng() * .27)); }
    b.roll = .97 + rng() * .06;
    ev.bots.push(b);
  });
  ev.crowd = ev.bots.map((b, i) => {
    const m = {}; C.Rg.MUSCLES.forEach(k => m[k] = (C.Rg.MUSCLES.indexOf(k) < 10 ? b.f : 0));
    const c = new C.Rg.Char({ skin: b.skin, shorts: b.shorts, hair: b.hair, face: b.face, m });
    c.root.visible = false; C.scene.add(c.root);
    b.c = c; b.sl = crowdSlot(i);
    if (b.tier > 0) { b.aura = new C.Aura(b.tier, .7); C.scene.add(b.aura.group); }
    return c;
  });
  return ev;
}

function disposeEvent(ev) {
  if (!ev) return;
  const rm = o => { if (!o) return; C.scene.remove(o.c.root); if (o.aura) o.aura.dispose(); };
  ev.bots.forEach(rm);
  Object.values(ev.chars).forEach(rm);
  if (ev.st) C.scene.remove(ev.st.group);
}

/* ---------- inscrição ---------- */
function myAbility(ev) {
  if (ev.type === 'physique') return C.physiqueScore();
  return C.abilityOf(ev.st, ev.type);
}
function sendReg(ev) {
  const r = ev.reg; if (!r) return;
  const d = Object.assign({ k: 'reg', slot: ev.slot, map: ev.map }, r);
  C.sendX(d);
}
function doReg(ev, bid) {
  const ab = myAbility(ev);
  ev.reg = { name: C.G.name, fc: C.G.face, skin: C.G.skin, shorts: C.G.shorts, a: C.G.aura, sz: C.size(), m: C.muscles(), bid: ev.type === 'physique' || ev.mix ? 0 : bid, cap: +ab.toFixed(2), score: +ab.toFixed(2) };
  ev.regs[myId()] = ev.reg; sendReg(ev); ev.lastSend = ev.t;
}
Tn.onX = (uid, d) => {
  const ev = Tn.ev; if (!ev || !d || d.slot !== ev.slot || d.map !== ev.map) return;
  if (d.k === 'reg' && ev.phase === 'reg' && ev.t < ROSTER - 1) ev.regs[uid] = d;
  else if (d.k === 'unreg' && ev.phase === 'reg') delete ev.regs[uid];
};

/* ---------- modal ---------- */
Tn.open = function () {
  if (!C || C.P.state !== 'free') return;
  Tn.openUI = true; C.setModal(true); $('tour').classList.remove('hidden'); render();
};
Tn.close = function () {
  const ev = Tn.ev;
  if (ev && ev.resultShown) { ev.resultShown = false; endMine(); }
  Tn.openUI = false; $('tour').classList.add('hidden'); C.setModal(false);
};
function render() {
  if (!Tn.openUI || (Tn.ev && Tn.ev.resultShown)) return;
  const ev = Tn.ev, S = sched(), B = $('tourBody');
  const head = '<div style="font-size:13px;opacity:.8">' + S.cfg.name + ' — a cada ' + S.cfg.every + ' min</div>';
  if (!ev || ev.phase !== 'reg') {
    const busy = ev && (ev.phase === 'stage' || ev.phase === 'done') && ev.live;
    B.innerHTML = head + '<div style="font-size:26px;font-weight:900;color:#ffd23c;margin:8px 0">' + (busy ? 'Torneio em andamento!' : 'Próximo torneio em <span id="tbCd">' + mmss(S.left) + '</span>') + '</div>' +
      '<p style="font-size:14px;line-height:1.6;opacity:.92">' + S.cfg.desc + '</p><p style="font-size:13px;opacity:.8;margin-top:8px">As inscrições abrem no início de cada torneio e ficam abertas por <b>52 segundos</b>. Todos os jogadores da sala que se inscreverem disputam contra os mesmos bots — todo mundo vê o mesmo palco.</p>' +
      '<div style="text-align:center;margin-top:12px"><button class="btn red" id="tbNo">Fechar</button></div>';
    $('tbNo').onclick = () => Tn.close(); return;
  }
  const left = Math.max(0, REG_END - ev.t), n = Object.keys(ev.regs).length;
  if (ev.reg) {
    B.innerHTML = head + '<div style="font-size:26px;font-weight:900;color:#9dff9d;margin:8px 0">✅ Você está inscrito!</div>' +
      '<p style="font-size:14px;opacity:.92">' + (ev.st ? 'Prova sorteada: <b>' + ev.st.name + '</b>. ' : 'Prova: <b>Concurso de físico</b>. ') + (ev.reg.bid ? 'Seu lance: <b>' + ev.reg.bid + ' ' + ev.st.unit + '</b>. ' : '') + 'O torneio começa em <b id="tbCd">' + mmss(ROSTER - ev.t) + '</b>.</p><p style="font-size:13px;opacity:.8">Inscritos: <b>' + (n + ev.bots.length) + '</b> (incluindo ' + ev.bots.length + ' bots)</p>' +
      '<div style="text-align:center;margin-top:12px"><button class="btn red" id="tbUn">Cancelar inscrição</button><button class="btn blue" id="tbNo">Fechar</button></div>';
    $('tbUn').onclick = () => { delete ev.regs[myId()]; ev.reg = null; C.sendX({ k: 'unreg', slot: ev.slot, map: ev.map }); render(); };
    $('tbNo').onclick = () => Tn.close(); return;
  }
  const st = ev.st;
  let body = '';
  if (st && !ev.mix) {
    const cap = C.abilityOf(st, ev.type), what = ev.type === 'speed' ? 'velocidade' : ev.type === 'reps' ? 'repetições' : 'peso';
    ev.bid = ev.bid || snapW(st, cap * .9);
    body = '<div style="font-size:15px;opacity:.9;margin:8px 0 4px">Prova sorteada:</div><div style="font-size:30px;font-weight:900;color:#ffd23c;margin-bottom:6px">' + st.name + '</div>' +
      '<p style="font-size:14px;opacity:.9;line-height:1.5">' + S.cfg.desc + ' Os <b>4 maiores lances</b> vão ao palco — mas se prometer mais do que aguenta, <b>falha</b> e fica sem prêmio!</p>' +
      '<div style="display:flex;align-items:center;justify-content:center;gap:12px;margin:14px 0"><button class="btn blue" id="tb-5">−5×</button><button class="btn blue" id="tb-1">−</button>' +
      '<div style="min-width:170px;text-align:center"><div style="font-size:42px;font-weight:900" id="tbV">' + ev.bid + '<small style="font-size:16px"> ' + unitTxt(st) + '</small></div><div style="font-size:12px;opacity:.8">seu limite atual de ' + what + ': <b>' + (Math.floor(cap * 10) / 10) + ' ' + st.unit + '</b></div></div>' +
      '<button class="btn blue" id="tb+1">+</button><button class="btn blue" id="tb+5">+5×</button></div>';
  } else if (ev.mix) {
    body = '<div style="font-size:15px;opacity:.9;margin:8px 0 4px">Treino sorteado para todos:</div><div style="font-size:30px;font-weight:900;color:#ffd23c;margin-bottom:6px">' + st.name + '</div>' +
      '<p style="font-size:14px;line-height:1.5;opacity:.92">' + S.cfg.desc + '</p><p style="font-size:14px;margin-top:6px">Seu máximo estimado: <b style="color:#9dff9d">' + (Math.floor(C.abilityOf(st, ev.type) * 10) / 10) + ' ' + st.unit + '</b></p>';
  } else {
    body = '<div style="font-size:28px;font-weight:900;color:#ffd23c;margin:6px 0">Concurso de Físico</div><p style="font-size:14px;line-height:1.55;opacity:.92">' + S.cfg.desc + '</p><p style="font-size:14px;margin-top:8px">Sua nota estimada: <b style="color:#9dff9d">' + C.physiqueScore().toFixed(1) + ' pts</b></p>';
  }
  B.innerHTML = head + body + '<p style="font-size:12px;opacity:.75;text-align:center">Inscrições fecham em <b id="tbCd">' + mmss(left) + '</b> · inscritos: ' + (n + ev.bots.length) + '</p><div style="text-align:center"><button class="btn" id="tbGo">INSCREVER-ME</button><button class="btn red" id="tbNo">Fechar</button></div>';
  if (st && !ev.mix) {
    const adj = d => { ev.bid = clamp(Math.round((ev.bid + d * st.wstep) / st.wstep) * st.wstep, st.wmin, st.wmax); $('tbV').firstChild.nodeValue = ev.bid; };
    $('tb-5').onclick = () => adj(-5); $('tb-1').onclick = () => adj(-1); $('tb+1').onclick = () => adj(1); $('tb+5').onclick = () => adj(5);
  }
  $('tbGo').onclick = () => { doReg(ev, ev.bid || 0); C.toast('🏆 Inscrição feita! Aguarde o início.'); render(); };
  $('tbNo').onclick = () => Tn.close();
}

/* ---------- roteiro ---------- */
function buildRoster(ev) {
  const type = ev.type, st = ev.st, mine = myId();
  const list = ev.bots.map(b => ({ bot: b, name: b.name, bid: b.bid || 0, cap: b.cap || 0, score: b.score || 0, ok: true, uid: null, r: b.r }));
  Object.keys(ev.regs).sort().forEach(uid => {
    const g = ev.regs[uid], rr = C.mulberry(hash(uid + ev.slot))();
    list.push({ uid, me: uid === mine, name: g.name, bid: g.bid || 0, cap: g.cap || 0, score: g.score || 0, ok: true, reg: g, r: rr, roll: .97 + rr * .06 });
  });
  list.forEach(x => { if (x.bot) x.roll = x.bot.roll; });
  if (type === 'physique' || ev.mix) {
    list.sort((a, b) => a.r - b.r);                 // ordem de entrada
    list.forEach(x => { x.val = type === 'physique' ? x.score : x.cap * x.roll; x.fin = true; });
    const order = list.slice().sort((a, b) => b.val - a.val || a.r - b.r);
    const base = type === 'physique' ? Math.round((60 + order[0].val * 6) * C.auraMultOf(order[0]) * ev.cfg.prize * (1 + C.mapIdx() * .5)) : Math.round((40 + order[0].val * (KIND[type] || 2)) * C.auraMultOf(order[0]) * ev.cfg.prize * (1 + C.mapIdx() * .5));
    order.forEach((x, i) => { x.place = i; x.prize = i < 4 ? Math.round(base * SHARE[i]) : 0; });
    ev.order = order;
  } else {
    list.forEach(x => { x.ok = x.cap * x.roll >= x.bid; });
    const byBid = list.slice().sort((a, b) => b.bid - a.bid || a.r - b.r);
    byBid.forEach((x, i) => { x.fin = i < 4; });
    const fin = list.filter(x => x.fin).sort((a, b) => a.bid - b.bid || a.r - b.r);
    list.splice(0, list.length, ...fin.concat(list.filter(x => !x.fin)));
    const ok = fin.filter(x => x.ok).sort((a, b) => b.bid - a.bid || a.r - b.r), win = ok[0];
    const base = win ? Math.round((30 + win.bid * KIND[type]) * C.auraMultOf(win) * ev.cfg.prize * (1 + C.mapIdx() * .5)) : 0;
    ok.forEach((x, i) => { x.place = i; x.prize = i < 4 ? Math.round(base * SHARE[i]) : 0; });
    ev.order = ok.concat(byBid.filter(x => !x.ok || !x.fin).filter(x => !ok.includes(x)));
  }
  ev.list = list;
  ev.q = list.filter(x => x.fin);
  ev.turnT = TURN[type];
  ev.end = ROSTER + ev.q.length * ev.turnT + 2;
  // personagens dos jogadores online (remotos) e posições na plateia
  let slot = ev.bots.length;
  list.forEach(x => {
    if (x.bot) { x.c = x.bot.c; x.aura = x.bot.aura; x.sl = x.bot.sl; return; }
    if (x.me) { x.c = C.P.char; x.sl = crowdSlot(slot++); return; }
    const g = x.reg, m = {}; C.Rg.MUSCLES.forEach((k, i) => m[k] = (g.m && g.m[i]) || 0);
    const c = new C.Rg.Char({ skin: g.skin, shorts: g.shorts, hair: '#3b2a1a', face: g.fc | 0, m }); c.sz = g.sz || 1;
    c.root.visible = false; C.scene.add(c.root);
    x.c = c; x.sl = crowdSlot(slot++);
    let au = null; if (g.a) { au = new C.Aura(g.a, .7); C.scene.add(au.group); }
    ev.chars[x.uid] = { c, aura: au }; x.aura = au;
  });
  list.forEach(x => { x.pos = x.sl.p; });
}

function stageFor(ev, x) { return x.me ? C.P.char : x.c; }

/* ---------- atualização ---------- */
Tn.update = function (dt) {
  if (!C || !arena) return;
  const S = sched();
  let ev = Tn.ev;
  if (!ev || ev.slot !== S.slot || ev.map !== S.mid) {
    const keepRes = ev && ev.resultShown;
    if (ev) { if (ev.reg && ev.phase !== 'done') abortMine(ev); disposeEvent(ev); }
    Tn.ev = ev = mkEvent(S); Tn.lastBanner = '';
    if (keepRes) ev.resultShown = true;
    else if (Tn.openUI) render();
    if (ev.live && C.G.started) C.toast('🏆 Torneio: ' + S.cfg.name + ' — inscrições abertas por 52 s! (balcão da arena)');
  }
  ev.t = S.t;
  ev.bots.forEach(b => {
    const vis = ev.live && ev.phase !== 'cleanup';
    b.c.root.visible = vis; if (b.aura) b.aura.group.visible = vis;
    if (vis) b.c.tick(dt);
  });
  Object.values(ev.chars).forEach(o => { o.c.tick(dt); });
  if (ev.phase === 'reg') {
    if (ev.live) {
      const time = nowMs() / 1000;
      ev.bots.forEach(b => { if (!b.onStage) { C.poseFree(b.c, b.sl.p, b.sl.yaw, 0, 0, 0, false, time + b.r * 9); } });
      ev.list = null;
      if (ev.reg && ev.t < REG_END && ev.t - (ev.lastSend || 0) > 1.5) { sendReg(ev); ev.lastSend = ev.t; }
      if (ev.t >= ROSTER) { buildRoster(ev); ev.phase = 'stage'; beginMine(ev); }
    } else if (ev.t >= ROSTER) ev.phase = 'late';
  }
  if (ev.phase === 'stage') runStage(ev, dt);
  else if (ev.phase === 'late' && ev.t >= 2000) { }
  bannerTick(ev, S);
  if (Tn.openUI) { const cd = $('tbCd'); if (cd) cd.textContent = mmss((ev.phase === 'reg' ? (ev.reg ? ROSTER : REG_END) - ev.t : S.left)); }
  // auras
  const stageY = arena.stage.y;
  ev.bots.forEach(b => { if (b.aura && b.c.root.visible) { b.c.root.getWorldPosition(_v); b.aura.group.position.set(_v.x, b.onStage ? stageY : 0, _v.z); b.aura.update(dt); } });
  Object.values(ev.chars).forEach(o => { if (o.aura) { o.c.root.getWorldPosition(_v); o.aura.group.position.set(_v.x, o.onStage ? stageY : 0, _v.z); o.aura.update(dt); } });
};

function bannerTick(ev, S) {
  const el = $('tnBanner'); if (!el) return;
  if (!C.G.started) { el.classList.add('hidden'); return; }
  let h = '';
  if (ev.phase === 'reg' && ev.t < REG_END) h = '🏆 <b>' + S.cfg.name + '</b>: inscrições abertas por <b>' + mmss(REG_END - ev.t) + '</b>' + (ev.reg ? '<small>✅ você está inscrito — aguarde o início</small>' : '<small>vá ao balcão da arena e aperte E · ' + (Object.keys(ev.regs).length + ev.bots.length) + ' inscritos</small>');
  else if (ev.phase === 'reg') h = '🏆 Inscrições encerradas — começando…';
  else if (ev.phase === 'stage') h = '🏆 <b>' + S.cfg.name + '</b> em andamento — assista na arena!<small>' + (ev.reg ? 'você está competindo' : 'você não se inscreveu nesta rodada') + '</small>';
  else if (ev.phase === 'done' && ev.order && ev.t < ev.end + 25) h = '🏅 Campeão: <b>' + ev.order[0].name + '</b>' + '<small>próximo torneio em ' + mmss(S.left) + '</small>';
  else h = '🏆 Próximo torneio (' + S.cfg.name + ') em <b>' + mmss(S.left) + '</b><small>a cada ' + S.cfg.every + ' min · inscrições no balcão da arena</small>';
  if (h !== Tn.lastBanner) { Tn.lastBanner = h; el.innerHTML = h; }
  el.classList.remove('hidden');
}

/* ---------- participante local ---------- */
function beginMine(ev) {
  if (!ev.reg) return;
  const P = C.P;
  if (P.state === 'ex') C.stopEx();
  Tn.openUI = false; $('tour').classList.add('hidden'); C.setModal(false);
  const me = ev.list.find(x => x.me); if (!me) return;
  P.state = 'tour'; P.st = null;
  P.pos.copy(me.pos); P.yaw = me.sl.yaw; P.char.sz = C.size();
  C.poseFree(P.char, P.pos, P.yaw, 0, 0, 0, false, 0);
  C.hudTour(true);
}
function abortMine(ev) { if (ev && ev.cur && ev.cur.me) { C.scene.add(C.P.char.root); if (ev.st) ev.st.group.scale.setScalar(1); }
  if (C.P.state === 'tour') { C.P.state = 'free'; C.hudTour(false); C.cam.focus = null; } }
function endMine() {
  const P = C.P; C.cam.focus = null;
  if (P.state === 'tour' || true) { P.state = 'free'; P.pos.set(arena.desk[0], 0, arena.desk[1] + 2.5); P.yaw = Math.PI; P.char.sz = C.size(); C.poseFree(P.char, P.pos, P.yaw, 0, 0, 0, false, 0); }
  C.hudTour(false); C.persist();
}

function hud(ev, x, ph) {
  const st = ev.st, el = $('tourBar'); let m = '';
  if (ev.type === 'physique') m = ph === 'verdict' ? '⭐ ' + x.name + ': ' + x.score.toFixed(1) + ' pts' : x.name + ' sobe ao palco e faz a pose!';
  else if (ev.mix) m = ph === 'verdict' ? '📊 ' + x.name + ': ' + (Math.floor(x.val * 10) / 10) + ' ' + st.unit : x.name + ' mostra o máximo em <b>' + st.name + '</b>';
  else m = ph === 'verdict' ? (x.ok ? '✅ ' + x.name + ' cumpriu ' + x.bid + ' ' + st.unit + '!' : '❌ ' + x.name + ' não conseguiu ' + x.bid + ' ' + st.unit) : x.name + ' tenta <b>' + x.bid + ' ' + st.unit + '</b> — ' + st.name;
  el.innerHTML = m + '<small>competidor ' + (ev.turn + 1) + ' de ' + ev.q.length + '</small>';
  el.classList.remove('hidden');
}

function leaveStage(ev, x) {
  const st = ev.st;
  if (!x) return;
  if (st && x.c.root.parent === st.group) { st.leave(x.c); }
  C.scene.add(x.c.root); x.c.root.scale.setScalar(1);
  x.onStage = false; if (x.bot) x.bot.onStage = false; const co = x.uid && ev.chars[x.uid]; if (co) co.onStage = false;
  if (x.me) { C.P.pos.copy(x.pos); C.poseFree(C.P.char, C.P.pos, C.P.yaw, 0, 0, 0, false, 0); }
  else C.poseFree(x.c, x.pos, x.sl.yaw, 0, 0, 0, false, 0);
  x.c.setFace('smile');
  if (st) st.group.scale.setScalar(1);
}

function runStage(ev, dt) {
  const A = arena.stage, st = ev.st, P = C.P;
  const idx = Math.floor((ev.t - ROSTER) / ev.turnT);
  // mostra todos os da plateia
  ev.list.forEach(x => { if (!x.onStage && !x.me) { x.c.root.visible = true; if (x.aura) x.aura.group.visible = true; } });
  if (idx !== ev.turn) {
    const prev = ev.cur; if (prev) leaveStage(ev, prev);
    ev.turn = idx;
    if (idx >= ev.q.length) { finishEvent(ev); return; }
    const x = ev.cur = ev.q[idx];
    x.onStage = true; if (x.bot) x.bot.onStage = true; const co = x.uid && ev.chars[x.uid]; if (co) co.onStage = true;
    const c = x.c; c.sz = x.me ? C.size() : (x.reg && x.reg.sz) || 1;
    if (ev.type === 'physique') { x.stagePos = new T.Vector3(A.x, 0, A.z); }
    else {
      st.group.scale.setScalar(c.sz); C.scene.add(st.group);
      st.group.position.set(A.x, A.y, A.z); st.group.rotation.y = Math.PI; st.yaw = Math.PI; st.group.updateMatrixWorld(true);
      st.setWeight(ev.mix ? snapW(st, x.cap * (ev.type === 'reps' ? 1 : .9)) : x.bid);
      c.root.scale.setScalar(1); st.group.add(c.root);
    }
    if (x.me || ev.reg) {
      C.cam.auto = { yaw: Math.PI, pitch: .16, dist: 14 * c.sz, t: 1.2 };
      C.cam.focus = new T.Vector3(A.x, A.y + 3 * c.sz, A.z);
      if (ev.type !== 'physique') C.camFor(st);
    }
    c.setFace('smile'); hud(ev, x, 'intro');
  }
  const x = ev.cur; if (!x) return;
  const c = x.c, u = (ev.t - ROSTER) - ev.turn * ev.turnT, cap = ev.type;
  if (ev.type === 'physique') {
    const ph = u < 1 ? 'intro' : u < 4 ? 'lift' : 'verdict';
    if (ph !== x.ph) { x.ph = ph; hud(ev, x, ph); }
    C.flexPose(c, x.stagePos, Math.PI + (ph === 'lift' ? Math.sin((u - 1) * 1.4) * .25 : 0), A.y, ph === 'intro' ? 0 : ph === 'lift' ? ease((u - 1) / .7) : 1);
    return;
  }
  const dur = ev.type === 'lift' ? 2.8 : ev.type === 'reps' ? 7 : 4.5;
  const ok = ev.mix ? true : x.ok;
  let ph = u < 1.1 ? 'intro' : u < 1.1 + dur ? 'lift' : 'verdict';
  if (ph !== x.ph) { x.ph = ph; if (ph === 'lift') c.setFace('effort'); hud(ev, x, ph); if (ph === 'verdict' && !ok) c.setFace('tired'); }
  if (ph === 'intro') st.pose(c, 0, dt);
  else if (ph === 'lift') {
    const p = clamp((u - 1.1) / dur, 0, 1);
    if (ev.type === 'lift') st.pose(c, (ok ? 1 : .42) * (.5 - .5 * Math.cos(Math.PI * 2 * p)), dt);
    else if (ev.type === 'reps') { const stop = ok ? 1 : .55; st.pose(c, p < stop ? .5 - .5 * Math.cos(Math.PI * 2 * 6 * p / stop) : 0, dt); }
    else { st.setWeight(!ok && p > .5 ? st.wmin : (ev.mix ? snapW(st, x.cap) : x.bid)); st.pose(c, u, dt); }
    if (!ok && p > .55) c.setFace('tired');
  } else st.pose(c, 0, dt);
}

function finishEvent(ev) {
  const st = ev.st; if (ev.cur) { leaveStage(ev, ev.cur); ev.cur = null; }
  ev.phase = 'done'; $('tourBar').classList.add('hidden');
  const me = ev.list.find(x => x.me), phys = ev.type === 'physique';
  if (!ev.reg || !me) { return; }
  let h = '<h3 style="margin-bottom:6px">Resultado — ' + ev.cfg.name + (st ? ' · ' + st.name : '') + '</h3><table class="tt"><tr><th>#</th><th>Competidor</th><th>' + (phys ? 'Nota' : ev.mix ? 'Marca' : 'Lance') + '</th><th>Resultado</th><th>Prêmio</th></tr>';
  const valTxt = x => phys ? x.score.toFixed(1) + ' pts' : ev.mix ? (Math.floor(x.val * 10) / 10) + ' ' + st.unit : x.bid + ' ' + st.unit;
  ev.order.forEach((x, i) => { h += '<tr class="' + (x.me ? 'me' : '') + '"><td>' + (i + 1) + 'º</td><td>' + x.name + (x.uid ? ' 🌐' : '') + '</td><td>' + valTxt(x) + '</td><td>' + (phys ? '⭐ jurado' : ev.mix ? '📊' : x.ok ? '✅ cumpriu' : '❌ falhou') + '</td><td>' + (x.prize ? '$ ' + x.prize : '—') + '</td></tr>'; });
  ev.list.filter(x => !ev.order.includes(x)).forEach(x => { h += '<tr class="out"><td>—</td><td>' + x.name + '</td><td>' + x.bid + ' ' + st.unit + '</td><td>❌ eliminado</td><td>—</td></tr>'; });
  h += '</table>';
  const mine = ev.order.indexOf(me);
  C.mEvent('tour');
  if (me.ok !== false && me.prize) {
    h += '<p style="text-align:center;font-size:20px;font-weight:800;color:#ffe46b;margin:8px 0">' + (me.place === 0 ? '🏆 CAMPEÃO! ' : '') + 'Você ganhou $ ' + me.prize + '!</p>';
    C.addMoney(me.prize); C.mEvent('podium'); C.mEvent('earn', null, me.prize);
  } else if (!me.fin) h += '<p style="text-align:center;margin:8px 0;color:#ff9c9c">Seu lance foi baixo e você ficou fora da final. Treine e tente de novo!</p>';
  else if (me.ok === false) h += '<p style="text-align:center;margin:8px 0;color:#ff9c9c">Você prometeu mais do que aguenta! Treine mais (músculos, tendões e articulações).</p>';
  else h += '<p style="text-align:center;margin:8px 0">Ficou fora do pódio. Treine mais e volte!</p>';
  h += '<div style="text-align:center"><button class="btn" id="tbEnd">Fechar</button></div>';
  $('tourBody').innerHTML = h; ev.resultShown = true;
  Tn.openUI = true; C.setModal(true); $('tour').classList.remove('hidden');
  $('tbEnd').onclick = () => Tn.close();
}

/* trocar de mapa no meio: derruba tudo */
Tn.reset = function () {
  const ev = Tn.ev;
  if (ev) { if (ev.reg && ev.phase === 'stage') abortMine(ev); disposeEvent(ev); }
  if (C.P.state === 'tour') { C.P.state = 'free'; C.hudTour(false); }
  Tn.ev = null; if (Tn.openUI) C.setModal(false); Tn.openUI = false; $('tour').classList.add('hidden'); $('tourBar').classList.add('hidden');
};

window.Tourney = Tn;
})();
