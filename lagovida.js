'use strict';
/* =====================================================================
   Vida selvagem do lago: inimigos (jacaré de dia, raposa de noite),
   doenças com remédios da natureza e os amigos do brejo (sapo e capivara).
   Depende do lago.js e do game.js (estado global `s`).
   ===================================================================== */

// os inimigos do lago aparecem o dobro das vezes dos do sítio (gavião e lagarto)
const LK_ENEMY_X = 2;
const LK_GATOR_WAIT = [70, 130];   // segundos de jogo entre jacarés, ANTES de dividir por LK_ENEMY_X
const LK_FOX_PER_NIGHT = 2;        // o lagarto do sítio vem 1 vez por noite; a raposa, 2
const LK_GATOR_WARN = 6;           // segundos de jogo entre o aviso e o bote
const LK_GATOR_FAIL = 0.1;         // chance de o bote falhar sozinho
const LK_FOX_FAIL = 0.1;

/* ---------- arte ---------- */
const gatorSvg = '<svg viewBox="0 0 170 50" aria-hidden="true"><path d="M2 36q10-9 40-9l40-2q42-2 86 6v9q-84 6-166 0z" fill="#5A7A34"/><path d="M92 26l4-7 4 7 4-7 4 7 4-7 4 7 4-7 4 7" stroke="#3F5A24" stroke-width="3" fill="none" stroke-linejoin="round"/><circle cx="58" cy="23" r="6" fill="#5A7A34"/><circle cx="58" cy="22" r="2.6" fill="#F2C11E"/><circle cx="58" cy="22" r="1.1" fill="#1F2A1E"/><circle cx="14" cy="30" r="1.6" fill="#3F5A24"/><path d="M6 41l2 4 2-4 3 4 2-4 3 4 2-4" fill="#fff"/><path d="M0 47q85 8 170 0" stroke="#fff" stroke-width="3" opacity=".7" fill="none" stroke-linecap="round"/></svg>';
const foxSvg = '<svg viewBox="0 0 140 80" aria-hidden="true"><path d="M104 46q30-12 34 12-18-2-34-6z" fill="#E07A2D"/><path d="M128 52q8-4 10 6-6 2-12-1z" fill="#FBF3E4"/><ellipse cx="72" cy="50" rx="36" ry="18" fill="#E07A2D"/><ellipse cx="52" cy="57" rx="16" ry="8" fill="#FBF3E4"/><path d="M52 66v12M64 66v12M90 66v12M102 66v12" stroke="#3B2A1A" stroke-width="6" stroke-linecap="round"/><circle cx="36" cy="38" r="16" fill="#E07A2D"/><path d="M26 28l-2-18 13 11zM44 24l6-16 4 17z" fill="#E07A2D"/><path d="M27 24l-1-9 6 5zM47 21l3-8 2 8z" fill="#3B2A1A"/><ellipse cx="22" cy="44" rx="12" ry="7" fill="#FBF3E4"/><circle cx="12" cy="43" r="2.6" fill="#1F2A1E"/><circle cx="32" cy="35" r="2.4" fill="#1F2A1E"/></svg>';
const sapoSvg = '<svg viewBox="0 0 60 50" aria-hidden="true"><path d="M46 44q9 3 11-5" stroke="#55702C" stroke-width="5" stroke-linecap="round" fill="none"/><ellipse cx="32" cy="36" rx="22" ry="13" fill="#6F8F3C" stroke="#55702C" stroke-width="1.5"/><ellipse cx="30" cy="43" rx="14" ry="5" fill="#D8D79A"/><circle cx="30" cy="30" r="1.8" fill="#55702C"/><circle cx="39" cy="33" r="1.5" fill="#55702C"/><circle cx="45" cy="29" r="1.8" fill="#55702C"/><circle cx="14" cy="27" r="10" fill="#6F8F3C" stroke="#55702C" stroke-width="1.5"/><circle cx="10" cy="18" r="5" fill="#F3EFC8" stroke="#55702C" stroke-width="1.2"/><circle cx="19" cy="18" r="5" fill="#F3EFC8" stroke="#55702C" stroke-width="1.2"/><g class="eye"><circle cx="9.500" cy="18" r="2.2" fill="#1F2A1E"/><circle cx="18.500" cy="18" r="2.2" fill="#1F2A1E"/></g><path d="M5 30q8 5 17 0" stroke="#3E5320" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const capiSvg = '<svg viewBox="0 0 150 90" aria-hidden="true"><ellipse cx="94" cy="56" rx="50" ry="25" fill="#9A6B3E" stroke="#7B5230" stroke-width="2"/><path d="M122 44q10-2 14 4" stroke="#7B5230" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="8" y="30" width="52" height="38" rx="18" fill="#9A6B3E" stroke="#7B5230" stroke-width="2"/><ellipse cx="13" cy="48" rx="8" ry="10" fill="#5C3D22"/><circle cx="12" cy="44" r="1.8" fill="#1F2A1E" opacity=".7"/><ellipse cx="46" cy="32" rx="6" ry="5" fill="#7B5230"/><g class="eye"><circle cx="36" cy="42" r="2.8" fill="#1F2A1E"/></g><path d="M22 60q8 4 16 0" stroke="#7B5230" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M4 78q70 12 142 0" stroke="#fff" stroke-width="3" opacity=".7" fill="none" stroke-linecap="round"/></svg>';

