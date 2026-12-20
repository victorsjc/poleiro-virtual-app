'use strict';
/* =====================================================================
   Economia do sítio: moedinhas, metas do dia e loja de melhorias.
   Só funções e dados: o estado global `s` vem do game.js.
   ===================================================================== */

const PRICE_SCALE = 0.7;  // multiplique para deixar a loja mais barata (0.5) ou mais cara (2)

const COIN_SVG = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#F2B01E" stroke="#B9800F" stroke-width="1.5"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#B9800F" stroke-width="1.2"/></svg>';
const icon = (p) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

// 20 melhorias: as 9 primeiras são pequenas; da 10ª em diante custam bem mais
const UPGRADES = [
  { id: 'gravetos', name: 'Cerquinha de gravetos', price: 30, ico: '<path d="M4 20V9M9 20V9M14 20V9M19 20V9M2 13h20M2 17h20"/>',
    desc: 'Uma cerquinha ao redor do terreiro: o lagarto desiste em 3 de cada 10 tentativas. Acabamento artesanal.' },
  { id: 'bebedouro', name: 'Bebedouro de lata', price: 45, ico: '<path d="M3 11h18l-2 8H5z"/><path d="M8 8c1-2 3-2 4 0M13 7c1-2 3-2 4 0"/>',
    desc: 'A água dura 25% mais. Lata de milho reciclada: chique e sustentável.' },
  { id: 'palha', name: 'Palha quentinha', price: 60, ico: '<path d="M3 20l3-9M8 20l2-11M13 20l1-12M18 20l-1-10M21 20l-3-6"/>',
    desc: 'Acaba com o friozinho do inverno: carinho e comida não caem mais rápido e ela bota no ritmo normal.' },
  { id: 'espantalho', name: 'Seu Espantalho', price: 80, ico: '<path d="M12 8v13M5 12h14"/><circle cx="12" cy="6" r="2.5"/><path d="M8 4h8"/>',
    desc: 'O gavião aparece 30% menos. Formado em Espantologia, pós-graduado em Cara Feia.' },
  { id: 'toldo', name: 'Toldo listrado', price: 100, ico: '<path d="M3 10l2-5h14l2 5z"/><path d="M3 10c0 2 3 2 3 0 0 2 3 2 3 0 0 2 3 2 3 0 0 2 3 2 3 0 0 2 3 2 3 0"/><path d="M6 13v7M18 13v7"/>',
    desc: 'Sombra no verão e abrigo da chuva para o terreiro, mesmo sem árvore. Pintinhos secos e sem insolação.' },
  { id: 'ninho2', name: 'Ninho acolchoado', price: 125, ico: '<ellipse cx="12" cy="9" rx="4" ry="5.5"/><path d="M3 15q9 8 18 0"/>',
    desc: 'O ninho guarda 5 ovos em vez de 3. Almofadas de pena inclusas.' },
  { id: 'regador', name: 'Regador de lata', price: 150, ico: '<path d="M5 9h10v9H5z"/><path d="M15 12l6-4M5 12H2"/><path d="M8 9V6h4v3"/>',
    desc: 'A árvore cresce 30% mais rápido. Chuva em lata, sob demanda.' },
  { id: 'espelho', name: 'Espelhinho vaidoso', price: 180, ico: '<ellipse cx="12" cy="10" rx="6" ry="7"/><path d="M12 17v5M9 22h6"/>',
    desc: 'O carinho cai 20% mais devagar. Ela se acha linda, e está certa.' },
  { id: 'sino', name: 'Sininho de alerta', price: 210, ico: '<path d="M6 18h12l-1.5-3V10a4.5 4.5 0 0 0-9 0v5z"/><path d="M10 20.5h4"/>',
    desc: 'Dlin-dlon! Um quarto dos gaviões foge só de ouvir o barulho.' },

  { id: 'rede', name: 'Rede anti-gavião', price: 300, ico: '<path d="M3 5h18M3 10h18M3 15h18M3 20h18M6 3v18M12 3v18M18 3v18"/>',
    desc: 'O gavião erra 60% dos mergulhos. Pesca de gavião, só que ao contrário.' },
  { id: 'piso', name: 'Piso lavável', price: 360, ico: '<path d="M3 8h18v12H3z"/><path d="M3 14h18M9 8v6M15 14v6"/>',
    desc: 'O poleiro suja 25% mais devagar. Passou pano, ficou novo.' },
  { id: 'cerca2', name: 'Cerca de tela', price: 420, ico: '<path d="M4 4v17M20 4v17"/><path d="M4 8l16 8M4 16l16-8M4 12h16"/>',
    desc: 'Tela de galinheiro de verdade: o lagarto desiste bem mais vezes. Nem o Mingau passa.' },
  { id: 'calha', name: 'Calha de chuva', price: 500, ico: '<path d="M3 8h13M16 8v7"/><path d="M13 15h6l-1 6h-4z"/><path d="M5 11v1M9 11v1"/>',
    desc: 'A chuva vira água grátis para ela e não suja mais o poleiro.' },
  { id: 'horta', name: 'Horta de ervas', price: 580, ico: '<path d="M12 21V11"/><path d="M12 14c-5 0-7-4-7-8 5 0 7 3 7 8zM12 12c4 0 6-3 6-7-4 0-6 3-6 7z"/>',
    desc: 'Folhas medicinais fresquinhas: galinha doente se cura com 1 dia de tratamento, não 2.' },
  { id: 'lanterna', name: 'Lanterna de vaga-lume', price: 680, ico: '<rect x="8" y="9" width="8" height="11" rx="2"/><path d="M9 9V7h6v2M12 13v3"/><path d="M5 5l1.5 1.5M19 5l-1.5 1.5M12 2v2"/>',
    desc: 'Em 4 de cada 10 noites o lagarto nem aparece. Vaga-lumes sindicalizados.' },
  { id: 'cataventos', name: 'Cata-vento meteorologista', price: 800, ico: '<path d="M12 22V9M5 7h14M17 5l2 2-2 2"/><circle cx="12" cy="7" r="1.5"/>',
    desc: 'Mostra a previsão do tempo de amanhã. Acerta mais que o jornal.' },
  { id: 'cofre', name: 'Cofrinho de milho', price: 950, ico: '<circle cx="9" cy="14" r="5"/><circle cx="16" cy="10" r="4"/><path d="M9 12v4"/>',
    desc: 'Todas as moedinhas de metas rendem 20% a mais. Juros de milho.' },
  { id: 'anexo', name: 'Puxadinho dos pintinhos', price: 1100, ico: '<path d="M3 20V10l6-5 6 5v10zM15 20v-6h6v6z"/>',
    desc: 'O galinheiro comporta 12 pintinhos em vez de 8. Tem até varandinha.' },
  { id: 'portao', name: 'Portãozinho com tranca', price: 1300, ico: '<path d="M4 4v17M20 4v17"/><path d="M4 7h16M4 17h16M12 7v10"/><circle cx="9" cy="12" r="1"/>',
    desc: 'Barra o lagarto com força e impede os pintinhos de fugirem quando a mãe está doente. A chave está com a galinha.' },
  { id: 'trofeu', name: 'Troféu Galinheiro Modelo', price: 1500, ico: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"/>',
    desc: 'Tudo cai 10% mais devagar e as moedinhas rendem 25% a mais. Aplausos da Associação de Galinheiros Felizes.' }
];
const BUY_MSG = {
  gravetos: 'Cerquinha instalada! Quem constrói cerca não leva susto.',
  bebedouro: 'Bebedouro instalado. Ela já está brindando com água.',
  palha: 'Palha espalhada: a casa ficou um aconchego só.',
  espantalho: 'O Seu Espantalho assumiu o posto. Sem hora extra.',
  toldo: 'Toldo erguido! Parece barraca de praia, só que de galinha.',
  ninho2: 'Ninho acolchoado: agora é suíte master.',
  regador: 'Regador de lata comprado. Plantas, preparem-se!',
  espelho: 'Ela passou 10 minutos se olhando. Vaidosa, mas linda.',
  sino: 'Dlin-dlon! Sininho pendurado.',
  rede: 'Rede estendida. Gavião, procure outro restaurante.',
  piso: 'Piso lavável assentado. Daqui só falta um tapete.',
  cerca2: 'Cerca de tela pronta: o lagarto que se vire.',
  calha: 'Calha instalada: agora a chuva trabalha de graça.',
  horta: 'Horta plantada. Hortelã, boldo e muito cheiro verde.',
  lanterna: 'Lanterna acesa! Os vaga-lumes cobram só em luz.',
  cataventos: 'O cata-vento já está de olho no céu de amanhã.',
  cofre: 'Cofrinho de milho aberto: as moedinhas agora rendem mais.',
  anexo: 'Puxadinho pronto! Mais espaço, mais piado.',
  portao: 'Portãozinho trancado. A chave é segredo de galinha.',
  trofeu: 'Troféu na estante! A Associação mandou parabéns.'
};

