'use strict';

/* ---------- utilitários ---------- */
const $ = (sel, el = document) => el.querySelector(sel);
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const mk = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
};

/* ---------- constantes de jogo ---------- */
const SAVE_KEY = 'poleiro.v1';
let resetting = false;   // durante o recomeço, nada mais é salvo
const KEYS = ['food', 'water', 'love', 'clean'];
// Tempo para esvaziar (100% a 0%): poleiro 10 min, carinho 2x mais (20 min),
// água 2x o carinho (40 min) e comida 3x a água (2 h)
const CLEAN_SECS = 90;   // em segundos de jogo (1 dia = 360 s): poleiro 1/4 de dia, carinho 1/2, água 1 dia, comida 3 dias
const DECAY = { // pontos por segundo
  clean: 100 / CLEAN_SECS,
  love: 100 / (2 * CLEAN_SECS),
  water: 100 / (4 * CLEAN_SECS),
  food: 100 / (12 * CLEAN_SECS)
};
const DIRTY_AT = 70;       // poleiro abaixo disso ao amanhecer = noite suja
const DEATH_AT = 50;       // 2 noites sujas seguidas e poleiro neste nível ou pior = risco de morte
const AWAY_NIGHTS = 0;     // fração das noites com o jogo fechado que contam para doenças (0 = nenhuma)
const GAIN = { food: 30, water: 35, love: 26, clean: 40 };
const NEG_LIMIT = 270;     // 3/4 do tempo da água (no Dia real, 18 h) com fome ou sede e a família vai embora
const NEG_LOW = 20;        // abaixo disso (%) conta como fome ou sede
const AWAY_NEG = 1;        // peso do tempo com o jogo fechado (1 = conta inteiro, 0 = não conta)
const LAY_SECS = 70;       // tempo de cuidado bom para um ovo
const INCUBATE_SECS = 60;  // tempo para chocar

// ciclo do dia (em segundos de jogo): dia, entardecer, noite, amanhecer
const DAY_LEN = 360;
const phaseOf = (c) => (c < 210 ? 'day' : c < 240 ? 'dusk' : c < 330 ? 'night' : 'dawn');
const PHASE_NAME = { day: 'Dia', dusk: 'Entardecer', night: 'Noite', dawn: 'Amanhecer' };
const PHASE_END = { day: 210, dusk: 240, night: 330, dawn: 360 };

/* ---------- ritmo do dia ----------
   O jogo inteiro roda em "segundos de jogo" (um dia = 360 s). O ritmo escolhido diz
   quantos segundos reais dura esse dia: TS = segundos reais por segundo de jogo.
   Comida, água, ovos, visitas e o prazo de abandono acompanham o dia na mesma proporção. */
const PACES = [
  { id: 'dia', name: 'Dia real', tag: '24 h', secs: 86400, std: true, desc: 'Padrão. Para quem tem pouco tempo: uma visita por dia basta.' },
  { id: 'desmotivado', name: 'Desmotivado', tag: '12 h', secs: 43200, desc: 'Poucas visitas por dia, mas o sítio anda um pouco mais.' },
  { id: 'motivado', name: 'Motivado', tag: '4 h', secs: 14400, desc: 'Para quem passa no jogo várias vezes por dia.' },
  { id: 'acelerado', name: 'Acelerado', tag: '1 h', secs: 3600, desc: 'O sítio corre: o dia dura uma hora e há sempre algo a fazer.' }
];
const PACE_KEY = 'poleiro.pace';
let paceId = 'dia';
try { const v = localStorage.getItem(PACE_KEY); if (PACES.some((x) => x.id === v)) paceId = v; } catch (e) { /* ignora */ }
// ?day=360 (segundos reais por dia) serve só para testes
const dayOverride = (() => { const v = +new URLSearchParams(location.search).get('day'); return v > 0 ? v : 0; })();
const paceSecs = () => dayOverride || PACES.find((x) => x.id === paceId).secs;
let TS = paceSecs() / DAY_LEN;

// durações em segundos reais, para os textos
function fmtLen(sec) {
  sec = Math.max(0, Math.round(sec));
  if (sec < 90) return `${sec} s`;
  if (sec < 5400) return `${Math.round(sec / 60)} min`;
  if (sec < 172800) { const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60 / 5) * 5; return m && m < 60 ? `${h} h ${m} min` : `${m === 60 ? h + 1 : h} h`; }
  const d = Math.floor(sec / 86400), h = Math.round((sec % 86400) / 3600);
  return h ? `${d} dias e ${h} h` : `${d} dias`;
}
function fmtClock(sec) {
  sec = Math.max(0, Math.ceil(sec));
  if (sec >= 3600) { const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60); return `${h} h ${String(m).padStart(2, '0')} min`; }
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}
const CHICK_NAMES = ['Fubá', 'Canjica', 'Paçoca', 'Cocada', 'Brigadeiro', 'Pamonha', 'Tapioca', 'Quindim'];

const HENS = [
  { id: 'clotilde', name: 'Dona Clotilde', breed: 'Caipira Carijó', body: '#A85D1F', dark: '#7A4412', tile: '#FCE9B8' },
  { id: 'pipoca', name: 'Pipoca', breed: 'Garnisé Sedosa', body: '#FFFFFF', dark: '#E4DED0', tile: '#DCEBD6' },
  { id: 'mel', name: 'Mel', breed: 'Rhode Island', body: '#8E3A22', dark: '#5E1F14', tile: '#F8DCD6' },
  { id: 'jujuba', name: 'Jujuba', breed: 'Pedrês', body: '#7C8794', dark: '#4E5966', tile: '#DDE8F3' }
];

/* ---------- desenhos (SVG) ---------- */
const henSvg = (h) => `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M88 66q22-8 20-36-14 8-26 20z" fill="${h.dark}"/><ellipse cx="58" cy="76" rx="38" ry="29" fill="${h.body}"/><circle cx="36" cy="46" r="18" fill="${h.body}"/><path d="M28 31q2-12 9-5 3-10 9-1 6-4 5 6z" fill="#C23A30"/><path d="M19 48l-13 5 13 5z" fill="#F2B01E"/><ellipse cx="25" cy="61" rx="3.2" ry="5.5" fill="#C23A30"/><g class="eye"><circle cx="31" cy="44" r="2.8" fill="#1F2A1E"/></g><path d="M46 70q16-4 24 8-14 12-26 0z" fill="${h.dark}"/><path d="M52 104v11M68 104v11" stroke="#E0A020" stroke-width="3.5" stroke-linecap="round"/></svg>`;
const chickSvg = '<svg viewBox="0 0 60 60" aria-hidden="true"><ellipse cx="32" cy="40" rx="16" ry="13" fill="#F9D34A"/><circle cx="24" cy="26" r="12" fill="#F9D34A"/><path d="M13 27l-8 3 8 3z" fill="#F29A1E"/><circle cx="21" cy="24" r="2.3" fill="#1F2A1E"/><path d="M34 38q8-2 11 4-8 5-13-1z" fill="#E8B923"/><path d="M28 52v6M38 52v6" stroke="#F29A1E" stroke-width="3" stroke-linecap="round"/></svg>';
const eggSvg = '<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 2c5 0 9 8 9 15a9 9 0 0 1-18 0C3 10 7 2 12 2z" fill="#FFF3DC" stroke="#C9B48A" stroke-width="1.5"/></svg>';
const nestSvg = '<svg viewBox="0 0 100 44" aria-hidden="true"><ellipse cx="50" cy="26" rx="47" ry="15" fill="#B88628"/><ellipse cx="50" cy="24" rx="40" ry="10" fill="#8A6118"/><path d="M4 28q46 26 92 0v6q-46 24-92 0z" fill="#D9A93F"/><path d="M12 30l8 6M30 36l5 6M52 38v6M72 36l-5 6M88 30l-8 6" stroke="#B88628" stroke-width="2" stroke-linecap="round"/></svg>';
const dogSvg = '<svg viewBox="0 0 150 100" aria-hidden="true"><path class="tail" d="M118 52q18-4 22-26" fill="none" stroke="#C98A3E" stroke-width="9" stroke-linecap="round"/><rect x="48" y="40" width="74" height="38" rx="18" fill="#C98A3E"/><path d="M58 78v16M72 78v16M100 78v16M112 78v16" stroke="#C98A3E" stroke-width="10" stroke-linecap="round"/><circle cx="40" cy="42" r="21" fill="#C98A3E"/><ellipse cx="25" cy="50" rx="12" ry="9" fill="#EBC28A"/><circle cx="16" cy="47" r="3.5" fill="#1F2A1E"/><path d="M44 26q14 4 10 28-12 0-16-12z" fill="#8B5A22"/><circle cx="33" cy="38" r="2.8" fill="#1F2A1E"/></svg>';
const catSvg = '<svg viewBox="0 0 100 110" aria-hidden="true"><path class="tail" d="M70 96q28 2 22-28" fill="none" stroke="#9AA5B1" stroke-width="9" stroke-linecap="round"/><ellipse cx="50" cy="78" rx="26" ry="28" fill="#9AA5B1"/><circle cx="50" cy="36" r="20" fill="#9AA5B1"/><path d="M33 26L34 6l14 11zM67 26L66 6 52 17z" fill="#9AA5B1"/><path d="M36 22l.5-9 7 6zM64 22l-.5-9-7 6z" fill="#F0B7B0"/><ellipse cx="42" cy="36" rx="3" ry="4" fill="#1F2A1E"/><ellipse cx="58" cy="36" rx="3" ry="4" fill="#1F2A1E"/><path d="M47 44h6l-3 3z" fill="#E58C84"/><path d="M30 42h-12M30 46l-11 4M70 42h12M70 46l11 4" stroke="#fff" stroke-width="1.4"/><path d="M40 98v8M60 98v8" stroke="#9AA5B1" stroke-width="9" stroke-linecap="round"/></svg>';
const cowSvg = '<svg viewBox="0 0 170 120" aria-hidden="true"><path class="tail" d="M138 44q14 10 8 34" fill="none" stroke="#2B2F33" stroke-width="5" stroke-linecap="round"/><rect x="50" y="34" width="92" height="52" rx="22" fill="#fff" stroke="#C9D2C2" stroke-width="2"/><ellipse cx="90" cy="52" rx="12" ry="9" fill="#2B2F33"/><ellipse cx="122" cy="72" rx="10" ry="8" fill="#2B2F33"/><path d="M62 84v26M78 84v26M114 84v26M130 84v26" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M62 104v6M78 104v6M114 104v6M130 104v6" stroke="#2B2F33" stroke-width="12" stroke-linecap="round"/><rect x="14" y="38" width="46" height="42" rx="18" fill="#fff" stroke="#C9D2C2" stroke-width="2"/><ellipse cx="26" cy="68" rx="15" ry="11" fill="#F0B7B0"/><circle cx="21" cy="68" r="2.4" fill="#1F2A1E"/><circle cx="31" cy="68" r="2.4" fill="#1F2A1E"/><circle cx="34" cy="50" r="2.8" fill="#1F2A1E"/><path d="M24 40l-6-12M48 40l6-12" stroke="#E8D9A8" stroke-width="5" stroke-linecap="round"/><ellipse cx="58" cy="46" rx="9" ry="5" fill="#2B2F33"/></svg>';

