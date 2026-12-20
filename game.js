(() => {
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
const KEYS = ['food', 'water', 'love', 'clean'];
const DECAY = { food: 0.30, water: 0.38, love: 0.22, clean: 0.14 }; // pontos por segundo
const GAIN = { food: 30, water: 35, love: 26, clean: 40 };
const LAY_SECS = 70;       // tempo de cuidado bom para um ovo
const INCUBATE_SECS = 60;  // tempo para chocar
const NEST_MAX = 3;
const MAX_CHICKS = 8;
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

/* ---------- amigos e conquistas ---------- */
const FRIENDS = [
  { id: 'dog', name: 'Caramelo', kind: 'Cachorro', svg: dogSvg, w: 26, x: 85, y: 89,
    ok: (s) => s.laid >= 1, hint: 'Aparece depois do 1º ovo',
    perk: 'Vigia o galinheiro: o carinho dura mais.' },
  { id: 'cat', name: 'Mingau', kind: 'Gato', svg: catSvg, w: 15, x: 90, y: 58,
    ok: (s) => s.laid >= 3, hint: 'Aparece depois do 3º ovo',
    perk: 'Caça ratos: a comida dura mais.' },
  { id: 'cow', name: 'Mimosa', kind: 'Vaca', svg: cowSvg, w: 32, x: 76, y: 66,
    ok: (s) => s.hatched >= 1, hint: 'Aparece depois do 1º pintinho',
    perk: 'Pasto fresco: os ovos saem mais rápido.' }
];
const ACH = [
  ['egg1', 'Primeiro ovo', (s) => s.laid >= 1],
  ['egg5', '5 ovos', (s) => s.laid >= 5],
  ['chick1', 'Primeiro pintinho', (s) => s.hatched >= 1],
  ['chick3', '3 pintinhos', (s) => s.hatched >= 3],
  ['dog', 'Amiga do Caramelo', (s) => s.fr.dog.f],
  ['cat', 'Amiga do Mingau', (s) => s.fr.cat.f],
  ['cow', 'Amiga da Mimosa', (s) => s.fr.cow.f]
];

/* ---------- estado e persistência ---------- */
let s = null;       // estado salvo
let henDef = null;
let ui = {};        // referências de DOM
let tickN = 0, talkT = 0, prevSit = null;
const cool = {};

const fresh = (hen, name) => ({
  v: 1, hen, name,
  stats: { food: 80, water: 80, love: 70, clean: 90 },
  lay: 0, nest: 0, eggs: 0, laid: 0, hatched: 0,
  inc: null, chicks: [],
  fr: { dog: { p: 0, f: false, v: 0 }, cat: { p: 0, f: false, v: 0 }, cow: { p: 0, f: false, v: 0 } },
  ach: {}, last: Date.now()
});

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || o.v !== 1 || !HENS.some((h) => h.id === o.hen)) return null;
    return Object.assign(fresh(o.hen, o.name), o);
  } catch (e) { return null; }
}
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* modo privado */ }
}

/* ---------- regras ---------- */
const hasPerk = (id) => s.fr[id].f;
const avg = () => KEYS.reduce((a, k) => a + s.stats[k], 0) / KEYS.length;
const isGood = () => KEYS.every((k) => s.stats[k] >= 30) && avg() >= 55;
const layNeed = () => (hasPerk('cow') ? LAY_SECS * 0.8 : LAY_SECS);
const visiting = (id) => s.fr[id].v > Date.now() && !s.fr[id].f;
const here = (id) => s.fr[id].f || s.fr[id].v > Date.now();

function advance(dt) {
  const out = { away: dt > 20, eggs: 0, hatched: 0 };
  if (!(dt > 0)) return out;
  const eff = Math.min(dt, 1200);
  const wasGood = isGood();
  const mult = { food: hasPerk('cat') ? 0.6 : 1, love: hasPerk('dog') ? 0.6 : 1 };

  for (const k of KEYS) {
    const floor = out.away ? 15 : 0; // longe do jogo ela nunca passa muito mal
    const dec = DECAY[k] * (mult[k] || 1) * eff;
    s.stats[k] = Math.max(s.stats[k] - dec, Math.min(s.stats[k], floor));
  }

  if (s.inc !== null) {
    s.inc += dt * 100 / INCUBATE_SECS;
    if (s.inc >= 100) { hatch(); out.hatched++; }
  } else if (wasGood) {
    s.lay += out.away ? eff * 0.5 : dt;
    const need = layNeed();
    while (s.lay >= need) {
      s.lay -= need;
      if (s.nest < NEST_MAX) { s.nest++; s.laid++; out.eggs++; } else { s.lay = 0; }
    }
  }

  // visitas dos bichos (só com o jogo aberto)
  const now = Date.now();
  for (const f of FRIENDS) {
    const st = s.fr[f.id];
    if (st.v && st.v < now) {
      st.v = 0;
      if (!st.f && !out.away) toast(`${f.name} foi embora, mas volta em breve.`);
    }
  }
  if (!out.away && !FRIENDS.some((f) => visiting(f.id))) {
    const elig = FRIENDS.filter((f) => !s.fr[f.id].f && f.ok(s));
    if (elig.length && Math.random() < dt / 25) {
      const f = pick(elig);
      s.fr[f.id].v = now + 55000;
      toast(`${f.name} apareceu no sítio! Toque nele para brincar.`);
    }
  }
  return out;
}