/* ---------- moedinhas ---------- */
const U = (id) => !!(s && s.up && s.up[id]);
const nUps = () => Object.keys(s.up).length;
const nFriends = () => Object.values(s.fr).filter((x) => x.f).length;
const priceOf = (u) => Math.round(u.price * PRICE_SCALE);
const nestMax = () => 3 + (U('ninho2') ? 2 : 0);
const maxChicks = () => 8 + (U('anexo') ? 4 : 0);
const coinMult = () => (1 + 0.3 * ageF()) * (U('cofre') ? 1.2 : 1) * (U('trofeu') ? 1.25 : 1);

function gain(n, why, raw) {
  const v = raw ? n : Math.max(1, Math.round(n * coinMult()));
  s.coins += v;
  s.earned += v;
  toast(`+${v} ${v === 1 ? 'moedinha' : 'moedinhas'}: ${why}`, 3000);
  const b = $('#btnCoins');
  if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  return v;
}

/* ---------- metas do dia ---------- */
const freshDc = () => ({
  a: { food: 0, water: 0, love: 0, clean: 0 },
  eggs: 0, laid: 0, hatched: 0, plays: 0, visits: 0, newFriend: 0, shoo: 0, tw: 0, weed: 0, fruit: 0,
  loveDusk: 0, cleanDusk: 0, chicksDusk: 0, gather: 0, chicksNight: 0, quiet: 0, rainAct: 0,
  lkClean: 0, lkFeed: 0, lkSwim: 0, lkEgg: 0, lkHatch: 0, lkShoo: 0, lkCure: 0, lkPlayF: 0, lkQuiet: 0
});

