'use strict';
/* =====================================================================
   Lago: a família de patos e marrecos que a galinha descobre, o habitat
   deles e o painel de ícones para trocar de raça.
   O estado global `s` e as funções do sítio vêm do game.js; tudo daqui
   vive em `s.lk` (continua quando chega uma nova galinha).
   ===================================================================== */

const LAKE_DAY = 3;            // dia do sítio em que a galinha descobre o lago
const LK_KEYS = ['food', 'clean', 'love'];
// pontos por segundo de jogo (1 dia = 360 s): comida 3 dias, lago limpo 1,5 dia, carinho 1 dia
const LK_DECAY = { food: 100 / 1080, clean: 100 / 540, love: 100 / 360 };
const LK_GAIN = { food: 32, clean: 45, love: 28 };
const LK_LAY_SECS = 95;        // tempo de cuidado bom para um ovo de pata
const LK_INC_SECS = 80;        // tempo para chocar
const LK_HATCH_ODDS = 0.9;     // chance de o ovo vingar
const LK_NEG_LOW = 20;         // comida ou lago abaixo disso (%) conta como descuido
const LK_NEG_STEP = 135;       // a cada tanto de descuido (1/2 dia) um filhote vai embora
const LK_NEST_MAX = 3;
const LK_MAX_KIDS = 8;
const LK_APPETITE = 0.2;       // cada filhote come mais esta fração
const LK_NAMES = ['Nhoque', 'Pudim', 'Cuscuz', 'Sagu', 'Rabanada', 'Bombom', 'Curau', 'Pé-de-moleque', 'Quindão', 'Beijinho'];
const LK_LABEL = { food: 'Comida', clean: 'Lago limpo', love: 'Carinho' };

const lake0 = () => ({
  found: false, here: false, view: 'sitio', intro: false,
  stats: { food: 85, clean: 90, love: 80 },
  nest: 0, eggs: 0, laid: 0, hatched: 0, lay: 0, inc: null,
  kids: [],          // [{ n: nome, k: 'p' patinho | 'm' marrequinho }]
  lost: 0, plays: 0, cleaned: 0, fed: 0, neg: 0,
  sick: null,        // doença da família: { kind, miss }
  hide: false,       // família escondida no juncal
  wet: 0, cured: 0, shoo: 0, nights: 0,
  fr: { sapo: { p: 0, f: false, v: 0, w: 0, b: 100 }, capivara: { p: 0, f: false, v: 0, w: 0, b: 100 } }
});

/* ---------- arte ---------- */
const pataSvg = '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M92 54q18-4 25-23-15 5-27 13z" fill="#F1ECDD" stroke="#D8D2C2" stroke-width="2"/><ellipse cx="60" cy="58" rx="40" ry="23" fill="#fff" stroke="#D8D2C2" stroke-width="2"/><path d="M46 58q16-12 36 0-12 15-32 8z" fill="#EDE8DA"/><path d="M22 44q-2 18 16 24l12-10z" fill="#fff"/><circle cx="30" cy="30" r="17" fill="#fff" stroke="#D8D2C2" stroke-width="2"/><path d="M17 33q-17 0-17 7 10 7 23 1z" fill="#F29A1E"/><g class="eye"><circle cx="27" cy="27" r="2.8" fill="#1F2A1E"/></g><path d="M16 76q44 11 88 0" fill="none" stroke="#fff" stroke-width="3" opacity=".7" stroke-linecap="round"/></svg>';
const marrecoSvg = '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M92 54q18-4 25-23-15 5-27 13z" fill="#2B2B2B"/><ellipse cx="60" cy="58" rx="40" ry="23" fill="#B9B7AE" stroke="#8F8D84" stroke-width="2"/><path d="M22 52q2 18 24 22 4-13 2-26z" fill="#8A4B2A"/><path d="M50 58q18-12 36-2-12 16-32 9z" fill="#8E8C84"/><path d="M68 55q9-3 17 0-8 5-17 3z" fill="#3A6FB0"/><path d="M22 44q-2 18 16 24l12-10z" fill="#1F7A5B"/><path d="M19 50q10 7 22 0" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="30" cy="30" r="17" fill="#1F7A5B"/><path d="M20 21q8-8 18-3" stroke="#46B089" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/><path d="M17 33q-17 0-17 7 10 7 23 1z" fill="#F2C11E"/><g class="eye"><circle cx="27" cy="27" r="2.8" fill="#1F2A1E"/></g><path d="M16 76q44 11 88 0" fill="none" stroke="#fff" stroke-width="3" opacity=".7" stroke-linecap="round"/></svg>';
const patinhoSvg = '<svg viewBox="0 0 60 50" aria-hidden="true"><ellipse cx="35" cy="34" rx="18" ry="12" fill="#FFE066" stroke="#E6C23C" stroke-width="1.5"/><circle cx="20" cy="22" r="11" fill="#FFE066" stroke="#E6C23C" stroke-width="1.5"/><path d="M9 24q-9 0-9 4 6 4 13 0z" fill="#F29A1E"/><g class="eye"><circle cx="17" cy="20" r="2.2" fill="#1F2A1E"/></g><path d="M34 32q8-4 12 2-8 5-14 1z" fill="#F2CC4A"/><path d="M6 46q26 6 50 0" stroke="#fff" stroke-width="2.5" opacity=".7" fill="none" stroke-linecap="round"/></svg>';
const marrequinhoSvg = '<svg viewBox="0 0 60 50" aria-hidden="true"><ellipse cx="35" cy="34" rx="18" ry="12" fill="#9A7B49" stroke="#7A5F33" stroke-width="1.5"/><ellipse cx="38" cy="38" rx="11" ry="6" fill="#E8D9A8"/><circle cx="20" cy="22" r="11" fill="#E8D9A8" stroke="#C9B882" stroke-width="1.5"/><path d="M10 14q8-6 20-1-4 5-20 1z" fill="#6B4E27"/><path d="M9 21q6 1 11-1" stroke="#3B2A14" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M9 24q-9 0-9 4 6 4 13 0z" fill="#4B4B4B"/><g class="eye"><circle cx="17" cy="20" r="2" fill="#1F2A1E"/></g><path d="M6 46q26 6 50 0" stroke="#fff" stroke-width="2.5" opacity=".7" fill="none" stroke-linecap="round"/></svg>';
const reedNestSvg = '<svg viewBox="0 0 100 44" aria-hidden="true"><ellipse cx="50" cy="26" rx="47" ry="15" fill="#8A9A3C"/><ellipse cx="50" cy="24" rx="40" ry="10" fill="#5F6E26"/><path d="M4 28q46 26 92 0v6q-46 24-92 0z" fill="#B4C253"/><path d="M12 30l8 6M30 36l5 6M52 38v6M72 36l-5 6M88 30l-8 6" stroke="#8A9A3C" stroke-width="2" stroke-linecap="round"/></svg>';
const kidSvg = (k) => (k === 'm' ? marrequinhoSvg : patinhoSvg);

