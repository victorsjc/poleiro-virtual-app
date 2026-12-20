'use strict';
/* =====================================================================
   Mundo do sítio: dias, idade da galinha, estações, clima, plantas e
   defesas. Só funções e dados: o estado global `s` vem do game.js.
   ===================================================================== */

const SEASON_DAYS = 8;   // dias do sítio em cada estação (1 dia = 6 minutos)
const AWAY_TIME = 1;     // fração do tempo com o jogo fechado que conta para dias, idade e plantas (1 = o dia passa igual)

const SEASONS = [
  { id: 'primavera', name: 'Primavera', msg: 'Chegou a primavera! As plantas crescem mais rápido, o mato também, e as galinhas botam mais.' },
  { id: 'verao', name: 'Verão', msg: 'Chegou o verão! Sol forte: ela vai beber mais água. Procure uma sombra.' },
  { id: 'outono', name: 'Outono', msg: 'Chegou o outono! As folhas caem e o poleiro suja mais rápido.' },
  { id: 'inverno', name: 'Inverno', msg: 'Chegou o inverno! Friozinho: mais carinho, menos ovos e plantas dormindo.' }
];
const WX_NAME = { sun: 'Sol', cloud: 'Nublado', rain: 'Chuva' };
// duração de cada chuva, em segundos de jogo (1 dia = 360 s): no ritmo Dia real, 1 s = 4 min
// verão e inverno: alguns minutos (16 a 36 min); primavera: até 1 h 12; outono: algumas horas (2 a 4 h)
const RAIN_DUR = { verao: [4, 9], inverno: [4, 9], primavera: [8, 18], outono: [30, 60] };
// cada pintinho come e bebe esta fração do que a galinha consome
const CHICK_APPETITE = 0.25;
const raining = () => s.wx === 'rain';
// chance de [sol, nublado, chuva] em cada estação
const WX_ODDS = { primavera: [0.5, 0.2, 0.3], verao: [0.6, 0.1, 0.3], outono: [0.35, 0.25, 0.4], inverno: [0.45, 0.25, 0.3] };

// fases da vida da galinha (em dias do sítio)
const STAGES = [
  { id: 'jovem', name: 'Jovem', from: 0, msg: '' },
  { id: 'adulta', name: 'Adulta', from: 12, msg: 'deixou a adolescência para trás. Agora é uma galinha adulta e cheia de compromissos.' },
  { id: 'experiente', name: 'Experiente', from: 40, msg: 'já viu de tudo neste terreiro. Virou uma galinha experiente, daquelas que sabem onde o gavião se esconde.' },
  { id: 'idosa', name: 'Idosa', from: 90, msg: 'chegou à melhor idade. Tem muita história para contar e merece sombra e água fresca.' }
];

// dias de crescimento para cada fase da árvore (1 broto, 2 muda, 3 árvore jovem, 4 frondosa)
const TREE_AT = [0, 0, 2, 6, 12];
const TREE_NAME = ['Sem árvore', 'Broto', 'Muda', 'Árvore jovem', 'Árvore frondosa'];
const TREE_X = 264, TREE_Y = 198; // base da árvore no cenário (400 x 300)

/* ---------- estações, idade e clima ---------- */
function seasonFromDate(d) {
  // hemisfério sul: o jogo começa na estação em que o jogador está
  const dt = d || new Date();
  const v = (dt.getMonth() + 1) * 100 + dt.getDate();
  if (v >= 1221 || v <= 320) return 1;
  if (v <= 620) return 2;
  if (v <= 922) return 3;
  return 0;
}
const seasonIdx = (dn) => (s.s0 + Math.floor((dn === undefined ? s.dn : dn) / SEASON_DAYS)) % 4;
const seasonNow = () => SEASONS[seasonIdx()];
function stageIdx() {
  let k = 0;
  for (let i = 0; i < STAGES.length; i++) if (s.age >= STAGES[i].from) k = i;
  return k;
}
const stageNow = () => STAGES[stageIdx()];
const ageF = () => clamp(s.age / 120, 0, 1); // 0 = recém-chegada, 1 = bem idosa
const ageDays = () => Math.floor(s.age);