/* ---------- amigos do brejo ---------- */
// p: amizade (0-100) · f: já é amigo · v: fica no lago até · w: volta em · b: vínculo do amigo
const LK_FRIENDS = [
  { id: 'sapo', name: 'Seu Sapão', kind: 'Sapo-cururu', svg: sapoSvg, w: 12,
    ok: (s) => s.lk.here && s.lk.stats.clean >= 60, hint: 'Só aparece com o lago bem limpo (60% ou mais)',
    perk: 'Come as larvas: o lago suja 25% mais devagar. Quando está no lago, coaxa avisando do jacaré com mais antecedência e afasta a barriga de alga. Dorme no lago à noite.' },
  { id: 'capivara', name: 'Dona Capi', kind: 'Capivara', svg: capiSvg, w: 26,
    ok: (s) => s.lk.here && s.lk.kids.length >= 2, hint: 'Aparece quando o lago tiver 2 filhotes',
    perk: 'Calma como ninguém: o carinho cai 30% mais devagar. Quando está no lago, encara o jacaré e ele desiste mais vezes. Os filhotes adoram subir nela.' }
];
const LK_PADS = [[29, 68], [60, 78], [75.500, 63], [42.500, 82]];   // vitórias-régias onde o sapo senta
const lkFr = (id) => s.lk.fr[id];
const lkBond = (id) => (lkFr(id).f ? lkFr(id).b : lkFr(id).p);
const lkStay = (id) => (45 + 0.35 * lkBond(id)) * rnd(0.85, 1.15);
const lkAway = (id) => (150 - 125 * lkBond(id) / 100) * rnd(0.75, 1.25);
const lkSleeps = (id) => id === 'sapo' && lkFr('sapo').f && phaseOf(s.clock) === 'night';
const lkHere = (id) => lkFr(id).v > s.gms || lkSleeps(id);
const lkVisiting = (id) => lkFr(id).v > s.gms && !lkFr(id).f;
const lkPerkHere = (id) => lkFr(id).f && lkHere(id);

function lfriendSay(id, msg) {
  const el = lui.fr && lui.fr[id];
  if (!el) return;
  const b = $('.bubble', el);
  b.textContent = msg;
  b.classList.add('on');
  setTimeout(() => b.classList.remove('on'), 2200);
}