const roosterSvg = '<svg viewBox="0 0 130 130" aria-hidden="true"><path d="M92 76q6-40 32-54-1 24-12 44z" fill="#1F6F5B"/><path d="M90 80q14-34 34-34-8 20-24 44z" fill="#C23A30"/><path d="M88 82q22-22 38-14-14 22-34 28z" fill="#2F5D8A"/><ellipse cx="62" cy="84" rx="38" ry="30" fill="#C8641E"/><path d="M42 66q-8-18 2-34l14 8q-4 18 4 36z" fill="#D9772B"/><circle cx="36" cy="40" r="17" fill="#D9772B"/><path d="M26 26q0-14 9-8 3-10 10-2 7-4 7 8-1 6-12 7z" fill="#C23A30"/><path d="M19 42l-14 6 14 5z" fill="#F2B01E"/><ellipse cx="25" cy="58" rx="4" ry="8" fill="#C23A30"/><g class="eye"><circle cx="30" cy="38" r="3" fill="#1F2A1E"/></g><path d="M48 78q18-6 28 8-16 14-30 0z" fill="#8A3F12"/><path d="M56 112v14M74 112v14" stroke="#E0A020" stroke-width="4" stroke-linecap="round"/></svg>';
const horseSvg = '<svg viewBox="0 0 190 150" aria-hidden="true"><path class="tail" d="M156 58q26 6 20 48-8-26-24-30z" fill="#3B2412"/><rect x="60" y="48" width="104" height="50" rx="24" fill="#8B5A2B"/><path d="M66 100v38M84 100v38M140 100v38M156 100v38" stroke="#8B5A2B" stroke-width="12" stroke-linecap="round"/><path d="M66 130v8M84 130v8M140 130v8M156 130v8" stroke="#2B1A0D" stroke-width="12" stroke-linecap="round"/><path d="M62 62L48 22l24-6 22 34z" fill="#8B5A2B"/><rect x="14" y="24" width="50" height="22" rx="11" fill="#8B5A2B" transform="rotate(-35 39 35)"/><path d="M54 18q4-12 14-8-2 8-6 12z" fill="#8B5A2B"/><path d="M70 16q10 10 12 34l-8-2q-2-16-10-26z" fill="#3B2412"/><circle cx="50" cy="26" r="2.6" fill="#1F2A1E"/><ellipse cx="17" cy="48" rx="2.4" ry="1.8" fill="#2B1A0D"/></svg>';
const pigSvg = '<svg viewBox="0 0 130 100" aria-hidden="true"><path class="tail" d="M112 46q14-6 10 6-4 8-12 2" fill="none" stroke="#EE9A98" stroke-width="5" stroke-linecap="round"/><ellipse cx="70" cy="56" rx="44" ry="28" fill="#F5B8B4"/><path d="M52 78v14M76 78v14M96 76v14M32 76v14" stroke="#F5B8B4" stroke-width="12" stroke-linecap="round"/><path d="M52 88v4M76 88v4M96 86v4M32 86v4" stroke="#B9645F" stroke-width="12" stroke-linecap="round"/><circle cx="30" cy="50" r="22" fill="#F5B8B4"/><path d="M34 32q18-6 20 12-12 2-20-4z" fill="#E88F8B"/><ellipse cx="14" cy="56" rx="11" ry="9" fill="#EE9A98"/><circle cx="11" cy="55" r="2" fill="#7A2B27"/><circle cx="18" cy="55" r="2" fill="#7A2B27"/><circle cx="26" cy="44" r="2.8" fill="#1F2A1E"/></svg>';

const hawkSvg = '<svg viewBox="0 0 170 90" aria-hidden="true"><path d="M70 48Q38 14 4 26Q40 32 68 56z" fill="#5A3B1F"/><path d="M96 48Q128 12 166 22Q128 32 98 56z" fill="#5A3B1F"/><path d="M96 46l30-6-2 16-28-2z" fill="#6B4A2B"/><ellipse cx="82" cy="52" rx="26" ry="11" fill="#7A5632"/><ellipse cx="80" cy="56" rx="17" ry="6" fill="#E9D8B4"/><circle cx="56" cy="46" r="9" fill="#8A6438"/><path d="M48 46l-12 5 12 3z" fill="#F2B01E"/><circle cx="53" cy="44" r="2.2" fill="#1F2A1E"/></svg>';
const lizardSvg = '<svg viewBox="0 0 170 60" aria-hidden="true"><path d="M126 34q24 0 38 12" fill="none" stroke="#5E7D3A" stroke-width="8" stroke-linecap="round"/><ellipse cx="84" cy="34" rx="46" ry="13" fill="#6B8E3F"/><ellipse cx="30" cy="32" rx="18" ry="10" fill="#7A9B4A"/><path d="M52 40l-6 14M66 42l-4 12M104 42l6 12M120 40l8 12" stroke="#5E7D3A" stroke-width="6" stroke-linecap="round"/><circle cx="24" cy="28" r="2.4" fill="#1F2A1E"/><path d="M12 34l-9-1M12 34l-9 4" stroke="#C23A30" stroke-width="1.6" stroke-linecap="round"/><circle cx="70" cy="30" r="3" fill="#4C6A2B"/><circle cx="90" cy="36" r="3.4" fill="#4C6A2B"/><circle cx="108" cy="31" r="2.6" fill="#4C6A2B"/></svg>';

/* ---------- amigos e conquistas ---------- */
const FRIENDS = [
  { id: 'dog', name: 'Caramelo', kind: 'Cachorro', svg: dogSvg, w: 26, x: 85, y: 89,
    ok: (s) => s.laid >= 1, hint: 'Aparece depois do 1º ovo',
    perk: 'Vigia o galinheiro: o carinho dura mais e, quando está no sítio, ele espanta metade dos gaviões.' },
  { id: 'rooster', name: 'Seu Galdino', kind: 'Galo', svg: roosterSvg, w: 22, x: 58, y: 82, roam: [30, 80],
    ok: (s) => s.laid >= 2, hint: 'Aparece depois do 2º ovo',
    perk: 'Todo ovo choca mais rápido. Dorme no poleiro e, quando está no sítio, avisa do gavião.' },
  { id: 'cat', name: 'Mingau', kind: 'Gato', svg: catSvg, w: 13, x: 23, y: 31,
    ok: (s) => s.laid >= 3, hint: 'Aparece depois do 3º ovo',
    perk: 'Caça ratos: a comida dura mais.' },
  { id: 'cow', name: 'Mimosa', kind: 'Vaca', svg: cowSvg, w: 32, x: 83, y: 66,
    ok: (s) => s.hatched >= 1, hint: 'Aparece depois do 1º pintinho',
    perk: 'Pasto fresco: os ovos saem mais rápido.' },
  { id: 'horse', name: 'Pampa', kind: 'Cavalo', svg: horseSvg, w: 30, x: 47, y: 61,
    ok: (s) => s.hatched >= 2, hint: 'Aparece depois do 2º pintinho',
    perk: 'Bebedouro sempre cheio: a água dura mais.' },
  { id: 'pig', name: 'Torresmo', kind: 'Porco', svg: pigSvg, w: 17, x: 13, y: 77,
    ok: (s) => Object.values(s.fr).filter((x) => x.f).length >= 2, hint: 'Aparece quando você tiver 2 amigos',
    perk: 'Fuça o terreiro: o poleiro suja mais devagar.' }
];
const ACH = [
  ['egg1', 'Primeiro ovo', (s) => s.laid >= 1, 3],
  ['egg5', '5 ovos', (s) => s.laid >= 5, 5],
  ['egg25', 'Fábrica de omelete', (s) => s.laid >= 25, 14],
  ['chick1', 'Primeiro pintinho', (s) => s.hatched >= 1, 5],
  ['chick3', '3 pintinhos', (s) => s.hatched >= 3, 8],
  ['dog', 'Amiga do Caramelo', (s) => s.fr.dog.f, 6],
  ['cat', 'Amiga do Mingau', (s) => s.fr.cat.f, 6],
  ['cow', 'Amiga da Mimosa', (s) => s.fr.cow.f, 6],
  ['rooster', 'Amiga do Seu Galdino', (s) => s.fr.rooster.f, 6],
  ['horse', 'Amiga do Pampa', (s) => s.fr.horse.f, 6],
  ['pig', 'Amiga do Torresmo', (s) => s.fr.pig.f, 6],
  ['fr3', 'Turma de 3 amigos', (s) => nFriends() >= 3, 10],
  ['all', 'Sítio completo', (s) => FRIENDS.every((f) => s.fr[f.id].f), 25],
  ['alive3', 'Ninhada de 3 vivos', (s) => s.chicks.length >= 3, 8],
  ['alive5', 'Creche lotada: 5 vivos', (s) => s.chicks.length >= 5, 16],
  ['alive8', 'Escola de samba: 8 vivos', (s) => s.chicks.length >= 8, 30],
  ['night1', 'Primeira noite segura', (s) => s.nights >= 1, 4],
  ['night10', 'Dez noites sem susto', (s) => s.nights >= 10, 18],
  ['guard', 'Guardiã do sítio', (s) => s.scared >= 3, 8],
  ['day10', '10 dias de sítio', (s) => s.dn >= 10, 8],
  ['day30', 'Veterana: 30 dias', (s) => s.dn >= 30, 25],
  ['seasons', 'Passou por todas as estações', (s) => s.ss.length >= 4, 30],
  ['tree2', 'Deu sombra', (s) => s.tree.st >= 2, 6],
  ['tree4', 'Árvore frondosa', (s) => s.tree.st >= 4, 20],
  ['weed10', 'Capinadora de respeito', (s) => s.weeded >= 10, 10],
  ['fruit6', 'Dona da quitanda', (s) => s.tree.h >= 6, 12],
  ['goals10', '10 metas cumpridas', (s) => s.gd >= 10, 12],
  ['goals40', 'Funcionária do mês', (s) => s.gd >= 40, 30],
  ['up1', 'Primeira reforma', (s) => nUps() >= 1, 5],
  ['up10', 'Dez melhorias: obra concluída', (s) => nUps() >= 10, 40],
  ['up20', 'Galinheiro dos sonhos', (s) => nUps() >= 20, 120],
  ['adulta', 'Já é adulta', (s) => s.age >= 12, 10],
  ['idosa', 'Melhor idade', (s) => s.age >= 90, 40],
  ...LAKE_ACH,
  ...LAKE_ACH2
];