function rollWx(seasonId) {
  const o = WX_ODDS[seasonId], r = Math.random();
  return r < o[0] ? 'sun' : (r < o[0] + o[1] ? 'cloud' : 'rain');
}

const shaded = () => s.tree.st >= 2 || U('toldo');       // sombra e abrigo da chuva
const nightNow = () => phaseOf(s.clock) === 'night';

// multiplicadores de estação, clima, idade, plantas e melhorias
function worldMods() {
  const se = seasonNow().id, f = ageF();
  const m = { food: 1, water: 1, love: 1, clean: 1, lay: 1, grow: 1, weeds: 1, hawk: 1 };
  if (se === 'primavera') { m.lay *= 0.9; m.grow *= 1.5; m.weeds *= 1.4; }
  else if (se === 'verao') { m.water *= 1.2; m.weeds *= 1.1; if (s.wx === 'sun' && !shaded()) m.water *= 1.25; }
  else if (se === 'outono') { m.clean *= 1.25; m.grow *= 0.7; m.weeds *= 0.8; }
  else { m.grow *= 0.25; m.weeds *= 0.4; if (!U('palha')) { m.love *= 1.2; m.food *= 1.2; m.lay *= 1.15; } }
  if (s.wx === 'rain') { if (!U('calha')) m.clean *= 1.35; m.weeds *= 1.6; }
  else if (s.wx === 'cloud') m.grow *= 0.9;
  // o sustento é dividido: quanto mais pintinhos, mais rápido acabam a comida e a água
  const appetite = 1 + CHICK_APPETITE * s.chicks.length;
  m.food *= appetite;
  m.water *= appetite;
  // a idade passa devagar: bota mais devagar, pede mais carinho
  m.lay *= 1 + 0.4 * f;
  m.love *= 1 + 0.3 * f;
  // mato alto suja o poleiro e atrapalha a postura
  if (s.weeds >= 50) m.clean *= 1.2;
  if (s.weeds >= 80) m.lay *= 1.2;
  // dormir perto da árvore descansa
  if (nightNow() && s.tree.st >= 3) m.love *= 0.5;
  // melhorias
  if (U('bebedouro')) m.water *= 0.75;
  if (U('espelho')) m.love *= 0.8;
  if (U('piso')) m.clean *= 0.75;
  if (U('regador')) m.grow *= 1.3;
  if (U('trofeu')) { m.food *= 0.9; m.water *= 0.9; m.love *= 0.9; m.clean *= 0.9; }
  return m;
}

const hawkFreq = () => worldMods().hawk * (U('espantalho') ? 0.7 : 1);

// chance de o mergulho do gavião falhar
function hawkFail() {
  const tp = s.tree.st >= 4 ? 0.45 : (s.tree.st === 3 ? 0.2 : 0);
  return 1 - (1 - tp) * (1 - (U('rede') ? 0.6 : 0)) * (1 - 0.3 * ageF());
}
// chance de o lagarto desistir
function lizardFail() {
  return Math.min(0.92, 1 - (U('gravetos') ? 0.7 : 1) * (U('cerca2') ? 0.6 : 1) * (U('portao') ? 0.4 : 1));
}

// onde a família se abriga (chuva ou sol forte) e onde a galinha descansa
function refugeSpot() {
  if (nightNow()) return null;
  const bad = s.wx === 'sun' && seasonNow().id === 'verao';   // na chuva todos vão para dentro do poleiro
  if (!bad) return null;
  if (s.tree.st >= 2) return { x0: 58, x1: 74, y0: 76, y1: 84 };
  if (U('toldo')) return { x0: 42, x1: 62, y0: 77, y1: 83 };
  return null;
}
const restsInTree = () => nightNow() && s.tree.st >= 3 && !s.inside && !s.chicks.length && s.inc === null;