function lakeFriends(dt, away) {
  const L = s.lk;
  const now = s.gms;
  const ph = phaseOf(s.clock);
  const nightish = ph === 'dusk' || ph === 'night';
  const dawnMs = nightish ? Math.max(0, 330 - s.clock) * 1000 : 0;
  const goesAway = (id) => { lkFr(id).v = 0; lkFr(id).w = now + dawnMs + lkAway(id) * 1000; };

  for (const f of LK_FRIENDS) {
    const st = lkFr(f.id);
    const sleeps = f.id === 'sapo' && st.f;
    if (st.f && !away) st.b = Math.max(20, st.b - dt / 10);

    if (st.v && st.v <= now) {
      st.v = 0;
      if (!away && !st.f) toast(`${f.name} foi embora, mas volta em breve.`);
      if (sleeps && nightish) st.w = 0; else goesAway(f.id);
    }
    if (away) continue;

    if (st.v > now) {
      if (!sleeps && nightish && (ph === 'night' || Math.random() < dt / 10)) {
        if (st.f) lfriendSay(f.id, 'Boa noite!');
        goesAway(f.id);
      }
      continue;
    }
    if (!(st.f || f.ok(s))) continue;
    if (nightish) {
      if (st.w && st.w < now + dawnMs) st.w = now + dawnMs + lkAway(f.id) * 1000;
      continue;
    }
    // aqui ninguém foge da chuva: sapo e capivara adoram
    if (!st.w) { st.w = now + (st.f ? rnd(6, 50) : rnd(6, 20)) * 1000; continue; }
    if (now < st.w) continue;
    if (!st.f && LK_FRIENDS.some((g) => g.id !== f.id && lkVisiting(g.id))) continue;
    st.v = now + lkStay(f.id) * 1000;
    st.w = 0;
    if (st.f) lfriendSay(f.id, f.id === 'sapo' ? 'Cróóó!' : pick(['Oi!', 'Voltei!']));
    else toast(`${f.name} apareceu no lago! Toque nele para brincar.`);
  }
}

function lkPlayFriend(id) {
  const f = LK_FRIENDS.find((x) => x.id === id), st = lkFr(id), L = s.lk;
  if (!lkHere(id)) return;
  const now = Date.now();
  if (lcool.fplay && now < lcool.fplay) return;
  if (L.stats.love < 30) { lsay('Estou triste demais para brincar…'); return; }
  lcool.fplay = now + 1200;
  s.dc.lkPlayF++;
  if (st.v > s.gms) st.v = Math.min(st.v + 8000, s.gms + 90000);
  if (st.f) {
    st.b = clamp(st.b + 15);
    L.stats.love = clamp(L.stats.love + 8);
    lsay(`Que festa com ${f.name}!`);
    lpop('+8');
  } else {
    st.p = clamp(st.p + 20);
    if (st.p >= 100) {
      st.f = true; st.b = 100;
      toast(`A família do lago e ${f.name} agora são amigos!`);
    } else {
      lsay(`${f.name} gostou de brincar!`);
      lpop('amizade +');
    }
  }
  buzz();
  checkAch(); render(); save();
}

/* ---------- doenças e remédios da natureza ---------- */
const LK_DIS = {
  alga: { name: 'Barriga de alga', rem: 'hortela',
    symp: 'Estão com a barriga mole, soltando bolhas e fugindo do milho.',
    cause: 'O lago ficou sujo demais e eles comeram alga estragada.' },
  piolho: { name: 'Piolho de pena', rem: 'argila',
    symp: 'Coçam as penas o tempo todo, irritados e sem paciência.',
    cause: 'Faltou carinho e atenção por muito tempo.' },
  mofo: { name: 'Mofo no peito', rem: 'eucalipto',
    symp: 'Tossem e chiam, com o peito pesado depois da chuva.',
    cause: 'Ficaram molhados demais num lago que já não estava limpo.' }
};
const LK_REM = [
  { id: 'hortela', name: 'Hortelã-do-brejo', ico: '<path d="M12 21V11"/><path d="M12 14c-5 0-7-4-7-8 5 0 7 3 7 8zM12 12c4 0 6-3 6-7-4 0-6 3-6 7z"/>',
    desc: 'Chá fresquinho que acalma a barriga de quem comeu o que não devia.' },
  { id: 'argila', name: 'Banho de barro', ico: '<path d="M4 16q2-6 8-6t8 6q-8 4-16 0z"/><path d="M8 20h8"/>',
    desc: 'Lama de argila que sufoca piolhos e bichinhos escondidos nas penas.' },
  { id: 'eucalipto', name: 'Vapor de eucalipto', ico: '<path d="M8 8q-2-2 0-4M12 8q-2-2 0-4M16 8q-2-2 0-4"/><path d="M5 12h14l-1.500 8h-11z"/>',
    desc: 'Folhas amassadas na água quente: desentopem o peito de quem pegou umidade.' }
];