// ícones do painel de raças (avatares redondos)
const iconHen = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#FCE9B8"/><circle cx="25" cy="29" r="12" fill="#C8641E"/><path d="M19 20q0-8 5-3 3-6 6 0 4-1 2 6z" fill="#C23A30"/><path d="M13 29l-8 3 8 3z" fill="#F2B01E"/><ellipse cx="17" cy="39" rx="2.6" ry="4.2" fill="#C23A30"/><circle cx="21" cy="26" r="2.2" fill="#1F2A1E"/></svg>';
const iconDuck = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#CFE6F4"/><path d="M13 36q11 7 22 0v5q-11 7-22 0z" fill="#fff"/><path d="M14 33q10 6 20 0l-1-6H15z" fill="#8A4B2A"/><circle cx="25" cy="22" r="12" fill="#1F7A5B"/><path d="M17 15q6-6 13-2" stroke="#46B089" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/><path d="M14 25q-10 0-10 5 6 4 14 0z" fill="#F2C11E"/><circle cx="21" cy="20" r="2.2" fill="#1F2A1E"/><path d="M15 32q10 5 20 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';

// raças disponíveis: para ganhar uma nova, basta incluí-la aqui (o painel de ícones se monta sozinho)
const BREEDS = [
  { id: 'sitio', name: 'Galinhas', place: 'Sítio', ico: iconHen },
  { id: 'lago', name: 'Patos', place: 'Lago', ico: iconDuck }
];

