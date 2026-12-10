/* net.js — modo online (PeerJS, sem servidor próprio). Um jogador cria a sala (anfitrião), os outros entram pelo código.
   Cada jogador manda o próprio estado ~10×/s; o anfitrião repassa para os demais. */
(function () {
'use strict';
const VER = 2, PREFIX = 'acadbloco-', MAXP = 6;
/* STUN sozinho NÃO atravessa NAT estrito / 4G / CGNAT (computadores em redes diferentes). Os servidores TURN abaixo
   retransmitem o tráfego quando a conexão direta falha. */
const ICE = { iceCandidatePoolSize: 4, iceServers: [
  { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' },
  { urls: ['turn:global.relay.metered.ca:80', 'turn:global.relay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' },{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' }, { urls: 'stun:stun.cloudflare.com:3478' }] };
const Net = { role: null, code: null, uid: Math.random().toString(36).slice(2, 10), status: '', names: {}, onState: null, onLeave: null, onStatus: null, onClear: null };
let peer = null, conns = [], toHost = null;

const setStatus = s => { Net.status = s; if (Net.onStatus) Net.onStatus(s); };
const code5 = () => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 5; i++) s += a[Math.floor(Math.random() * a.length)]; return s; };
const sendTo = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) { } };

function loadPeer() {
  return new Promise((res, rej) => {
    if (window.Peer) return res();
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = () => res();
    s.onerror = () => rej(new Error('Sem internet: não foi possível carregar a biblioteca de rede.'));
    document.head.appendChild(s);
  });
}
Net.count = () => (Net.role ? (Net.role === 'host' ? conns.filter(c => c.open).length + 1 : 1 + Object.keys(Net.names).length) : 0);
Net.clearOcc = () => { if (Net.onClear) Net.onClear(); };

Net.leave = function () {
  try { conns.forEach(c => c.close()); } catch (e) { }
  try { if (toHost) toHost.close(); } catch (e) { }
  try { if (peer) peer.destroy(); } catch (e) { }
  peer = null; conns = []; toHost = null; Net.role = null; Net.code = null;
  Object.keys(Net.names).forEach(u => { if (Net.onLeave) Net.onLeave(u); }); Net.names = {};
  setStatus('');
};

Net.host = function (name) {
  Net.leave(); setStatus('Criando a sala…');
  return loadPeer().then(() => new Promise((res, rej) => {
    let tries = 0;
    const make = () => {
      const code = code5();
      peer = new Peer(PREFIX + code, { debug: 0, config: ICE });
      peer.on('open', () => { Net.code = code; res(code); });
      peer.on('error', e => {
        if (e.type === 'unavailable-id' && tries++ < 5) { try { peer.destroy(); } catch (x) { } make(); }
        else rej(new Error('Não foi possível criar a sala (' + e.type + ').'));
      });
    };
    make();
    setTimeout(() => { if (!Net.code) rej(new Error('Tempo esgotado ao conectar ao servidor de salas.')); }, 20000);
  })).then(code => {
    Net.role = 'host';
    peer.on('connection', c => {
      c.on('data', d => hostRecv(c, d));
      c.on('close', () => drop(c)); c.on('error', () => drop(c));
    });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
    setStatus('Sala ' + code + ' — aguardando amigos');
    return code;
  });
};
function relay(m, except) { conns.forEach(c => { if (c !== except) sendTo(c, m); }); }
function hostRecv(c, d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'hello') {
    if (d.ver !== VER) { sendTo(c, { t: 'rej', why: 'Versão diferente do jogo. Atualize a página (Ctrl+F5).' }); setTimeout(() => { try { c.close(); } catch (e) { } }, 300); return; }
    if (conns.filter(x => x.open).length + 1 >= MAXP) { sendTo(c, { t: 'rej', why: 'Sala cheia (máximo ' + MAXP + ').' }); return; }
    c._uid = d.uid; if (conns.indexOf(c) < 0) conns.push(c);
    Net.names[d.uid] = d.name; sendTo(c, { t: 'welcome', host: Net.uid });
    setStatus('Sala ' + Net.code + ' — ' + Net.count() + ' jogador(es)');
  } else if (d.t === 's' && c._uid) {
    if (Net.onState) Net.onState(d.u, d.d);
    relay(d, c);
  }
}
function drop(c) {
  const i = conns.indexOf(c); if (i >= 0) conns.splice(i, 1);
  if (c._uid) { delete Net.names[c._uid]; if (Net.onLeave) Net.onLeave(c._uid); relay({ t: 'bye', u: c._uid }, c); setStatus('Sala ' + Net.code + ' — ' + Net.count() + ' jogador(es)'); }
}

Net.join = function (code, name) {
  Net.leave(); code = String(code || '').toUpperCase().trim();
  if (code.length < 3) return Promise.reject(new Error('Digite o código da sala.'));
  setStatus('Conectando…');
  return loadPeer().then(() => new Promise((res, rej) => {
    peer = new Peer(undefined, { debug: 0, config: ICE });
    let done = false;
    const fail = m => { if (!done) { done = true; try { peer.destroy(); } catch (e) { } peer = null; rej(new Error(m)); } };
    peer.on('error', e => fail(e.type === 'peer-unavailable' ? 'Sala não encontrada. Confira o código.' : 'Erro de rede (' + e.type + ').'));
    peer.on('open', () => {
      const dial = () => {
        if (done) return;
        try { if (toHost) toHost.close(); } catch (e) { }
        toHost = peer.connect(PREFIX + code, { reliable: true });
        toHost.on('open', () => { sendTo(toHost, { t: 'hello', uid: Net.uid, name: name, ver: VER }); const h = toHost; setTimeout(() => { if (!done && h === toHost) sendTo(h, { t: 'hello', uid: Net.uid, name: name, ver: VER }); }, 3000); });
        toHost.on('error', () => { if (!done) setStatus('Conexão difícil, tentando de novo…'); });
        wire(toHost);
      };
      const wire = () => {
      toHost.on('data', d => {
        if (!d) return;
        if (d.t === 'welcome') { if (!done) { done = true; Net.role = 'guest'; Net.code = code; Net.names[d.host] = 'Anfitrião'; setStatus('Sala ' + code + ' — conectado'); res(code); } }
        else if (d.t === 'rej') fail(d.why);
        else if (d.t === 's') { Net.names[d.u] = Net.names[d.u] || (d.d && d.d.name) || '?'; if (Net.onState) Net.onState(d.u, d.d); }
        else if (d.t === 'bye') { delete Net.names[d.u]; if (Net.onLeave) Net.onLeave(d.u); }
      });
      toHost.on('close', () => { if (Net.role === 'guest') { Net.leave(); setStatus('Desconectado da sala.'); } });
      };
      dial(); setTimeout(() => { if (!done) dial(); }, 9000);
    });
    setTimeout(() => fail('Tempo esgotado. Confira o código; se os dois estão em redes diferentes, tente de novo.'), 25000);
  }));
};

/* envia o estado do jogador local */
Net.send = function (d) {
  if (!Net.role) return;
  const m = { t: 's', u: Net.uid, d: d };
  if (Net.role === 'host') relay(m); else sendTo(toHost, m);
};

window.Net = Net;
})();