function lkNewSick() {
  const L = s.lk;
  let kind = null;
  if (L.stats.clean < 40 && Math.random() < 0.6) kind = 'alga';
  else if (L.stats.love < 35 && Math.random() < 0.5) kind = 'piolho';
  else if (L.wet > 4 && L.stats.clean < 70 && Math.random() < 0.45) kind = 'mofo';
  if (kind === 'alga' && lkPerkHere('sapo') && Math.random() < 0.5) {
    toast('O Seu Sapão comeu as larvas do lago e evitou uma barriga de alga!', 4000);
    lfriendSay('sapo', 'Cróóó!');
    return;
  }
  if (!kind) return;
  L.sick = { kind, miss: 0 };
  toast(`Os patos adoeceram: ${LK_DIS[kind].name}! Veja os sintomas e escolha o remédio da natureza.`, 5500);
  lsay('Não estou bem…', 4000);
}

function lkKidDies() {
  const L = s.lk;
  if (!L.kids.length) return;
  const k = L.kids.splice(Math.floor(Math.random() * L.kids.length), 1)[0];
  L.lost++;
  toast(`${k.n} não resistiu à doença. Trate a família a tempo!`, 5000);
}

function lakeDawn() {
  const L = s.lk;
  if (!L.here) return;
  // noites seguras: a raposa veio e não levou ninguém
  if (lkev.foxSeen > 0 && !lkev.loss) { L.nights++; s.dc.lkQuiet = 1; }
  lkev.foxSeen = 0; lkev.loss = false;
  if (L.hide) { lkRelease(true); toast('Amanheceu! A pata soltou os filhotes.'); }

  if (!L.sick) lkNewSick();
  else {
    L.sick.miss++;
    if (L.sick.miss === 1) toast('Os patos continuam doentes. Quem não é tratado piora!', 4500);
    if (L.sick.miss >= 2) toast('Os patos estão fracos! Use o remédio certo agora.', 4500);
    if (L.kids.length && Math.random() < (L.sick.miss >= 2 ? 0.5 : 0.25)) lkKidDies();
  }
  L.wet = 0;
  save();
}

function lkRemedy(id) {
  const L = s.lk, now = Date.now();
  if (!L.sick) { lsay('Estamos todos saudáveis!'); return; }
  if (lcool.rem && now < lcool.rem) return;
  const dis = LK_DIS[L.sick.kind];
  if (dis.rem === id) {
    L.sick = null;
    L.cured++; s.dc.lkCure++;
    lsay('Que alívio! Quá!', 3500);
    toast('Remédio certo! A família do lago está curada.', 3500);
    gain(3, 'curou a família com um remédio da natureza.');
    buzz();
  } else {
    lcool.rem = now + 5000;
    L.stats.love = clamp(L.stats.love - 8);
    lsay('Blergh! Esse não é o remédio certo.', 3500);
    toast('Os patos torceram o bico: esse não é o remédio certo. Releia os sintomas.', 3500);
  }
  checkAch(); render(); save();
}

/* ---------- inimigos: jacaré de dia, raposa de noite ---------- */
const lkev = { busy: false, timers: [], gatorIn: 50, foxIn: null, foxN: 0, foxSeen: 0, loss: false };
const llater = (fn, ms) => { const id = setTimeout(fn, ms); lkev.timers.push(id); return id; };

function cancelLakeEvents() {
  lkev.timers.forEach(clearTimeout);
  lkev.timers = [];
  lkev.busy = false;
  lkev.foxIn = null;
  lkev.gatorIn = rnd(LK_GATOR_WAIT[0], LK_GATOR_WAIT[1]) / LK_ENEMY_X;
  if (lui.gator) { lui.gator.classList.remove('on'); lui.gator.dataset.state = 'gone'; }
  if (lui.fox) lui.fox.classList.remove('on');
}