const LAKE_BG = `<svg class="bg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs>
<linearGradient id="lksky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE0F3"/><stop offset="1" stop-color="#EAF5E6"/></linearGradient>
<linearGradient id="lkwater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9DCEC"/><stop offset="1" stop-color="#4A9DC3"/></linearGradient>
<linearGradient id="lkgr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A5CF84"/><stop offset="1" stop-color="#86B866"/></linearGradient>
</defs>
<rect width="400" height="300" fill="url(#lksky)"/>
<circle class="sun" cx="330" cy="46" r="20" fill="#FBE08A"/>
<circle class="moon" cx="330" cy="46" r="16" fill="#EDEBDD"/><circle class="moon" cx="337" cy="42" r="14" fill="#BFD4E6"/>
<g fill="#fff" opacity=".9"><ellipse cx="80" cy="50" rx="30" ry="9"/><ellipse cx="102" cy="43" rx="20" ry="9"/><ellipse cx="230" cy="72" rx="26" ry="7"/></g>
<path d="M0 126q60-42 130-16t130-6q70 8 140-24v90H0z" fill="#A5C4A8"/>
<path d="M0 146q80-24 160-8t150-2q50 4 90-10v40H0z" fill="#BFD8A9"/>
<g><circle cx="34" cy="132" r="13" fill="#6F9F5A"/><circle cx="52" cy="136" r="10" fill="#7DAE66"/><circle cx="354" cy="128" r="14" fill="#6F9F5A"/><circle cx="374" cy="134" r="11" fill="#7DAE66"/><circle cx="292" cy="138" r="8" fill="#7DAE66"/><circle cx="196" cy="140" r="9" fill="#7DAE66"/></g>
<path d="M-10 152Q60 143 150 147T300 145T410 151V300H-10z" fill="url(#lkwater)"/>
<path id="lkMurk" d="M-10 152Q60 143 150 147T300 145T410 151V300H-10z" fill="#8C9A3F" opacity="0"/>
<g fill="none" stroke="#fff" stroke-width="1.4" opacity=".45" stroke-linecap="round"><path d="M40 172q14-5 28 0M120 190q16-5 32 0M250 170q16-5 32 0M296 202q14-5 28 0M80 226q16-5 32 0M186 240q16-5 32 0M330 246q14-5 28 0M170 160q14-4 26 0"/></g>
<ellipse cx="330" cy="164" rx="26" ry="3" fill="#fff" opacity=".22"/>
<g fill="#B88A4F" stroke="#8A6330" stroke-width="1"><rect x="316" y="206" width="90" height="9"/><path d="M332 206v9M348 206v9M364 206v9M380 206v9M396 206v9"/></g>
<path d="M326 215v26M358 215v26M392 215v26" stroke="#7A5428" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="56" cy="272" rx="54" ry="19" fill="url(#lkgr)"/><ellipse cx="56" cy="266" rx="46" ry="12" fill="#A5CF84"/>
<g><ellipse cx="116" cy="206" rx="13" ry="5" fill="#5E9A4E"/><circle cx="118" cy="203" r="3" fill="#F6B8CC"/><ellipse cx="240" cy="238" rx="15" ry="5.5" fill="#5E9A4E"/><circle cx="238" cy="235" r="3" fill="#fff"/><ellipse cx="302" cy="192" rx="11" ry="4" fill="#6AA85A"/><ellipse cx="170" cy="250" rx="12" ry="4.5" fill="#6AA85A"/></g>
<g stroke="#6F8A3A" stroke-width="2.5" stroke-linecap="round"><path d="M10 262V204M21 262V212M32 262V206"/></g>
<g fill="#7A4B22"><rect x="7.5" y="196" width="5" height="14" rx="2.5"/><rect x="18.5" y="204" width="5" height="13" rx="2.5"/><rect x="29.5" y="198" width="5" height="14" rx="2.5"/></g>
</svg>`;
const LAKE_FRONT = '<g stroke="#5E7D2E" stroke-width="3" stroke-linecap="round"><path d="M372 300V262M383 300V250M394 300V266"/></g><g fill="#7A4B22"><rect x="369.500" y="254" width="5" height="15" rx="2.500"/><rect x="380.500" y="242" width="5" height="15" rx="2.500"/><rect x="391.500" y="258" width="5" height="15" rx="2.500"/></g><g stroke="#5E7D2E" stroke-width="3" stroke-linecap="round" fill="none"><path d="M4 300q4-16 10-20M14 300q0-14 4-22M26 300q-2-10-6-16"/></g>';
// manchas de alga: aparecem conforme o lago suja
const ALGAE = [[150, 178], [230, 200], [90, 214], [300, 226], [190, 250], [64, 190], [268, 184], [330, 250], [124, 232]];

/* ---------- regras ---------- */
let lui = { built: false };
const lcool = {};
const atLake = () => !!(s && s.lk && s.lk.here && s.lk.view === 'lago');
const lkAvg = () => LK_KEYS.reduce((a, k) => a + s.lk.stats[k], 0) / LK_KEYS.length;
const lkGood = () => LK_KEYS.every((k) => s.lk.stats[k] >= 30) && lkAvg() >= 55 && !s.lk.sick;
const lkCanLay = () => !!s.lk.here && s.lk.inc === null && s.lk.nest < LK_NEST_MAX && lkGood();
const lkLow = () => s.lk.stats.food < LK_NEG_LOW || s.lk.stats.clean < LK_NEG_LOW;

// estação e clima: aqui a chuva é festa
function lkMods() {
  const se = seasonNow().id;
  const m = { food: 1, clean: 1, love: 1, lay: 1 };
  if (se === 'primavera') m.lay *= 0.9;
  else if (se === 'verao') { m.clean *= 1.25; if (s.wx === 'sun') m.clean *= 1.15; }
  else if (se === 'outono') m.clean *= 1.15;
  else { m.food *= 1.15; m.love *= 1.1; m.lay *= 1.15; }
  if (s.wx === 'rain') { m.clean *= 0.5; m.love *= 0.4; }
  m.food *= 1 + LK_APPETITE * s.lk.kids.length;
  if (s.lk.fr.sapo.f) m.clean *= 0.75;       // Seu Sapão come as larvas
  if (s.lk.fr.capivara.f) m.love *= 0.7;     // Dona Capi acalma todo mundo
  return m;
}