// sp = meta ligada à fase da vida, estação ou clima (aparece com prioridade)
const GOALS = [
  { id: 'love2', grp: 'love', name: 'Spa das penas', txt: 'Faça carinho 2 vezes', need: 2, coins: 5, get: (d) => d.a.love, ok: (c) => c.love < 85 },
  { id: 'clean2', grp: 'clean', name: 'Faxina de gala', txt: 'Limpe o poleiro 2 vezes', need: 2, coins: 6, get: (d) => d.a.clean, ok: () => true },
  { id: 'water1', grp: 'water', name: 'Hidratação em dia', txt: 'Dê água 1 vez', need: 1, coins: 3, get: (d) => d.a.water, ok: (c) => c.water < 85 },
  { id: 'food1', grp: 'food', name: 'Hora do rango', txt: 'Dê milho 1 vez', need: 1, coins: 3, get: (d) => d.a.food, ok: (c) => c.food < 85 },
  { id: 'egg1', grp: 'eggs', name: 'Ovo na cesta', txt: 'Colete 1 ovo', need: 1, coins: 5, get: (d) => d.eggs, ok: (c) => c.laid >= 1 },
  { id: 'lay1', grp: 'lay', name: 'Aposentadoria? Nem pensar', txt: 'Ela deve botar 1 ovo hoje', need: 1, coins: 6, get: (d) => d.laid, ok: () => true },
  { id: 'hatch1', grp: 'hatch', name: 'Parto sem drama', txt: 'Faça nascer 1 pintinho', need: 1, coins: 10, get: (d) => d.hatched, ok: (c) => c.eggs > 0 || c.inc },
  { id: 'play2', grp: 'play', name: 'Fofoca do sítio', txt: 'Brinque com 2 bichos', need: 2, coins: 6, get: (d) => d.plays, ok: (c) => c.unlocked >= 1 },
  { id: 'visits2', grp: 'visits', name: 'Casa cheia', txt: 'Receba 2 visitas de bichos', need: 2, coins: 5, get: (d) => d.visits, ok: (c) => c.unlocked >= 1 },
  { id: 'newfriend', grp: 'friend', name: 'Amizade nova', txt: 'Faça amizade com um novo bicho', need: 1, coins: 12, get: (d) => d.newFriend, ok: (c) => c.canBefriend },
  { id: 'gather', grp: 'night', name: 'Hora da soneca', txt: 'Pintinhos no poleiro quando a noite chegar', need: 1, coins: 7, get: (d) => d.gather, ok: (c) => c.chicks >= 1 },
  { id: 'quiet', grp: 'night', name: 'Noite tranquila', txt: 'Amanheça sem perder ninguém', need: 1, coins: 8, get: (d) => d.quiet, ok: (c) => c.chicks >= 1 },
  { id: 'shoo', grp: 'hawk', name: 'Xô, gavião!', txt: 'Espante 1 gavião (toque nele)', need: 1, coins: 8, get: (d) => d.shoo, ok: (c) => c.chicks >= 1 && c.wx !== 'rain' },
  { id: 'kids3', grp: 'kids', name: 'Escola de pintinhos', txt: 'Tenha 3 pintinhos vivos ao entardecer', need: 1, coins: 7, get: (d) => (d.chicksDusk >= 3 ? 1 : 0), ok: (c) => c.chicks >= 2 },
  { id: 'loveDusk', grp: 'love', name: 'Coração aquecido', txt: 'Entardeça com carinho em 60% ou mais', need: 1, coins: 5, get: (d) => d.loveDusk, ok: () => true },
  { id: 'cleanDusk', grp: 'clean', name: 'Lençol limpo', txt: 'Entardeça com o poleiro em 80% ou mais', need: 1, coins: 7, get: (d) => d.cleanDusk, ok: () => true },
  { id: 'weed1', grp: 'weed', name: 'Capinadora de plantão', txt: 'Capine o mato 1 vez', need: 1, coins: 5, get: (d) => d.weed, ok: (c) => c.weeds >= 25 },
  { id: 'tw1', grp: 'tree', name: 'Plantinha com sede', txt: 'Regue a árvore', need: 1, coins: 5, get: (d) => d.tw, ok: (c) => c.tree >= 1 && c.treeW < 75 },
  { id: 'fruit', grp: 'tree', name: 'Feira do sítio', txt: 'Colha as frutas da árvore', need: 1, coins: 8, get: (d) => d.fruit, ok: (c) => c.fruit >= 1 },

  // metas do lago (só aparecem depois que a galinha descobre o lago)
  { id: 'lkClean', grp: 'lkclean', name: 'Lago de cartão-postal', txt: 'Limpe o lago 2 vezes', need: 2, coins: 6, get: (d) => d.lkClean, ok: (c) => c.lake },
  { id: 'lkFeed', grp: 'lkfeed', name: 'Banquete aquático', txt: 'Dê milho aos patos', need: 1, coins: 3, get: (d) => d.lkFeed, ok: (c) => c.lake && c.lkFood < 85 },
  { id: 'lkSwim', grp: 'lkswim', name: 'Nado sincronizado', txt: 'Nade com a família do lago 2 vezes', need: 2, coins: 6, get: (d) => d.lkSwim, ok: (c) => c.lake && c.lkKids >= 1 },
  { id: 'lkEgg', grp: 'lkegg', name: 'Omelete de pata', txt: 'Colete 1 ovo de pata', need: 1, coins: 5, get: (d) => d.lkEgg, ok: (c) => c.lake && c.lkLaid >= 1 },
  { id: 'lkHatch', grp: 'lkhatch', name: 'Mais um na fila indiana', txt: 'Faça nascer 1 filhote de pato', need: 1, coins: 10, get: (d) => d.lkHatch, ok: (c) => c.lake && (c.lkEggs > 0 || c.lkInc) },

  { id: 'lkCure', grp: 'lkcure', name: 'Farmácia da natureza', txt: 'Cure a família do lago com um remédio natural', need: 1, coins: 12, get: (d) => d.lkCure, ok: (c) => c.lkSick },
  { id: 'lkShoo', grp: 'lkshoo', name: 'Xô, jacaré!', txt: 'Espante 1 jacaré (toque nele)', need: 1, coins: 8, get: (d) => d.lkShoo, ok: (c) => c.lake && c.lkKids >= 1 && c.wx !== 'rain' },
  { id: 'lkFriend', grp: 'lkfriend', name: 'Amizade anfíbia', txt: 'Brinque com um bicho do lago', need: 1, coins: 5, get: (d) => d.lkPlayF, ok: (c) => c.lkFriends >= 1 },
  { id: 'lkQuiet', grp: 'lkquiet', name: 'Noite sem sustos no lago', txt: 'Amanheça com a família inteira no lago', need: 1, coins: 8, get: (d) => d.lkQuiet, ok: (c) => c.lake && c.lkKids >= 1 },

  // metas do momento: clima, estação e fase da vida
  { id: 'rainCare', grp: 'rain', sp: 1, name: 'Chuva de ouro', txt: 'Cuide da galinha durante a chuva (2 cuidados)', need: 2, coins: 8, get: (d) => d.rainAct, ok: (c) => c.rainDay },
  { id: 'heat', grp: 'water', sp: 1, name: 'Calorão', txt: 'Dê água à galinha no verão', need: 1, coins: 5, get: (d) => d.a.water, ok: (c) => c.se === 'verao' && c.water < 90 },
  { id: 'cold2', grp: 'love', sp: 1, name: 'Friozinho no coração', txt: 'Faça carinho 2 vezes no inverno', need: 2, coins: 7, get: (d) => d.a.love, ok: (c) => c.se === 'inverno' && c.love < 85 },
  { id: 'leaves2', grp: 'clean', sp: 1, name: 'Varrendo folhas', txt: 'Limpe o poleiro 2 vezes no outono', need: 2, coins: 7, get: (d) => d.a.clean, ok: (c) => c.se === 'outono' },
  { id: 'garden2', grp: 'tree', sp: 1, name: 'Mão na terra', txt: 'Regue a árvore e capine o mato', need: 2, coins: 8, get: (d) => Math.min(1, d.tw) + Math.min(1, d.weed), ok: (c) => c.se === 'primavera' && c.tree >= 1 && c.weeds >= 25 && c.treeW < 75 },
  { id: 'curious', grp: 'play', sp: 1, name: 'Curiosa demais', txt: 'Conheça um bicho: brinque 1 vez', need: 1, coins: 5, get: (d) => d.plays, ok: (c) => c.st === 'jovem' && c.unlocked >= 1 },
  { id: 'boss', grp: 'eggs', sp: 1, name: 'Chefe do terreiro', txt: 'Colete 2 ovos', need: 2, coins: 9, get: (d) => d.eggs, ok: (c) => c.st === 'adulta' && c.laid >= 1 },
  { id: 'mama', grp: 'kids', sp: 1, name: 'Mamãe coruja', txt: 'Tenha 4 pintinhos vivos ao entardecer', need: 1, coins: 10, get: (d) => (d.chicksDusk >= 4 ? 1 : 0), ok: (c) => c.st === 'experiente' && c.chicks >= 3 },
  { id: 'stories', grp: 'love', sp: 1, name: 'Hora da história', txt: 'Faça carinho 2 vezes, contando causos', need: 2, coins: 8, get: (d) => d.a.love, ok: (c) => c.st === 'idosa' && c.chicks >= 1 && c.love < 85 },
  { id: 'nap', grp: 'night', sp: 1, name: 'Soneca merecida', txt: 'Entardeça com poleiro 80%+ e carinho 60%+', need: 1, coins: 9, get: (d) => (d.cleanDusk && d.loveDusk ? 1 : 0), ok: (c) => c.st === 'idosa' }
];
const GOAL_BY = Object.fromEntries(GOALS.map((g) => [g.id, g]));