const gatorFail = () => Math.min(0.9, LK_GATOR_FAIL + (lkPerkHere('capivara') ? 0.4 : 0));
const gatorWarn = () => LK_GATOR_WARN * (lkPerkHere('sapo') ? 1.5 : 1);

function lkLoseKids(k, who) {
  const L = s.lk;
  const n = Math.min(k, L.kids.length);
  const names = [];
  for (let i = 0; i < n; i++) names.push(L.kids.splice(Math.floor(Math.random() * L.kids.length), 1)[0].n);
  if (!n) return;
  L.lost += n;
  lkev.loss = true;
  lakeSyncKids();
  toast(`${who} ${names.join(', ')}. Leve a família para o juncal a tempo!`, 4500);
  lsay('Meus filhotes!', 3500);
  buzz(); render(); save();
}

function runGator() {
  lkev.busy = true;
  const g = lui.gator, P = lui.pata;
  const warn = gatorWarn();
  teleport(g, 108, 74);
  g.classList.add('on');
  g.dataset.state = 'circle';
  glide(g, clamp(P._x + 14, 32, 80), clamp(P._y + 2, 66, 84), warn * 0.7, 'ease-in-out');
  lsay('Cuidado, jacaré!');
  toast('Jacaré no lago! Toque nele para espantar ou leve a família para o juncal.', 4000);
  if (lkPerkHere('sapo')) lfriendSay('sapo', 'Cróóó! Jacaré!');
  if (lkPerkHere('capivara') && Math.random() < 0.5) {
    llater(() => {
      if (g.dataset.state === 'circle') { lfriendSay('capivara', 'Fuuh!'); fleeGator('A Dona Capi encarou o jacaré e ele desistiu!'); }
    }, warn * 650);
  }
  llater(diveGator, warn * 1000);
}

function fleeGator(msg, byPlayer) {
  const g = lui.gator;
  g.dataset.state = 'gone';
  glide(g, 112, 74, 1.4, 'ease-in');
  if (byPlayer) { s.lk.shoo++; s.dc.lkShoo++; checkAch(); render(); save(); }
  if (msg) toast(msg);
  llater(() => { g.classList.remove('on'); lkev.busy = false; }, 1500);
}

function diveGator() {
  const g = lui.gator, L = s.lk;
  if (g.dataset.state !== 'circle') return;
  if (L.hide || !L.kids.length) { fleeGator('O jacaré desistiu: ninguém nadando por perto.'); return; }
  g.dataset.state = 'dive';
  const tgt = lui.kidEls[Math.floor(Math.random() * lui.kidEls.length)];
  if (tgt) glide(g, tgt._x, tgt._y - 1, 1, 'ease-in');
  llater(() => {
    if (L.hide) { fleeGator('O jacaré errou: a família correu para o juncal a tempo!'); return; }
    if (Math.random() < gatorFail()) {
      fleeGator(lkPerkHere('capivara') ? 'A Dona Capi se pôs no caminho e o jacaré errou o bote!' : 'O jacaré errou o bote!');
      return;
    }
    lkLoseKids(1, 'O jacaré levou');
    fleeGator('');
  }, 1100);
}

function runFox() {
  lkev.busy = true;
  const f = lui.fox, L = s.lk;
  const ty = 89;
  teleport(f, 108, ty);
  f.classList.add('on');
  toast('Uma raposa está rondando o lago!', 3000);
  glide(f, 30, ty, 9, 'linear');
  llater(() => {
    lkev.foxSeen++;
    if (L.hide || !L.kids.length) {
      toast('A raposa foi embora: a família dormiu escondida no juncal!', 4000);
      lsay('Dormem seguros.');
    } else if (Math.random() < LK_FOX_FAIL) {
      toast('A raposa escorregou na lama e desistiu!', 4000);
    } else {
      lkLoseKids(Math.max(1, Math.round(L.kids.length * 0.3)), 'A raposa levou');
    }
    glide(f, 110, ty, 3, 'ease-in');
    llater(() => {
      f.classList.remove('on');
      lkev.busy = false;
      if (lkev.foxN > 0) lkev.foxIn = 38;
    }, 3200);
    checkAch(); render(); save();
  }, 9500);
}