function lkNewName() {
  const used = s.lk.kids.map((k) => k.n);
  const free = LK_NAMES.filter((n) => !used.includes(n));
  return free.length ? pick(free) : `${pick(LK_NAMES)} Jr.`;
}

function discoverLake() {
  const L = s.lk;
  L.found = true; L.here = true; L.intro = false;
  L.stats = { food: 85, clean: 90, love: 80 };
  L.kids = [{ n: 'Nhoque', k: 'p' }, { n: 'Pudim', k: 'm' }];
  save();
}

function lkKidLeaves() {
  const L = s.lk;
  if (!L.kids.length) return;
  const k = L.kids.splice(Math.floor(Math.random() * L.kids.length), 1)[0];
  L.lost++;
  toast(`${k.n} foi nadar para outro lago: faltou comida ou o lago ficou sujo demais.`, 5000);
}

function lkHatch() {
  const L = s.lk;
  L.inc = null;
  if (Math.random() < LK_HATCH_ODDS && L.kids.length < LK_MAX_KIDS) {
    const k = Math.random() < 0.5 ? 'p' : 'm';
    const n = lkNewName();
    L.kids.push({ n, k });
    L.hatched++; s.dc.lkHatch++;
    toast(`Nasceu ${k === 'p' ? 'um patinho' : 'um marrequinho'}: ${n}! Quá!`, 4000);
    return true;
  }
  toast('Um ovo de pata não vingou. Acontece até com os melhores pais.', 4000);
  return false;
}

// chamado pelo advance() do game.js
function lakeAdvance(dt, away) {
  const L = s.lk;
  if (!L.found) {
    if (s.dn >= LAKE_DAY) discoverLake();
    return;
  }
  if (!L.here) return;
  const eff = Math.min(dt, 1200);
  const wasGood = lkGood();
  const m = lkMods();
  if (raining()) L.wet += dt;

  // descuido: comida ou lago abaixo do limite por muito tempo e um filhote vai embora
  const tLow = Math.min(...['food', 'clean'].map((k) => (L.stats[k] < LK_NEG_LOW ? 0 : (L.stats[k] - LK_NEG_LOW) / (LK_DECAY[k] * m[k]))));
  if (tLow <= 0) L.neg += dt;
  else L.neg = tLow < dt ? dt - tLow : 0;
  for (const k of LK_KEYS) L.stats[k] = Math.max(0, L.stats[k] - LK_DECAY[k] * m[k] * dt);
  while (L.neg >= LK_NEG_STEP && L.kids.length) { lkKidLeaves(); L.neg -= LK_NEG_STEP; }
  if (!L.kids.length) L.neg = Math.min(L.neg, LK_NEG_STEP);

  // ovos: a pata bota quando a família está bem e choca no ninho de junco
  if (L.inc !== null) {
    L.inc += dt * (ex.lhatch || 1) * 100 / LK_INC_SECS;
    if (L.inc >= 100) lkHatch();
  } else if (wasGood) {
    L.lay += away ? eff * 0.5 : dt * (ex.llay || 1);
    const need = LK_LAY_SECS * m.lay;
    while (L.lay >= need) {
      L.lay -= need;
      if (L.nest < LK_NEST_MAX) { L.nest++; L.laid++; } else L.lay = 0;
    }
  }
  lakeFriends(dt, away);
}

/* ---------- ações do jogador ---------- */
const LK_SAY = { food: 'Nham, milho! Quá!', clean: 'Que lago limpinho!', love: 'Quá quá! Que carinho!' };
const LK_NEED = { food: 'Tô com fome! Quá!', clean: 'Esse lago tá cheio de limo…', love: 'Quero carinho, quá!' };
const LK_IDLE = ['Quá quá!', 'Que lago bonito!', 'Adoro nadar.', 'Será que sai um ovo?', 'Plash!'];

function lkAct(key) {
  const L = s.lk, now = Date.now();
  if (lcool[key] && now < lcool[key]) return;
  if (L.stats[key] >= 90) { lsay(key === 'food' ? 'Já comemos demais!' : (key === 'clean' ? 'O lago já está limpo!' : 'Já estou satisfeito!')); return; }
  L.stats[key] = clamp(L.stats[key] + LK_GAIN[key]);
  lcool[key] = now + 900;
  if (key === 'food') { L.fed++; s.dc.lkFeed++; }
  if (key === 'clean') { L.cleaned++; s.dc.lkClean++; }
  lsay(LK_SAY[key]);
  lpop(`+${LK_GAIN[key]}`);
  lakeGather(key === 'food' ? 'food' : '');
  buzz();
  checkAch(); render(); checkGoals();
}