/* ---------- chuva em episódios ---------- */
function rainStep(dt, away) {
  if (s.rainLeft > 0) {
    s.rainLeft -= dt;
    if (s.rainLeft <= 0 || away) endRain(away);
  } else if (s.rainAt !== null) {
    if (away) s.rainAt = null;                 // a chuva passou enquanto você estava fora
    else if (s.clock >= s.rainAt) startRain();
  }
}
function startRain() {
  s.rainAt = null;
  s.rainLeft = s.rainDur || 6;
  s.wx = 'rain';
  if (typeof rainCover === 'function') rainCover(true);
  toast(s.chicks.length ? 'Começou a chover! A galinha levou os pintinhos para dentro do poleiro.' : 'Começou a chover! Todo mundo se abrigou no poleiro.', 4000);
}
function endRain(quiet) {
  s.rainLeft = 0;
  s.wx = s.wxd || 'cloud';
  if (typeof rainCover === 'function') rainCover(false);
  if (!quiet) toast('A chuva passou! O terreiro está lavado e todos voltaram para fora.', 3500);
}

/* ---------- passagem do tempo ---------- */
function worldTick(dt, away, wm) {
  const d = dt * (away ? AWAY_TIME : 1);
  const T = s.tree;
  if (T.st > 0) {
    T.w = clamp(T.w - d * 100 / (DAY_LEN * 1.2) * (seasonNow().id === 'verao' ? 1.3 : 1));
    if (s.wx === 'rain') T.w = clamp(T.w + d * 100 / 20);
    if (T.w > 0) T.g += d / DAY_LEN * wm.grow;
    const prev = T.st;
    while (T.st < 4 && T.g >= TREE_AT[T.st + 1]) T.st++;
    if (T.st !== prev && !away) toast(`A planta virou: ${TREE_NAME[T.st]}!`, 3500);
    if (T.st !== prev && T.st === 2) toast('Já dá sombra! Os pintinhos agora têm onde se abrigar do sol forte.', 4500);
    if (T.st !== prev && T.st === 3) toast('Agora ela é uma árvore: protege dos gaviões e é um bom lugar de descansar à noite.', 4500);
  }
  s.weeds = clamp(s.weeds + d * 100 / (DAY_LEN * 3) * wm.weeds);
  if (s.wx === 'rain' && U('calha')) s.stats.water = clamp(s.stats.water + d * 2.5);
}

// um novo dia no sítio
function worldNewDay(live) {
  const si = seasonIdx();
  if (si !== s.se) {
    s.se = si;
    if (!s.ss.includes(si)) s.ss.push(si);
    if (live) toast(SEASONS[si].msg, 5000);
  }
  const gi = stageIdx();
  if (gi !== s.stg) {
    s.stg = gi;
    if (gi > 0 && live) toast(`${s.name} ${STAGES[gi].msg}`, 5000);
  }
  // clima do dia: sol ou nublado; a chuva vem em um episódio curto, em hora sorteada
  const w = s.wxNext || rollWx(SEASONS[si].id);
  s.wxd = w === 'sun' ? 'sun' : 'cloud';
  s.rainAt = null;
  if (w === 'rain') {
    const c = Math.min(s.clock, 340);
    s.rainAt = rnd(c + 5, 355);
    const r = RAIN_DUR[SEASONS[si].id];
    s.rainDur = rnd(r[0], r[1]);
  }
  if (!s.rainLeft) s.wx = s.wxd;
  s.wxNext = rollWx(SEASONS[seasonIdx(s.dn + 1)].id);

  const T = s.tree;
  if (T.st === 0 && s.dn >= 2) {
    T.st = 1; T.g = 0; T.w = 70;
    if (live) toast('Uma sementinha brotou perto da cerca! Regue-a para ela virar uma árvore.', 5000);
  } else if (T.st > 0) {
    if (T.w <= 0) {
      T.g = Math.max(TREE_AT[T.st], T.g - 0.4);
      if (live) toast('A planta está murchando de sede! Regue-a.', 3500);
    }
    if (T.st >= 3 && (SEASONS[si].id === 'verao' || SEASONS[si].id === 'outono') && T.fruit < 3) {
      T.fruit++;
      if (live) toast('A árvore deu frutas! Colhê-las rende moedinhas e uma merenda.', 3500);
    }
  }
}