// chamado pelo tick() só quando você está olhando o lago
function lakeThreatTick(dt) {
  const L = s.lk;
  if (!L.here || lkev.busy) return;
  if (raining()) return;   // com chuva os inimigos ficam em casa
  const p = phaseOf(s.clock);
  if (p === 'night' && lkev.foxIn !== null) {
    lkev.foxIn -= dt;
    if (lkev.foxIn <= 0) {
      lkev.foxIn = null;
      if (L.kids.length) { lkev.foxN--; runFox(); }
    }
    return;
  }
  if (p === 'day') {
    lkev.gatorIn -= dt;
    if (lkev.gatorIn <= 0) {
      lkev.gatorIn = rnd(LK_GATOR_WAIT[0], LK_GATOR_WAIT[1]) / LK_ENEMY_X;
      if (L.kids.length && !L.hide) runGator();
    }
  }
}

// mudança de fase do dia (chamado pelo onPhase do game.js)
function lakeOnPhase(p) {
  const L = s.lk;
  if (!L.here) return;
  if (p === 'dusk' && L.kids.length && !L.hide) toast('Está anoitecendo no lago! Leve a família para o juncal.', 4000);
  if (p === 'night') {
    lkev.foxN = L.kids.length ? LK_FOX_PER_NIGHT : 0;
    lkev.foxIn = lkev.foxN ? 7 : null;
    lkev.foxSeen = 0; lkev.loss = false;
    if (L.kids.length && !L.hide && atLake()) toast('Anoiteceu! A raposa vem aí. Leve a família para o juncal!', 4000);
  }
  if (p === 'dawn') lakeDawn();
}

/* ---------- abrigo no juncal ---------- */
function lkHide() {
  const L = s.lk;
  if (!L.kids.length || L.hide) return;
  L.hide = true;
  lsay('Venham, filhotes!');
  toast('A pata está levando os filhotes para o juncal.');
  place(lui.pata, 21, 82);
  place(lui.marreco, 29, 85);
  lui.kidEls.forEach((el, i) => {
    setTimeout(() => place(el, 13 + rnd(-2, 3), 80 + rnd(0, 3)), i * 120);
    setTimeout(() => { if (L.hide) el.classList.add('inside'); }, 3600 + i * 120);
  });
  buzz(); render(); save();
}
function lkRelease(quiet) {
  const L = s.lk;
  if (!L.hide) return;
  L.hide = false;
  lui.kidEls.forEach((el) => el.classList.remove('inside'));
  if (!quiet) { lsay('Podem nadar!'); }
  lakeWander();
  if (!quiet) { render(); save(); }
}
const lkHideToggle = () => (s.lk.hide ? lkRelease() : lkHide());

