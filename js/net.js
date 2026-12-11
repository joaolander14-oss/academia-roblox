/* net.js — modo online SEM P2P: todos conversam por brokers MQTT públicos (WebSocket seguro),
   então funciona entre redes diferentes (4G, CGNAT, escola, empresa) sem precisar de WebRTC/TURN.
   Cada jogador publica o próprio estado ~10×/s no tópico da sala e assina o mesmo tópico.
   Publica em TODOS os brokers ao mesmo tempo e descarta duplicatas (número de sequência por jogador). */
(function () {
'use strict';
const VER = 3, TP = 'acadbloco3/', MAXP = 6;
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt-dashboard.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const BUILD = 'v13';
const Net = { build: BUILD, brokers: 0, role: null, code: null, uid: Math.random().toString(36).slice(2, 10), status: '', names: {}, onState: null, onLeave: null, onStatus: null, onClear: null, onX: null };

const te = new TextEncoder(), td = new TextDecoder();
const cat = (...parts) => { let n = 0; for (const q of parts) n += q.length; const o = new Uint8Array(n); let i = 0; for (const q of parts) { o.set(q, i); i += q.length; } return o; };
const u16s = str => { const b = te.encode(str); return cat(new Uint8Array([b.length >> 8, b.length & 255]), b); };
const remLen = n => { const a = []; do { let d = n & 127; n >>= 7; if (n) d |= 128; a.push(d); } while (n); return new Uint8Array(a); };
const mqPacket = (b0, body) => cat(new Uint8Array([b0]), remLen(body.length), body);

/* cliente MQTT 3.1.1 mínimo (QoS 0) sobre WebSocket */
class Mq {
  constructor(url, onMsg) { this.url = url; this.onMsg = onMsg; this.ws = null; this.ok = false; this.buf = new Uint8Array(0); this.pid = 1; this.waiters = {}; this.pt = 0; }
  connect(ms) {
    return new Promise(res => {
      let done = false, tm = 0; const fin = v => { if (!done) { done = true; clearTimeout(tm); res(v); } };
      tm = setTimeout(() => { fin(false); try { this.ws.close(); } catch (e) { } }, ms || 7000);
      let ws; try { ws = new WebSocket(this.url, 'mqtt'); } catch (e) { return fin(false); }
      ws.binaryType = 'arraybuffer'; this.ws = ws;
      ws.onopen = () => ws.send(mqPacket(0x10, cat(u16s('MQTT'), new Uint8Array([4, 2, 0, 30]), u16s('ab' + Math.random().toString(36).slice(2, 10)))));
      ws.onmessage = e => this.feed(new Uint8Array(e.data), fin);
      ws.onerror = () => fin(false);
      ws.onclose = () => { this.ok = false; clearInterval(this.pt); fin(false); };
    });
  }
  feed(chunk, fin) {
    this.buf = cat(this.buf, chunk);
    for (;;) {
      const b = this.buf; if (b.length < 2) return;
      let mul = 1, len = 0, i = 1, c;
      do { if (i >= b.length) return; c = b[i++]; len += (c & 127) * mul; mul *= 128; } while ((c & 128) && i < 5);
      if (b.length < i + len) return;
      const type = b[0] >> 4, qos = (b[0] >> 1) & 3, body = b.subarray(i, i + len);
      this.buf = b.slice(i + len);
      if (type === 2) {
        if (body[1] === 0) { this.ok = true; this.pt = setInterval(() => { try { this.ws.send(new Uint8Array([0xC0, 0])); } catch (e) { } }, 15000); fin(true); } else fin(false);
      } else if (type === 9) { const w = this.waiters[(body[0] << 8) | body[1]]; if (w) w(); }
      else if (type === 3) {
        const tl = (body[0] << 8) | body[1]; let q = 2 + tl; if (qos) q += 2;
        try { if (this.onMsg) this.onMsg(td.decode(body.subarray(2, 2 + tl)), td.decode(body.subarray(q))); } catch (e) { }
      }
    }
  }
  sub(topic) {
    return new Promise(res => {
      const id = this.pid++; const t = setTimeout(res, 3000); this.waiters[id] = () => { clearTimeout(t); res(); };
      try { this.ws.send(mqPacket(0x82, cat(new Uint8Array([id >> 8, id & 255]), u16s(topic), new Uint8Array([0])))); } catch (e) { res(); }
    });
  }
  pub(topic, str) { const w = this.ws; if (!w || w.readyState !== 1 || w.bufferedAmount > 300000) return; try { w.send(mqPacket(0x30, cat(u16s(topic), te.encode(str)))); } catch (e) { } }
  close() { this.ok = false; clearInterval(this.pt); try { this.ws.send(new Uint8Array([0xE0, 0])); } catch (e) { } try { this.ws.close(); } catch (e) { } }
}

let mqs = [], topic = '', seq = 0, lastQ = {}, seen = {}, timers = [], hostUid = null, onCtl = null;
const setStatus = s => { Net.status = s; if (Net.onStatus) Net.onStatus(s); };
const code5 = () => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 5; i++) s += a[Math.floor(Math.random() * a.length)]; return s; };
const live = () => mqs.filter(m => m && m.ok);
function pub(m) { m.u = Net.uid; m.q = ++seq; const str = JSON.stringify(m); for (const q of live()) q.pub(topic, str); }