/* ---------- ações no jardim ---------- */
function waterTree() {
  const T = s.tree, now = Date.now();
  if (!T.st || (cool.wt && now < cool.wt)) return;
  if (T.w >= 90) { say('A plantinha já está encharcada!'); return; }
  cool.wt = now + 900;
  T.w = clamp(T.w + 60);
  s.dc.tw++;
  toast('Você regou a planta. Ela agradece com um balançar de folhas.', 2500);
  buzz(); render(); save();
}

function weedOut() {
  const now = Date.now();
  if (cool.wd && now < cool.wd) return;
  if (s.weeds < 8) { say('Nem tem mato para capinar!'); return; }
  cool.wd = now + 900;
  s.weeds = Math.max(0, s.weeds - 45);
  s.weeded++;
  s.dc.weed++;
  if (Math.random() < 0.3) gain(1, 'achou uma moedinha no meio do mato!', true);
  else toast('Mato fora! O terreiro agradece.', 2200);
  buzz(); render(); save();
}

function harvest() {
  const T = s.tree, n = T.fruit;
  if (!n) return;
  T.fruit = 0; T.h += n;
  s.dc.fruit += n;
  s.stats.food = clamp(s.stats.food + 8 * n);
  gain(3 * n, `colheu ${n} ${n === 1 ? 'fruta' : 'frutas'}. Merenda e renda extra!`);
  buzz(); render(); save();
}

/* ---------- desenhos do cenário ---------- */
const GRASS = { primavera: '#5FA84A', verao: '#4C8E3A', outono: '#A58A3A', inverno: '#8C8A5A' };

function treeSvg() {
  const T = s.tree, st = T.st, se = seasonNow().id;
  if (!st) return '';
  const C = { primavera: ['#8FCB6B', '#76B455'], verao: ['#4C9A48', '#3C8039'], outono: ['#E08A2E', '#C56F1E'], inverno: ['#B9C4AA', '#A0AD93'] }[se];
  const bx = TREE_X, by = TREE_Y, trunk = '#7A4A22';
  const circ = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  let g = '', fr = [], bl = [];
  if (st === 1) {
    return `<g class="tree"><path d="M${bx} ${by}v-12" stroke="#6B8E3F" stroke-width="3" stroke-linecap="round"/><ellipse cx="${bx - 6}" cy="${by - 13}" rx="7" ry="4" fill="${C[0]}" transform="rotate(-25 ${bx - 6} ${by - 13})"/><ellipse cx="${bx + 6}" cy="${by - 14}" rx="7" ry="4" fill="${C[1]}" transform="rotate(25 ${bx + 6} ${by - 14})"/></g>`;
  }
  if (st === 2) {
    g = `<path d="M${bx} ${by}v-34" stroke="${trunk}" stroke-width="5" stroke-linecap="round"/><g class="sway">${circ(bx, by - 44, 15, C[1])}${circ(bx - 10, by - 36, 11, C[0])}${circ(bx + 10, by - 37, 11, C[0])}</g>`;
    bl = [[bx - 6, by - 46], [bx + 8, by - 40]];
  } else if (st === 3) {
    g = `<path d="M${bx} ${by}v-62" stroke="${trunk}" stroke-width="9" stroke-linecap="round"/><path d="M${bx} ${by - 40}l-14-14M${bx} ${by - 46}l14-16" stroke="${trunk}" stroke-width="4" stroke-linecap="round"/><g class="sway">${circ(bx, by - 84, 26, C[1])}${circ(bx - 21, by - 66, 20, C[0])}${circ(bx + 21, by - 66, 20, C[0])}${circ(bx, by - 62, 18, C[1])}</g>`;
    fr = [[bx - 10, by - 72], [bx + 14, by - 88], [bx + 24, by - 62]];
    bl = [[bx - 14, by - 88], [bx + 8, by - 96], [bx - 26, by - 62], [bx + 20, by - 74]];
  } else {
    g = `<path d="M${bx} ${by}v-92" stroke="${trunk}" stroke-width="14" stroke-linecap="round"/><path d="M${bx} ${by - 56}l-26-24M${bx} ${by - 66}l26-26M${bx} ${by - 80}l-12-18" stroke="${trunk}" stroke-width="6" stroke-linecap="round"/><g class="sway">${circ(bx, by - 124, 38, C[1])}${circ(bx - 32, by - 100, 29, C[0])}${circ(bx + 32, by - 100, 29, C[0])}${circ(bx - 16, by - 138, 25, C[0])}${circ(bx + 20, by - 136, 25, C[1])}${circ(bx, by - 92, 24, C[1])}</g>`;
    fr = [[bx - 24, by - 106], [bx + 10, by - 120], [bx + 32, by - 94]];
    bl = [[bx - 30, by - 122], [bx + 6, by - 140], [bx + 34, by - 114], [bx - 8, by - 104], [bx + 24, by - 134]];
  }
  if (se === 'inverno' && st >= 3) g = g.replace(/<g class="sway">/, '<g class="sway" opacity=".75">');
  let extra = '';
  if (se === 'primavera') extra += bl.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#F7B6C8"/>`).join('');
  if (st >= 3) extra += fr.slice(0, T.fruit).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#7C2A66"/><circle cx="${x - 1.5}" cy="${y - 1.5}" r="1.4" fill="#C9A0C0"/>`).join('');
  return `<g class="tree">${g}${extra}</g>`;
}