function goalCtx() {
  return {
    st: stageNow().id, se: seasonNow().id, wx: s.wx, rainDay: s.rainAt !== null || s.rainLeft > 0,
    chicks: s.chicks.length, laid: s.laid, eggs: s.eggs, inc: s.inc !== null,
    unlocked: FRIENDS.filter((f) => s.fr[f.id].f || f.ok(s)).length,
    canBefriend: FRIENDS.some((f) => !s.fr[f.id].f && f.ok(s)),
    tree: s.tree.st, treeW: s.tree.w, fruit: s.tree.fruit, weeds: s.weeds, shaded: shaded(),
    food: s.stats.food, water: s.stats.water, love: s.stats.love,
    lake: !!s.lk.here, lkKids: s.lk.kids.length, lkLaid: s.lk.laid, lkEggs: s.lk.eggs, lkInc: s.lk.inc !== null, lkFood: s.lk.stats.food,
    lkSick: !!s.lk.sick, lkFriends: LK_FRIENDS.filter((f) => s.lk.fr[f.id].f || f.ok(s)).length
  };
}

function rollGoals() {
  const c = goalCtx();
  const pool = GOALS.filter((g) => g.ok(c));
  const spec = pool.filter((g) => g.sp), gen = pool.filter((g) => !g.sp);
  const chosen = [], used = new Set();
  const take = (arr) => {
    const cand = arr.filter((g) => !used.has(g.grp));
    if (!cand.length) return false;
    const g = pick(cand);
    chosen.push(g); used.add(g.grp);
    return true;
  };
  take(spec);
  if (Math.random() < 0.4) take(spec);
  while (chosen.length < 3 && take(gen)) { /* completa com metas comuns */ }
  while (chosen.length < 3 && take(spec)) { /* ou com as do momento */ }
  s.goals = chosen.map((g) => g.id);
  s.gdone = {};
  s.dc = freshDc();
}