function lkSwim() {
  const L = s.lk, now = Date.now();
  if (lcool.swim && now < lcool.swim) return;
  if (L.stats.love < 25) { lsay('Estou triste demais para nadar…'); return; }
  lcool.swim = now + 1400;
  L.plays++; s.dc.lkSwim++;
  L.stats.love = clamp(L.stats.love + 12);
  L.stats.food = Math.max(0, L.stats.food - 3);
  lsay('Todos juntos! Quá!');
  lpop('+12');
  for (const el of lui.ducks()) { el.classList.add('dive'); setTimeout(() => el.classList.remove('dive'), 1000); }
  if (L.plays % 5 === 0) gain(1, 'o nado sincronizado lotou a arquibancada.', true);
  buzz();
  checkAch(); render(); checkGoals();
}

function lkCollect() {
  const L = s.lk;
  if (L.nest <= 0) return;
  const n = L.nest;
  L.eggs += n; L.nest = 0; s.dc.lkEgg += n;
  toast(n === 1 ? 'Você coletou 1 ovo de pata!' : `Você coletou ${n} ovos de pata!`);
  buzz();
  render(); save();
}

function lkStartHatch() {
  const L = s.lk;
  if (L.eggs < 1 || L.inc !== null || L.kids.length >= LK_MAX_KIDS) return;
  L.eggs--; L.inc = 0;
  lsay('Vou chocar com carinho…');
  toast('A pata está chocando. Volte em cerca de 1 minuto e meio!');
  render(); save();
}

/* ---------- troca de habitat ---------- */
function setView(v) {
  const L = s.lk;
  if (v === 'lago' && !L.here) return;
  if (L.view === v) { window.scrollTo(0, 0); return; }
  L.view = v;
  if (v === 'lago') cancelEvents();   // enquanto você está no lago, o sítio fica em paz: sem gavião nem lagarto
  else cancelLakeEvents();            // e vice-versa: ao sair do lago, jacaré e raposa vão embora
  applyView();
  window.scrollTo(0, 0);
  if (v === 'sitio') {
    wander();
    const ph = phaseOf(s.clock);
    if (s.chicks.length && !s.inside && !raining() && (ph === 'dusk' || ph === 'night')) toast('Está anoitecendo no sítio! Leve os pintinhos para o poleiro.', 4000);
  } else lakeWander();
  save();
}

function applyView() {
  const lk = atLake();
  $('#viewSitio').hidden = lk;
  $('#viewLago').hidden = !lk;
  document.body.dataset.view = lk ? 'lago' : 'sitio';
  render();
}

/* ---------- cena ---------- */
function lsay(msg, ms = 2600) {
  if (!lui.built) return;
  const b = lui.bubble;
  b.textContent = msg;
  b.classList.add('on');
  clearTimeout(lui.sayT);
  lui.sayT = setTimeout(() => b.classList.remove('on'), ms);
}
function lpop(text) {
  if (!lui.built) return;
  const p = mk('span', 'pop', text);
  p.style.left = (lui.pata._x || 50) + '%';
  p.style.top = ((lui.pata._y || 70) - 14) + '%';
  lui.ents.appendChild(p);
  setTimeout(() => p.remove(), 950);
}

