/* aura.js — dados da loja (auras e consumíveis) + efeito visual das auras */
(function () {
'use strict';
const T = THREE;

/* mult = velocidade de treino; custo = preço; comprar uma aura nova ZERA todo o progresso */
const AURAS = [
  { id: 0, name: 'Sem aura', rar: '—', cost: 0, mult: 1, color: '#9aa4b2' },
  { id: 1, name: 'Poeira de Giz', rar: 'Comum', cost: 1500, mult: 1.35, color: '#f2f2f2' },
  { id: 2, name: 'Brisa Verde', rar: 'Incomum', cost: 6000, mult: 1.8, color: '#4cff7a' },
  { id: 3, name: 'Raio Azul', rar: 'Rara', cost: 60000, mult: 2.4, color: '#44aaff' },
  { id: 4, name: 'Chama Rubra', rar: 'Épica', cost: 400000, mult: 3.2, color: '#ff5a2a' },
  { id: 5, name: 'Sombra Roxa', rar: 'Épica', cost: 2500000, mult: 4.3, color: '#b25cff' },
  { id: 6, name: 'Ouro Real', rar: 'Lendária', cost: 15000000, mult: 6, color: '#ffd23c' },
  { id: 7, name: 'Arco-Íris', rar: 'Lendária', cost: 90000000, mult: 9, color: '#ff66cc', rainbow: true },
  { id: 8, name: 'Cosmos', rar: 'Mítica', cost: 500000000, mult: 14, color: '#6ef0ff', cosmic: true }
];

/* fx: xp (×XP), cost (×custo de resistência), cap (×limite de peso), regen (×recuperação), tj (×XP tendões/articulações) */
const ITEMS = [
  { id: 'agua', icon: '💧', name: 'Água Gelada', desc: 'Recupera 60 de resistência na hora.', price: 15, instant: { stam: 60 } },
  { id: 'energetico', icon: '⚡', name: 'Energético', desc: 'Enche a barra de resistência na hora.', price: 40, instant: { stamFull: true } },
  { id: 'pre', icon: '🔥', name: 'Pré-treino', desc: '4 min: repetições custam 35% menos e a resistência volta mais rápido.', price: 60, dur: 240, fx: { cost: .65, regen: 1.35 } },
  { id: 'whey', icon: '🥛', name: 'Whey Protein', desc: '5 min: +50% de XP em todos os treinos.', price: 90, dur: 300, fx: { xp: 1.5 } },
  { id: 'creatina', icon: '💪', name: 'Creatina', desc: '5 min: limite de peso +15%.', price: 120, dur: 300, fx: { cap: 1.15 } },
  { id: 'colageno', icon: '🦴', name: 'Colágeno', desc: '5 min: tendões e articulações treinam 3× mais rápido.', price: 100, dur: 300, fx: { tj: 3 } },
  { id: 'barra', icon: '🍫', name: 'Barra de Proteína', desc: '+30 de resistência agora e XP +20% por 2,5 min.', price: 35, instant: { stam: 30 }, dur: 150, fx: { xp: 1.2 } },
  { id: 'shake', icon: '🥤', name: 'Shake Hipercalórico', desc: '4 min: XP ×1,8 em todos os treinos.', price: 110, dur: 240, fx: { xp: 1.8 } },
  { id: 'cafe', icon: '☕', name: 'Café Forte', desc: '4 min: resistência volta ×1,8 mais rápido e reps custam 12% menos.', price: 50, dur: 240, fx: { regen: 1.8, cost: .88 } },
  { id: 'gelo', icon: '🧊', name: 'Banho de Gelo', desc: 'Enche a resistência e dobra a recuperação por 2 min.', price: 70, instant: { stamFull: true }, dur: 120, fx: { regen: 2 } },
  { id: 'bandagem', icon: '🩹', name: 'Bandagem Pro', desc: '5 min: tendões e articulações ×4 e limite +8%.', price: 95, dur: 300, fx: { tj: 4, cap: 1.08 } },
  { id: 'luva', icon: '🧤', name: 'Luvas de Pegada', desc: '5 min: limite de peso +20%.', price: 130, dur: 300, fx: { cap: 1.2 } },
  { id: 'ginseng', icon: '🌿', name: 'Ginseng', desc: 'Aumenta a resistência MÁXIMA em +8 (permanente até trocar de aura).', price: 250, instant: { stamMax: 8 } },
  { id: 'suplres', icon: '🧪', name: 'Suplemento de Resistência', desc: 'Aumenta a resistência MÁXIMA em +15 (permanente até trocar de aura).', price: 420, instant: { stamMax: 15 } },
  { id: 'combo', icon: '🌟', name: 'Super Combo', desc: '3 min: XP ×2, custo −40% e limite +10%.', price: 400, dur: 180, fx: { xp: 2, cost: .6, cap: 1.1 } }
];

/* ---------- texturas ---------- */
let flameTexBase = null, dotTex = null;
function flameTex() {
  if (!flameTexBase) {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256;
    const g = cv.getContext('2d');
    for (let i = 0; i < 36; i++) {
      const x = Math.random() * 128, w = 4 + Math.random() * 14, h = 90 + Math.random() * 166;
      const gr = g.createLinearGradient(0, 256, 0, 256 - h);
      gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, 256); g.quadraticCurveTo(x, 256 - h, x + w, 256); g.fill();
    }
    flameTexBase = cv;
  }
  const t = new T.CanvasTexture(flameTexBase);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
function dot() {
  if (!dotTex) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    dotTex = new T.CanvasTexture(cv);
  }
  return dotTex;
}

/* ---------- efeito ---------- */
class Aura {
  constructor(tier, scale, withLight) {
    this.tier = tier; this.scale = scale || 1;
    this.group = new T.Group();
    this.group.scale.setScalar(this.scale);
    this.mats = [];
    if (!tier) return;
    const A = AURAS[tier], col = new T.Color(A.color);
    const add = o => Object.assign({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }, o);
    const nrm = o => add(Object.assign({ blending: T.NormalBlending }, o));
    this.tex = flameTex(); this.tex.repeat.set(2, 1);
    const m1 = new T.MeshBasicMaterial(nrm({ map: this.tex, color: col, opacity: .55 + .04 * tier }));
    this.shell = new T.Mesh(new T.CylinderGeometry(1.7 + .08 * tier, 2.2 + .1 * tier, 7.6, 28, 1, true), m1);
    this.shell.position.y = 3.8; this.shell.renderOrder = 5; this.group.add(this.shell);
    this.mats.push(m1);
    if (tier >= 4) {
      this.tex2 = flameTex(); this.tex2.repeat.set(3, 1);
      const m2 = new T.MeshBasicMaterial(nrm({ map: this.tex2, color: col, opacity: .45 + .03 * tier }));
      this.shell2 = new T.Mesh(new T.CylinderGeometry(1.1, 1.5, 8.6, 24, 1, true), m2);
      this.shell2.position.y = 4.3; this.shell2.renderOrder = 5; this.group.add(this.shell2); this.mats.push(m2);
    }
    const rm = new T.MeshBasicMaterial(nrm({ map: dot(), color: col, opacity: .7 }));
    this.ring = new T.Mesh(new T.RingGeometry(1.5, 2.9 + .1 * tier, 48), rm);
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = .08; this.ring.renderOrder = 4; this.group.add(this.ring); this.mats.push(rm);
    // partículas
    const N = 14 + 7 * tier;
    this.N = N;
    this.seed = Array.from({ length: N }, () => ({ a: Math.random() * 6.28, s: .25 + Math.random() * .5, r: 1.2 + Math.random() * 1.1, o: Math.random() }));
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3));
    const pm = new T.PointsMaterial(add({ map: dot(), color: col, size: (A.cosmic ? .6 : .5) * (this.scale < 1 ? 1.6 : 1), sizeAttenuation: true, opacity: 1, blending: T.NormalBlending }));
    this.pts = new T.Points(geo, pm); this.pts.frustumCulled = false; this.pts.renderOrder = 6;
    this.group.add(this.pts); this.mats.push(pm);
    if (tier >= 5 && withLight) { this.light = new T.PointLight(col, 1.1 + .1 * tier, 16); this.light.position.y = 3.5; this.group.add(this.light); }
    this.col = col; this.t = 0;
  }
  update(dt) {
    if (!this.tier) return;
    this.t += dt;
    const t = this.t, A = AURAS[this.tier];
    this.tex.offset.y -= dt * (.35 + .12 * this.tier);
    this.tex.offset.x += dt * .05;
    if (this.tex2) this.tex2.offset.y -= dt * (.6 + .1 * this.tier);
    this.shell.rotation.y += dt * (.6 + .15 * this.tier);
    if (this.shell2) this.shell2.rotation.y -= dt * 1.1;
    this.ring.rotation.z += dt * .8;
    const p = this.pts.geometry.attributes.position.array;
    for (let i = 0; i < this.N; i++) {
      const s = this.seed[i];
      const ph = (t * s.s * (1 + this.tier * .08) + s.o) % 1;
      const ang = s.a + t * (1 + this.tier * .25) * (i % 2 ? 1 : -1);
      const r = s.r * (1 - ph * .35) + (A.cosmic ? Math.sin(t * 2 + i) * .3 : 0);
      p[i * 3] = Math.cos(ang) * r; p[i * 3 + 1] = ph * 7.4; p[i * 3 + 2] = Math.sin(ang) * r;
    }
    this.pts.geometry.attributes.position.needsUpdate = true;
    if (A.rainbow) this.mats.forEach((m, i) => m.color.setHSL(((t * .25) + i * .08) % 1, 1, .6));
    if (A.rainbow && this.light) this.light.color.setHSL((t * .25) % 1, 1, .6);
    if (A.cosmic) { const h = .5 + .15 * Math.sin(t * .7); this.mats.forEach((m, i) => m.color.setHSL(h + i * .08, .9, .62)); if (this.light) this.light.color.setHSL(h, .9, .6); }
  }
  dispose() { this.group.parent && this.group.parent.remove(this.group); }
}

window.DATA = { AURAS, ITEMS };
window.Aura = Aura;
})();
