/* extras.js — treinadores (centro de treinadores de cada academia) e missões */
(function () {
'use strict';
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const FIRST = ['Bruno','Carla','Diego','Elisa','Fábio','Gabi','Hugo','Ivana','Jonas','Kátia','Léo','Marta','Nando','Olga','Paulo','Quézia','Rafa','Sônia','Téo','Vera','Aldo','Bia','Caio','Dani','Edu','Flávia','Gil','Helena','Igor','Jade','Kleber','Lúcia','Murilo','Nair','Otávio','Pâmela','Renan','Sílvia','Tadeu','Ursula'];
const LAST = ['Pesado','Forte','Ferro','Rocha','Titã','Aço','Trovão','Granito','Lobo','Falcão','Tigre','Urso','Raio','Brasa','Gelo','Vulcão','Estrela','Bloco','Muralha','Dínamo','Colosso','Furacão','Cobra','Leão','Âncora','Martelo','Pistão','Turbina','Cometa','Bastião'];
const TITLES = ['Coach', 'Mestre', 'Treinador', 'Sensei', 'Prof.', 'Capitão'];
const FOCI = [
  ['peito'], ['costas'], ['ombros'], ['biceps'], ['triceps'], ['antebraco'], ['abdomen'], ['quadriceps'], ['posterior'], ['panturrilha'],
  ['peito', 'triceps'], ['costas', 'biceps'], ['quadriceps', 'posterior'], ['ombros', 'trapezio'], ['abdomen', 'obliquos'], ['peito', 'ombros'], ['costas', 'lombar'],
  ['tendoes'], ['articulacoes'], ['tendoes', 'articulacoes'], ['lombar', 'posterior'], ['porte'], ['trapezio'], ['obliquos'], ['lombar']
];
const PER = 12;
/* 12 candidatos por academia, diferentes em cada uma (semente = índice do mapa) */
function trainerPool(mapIdx) {
  const r = mulberry(1337 + mapIdx * 91), out = [], used = new Set();
  for (let i = 0; i < PER; i++) {
    let f, tries = 0; do { f = FOCI[(r() * FOCI.length) | 0]; } while (used.has(f.join()) && ++tries < 40);
    used.add(f.join());
    const g = mapIdx * PER + i, solo = f.length === 1;
    const boost = +((solo ? 1.45 : 1.25) + mapIdx * .07 + r() * .3).toFixed(2);
    const price = Math.round((400 + mapIdx * mapIdx * 260 + mapIdx * 900) * Math.pow(boost, 2.6) * (solo ? 1 : 1.2) / 50) * 50;
    out.push({ id: 'm' + mapIdx + 't' + i, name: TITLES[(r() * TITLES.length) | 0] + ' ' + FIRST[(g * 3 + mapIdx) % FIRST.length] + ' ' + LAST[(g * 7 + 3) % LAST.length], keys: f, boost, price, skin: (r() * 8) | 0, shorts: (r() * 8) | 0, hair: (r() * 6) | 0 });
  }
  return out.sort((a, b) => a.price - b.price);
}

/* desbloqueios por missões concluídas */
const TIERS = [
  { n: 3, key: 'trapezio', txt: 'Trapézio + treino "Encolhimento"' },
  { n: 6, key: 'obliquos', txt: 'Oblíquos + treino "Flexão lateral"' },
  { n: 9, key: 'lombar', txt: 'Lombar + treino "Bom dia"' },
  { n: 12, key: 'porte', txt: 'Crescimento: a "Suspensão" aumenta o tamanho do personagem' },
  { n: 15, key: 'pescoco', txt: 'Pescoço + treino "Cinta de pescoço"' },
  { n: 18, key: 'gluteos', txt: 'Glúteos + treino "Elevação pélvica"' },
  { n: 21, key: 'adutores', txt: 'Adutores + treino "Cadeira adutora"' },
  { n: 24, key: 'serratil', txt: 'Serrátil + treino "Pullover"' },
  { n: 27, key: 'ombrosPost', txt: 'Ombro posterior + treino "Voador inverso"' }
];

/* 16 missões fixas por academia (o jogador sorteia 5 delas) */
const MN = { peito: 'Peito', costas: 'Costas', ombros: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps', antebraco: 'Antebraço', abdomen: 'Abdômen', quadriceps: 'Quadríceps', posterior: 'Posterior', panturrilha: 'Panturrilha' };
const CORE = Object.keys(MN);
function missionPool(idx) {
  const r = mulberry(555 + idx * 131), R = (a, b) => Math.floor(a + r() * (b - a + 1)), K = () => CORE[(r() * CORE.length) | 0];
  const base = 160 * Math.pow(1 + idx, 1.7), out = [];
  const push = (m, w) => { m.id = 'm' + idx + 'q' + out.length; m.reward = Math.round(base * w * (.9 + r() * .3) / 10) * 10; out.push(m); };
  const lv0 = Math.min(90, 3 + idx * 9);
  for (let i = 0; i < 3; i++) { const n = R(25, 50) + idx * 8 + i * 25; push({ kind: 'reps', target: n, text: 'Faça ' + n + ' repetições em qualquer treino' }, n / 40); }
  for (let i = 0; i < 4; i++) { const k = K(), n = R(15, 30) + idx * 4; push({ kind: 'repsK', key: k, target: n, text: 'Faça ' + n + ' repetições de ' + MN[k] }, n / 28); }
  for (let i = 0; i < 3; i++) { const k = K(), L = Math.min(100, lv0 + R(2, 6) + i * 3); push({ kind: 'lvl', key: k, target: L, text: 'Chegue ao nível ' + L + ' em ' + MN[k] }, 1.2 + i * .5); }
  push({ kind: 'combo2', target: 3, text: 'Alcance o combo ×2 em 3 séries' }, 1);
  push({ kind: 'combo2', target: 6, text: 'Alcance o combo ×2 em 6 séries' }, 1.8);
  push({ kind: 'combo3', target: 2, text: 'Alcance o combo ×3 em 2 séries' }, 2.2);
  push({ kind: 'tour', target: 1, text: 'Participe de um torneio da academia' }, 1.4);
  push({ kind: 'podium', target: 1, text: 'Fique no pódio (top 4) de um torneio' }, 3.5);
  const e = Math.round(500 * Math.pow(1 + idx, 1.6) / 10) * 10; push({ kind: 'earn', target: e, text: 'Ganhe $ ' + e + ' em torneios' }, 2);
  push({ kind: 'stam', target: 130 + idx * 60, text: 'Aumente a resistência máxima para ' + (130 + idx * 60) }, 1.6);
  return out;
}

window.Extras = { trainerPool, TIERS, missionPool, mulberry };
})();