/* ---------- estado e persistência ---------- */
let s = null;       // estado salvo
let henDef = null;
let ui = {};        // referências de DOM
let tickN = 0, talkT = 0, prevSit = null;
const cool = {};

// p: amizade (0-100) · f: já é amigo · v: fica no sítio até · w: volta em · b: vínculo do amigo
const fr0 = () => ({ p: 0, f: false, v: 0, w: 0, b: 100 });
const fresh = (hen, name) => ({
  v: 1, hen, name,
  stats: { food: 80, water: 80, love: 70, clean: 90 },
  lay: 0, nest: 0, eggs: 0, laid: 0, hatched: 0,
  inc: null, chicks: [],
  fr: {
    dog: fr0(), rooster: fr0(), cat: fr0(), cow: fr0(), horse: fr0(), pig: fr0()
  },
  ach: {}, last: Date.now(), gms: Date.now(),
  clock: 0, inside: false, lost: 0, scared: 0, nights: 0,
  neg: 0, gone: null, fled: 0,
  dirtyN: 0, hs: null, cs: false,
  bl: 0, bh: 0, bg: 0,   // segundos restantes de aceleração: geral, choco e postura
  dr: 2,   // versão das taxas de fome e sede (saves antigos são convertidos ao carregar)
  age: 0, stg: 0,
  ...farm0()
});

// o sítio em si (continua quando chega uma nova galinha)
function farm0() {
  const s0 = seasonFromDate();
  return {
    coins: 0, earned: 0, up: {}, dn: 0, dacc: 0, s0, se: s0, ss: [s0],
    wx: 'sun', wxd: 'sun', rainAt: null, rainLeft: 0, rainDur: 0, wxNext: rollWx(SEASONS[s0].id),
    tree: { st: 0, g: 0, w: 70, fruit: 0, h: 0 }, weeds: 10, weeded: 0,
    goals: [], gdone: {}, dc: freshDc(), gd: 0,
    lk: lake0()
  };
}

// nova galinha: o sítio, os amigos e as conquistas continuam
function nextHen(prev, hen, name) {
  const n = fresh(hen, name);
  n.fr = prev.fr;
  for (const id of Object.keys(n.fr)) { n.fr[id].v = 0; n.fr[id].w = 0; }
  n.ach = prev.ach; n.laid = prev.laid; n.hatched = prev.hatched;
  n.nights = prev.nights; n.scared = prev.scared; n.lost = prev.lost;
  n.fled = (prev.fled || 0) + 1;
  for (const k of Object.keys(farm0())) n[k] = prev[k];
  return n;
}

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || o.v !== 1 || !HENS.some((h) => h.id === o.hen)) return null;
    const defs = fresh(o.hen, o.name);
    const merged = Object.assign({}, defs, o);
    // jogos salvos em versões antigas ganham os bichos novos
    merged.fr = {};
    for (const id of Object.keys(defs.fr)) merged.fr[id] = Object.assign({}, defs.fr[id], (o.fr || {})[id] || {});
    merged.stats = Object.assign({}, defs.stats, o.stats || {});
    if (merged.wx === 'rain' && !(merged.rainLeft > 0)) merged.wx = merged.wxd || 'cloud';
    if (!o.dr) { merged.neg = (o.neg || 0) * 0.15; merged.dr = 2; }   // prazos de abandono ficaram 6,7x mais curtos
    merged.tree = Object.assign({}, defs.tree, o.tree || {});
    merged.up = Object.assign({}, o.up || {});
    merged.dc = Object.assign({}, defs.dc, o.dc || {});
    merged.dc.a = Object.assign({}, defs.dc.a, (o.dc || {}).a || {});
    merged.gdone = Object.assign({}, o.gdone || {});
    merged.lk = Object.assign({}, defs.lk, o.lk || {});
    merged.lk.stats = Object.assign({}, defs.lk.stats, (o.lk || {}).stats || {});
    merged.lk.kids = Array.isArray((o.lk || {}).kids) ? o.lk.kids.filter((k) => k && k.n) : [];
    merged.lk.fr = {};
    for (const id of Object.keys(defs.lk.fr)) merged.lk.fr[id] = Object.assign({}, defs.lk.fr[id], ((o.lk || {}).fr || {})[id] || {});
    merged.ss = Array.isArray(o.ss) ? o.ss : defs.ss;
    merged.goals = Array.isArray(o.goals) ? o.goals.filter((id) => GOAL_BY[id]) : [];
    return merged;
  } catch (e) { return null; }
}
function save() {
  if (resetting) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* modo privado */ }
}

/* ---------- regras ---------- */
const hasPerk = (id) => s.fr[id].f;
const avg = () => KEYS.reduce((a, k) => a + s.stats[k], 0) / KEYS.length;
const isGood = () => KEYS.every((k) => s.stats[k] >= 30) && avg() >= 55;
// multiplicadores de aceleração do instante (ver tick): geral, choco e postura
let ex = { all: 1, hatch: 1, lay: 1, lhatch: 1, llay: 1 };
const layNeed = () => (hasPerk('cow') ? LAY_SECS * 0.8 : LAY_SECS) * worldMods().lay;
const incSecs = () => (hasPerk('rooster') ? INCUBATE_SECS * 0.67 : INCUBATE_SECS);
const visiting = (id) => s.fr[id].v > s.gms && !s.fr[id].f;
// o galo amigo é o único que dorme no poleiro à noite
const sleepsHere = (id) => id === 'rooster' && s.fr.rooster.f && phaseOf(s.clock) === 'night';
const here = (id) => s.fr[id].v > s.gms || sleepsHere(id);
const bond = (id) => (s.fr[id].f ? s.fr[id].b : s.fr[id].p);
// quanto mais vínculo, mais tempo no sítio e menos tempo fora
const staySecs = (id) => (45 + 0.35 * bond(id)) * rnd(0.85, 1.15);
const awaySecs = (id) => (150 - 125 * bond(id) / 100) * rnd(0.75, 1.25);

function advance(dt) {
  const out = { away: dt > 20, eggs: 0, hatched: 0, failed: 0 };
  if (!(dt > 0)) return out;
  s.gms += dt * 1000;   // relógio do jogo (visitas dos amigos)
  const eff = Math.min(dt, 1200);
  const wasGood = isGood();

  // relógio do dia: longe do jogo ele segue andando, mas sem invasores e sem noite em claro
  const clock0 = s.clock, clean0 = s.stats.clean;
  const oldPhase = phaseOf(s.clock);
  let wrapped = false;
  if (out.away) {
    s.clock = (s.clock + dt) % DAY_LEN;
    if (phaseOf(s.clock) === 'night') s.clock = 330; // a noite passou enquanto você estava fora
    if (s.inside && (phaseOf(s.clock) === 'day' || phaseOf(s.clock) === 'dawn')) {
      s.inside = false;   // amanheceu enquanto você estava fora: o poleiro foi aberto
      (ui.chickEls || []).forEach((c) => c.classList.remove('inside'));
    }
    cancelEvents();
  }
  else { wrapped = s.clock + dt >= DAY_LEN; s.clock = (s.clock + dt) % DAY_LEN; }
  const newPhase = phaseOf(s.clock);
  if (!out.away && newPhase !== oldPhase) onPhase(newPhase);
  rainStep(dt, out.away);
  const wm = worldMods();
  const mult = {
    food: (hasPerk('cat') ? 0.6 : 1) * wm.food,
    water: (hasPerk('horse') ? 0.6 : 1) * wm.water,
    love: (hasPerk('dog') ? 0.6 : 1) * wm.love,
    clean: (hasPerk('pig') ? 0.6 : 1) * wm.clean
  };

  // dias do sítio, idade, clima e plantas
  s.age += dt * (out.away ? AWAY_TIME : 1) / DAY_LEN;
  worldTick(dt, out.away, wm);
  let days = 0;
  if (out.away) { s.dacc += dt * AWAY_TIME / DAY_LEN; days = Math.floor(s.dacc); s.dacc -= days; }
  else if (wrapped) days = 1;
  if (days > 0) { s.dn += days; newDay(!out.away); }

  // fome ou sede por muito tempo: conta desde que comida ou água passaram de NEG_LOW
  {
    const tLow = Math.min(...['food', 'water'].map((k) => (s.stats[k] < NEG_LOW ? 0 : (s.stats[k] - NEG_LOW) / (DECAY[k] * mult[k]))));
    const w = out.away ? AWAY_NEG : 1;
    if (tLow <= 0) s.neg += dt * w;
    else s.neg = tLow < dt ? (dt - tLow) * w : 0;
  }

  for (const k of KEYS) {
    s.stats[k] = Math.max(0, s.stats[k] - DECAY[k] * (mult[k] || 1) * dt);
  }
  if (out.away && AWAY_NIGHTS > 0) awayNights(clock0, dt, clean0, mult.clean);

  if (s.inc !== null) {
    s.inc += dt * ex.hatch * 100 / incSecs();
    if (s.inc >= 100) { if (hatch()) out.hatched++; else out.failed++; }
  } else if (wasGood && !(s.hs && s.hs.stage === 'weak')) {
    s.lay += out.away ? eff * 0.5 : dt * ex.lay;
    const need = layNeed();
    while (s.lay >= need) {
      s.lay -= need;
      if (s.nest < nestMax()) { s.nest++; s.laid++; s.dc.laid++; out.eggs++; } else { s.lay = 0; }
    }
  }

  updateFriends(dt, out.away);
  lakeAdvance(dt, out.away);
  return out;
}