function hatch() {
  s.inc = null;
  if (s.chicks.length < MAX_CHICKS) {
    const name = CHICK_NAMES.find((n) => !s.chicks.includes(n)) || 'Piu';
    s.chicks.push(name);
    s.hatched++;
    toast(`Nasceu o pintinho ${name}!`);
    syncChicks();
  }
}

function checkAch() {
  for (const [id, label, fn] of ACH) {
    if (!s.ach[id] && fn(s)) { s.ach[id] = 1; toast(`Conquista: ${label}`); }
  }
}

/* ---------- ações do jogador ---------- */
const SAY = {
  food: 'Nham, milho!', water: 'Glub glub!', love: 'Cócó-có! Que carinho!', clean: 'Ninho limpinho!'
};
const NEED = {
  food: 'Tô com fome!', water: 'Quero água!', love: 'Preciso de carinho…', clean: 'Esse ninho tá sujo!'
};
const IDLE = ['Cócó-có!', 'Que dia bonito!', 'Gosto daqui.', 'Será que sai um ovo?'];

function act(key) {
  const now = Date.now();
  if (cool[key] && now < cool[key]) return;
  if (s.stats[key] >= 96) { say('Já estou satisfeita!'); return; }
  s.stats[key] = clamp(s.stats[key] + GAIN[key]);
  cool[key] = now + 900;
  say(SAY[key]);
  pop(`+${GAIN[key]}`);
  buzz();
  render();
}

function collect() {
  if (s.nest <= 0) return;
  const n = s.nest;
  s.eggs += n; s.nest = 0;
  toast(n === 1 ? 'Você coletou 1 ovo!' : `Você coletou ${n} ovos!`);
  buzz();
  render(); save();
}

function startHatch() {
  if (s.eggs < 1 || s.inc !== null || s.chicks.length >= MAX_CHICKS) return;
  s.eggs--; s.inc = 0;
  say('Vou chocar com carinho…');
  toast('Ela está chocando. Volte em cerca de 1 minuto!');
  render(); save();
}