/* ---------- construção e tela ---------- */
function lakeLifeBuild() {
  const ents = lui.ents;
  // inimigos (escondidos até aparecerem)
  const gator = mk('button', 'ent gator', `<span class="fl"><span class="bob">${gatorSvg}</span></span>`);
  gator.style.setProperty('--w', 30);
  gator.setAttribute('aria-label', 'Espantar o jacaré');
  place(gator, 108, 74);
  gator.addEventListener('click', () => { if (gator.dataset.state === 'circle') fleeGator('Você espantou o jacaré!', true); });
  ents.appendChild(gator);
  lui.gator = gator;
  const fox = mk('div', 'ent fox', `<span class="fl"><span class="bob">${foxSvg}</span></span>`);
  fox.style.setProperty('--w', 24);
  place(fox, 108, 89);
  ents.appendChild(fox);
  lui.fox = fox;

  // amigos do brejo
  lui.fr = {};
  for (const f of LK_FRIENDS) {
    const el = mk('button', `ent friend lkfr ${f.id === 'capivara' ? 'dk' : ''}`, `<span class="bubble"></span><span class="fl"><span class="bob">${f.svg}</span></span>`);
    el.style.setProperty('--w', f.w);
    el.setAttribute('aria-label', `Brincar com ${f.name}`);
    place(el, f.id === 'capivara' ? 80 : LK_PADS[0][0], f.id === 'capivara' ? 85 : LK_PADS[0][1]);
    el.addEventListener('click', () => lkPlayFriend(f.id));
    ents.appendChild(el);
    lui.fr[f.id] = el;
  }
  const box = $('#lkFriends');
  box.innerHTML = '';
  lui.fcards = {};
  for (const f of LK_FRIENDS) {
    const card = mk('div', 'fcard locked', `<div class="fav">${f.svg}</div><div class="finfo"><div><b>${f.name}</b> <span class="muted">${f.kind}</span></div><div class="bar"><i></i></div><p class="muted fstat"></p></div><button type="button" class="btn small">Brincar</button>`);
    $('.btn', card).addEventListener('click', () => lkPlayFriend(f.id));
    box.appendChild(card);
    lui.fcards[f.id] = { card, fill: $('.bar>i', card), stat: $('.fstat', card), btn: $('.btn', card) };
  }

  // remédios
  const rb = $('#lkRemedies');
  rb.innerHTML = '';
  lui.rem = {};
  for (const r of LK_REM) {
    const el = mk('button', 'boost remedy', `<span class="bt"><b>${icon(r.ico)} ${r.name}</b></span><span class="muted">${r.desc}</span><span class="muted bs"></span>`);
    el.type = 'button';
    el.addEventListener('click', () => lkRemedy(r.id));
    rb.appendChild(el);
    lui.rem[r.id] = el;
  }
  $('#btnLkHide').addEventListener('click', lkHideToggle);
}

function lakeLifeWander() {
  if (!lui.fr) return;
  const L = s.lk;
  const night = phaseOf(s.clock) === 'night';
  const sapo = lui.fr.sapo, capi = lui.fr.capivara;
  if (lkHere('sapo')) {
    const pad = pick(LK_PADS);
    place(sapo, pad[0] + rnd(-1, 1), pad[1]);
  }
  if (lkHere('capivara')) place(capi, 80 + rnd(-3, 3), 85 + rnd(-1, 1));
  // os filhotes adoram subir na capivara
  if (lkHere('capivara') && !night && !L.hide) {
    lui.kidEls.forEach((el, i) => { if (Math.random() < 0.5) setTimeout(() => place(el, capi._x + rnd(-6, 4), capi._y - 1 + rnd(-1, 1)), 300 + i * 200); });
  }
}

const lkPhaseNext = { day: 'Anoitece em', dusk: 'Noite em', night: 'Amanhece em', dawn: 'Dia em' };