function updateFriends(dt, away) {
  const now = s.gms;
  const ph = phaseOf(s.clock);
  const nightish = ph === 'dusk' || ph === 'night';
  const dawnMs = nightish ? Math.max(0, 330 - s.clock) * 1000 : 0; // até o amanhecer
  const goesAway = (id) => { s.fr[id].v = 0; s.fr[id].w = now + dawnMs + awaySecs(id) * 1000; };

  for (const f of FRIENDS) {
    const st = s.fr[f.id];
    const sleeps = f.id === 'rooster' && st.f;
    // o vínculo esfria se você não brinca com o amigo
    if (st.f && !away) st.b = Math.max(20, st.b - dt / 10);

    // acabou o tempo no sítio
    if (st.v && st.v <= now) {
      st.v = 0;
      if (!away && !st.f) toast(`${f.name} foi embora, mas volta em breve.`);
      if (sleeps && nightish) st.w = 0; else goesAway(f.id);
    }
    if (away) continue;

    // anoitecer: todos vão para casa, menos o galo amigo
    if (st.v > now) {
      if (!sleeps && nightish && (ph === 'night' || Math.random() < dt / 10)) {
        if (st.f) friendSay(f.id, 'Boa noite!');
        goesAway(f.id);
      }
      continue;
    }
    if (!(st.f || f.ok(s))) continue;
    if (nightish) {
      if (st.w && st.w < now + dawnMs) st.w = now + dawnMs + awaySecs(f.id) * 1000;
      continue;
    }

    // volta sozinho, em hora aleatória (mais cedo quanto maior a amizade)
    if (raining()) continue;   // ninguém sai de casa na chuva
    if (!st.w) { st.w = now + (st.f ? rnd(6, 50) : rnd(6, 20)) * 1000; continue; }
    if (now < st.w) continue;
    if (!st.f && FRIENDS.some((g) => g.id !== f.id && visiting(g.id))) continue;
    st.v = now + staySecs(f.id) * 1000;
    st.w = 0;
    s.dc.visits++;
    if (st.f) friendSay(f.id, pick(['Oi!', 'Voltei!', 'Cheguei!']));
    else toast(`${f.name} apareceu no sítio! Toque nele para brincar.`);
  }
}

function hatch() {
  s.inc = null;
  // sem galo, só metade dos ovos é fértil
  if (!hasPerk('rooster') && Math.random() < 0.5) {
    toast('Esse ovo não era fértil. Um galo ajudaria!', 3500);
    return false;
  }
  if (s.chicks.length < maxChicks()) {
    const name = CHICK_NAMES.find((n) => !s.chicks.includes(n)) || 'Piu';
    s.chicks.push(name);
    s.hatched++; s.dc.hatched++;
    toast(`Nasceu o pintinho ${name}!`);
    syncChicks();
    return true;
  }
  return false;
}

function checkAch() {
  for (const [id, label, fn, coins] of ACH) {
    if (!s.ach[id] && fn(s)) { s.ach[id] = 1; gain(coins, `conquista "${label}"!`); }
  }
}

/* ---------- ações do jogador ---------- */
const SAY = {
  food: 'Nham, milho!', water: 'Glub glub!', love: 'Cócó-có! Que carinho!', clean: 'Poleiro limpinho!'
};
const NEED = {
  food: 'Tô com fome!', water: 'Quero água!', love: 'Preciso de carinho…', clean: 'Esse poleiro tá sujo!'
};
const IDLE = ['Cócó-có!', 'Que dia bonito!', 'Gosto daqui.', 'Será que sai um ovo?'];

function act(key) {
  const now = Date.now();
  if (cool[key] && now < cool[key]) return;
  if (s.stats[key] >= 90) { say('Já estou satisfeita!'); return; }
  s.stats[key] = clamp(s.stats[key] + GAIN[key]);
  s.dc.a[key]++;
  if (raining()) s.dc.rainAct++;
  cool[key] = now + 900;
  say(SAY[key]);
  pop(`+${GAIN[key]}`);
  buzz();
  render(); checkGoals();
}

function collect() {
  if (s.nest <= 0) return;
  const n = s.nest;
  s.eggs += n; s.nest = 0;
  s.dc.eggs += n;
  toast(n === 1 ? 'Você coletou 1 ovo!' : `Você coletou ${n} ovos!`);
  buzz();
  render(); save();
}

function startHatch() {
  if (s.eggs < 1 || s.inc !== null || s.chicks.length >= maxChicks()) return;
  s.eggs--; s.inc = 0;
  say('Vou chocar com carinho…');
  toast('Ela está chocando. Volte em cerca de 1 minuto!');
  render(); save();
}

function play(id) {
  const f = FRIENDS.find((x) => x.id === id);
  const st = s.fr[id];
  if (!here(id)) return;
  if (raining()) { say('Está chovendo! O pessoal está abrigado no poleiro.'); return; }
  const now = Date.now();
  if (cool.play && now < cool.play) return;
  if (s.stats.love < 40) { say('Estou triste demais para brincar…'); return; }
  cool.play = now + 1200;
  s.dc.plays++;
  // brincar também faz o bicho ficar mais tempo no sítio
  if (st.v > s.gms) st.v = Math.min(st.v + 8000, s.gms + 90000);
  if (st.f) {
    st.b = clamp(st.b + 15);
    s.stats.love = clamp(s.stats.love + 8);
    say(`Que festa com ${f.name}!`);
    pop('+8');
  } else {
    st.p = clamp(st.p + 20);
    if (st.p >= 100) {
      st.f = true; st.b = 100; s.dc.newFriend++;
      toast(`${s.name} e ${f.name} agora são amigos! ${f.perk}`);
    } else {
      say(`${f.name} gostou de brincar!`);
      pop('amizade +');
    }
  }
  buzz();
  checkAch(); render(); save();
}

function buzz() { try { navigator.vibrate && navigator.vibrate(15); } catch (e) { /* ignora */ } }

/* ---------- cena ---------- */
let toastT = 0, sayT = 0, toastBusy = false;
const toastQ = [];
function toast(msg, ms = 2800) {
  // fila: mensagens aparecem uma de cada vez
  if (toastQ.length < 4) toastQ.push([msg, ms]);
  if (!toastBusy) nextToast();
}
function nextToast() {
  const t = $('#toast');
  const item = toastQ.shift();
  if (!item) { toastBusy = false; return; }
  toastBusy = true;
  t.textContent = item[0];
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => {
    t.classList.remove('show');
    setTimeout(nextToast, 300);
  }, toastQ.length ? Math.min(item[1], 2000) : item[1]);
}
function say(msg, ms = 2600) {
  if (!ui.bubble) return;
  ui.bubble.textContent = msg;
  ui.bubble.classList.add('on');
  clearTimeout(sayT);
  sayT = setTimeout(() => ui.bubble.classList.remove('on'), ms);
}
function pop(text) {
  const p = mk('span', 'pop', text);
  p.style.left = ui.hp.x + '%';
  p.style.top = (ui.hp.y - 20) + '%';
  ui.ents.appendChild(p);
  setTimeout(() => p.remove(), 950);
}
function place(el, x, y) {
  const prev = el._x;
  el.style.left = x + '%';
  el.style.top = y + '%';
  el.style.zIndex = Math.round(y * 10);
  const fl = $('.fl', el);
  if (fl && prev != null && x !== prev) fl.classList.toggle('r', x > prev);
  el._x = x;
  el._y = y;
}

function buildScene() {
  const ents = $('#ents');
  ents.innerHTML = '';
  ui.ents = ents;

  // ninho
  const nest = mk('button', 'ent nest', `<span class="eggs"></span>${nestSvg}`);
  nest.style.setProperty('--w', 21);
  nest.setAttribute('aria-label', 'Coletar ovos do ninho');
  place(nest, 21, 91);
  nest.addEventListener('click', collect);
  ents.appendChild(nest);
  ui.eggsEl = $('.eggs', nest);

  // amigos
  ui.friendEls = {};
  for (const f of FRIENDS) {
    const el = mk('button', 'ent friend', `<span class="bubble"></span><span class="fl"><span class="bob">${f.svg}</span></span>`);
    el.style.setProperty('--w', f.w);
    el.setAttribute('aria-label', `Brincar com ${f.name}`);
    place(el, f.x, f.y);
    el.addEventListener('click', () => play(f.id));
    ents.appendChild(el);
    ui.friendEls[f.id] = el;
  }

  // galinha
  const hen = mk('button', 'ent hen', `<span class="bubble"></span><span class="fl"><span class="bob">${henSvg(henDef)}</span></span>`);
  hen.style.setProperty('--w', 26);
  hen.setAttribute('aria-label', `Fazer carinho em ${s.name}`);
  ui.hen = hen;
  ui.bubble = $('.bubble', hen);
  ui.hp = { x: 50, y: 80 };
  place(hen, ui.hp.x, ui.hp.y);
  hen.addEventListener('click', () => act('love'));
  ents.appendChild(hen);

  // inimigos (escondidos até aparecerem)
  const hawk = mk('button', 'ent hawk', `<span class="fl"><span class="bob">${hawkSvg}</span></span>`);
  hawk.style.setProperty('--w', 24);
  hawk.setAttribute('aria-label', 'Espantar o gavião');
  place(hawk, 108, 8);
  hawk.addEventListener('click', () => {
    if (hawk.dataset.state === 'circle') fleeHawk('Você espantou o gavião!', true);
  });
  ents.appendChild(hawk);
  ui.hawk = hawk;
  const liz = mk('div', 'ent lizard', `<span class="fl"><span class="bob">${lizardSvg}</span></span>`);
  liz.style.setProperty('--w', 26);
  place(liz, 108, 88);
  ents.appendChild(liz);
  ui.lizard = liz;

  // pintinhos
  ui.chickEls = [];
  syncChicks();
}