async function openAll(code) {
  topic = TP + code; seq = 0; lastQ = {}; seen = {};
  mqs = BROKERS.map(u => new Mq(u, (t, pl) => recv(pl)));
  Net.brokers = 0;
  /* não espera o broker mais lento: segue 2 s depois do primeiro conectar (os outros entram em segundo plano) */
  return new Promise(res => {
    let pend = mqs.length, first = 0, fin = false;
    const done = () => { if (!fin) { fin = true; res(Net.brokers); } };
    mqs.forEach(async mq => {
      const ok = await mq.connect(8000);
      if (ok) { await mq.sub(topic); Net.brokers++; if (!first) first = setTimeout(done, 2000); }
      if (--pend === 0) done();
    });
  });
}
function recv(pl) {
  let m; try { m = JSON.parse(pl); } catch (e) { return; }
  if (!m || !m.u || m.u === Net.uid) return;
  if (!Net.role && !onCtl) return;
  if (m.q <= (lastQ[m.u] || 0)) return;           // duplicata vinda de outro broker
  lastQ[m.u] = m.q;
  if (m.t === 'to' && m.to !== Net.uid) return;
  if (onCtl && onCtl(m)) return;
  if (!Net.role) return;
  seen[m.u] = performance.now();
  if (m.t === 's' && Net.role === 'guest' && m.u === hostUid && m.d && m.d.ct) { const off = m.d.ct - Date.now(); Net.off = Net.offSet ? Net.off + (off - Net.off) * .1 : off; Net.offSet = true; }
  if (m.t === 's') { if (!Net.names[m.u]) Net.names[m.u] = (m.d && m.d.name) || '?'; if (Net.onState) Net.onState(m.u, m.d); statusCount(); }
  else if (m.t === 'x') { if (Net.onX) Net.onX(m.u, m.d); }
  else if (m.t === 'bye') gone(m.u);
  else if (m.t === 'hello' && Net.role === 'host') {
    if (m.ver !== VER) { pub({ t: 'to', to: m.u, k: 'rej', why: 'Versão diferente do jogo. Atualize a página (Ctrl+Shift+R).' }); return; }
    if (!Net.names[m.u] && Object.keys(Net.names).length + 1 >= MAXP) { pub({ t: 'to', to: m.u, k: 'rej', why: 'Sala cheia (máximo ' + MAXP + ').' }); return; }
    Net.names[m.u] = m.name; pub({ t: 'to', to: m.u, k: 'welcome' }); statusCount();
  }
}
function gone(u) {
  if (!(u in Net.names)) return;
  delete Net.names[u]; delete seen[u]; if (Net.onLeave) Net.onLeave(u); statusCount();
  if (u === hostUid && Net.role === 'guest') { Net.leave(); setStatus('O anfitrião saiu da sala.'); }
}
function statusCount() { if (Net.role) setStatus('Sala ' + Net.code + ' — ' + Net.count() + ' jogador(es)'); }