function checkGoals() {
  let all = true, any = false;
  for (const id of s.goals) {
    const g = GOAL_BY[id];
    if (!s.gdone[id] && g.get(s.dc, s) >= g.need) {
      s.gdone[id] = 1; s.gd++; any = true;
      gain(g.coins, `meta "${g.name}" cumprida!`);
    }
    if (!s.gdone[id]) all = false;
  }
  if (any && all && s.goals.length && !s.gdone.bonus) {
    s.gdone.bonus = 1;
    gain(6, 'dia perfeito! Todas as metas cumpridas.');
  }
  if (any) save();
}

// fotos do dia, tiradas nas mudanças de fase
function economyPhase(p) {
  const d = s.dc;
  if (p === 'dusk') {
    d.loveDusk = s.stats.love >= 60 ? 1 : 0;
    d.cleanDusk = s.stats.clean >= 80 ? 1 : 0;
    d.chicksDusk = s.chicks.length;
  } else if (p === 'night') {
    d.gather = s.inside ? 1 : 0;
    d.chicksNight = s.chicks.length;
  } else if (p === 'dawn') {
    d.quiet = (d.chicksNight > 0 && s.chicks.length >= d.chicksNight) ? 1 : 0;
    if (s.tree.st >= 3 && !s.hs) gain(1, 'dormiu como um passarinho no galho. Sono de beleza!', true);
  }
}