function syncChicks() {
  if (!ui.ents) return;
  while (ui.chickEls.length < s.chicks.length) {
    const name = s.chicks[ui.chickEls.length];
    const c = mk('button', 'ent chick', `<span class="bubble"></span><span class="fl"><span class="bob">${chickSvg}</span></span>`);
    c.style.setProperty('--w', 9);
    c.setAttribute('aria-label', `Pintinho ${name}`);
    c._name = name;
    const b = $('.bubble', c);
    let t = 0;
    c.addEventListener('click', () => {
      b.textContent = `Piu! Sou ${name}`;
      b.classList.add('on');
      clearTimeout(t);
      t = setTimeout(() => b.classList.remove('on'), 1800);
      buzz();
    });
    if (s.inside || raining()) { place(c, 15, 58); c.classList.add('inside'); }
    else place(c, clamp(ui.hp.x + rnd(-8, 8), 10, 90), clamp(ui.hp.y + rnd(1, 5), 72, 93));
    ui.ents.appendChild(c);
    ui.chickEls.push(c);
  }
}

function wander() {
  if (!ui.hen || s.gone) return;
  if (s.inc !== null) {
    ui.hp = { x: 21, y: 87 };
    place(ui.hen, ui.hp.x, ui.hp.y);
  } else if (s.inside && phaseOf(s.clock) === 'night') {
    ui.hp = { x: 25, y: 63 }; // de guarda na porta do poleiro
    place(ui.hen, ui.hp.x, ui.hp.y);
  } else if (raining()) {
    ui.hp = { x: 25, y: 63 }; // na chuva, de guarda na porta do poleiro
    place(ui.hen, ui.hp.x, ui.hp.y);
  } else if (restsInTree()) {
    ui.hp = { x: 67, y: 70 }; // dorme no galho da árvore
    place(ui.hen, ui.hp.x, ui.hp.y);
  } else {
    const rf = refugeSpot();
    ui.hp = rf ? { x: rnd(rf.x0, rf.x1), y: rnd(rf.y0, rf.y1) } : { x: rnd(38, 74), y: rnd(73, 88) };
    place(ui.hen, ui.hp.x, ui.hp.y);
  }
  if (!s.inside && !raining()) for (const c of ui.chickEls) {
    setTimeout(() => {
      const rf = refugeSpot();
      if (rf) place(c, rnd(rf.x0, rf.x1), rnd(rf.y0, rf.y1 + 3));
      else place(c, clamp(ui.hp.x + rnd(-13, 13), 10, 92), clamp(ui.hp.y + rnd(1, 6), 72, 94));
    }, rnd(0, 900));
  }
  // bichos que passeiam pelo terreiro (o galo)
  for (const f of FRIENDS) {
    if (!f.roam || !here(f.id)) continue;
    if (sleepsHere(f.id)) place(ui.friendEls[f.id], 36, 64); // dorme ao lado da porta do poleiro
    else place(ui.friendEls[f.id], rnd(f.roam[0], f.roam[1]), rnd(73, 88));
  }
}

function friendSay(id, msg) {
  const el = ui.friendEls && ui.friendEls[id];
  if (!el) return;
  const b = $('.bubble', el);
  b.textContent = msg;
  b.classList.add('on');
  setTimeout(() => b.classList.remove('on'), 2200);
}

/* ---------- doenças e mortes ---------- */
let pendingEnd = null;

function fleeChick(idx) {
  const el = ui.chickEls[idx];
  s.chicks.splice(idx, 1);
  ui.chickEls.splice(idx, 1);
  if (el) {
    el.classList.remove('inside');
    place(el, 114, clamp(78 + rnd(-6, 10), 72, 94));
    setTimeout(() => el.remove(), 3300);
  }
}

function endNight(clean) {
  const dirty = clean < DIRTY_AT;
  s.dirtyN = dirty ? s.dirtyN + 1 : 0;

  // pintinhos: poleiro sujo adoece, poleiro limpo cura
  if (!s.chicks.length) s.cs = false;
  else if (!dirty) {
    if (s.cs) { s.cs = false; toast('Os pintinhos melhoraram com o poleiro limpo.'); }
  } else {
    if (!s.cs && Math.random() < 0.7) {
      s.cs = true;
      toast('Os pintinhos ficaram doentes: o poleiro estava sujo! Limpe e dê folhas medicinais.', 5000);
    }
    if (s.dirtyN >= 2 && clean <= DEATH_AT && Math.random() < 0.75) {
      const idx = Math.floor(Math.random() * s.chicks.length);
      const nm = s.chicks[idx];
      removeChick(idx);
      s.lost++;
      toast(`${nm} não resistiu à doença. Mantenha o poleiro limpo!`, 5000);
    }
  }

  // galinha: mais resistente, mas pode adoecer e, depois de 4 noites sujas, morrer
  let justSick = false;
  if (dirty && s.dirtyN >= 2 && !s.hs && Math.random() < 0.4) {
    s.hs = { stage: 'sick', treated: 0, miss: 0, given: false };
    justSick = true;
    toast(`${s.name} ficou doente! Dê folhas medicinais, uma vez por dia, por 2 dias.`, 5000);
  }
  if (s.dirtyN >= 4 && clean <= DEATH_AT && Math.random() < 0.5) { pendingEnd = 'dirt'; return; }

  if (s.hs && !justSick) {
    const h = s.hs;
    if (h.given) { h.treated++; h.miss = 0; if (h.stage === 'weak') h.stage = 'sick'; } else h.miss++;
    h.given = false;
    if (h.treated >= (U('horta') ? 1 : 2)) {
      s.hs = null;
      toast(`${s.name} se recuperou!`, 4000);
    } else if (h.miss >= 3) { pendingEnd = 'sick'; return; }
    else if (h.miss >= 2 && h.stage === 'sick') {
      h.stage = 'weak';
      toast(`${s.name} ficou fraca! Dê as folhas medicinais agora ou ela não resiste.`, 5000);
    }
    // com a galinha doente, os pintinhos ficam sem proteção
    if (s.hs && s.chicks.length && !U('portao') && Math.random() < 0.35) {
      const idx = Math.floor(Math.random() * s.chicks.length);
      const nm = s.chicks[idx];
      fleeChick(idx);
      s.lost++;
      toast(`${nm} fugiu em busca de uma galinha saudável.`, 4500);
    }
    if (s.hs && s.chicks.length && Math.random() < 0.25) {
      const idx = Math.floor(Math.random() * s.chicks.length);
      const nm = s.chicks[idx];
      removeChick(idx);
      s.lost++;
      toast(`${nm} foi atacado por um predador: ${s.name} doente não conseguiu protegê-lo.`, 5000);
    }
  }
  save();
}

function awayNights(c0, dt, clean0, cm) {
  const total = c0 + dt;
  const k = total >= 330 ? Math.floor((total - 330) / DAY_LEN) + 1 : 0;
  const m = Math.min(Math.floor(k * AWAY_NIGHTS), 8);
  for (let i = k - m; i < k; i++) {
    endNight(Math.max(0, clean0 - DECAY.clean * cm * (330 + DAY_LEN * i - c0)));
    if (pendingEnd) break;
  }
}

function leaves() {
  const now = Date.now();
  if (cool.leaf && now < cool.leaf) return;
  if (!s.hs && !s.cs) return;
  cool.leaf = now + 900;
  const msg = [];
  if (s.cs) { s.cs = false; msg.push('Os pintinhos comeram as folhas e melhoraram.'); }
  if (s.hs) {
    if (s.hs.given) msg.push(`${s.name} já comeu hoje. Dê de novo amanhã.`);
    else { s.hs.given = true; msg.push(`${s.name} comeu as folhas medicinais. Repita amanhã até se curar.`); }
  }
  say('Folhas amargas… mas fazem bem.');
  toast(msg.join(' '), 4000);
  pop('+saúde');
  buzz(); render(); save();
}

/* ---------- poleiro, gavião e lagarto ---------- */
const ev = { busy: false, hawkIn: rnd(60, 110), lizardIn: null, timers: [] };
const later = (fn, ms) => { const id = setTimeout(fn, ms); ev.timers.push(id); return id; };

function glide(el, x, y, secs, ease, z) {
  el.style.transition = `left ${secs}s ${ease || 'linear'}, top ${secs}s ${ease || 'linear'}, opacity .3s`;
  place(el, x, y);
  if (z) el.style.zIndex = z;
}
function teleport(el, x, y) {
  el.style.transition = 'none';
  place(el, x, y);
  void el.offsetWidth;
  el.style.transition = '';
}

function cancelEvents() {
  cancelLakeEvents();
  ev.timers.forEach(clearTimeout);
  ev.timers = [];
  ev.busy = false;
  ev.lizardIn = null;
  ev.hawkIn = rnd(60, 110);
  if (ui.hawk) { ui.hawk.classList.remove('on'); ui.hawk.dataset.state = 'gone'; }
  if (ui.lizard) ui.lizard.classList.remove('on');
}

function onPhase(p) {
  const n = s.chicks.length;
  if (p === 'dusk' && n && !s.inside) {
    toast('Está anoitecendo! Leve os pintinhos para o poleiro.', 4000);
    say('Vem, pintinhos!');
  }
  if (p === 'night') {
    wander();
    ev.lizardIn = n ? 14 : null;
    if (n && U('lanterna') && Math.random() < 0.4) {
      ev.lizardIn = null;
      toast('Os vaga-lumes da lanterna espantaram o lagarto antes mesmo de ele chegar!', 3500);
    }
    if (n && !s.inside) toast('Anoiteceu! O lagarto vem aí. Recolha os pintinhos!', 4000);
  }
  if (p === 'dusk' && s.stats.clean < DIRTY_AT + 15) {
    toast('Limpe o poleiro antes da noite: sujo, os pintinhos e a galinha podem adoecer.', 4500);
  }
  if (p === 'dawn') endNight(s.stats.clean);
  if (p === 'dawn' && s.inside && s.chicks.length) {
    toast('Amanheceu! A galinha soltou os pintinhos.');
    release();
  }
  economyPhase(p);
  lakeOnPhase(p);
}