function lakeBuild() {
  const L = s.lk;
  const sc = $('#lscene');
  sc.innerHTML = `${LAKE_BG}
<svg class="deco d-back" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g id="lkAlgae"></g></svg>
<div class="ents" id="lents"></div>
<svg class="deco d-front" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${LAKE_FRONT}</svg>
<div class="fx fx-rain" aria-hidden="true"></div>
<div class="fx fx-leaves" aria-hidden="true"></div>
<span class="wxchip" id="lwxChip"></span>
<span class="wxchip boostchip" id="lboostChip" hidden></span>
<div class="tint"></div>`;
  const ents = $('#lents');
  lui.ents = ents;
  lui.murk = $('#lkMurk');
  lui.algae = $('#lkAlgae');

  const nest = mk('button', 'ent nest', `<span class="eggs"></span>${reedNestSvg}`);
  nest.style.setProperty('--w', 21);
  nest.setAttribute('aria-label', 'Coletar ovos do ninho de junco');
  place(nest, 14, 88);
  nest.addEventListener('click', lkCollect);
  ents.appendChild(nest);
  lui.eggsEl = $('.eggs', nest);

  const mkDuck = (cls, svg, w, label) => {
    const el = mk('button', `ent dk ${cls}`, `<span class="bubble"></span><span class="fl"><span class="bob">${svg}</span></span>`);
    el.style.setProperty('--w', w);
    el.setAttribute('aria-label', label);
    return el;
  };
  const pata = mkDuck('pata', pataSvg, 22, 'Fazer carinho na Dona Pata');
  place(pata, 46, 74);
  pata.addEventListener('click', () => lkAct('love'));
  ents.appendChild(pata);
  lui.pata = pata;
  lui.bubble = $('.bubble', pata);
  const mar = mkDuck('marreco', marrecoSvg, 20, 'Seu Marreco');
  place(mar, 58, 78);
  const mb = $('.bubble', mar);
  mar.addEventListener('click', () => {
    mb.textContent = 'Quá! Sou o Seu Marreco';
    mb.classList.add('on');
    setTimeout(() => mb.classList.remove('on'), 1800);
    buzz();
  });
  ents.appendChild(mar);
  lui.marreco = mar;
  lui.kidEls = [];
  lui.ducks = () => [pata, mar, ...lui.kidEls];

  // botões
  document.querySelectorAll('#viewLago [data-la]').forEach((b) => {
    b.addEventListener('click', () => (b.dataset.la === 'swim' ? lkSwim() : lkAct(b.dataset.la)));
  });
  $('#btnLkCollect').addEventListener('click', lkCollect);
  $('#btnLkHatch').addEventListener('click', lkStartHatch);
  $('#btnLkShop').addEventListener('click', openShop);
  $('#btnLakeGo').addEventListener('click', () => { $('#lakeIntro').hidden = true; setView('lago'); });
  $('#btnLakeLater').addEventListener('click', () => { $('#lakeIntro').hidden = true; });
  $('#lakeArt').innerHTML = `<span class="la1">${pataSvg}</span><span class="la2">${marrecoSvg}</span><span class="la3">${patinhoSvg}${marrequinhoSvg}</span>`;

  // painel de raças (barra de ícones)
  const bar = $('#breedBar');
  bar.innerHTML = '';
  lui.nav = {};
  for (const b of BREEDS) {
    const el = mk('button', 'breed', `<span class="bico">${b.ico}<i class="dot" hidden></i></span><span class="bname">${b.name}</span>`);
    el.type = 'button';
    el.dataset.id = b.id;
    el.setAttribute('aria-label', `${b.name}: ir para o ${b.place.toLowerCase()}`);
    el.addEventListener('click', () => setView(b.id));
    bar.appendChild(el);
    lui.nav[b.id] = el;
  }
  lui.pa = { sitio: false, lago: false };
  lui.algaeN = -1;
  lakeLifeBuild();
  lui.built = true;
  lakeSyncKids(true);
  lakeWander();
  setInterval(lakeWander, 4300);
  setInterval(() => {
    if (!atLake() || s.gone) return;
    const low = LK_KEYS.find((k) => s.lk.stats[k] < 30);
    lsay(low ? LK_NEED[low] : pick(LK_IDLE));
  }, 11000);
  applyView();
}

// filhotes: um elemento por filhote vivo
function lakeSyncKids(first) {
  if (!lui.built) return;
  const L = s.lk;
  // saem os que foram embora
  lui.kidEls = lui.kidEls.filter((el) => {
    if (L.kids.includes(el._kid)) return true;
    place(el, 112, clamp(70 + rnd(-6, 8), 60, 86));
    setTimeout(() => el.remove(), 3500);
    return false;
  });
  // entram os que nasceram
  for (const kid of L.kids) {
    if (lui.kidEls.some((el) => el._kid === kid)) continue;
    const el = mk('button', `ent dk kid ${kid.k}`, `<span class="bubble"></span><span class="fl"><span class="bob">${kidSvg(kid.k)}</span></span>`);
    el.style.setProperty('--w', 8.5);
    el.setAttribute('aria-label', `${kid.k === 'p' ? 'Patinho' : 'Marrequinho'} ${kid.n}`);
    el._kid = kid;
    const b = $('.bubble', el);
    let t = 0;
    el.addEventListener('click', () => {
      b.textContent = `Quá! Sou ${kid.n}`;
      b.classList.add('on');
      clearTimeout(t);
      t = setTimeout(() => b.classList.remove('on'), 1800);
      buzz();
    });
    place(el, clamp(lui.pata._x + rnd(-10, 10), 12, 90), clamp(lui.pata._y + rnd(2, 8), 62, 88));
    if (L.hide) { place(el, 13 + rnd(-2, 3), 80 + rnd(0, 3)); el.classList.add('inside'); }
    if (!first) { el.style.opacity = 0; setTimeout(() => { el.style.opacity = ''; }, 60); }
    lui.ents.appendChild(el);
    lui.kidEls.push(el);
  }
}

function lakeWander() {
  if (!lui.built || !s || s.gone) return;
  const L = s.lk;
  const night = phaseOf(s.clock) === 'night';
  const rain = raining();
  const P = lui.pata, M = lui.marreco;
  const sitting = L.inc !== null;
  const sleepy = night && !sitting;
  for (const el of lui.ducks()) {
    el.classList.toggle('sleep', night);
    el.classList.toggle('joy', rain && !night);
    el.classList.toggle('sad', lkAvg() < 35);
  }
  P.classList.toggle('sitting', sitting);
  if (L.hide) { place(P, 21, 82); place(M, 29, 85); lakeLifeWander(); return; }
  if (sitting) place(P, 14, 86);
  else if (sleepy) place(P, 24, 84);
  else if (rain) place(P, rnd(22, 74), rnd(64, 82));
  else place(P, rnd(34, 68), rnd(66, 80));
  const px = P._x, py = P._y;
  if (night) place(M, 33, 86);
  else place(M, clamp(px + rnd(-16, 16), 14, 90), clamp(py + rnd(-4, 6), 62, 86));
  for (const el of lui.kidEls) {
    setTimeout(() => {
      if (night) place(el, rnd(12, 36), rnd(82, 90));
      else place(el, clamp(P._x + rnd(-16, 16), 10, 92), clamp(P._y + rnd(1, 9), 62, 90));
    }, rnd(0, 1000));
  }
  lakeLifeWander();
}

