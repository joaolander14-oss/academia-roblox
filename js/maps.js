/* maps.js — as 5 academias (bairros): estilo, equipamentos, loja, campeonato e média necessária */
(function () {
'use strict';
const sec = (a, b, c, d, e, f) => [a, b, c, d, f];  // [nome, sub, cor1, cor2, cor hex do piso]


const hx = n => '#' + ('000000' + n.toString(16)).slice(-6);
/* gera o tema completo (mundo + sala + paleta) de uma academia a partir de poucas cores */
function mkTheme(o) {
  const A = o.c1, B = o.c2, C = o.c3, ha = hx(A), hb = hx(B), hc = hx(C), dk = hx(o.dark);
  const world = {
    sky: o.sky, fog: o.fog, grass: o.grass, asphalt: o.asphalt, trim: A,
    gymOuter: o.outer, gymRoof: o.roof, gymIn: [o.inWall, ha, hb],
    gymSign: [o.name.toUpperCase(), o.slogan, ha, dk, hc],
    shopOuter: o.outer, shopIn: [o.inWall, hb, ha], shopRoof: o.roof, shopCounter: [A, B], shopTrim: B,
    shopSign: [o.shop[0], o.shop[1], hb, dk, '#fff'],
    plaza: o.plaza, arenaSign: [o.arena[0], o.arena[1], ha, dk, hc], deskSign: ['INSCRIÇÕES', o.arena[2] || 'abertas por tempo limitado', ha, dk, '#fff'], deskColor: A,
    houses: o.houses, roofs: o.roofs, tree: o.tree, busName: 'PONTO DE ÔNIBUS'
  };
  const room = {
    floor: o.floor, wood: o.wood, ceil: o.ceil, divider: A,
    posters: { title: [o.name.toUpperCase(), o.slogan, ha, dk], p: o.posters.map((p, i) => [p[0], p[1], [ha, hb, hc][i % 3], dk]) },
    sectors: o.sectors.map((s, i) => [s[0], s[1], [ha, hb, hc][i], dk, [A, B, C][i]])
  };
  return { world, room, pal: o.pal };
}
const F4 = ['encolhimento', 'bomdia', 'obliquo', 'suspensao'];

const MAPS = [
  {
    id: 'bairro', name: 'GYM do Bairro', sub: 'A academia de sempre', need: 0, icon: '🏠',
    world: {},
    room: {},
    pal: { FRAME: 0x2c3038, CHROME: 0xc9d0d8, PAD: 0x17181b, RED: 0xd23b32, BLUE: 0x2b6be0, YEL: 0xf2c230, GREEN: 0x2fae55 },
    eq: { xp: 1, cap: 1 },
    equip: { F: F4, L: ['supino', 'agacho', 'terra', 'rosca'], B: ['desenv', 'punho', 'triceps', 'puxada', 'barrafixa', 'alonga', 'alonga'], M: ['panturrilha', 'abdominal'], R: ['esteira1', 'esteira2', 'esteira3', 'esteira4'] },
    shop: ['agua', 'energetico', 'pre', 'whey', 'creatina', 'colageno', 'combo'],
    arena: { type: 'lift', name: 'Torneio do Bloco', every: 3, pool: ['supino', 'agacho', 'terra', 'rosca', 'desenv', 'puxada', 'triceps', 'punho', 'panturrilha'], prize: 1,
      desc: 'Leilão de pesos: dê um lance, os 4 maiores sobem ao palco e quem levantar mais vence.' }
  },
  {
    id: 'protein', name: 'GYM Protein', sub: 'Moderna, limpa e cheia de suplementos', need: 5, icon: '🥤',
    world: {
      sky: 0xbfe8ff, fog: 0xdaf3ff, grass: ['#7ccf6a', '#8ad978', '#6dbd5c'], asphalt: '#464a52', trim: 0x1f8f55,
      gymOuter: 0xf0f4f0, gymRoof: 0x1f5f3f, gymIn: ['#f4faf5', '#1f8f55', '#b6ff3c'],
      gymSign: ['GYM PROTEIN', 'nutrição · força · resultado', '#1f8f55', '#0d4a2c', '#e9ff9a'],
      shopOuter: 0xdff7e4, shopIn: ['#f4fff6', '#2fae55', '#ffffff'], shopRoof: 0x1f8f55, shopCounter: [0x2fae55, 0xf4fff6], shopTrim: 0x1f8f55,
      shopSign: ['PROTEIN STORE', 'shakes, barras e suplementos', '#2fae55', '#176a32', '#fff'],
      plaza: '#4a7a5a', arenaSign: ['CONCURSO FÍSICO', 'o corpo mais bem construído vence', '#1f8f55', '#0d4a2c', '#e9ff9a'],
      deskSign: ['INSCRIÇÕES', 'pose, flexione, ganhe', '#1f8f55', '#0d4a2c', '#fff'], deskColor: 0x1f8f55,
      houses: [0xeaf7ec, 0xd3f0dc, 0xf6fbe6, 0xe0f4f7, 0xfef6e0, 0xe9e6f7, 0xf7e6ea, 0xdfe8e1], roofs: [0x1f8f55, 0x2fae55, 0x176a32, 0x3b4a6b, 0x4d6b3b],
      tree: [0x2fae55, 0x6bd16a], busName: 'PONTO DE ÔNIBUS'
    },
    room: {
      floor: ['#d8dde2', '#cfd5db'], wood: ['#d9c7a3', '#e3d2b0', '#cdb98f'], ceil: 0xf4fff6, divider: 0x1f8f55,
      posters: { title: ['PROTEIN GYM', 'shake, treino e repete', '#1f8f55', '#0d4a2c'], p: [['WHEY', 'é meta, é rotina', '#2fae55', '#176a32'], ['100g', 'de proteína por dia', '#15c39a', '#0b7a60'], ['BULK', 'ou cut? decida.', '#7ddc6b', '#3f8f3a'], ['SEM DESCULPAS', 'só mais uma série', '#1f8f55', '#0d4a2c'], ['FOCO', 'mente e músculo', '#b6ff3c', '#6b9a10']] },
      sectors: [['SETOR WHEY', 'PESOS LIVRES', '#1f8f55', '#0d4a2c', 0x1f8f55], ['SETOR CREATINA', 'MÁQUINAS', '#15c39a', '#0b7a60', 0x15c39a], ['SETOR BCAA', 'CARDIO E RECUPERAÇÃO', '#7ddc6b', '#3f8f3a', 0x7ddc6b]]
    },
    pal: { FRAME: 0xe8ecef, CHROME: 0xdfe6ec, PAD: 0x1f7a4a, RED: 0x7ddc6b, BLUE: 0x15c39a, YEL: 0xb6ff3c, GREEN: 0x2fae55 },
    eq: { xp: 1.25, cap: 1.2 },
    equip: { F: F4, L: ['supinoInc', 'agachoSmith', 'terra', 'roscaScott'], B: ['desenvArn', 'punho', 'triceps', 'remada', 'barrafixa', 'alonga', 'alonga'], M: ['panturrilha', 'abdominal'], R: ['esteira1', 'esteira2', 'alonga', 'alonga'] },
    shop: ['agua', 'barra', 'shake', 'whey', 'creatina', 'colageno', 'suplres'],
    arena: { type: 'physique', name: 'Concurso Físico', every: 3.5, prize: 1.3,
      desc: 'Concurso de fisiculturismo: sem lances. Os jurados avaliam o seu físico (músculos, simetria, tendões) contra os rivais.' }
  },
  {
    id: 'ferro', name: 'Iron Dungeon', sub: 'Masmorra de ferro bruto', need: 12, icon: '⛓️',
    world: {
      sky: 0x6e7a8c, fog: 0x8a93a3, grass: ['#4a6b3a', '#55793f', '#3e5c31'], asphalt: '#2e2f33', trim: 0xb3261e,
      gymOuter: 0x7a5446, gymRoof: 0x2a2024, gymIn: ['#6b4a3c', '#2a2a2e', '#c4382b'],
      gymSign: ['IRON DUNGEON', 'só os fortes sobrevivem', '#b3261e', '#4a0f0c', '#ffd23c'],
      shopOuter: 0x5a4a44, shopIn: ['#8a6a58', '#3a2a22', '#e0a030'], shopRoof: 0x2a2024, shopCounter: [0x6b2a1a, 0xe0a030], shopTrim: 0xe0a030,
      shopSign: ['FORJA DO FERRO', 'luvas, café forte e bandagens', '#b3561e', '#5a240a', '#ffe0a0'],
      plaza: '#3a3236', arenaSign: ['COPA DO FERRO', 'peso bruto, sem choro', '#b3261e', '#4a0f0c', '#ffd23c'],
      deskSign: ['INSCRIÇÕES', 'só pesos pesados', '#b3261e', '#4a0f0c', '#fff'], deskColor: 0x7a1f1f,
      houses: [0x8a6a58, 0x6e5a52, 0x7a6a62, 0x5c4a44, 0x8a7a6a, 0x6a5a5a, 0x7a5a4a, 0x5a5a60], roofs: [0x2a2024, 0x3a2a22, 0x4a2a2a, 0x2a2a30, 0x3a3030],
      tree: [0x2f6a3a, 0x3f7f4a], busName: 'PONTO DE ÔNIBUS'
    },
    room: {
      floor: ['#2c2c30', '#262629'], wood: ['#4a3323', '#563a28', '#3f2b1d'], ceil: 0x4a4a52, divider: 0x7a1f1f,
      posters: { title: ['IRON DUNGEON', 'sem espelho, sem dó', '#b3261e', '#4a0f0c'], p: [['SEM DÓ', 'a barra não perdoa', '#7a1f1f', '#2a0a0a'], ['FERRO', 'é o único remédio', '#3a3a40', '#16161a'], ['PESADO', 'ou vai pra casa', '#b3561e', '#5a240a'], ['LEG DAY', 'todo dia é dia de perna', '#7a1f1f', '#2a0a0a'], ['MAIS UM!', 'quando doer, comece', '#e0a030', '#7a5210']] },
      sectors: [['SALÃO DO FERRO', 'PESOS LIVRES', '#b3261e', '#4a0f0c', 0xb3261e], ['A FORJA', 'MÁQUINAS', '#7a5a3a', '#3a2a1a', 0xe0a030], ['O POÇO', 'CARDIO E RECUPERAÇÃO', '#3a3a40', '#16161a', 0x6a6a74]]
    },
    pal: { FRAME: 0x1a1a1d, CHROME: 0x9aa0a8, PAD: 0x2a0f0f, RED: 0xb3261e, BLUE: 0x7a1f1f, YEL: 0xe0a030, GREEN: 0x6b3b1f },
    eq: { xp: 1.5, cap: 1.45 },
    equip: { F: F4, L: ['supino', 'agachoSmith', 'terraSumo', 'rosca'], B: ['desenv', 'punho', 'triceps', 'remada', 'barrafixa', 'puxada', 'desenvArn'], M: ['panturrilha', 'abdominal'], R: ['esteira1', 'alonga', null, null] },
    shop: ['agua', 'cafe', 'pre', 'luva', 'bandagem', 'creatina', 'combo'],
    arena: { type: 'lift', name: 'Copa do Ferro', every: 4, pool: ['supino', 'agachoSmith', 'terraSumo', 'rosca', 'remada'], prize: 1.8,
      desc: 'Leilão de pesos pesados: só levantamentos básicos e a premiação é bem maior.' }
  },
  {
    id: 'aqua', name: 'Aqua Fit Club', sub: 'Cardio, sol e fôlego de sobra', need: 20, icon: '🏖️',
    world: {
      sky: 0x7fd8ff, fog: 0xcdf0ff, grass: ['#e8d9a0', '#f0e2ac', '#ddca8c'], asphalt: '#4a5058', trim: 0x1790b8,
      gymOuter: 0xe9f6fb, gymRoof: 0x1790b8, gymIn: ['#eaf9ff', '#1fb4e0', '#ffe066'],
      gymSign: ['AQUA FIT CLUB', 'cardio · energia · fôlego', '#1fb4e0', '#0a5a8a', '#fff6b0'],
      shopOuter: 0xbfeaf5, shopIn: ['#f2fcff', '#1fb4e0', '#ffffff'], shopRoof: 0x1790b8, shopCounter: [0x1fb4e0, 0xf2fcff], shopTrim: 0x1790b8,
      shopSign: ['MERCADO FIT', 'águas, cafés e banho de gelo', '#1fb4e0', '#0a5a8a', '#fff'],
      plaza: '#d9c48a', arenaSign: ['MARATONA AQUA', 'quem corre mais rápido?', '#1fb4e0', '#0a5a8a', '#fff6b0'],
      deskSign: ['INSCRIÇÕES', 'largada na esteira', '#1fb4e0', '#0a5a8a', '#fff'], deskColor: 0x1790b8,
      houses: [0xfff1c9, 0xffd9b8, 0xc9f0ff, 0xd9ffe6, 0xffe0f0, 0xfff9c4, 0xe0f7fa, 0xffe5b4], roofs: [0x1790b8, 0xff7a59, 0x2ec4b6, 0xffb703, 0x219ebc],
      tree: [0x2f9a45, 0x58c25a], busName: 'PONTO DE ÔNIBUS'
    },
    room: {
      floor: ['#bfe6f2', '#b2dcea'], wood: ['#e8d3a3', '#f0dfb6', '#dcc48f'], ceil: 0xf2fbff, divider: 0x1fb4e0,
      posters: { title: ['AQUA FIT', 'respire fundo, corra longe', '#1fb4e0', '#0a5a8a'], p: [['CARDIO', 'o coração agradece', '#ff6b6b', '#a02a2a'], ['SUOR', 'é gordura chorando', '#2bc4ff', '#0a6a9a'], ['FÔLEGO', 'treine até faltar ar', '#2ee6a8', '#0a8a64'], ['KM', 'mais um quilômetro', '#ffe066', '#a08a10'], ['HIDRATE', 'beba água!', '#1fb4e0', '#0a5a8a']] },
      sectors: [['ÁREA SOL', 'PESOS LIVRES', '#ffb703', '#a06a00', 0xffb703], ['ÁREA MAR', 'MÁQUINAS', '#1fb4e0', '#0a5a8a', 0x1fb4e0], ['ÁREA CORAIS', 'CARDIO E RECUPERAÇÃO', '#2ee6a8', '#0a8a64', 0x2ee6a8]]
    },
    pal: { FRAME: 0x1f6f95, CHROME: 0xe6f6ff, PAD: 0x0b3c52, RED: 0xff6b6b, BLUE: 0x2bc4ff, YEL: 0xffe066, GREEN: 0x2ee6a8 },
    eq: { xp: 1.35, cap: 1.3 },
    equip: { F: F4, L: ['supinoInc', null, 'terra', 'roscaScott'], B: ['desenv', 'alonga', 'triceps', 'alonga', 'barrafixa', 'alonga', 'punho'], M: ['panturrilha', 'abdominal'], R: ['esteira1', 'esteira2', 'esteira3', 'esteira4'] },
    shop: ['agua', 'energetico', 'cafe', 'gelo', 'ginseng', 'pre', 'colageno'],
    arena: { type: 'speed', name: 'Maratona Aqua', every: 4, pool: ['esteira1'], prize: 1.4,
      desc: 'Corrida na esteira: dê um lance de velocidade (km/h). Quem prometer e aguentar a maior velocidade vence.' }
  },
  {
    id: 'olimpo', name: 'Olympus Elite', sub: 'A academia dos campeões', need: 30, icon: '🏛️',
    world: {
      sky: 0xffe3b0, fog: 0xffeccc, grass: ['#7fbf5f', '#8ccb6a', '#70ad52'], asphalt: '#3a3a40', trim: 0xd4af37,
      gymOuter: 0xf4efe1, gymRoof: 0xd4af37, gymIn: ['#fbf6e8', '#d4af37', '#8e1b2e'],
      gymSign: ['OLYMPUS ELITE', 'a academia dos campeões', '#8e6b0f', '#3a2c05', '#fff2b0'],
      shopOuter: 0xf4efe1, shopIn: ['#fffaf0', '#d4af37', '#8e1b2e'], shopRoof: 0xd4af37, shopCounter: [0x8e1b2e, 0xfff2b0], shopTrim: 0xd4af37,
      shopSign: ['EMPÓRIO DOS DEUSES', 'o melhor do melhor', '#8e1b2e', '#3a0a14', '#ffe08a'],
      plaza: '#cbb98a', arenaSign: ['OLIMPÍADAS DO BLOCO', 'calistenia: quantas repetições?', '#8e6b0f', '#3a2c05', '#fff2b0'],
      deskSign: ['INSCRIÇÕES', 'repetições valem ouro', '#8e1b2e', '#3a0a14', '#ffe08a'], deskColor: 0x8e1b2e,
      houses: [0xf4efe1, 0xece3cf, 0xf7e9c7, 0xe8e0d0, 0xfff5dc, 0xefe6d3, 0xf2e2c0, 0xe6dccb], roofs: [0xd4af37, 0x8e1b2e, 0xb8962e, 0x3a2c05, 0xa07a20],
      tree: [0x3a8a3a, 0x58aa4a], busName: 'PONTO DE ÔNIBUS'
    },
    room: {
      floor: ['#efe9dc', '#e4dccb'], wood: ['#8a6a3c', '#9a7846', '#7b5c33'], ceil: 0xfff8e1, divider: 0xd4af37,
      posters: { title: ['OLYMPUS', 'glória aos fortes', '#8e6b0f', '#3a2c05'], p: [['ARETÉ', 'excelência todo dia', '#8e1b2e', '#3a0a14'], ['OURO', 'só o primeiro lugar', '#d4af37', '#7a5f10'], ['TITÃ', 'seja lendário', '#2a3f8f', '#10183a'], ['HERÓI', 'nasce no treino', '#8e1b2e', '#3a0a14'], ['GLÓRIA', 'mais uma repetição', '#d4af37', '#7a5f10']] },
      sectors: [['ATENA', 'PESOS LIVRES', '#2a3f8f', '#10183a', 0x2a3f8f], ['ZEUS', 'MÁQUINAS', '#d4af37', '#7a5f10', 0xd4af37], ['HERMES', 'CARDIO E RECUPERAÇÃO', '#8e1b2e', '#3a0a14', 0x8e1b2e]]
    },
    pal: { FRAME: 0xd4af37, CHROME: 0xfff5cc, PAD: 0x1b1b2f, RED: 0x8e1b2e, BLUE: 0x2a3f8f, YEL: 0xffd23c, GREEN: 0x1f8f6b },
    eq: { xp: 1.8, cap: 1.7 },
    equip: { F: F4, L: ['supinoInc', 'agachoSmith', 'terraSumo', 'roscaScott'], B: ['desenvArn', 'punho', 'triceps', 'remada', 'barrafixa', 'alonga', 'barrafixa'], M: ['panturrilha', 'abdominal'], R: ['esteira1', 'esteira2', 'esteira3', 'esteira4'] },
    shop: ['energetico', 'shake', 'luva', 'bandagem', 'suplres', 'gelo', 'combo'],
    arena: { type: 'reps', name: 'Olimpíadas do Bloco', every: 5, pool: ['barrafixa', 'abdominal'], prize: 2.4,
      desc: 'Calistenia: dê um lance de repetições na barra fixa ou no abdominal. Quem completar mais repetições vence.' }
  }
  ,
  Object.assign({
    id: 'neon', name: 'Neon Cyber Gym', sub: 'Luzes neon e treino noturno', need: 42, icon: '🌃',
    eq: { xp: 2.2, cap: 2.1 },
    equip: { F: F4, L: ['supinoInc', 'agachoSmith', 'terraSumo', 'roscaScott'], B: ['desenvArn', 'punho', 'triceps', 'remada', 'barrafixa', 'puxada', 'alonga'], M: ['panturrilha', 'abdominal'], R: ['esteira1', 'esteira2', 'esteira3', 'esteira4'] },
    shop: ['energetico', 'pre', 'cafe', 'ginseng', 'suplres', 'combo', 'colageno'],
    arena: { type: 'speed', name: 'Cyber Sprint', pool: ['esteira1'], prize: 3.2, every: 5, desc: 'Corrida neon na esteira: dê um lance de velocidade. Quem aguentar a maior vence.' }
  }, mkTheme({
    name: 'Neon Cyber Gym', slogan: 'treine na luz do futuro', c1: 0xff2bd6, c2: 0x2bf5ff, c3: 0xffe14d, dark: 0x1a0a2e,
    sky: 0x14102e, fog: 0x2a1f55, grass: ['#2a1f55', '#33266a', '#221a47'], asphalt: '#15151f', outer: 0x24214a, roof: 0x0e0c22, inWall: '#221f4a', plaza: '#2a2550',
    shop: ['NEON MART', 'energia líquida 24h'], arena: ['CYBER SPRINT', 'a esteira mais rápida da cidade', 'largada a cada poucos minutos'],
    houses: [0x2d2a5a, 0x3a2f6a, 0x1f2a5a, 0x3a1f5a, 0x2a3a6a, 0x44286a, 0x1f3a5a, 0x35285a], roofs: [0xff2bd6, 0x2bf5ff, 0x8a2bff, 0xffe14d, 0x1a1a3a], tree: [0x2bf5ff, 0xff2bd6],
    floor: ['#1b1a2e', '#15142a'], wood: ['#2a2450', '#332b60', '#241f46'], ceil: 0x15122e,
    posters: [['NEON', 'brilhe no treino', ''], ['CYBER', 'corpo versão 2.0', ''], ['LUZ', 'ligue o modo foco', ''], ['BIT', 'um byte de força', ''], ['SYNC', 'mente e músculo', '']],
    sectors: [['SETOR PIXEL', 'PESOS LIVRES'], ['SETOR VOLT', 'MÁQUINAS'], ['SETOR WAVE', 'CARDIO E RECUPERAÇÃO']],
    pal: { FRAME: 0x2a2250, CHROME: 0xbff6ff, PAD: 0x120a2a, RED: 0xff2bd6, BLUE: 0x2bf5ff, YEL: 0xffe14d, GREEN: 0x8a2bff }
  })),
  Object.assign({
    id: 'zen', name: 'Dojo Zen', sub: 'Equilíbrio, foco e disciplina', need: 54, icon: '⛩️',
    eq: { xp: 2.5, cap: 2.4 },
    equip: { F: F4, L: ['supinoInc', 'agachoSmith', 'terraSumo', 'roscaScott'], B: ['desenvArn', 'punho', 'triceps', 'remada', 'barrafixa', 'alonga', 'barrafixa'], M: ['panturrilha', 'abdominal'], R: ['esteira1', 'alonga', 'esteira2', 'alonga'] },
    shop: ['agua', 'ginseng', 'bandagem', 'colageno', 'suplres', 'gelo', 'combo'],
    arena: { type: 'reps', name: 'Torneio Zen', pool: ['barrafixa', 'abdominal'], prize: 4, every: 6, desc: 'Resistência e foco: dê um lance de repetições na barra fixa ou no abdominal.' }
  }, mkTheme({
    name: 'Dojo Zen', slogan: 'corpo forte, mente calma', c1: 0xc2185b, c2: 0x2e2a2a, c3: 0xfff0f5, dark: 0x3a0a1f,
    sky: 0xffe0ec, fog: 0xfff0f5, grass: ['#9ad99a', '#a8e3a8', '#88c988'], asphalt: '#4a4048', outer: 0xf5e6d0, roof: 0x7a1f2b, inWall: '#f7ecd8', plaza: '#d9c7a8',
    shop: ['CHÁ DO MESTRE', 'ervas, chá e bandagens'], arena: ['TORNEIO ZEN', 'repetições com a mente em paz', 'respire e inscreva-se'],
    houses: [0xf5e6d0, 0xefd9bd, 0xf7ebe0, 0xe8d3b8, 0xfaf0e6, 0xeedfca, 0xf3e0d0, 0xe6d5c0], roofs: [0x7a1f2b, 0x2e2a2a, 0x9a2a3a, 0x4a3a3a, 0x6a2a2a], tree: [0xff9cc2, 0xffc0d8],
    floor: ['#d9c7a8', '#cfbb98'], wood: ['#c9a574', '#d6b583', '#b99660'], ceil: 0xfaf0e6,
    posters: [['ZEN', 'respire, treine, repete', ''], ['KI', 'a força vem de dentro', ''], ['MU', 'a mente vazia vence', ''], ['DOJO', 'honra no treino', ''], ['SAKURA', 'florescer devagar', '']],
    sectors: [['SALA DO TIGRE', 'PESOS LIVRES'], ['SALA DA GARÇA', 'MÁQUINAS'], ['JARDIM', 'CARDIO E RECUPERAÇÃO']],
    pal: { FRAME: 0x3a2a2a, CHROME: 0xe8dcd0, PAD: 0x5a1f2a, RED: 0xc2185b, BLUE: 0x2e2a2a, YEL: 0xf2c230, GREEN: 0x5a8a5a }
  })),
  Object.assign({
    id: 'vulcao', name: 'Vulcão Gym', sub: 'Treine onde o chão queima', need: 66, icon: '🌋',
    eq: { xp: 2.9, cap: 2.8 },
    equip: { F: F4, L: ['supino', 'agachoSmith', 'terraSumo', 'rosca'], B: ['desenv', 'punho', 'triceps', 'remada', 'barrafixa', 'puxada', 'desenvArn'], M: ['panturrilha', 'abdominal'], R: ['esteira1', 'esteira2', 'alonga', null] },
    shop: ['cafe', 'pre', 'luva', 'bandagem', 'creatina', 'shake', 'combo'],
    arena: { type: 'lift', name: 'Forja do Magma', pool: ['supino', 'agachoSmith', 'terraSumo', 'rosca', 'remada', 'desenv'], prize: 5.5, every: 6, desc: 'Peso pesado em meio à lava: dê um lance e cumpra. Premiação gigante.' }
  }, mkTheme({
    name: 'Vulcão Gym', slogan: 'o calor que forja campeões', c1: 0xff5a1a, c2: 0xffb300, c3: 0xffe08a, dark: 0x2a0c04,
    sky: 0x3a1208, fog: 0x5a2410, grass: ['#3a2a22', '#45322a', '#2e211b'], asphalt: '#1a1414', outer: 0x3a2620, roof: 0x1a0f0c, inWall: '#4a2a20', plaza: '#3a2620',
    shop: ['CINZAS & BRASAS', 'suplementos que queimam'], arena: ['FORJA DO MAGMA', 'quem aguenta o calor?', 'só pesos pesados'],
    houses: [0x4a3028, 0x3a2620, 0x5a3a30, 0x2a1c18, 0x4a2a20, 0x3a302a, 0x5a2a1a, 0x30221c], roofs: [0x1a0f0c, 0x5a1a0a, 0x2a1410, 0x3a1a0a, 0x4a2010], tree: [0x5a3a1a, 0x7a4a1a],
    floor: ['#2a1a14', '#22140f'], wood: ['#3a2418', '#472c1c', '#2e1c12'], ceil: 0x2a1410,
    posters: [['MAGMA', 'derreta os limites', ''], ['CINZA', 'só sobra quem treina', ''], ['FOGO', 'suor é combustível', ''], ['LAVA', 'não pare agora', ''], ['FORJA', 'moldado no calor', '']],
    sectors: [['CRATERA', 'PESOS LIVRES'], ['FORNALHA', 'MÁQUINAS'], ['FUMAÇA', 'CARDIO E RECUPERAÇÃO']],
    pal: { FRAME: 0x1a0f0c, CHROME: 0xc8b8a8, PAD: 0x3a1208, RED: 0xff5a1a, BLUE: 0xb3261e, YEL: 0xffb300, GREEN: 0x8a4a1a }
  })),
  Object.assign({
    id: 'gelo', name: 'Ártico Fit', sub: 'Frio extremo, músculos de aço', need: 78, icon: '❄️',
    eq: { xp: 3.3, cap: 3.2 },
    equip: { F: F4, L: ['supinoInc', 'agachoSmith', 'terraSumo', 'roscaScott'], B: ['desenvArn', 'punho', 'triceps', 'remada', 'barrafixa', 'alonga', 'alonga'], M: ['panturrilha', 'abdominal'], R: ['esteira1', 'esteira2', 'esteira3', 'esteira4'] },
    shop: ['gelo', 'shake', 'ginseng', 'suplres', 'colageno', 'bandagem', 'combo'],
    arena: { type: 'physique', name: 'Mister Ártico', prize: 7, every: 7, desc: 'Concurso de físico no gelo: os jurados avaliam músculos, simetria e tendões.' }
  }, mkTheme({
    name: 'Ártico Fit', slogan: 'o frio que endurece', c1: 0x39b7ff, c2: 0xffffff, c3: 0x8fe8ff, dark: 0x0a2a4a,
    sky: 0xcfeeff, fog: 0xeaf8ff, grass: ['#f2fbff', '#e6f6ff', '#dbeef8'], asphalt: '#6a7a88', outer: 0xe3f4ff, roof: 0x2a8fd0, inWall: '#eaf8ff', plaza: '#cfe6f2',
    shop: ['IGLU FIT', 'gelo, shakes e energia'], arena: ['MISTER ÁRTICO', 'o físico mais gelado vence', 'jurados exigentes'],
    houses: [0xe3f4ff, 0xd0e8f5, 0xf0fbff, 0xc9e0ee, 0xe0f0f8, 0xd8ecf7, 0xeaf6fb, 0xc5dbe8], roofs: [0x2a8fd0, 0x7fd0ff, 0x1a6aa0, 0xffffff, 0x4aa8e0], tree: [0x2f8a7a, 0x4fae9a],
    floor: ['#d8eaf4', '#cde2ee'], wood: ['#c5d8e4', '#d0e2ee', '#b8ccd9'], ceil: 0xf0fbff,
    posters: [['GELO', 'esfrie a cabeça', ''], ['POLO', 'norte da força', ''], ['NEVE', 'cada rep conta', ''], ['AURORA', 'brilhe no escuro', ''], ['CRISTAL', 'forte e puro', '']],
    sectors: [['GLACIAL', 'PESOS LIVRES'], ['TUNDRA', 'MÁQUINAS'], ['IGLU', 'CARDIO E RECUPERAÇÃO']],
    pal: { FRAME: 0x2a6a9a, CHROME: 0xf0fbff, PAD: 0x14405e, RED: 0x39b7ff, BLUE: 0x8fe8ff, YEL: 0xffffff, GREEN: 0x4aa8e0 }
  })),
  Object.assign({
    id: 'cosmos', name: 'Cosmos Arena', sub: 'Sem limites de peso. Sem limites.', need: 90, icon: '🌌', unl: true,
    eq: { xp: 4, cap: 4 },
    equip: { F: F4, L: ['supinoInc', 'agachoSmith', 'terraSumo', 'roscaScott'], B: ['desenvArn', 'punho', 'triceps', 'remada', 'barrafixa', 'puxada', 'desenv'], M: ['panturrilha', 'abdominal'], R: ['esteira1', 'esteira2', 'esteira3', 'esteira4'] },
    shop: ['energetico', 'shake', 'suplres', 'ginseng', 'bandagem', 'luva', 'combo'],
    arena: { type: 'mix', name: 'Desafio Cósmico', prize: 12, every: 8, desc: 'O torneio sorteia um treino do jogo. Sem lances: todos dão o máximo e quem fizer o maior número vence.' }
  }, mkTheme({
    name: 'Cosmos Arena', slogan: 'treine sem limites', c1: 0x8a5cff, c2: 0x45e0ff, c3: 0xffd23c, dark: 0x0a0820,
    sky: 0x070716, fog: 0x14123a, grass: ['#1b1740', '#221c52', '#17133a'], asphalt: '#0d0d1c', outer: 0x1a1740, roof: 0x0a0820, inWall: '#1c1848', plaza: '#1a1748',
    shop: ['EMPÓRIO GALÁCTICO', 'suplementos de outra dimensão'], arena: ['DESAFIO CÓSMICO', 'um treino sorteado, o maior vence', 'sem limite de peso'],
    houses: [0x2a2560, 0x1f1a4a, 0x35286a, 0x1a2a5a, 0x2a1f5a, 0x252068, 0x1f2f6a, 0x30206a], roofs: [0x8a5cff, 0x45e0ff, 0x0a0820, 0xffd23c, 0x5a3acf], tree: [0x45e0ff, 0x8a5cff],
    floor: ['#15123a', '#100e30'], wood: ['#241e58', '#2d2568', '#1c1748'], ceil: 0x0a0820,
    posters: [['ASTRO', 'mire nas estrelas', ''], ['NOVA', 'exploda de força', ''], ['ÓRBITA', 'gire em torno do treino', ''], ['ALÉM', 'ultrapasse o limite', ''], ['G∞', 'gravidade zero, peso infinito', '']],
    sectors: [['NEBULOSA', 'PESOS LIVRES'], ['GALÁXIA', 'MÁQUINAS'], ['ÓRBITA', 'CARDIO E RECUPERAÇÃO']],
    pal: { FRAME: 0x2a2060, CHROME: 0xc8d8ff, PAD: 0x0a0820, RED: 0x8a5cff, BLUE: 0x45e0ff, YEL: 0xffd23c, GREEN: 0xff5ac8 }
  }))

];

window.MAPS = MAPS;
})();