function play(id) {
  const f = FRIENDS.find((x) => x.id === id);
  const st = s.fr[id];
  if (!here(id)) return;
  const now = Date.now();
  if (cool.play && now < cool.play) return;
  if (s.stats.love < 40) { say('Estou triste demais para brincar…'); return; }
  cool.play = now + 1200;
  if (st.f) {
    s.stats.love = clamp(s.stats.love + 8);
    say(`Que festa com ${f.name}!`);
    pop('+8');
  } else {
    st.p = clamp(st.p + 20);
    if (st.p >= 100) {
      st.f = true; st.v = 0;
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
    const el = mk('button', 'ent friend', `<span class="fl"><span class="bob">${f.svg}</span></span>`);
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
    place(c, clamp(ui.hp.x + rnd(-8, 8), 10, 90), clamp(ui.hp.y + rnd(1, 5), 72, 93));
    ui.ents.appendChild(c);
    ui.chickEls.push(c);
  }
}

function wander() {
  if (!ui.hen) return;
  if (s.inc !== null) {
    ui.hp = { x: 21, y: 87 };
    place(ui.hen, ui.hp.x, ui.hp.y);
  } else {
    ui.hp = { x: rnd(38, 74), y: rnd(73, 88) };
    place(ui.hen, ui.hp.x, ui.hp.y);
  }
  for (const c of ui.chickEls) {
    setTimeout(() => {
      place(c, clamp(ui.hp.x + rnd(-13, 13), 10, 92), clamp(ui.hp.y + rnd(1, 6), 72, 94));
    }, rnd(0, 900));
  }
}

function setTime() {
  const h = new Date().getHours();
  $('#scene').dataset.time = (h >= 6 && h < 17) ? 'day' : ((h === 5 || (h >= 17 && h < 19)) ? 'dusk' : 'night');
}

/* ---------- interface ---------- */
function buildUI() {
  ui.stat = {};
  document.querySelectorAll('.stat').forEach((el) => {
    ui.stat[el.dataset.k] = { el, fill: $('.bar>i', el), bar: $('.bar', el), val: $('.val', el) };
  });
  ui.acts = {};
  document.querySelectorAll('.act').forEach((b) => {
    ui.acts[b.dataset.a] = b;
    b.addEventListener('click', () => act(b.dataset.a));
  });
  ui.mood = $('#mood');
  $('#henName').textContent = s.name;

  $('#btnCollect').addEventListener('click', collect);
  $('#btnHatch').addEventListener('click', startHatch);
  $('#btnReset').addEventListener('click', () => {
    if (confirm('Reiniciar o jogo? Você vai adotar outra galinha e perder o progresso atual.')) {
      try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignora */ }
      location.reload();
    }
  });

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
  const [label, cls] = moodOf(a);
  ui.mood.textContent = label;
  ui.mood.className = 'moodtag ' + cls;
  ui.hen.classList.toggle('sad', a < 35);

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
  } else if (s.nest >= NEST_MAX) {
    lab.textContent = 'Ninho cheio. Colete os ovos!';
    bar.style.width = '100%';
  } else if (!isGood()) {
    lab.textContent = 'Cuide dela para voltar a botar ovos';
    bar.style.width = Math.min(100, s.lay / layNeed() * 100) + '%';
  } else {
    lab.textContent = 'Próximo ovo';
    bar.style.width = Math.min(100, s.lay / layNeed() * 100) + '%';
  }
  const hb = $('#btnHatch');
  hb.disabled = s.eggs < 1 || s.inc !== null || s.chicks.length >= MAX_CHICKS;
  hb.textContent = s.chicks.length >= MAX_CHICKS ? 'Galinheiro cheio de pintinhos'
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
    c.card.classList.toggle('locked', !isHere && !st.f);
    c.fill.style.width = (st.f ? 100 : st.p) + '%';
    if (st.f) { c.stat.textContent = `Amigos! ${f.perk}`; c.btn.disabled = false; }
    else if (isVisit) { c.stat.textContent = 'Está visitando! Brinque para ficarem amigos.'; c.btn.disabled = false; }
    else if (f.ok(s)) { c.stat.textContent = 'Deve aparecer logo…'; c.btn.disabled = true; }
    else { c.stat.textContent = f.hint; c.btn.disabled = true; }
  }

  // conquistas
  for (const [id] of ACH) ui.badges[id].classList.toggle('on', !!s.ach[id]);
}

/* ---------- laço principal ---------- */
function tick() {
  const now = Date.now();
  const dt = Math.max(0, (now - s.last) / 1000);
  s.last = now;
  const out = advance(dt);
  if (out.away && dt >= 60) {
    let msg = `Você ficou fora ${Math.round(dt / 60)} min.`;
    if (out.eggs) msg += ` Tem ovo novo no ninho!`;
    if (out.hatched) msg += ` Nasceu um pintinho!`;
    toast(msg, 4500);
  }
  checkAch();
  render();

  // falas da galinha
  talkT += Math.min(dt, 2);
  if (talkT >= 12) {
    talkT = 0;
    const low = KEYS.reduce((m, k) => (s.stats[k] < s.stats[m] ? k : m), KEYS[0]);
    say(s.stats[low] < 30 ? NEED[low] : pick(IDLE));
  }
  if (tickN++ % 5 === 0) { save(); if (tickN % 60 === 1) setTime(); }
}

function startGame() {
  henDef = HENS.find((h) => h.id === s.hen);
  $('#app').hidden = false;
  buildUI();
  buildScene();
  setTime();
  setInterval(tick, 1000);
  setInterval(wander, 4200);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') tick(); else save();
  });
  addEventListener('pagehide', save);
  tick();
  wander();
}

/* ---------- tela de adoção ---------- */
function showIntro() {
  const intro = $('#intro');
  const pickBox = $('#henPick');
  const input = $('#henNameInput');
  let chosen = HENS[0];
  intro.hidden = false;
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
  $('#btnAdopt').addEventListener('click', () => {
    const name = (input.value.trim() || chosen.name).slice(0, 18);
    s = fresh(chosen.id, name);
    save();
    intro.hidden = true;
    startGame();
    toast(`${name} chegou ao sítio! Cuide bem dela.`, 3500);
  });
}

/* ---------- início ---------- */
s = load();
if (s) startGame(); else showIntro();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
})();