const MESADA = [
  'a mesada do galinheiro caiu na conta',
  'pintinhos e amigos pagaram o aluguel em milho',
  'o síndico do terreiro repassou a taxa de condomínio',
  'a vovó cacarejou e deixou um trocadinho',
  'os bichos do sítio fizeram uma vaquinha'
];

function economyNewDay() {
  const kids = s.lk && s.lk.here ? s.lk.kids.length : 0;
  const m = Math.min(s.chicks.length + kids, 12) + nFriends();
  if (s.dn > 0 && m > 0) gain(m, `${pick(MESADA)} (${s.chicks.length} pintinhos${kids ? `, ${kids} filhotes de pato` : ''} e ${nFriends()} amigos).`);
  rollGoals();
}

/* ---------- aceleração do tempo ---------- */
const BOOST_MULT = { all: 2, hatch: 10, lay: 10 };   // força de cada aceleração
const BOOSTS = [
  { id: 'all', key: 'bl', name: 'Tempo 2x', secs: 60, cost: 10, txt: '1 minuto', desc: 'Tudo anda 2x mais rápido: sítio e lago, dia, fome, sede, ovos, visitas, plantas e prazos.' },
  { id: 'hatch', key: 'bh', name: 'Chocar 10x', secs: 30, cost: 3, txt: '30 segundos', desc: 'Só o choco do ovo anda 10x mais rápido (no habitat em que você está).' },
  { id: 'lay', key: 'bg', name: 'Ovos 10x', secs: 30, cost: 3, txt: '30 segundos', desc: 'A postura anda 10x mais rápida (no habitat em que você está): colete os ovos logo.' }
];
// a postura só avança com a galinha bem cuidada, o ninho com vaga e sem ovo no choco
const canLay = () => s.inc === null && s.nest < nestMax() && isGood() && !(s.hs && s.hs.stage === 'weak');
// choco e postura valem para o habitat aberto no momento (sítio ou lago)
const hatchOn = () => (atLake() ? s.lk.inc !== null : s.inc !== null);
const layOn = () => (atLake() ? lkCanLay() : canLay());
function boostReason(b) {
  if (s[b.key] > 0) return 'Ativo';
  const lake = atLake();
  if (b.id === 'hatch' && !hatchOn()) return 'Sem ovo no choco';
  if (b.id === 'lay') {
    if (lake) {
      if (s.lk.inc !== null) return 'Está chocando';
      if (s.lk.nest >= LK_NEST_MAX) return 'Ninho cheio';
      if (!lkCanLay()) return 'Cuide deles primeiro';
    } else {
      if (s.inc !== null) return 'Está chocando';
      if (s.nest >= nestMax()) return 'Ninho cheio';
      if (!canLay()) return 'Cuide dela primeiro';
    }
  }
  if (s.coins < b.cost) return `Faltam ${b.cost - s.coins}`;
  return '';
}
function buyBoost(id) {
  const b = BOOSTS.find((x) => x.id === id);
  if (!b || boostReason(b)) return;
  s.coins -= b.cost;
  s[b.key] = b.secs;
  toast(`${b.name} ligado por ${b.txt}!`, 2500);
  buzz(); render(); save();
}
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.ceil(sec % 60) % 60).padStart(2, '0')}`;
function renderBoost() {
  for (const box of document.querySelectorAll('.boostlist')) {
    if (!box.children.length) {
      for (const b of BOOSTS) {
        const el = mk('button', 'boost', `<span class="bt"><b>${b.name}</b><span class="bc"></span></span><span class="muted">${b.desc}</span><span class="muted bs"></span>`);
        el.type = 'button';
        el.dataset.id = b.id;
        el.addEventListener('click', () => buyBoost(b.id));
        box.appendChild(el);
      }
    }
    for (const b of BOOSTS) {
      const el = box.querySelector(`[data-id="${b.id}"]`);
      const why = boostReason(b), on = s[b.key] > 0;
      el.disabled = !!why;
      el.classList.toggle('on', on);
      $('.bc', el).innerHTML = on ? `Ativo · ${mmss(s[b.key])}` : `${COIN_SVG}${b.cost}`;
      $('.bs', el).textContent = on ? '' : (why || `Dura ${b.txt}`);
    }
  }
  const act = BOOSTS.filter((b) => s[b.key] > 0).map((b) => `${b.name} ${mmss(s[b.key])}`);
  for (const id of ['#boostChip', '#lboostChip']) {
    const chip = $(id);
    if (!chip) continue;
    chip.hidden = !act.length;
    if (act.length) chip.textContent = act.join(' · ');
  }
  for (const id of ['#scene', '#lscene']) { const sc = $(id); if (sc) sc.classList.toggle('fast', s.bl > 0); }
}

/* ---------- loja ---------- */
function buyUpgrade(id) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || s.up[id]) return;
  const pr = priceOf(u);
  if (s.coins < pr) { toast(`Faltam ${pr - s.coins} moedinhas para ${u.name}.`, 2500); return; }
  s.coins -= pr;
  s.up[id] = 1;
  toast(BUY_MSG[id], 3500);
  buzz(); checkAch(); render(); save();
}

let shopOpen = false;
function renderShop() {
  if (!shopOpen) return;
  const box = $('#shopList');
  const top = box.parentElement.scrollTop;
  box.innerHTML = '';
  $('#shopCoins').textContent = s.coins;
  $('#shopSub').textContent = `${nUps()} de ${UPGRADES.length} melhorias compradas. As moedinhas vêm de metas do dia e conquistas.`;
  UPGRADES.forEach((u, i) => {
    if (i === 0) box.appendChild(mk('h2', 'shophd', 'Pequenas melhorias'));
    if (i === 9) box.appendChild(mk('h2', 'shophd', 'Melhorias grandes'));
    const have = !!s.up[u.id], pr = priceOf(u), can = s.coins >= pr;
    const el = mk('div', 'item' + (have ? ' have' : ''),
      `<div class="ico">${icon(u.ico)}</div><div class="inf"><b>${i + 1}. ${u.name}</b><p class="muted">${u.desc}</p></div>`);
    const b = mk('button', 'btn small buy', have ? 'Comprado' : `${COIN_SVG}<span>${pr}</span>`);
    b.type = 'button';
    b.disabled = have || !can;
    if (!have && !can) b.title = `Faltam ${pr - s.coins}`;
    b.addEventListener('click', () => buyUpgrade(u.id));
    el.appendChild(b);
    if (!have && !can) el.appendChild(mk('span', 'need muted', `faltam ${pr - s.coins}`));
    box.appendChild(el);
  });
  box.parentElement.scrollTop = top;
}
function openShop() {
  shopOpen = true;
  $('#shop').hidden = false;
  const back = atLake() ? 'Voltar ao lago' : 'Voltar ao sítio';
  $('#btnShopTop').textContent = back;
  $('#btnShopClose').textContent = back;
  renderShop();
}
function closeShop() { shopOpen = false; $('#shop').hidden = true; }

/* ---------- tela ---------- */
function renderEconomy() {
  $('#cCoins').textContent = s.coins;
  renderBoost();
  checkGoals();
  // metas do dia: cada tela mostra as suas (as do lago ficam no lago)
  for (const list of document.querySelectorAll('.goals')) {
    const lakeList = list.dataset.h === 'lago';
    const ids = s.goals.filter((id) => id.startsWith('lk') === lakeList);
    const sig = ids.join(',');
    if (list.dataset.sig !== sig) {
      list.dataset.sig = sig;
      list.innerHTML = '';
      if (!ids.length) list.appendChild(mk('li', 'muted hint', lakeList ? 'Hoje não saiu nenhuma meta do lago. As de hoje estão na tela das galinhas.' : 'Hoje só saíram metas do lago. Veja a tela dos patos!'));
      for (let i = 0; i < ids.length; i++) list.appendChild(mk('li', 'goal', '<span class="gchk"></span><div class="gtx"><b></b><span class="muted"></span></div><span class="gco"></span>'));
    }
    ids.forEach((id, i) => {
      const g = GOAL_BY[id], li = list.children[i];
      const v = Math.min(g.need, Math.floor(g.get(s.dc, s)));
      li.classList.toggle('done', !!s.gdone[id]);
      $('b', li).textContent = g.name;
      $('.muted', li).textContent = `${g.txt} (${v}/${g.need})`;
      $('.gco', li).innerHTML = `+${Math.max(1, Math.round(g.coins * coinMult()))}${COIN_SVG}`;
    });
  }
  const done = s.goals.filter((id) => s.gdone[id]).length;
  const sub = s.gdone.bonus ? 'Dia perfeito! Volte amanhã para novas metas.' : `${done} de ${s.goals.length} cumpridas hoje. Metas novas a cada dia do sítio.`;
  for (const el of document.querySelectorAll('.goalsub')) el.textContent = sub;
  if (shopOpen) renderShop();
}