// a família corre até a margem (comida) e depois volta a nadar
function lakeGather(kind) {
  if (!lui.built || kind !== 'food') return;
  const night = phaseOf(s.clock) === 'night';
  if (night) return;
  place(lui.pata, 74, 70);
  place(lui.marreco, 66, 74);
  lui.kidEls.forEach((el, i) => setTimeout(() => place(el, 68 + rnd(-4, 8), 72 + rnd(0, 8)), i * 120));
}

/* ---------- tela ---------- */
function lakeIntroCheck() {
  const L = s.lk;
  if (!L.found || L.intro) return;
  if (!$('#shop').hidden || !$('#menu').hidden || !$('#intro').hidden || !$('#bye').hidden) return;
  L.intro = true;
  $('#lakeIntroTxt').textContent = `${s.name} saiu para explorar além da cerca e voltou cacarejando sem parar: descobriu um lago enorme! Lá mora uma família de patos e marrecos: Dona Pata, Seu Marreco e os filhotes Nhoque e Pudim. Eles adoraram a visita e agora também são seus.`;
  $('#lakeIntro').hidden = false;
  save();
}

const lkMood = (v) => (v >= 80 ? ['Felizes', ''] : v >= 60 ? ['Tranquilos', ''] : v >= 35 ? ['Aflitos', 'mid'] : ['Desesperados', 'bad']);
const lkWho = (n) => (n === 0 ? 'Dona Pata e Seu Marreco' : `Dona Pata, Seu Marreco e ${n} ${n === 1 ? 'filhote' : 'filhotes'}`);