function weedsSvg() {
  const k = Math.min(8, Math.ceil(s.weeds / 13));
  if (!k || s.weeds < 8) return '';
  const col = GRASS[seasonNow().id];
  const spots = [[44, 286], [96, 293], [150, 289], [214, 292], [282, 288], [340, 293], [372, 284], [20, 262]];
  const h = 0.6 + s.weeds / 100;
  return spots.slice(0, k).map(([x, y]) =>
    `<path d="M${x} ${y}q-3 ${-10 * h} -7 ${-13 * h}M${x} ${y}q0 ${-13 * h} 1 ${-17 * h}M${x} ${y}q3 ${-10 * h} 8 ${-13 * h}M${x + 4} ${y}q4 ${-7 * h} 9 ${-9 * h}" stroke="${col}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('');
}

// melhorias que aparecem no cenário
function upgradesSvg() {
  let back = '', front = '';
  if (U('rede')) {
    let v = '';
    for (let x = 124; x <= 396; x += 18) v += `M${x} 96v34`;
    back += `<g class="net" fill="none"><path d="M124 96H400M124 108H400M124 120H400M124 130H400${v}" stroke="#7A6A4A" stroke-width="1" opacity=".45"/><path d="M126 92v86M262 92v86M394 92v86" stroke="#8A6B3C" stroke-width="3"/></g>`;
  }
  if (U('toldo')) {
    let st = '';
    for (let i = 0; i < 6; i++) {
      const x1 = 156 + i * 100 / 6, x2 = 156 + (i + 1) * 100 / 6;
      st += `<path d="M${x1} 194L${x2} 194L${144 + (i + 1) * 124 / 6} 212L${144 + i * 124 / 6} 212z" fill="${i % 2 ? '#FFF3DC' : '#E5533D'}"/>`;
    }
    back += `<g><path d="M152 212v38M262 212v38" stroke="#8A6B3C" stroke-width="4"/>${st}</g>`;
  }
  if (U('anexo')) back += '<g><rect x="108" y="142" width="46" height="26" fill="#B5742F"/><path d="M104 144l27-16 27 16z" fill="#7A4412"/><rect x="122" y="150" width="14" height="18" rx="2" fill="#4A2A0C"/></g>';
  if (U('calha')) back += '<g><path d="M18 108v50" stroke="#7B8794" stroke-width="3"/><rect x="5" y="150" width="15" height="20" rx="3" fill="#5B7FA8"/><path d="M5 156h15M5 164h15" stroke="#3E5F86"/></g>';
  if (U('cataventos')) back += '<g><path d="M65 72V46" stroke="#444" stroke-width="2"/><g class="vane"><path d="M50 46h30" stroke="#444" stroke-width="2"/><path d="M80 46l-7-4v8z" fill="#C23A30"/><path d="M50 46l-6-5v10z" fill="#444"/></g></g>';
  if (U('espantalho')) back += '<g><path d="M116 176V122" stroke="#7A4A22" stroke-width="4"/><path d="M98 140h36" stroke="#7A4A22" stroke-width="4" stroke-linecap="round"/><path d="M104 140l12-6 12 6v14h-24z" fill="#5B7FA8"/><circle cx="116" cy="126" r="8" fill="#E8D3A0"/><path d="M104 123h24l-5-11h-14z" fill="#7A4412"/><path d="M112 126h.1M120 126h.1" stroke="#1F2A1E" stroke-width="2.4" stroke-linecap="round"/></g>';
  if (U('sino')) back += '<g><path d="M112 108v8" stroke="#6B4A2B"/><path d="M106 128q0-12 6-12t6 12z" fill="#E5B93C" stroke="#8A6B1C"/></g>';
  if (U('piso')) back += '<g opacity=".85"><path d="M34 168h60l6 8H28z" fill="#C9D4DC"/><path d="M40 172h50M50 168l-4 8M62 168l-2 8M74 168l2 8M86 168l4 8" stroke="#8FA0AE" stroke-width="1"/></g>';
  if (U('palha')) back += '<path d="M42 170l4-8 3 8 4-9 3 9 4-8 3 8 4-9 3 9 4-8 3 8" stroke="#D9B44A" stroke-width="2" fill="none" stroke-linecap="round"/>';
  if (U('bebedouro')) back += '<g><path d="M114 172h30l-3 9h-24z" fill="#8FA3B5"/><path d="M117 174h24" stroke="#5FA8E8" stroke-width="3"/></g>';
  if (U('espelho')) back += '<g><ellipse cx="34" cy="150" rx="6" ry="8" fill="#D6EDF7" stroke="#8A6B3C" stroke-width="2"/><path d="M34 158v8" stroke="#8A6B3C" stroke-width="2"/></g>';
  if (U('lanterna')) back += '<g><path d="M94 170v-28" stroke="#6B4A2B" stroke-width="3"/><circle class="halo" cx="94" cy="138" r="20" fill="#FFF3A6"/><circle cx="94" cy="138" r="8" fill="#FFE98A" stroke="#C9A93A"/><circle cx="94" cy="138" r="3" fill="#FFB400"/></g>';
  if (U('horta')) {
    let h = '<path d="M244 297h62" stroke="#7A4A22" stroke-width="4"/>';
    for (let i = 0; i < 6; i++) { const x = 250 + i * 10; h += `<path d="M${x} 295q-4-10-8-12M${x} 295q4-10 8-12" stroke="#3F8F4A" stroke-width="2.4" fill="none" stroke-linecap="round"/>`; }
    back += `<g>${h}</g>`;
  }
  if (U('regador')) back += '<g><path d="M232 200h16v-11h-16z" fill="#6D8CA3"/><path d="M248 194l11-7" stroke="#6D8CA3" stroke-width="3"/><path d="M234 189q7-9 14 0" fill="none" stroke="#6D8CA3" stroke-width="2"/></g>';
  if (U('trofeu')) back += '<g><path d="M386 130h12v7a6 6 0 0 1-12 0z" fill="#E5B93C"/><path d="M392 144v6M387 150h10" stroke="#E5B93C" stroke-width="2.4"/></g>';

  if (U('gravetos')) {
    let p = '';
    for (let x = 8; x <= 392; x += 18) p += `<rect x="${x}" y="283" width="5" height="17" rx="2" fill="#B58B52"/>`;
    for (let y = 214; y <= 280; y += 22) p += `<rect x="2" y="${y}" width="5" height="${y > 258 ? 22 : 20}" rx="2" fill="#B58B52"/><rect x="393" y="${y}" width="5" height="22" rx="2" fill="#B58B52"/>`;
    front += `<g>${p}<path d="M0 291H400" stroke="#A07840" stroke-width="3"/></g>`;
  }
  if (U('cerca2')) {
    let m = '';
    for (let x = 0; x < 400; x += 14) m += `M${x} 283l14 17M${x + 14} 283l-14 17`;
    front += `<path d="${m}" stroke="#9AA7B0" stroke-width="1" opacity=".7"/><path d="M0 283H400" stroke="#9AA7B0" stroke-width="2"/>`;
  }
  if (U('portao')) front += '<g><rect x="184" y="268" width="7" height="32" fill="#8A5A2B"/><rect x="225" y="268" width="7" height="32" fill="#8A5A2B"/><rect x="191" y="274" width="34" height="22" fill="#C9A66B" stroke="#8A5A2B"/><path d="M191 285h34M208 274v22" stroke="#8A5A2B"/><circle cx="200" cy="285" r="2" fill="#444"/></g>';
  return { back, front };
}

/* ---------- tela ---------- */
let decoSig = '';
function renderWorld() {
  const se = seasonNow();
  const sc = $('#scene');
  sc.dataset.season = se.id;
  sc.dataset.wx = s.wx;

  let chip = `Dia ${s.dn + 1} · ${se.name} · ${WX_NAME[s.wx]}`;
  if (U('cataventos')) chip += ` · Amanhã: ${WX_NAME[s.wxNext]}`;
  $('#wxChip').textContent = chip;

  const sg = [Object.keys(s.up).sort().join(','), s.tree.st, s.tree.fruit, se.id, Math.round(s.weeds / 13)].join('|');
  if (sg !== decoSig) {
    decoSig = sg;
    const u = upgradesSvg();
    $('#decoBack').innerHTML = u.back;
    $('#decoWeeds').innerHTML = weedsSvg();
    $('#decoTree').innerHTML = treeSvg();
    $('#decoFront').innerHTML = u.front;
  }

  // consumo: os pintinhos dividem a comida e a água
  const nc = s.chicks.length, ap = $('#appetite');
  ap.hidden = nc === 0;
  if (nc) ap.textContent = `Consumo de comida e água ×${(1 + CHICK_APPETITE * nc).toFixed(2).replace('.', ',')}: ${nc} ${nc === 1 ? 'pintinho divide' : 'pintinhos dividem'} o prato e o bebedouro com ${s.name}.`;

  // idade
  const stg = stageNow();
  $('#henAge').textContent = `${stg.name} · ${ageDays()} ${ageDays() === 1 ? 'dia' : 'dias'} de vida`;

  // jardim
  const T = s.tree;
  $('#gTree').textContent = T.st
    ? `${TREE_NAME[T.st]}${T.st < 4 ? ' · crescendo' : ''} · água ${Math.round(T.w)}%${T.w <= 0 ? ' (murchando!)' : ''}`
    : 'Uma sementinha vai brotar em breve…';
  $('#btnWater').disabled = !T.st || T.w >= 90;
  $('#gWeeds').textContent = s.weeds < 8 ? 'Sem mato por perto.' : `Mato: ${Math.round(s.weeds)}%${s.weeds >= 50 ? ' (suja o poleiro!)' : ''}`;
  $('#btnWeed').disabled = s.weeds < 8;
  $('#gFruit').textContent = T.fruit ? `${T.fruit} ${T.fruit === 1 ? 'fruta madura' : 'frutas maduras'}` : (T.st >= 3 ? 'Sem frutas agora (dão no verão e no outono).' : 'A árvore só dá frutas depois de crescer.');
  $('#btnFruit').disabled = !T.fruit;
  const tips = [];
  if (T.st >= 2) tips.push('A sombra protege da chuva e do sol forte.');
  if (T.st >= 3) tips.push('A árvore atrapalha o gavião e de noite é um bom lugar para descansar.');
  $('#gHint').textContent = tips.join(' ') || 'Regue a plantinha e capine o mato: quando crescer, ela protege toda a família.';
}
