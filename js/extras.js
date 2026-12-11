/* extras.js — treinadores (centro de treinadores de cada academia) e missões */
(function () {
'use strict';
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const NAMES = ['Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabi', 'Hugo', 'Ivana', 'Jonas', 'Kátia', 'Léo', 'Marta', 'Nando', 'Olga', 'Paulo', 'Quézia', 'Rafa', 'Sônia', 'Téo', 'Vera'];
const TITLES = ['Coach', 'Mestre', 'Treinador', 'Sensei', 'Prof.'];
const FOCI = [
  ['peito'], ['costas'], ['ombros'], ['biceps'], ['triceps'], ['antebraco'], ['abdomen'], ['quadriceps'], ['posterior'], ['panturrilha'],
  ['peito', 'triceps'], ['costas', 'biceps'], ['quadriceps', 'posterior'], ['ombros', 'trapezio'], ['abdomen', 'obliquos'],
  ['tendoes'], ['articulacoes'], ['tendoes', 'articulacoes'], ['lombar', 'posterior'], ['porte']
];

/* 5 candidatos por academia, sempre os mesmos (semente = índice do mapa) */
function trainerPool(mapIdx) {
  const r = mulberry(1337 + mapIdx * 91), out = [], used = new Set();
  for (let i = 0; i < 5; i++) {
    let f; do { f = FOCI[(r() * FOCI.length) | 0]; } while (used.has(f.join()));
    used.add(f.join());
    const solo = f.length === 1, boost = +((solo ? 1.5 : 1.28) + mapIdx * .06 + r() * .3).toFixed(2);
    const price = Math.round((120 + mapIdx * 160) * Math.pow(boost, 2.4) * (solo ? 1 : 1.15) / 10) * 10;
    out.push({ id: 'm' + mapIdx + 't' + i, name: TITLES[(r() * TITLES.length) | 0] + ' ' + NAMES[(r() * NAMES.length) | 0], keys: f, boost, price, skin: (r() * 8) | 0, shorts: (r() * 8) | 0 });
  }
  return out;
}

/* desbloqueios por missões concluídas */
const TIERS = [
  { n: 3, key: 'trapezio', txt: 'Trapézio + treino "Encolhimento"' },
  { n: 6, key: 'obliquos', txt: 'Oblíquos + treino "Flexão lateral"' },
  { n: 9, key: 'lombar', txt: 'Lombar + treino "Bom dia"' },
  { n: 12, key: 'porte', txt: 'Crescimento: a "Suspensão" aumenta o tamanho do personagem' }
];

/* gera uma missão nova. c = { idx (academia), keys (músculos ativos), L(k), stamMax, avoid: [kinds ativos] } */
function mission(c, rnd) {
  const R = (a, b) => Math.floor(a + rnd() * (b - a + 1));
  const sc = 1 + c.idx * .9;
  const kinds = ['reps', 'repsK', 'lvl', 'combo2', 'combo3', 'tour', 'podium', 'stam', 'earn'].filter(k => !c.avoid.includes(k));
  const kind = kinds[(rnd() * kinds.length) | 0] || 'reps';
  const N = { peito: 'Peito', costas: 'Costas', ombros: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps', antebraco: 'Antebraço', abdomen: 'Abdômen', quadriceps: 'Quadríceps', posterior: 'Posterior', panturrilha: 'Panturrilha', trapezio: 'Trapézio', lombar: 'Lombar', obliquos: 'Oblíquos', tendoes: 'Tendões', articulacoes: 'Articulações', porte: 'Porte' };
  const m = { kind, prog: 0, id: Math.random().toString(36).slice(2, 8) };
  if (kind === 'reps') { m.target = R(20, 45); m.text = 'Faça ' + m.target + ' repetições em qualquer treino'; m.reward = Math.round(m.target * 4 * sc); }
  else if (kind === 'repsK') { m.key = c.keys[(rnd() * c.keys.length) | 0]; m.target = R(12, 30); m.text = 'Faça ' + m.target + ' repetições de ' + N[m.key]; m.reward = Math.round(m.target * 6 * sc); }
  else if (kind === 'lvl') { m.key = c.keys[(rnd() * c.keys.length) | 0]; const L = c.L(m.key); m.target = Math.min(100, L + R(2, 4)); m.prog = L; m.text = 'Chegue ao nível ' + m.target + ' em ' + N[m.key]; m.reward = Math.round((m.target - L) * 55 * sc); if (L >= 99) return mission(c, rnd); }
  else if (kind === 'combo2') { m.target = R(2, 4); m.text = 'Alcance o combo ×2 em ' + m.target + ' séries'; m.reward = Math.round(m.target * 60 * sc); }
  else if (kind === 'combo3') { m.target = R(1, 3); m.text = 'Alcance o combo ×3 em ' + m.target + (m.target > 1 ? ' séries' : ' série'); m.reward = Math.round(m.target * 130 * sc); }
  else if (kind === 'tour') { m.target = 1; m.text = 'Participe de um torneio da academia'; m.reward = Math.round(120 * sc); }
  else if (kind === 'podium') { m.target = 1; m.text = 'Fique no pódio (top 4) de um torneio'; m.reward = Math.round(350 * sc); }
  else if (kind === 'stam') { m.target = Math.floor(c.stamMax + R(12, 30)); m.prog = Math.floor(c.stamMax); m.text = 'Aumente a resistência máxima para ' + m.target + ' (esteira)'; m.reward = Math.round((m.target - m.prog) * 9 * sc); }
  else if (kind === 'earn') { m.target = Math.round((300 + R(0, 300)) * sc / 10) * 10; m.text = 'Ganhe $ ' + m.target + ' em torneios'; m.reward = Math.round(m.target * .5); }
  return m;
}

window.Extras = { trainerPool, TIERS, mission, mulberry };
})();