// um novo dia no sítio: estação, clima, plantas, mesada e metas novas
function newDay(live) {
  worldNewDay(live);
  economyNewDay();
  if (live) wander();
  save();
}

function threatTick(dt) {
  if (ev.busy) return;
  if (raining()) return;   // com chuva os inimigos ficam em casa
  const p = phaseOf(s.clock);
  if (p === 'night' && ev.lizardIn !== null) {
    ev.lizardIn -= dt;
    if (ev.lizardIn <= 0) { ev.lizardIn = null; if (s.chicks.length) runLizard(); }
    return;
  }
  if (p === 'day') {
    ev.hawkIn -= dt;
    if (ev.hawkIn <= 0) {
      ev.hawkIn = rnd(70, 130) / hawkFreq();
      if (s.chicks.length && !s.inside) runHawk();
    }
  }
}

function gather() {
  if (!s.chicks.length || s.inside) return;
  s.inside = true;
  say('Venham, pintinhos!');
  toast('A galinha está levando os pintinhos para o poleiro.');
  ui.hp = { x: 25, y: 63 };
  place(ui.hen, ui.hp.x, ui.hp.y);
  ui.chickEls.forEach((c, i) => {
    setTimeout(() => place(c, 15 + rnd(-2, 3), 58 + rnd(0, 2)), i * 120);
    setTimeout(() => { if (s.inside) c.classList.add('inside'); }, 3600 + i * 120);
  });
  buzz(); render(); save();
}

function release() {
  if (!s.inside) return;
  s.inside = false;
  ui.chickEls.forEach((c) => c.classList.remove('inside'));
  say('Podem brincar!');
  wander();
  render(); save();
}

// chuva: a família inteira corre para dentro do poleiro (e volta quando passa)
function rainCover(on) {
  if (!ui.chickEls || !ui.hen || s.gone) return;
  if (on) {
    if (ev.busy && ui.hawk && ui.hawk.dataset.state === 'circle') fleeHawk('A chuva espantou o gavião!');
    ui.hp = { x: 25, y: 63 };
    place(ui.hen, ui.hp.x, ui.hp.y);
    say('Corram para dentro!');
    ui.chickEls.forEach((c, i) => {
      setTimeout(() => place(c, 15 + rnd(-2, 3), 58 + rnd(0, 2)), i * 120);
      setTimeout(() => { if (raining()) c.classList.add('inside'); }, 2600 + i * 120);
    });
  } else {
    ui.chickEls.forEach((c) => { if (!s.inside) c.classList.remove('inside'); });
    wander();
  }
  render();
}

function coopToggle() { if (s.inside) release(); else gather(); }

function removeChick(idx) {
  const el = ui.chickEls[idx];
  s.chicks.splice(idx, 1);
  ui.chickEls.splice(idx, 1);
  if (el) { el.classList.add('gone'); setTimeout(() => el.remove(), 500); }
}

function loseChicks(k, who) {
  const n = Math.min(k, s.chicks.length);
  const names = [];
  for (let i = 0; i < n; i++) {
    const idx = Math.floor(Math.random() * s.chicks.length);
    names.push(s.chicks[idx]);
    removeChick(idx);
  }
  if (!n) return;
  s.lost += n;
  toast(`${who} ${names.join(', ')}. Recolha os pintinhos a tempo!`, 4500);
  say('Meus pintinhos!', 3500);
  buzz(); render(); save();
}

function runHawk() {
  ev.busy = true;
  const h = ui.hawk;
  teleport(h, 108, 8);
  h.classList.add('on');
  h.dataset.state = 'circle';
  glide(h, 70, 16, 3, 'ease-in-out', 1500);
  say('Cuidado, gavião!');
  toast('Gavião à vista! Toque nele para espantar ou recolha os pintinhos.', 4000);
  if (hasPerk('rooster') && here('rooster')) friendSay('rooster', 'Cocoricóóó! Gavião!');
  later(() => glide(h, 40, 22, 3, 'ease-in-out', 1500), 3000);
  if (hasPerk('dog') && here('dog') && Math.random() < 0.5) {
    later(() => {
      if (h.dataset.state === 'circle') { friendSay('dog', 'Au au!'); fleeHawk('O Caramelo espantou o gavião!'); }
    }, 4500);
  }
  if (U('sino') && Math.random() < 0.25) {
    later(() => { if (h.dataset.state === 'circle') fleeHawk('Dlin-dlon! O sininho assustou o gavião.'); }, 3500);
  }
  later(diveHawk, 7000);
}

function fleeHawk(msg, byPlayer) {
  const h = ui.hawk;
  h.dataset.state = 'gone';
  glide(h, 112, -6, 1.4, 'ease-in', 1500);
  if (byPlayer) { s.scared++; s.dc.shoo++; checkAch(); render(); save(); }
  if (msg) toast(msg);
  later(() => { h.classList.remove('on'); ev.busy = false; }, 1500);
}

function diveHawk() {
  const h = ui.hawk;
  if (h.dataset.state !== 'circle') return;
  if (s.inside || !s.chicks.length) { fleeHawk('O gavião desistiu: os pintinhos estão no poleiro.'); return; }
  h.dataset.state = 'dive';
  const tgt = ui.chickEls[Math.floor(Math.random() * ui.chickEls.length)];
  glide(h, tgt._x, parseFloat(tgt.style.top) - 2, 1, 'ease-in', 1500);
  later(() => {
    if (s.inside) { fleeHawk('O gavião errou: os pintinhos entraram a tempo!'); return; }
    if (Math.random() < hawkFail()) {
      fleeHawk(U('rede') ? 'O gavião se enroscou na rede e desistiu!' : (s.tree.st >= 3 ? 'O gavião errou o bote: os galhos da árvore atrapalharam!' : 'O gavião errou o bote!'));
      return;
    }
    loseChicks(1, 'O gavião levou');
    fleeHawk('');
  }, 1100);
}

function runLizard() {
  ev.busy = true;
  const z = ui.lizard;
  const ty = clamp(ui.hp.y + 3, 74, 92);
  teleport(z, 108, ty);
  z.classList.add('on');
  toast('Um lagarto está rondando o sítio!', 3000);
  glide(z, clamp(ui.hp.x + 6, 20, 80), ty, 11, 'linear');
  later(() => {
    if (s.inside || !s.chicks.length) {
      s.nights++;
      checkAch();
      toast('O lagarto foi embora: os pintinhos dormiram seguros!', 4000);
      say('Dormem seguros.');
    } else if (Math.random() < lizardFail()) {
      toast(U('portao') ? 'O lagarto bateu no portãozinho e desistiu!' : 'A cerca segurou o lagarto! Ninguém se machucou.', 4000);
    } else {
      loseChicks(Math.max(1, Math.round(s.chicks.length * 0.3)), 'O lagarto levou');
    }
    glide(z, 110, ty, 3, 'ease-in');
    later(() => { z.classList.remove('on'); ev.busy = false; }, 3200);
    render(); save();
  }, 11500);
}

/* ---------- interface ---------- */
function buildUI() {
  ui.stat = {};
  document.querySelectorAll('#viewSitio .stat').forEach((el) => {
    ui.stat[el.dataset.k] = { el, fill: $('.bar>i', el), bar: $('.bar', el), val: $('.val', el) };
  });
  ui.acts = {};
  document.querySelectorAll('#viewSitio .act').forEach((b) => {
    ui.acts[b.dataset.a] = b;
    b.addEventListener('click', () => act(b.dataset.a));
  });
  ui.mood = $('#mood');
  $('#henName').textContent = s.name;

  $('#btnCollect').addEventListener('click', collect);
  $('#btnCoop').addEventListener('click', coopToggle);
  $('#btnLeaf').addEventListener('click', leaves);
  $('#btnHatch').addEventListener('click', startHatch);
  $('#btnWater').addEventListener('click', waterTree);
  $('#btnWeed').addEventListener('click', weedOut);
  $('#btnFruit').addEventListener('click', harvest);
  $('#btnCoins').addEventListener('click', openShop);
  $('#btnShop').addEventListener('click', openShop);
  $('#btnShopClose').addEventListener('click', closeShop);
  $('#btnShopTop').addEventListener('click', closeShop);
  $('#btnMenu').addEventListener('click', openMenu);
  $('#btnMenuClose').addEventListener('click', closeMenu);
  $('#menuShop').addEventListener('click', () => { closeMenu(); openShop(); });
  wireWipe('#btnWipe', '#wipeAsk', '#btnWipeYes', '#btnWipeNo');

  // amigos
  const box = $('#friends');
  box.innerHTML = '';
  ui.fcards = {};
  for (const f of FRIENDS) {
    const card = mk('div', 'fcard locked',
      `<div class="fav">${f.svg}</div><div class="finfo"><div><b>${f.name}</b> <span class="muted">${f.kind}</span></div><div class="bar"><i></i></div><p class="muted fstat"></p></div><button type="button" class="btn small">Brincar</button>`);
    $('.btn', card).addEventListener('click', () => play(f.id));
    box.appendChild(card);
    ui.fcards[f.id] = { card, fill: $('.bar>i', card), stat: $('.fstat', card), btn: $('.btn', card) };
  }

  // conquistas
  const bd = $('#badges');
  bd.innerHTML = '';
  ui.badges = {};
  for (const [id, label] of ACH) {
    const b = mk('span', 'badge', label);
    bd.appendChild(b);
    ui.badges[id] = b;
  }
}