Net.count = () => (Net.role ? 1 + Object.keys(Net.names).length : 0);
Net.clearOcc = () => { if (Net.onClear) Net.onClear(); };

Net.leave = function () {
  if (Net.role) { try { pub({ t: 'bye' }); } catch (e) { } }
  timers.forEach(clearInterval); timers = [];
  mqs.forEach(m => { try { m && m.close(); } catch (e) { } }); mqs = []; onCtl = null; hostUid = null;
  const had = Object.keys(Net.names); Net.role = null; Net.code = null; Net.names = {};
  had.forEach(u => { if (Net.onLeave) Net.onLeave(u); });
  setStatus('');
};

function startTimers() {
  timers.push(setInterval(() => {                       // sem sinal por 15 s = saiu
    const now = performance.now();
    Object.keys(Net.names).forEach(u => { if (now - (seen[u] || now) > 15000) gone(u); });
    if (Net.role === 'host') pub({ t: 'hb' });
  }, 3000));
  timers.push(setInterval(() => { if (Net.role && !live().length) { Net.leave(); setStatus('Conexão com a internet perdida.'); } }, 5000));
}
const NOCONN = 'Não consegui falar com os servidores de sala. Verifique a internet (firewall/antivírus podem estar bloqueando WebSocket).';

Net.host = async function (name) {
  Net.leave(); setStatus('Criando a sala…');
  const code = code5(); const n = await openAll(code);
  if (!n) { mqs.forEach(m => m && m.close()); mqs = []; throw new Error(NOCONN); }
  Net.role = 'host'; Net.code = code; startTimers(); setStatus('Sala ' + code + ' — aguardando amigos');
  return code;
};

Net.join = async function (code, name) {
  Net.leave(); code = String(code || '').toUpperCase().trim();
  if (code.length < 3) throw new Error('Digite o código da sala.');
  setStatus('Conectando…');
  const n = await openAll(code);
  if (!n) { mqs.forEach(m => m && m.close()); mqs = []; throw new Error(NOCONN); }
  return new Promise((res, rej) => {
    let done = false, hi = 0, to = 0;
    const end = (ok, v) => {
      if (done) return; done = true; onCtl = null; clearInterval(hi); clearTimeout(to);
      if (ok) res(v); else { mqs.forEach(m => m && m.close()); mqs = []; setStatus(''); rej(new Error(v)); }
    };
    onCtl = m => {
      if (m.t === 'to' && m.k === 'welcome') { hostUid = m.u; Net.role = 'guest'; Net.code = code; Net.names[m.u] = 'Anfitrião'; seen[m.u] = performance.now(); startTimers(); end(true, code); return true; }
      if (m.t === 'to' && m.k === 'rej') { end(false, m.why); return true; }
      return false;
    };
    const hello = () => pub({ t: 'hello', name: name, ver: VER });
    hello(); hi = setInterval(hello, 1500);
    to = setTimeout(() => end(false, 'Sala não encontrada ou sem resposta. Confira o código; o anfitrião precisa estar com a sala aberta e os DOIS com a mesma versão (' + BUILD + ' — aperte Ctrl+Shift+R). Servidores conectados: ' + Net.brokers + '/' + BROKERS.length + '.'), 15000);
  });
};

/* envia o estado do jogador local */
Net.off = 0; Net.offSet = false;
Net.now = () => Date.now() + (Net.role === 'guest' ? Net.off : 0);   // relógio comum da sala = relógio do anfitrião
Net.send = function (d) { if (Net.role) { d.ct = Date.now(); pub({ t: 's', d: d }); } };
/* mensagem de evento (inscrição no torneio etc.) */
Net.sendX = function (d) { if (Net.role) pub({ t: 'x', d: d }); };

window.Net = Net;
})();