function renderLake() {
  if (!s || !s.lk || !lui.built) return;
  const L = s.lk;
  lakeIntroCheck();
  document.body.classList.toggle('hasbar', !!L.here);
  const bar = $('#breedBar');
  bar.hidden = !L.here;
  if (!L.here) return;

  // painel de raças: quem está aberto e quem precisa de você
  const alerts = {
    sitio: KEYS.some((k) => s.stats[k] < 30) || !!s.hs || s.neg >= NEG_STEPS[0],
    lago: LK_KEYS.some((k) => L.stats[k] < 30) || L.neg >= LK_NEG_STEP * 0.5 || !!L.sick
  };
  const ready = { sitio: s.nest > 0, lago: L.nest > 0 };
  for (const b of BREEDS) {
    const el = lui.nav[b.id], dot = $('.dot', el);
    const on = (L.view === 'lago') === (b.id === 'lago');
    el.classList.toggle('on', on);
    el.setAttribute('aria-pressed', on ? 'true' : 'false');
    dot.hidden = !(alerts[b.id] || ready[b.id]);
    dot.classList.toggle('hot', !!alerts[b.id]);
  }
  if (alerts.sitio && !lui.pa.sitio && L.view === 'lago') toast('A galinha precisa de você no sítio!', 3500);
  if (alerts.lago && !lui.pa.lago && L.view === 'sitio') toast('Os patos precisam de você no lago!', 3500);
  lui.pa = alerts;

  if (L.view !== 'lago') return;
  lakeSyncKids();

  // contadores do topo
  $('#cEggs').textContent = L.eggs;
  $('#cChicks').textContent = L.kids.length;

  // cena
  const sc = $('#lscene');
  const ph = phaseOf(s.clock);
  sc.dataset.time = ph === 'day' ? 'day' : (ph === 'night' ? 'night' : 'dusk');
  sc.dataset.season = seasonNow().id;
  sc.dataset.wx = s.wx;
  $('#lwxChip').textContent = `Dia ${s.dn + 1} · ${seasonNow().name} · ${WX_NAME[s.wx]}`;
  lui.murk.style.opacity = ((100 - L.stats.clean) / 100 * 0.6).toFixed(2);
  const nAlg = Math.ceil((100 - L.stats.clean) / 100 * ALGAE.length);
  if (nAlg !== lui.algaeN) {
    lui.algaeN = nAlg;
    lui.algae.innerHTML = ALGAE.slice(0, nAlg).map(([x, y]) => `<g><ellipse cx="${x}" cy="${y}" rx="15" ry="4.5" fill="#6FA83A" opacity=".85"/><ellipse cx="${x + 8}" cy="${y - 2}" rx="9" ry="3" fill="#4F8A2A" opacity=".85"/><ellipse cx="${x - 9}" cy="${y + 2}" rx="8" ry="2.6" fill="#8CC24A" opacity=".85"/></g>`).join('');
  }

  // estado da família
  const a = lkAvg();
  let [label, cls] = lkMood(a);
  if (L.sick) [label, cls] = [L.sick.miss >= 2 ? 'Fracos' : 'Doentes', 'bad'];
  $('#lkMood').textContent = label;
  $('#lkMood').className = 'moodtag ' + cls;
  $('#lkSub').textContent = lkWho(L.kids.length);
  for (const el of document.querySelectorAll('#viewLago .stat')) {
    const k = el.dataset.lk, v = Math.round(L.stats[k]);
    $('.bar>i', el).style.width = v + '%';
    $('.val', el).textContent = v + '%';
    $('.bar', el).setAttribute('aria-valuenow', v);
    el.classList.toggle('low', v < 30);
  }
  const low = lkLow();
  const neg = $('#lkNeg');
  neg.hidden = !low;
  if (low) {
    const left = (LK_NEG_STEP - L.neg) * TS;
    const what = L.stats.food < LK_NEG_LOW && L.stats.clean < LK_NEG_LOW ? 'Sem comida e com o lago imundo.' : (L.stats.food < LK_NEG_LOW ? 'Sem comida.' : 'O lago está imundo.');
    neg.textContent = L.kids.length ? `Atenção! ${what} Um filhote vai embora em ${fmtLen(Math.max(0, left))}.` : `${what} Os pais ficam tristes e não botam ovos.`;
    neg.classList.toggle('hot', left < 45 * TS);
  }
  const ap = $('#lkAppetite');
  ap.hidden = L.kids.length === 0;
  if (L.kids.length) ap.textContent = `Consumo de comida ×${(1 + LK_APPETITE * L.kids.length).toFixed(2).replace('.', ',')}: cada filhote come mais um tiquinho.`;

  // ninho de junco
  $('#lkNestTxt').textContent = L.nest === 0 ? 'Nenhum ovo no ninho' : (L.nest === 1 ? '1 ovo no ninho' : `${L.nest} ovos no ninho`);
  $('#btnLkCollect').disabled = L.nest === 0;
  lui.eggsEl.innerHTML = eggSvg.repeat(L.nest);
  const bar2 = $('#lkProg'), lab = $('#lkProgLabel');
  if (L.inc !== null) { lab.textContent = `Chocando… ${Math.min(100, Math.round(L.inc))}%`; bar2.style.width = Math.min(100, L.inc) + '%'; }
  else if (L.nest >= LK_NEST_MAX) { lab.textContent = 'Ninho cheio. Colete os ovos!'; bar2.style.width = '100%'; }
  else {
    lab.textContent = lkGood() ? 'Próximo ovo' : 'Cuide da família para voltar a botar ovos';
    bar2.style.width = Math.min(100, L.lay / (LK_LAY_SECS * lkMods().lay) * 100) + '%';
  }
  const hb = $('#btnLkHatch');
  hb.disabled = L.eggs < 1 || L.inc !== null || L.kids.length >= LK_MAX_KIDS;
  hb.textContent = L.kids.length >= LK_MAX_KIDS ? 'Lago cheio de filhotes' : (L.inc !== null ? 'Chocando…' : `Chocar 1 ovo (você tem ${L.eggs})`);

  // filhotes
  const kb = $('#lkKids');
  const sig = L.kids.map((k) => k.n + k.k).join('|');
  if (kb.dataset.sig !== sig) {
    kb.dataset.sig = sig;
    kb.innerHTML = L.kids.length
      ? L.kids.map((k) => `<span class="kidchip"><span class="kav">${kidSvg(k.k)}</span><b>${k.n}</b><span class="muted">${k.k === 'p' ? 'patinho' : 'marrequinho'}</span></span>`).join('')
      : '<p class="muted">Ainda não há filhotes. Choque um ovo de pata!</p>';
  }
  $('#lkStat').textContent = `Ovos botados: ${L.laid} · Filhotes nascidos: ${L.hatched} · Filhotes que se foram: ${L.lost}`;
  renderLakeLife();
}

// conquistas do lago (entram na lista do game.js)
const LAKE_ACH = [
  ['lkFound', 'Descobridora do lago', (s) => s.lk.found, 8],
  ['lkEgg1', 'Primeiro ovo de pata', (s) => s.lk.laid >= 1, 4],
  ['lkKid1', 'Primeiro patinho', (s) => s.lk.hatched >= 1, 6],
  ['lkKid4', 'Fila indiana: 4 filhotes', (s) => s.lk.kids.length >= 4, 14],
  ['lkKid7', 'Lagoa lotada: 7 filhotes', (s) => s.lk.kids.length >= 7, 32],
  ['lkClean10', 'Lago de cartão-postal', (s) => s.lk.cleaned >= 10, 12],
  ['lkSwim10', 'Nado sincronizado', (s) => s.lk.plays >= 10, 10],
  ['lkBoth', 'Dois mundos: 3 pintinhos e 3 filhotes', (s) => s.chicks.length >= 3 && s.lk.kids.length >= 3, 22]
];