/* ---------- ritmo: escolha e troca ---------- */
let started = false;
function setPace(id) {
  if (!PACES.some((x) => x.id === id) || id === paceId) return;
  if (started && s && !s.gone) tick();          // fecha o tempo decorrido no ritmo antigo
  paceId = id;
  try { localStorage.setItem(PACE_KEY, id); } catch (e) { /* ignora */ }
  TS = paceSecs() / DAY_LEN;
  document.querySelectorAll('.pacebox').forEach(renderPace);
  if (started && s && !s.gone) {
    const p = PACES.find((x) => x.id === id);
    toast(`Ritmo ${p.name}: o dia do sítio agora dura ${p.tag}.`, 3500);
    render(); save();
  }
}
function renderPace(box) {
  box.innerHTML = '';
  for (const p of PACES) {
    const ts = p.secs / DAY_LEN;
    const b = mk('button', 'pace', `<span class="ptop"><b>${p.name}</b><span class="ptag">${p.tag}${p.std ? ' · padrão' : ''}</span></span><span class="muted">${p.desc}</span><span class="muted pfacts">Poleiro suja em ${fmtLen(CLEAN_SECS * ts)} · água dura ${fmtLen(4 * CLEAN_SECS * ts)} · comida dura ${fmtLen(12 * CLEAN_SECS * ts)}</span>`);
    b.type = 'button';
    b.setAttribute('aria-pressed', !dayOverride && p.id === paceId ? 'true' : 'false');
    b.addEventListener('click', () => setPace(p.id));
    box.appendChild(b);
  }
}

/* ---------- menu e recomeço ---------- */
function openMenu() { renderPace($('#paceMenu')); $('#menu').hidden = false; $('#wipeAsk').hidden = true; $('#btnWipe').hidden = false; }
function closeMenu() { $('#menu').hidden = true; }

// apaga tudo (galinha, moedas, melhorias, sítio) e volta para a tela de adoção
function restartAll() {
  resetting = true;
  try { localStorage.removeItem(SAVE_KEY); sessionStorage.removeItem('poleiro.welcome'); } catch (e) { /* ignora */ }
  location.reload();
}
function wireWipe(btn, ask, yes, no) {
  $(btn).addEventListener('click', () => { $(btn).hidden = true; $(ask).hidden = false; });
  $(no).addEventListener('click', () => { $(ask).hidden = true; $(btn).hidden = false; });
  $(yes).addEventListener('click', restartAll);
}

function moodOf(v) {
  if (v >= 80) return ['Radiante', ''];
  if (v >= 60) return ['Contente', ''];
  if (v >= 35) return ['Meio chateada', 'mid'];
  return ['Triste', 'bad'];
}

function render() {
  $('#cEggs').textContent = s.eggs;
  $('#cChicks').textContent = s.chicks.length;

  for (const k of KEYS) {
    const v = Math.round(s.stats[k]);
    const r = ui.stat[k];
    r.fill.style.width = v + '%';
    r.val.textContent = v + '%';
    r.bar.setAttribute('aria-valuenow', v);
    r.el.classList.toggle('low', v < 30);
  }
  const a = avg();
  let [label, cls] = moodOf(a);
  if (s.hs) [label, cls] = [s.hs.stage === 'weak' ? 'Fraca' : 'Doente', 'bad'];
  ui.mood.textContent = label;
  ui.mood.className = 'moodtag ' + cls;
  ui.hen.classList.toggle('sad', a < 35);
  ui.hen.classList.toggle('sick', !!s.hs);
  ui.hen.classList.toggle('weak', !!(s.hs && s.hs.stage === 'weak'));
  ui.chickEls.forEach((c) => c.classList.toggle('sick', !!s.cs));

  // botões com recarga
  const now = Date.now();
  for (const k of KEYS) ui.acts[k].classList.toggle('cool', !!(cool[k] && now < cool[k]));

  // ninho
  $('#nestTxt').textContent = s.nest === 0 ? 'Nenhum ovo no ninho' : (s.nest === 1 ? '1 ovo no ninho' : `${s.nest} ovos no ninho`);
  $('#btnCollect').disabled = s.nest === 0;
  ui.eggsEl.innerHTML = eggSvg.repeat(s.nest);

  const bar = $('#progBar'), lab = $('#progLabel');
  if (s.inc !== null) {
    lab.textContent = `Chocando… ${Math.min(100, Math.round(s.inc))}%`;
    bar.style.width = Math.min(100, s.inc) + '%';
  } else if (s.nest >= nestMax()) {
    lab.textContent = 'Ninho cheio. Colete os ovos!';
    bar.style.width = '100%';
  } else if (!isGood()) {
    lab.textContent = 'Cuide dela para voltar a botar ovos';
    bar.style.width = Math.min(100, s.lay / layNeed() * 100) + '%';
  } else {
    lab.textContent = 'Próximo ovo';
    bar.style.width = Math.min(100, s.lay / layNeed() * 100) + '%';
  }
  $('#nestHint').textContent = hasPerk('rooster')
    ? 'Com o Seu Galdino, todo ovo choca (cerca de 40 segundos).'
    : 'Ela só bota ovos quando está bem cuidada. Sem um galo, só metade dos ovos choca (cerca de 1 minuto).';
  const hb = $('#btnHatch');
  hb.disabled = s.eggs < 1 || s.inc !== null || s.chicks.length >= maxChicks();
  hb.textContent = s.chicks.length >= maxChicks() ? 'Galinheiro cheio de pintinhos'
    : (s.inc !== null ? 'Chocando…' : `Chocar 1 ovo (você tem ${s.eggs})`);

  // posição da galinha ao começar/terminar de chocar
  const sit = s.inc !== null;
  ui.hen.classList.toggle('sitting', sit);
  if (sit !== prevSit) { prevSit = sit; wander(); }

  // amigos
  for (const f of FRIENDS) {
    const st = s.fr[f.id], c = ui.fcards[f.id], el = ui.friendEls[f.id];
    const isHere = here(f.id), isVisit = visiting(f.id);
    el.classList.toggle('here', isHere);
    el.classList.toggle('visiting', isVisit);
    el.classList.toggle('cozy', isHere && raining());
    c.card.classList.toggle('locked', !isHere && !st.f);
    c.fill.style.width = bond(f.id) + '%';
    const night = phaseOf(s.clock) === 'night';
    if (st.f) {
      c.stat.textContent = isHere
        ? `Amigos! No sítio agora. ${f.perk}`
        : `Amigos! ${night ? 'Foi dormir.' : 'Está fora do sítio.'} Quanto mais você brinca, mais cedo volta. ${f.perk}`;
      c.btn.disabled = !isHere || raining();
      if (isHere && raining()) c.stat.textContent = `Amigos! Abrigado no poleiro por causa da chuva. Volta a brincar quando parar.`;
    }
    else if (isVisit) { c.stat.textContent = raining() ? 'Está abrigado no poleiro por causa da chuva.' : 'Está visitando! Brinque para ficarem amigos.'; c.btn.disabled = raining(); }
    else if (f.ok(s)) {
      c.stat.textContent = night ? 'Foi dormir. Volta de manhã.' : (st.p > 0 ? 'Foi dar uma volta. Quanto mais amizade, mais cedo volta.' : 'Deve aparecer logo…');
      c.btn.disabled = true;
    }
    else { c.stat.textContent = f.hint; c.btn.disabled = true; }
  }

  // conquistas
  for (const [id] of ACH) ui.badges[id].classList.toggle('on', !!s.ach[id]);

  renderGuard();
  renderWorld();
  renderEconomy();
  renderLake();
}

function renderHealth() {
  const h = s.hs;
  $('#healthHen').textContent = !h ? `${s.name}: saudável`
    : (h.stage === 'weak'
      ? `${s.name}: FRACA. Dê folhas medicinais agora ou ela não resiste.`
      : `${s.name}: doente. Folhas medicinais hoje: ${h.given ? 'já comeu' : 'ainda não'} · tratamento ${h.treated}/2 dias`);
  $('#healthChicks').textContent = !s.chicks.length ? 'Sem pintinhos no momento.'
    : (s.cs ? 'Pintinhos: doentes por causa do poleiro sujo.' : 'Pintinhos: saudáveis.');
  $('#healthDirty').textContent = s.dirtyN
    ? `Noites seguidas com o poleiro sujo: ${s.dirtyN}. Limpe antes de anoitecer.`
    : 'Poleiro limpo nas últimas noites.';
  $('#btnLeaf').disabled = !(s.hs || s.cs);
  $('#healthCard').classList.toggle('alarm', !!(s.hs || s.cs));
}

let negLevel = 0;
const NEG_STEPS = [90, 180, 225, 261]; // faltam 2/3, 1/3, 1/6 e 1/30 do prazo
const negWho = () => (s.chicks.length ? 'os pintinhos fugirem do poleiro' : `${s.name} ir embora`);
function negWarn() {
  if (s.neg <= 0) { negLevel = 0; return; }
  while (negLevel < NEG_STEPS.length && s.neg >= NEG_STEPS[negLevel]) {
    toast(`Fome ou sede demais! Faltam ${fmtLen((NEG_LIMIT - NEG_STEPS[negLevel]) * TS)} para ${negWho()}.`, 4000);
    negLevel++;
  }
}
function renderNeglect() {
  const el = $('#neglectTxt');
  el.hidden = !(s.neg > 0);
  if (el.hidden) return;
  const left = Math.max(0, NEG_LIMIT - s.neg);
  const who = s.chicks.length ? 'os pintinhos fogem do poleiro' : `${s.name} vai embora`;
  el.textContent = `Fome ou sede demais! Em ${fmtClock(left * TS)} ${who}. Dê comida e água.`;
  el.classList.toggle('hot', left < 45);
}