function renderLakeLife() {
  if (!lui.fr) return;
  const L = s.lk;
  const ph = phaseOf(s.clock);

  // doença
  const sick = L.sick, dis = sick && LK_DIS[sick.kind];
  const sy = $('#lkSymp');
  sy.hidden = !sick;
  if (sick) {
    sy.textContent = `${dis.name}. ${dis.symp} Provável causa: ${dis.cause}${sick.miss ? (sick.miss >= 2 ? ' Estão fracos: trate agora!' : ' Estão piorando.') : ''}`;
    sy.classList.toggle('hot', sick.miss >= 1);
  }
  $('#lkHealthSub').textContent = sick ? 'Ache o remédio da natureza que combina com os sintomas.' : 'Todos saudáveis.';
  for (const r of LK_REM) {
    const el = lui.rem[r.id];
    el.disabled = !sick;
    $('.bs', el).textContent = sick ? 'Usar este remédio' : 'Ninguém doente';
  }
  $('#lkHealthHint').textContent = 'Prevenção natural: lago limpo evita a barriga de alga, carinho evita o piolho de pena e chuva num lago sujo dá mofo no peito. O Seu Sapão ajuda a evitar a barriga de alga.';
  for (const el of lui.ducks()) el.classList.toggle('sick', !!sick);

  // proteção
  const n = L.kids.length;
  const hb = $('#btnLkHide');
  hb.disabled = n === 0;
  hb.textContent = n === 0 ? 'Sem filhotes ainda' : (L.hide ? 'Soltar filhotes' : `Levar para o juncal (${n})`);
  const danger = !L.hide && n > 0 && (ph === 'dusk' || ph === 'night');
  hb.classList.toggle('urgent', danger);
  $('#lkPhase').textContent = `${lkPhaseNext[ph]} ${fmtClock((PHASE_END[ph] - s.clock) * TS)}`;
  const pill = $('#lkPhasePill');
  pill.textContent = PHASE_NAME[ph];
  pill.className = 'moodtag ' + (ph === 'day' ? '' : (ph === 'night' ? 'night' : 'mid'));
  let hint;
  if (n === 0) hint = 'Quando nascerem filhotes, a pata vai precisar protegê-los: de dia do jacaré, de noite da raposa. Aqui os inimigos aparecem o dobro das vezes.';
  else if (danger) hint = ph === 'dusk' ? 'Está anoitecendo. Leve os filhotes para o juncal antes que a raposa chegue!' : 'Perigo! Esconda os filhotes agora ou a raposa leva pelo menos um.';
  else if (L.hide && ph === 'night') hint = 'Os filhotes dormem escondidos no juncal.';
  else if (L.hide) hint = 'Estão no juncal. Solte quando quiser, ou ao amanhecer.';
  else hint = 'De dia o jacaré ronda o lago (toque nele para espantar). De noite a raposa vem duas vezes. Na chuva os inimigos ficam em casa.';
  $('#lkGuardHint').textContent = hint;
  $('#lkGuardStat').textContent = `Noites seguras: ${L.nights} · Jacarés espantados: ${L.shoo} · Curas: ${L.cured}`;

  // amigos
  for (const f of LK_FRIENDS) {
    const st = lkFr(f.id), c = lui.fcards[f.id], el = lui.fr[f.id];
    const isHere = lkHere(f.id), isVisit = lkVisiting(f.id);
    el.classList.toggle('here', isHere);
    el.classList.toggle('visiting', isVisit);
    c.card.classList.toggle('locked', !isHere && !st.f);
    c.fill.style.width = lkBond(f.id) + '%';
    const night = ph === 'night';
    if (st.f) {
      c.stat.textContent = isHere ? `Amigos! No lago agora. ${f.perk}` : `Amigos! ${night ? 'Foi dormir.' : 'Está fora do lago.'} Quanto mais você brinca, mais cedo volta. ${f.perk}`;
      c.btn.disabled = !isHere;
    } else if (isVisit) { c.stat.textContent = 'Está visitando! Brinque para ficarem amigos.'; c.btn.disabled = false; }
    else if (f.ok(s)) {
      c.stat.textContent = night ? 'Foi dormir. Volta de manhã.' : (st.p > 0 ? 'Foi dar uma volta. Quanto mais amizade, mais cedo volta.' : 'Deve aparecer logo…');
      c.btn.disabled = true;
    } else { c.stat.textContent = f.hint; c.btn.disabled = true; }
  }
}

// conquistas da vida selvagem do lago
const LAKE_ACH2 = [
  ['lkSapo', 'Amiga do Seu Sapão', (s) => s.lk.fr.sapo.f, 6],
  ['lkCapi', 'Amiga da Dona Capi', (s) => s.lk.fr.capivara.f, 6],
  ['lkBrejo', 'Turma do brejo', (s) => s.lk.fr.sapo.f && s.lk.fr.capivara.f, 15],
  ['lkCure1', 'Doutora do brejo', (s) => s.lk.cured >= 1, 10],
  ['lkCure3', 'Farmácia da natureza', (s) => s.lk.cured >= 3, 25],
  ['lkShoo3', 'Xô, jacaré!', (s) => s.lk.shoo >= 3, 10],
  ['lkNight5', 'Cinco noites no juncal', (s) => s.lk.nights >= 5, 18]
];