function renderGuard() {
  const ph = phaseOf(s.clock);
  $('#scene').dataset.time = ph === 'day' ? 'day' : (ph === 'night' ? 'night' : 'dusk');
  const pill = $('#phasePill');
  pill.textContent = PHASE_NAME[ph];
  pill.className = 'moodtag ' + (ph === 'day' ? '' : (ph === 'night' ? 'night' : 'mid'));
  const NEXT = { day: 'Anoitece em', dusk: 'Noite em', night: 'Amanhece em', dawn: 'Dia em' };
  $('#phaseTxt').textContent = `${NEXT[ph]} ${fmtClock((PHASE_END[ph] - s.clock) * TS)}`;

  const n = s.chicks.length;
  const cb = $('#btnCoop');
  cb.disabled = n === 0;
  cb.textContent = n === 0 ? 'Sem pintinhos ainda' : (s.inside ? 'Soltar pintinhos' : `Recolher pintinhos no poleiro (${n})`);
  const danger = !s.inside && n > 0 && (ph === 'dusk' || ph === 'night');
  cb.classList.toggle('urgent', danger);

  let hint;
  if (n === 0) hint = 'Quando nascerem pintinhos, a galinha vai precisar protegê-los: de dia do gavião, de noite do lagarto.';
  else if (danger) hint = ph === 'dusk' ? 'Está anoitecendo. Leve os pintinhos para o poleiro antes que o lagarto apareça!' : 'Perigo! Recolha os pintinhos agora ou o lagarto leva pelo menos um.';
  else if (s.inside && ph === 'night') hint = 'Os pintinhos dormem seguros no poleiro.';
  else if (s.inside) hint = 'Eles estão no poleiro. Solte quando quiser, ou ao amanhecer.';
  else hint = 'De dia o gavião ronda o sítio. Toque nele para espantar, ou recolha os pintinhos.';
  $('#guardHint').textContent = hint;
  renderNeglect();
  renderHealth();
  $('#guardStat').textContent = `Noites seguras: ${s.nights} · Gaviões espantados: ${s.scared} · Pintinhos perdidos: ${s.lost}`;
}

/* ---------- laço principal ---------- */
function tick() {
  if (s.gone) return;
  const now = Date.now();
  const rdt = Math.max(0, (now - s.last) / 1000);   // segundos reais
  s.last = now;
  // aceleração comprada com moedinhas: só gasta o tempo enquanto o jogo está aberto
  const cap = Math.min(rdt, 2);
  const burn = (k, on, mult) => {
    if (!(s[k] > 0) || !on || !(rdt > 0)) return 1;
    const u = Math.min(s[k], cap);
    s[k] -= u;
    return 1 + (mult - 1) * u / rdt;
  };
  // choco e postura aceleram o habitat em que você está (sítio ou lago)
  const mAll = burn('bl', true, BOOST_MULT.all);
  const mHatch = burn('bh', hatchOn(), BOOST_MULT.hatch);
  const mLay = burn('bg', layOn(), BOOST_MULT.lay);
  const inLake = atLake();
  ex = { all: mAll, hatch: inLake ? 1 : mHatch, lay: inLake ? 1 : mLay, lhatch: inLake ? mHatch : 1, llay: inLake ? mLay : 1 };
  const dt = rdt * ex.all / TS;                      // segundos de jogo
  const out = advance(dt);
  if (pendingEnd) { const k = pendingEnd; pendingEnd = null; abandon(!out.away, 'died', k); return; }
  if (s.neg >= NEG_LIMIT) { abandon(!out.away); return; }
  if (!out.away) { if (atLake()) lakeThreatTick(dt); else threatTick(dt); }   // cada habitat só tem inimigos quando você está nele
  if (out.away && s.neg > 0) {
    negLevel = NEG_STEPS.filter((x) => s.neg >= x).length;
    toast('Eles passaram necessidade enquanto você estava fora! Dê comida e água logo.', 4500);
  } else negWarn();
  if (out.away && rdt >= 60) {
    let msg = `Você ficou fora ${fmtLen(rdt)}.`;
    if (out.eggs) msg += ` Tem ovo novo no ninho!`;
    if (out.hatched) msg += ` Nasceu um pintinho!`;
    if (out.failed) msg += ` Um ovo não vingou.`;
    toast(msg, 4500);
  }
  checkAch();
  render();

  // falas da galinha
  talkT += Math.min(rdt, 2);
  if (talkT >= 12) {
    talkT = 0;
    const low = KEYS.reduce((m, k) => (s.stats[k] < s.stats[m] ? k : m), KEYS[0]);
    say(s.stats[low] < 30 ? NEED[low] : pick(IDLE));
  }
  if (hasPerk('rooster') && here('rooster') && phaseOf(s.clock) !== 'night' && Math.random() < 1 / 45) friendSay('rooster', 'Cocoricóóó!');
  if (tickN++ % 5 === 0) save();
}

function startGame() {
  henDef = HENS.find((h) => h.id === s.hen);
  negLevel = NEG_STEPS.filter((x) => s.neg >= x).length; // não repete avisos ao recarregar
  started = true;
  $('#app').hidden = false;
  if (!s.goals.length) rollGoals();
  buildUI();
  buildScene();
  lakeBuild();
  setInterval(tick, 1000);
  setInterval(wander, 4200);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') tick(); else save();
  });
  addEventListener('pagehide', save);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeShop(); closeMenu(); $('#lakeIntro').hidden = true; } });
  tick();
  wander();
}

/* ---------- abandono ---------- */
function abandon(live, kind = 'left', cause = '') {
  s.gone = { name: s.name, hen: s.hen, chicks: s.chicks.length, live: !!live, kind, cause };
  save();
  cancelEvents();
  if (!live || !ui.hen) { showBye(); return; }
  // os pintinhos saem do poleiro e a galinha vai atrás deles
  s.inside = false;
  if (kind === 'died') {
    ui.hen.classList.add('fade');
    toast(`${s.name} não resistiu.`, 4000);
  } else say(s.chicks.length ? 'Vamos procurar comida, pintinhos…' : 'Vou procurar um lugar melhor…', 4000);
  ui.chickEls.forEach((c, i) => {
    c.classList.remove('inside');
    setTimeout(() => place(c, 114, clamp(78 + rnd(-6, 10), 72, 94)), 400 + i * 250);
  });
  if (kind !== 'died') setTimeout(() => { ui.hen.classList.remove('sitting'); place(ui.hen, 116, 84); }, 1400 + ui.chickEls.length * 250);
  setTimeout(showBye, 5200 + ui.chickEls.length * 250);
}

function showBye() {
  const g = s.gone;
  $('#app').hidden = true;
  const def = HENS.find((h) => h.id === g.hen) || HENS[0];
  $('#byeArt').innerHTML = henSvg(def);
  const nChicks = g.chicks === 1 ? 'o pintinho' : 'os ' + g.chicks + ' pintinhos';
  let txt;
  if (g.kind === 'died') {
    const why = g.cause === 'dirt' ? 'passou noites demais no poleiro sujo e não resistiu.' : 'ficou doente, não recebeu as folhas medicinais a tempo e não resistiu.';
    txt = `${g.name} ${why}` + (g.chicks ? ` ${g.chicks === 1 ? 'O pintinho órfão saiu' : 'Os ' + g.chicks + ' pintinhos órfãos saíram'} em busca de uma nova mãe.` : '');
  } else {
    txt = g.chicks
      ? `${g.name} e ${nChicks} ficaram tempo demais com fome ou sede e foram embora procurar um lugar melhor.`
      : `${g.name} ficou tempo demais com fome ou sede e foi embora procurar um lugar melhor.`;
  }
  $('#byeTitle').textContent = g.kind === 'died' ? `${g.name} não resistiu` : 'A família foi embora';
  $('#byeTxt').textContent = txt + ' O sítio e os bichos amigos continuam aqui. Cuide melhor da próxima!';
  $('#bye').hidden = false;
  $('#btnNew').onclick = () => { $('#bye').hidden = true; showIntro(); };
  if (!showBye.wired) { showBye.wired = true; wireWipe('#byeWipe', '#byeWipeAsk', '#byeWipeYes', '#byeWipeNo'); }
}

/* ---------- tela de adoção ---------- */
function showIntro() {
  const intro = $('#intro');
  const pickBox = $('#henPick');
  const input = $('#henNameInput');
  let chosen = HENS[0];
  intro.hidden = false;
  renderPace($('#paceIntro'));
  pickBox.innerHTML = '';
  const cards = HENS.map((h) => {
    const b = mk('button', 'hcard', `<span class="tile" style="background:${h.tile}">${henSvg(h)}</span><b>${h.name}</b><span class="muted">${h.breed}</span>`);
    b.type = 'button';
    b.setAttribute('aria-pressed', h === chosen ? 'true' : 'false');
    b.addEventListener('click', () => {
      const prevDefault = chosen.name;
      chosen = h;
      cards.forEach((c, i) => c.setAttribute('aria-pressed', HENS[i] === h ? 'true' : 'false'));
      if (!input.value.trim() || input.value === prevDefault) input.value = h.name;
    });
    pickBox.appendChild(b);
    return b;
  });
  input.value = chosen.name;
  $('#btnAdopt').onclick = () => {
    const name = (input.value.trim() || chosen.name).slice(0, 18);
    const prev = s && s.gone ? s : null;
    s = prev ? nextHen(prev, chosen.id, name) : fresh(chosen.id, name);
    save();
    intro.hidden = true;
    if (prev) {
      // recomeça limpo: recarrega a página com a nova galinha
      try { sessionStorage.setItem('poleiro.welcome', name); } catch (e) { /* ignora */ }
      location.reload();
      return;
    }
    startGame();
    toast(`${name} chegou ao sítio! Cuide bem dela.`, 3500);
  };
}

/* ---------- início ---------- */
// gancho de teste: abra o jogo com ?debug no endereço
if (/[?&]debug\b/.test(location.search)) {
  window.__poleiro = { syncChicks, wander, get TS() { return TS; }, setPace, fmtLen, fmtClock, newDay, worldMods, rollGoals, checkGoals, buyUpgrade, restartAll, gain, ev, runHawk, abandon, endNight, leaves, runLizard, awaySecs, staySecs, here, setView, lakeAdvance, runGator, runFox, lakeDawn, lkRemedy, lkPlayFriend, lkHide, lkev, lakeOnPhase, lkAct, lkSwim, lkCollect, lkStartHatch, lakeWander, discoverLake, lkHatch, lui: () => lui, get s() { return s; } };
}

s = load();
if (s && s.gone) showBye();
else if (s) {
  startGame();
  try {
    const w = sessionStorage.getItem('poleiro.welcome');
    if (w) { sessionStorage.removeItem('poleiro.welcome'); toast(`${w} chegou ao sítio! Cuide bem dela.`, 3500); }
  } catch (e) { /* ignora */ }
} else showIntro();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
