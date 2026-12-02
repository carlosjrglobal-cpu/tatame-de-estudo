'use strict';
const YTMAX = 10; // máximo de links do YouTube por dica (fica no topo: o histórico é lido antes do resto)
/* Tatame de Estudo — versão 2
   Dados: lessons.json (gerado por ferramentas/gerar-lista.js a partir de E:\JIU JITSU).
   Estado do aluno: navegador (sempre) + conta claude.ai (quando a página roda publicada). */

// ---------------- Rótulos ----------------
const POSL = {
  'guarda-fechada': 'Guarda fechada', 'meia-guarda': 'Meia guarda', 'guarda-profunda': 'Meia profunda',
  'aranha': 'Aranha', 'lacada': 'Laçada', 'guarda-x': 'Guarda X', 'de-la-riva': 'De La Riva', 'one-leg': 'One leg',
  '50-50': '50-50', 'gancho': 'Gancho', 'lapela': 'Lapela', 'borboleta': 'Borboleta', 'guarda-aberta': 'Guarda aberta',
  'guarda-geral': 'Guarda (geral)', 'montada': 'Montada', 'cem-kg': 'Cem quilos', 'joelho-barriga': 'Joelho na barriga',
  'norte-sul': 'Norte-sul', 'costas': 'Costas', 'quatro-apoios': 'Quatro apoios', 'em-pe': 'Em pé e quedas',
  'chave-de-pe': 'Chaves de pé', 'geral': 'Geral',
};
const TIPOL = {
  conceito: 'Conceito e fundamentos', controle: 'Controle', retencao: 'Retenção', raspagem: 'Raspagem', passagem: 'Passagem',
  finalizacao: 'Finalização', defesa: 'Defesa e escape', queda: 'Queda', transicao: 'Transição',
  'drill-dupla': 'Drill em dupla', 'drill-solo': 'Drill solo', 'drill-seq': 'Drill de sequência',
};
const TRANK = { conceito: 0, controle: 1, retencao: 2, raspagem: 3, passagem: 3, finalizacao: 3, defesa: 3, queda: 3, transicao: 3, 'drill-dupla': 4, 'drill-solo': 4, 'drill-seq': 4 };
// etiqueta "drill" antiga (correções feitas antes da divisão) vira drill de sequência
function tiposAtuais(a) { return a.map((t) => (t === 'drill' ? 'drill-seq' : t)).filter((t, i, v) => TIPOL[t] && v.indexOf(t) === i); }
const TECL = { kimura: 'Kimura', americana: 'Americana', armlock: 'Armlock', triangulo: 'Triângulo', omoplata: 'Omoplata', guilhotina: 'Guilhotina', estrangulamento: 'Estrangulamento', 'chave-de-pe': 'Chave de pé', katagatame: 'Katagatame', 'mao-de-vaca': 'Mão de vaca' };
// Conceitos: a intenção por trás da técnica (método do Guitarrari). Valem em qualquer posição.
// O que é cada anotação da aba Dicas
const KINDL = { dica: 'Dica', tecnica: 'Técnica', 'drill-solo': 'Drill solo', 'drill-dupla': 'Drill em dupla', 'drill-seq': 'Drill de sequência' };
const CONL = {
  extensao: 'Extensão', compactacao: 'Compactação', segmentacao: 'Segmentação', 'duplo-controle': 'Duplo controle',
  isolamento: 'Isolamento', alinhamento: 'Alinhamento', base: 'Base e equilíbrio', postura: 'Postura',
  estrutura: 'Estrutura e frames', alavanca: 'Alavanca', peso: 'Peso e pressão', distancia: 'Distância',
  angulo: 'Ângulo', espaco: 'Espaço', timing: 'Timing', pegada: 'Pegadas', conexao: 'Conexão',
};

// Jogo: onde a aula acontece, tirado da posição junto com o tipo da aula.
// Ex.: meia guarda + passagem = Por cima; meia guarda + raspagem = Por baixo; montada + defesa = Escape.
const JOGOS = { baixo: 'Por baixo', cima: 'Por cima', escape: 'Escape', costas: 'Costas', pernas: 'Pernas', pe: 'Em pé', geral: 'Geral' };
const FASES = { defesa: 'Defesa', controle: 'Controle', ataque: 'Ataque' };
const P_GUARDAS = ['guarda-fechada', 'meia-guarda', 'guarda-profunda', 'aranha', 'lacada', 'guarda-x', 'de-la-riva', 'one-leg', 'gancho', 'lapela', 'borboleta', 'guarda-aberta', 'guarda-geral'];
const P_DOM = ['montada', 'cem-kg', 'joelho-barriga', 'norte-sul'];
function jogoPos(x) {
  const t = (k) => x.tipo.indexOf(k) >= 0, out = [];
  const add = (j, p) => { const k = j + '|' + p; if (out.indexOf(k) < 0) out.push(k); };
  x.pos.forEach((p) => {
    if (P_GUARDAS.indexOf(p) >= 0) {
      if (t('passagem')) add('cima', p);
      if (!t('passagem') || t('raspagem') || t('retencao')) add('baixo', p);
    } else if (P_DOM.indexOf(p) >= 0) add(t('defesa') ? 'escape' : 'cima', p);
    else if (p === 'costas' || p === 'quatro-apoios') { add('costas', p); if (t('defesa')) add('escape', p); }
    else if (p === 'chave-de-pe' || p === '50-50') { add('pernas', p); if (p === '50-50' && t('raspagem')) add('baixo', p); }
    else if (p === 'em-pe') add('pe', p);
    else add('geral', p);
  });
  return out;
}
// Fase do método de estudo: defesa, controle, ataque. Aula só de conceito ou drill vale nas três (lista vazia).
function fasesDe(x) {
  const t = (k) => x.tipo.indexOf(k) >= 0, f = [];
  if (t('defesa') || t('retencao')) f.push('defesa');
  if (t('controle')) f.push('controle');
  if (['raspagem', 'passagem', 'finalizacao', 'transicao', 'queda'].some(t)) f.push('ataque');
  return f;
}
const FAIXAS = { branca: 'Branca', azul: 'Azul', roxa: 'Roxa', marrom: 'Marrom', preta: 'Preta' };
const FRANK = { branca: 0, azul: 1, roxa: 2, marrom: 3, preta: 4 };
const NIVEIS = { basico: 'Básico', intermediario: 'Intermediário', avancado: 'Avançado' };
const MODL = { k: 'Kimono', n: 'NO GI', a: 'Ambos' };
const ORIGL = { camp: 'CAMP', seminario: 'Seminário', longo: 'Vídeo longo', avulso: 'Avulso' };
const NOVA_DIAS = 14, LIM_SEMANA = 80, PORTA_LOCAL = 8765;
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// computador com mouse: no app publicado, miniatura e título abrem o vídeo no PC (como o botão "Abrir no PC")
const PC = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
function urlNoPC(id, t, fim) { return 'http://localhost:' + PORTA_LOCAL + '/abrir?id=' + encodeURIComponent(id) + (t != null ? '&t=' + t : '') + (fim != null ? '&f=' + fim : ''); }
if (LOCAL) document.documentElement.classList.add('local');

// ---------------- Armazenamento no navegador ----------------
const LS = 'tatame2.';
function lsGet(k, d) { try { const v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { /* navegador sem armazenamento */ } }

function estadoVazio() { return { prog: {}, queue: [], ov: {}, cf: {}, myf: 'branca', dicas: [], dseed: false, imp: [], custom: { pos: {}, tec: {}, con: {}, tipo: {} }, curr: {}, fav: {}, capas: {}, cron: cronPadrao(), ttcats: [], t: 0 }; }
function normCustom(c) {
  const r = { pos: {}, tec: {}, con: {}, tipo: {} };
  if (c && typeof c === 'object') ['pos', 'tec', 'con', 'tipo'].forEach((g) => {
    const m = c[g]; if (!m || typeof m !== 'object') return;
    Object.keys(m).slice(0, 200).forEach((k) => { if (/^u-[a-z0-9-]{1,48}$/.test(k) && typeof m[k] === 'string' && m[k].trim()) r[g][k] = m[k].trim().slice(0, 60); });
  });
  return r;
}
function normDica(d, cu) {
  cu = cu || S.custom;
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !String(d.faca || '').trim()) return null;
  const arr = (v, ok, g) => (Array.isArray(v) ? v.filter((k, i) => (ok[k] || cu[g][k]) && v.indexOf(k) === i) : []);
  const seg = (v) => (typeof v === 'number' && v >= 0 ? Math.round(v) : null);
  // vídeos ligados: cada um é uma aula, com trecho opcional (de–até). Dicas antigas tinham uma aula só.
  const refs = (Array.isArray(d.refs) ? d.refs : d.aula ? [{ aula: d.aula, ts: d.ts, fim: d.fim }] : [])
    .filter((r) => r && typeof r.aula === 'string' && r.aula).slice(0, 10)
    .map((r) => { const a = seg(r.ts), z = seg(r.fim); return { aula: r.aula, ts: a, fim: z != null && a != null && z > a ? z : null }; });
  return {
    id: d.id, k: KINDL[d.k] ? d.k : 'dica',
    sit: String(d.sit || '').slice(0, 300), faca: String(d.faca).slice(0, 2000), pq: String(d.pq || '').slice(0, 300),
    pos: arr(d.pos, POSL, 'pos'), fase: FASES[d.fase] ? d.fase : '', con: arr(d.con, CONL, 'con'), tec: arr(d.tec, TECL, 'tec'), tipo: arr(d.tipo, TIPOL, 'tipo'), star: false, // 01/12: ele tirou a dica-estrela e a revisão do app

    refs,
    orig: d.orig === 'treino' ? 'treino' : '', data: /^\d{4}-\d{2}-\d{2}$/.test(d.data || '') ? d.data : '', prof: String(d.prof || '').slice(0, 60), sei: !!d.sei,
    yt: Array.isArray(d.yt) ? d.yt.filter((y) => y && typeof y.v === 'string' && /^[A-Za-z0-9_-]{11}$/.test(y.v)).slice(0, YTMAX).map((y) => ({ v: y.v, t: seg(y.t) })) : [],
    img: Array.isArray(d.img) ? d.img.filter((x) => typeof x === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(x)).slice(0, 6) : [],
    liga: Array.isArray(d.liga) ? d.liga.filter((l) => l && typeof l.id === 'string' && l.id !== d.id).map((l) => ({ id: l.id, se: String(l.se || '').slice(0, 200) })).slice(0, 12) : [],
    cx: Math.max(0, Math.min(5, +d.cx || 0)), prox: typeof d.prox === 'string' ? d.prox : '', criada: typeof d.criada === 'string' ? d.criada : '',
    // área "Testado no treino": tt = dia em que entrou ('' = não está lá); ttc = categorias dele (ids de S.ttcats)
    tt: /^\d{4}-\d{2}-\d{2}$/.test(d.tt || '') ? d.tt : '',
    ttc: Array.isArray(d.ttc) ? [...new Set(d.ttc.filter((k) => typeof k === 'string' && /^c-[a-z0-9-]{1,48}$/.test(k)))].slice(0, 20) : [],
  };
}
// categorias que ele cria na área "Testado no treino"
function normTtcats(v) {
  if (!Array.isArray(v)) return [];
  const vistos = new Set();
  return v.filter((c) => c && typeof c.id === 'string' && /^c-[a-z0-9-]{1,48}$/.test(c.id) && typeof c.nome === 'string' && c.nome.trim() && !vistos.has(c.id) && vistos.add(c.id))
    .map((c) => ({ id: c.id, nome: c.nome.trim().slice(0, 40) })).slice(0, 40);
}
function normalizar(o) {
  const e = estadoVazio();
  if (!o || typeof o !== 'object') return e;
  if (o.prog && typeof o.prog === 'object') e.prog = Object.assign({}, o.prog);
  if (Array.isArray(o.queue)) e.queue = [...new Set(o.queue.filter((x) => typeof x === 'string'))];
  if (o.ov && typeof o.ov === 'object') e.ov = JSON.parse(JSON.stringify(o.ov));
  if (o.cf && typeof o.cf === 'object') e.cf = Object.assign({}, o.cf);
  if (FAIXAS[o.myf]) e.myf = o.myf;
  e.custom = normCustom(o.custom);
  if (o.curr && typeof o.curr === 'object') Object.keys(o.curr).forEach((k) => { if (/^[a-z0-9-]{1,40}$/.test(k) && (o.curr[k] === 'a' || o.curr[k] === 's')) e.curr[k] = o.curr[k]; });
  if (Array.isArray(o.dicas)) e.dicas = o.dicas.map((d) => normDica(d, e.custom)).filter(Boolean);
  e.dseed = !!o.dseed;
  if (Array.isArray(o.imp)) e.imp = o.imp.filter((k) => typeof k === 'string' && k.length <= 40).slice(0, 100);
  if (o.fav && typeof o.fav === 'object') Object.keys(o.fav).forEach((k) => { if (/^[A-Za-z0-9_-]{4,40}$/.test(k) && /^\d{4}-\d{2}-\d{2}$/.test(o.fav[k])) e.fav[k] = o.fav[k]; });
  e.cron = normCron(o.cron);
  e.capas = normCapas(o.capas);
  e.ttcats = normTtcats(o.ttcats);
  e.t = +o.t || 0;
  return e;
}
let S = normalizar(lsGet('estado', null));
const F = Object.assign({ jogo: 'todos', fase: '', pos: 'guarda-fechada', tipos: [], outras: true, hide: false, novas: false, fav: false, q: '', tec: '', con: '', mod: 'todas', vista: 'lista', lim: 60 }, lsGet('filtro', {}));
if (!JOGOS[F.jogo]) F.jogo = 'todos';
if (!FASES[F.fase]) F.fase = '';
if (F.con && !CONL[F.con]) F.con = '';
if (F.pos !== 'todas' && !POSL[F.pos]) F.pos = 'todas';
F.lim = 60;
F.tipos = tiposAtuais(Array.isArray(F.tipos) ? F.tipos : []);

// ---------------- Sincronização com a conta (db) ----------------
const Sync = { estado: LOCAL ? 'local-pc' : 'navegador', ref: null, enviando: false, sujo: false, timer: null };
function setSync(e) { Sync.estado = e; if (tab === 'dados') render(); }
function temDados(e) { return Object.keys(e.prog).length || e.queue.length || Object.keys(e.ov).length || Object.keys(e.cf).length || e.dicas.length || Object.keys(e.curr).length || e.cron.lista.length || e.cron.hist.length || Object.keys(e.fav).length || Object.keys(e.capas).length; }
async function iniciarSync() {
  if (LOCAL || !window.claude || typeof window.claude.use !== 'function') return;
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return setSync('navegador');
    const uid = await user.id();
    if (!uid) return setSync('navegador');
    Sync.ref = db.doc('data/users/' + uid + '/estado');
    setSync('conectando');
    const espera = setTimeout(() => { if (Sync.estado === 'conectando') setSync('sem-rede'); }, 10000);
    let confirmado = false;
    Sync.ref.onSnapshot((snap) => {
      if (snap.metadata.hasPendingWrites) return;
      const r = snap.exists ? snap.data() : null;
      const rt = r ? +r.t || 0 : 0;
      if (r && rt > (S.t || 0)) { S = normalizar(r); VISTO_T = S.t; lsSet('estado', S); if (RAW) aplicarPacotes(); rebuild(); render(); }
      if (!snap.metadata.fromCache) {
        clearTimeout(espera);
        if (!confirmado) {
          confirmado = true;
          if ((S.t || 0) > rt && temDados(S)) enviar();
        }
        setSync('conta');
      }
    }, () => { clearTimeout(espera); Sync.ref = null; setSync('erro'); });
  } catch (e) { setSync('navegador'); }
}
function agendarEnvio() {
  if (!Sync.ref) return;
  clearTimeout(Sync.timer);
  Sync.timer = setTimeout(enviar, 1200);
}
async function enviar() {
  if (!Sync.ref) return;
  if (Sync.enviando) { Sync.sujo = true; return; }
  Sync.enviando = true;
  try { await Sync.ref.set(JSON.parse(JSON.stringify(S))); if (Sync.estado !== 'conta') setSync('conta'); }
  catch (e) {
    if (e && e.code === 'unavailable') { setTimeout(enviar, 1500 + Math.random() * 2000); }
    else setSync('erro');
  }
  Sync.enviando = false;
  if (Sync.sujo) { Sync.sujo = false; enviar(); }
}
// ---- várias abas abertas ----
// 01/12: uma aba antiga (aberta antes) salvou por cima e apagou uma dica nova, aulas vistas e uma favorita.
// Agora: (1) quando outra aba salva, esta pega o estado novo na hora; (2) ao salvar, se alguém salvou depois
// do que esta aba conhece, junta os dois em vez de sobrescrever.
let VISTO_T = S.t || 0; // o "t" do último estado que esta aba leu ou gravou
function trazerDeOutraAba() {
  const o = lsGet('estado', null);
  if (!o || !(+o.t > VISTO_T)) return false;
  S = normalizar(o); VISTO_T = S.t;
  rebuild(); render();
  return true;
}
window.addEventListener('storage', (e) => { if (e.key === LS + 'estado') trazerDeOutraAba(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) trazerDeOutraAba(); });
window.addEventListener('focus', () => { trazerDeOutraAba(); });
// junta o que outra aba salvou (fora) com o desta aba (meu): nada que existe em um dos dois se perde; no conflito vale o desta aba
function juntarEstados(fora, meu) {
  const r = Object.assign({}, meu);
  const ids = new Set(meu.dicas.map((d) => d.id));
  r.dicas = meu.dicas.concat(fora.dicas.filter((d) => !ids.has(d.id)));
  ['prog', 'fav', 'curr', 'ov', 'cf', 'capas'].forEach((k) => { r[k] = Object.assign({}, fora[k], meu[k]); });
  r.queue = [...new Set(meu.queue.concat(fora.queue))];
  r.imp = [...new Set(meu.imp.concat(fora.imp))];
  r.custom = {}; ['pos', 'tec', 'con', 'tipo'].forEach((g) => { r.custom[g] = Object.assign({}, fora.custom[g], meu.custom[g]); });
  const cids = new Set(meu.ttcats.map((c) => c.id));
  r.ttcats = meu.ttcats.concat(fora.ttcats.filter((c) => !cids.has(c.id)));
  if (fora.cron.hist.length > meu.cron.hist.length) r.cron = Object.assign({}, meu.cron, { hist: fora.cron.hist });
  return r;
}
function salvar() {
  const fora = lsGet('estado', null);
  if (fora && +fora.t > VISTO_T) { S = juntarEstados(normalizar(fora), S); setTimeout(() => { rebuild(); render(); }, 0); }
  S.t = Date.now(); VISTO_T = S.t; lsSet('estado', S); agendarEnvio();
}
function salvarFiltro() { const c = Object.assign({}, F); delete c.lim; delete c.limAt; lsSet('filtro', c); }

// ---------------- Dados ----------------
let META = null, RAW = [], L = [], BYID = new Map(), tab = 'foco';
function eff(r) {
  const o = S.ov[r.id] || {};
  const x = Object.assign({}, r);
  x.pos = (o.pos || r.pos).filter((p) => POSL[p]); if (!x.pos.length) x.pos = ['geral'];
  x.tipo = tiposAtuais(o.tipo || r.tipo);
  x.con = (o.con || r.con || []).filter((k) => CONL[k]);
  x.jp = jogoPos(x); x.fs = fasesDe(x); x.n = o.n || r.n; x.mod = o.mod || r.mod;
  x.f = o.f || S.cf[r.c] || r.f;
  x.editada = !!S.ov[r.id];
  return x;
}
function rebuild() { L = RAW.map(eff); BYID = new Map(L.map((x) => [x.id, x])); CUR_AULAS = null; CUR_OUTRAS = null; }

// ---------------- Utilidades ----------------
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function hoje() { return new Date().toLocaleDateString('sv-SE'); }
function diasDesde(d) { return Math.floor((Date.now() - new Date(d + 'T12:00:00').getTime()) / 864e5); }
function dataBR(d) { if (!d) return ''; const [a, m, dd] = d.split('-'); return dd + '/' + m + '/' + a; }
function fmtMin(m) { if (!m && m !== 0) return ''; m = Math.round(m); if (m < 1) return '< 1 min'; return m >= 60 ? Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0') : m + ' min'; }
function dur(x) { return x.min ? (x.ap ? '~' : '') + fmtMin(x.min) : ''; }
function horas(m) { const h = m / 60; return (h < 10 ? h.toFixed(1) : Math.round(h)).toString().replace('.', ',') + ' h'; }
function tempo(s) { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0'); }
function rank(x) { let m = 9; x.tipo.forEach((t) => { if (TRANK[t] < m) m = TRANK[t]; }); return m; }
function nova(x) { return x.dt && diasDesde(x.dt) < NOVA_DIAS; }
function ordenar(a) { return a.slice().sort((p, q) => (FRANK[p.f] - FRANK[q.f]) || (rank(p) - rank(q)) || ((p.min || 999) - (q.min || 999)) || (p.id < q.id ? -1 : 1)); }
function principalTipo(x) { return x.tipo.slice().sort((a, b) => TRANK[a] - TRANK[b])[0]; }
let toastT = null;
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600); }
function belt(f, big) { return '<span class="belt ' + f + (big ? ' big' : '') + '"><b>Faixa ' + FAIXAS[f].toLowerCase() + '</b><i></i></span>'; }

// ---------------- Filtros ----------------
// Só NO GI = aulas com NO-GI / NO GI / NOGI / SEM KIMONO no curso, módulo ou título (ou corrigidas à mão); Só kimono = as de kimono.
// As que servem nas duas ("Ambos") só aparecem em "Todas".
function passaModalidade(x, mod) { return mod === 'nogi' ? x.mod === 'n' : mod === 'kimono' ? x.mod === 'k' : true; }
// Jeitos diferentes de escrever a mesma coisa. A aula guarda o texto original e mais o código (ex.: "cemkg"),
// então buscar "100", "cem qui" (ainda digitando) ou "cem quilos" acha as mesmas aulas.
const SINONIMOS = {
  cemkg: ['100 kg', '100kg', '100 kgs', '100kgs', '100 quilos', '100 quilo', '100 kilos', '100 kilo', '100 k', 'cem kg', 'cem kgs', 'cem quilos', 'cem quilo', 'cem kilos', 'cem kilo', 'cem k', 'side control', 'sidecontrol', 'controle lateral', 'montada lateral'],
  joelhonabarriga: ['joelho na barriga', 'joelho em barriga', 'knee on belly', 'knee ride', 'kob'],
  nortesul: ['norte sul', 'nortesul', 'north south'],
  meiaguarda: ['meia guarda', 'half guard', 'halfguard'],
  guardafechada: ['guarda fechada', 'closed guard'],
  quatroapoios: ['4 apoios', 'quatro apoios', 'turtle', 'tartaruga'],
  armlock: ['armlock', 'arm lock', 'armbar', 'arm bar', 'chave de braco', 'chaves de braco'],
  mataleao: ['mata leao', 'mataleao', 'rear naked', 'rnc'],
  delariva: ['de la riva', 'dela riva', 'delariva', 'dlr'],
};
const FRASES = [];
Object.keys(SINONIMOS).forEach((k) => SINONIMOS[k].forEach((f) => FRASES.push([k, f.split(' ')])));
function normBusca(txt) { return semAcento(txt).replace(/[^a-z0-9]+/g, ' ').trim(); }
function textoBusca(txt) {
  const t = ' ' + normBusca(txt) + ' ', extra = new Set();
  FRASES.forEach(([k, ps]) => { if (t.indexOf(' ' + ps.join(' ') + ' ') >= 0) extra.add(k); });
  // "100kg" grudado também
  if (/ (100|cem) ?k/.test(t)) extra.add('cemkg');
  return t + [...extra].join(' ') + ' ';
}
// Cada pedaço da busca vira um grupo de alternativas: o código do sinônimo OU as palavras como foram digitadas.
// A última palavra pode estar pela metade ("cem qui").
function palavrasBusca(q) {
  const tk = normBusca(q).split(' ').filter(Boolean), grupos = [];
  let i = 0;
  while (i < tk.length) {
    let melhor = 0, cod = '';
    FRASES.forEach(([k, ps]) => {
      let j = 0;
      while (j < ps.length && i + j < tk.length) {
        const w = tk[i + j], ultima = i + j === tk.length - 1;
        if (w === ps[j] || (ultima && ps[j].indexOf(w) === 0 && (j > 0 || w.length >= 3))) j++;
        else break;
      }
      const acabou = i + j === tk.length;
      // frase pela metade ("montada" de "montada lateral"): não vale se o que foi digitado já é o nome de uma posição
      if (j && j < ps.length && posicaoSozinha(tk.slice(i, i + j).join(' '))) return;
      if (j && (j === ps.length || acabou) && j > melhor) { melhor = j; cod = k; }
    });
    if (melhor) { grupos.push([[cod], tk.slice(i, i + melhor)]); i += melhor; }
    else { grupos.push([[tk[i]]]); i++; }
  }
  return grupos;
}
let POS_NOMES = null;
function posicaoSozinha(s) { if (!POS_NOMES) POS_NOMES = new Set(Object.keys(POSL).map((k) => normBusca(POSL[k]))); return POS_NOMES.has(s); }
function achaTodas(texto, grupos) { return grupos.every((alts) => alts.some((ws) => ws.every((w) => texto.indexOf(w) >= 0))); }
const buscaCache = new WeakMap();
function textoDaAula(x) {
  let t = buscaCache.get(x);
  if (!t) {
    t = textoBusca([x.t, x.c, x.m, x.p, x.desc || ''].concat(x.pos.map((k) => POSL[k]), x.tipo.map((k) => TIPOL[k]), x.tec.map((k) => TECL[k] || ''), x.con.map((k) => CONL[k] || ''), ['Faixa ' + (FAIXAS[x.f] || '')]).join(' | '));
    buscaCache.set(x, t);
  }
  return t;
}
function filtrar(semPosicao, semJogo) {
  const q = F.q.trim() ? palavrasBusca(F.q) : null;
  return L.filter((x) => {
    if (!semJogo && F.jogo !== 'todos') {
      if (!x.jp.some((k) => k.startsWith(F.jogo + '|'))) return false;
      if (!semPosicao && F.pos !== 'todas' && x.jp.indexOf(F.jogo + '|' + F.pos) < 0) return false;
    } else if (!semPosicao && F.pos !== 'todas' && x.pos.indexOf(F.pos) < 0) return false;
    if (F.fase && x.fs.length && x.fs.indexOf(F.fase) < 0) return false;
    if (F.tipos.length && !x.tipo.some((t) => F.tipos.indexOf(t) >= 0)) return false;
    if (!F.outras && x.f !== S.myf) return false;
    if (F.hide && S.prog[x.id]) return false;
    if (F.novas && !nova(x)) return false;
    if (F.fav && !S.fav[x.id]) return false;
    if (F.tec && x.tec.indexOf(F.tec) < 0) return false;
    if (F.con && x.con.indexOf(F.con) < 0) return false;
    if (!passaModalidade(x, F.mod)) return false;
    if (q && !achaTodas(textoDaAula(x), q)) return false;
    return true;
  });
}

// Aula NO GI equivalente: mesma posição (sem contar Geral) e mesmo tipo; prefere NO GI puro, depois "Ambos".
function equivalente(x) {
  const pos = x.pos.filter((p) => p !== 'geral' && p !== 'guarda-geral');
  const posUsar = pos.length ? pos : x.pos;
  let melhor = null, nota = -1;
  for (const y of L) {
    if (y.id === x.id || y.mod === 'k') continue;
    const sp = y.pos.filter((p) => posUsar.indexOf(p) >= 0).length;
    if (!sp) continue;
    const st = y.tipo.filter((t) => x.tipo.indexOf(t) >= 0 && t !== 'conceito').length || (x.tipo.indexOf('conceito') >= 0 && y.tipo.indexOf('conceito') >= 0 ? 0.5 : 0);
    if (!st) continue;
    const px = palavras(x), py = palavras(y);
    let comuns = 0; px.forEach((w) => { if (py.has(w)) comuns++; });
    const sc = 3 * sp + 2 * st + 2 * y.tec.filter((t) => x.tec.indexOf(t) >= 0).length + (y.mod === 'n' ? 1.5 : 0)
      + 0.9 * Math.min(comuns, 3)
      - 0.8 * y.tipo.filter((t) => x.tipo.indexOf(t) < 0).length
      - 0.6 * Math.abs(FRANK[y.f] - FRANK[x.f]) + (S.prog[y.id] ? -0.5 : 0);
    if (sc > nota || (melhor && sc === nota && (y.min || 99) < (melhor.min || 99))) { nota = sc; melhor = y; }
  }
  return melhor;
}
const VAZIAS = new Set('aula aulas parte com para partindo sobre como usando nogi drill drills dicas importantes modulo guarda fechada meia uma duas tres quando contra variacao variacoes'.split(' '));
const palCache = new Map();
function palavras(x) {
  if (!palCache.has(x.id)) {
    const t = x.t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ');
    palCache.set(x.id, new Set(t.split(' ').filter((w) => w.length > 3 && !VAZIAS.has(w))));
  }
  return palCache.get(x.id);
}
const eqCache = new Map();
function equiv(x) { const k = x.id + '|' + S.t; if (!eqCache.has(k)) eqCache.set(k, equivalente(x)); return eqCache.get(k); }

// ---------------- Cartão ----------------
function botoesArquivo(x) {
  const abrir = LOCAL
    ? '<button class="btn" data-a="abrir">Abrir vídeo</button><button class="btn" data-a="pasta">Mostrar na pasta</button>'
    : '<a class="btn pc-only" href="http://localhost:' + PORTA_LOCAL + '/abrir?id=' + encodeURIComponent(x.id) + '" target="_blank" rel="noopener">Abrir no PC</a>';
  return '<div class="row" style="gap:6px">' + '<button class="btn" data-a="copiar">Copiar caminho</button>' + abrir + '</div>';
}
function miniatura(x, visto) {
  // x.th = [imagem do curso, posição]; a imagem tem as miniaturas do curso em linhas de 10
  let img = '';
  const M = META && META.mini, sp = M && x.th && M.img[x.th[0]];
  if (sp) {
    const i = x.th[1], cols = Math.min(M.cols, sp.n), rows = Math.ceil(sp.n / M.cols);
    const px = cols > 1 ? (i % M.cols) / (cols - 1) * 100 : 0, py = rows > 1 ? Math.floor(i / M.cols) / (rows - 1) * 100 : 0;
    img = '<span class="bg" style="background-image:url(&quot;' + esc(sp.f) + '&quot;);background-size:' + cols * 100 + '% ' + rows * 100 + '%;background-position:' + px.toFixed(3) + '% ' + py.toFixed(3) + '%"></span>';
  }
  const sob = (dur(x) ? '<span class="tdur">' + dur(x) + '</span>' : '') + (visto ? '<span class="tvis">✓</span>' : '');
  return LOCAL ? '<button class="thumb" data-a="ver" title="Ver o vídeo aqui" aria-label="Ver o vídeo: ' + esc(x.t) + '">' + img + sob + '</button>'
    : PC ? '<a class="thumb" href="' + urlNoPC(x.id) + '" target="_blank" rel="noopener" title="Abrir no PC" aria-label="Abrir no PC: ' + esc(x.t) + '">' + img + sob + '</a>'
    : '<span class="thumb" aria-hidden="true">' + img + sob + '</span>';
}
function card(x, extra) {
  const visto = S.prog[x.id], naFila = S.queue.indexOf(x.id) >= 0, pt = principalTipo(x);
  const tags = [belt(x.f), '<span class="tag">' + NIVEIS[x.n] + '</span>', '<span class="tag">' + TIPOL[pt] + (x.tipo.length > 1 ? ' +' + (x.tipo.length - 1) : '') + '</span>'];
  tags.push('<span class="tag mod ' + x.mod + '">' + MODL[x.mod] + '</span>');
  x.con.forEach((k) => tags.push('<span class="tag con">' + CONL[k] + '</span>'));
  if (ORIGL[x.o]) tags.push('<span class="tag">' + ORIGL[x.o] + '</span>');
  if (nova(x)) tags.push('<span class="tag nova">Nova</span>');
  if (x.editada) tags.push('<span class="tag">editada</span>');
  if (visto) tags.push('<span class="tag vis">vista em ' + dataBR(visto) + '</span>');
  tags.unshift(botaoFav(x.id));
  const inicio = x.ini != null ? '<div class="note">Começa em ' + tempo(x.ini) + ' do vídeo' + (LOCAL ? ' (o VLC abre nesse ponto).' : '.') + '</div>'
    : x.src === 'seg' ? '<div class="note">Tópico dentro de um vídeo longo; o índice não traz o tempo, a duração é a média dos tópicos.</div>' : '';
  const p2 = x.p2 ? '<div class="note">O volume continua em <span class="path" style="display:inline;padding:1px 4px">' + esc(x.p2.split('\\').pop()) + '</span></div>' : '';
  return '<article class="card' + (visto ? ' done' : '') + (x.f === S.myf ? ' mine' : '') + '" data-id="' + esc(x.id) + '">' +
    miniatura(x, visto) + '<div class="body">' +
    '<h3>' + (LOCAL ? '<a class="tlink" href="#" data-a="ver" title="Ver o vídeo aqui">' + esc(x.t) + '</a>'
      : PC ? '<a class="tlink" href="' + urlNoPC(x.id) + '" target="_blank" rel="noopener" title="Abrir no PC">' + esc(x.t) + '</a>' : esc(x.t)) + '</h3>' +
    '<p class="src"><a href="#cursos" class="lc" data-abrecurso="' + esc(x.c) + '">' + esc(x.c) + '</a>' + (x.m ? ' · ' + esc(x.m) : '') + '</p>' +
    '<div class="tags">' + tags.join('') + '</div>' +
    (x.desc ? '<details class="desc"><summary>Descrição</summary><p>' + esc(x.desc) + '</p></details>' : '') +
    '<details class="arq"><summary>Arquivo</summary><span class="path">' + esc(x.path) + '</span>' + inicio + p2 + botoesArquivo(x) + '</details></div>' +
    '<div class="acts">' +
      '<button class="ck" data-a="ck" aria-pressed="' + !!visto + '">' + (visto ? '✓ Vista' : 'Assisti') + '</button>' +
      '<button class="q" data-a="q" aria-pressed="' + naFila + '">' + (naFila ? 'Na semana' : '+ Semana') + '</button>' +
      '<button data-a="ed">Editar</button>' +
      '<button data-a="dica">+ Dica</button>' +
    '</div>' + (extra || '') + '</article>';
}
function linhaEquiv(x) {
  const y = equiv(x);
  if (!y) return '<div class="extra note">Nenhuma aula NO GI com a mesma posição e o mesmo tipo na biblioteca.</div>';
  return '<div class="extra"><span class="note">' + (y.mod === 'n' ? 'Equivalente NO GI' : 'Alternativa sem kimono (vale nas duas)') + ':</span> ' +
    '<span class="eqt">' + esc(y.t) + '</span> <span class="note">· ' + esc(y.c) + (dur(y) ? ' · ' + dur(y) : '') + '</span> ' +
    '<button class="btn quiet" data-a="qeq" data-eq="' + esc(y.id) + '">' + (S.queue.indexOf(y.id) >= 0 ? 'na semana' : '+ Semana') + '</button></div>';
}

// ---------------- Telas ----------------
const GRUPOS = [
  ['Guardas', ['guarda-fechada', 'meia-guarda', 'guarda-profunda', 'aranha', 'lacada', 'guarda-x', 'de-la-riva', 'one-leg', '50-50', 'gancho', 'lapela', 'borboleta', 'guarda-aberta', 'guarda-geral']],
  ['Por cima', ['montada', 'cem-kg', 'joelho-barriga', 'norte-sul', 'costas', 'quatro-apoios']],
  ['Outras', ['em-pe', 'chave-de-pe', 'geral']],
];
function vFoco() {
  // Jogo
  const base0 = filtrar(true, true);
  const jc = {};
  base0.forEach((x) => { const js = new Set(x.jp.map((k) => k.split('|')[0])); js.forEach((j) => { jc[j] = (jc[j] || 0) + 1; }); });
  let h = '<div class="label">Jogo</div><div class="chips wrapdesk">' +
    '<button class="chip" data-jogo="todos" aria-pressed="' + (F.jogo === 'todos') + '">Todos<small>' + base0.length + '</small></button>' +
    Object.keys(JOGOS).map((j) => '<button class="chip" data-jogo="' + j + '" aria-pressed="' + (F.jogo === j) + '"' + (jc[j] ? '' : ' disabled') + '>' + JOGOS[j] + '<small>' + (jc[j] || 0) + '</small></button>').join('') + '</div>';
  // Posição (só as do jogo escolhido)
  const base = filtrar(true);
  const pc = {};
  base.forEach((x) => {
    const ps = F.jogo === 'todos' ? x.pos : x.jp.filter((k) => k.startsWith(F.jogo + '|')).map((k) => k.split('|')[1]);
    ps.forEach((p) => { pc[p] = (pc[p] || 0) + 1; });
  });
  h += '<div class="label">Posição</div><div class="chips wrapdesk" id="cpos">' +
    '<button class="chip" data-pos="todas" aria-pressed="' + (F.pos === 'todas') + '">Todas<small>' + base.length + '</small></button>';
  // posições que existem neste jogo na biblioteca, sem contar os outros filtros: aparecem sempre (com 0 se um filtro zerou)
  const existe = {};
  L.forEach((x) => (F.jogo === 'todos' ? x.pos : x.jp.filter((k) => k.startsWith(F.jogo + '|')).map((k) => k.split('|')[1])).forEach((p) => { existe[p] = 1; }));
  GRUPOS.forEach(([, ks]) => {
    const vis = ks.filter((k) => existe[k]);
    if (!vis.length) return;
    h += '<span class="sep" aria-hidden="true"></span>';
    vis.forEach((k) => { h += '<button class="chip" data-pos="' + k + '" aria-pressed="' + (F.pos === k) + '"' + (pc[k] ? '' : ' disabled title="Sem aulas com os filtros ligados"') + '>' + POSL[k] + '<small>' + (pc[k] || 0) + '</small></button>'; });
  });
  const zeradas = Object.keys(existe).filter((k) => !pc[k] && POSL[k]);
  const ligados = filtrosQueZeram();
  if (zeradas.length && ligados.length) h += '<div class="alert info" style="margin:6px 0 0">' + zeradas.length + (zeradas.length > 1 ? ' posições estão' : ' posição está') + ' com 0 aulas por causa de: <b>' + esc(ligados.join(', ')) + '</b>. <button class="btn" id="limpafiltros">Limpar esses filtros</button></div>';
  h += '</div>';
  // Fase (método de estudo)
  h += '<div class="label">Fase</div><div class="seg" role="group" aria-label="Fase">' +
    [['', 'Todas'], ['defesa', 'Defesa'], ['controle', 'Controle'], ['ataque', 'Ataque']].map(([k, t]) => '<button data-fase="' + k + '" aria-pressed="' + (F.fase === k) + '">' + t + '</button>').join('') + '</div>';
  h += '<div class="label">Tipo de objetivo</div><div class="chips wrapdesk">' + Object.keys(TIPOL).map((k) => '<button class="chip" data-tipo="' + k + '" aria-pressed="' + (F.tipos.indexOf(k) >= 0) + '">' + TIPOL[k] + '</button>').join('') + '</div>';
  h += '<div class="row" style="margin-top:12px">' +
    '<div class="seg" role="group" aria-label="Modalidade">' + [['todas', 'Todas'], ['kimono', 'Só kimono'], ['nogi', 'Só NO GI']].map(([k, t]) => '<button data-mod="' + k + '" aria-pressed="' + (F.mod === k) + '">' + t + '</button>').join('') + '</div>' +
    '<select id="ftec" aria-label="Técnica"><option value="">Todas as técnicas</option>' + Object.keys(TECL).map((k) => '<option value="' + k + '"' + (F.tec === k ? ' selected' : '') + '>' + TECL[k] + '</option>').join('') + '</select>' +
    '<select id="fcon" aria-label="Conceito"><option value="">Todos os conceitos</option>' + Object.keys(CONL).map((k) => '<option value="' + k + '"' + (F.con === k ? ' selected' : '') + '>' + CONL[k] + '</option>').join('') + '</select>' +
    '</div>';
  h += '<div class="row" style="margin:10px 0">' +
    '<label class="opt"><input type="checkbox" id="fout"' + (F.outras ? ' checked' : '') + '> Incluir outras faixas</label>' +
    '<label class="opt"><input type="checkbox" id="fhide"' + (F.hide ? ' checked' : '') + '> Esconder assistidas</label>' +
    '<label class="opt"><input type="checkbox" id="fnov"' + (F.novas ? ' checked' : '') + '> Só novas (' + NOVA_DIAS + ' dias)</label>' +
    '<label class="opt"><input type="checkbox" id="ffav"' + (F.fav ? ' checked' : '') + '> ★ Só favoritas (' + nFav() + ')</label></div>';
  h += '<input type="search" id="fq" placeholder="Buscar por título, curso, módulo ou professor" value="' + esc(F.q) + '" aria-label="Buscar">';
  h += '<div class="row" style="margin-top:12px"><div class="seg" role="group" aria-label="Visão"><button data-vista="lista" aria-pressed="' + (F.vista === 'lista') + '">Lista de estudo</button><button data-vista="etapas" aria-pressed="' + (F.vista === 'etapas') + '">Por etapa</button><button data-vista="posetapa" aria-pressed="' + (F.vista === 'posetapa') + '">Por posição e etapa</button><button data-vista="mesmo" aria-pressed="' + (F.vista === 'mesmo') + '">Mesmo jogo</button></div></div>';
  h += caixaDicasFoco();
  h += '<div id="res">' + resultadoFoco() + '</div>';
  return h;
}
// Etapas para aprender uma posição (pedido do Carlos, 28/11): fundamentos → raspagem → defesa → passagem, depois o resto.
// A aula entra na etapa mais específica que tiver um tipo dela; sem nenhuma, fica em fundamentos.
const ETAPAS = [
  ['Fundamentos e conceitos', ['conceito', 'controle']],
  ['Raspagem', ['raspagem']],
  ['Defesa', ['defesa', 'retencao']],
  ['Passagem', ['passagem']],
  ['Finalização', ['finalizacao']],
  ['Transições e quedas', ['transicao', 'queda']],
  ['Drills', ['drill-dupla', 'drill-solo', 'drill-seq']],
];
// a etapa específica (raspagem, defesa, passagem...) vale mais que fundamentos: 'Raspagem abdominal' com etiqueta de controle é raspagem
function etapaDe(x) { for (let i = 1; i < ETAPAS.length; i++) if (ETAPAS[i][1].some((t) => x.tipo.indexOf(t) >= 0)) return i; return 0; }
function ordenarPorEtapa(a) { const o = ordenar(a); const pos = new Map(o.map((x, i) => [x.id, i])); return o.sort((p, q) => (etapaDe(p) - etapaDe(q)) || (pos.get(p.id) - pos.get(q.id))); }
const LIM_ETAPA = {};
// Quadro kanban: uma coluna por etapa, lado a lado; rola para o lado quando não cabe
function blocosEtapa(a, extra, limitar, pk) {
  pk = pk || '';
  const g = ETAPAS.map(() => []);
  a.forEach((x) => g[etapaDe(x)].push(x));
  let h = '', n = 0;
  g.forEach((xs, i) => {
    if (!xs.length) return;
    n++;
    const vistas = xs.filter((x) => S.prog[x.id]).length, tot = xs.reduce((s2, x) => s2 + (x.min || 0), 0), lim = limitar ? LIM_ETAPA[pk + i] || 12 : 1e9;
    const pct = Math.round(100 * vistas / xs.length);
    h += '<section class="kcol" aria-label="' + n + '. ' + ETAPAS[i][0] + '"><header class="khead"><h3><span class="kn">' + n + '</span>' + ETAPAS[i][0] + '</h3>' +
      '<div class="kmeta">' + xs.length + ' aulas · ' + horas(tot) + ' · ' + vistas + ' vistas</div>' +
      '<div class="kbar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>' +
      (limitar ? '<button class="btn quiet" data-addetapa="' + i + '|' + esc(pk) + '">+ Semana (' + xs.length + ')</button>' : '') + '</header>' +
      '<div class="list">' + xs.slice(0, lim).map((x) => (extra ? extra(x) : card(x))).join('') + '</div>' +
      (xs.length > lim ? '<button class="btn kmais" data-maiset="' + i + '|' + esc(pk) + '">Mostrar mais ' + (xs.length - lim) + '</button>' : '') + '</section>';
  });
  return '<div class="kanban">' + h + '</div>';
}
function vEtapas() {
  const a = ordenarPorEtapa(filtrar(false));
  const tot = a.reduce((s2, x) => s2 + (x.min || 0), 0), vistas = a.filter((x) => S.prog[x.id]).length;
  let h = '<div class="sum"><div><b>' + a.length + ' aulas</b> <span class="note">' + horas(tot) + ' de vídeo · ' + vistas + ' vistas</span></div>' +
    (a.length ? '<button class="btn primary" id="addall">Adicionar à semana nesta ordem' + (a.length > LIM_SEMANA ? ' (as ' + LIM_SEMANA + ' primeiras)' : '') + '</button>' : '') + '</div>';
  if (!a.length) return h + '<div class="empty">Nenhuma aula com esses filtros.</div>';
  h += '<p class="note">Ordem para aprender a posição: fundamentos e conceitos, raspagem, defesa, passagem e depois o resto. Dentro de cada etapa: da faixa mais baixa para a mais alta, as mais curtas primeiro.' +
    (F.pos === 'todas' ? ' Escolha uma posição acima para estudar só ela.' : '') + '</p>';
  return h + blocosEtapa(a, null, true);
}
// Posição e etapa (pedido do Carlos, 01/12): primeiro a posição, dentro dela as etapas.
// Aula com mais de uma posição aparece em cada uma delas.
const ORDEM_POS = GRUPOS.reduce((o, g) => o.concat(g[1]), []);
Object.keys(POSL).forEach((k) => { if (ORDEM_POS.indexOf(k) < 0) ORDEM_POS.push(k); });
function posDe(x) { return x.pos.length ? x.pos : ['geral']; }
function gruposPosicao(a, soPos) {
  const g = new Map(ORDEM_POS.map((p) => [p, []]));
  a.forEach((x) => posDe(x).forEach((p) => { if ((!soPos || p === soPos) && g.has(p)) g.get(p).push(x); }));
  return ORDEM_POS.map((p) => [p, g.get(p)]).filter(([, xs]) => xs.length);
}
// ordem única (sem repetir): pela primeira posição da aula na ordem do app, depois etapa
function ordenarPorPosEtapa(a) {
  const o = ordenarPorEtapa(a), ix = new Map(o.map((x, i) => [x.id, i]));
  const pp = (x) => Math.min.apply(null, posDe(x).map((p) => { const i = ORDEM_POS.indexOf(p); return i < 0 ? 999 : i; }));
  return o.sort((p, q) => (pp(p) - pp(q)) || (ix.get(p.id) - ix.get(q.id)));
}
const POS_ABERTA = {};
// fechado: mostra só o nome da posição e quantas aulas tem em cada etapa; toca para abrir
function resumoEtapas(xs) {
  const n = ETAPAS.map(() => 0);
  xs.forEach((x) => n[etapaDe(x)]++);
  return '<span class="petapas">' + ETAPAS.map((e, i) => (n[i] ? '<span>' + esc(e[0].replace(' e conceitos', '').replace(' e quedas', '')) + ' <b>' + n[i] + '</b></span>' : '')).join('') + '</span>';
}
function barraAbrir(ctx, n) {
  if (n < 2) return '';
  return '<div class="row pgtodas"><button class="btn quiet" data-pgtodas="' + ctx + '|1">Abrir todas</button><button class="btn quiet" data-pgtodas="' + ctx + '|0">Fechar todas</button></div>';
}
function blocosPosEtapa(a, extra, limitar, ctx, soPos) {
  const gs = gruposPosicao(a, soPos);
  return barraAbrir(ctx, gs.length) + gs.map(([p, xs]) => {
    const k = ctx + '|' + p, aberta = !!POS_ABERTA[k];
    const vistas = xs.filter((x) => S.prog[x.id]).length, tot = xs.reduce((s2, x) => s2 + (x.min || 0), 0);
    const pct = Math.round(100 * vistas / xs.length);
    return '<details class="pgrupo" data-pgk="' + esc(k) + '"' + (aberta ? ' open' : '') + '><summary><h3>' + esc(POSL[p] || p) + '</h3>' +
      '<span class="kmeta">' + xs.length + ' aulas · ' + horas(tot) + ' · ' + vistas + ' vistas</span>' +
      '<span class="kbar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' + resumoEtapas(xs) + '</summary>' +
      (limitar ? '<button class="btn quiet" data-addpos="' + esc(p) + '">+ Semana: toda a posição nesta ordem (' + xs.length + ')</button>' : '') +
      blocosEtapa(ordenarPorEtapa(xs), extra, limitar, p) + '</details>';
  }).join('');
}
function vPosEtapas() {
  const a = filtrar(false);
  const tot = a.reduce((s2, x) => s2 + (x.min || 0), 0), vistas = a.filter((x) => S.prog[x.id]).length;
  let h = '<div class="sum"><div><b>' + a.length + ' aulas</b> <span class="note">' + horas(tot) + ' de vídeo · ' + vistas + ' vistas</span></div>' +
    (a.length ? '<button class="btn primary" id="addall">Adicionar à semana nesta ordem' + (a.length > LIM_SEMANA ? ' (as ' + LIM_SEMANA + ' primeiras)' : '') + '</button>' : '') + '</div>';
  if (!a.length) return h + '<div class="empty">Nenhuma aula com esses filtros.</div>';
  h += '<p class="note">Cada posição em um bloco; dentro dela, as etapas: fundamentos e conceitos, raspagem, defesa, passagem e depois o resto. Toque no nome da posição para abrir ou fechar.' +
    (F.pos === 'todas' ? ' Aula de mais de uma posição aparece em cada uma.' : '') + '</p>';
  return h + blocosPosEtapa(a, null, true, 'foco', F.pos === 'todas' ? null : F.pos);
}
// Filtros (fora jogo e posição) que podem zerar posições: para o aviso do Foco
function filtrosQueZeram() {
  const f = [];
  if (F.mod === 'nogi') f.push('Só NO GI');
  if (F.mod === 'kimono') f.push('Só kimono');
  if (!F.outras) f.push('só a sua faixa ("Incluir outras faixas" desligado)');
  if (F.fase) f.push('fase ' + FASES[F.fase]);
  F.tipos.forEach((t) => f.push(TIPOL[t]));
  if (F.tec) f.push(TECL[F.tec]);
  if (F.con) f.push(CONL[F.con]);
  if (F.novas) f.push('só novas');
  if (F.fav) f.push('só favoritas');
  if (F.hide) f.push('esconder assistidas');
  if (F.q.trim()) f.push('busca "' + F.q.trim() + '"');
  return f;
}
// Com busca digitada e filtros ligados, avisa que a busca está só dentro dos filtros
function avisoBusca() {
  if (!F.q.trim()) return '';
  const f = [];
  if (F.jogo !== 'todos') f.push(JOGOS[F.jogo]);
  if (F.pos !== 'todas') f.push(POSL[F.pos]);
  if (F.fase) f.push(FASES[F.fase]);
  F.tipos.forEach((t) => f.push(TIPOL[t]));
  if (F.tec) f.push(TECL[F.tec]);
  if (F.con) f.push(CONL[F.con]);
  if (F.novas) f.push('só novas');
  if (F.fav) f.push('só favoritas');
  if (F.hide) f.push('sem as assistidas');
  if (!f.length) return '';
  const tudo = L.filter((x) => achaTodas(textoDaAula(x), palavrasBusca(F.q))).length;
  return '<div class="alert info" style="margin:8px 0">Buscando só dentro de: <b>' + esc(f.join(', ')) + '</b>. Na biblioteca toda são ' + tudo + ' aulas com "' + esc(F.q.trim()) + '". <button class="btn" id="buscatudo">Buscar em tudo</button></div>';
}
function resultadoFoco() { return avisoBusca() + (F.vista === 'mesmo' ? vMesmoJogo() : F.vista === 'etapas' ? vEtapas() : F.vista === 'posetapa' ? vPosEtapas() : vLista()); }
function vLista() {
  const a = ordenar(filtrar(false));
  const tot = a.reduce((s, x) => s + (x.min || 0), 0), vistas = a.filter((x) => S.prog[x.id]).length;
  let h = '<div class="sum"><div><b>' + a.length + ' aulas</b> <span class="note">' + horas(tot) + ' de vídeo · ' + vistas + ' vistas</span></div>' +
    (a.length ? '<button class="btn primary" id="addall">Adicionar à semana' + (a.length > LIM_SEMANA ? ' (as ' + LIM_SEMANA + ' primeiras)' : '') + '</button>' : '') + '</div>';
  if (!a.length) return h + '<div class="empty">Nenhuma aula com esses filtros. Tente ligar "Incluir outras faixas" ou limpar a busca.</div>';
  h += '<p class="note">Ordem de estudo: da faixa mais baixa para a mais alta; dentro de cada faixa, conceito, técnica e drill; as mais curtas primeiro.</p>';
  h += '<div class="list">' + a.slice(0, F.lim).map((x) => card(x)).join('') + '</div>';
  if (a.length > F.lim) h += '<p style="text-align:center"><button class="btn" data-more="1">Mostrar mais (' + (a.length - F.lim) + ')</button></p>';
  return h;
}
function vMesmoJogo() {
  const a = ordenar(filtrar(false));
  const ambos = a.filter((x) => x.mod === 'a'), kim = a.filter((x) => x.mod === 'k'), nog = a.filter((x) => x.mod === 'n');
  const nome = F.pos === 'todas' ? 'todas as posições' : POSL[F.pos];
  let h = '<p class="note" style="margin-top:14px">Para ' + esc(nome) + ': o que vale nas duas modalidades, o que é só de kimono (com a aula NO GI parecida ao lado) e o que é só NO GI.' +
    (F.mod !== 'todas' ? ' O filtro de modalidade está ligado; para ver as três partes, escolha "Todas".' : '') + '</p>';
  h += '<div class="mj-head">' +
    '<div><b>' + ambos.length + '</b><span><i class="sw" style="background:var(--m-a)"></i>vale nas duas</span></div>' +
    '<div><b>' + kim.length + '</b><span><i class="sw" style="background:var(--m-k)"></i>só de kimono</span></div>' +
    '<div><b>' + nog.length + '</b><span><i class="sw" style="background:var(--m-n)"></i>só NO GI</span></div></div>';
  const lim = F.lim;
  const sec = (titulo, nota, arr, comEq, id) => {
    if (!arr.length) return '';
    let s = '<h2 class="h">' + titulo + ' <span class="note">(' + arr.length + ')</span></h2>' + (nota ? '<p class="note">' + nota + '</p>' : '');
    s += '<div class="list">' + arr.slice(0, lim).map((x) => card(x, comEq ? linhaEquiv(x) : '')).join('') + '</div>';
    if (arr.length > lim) s += '<p style="text-align:center"><button class="btn" data-more="1">Mostrar mais</button></p>';
    return s;
  };
  h += sec('Só de kimono', 'Dependem de lapela, gola, calça ou manga. Ao lado de cada uma, a aula NO GI com a mesma posição e o mesmo tipo, quando existe.', kim, true);
  h += sec('Vale nas duas', '', ambos, false);
  h += sec('Só NO GI', '', nog, false);
  if (!a.length) h += '<div class="empty">Nenhuma aula com esses filtros.</div>';
  return h;
}
let semOrdem = lsGet('semOrdem', 'fila');
function vSemana() {
  const a = S.queue.map((id) => BYID.get(id)).filter(Boolean);
  const tot = a.reduce((s, x) => s + (x.min || 0), 0), vistas = a.filter((x) => S.prog[x.id]).length;
  let h = '<h2 class="h">Plano da semana</h2><div class="row" style="margin:6px 0 4px"><div class="seg" role="group" aria-label="Ordem da semana">' + [['fila', 'Na ordem em que entraram'], ['etapas', 'Por etapa'], ['posetapa', 'Por posição e etapa']].map(([k, t]) => '<button data-semord="' + k + '" aria-pressed="' + (semOrdem === k) + '">' + t + '</button>').join('') + '</div></div>' +
    '<p class="note">' + (semOrdem === 'etapas' ? 'Fundamentos e conceitos, raspagem, defesa, passagem e depois o resto.' : semOrdem === 'posetapa' ? 'Cada posição em um bloco e, dentro dela, as etapas. Aula de mais de uma posição aparece em cada uma.' : 'As aulas que você separou no Foco, na ordem em que entraram.') + '</p>';
  h += '<div class="tiles"><div class="tile"><b>' + a.length + '</b><span>aulas na fila</span></div><div class="tile"><b>' + vistas + '</b><span>já vistas</span></div><div class="tile"><b>' + horas(tot) + '</b><span>tempo total</span></div></div>';
  if (!a.length) return h + '<div class="empty">A fila está vazia. No Foco, escolha uma posição e toque em "+ Semana" ou "Adicionar à semana".</div>';
  // gráfico resumido da fila: vistas / na fila, por jogo e por fase
  const jw = {}, fw = {}, tw = {};
  a.forEach((x) => {
    const v = S.prog[x.id];
    x.tipo.forEach((t) => { const m = tw[t] || (tw[t] = { n: 0, d: 0 }); m.n++; if (v) m.d++; });
    new Set(x.jp.map((k) => k.split('|')[0])).forEach((j) => { const m = jw[j] || (jw[j] = { n: 0, d: 0 }); m.n++; if (v) m.d++; });
    (x.fs.length ? x.fs : ['base']).forEach((f) => { const m = fw[f] || (fw[f] = { n: 0, d: 0 }); m.n++; if (v) m.d++; });
  });
  h += '<div class="resumo"><div><div class="label">Por jogo</div>' + barras(jw, JOGOS, '', Object.keys(JOGOS)) + '</div>' +
    '<div><div class="label">Por fase</div>' + barras(fw, Object.assign({ base: 'Conceito/drill' }, FASES), '', ['defesa', 'controle', 'ataque', 'base']) + '</div>' +
    '<div><div class="label">Por tipo de objetivo</div>' + barras(tw, TIPOL, '', Object.keys(TIPOL)) + '</div></div>';
  const kimNoGi = F.mod === 'nogi' ? a.filter((x) => x.mod === 'k') : [];
  if (kimNoGi.length) h += '<div class="alerts"><div class="alert"><strong>Filtro NO GI ligado:</strong> ' + kimNoGi.length + (kimNoGi.length === 1 ? ' aula da fila depende' : ' aulas da fila dependem') + ' de kimono. Cada uma mostra uma alternativa sem kimono.</div></div>';
  h += '<div class="row" style="margin-bottom:10px"><button class="btn" id="clrdone"' + (vistas ? '' : ' disabled') + '>Tirar as vistas (' + vistas + ')</button><button class="btn danger" id="clrall">Limpar a fila</button></div>';
  const cartaoSemana = (x) => {
    if (F.mod !== 'nogi' || x.mod !== 'k') return card(x);
    const y = equiv(x);
    const av = '<div class="aviso"><strong>Depende de lapela ou pegada no kimono.</strong> ' +
      (y ? 'Alternativa: <b>' + esc(y.t) + '</b> <span class="note">· ' + esc(y.c) + '</span> <button class="btn quiet" data-a="troca" data-eq="' + esc(y.id) + '">Trocar por esta</button>'
         : 'Não achei uma aula NO GI com a mesma posição e o mesmo tipo.') + '</div>';
    return card(x, av);
  };
  h += semOrdem === 'etapas' ? blocosEtapa(ordenarPorEtapa(a), cartaoSemana, false) : semOrdem === 'posetapa' ? blocosPosEtapa(a, cartaoSemana, false, 'semana') : '<div class="list">' + a.map(cartaoSemana).join('') + '</div>';
  return h;
}
// ---------------- Cursos ----------------
let CUR = lsGet('curso', null), buscaCursos = '', ordemCursos = lsGet('ordemCursos', 'faixa');
const NATURAL = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });
function ordemDaPasta(p, q) { return NATURAL.compare(p.path, q.path) || ((p.ini != null ? p.ini : p.ia || 0) - (q.ini != null ? q.ini : q.ia || 0)); }
function fundoMini(x) {
  const M = META && META.mini, sp = M && x && x.th && M.img[x.th[0]];
  if (!sp) return '';
  const i = x.th[1], cols = Math.min(M.cols, sp.n), rows = Math.ceil(sp.n / M.cols);
  const px = cols > 1 ? (i % M.cols) / (cols - 1) * 100 : 0, py = rows > 1 ? Math.floor(i / M.cols) / (rows - 1) * 100 : 0;
  return '<span class="bg" style="background-image:url(&quot;' + esc(sp.f) + '&quot;);background-size:' + cols * 100 + '% ' + rows * 100 + '%;background-position:' + px.toFixed(3) + '% ' + py.toFixed(3) + '%"></span>';
}
function faixaCurso(nome) { const r = RAW.find((x) => x.c === nome); return S.cf[nome] || (r && r.f) || 'azul'; }
function resumoCursos() {
  const m = new Map();
  L.forEach((x) => {
    let c = m.get(x.c);
    if (!c) { c = { nome: x.c, p: x.p, aulas: [], min: 0, d: 0, mods: { k: 0, n: 0, a: 0 }, novas: 0 }; m.set(x.c, c); }
    c.aulas.push(x); c.min += x.min || 0; if (S.prog[x.id]) c.d++; c.mods[x.mod]++; if (nova(x)) c.novas++;
  });
  return [...m.values()].map((c) => { c.aulas.sort(ordemDaPasta); c.f = faixaCurso(c.nome); return c; });
}
function barraProgresso(d, n) { const pct = n ? Math.max(d ? 2 : 0, Math.round(100 * d / n)) : 0; return '<span class="t"><i style="width:' + pct + '%"></i></span><span>' + d + ' de ' + n + ' vistas</span>'; }
function listaCursos() {
  const q = buscaCursos.trim().toLowerCase();
  let cs = resumoCursos().filter((c) => !q || (c.nome + ' ' + c.p).toLowerCase().indexOf(q) >= 0);
  if (ordemCursos === 'nome') cs.sort((a, b) => NATURAL.compare(a.nome, b.nome));
  else if (ordemCursos === 'vistas') cs.sort((a, b) => (b.d / b.aulas.length - a.d / a.aulas.length) || (b.d - a.d) || NATURAL.compare(a.nome, b.nome));
  else cs.sort((a, b) => (FRANK[a.f] - FRANK[b.f]) || NATURAL.compare(a.nome, b.nome));
  if (!cs.length) return '<div class="empty">Nenhum curso com esse nome.</div>';
  return '<div class="cursos">' + cs.map((c) => {
    const mod = c.mods.n === c.aulas.length ? 'NO GI' : c.mods.k > c.aulas.length / 2 ? 'Kimono' : '';
    const capa = capaDe(c.nome);
    return '<div class="cwrap"><button class="curso" data-curso="' + esc(c.nome) + '">' +
      (capa ? '<span class="capa"><img src="' + esc(capa) + '" alt="" loading="lazy" decoding="async"></span>' : '<span class="thumb">' + fundoMini(c.aulas[0]) + '</span>') +
      '<span><b>' + esc(c.nome) + '</b><span class="meta">' + belt(c.f) + '<span>' + c.aulas.length + ' aulas · ' + horas(c.min) + '</span>' +
      (mod ? '<span class="tag mod ' + (mod === 'NO GI' ? 'n' : 'k') + '">' + mod + '</span>' : '') + (c.novas ? '<span class="tag nova">' + (c.novas === c.aulas.length ? 'Novo' : c.novas + ' novas') + '</span>' : '') + '</span></span>' +
      '<span class="pg">' + barraProgresso(c.d, c.aulas.length) + '</span></button></div>';
  }).join('') + '</div>';
}
function vCursos() {
  if (CUR && L.some((x) => x.c === CUR)) return vCurso(CUR);
  CUR = null;
  const n = new Set(L.map((x) => x.c)).size;
  let h = '<h2 class="h">Cursos</h2><p class="note">Os ' + n + ' cursos da biblioteca, com as aulas na ordem da pasta. Toque num curso para abrir.</p>';
  h += '<input type="search" id="cq" placeholder="Buscar curso ou professor" value="' + esc(buscaCursos) + '" aria-label="Buscar curso">';
  h += '<div class="row" style="margin:10px 0"><span class="note">Ordem:</span><div class="seg" role="group" aria-label="Ordem dos cursos">' +
    [['faixa', 'Por faixa'], ['nome', 'Por nome'], ['vistas', 'Mais estudados']].map(([k, t]) => '<button data-cord="' + k + '" aria-pressed="' + (ordemCursos === k) + '">' + t + '</button>').join('') + '</div></div>';
  return h + '<div id="listacursos">' + listaCursos() + '</div>';
}
function vCurso(nome) {
  const c = resumoCursos().find((x) => x.nome === nome);
  const naoVistas = c.aulas.filter((x) => !S.prog[x.id] && S.queue.indexOf(x.id) < 0).length;
  const pend = (META.pendentes || []).filter((p) => { const a = p.c.toLowerCase(), b = nome.toLowerCase(); return b.indexOf(a) >= 0 || a.indexOf(b) >= 0; });
  let h = '<p style="margin:2px 0"><button class="btn quiet" id="curvoltar">← Todos os cursos</button></p>';
  const capa = capaDe(nome);
  h += '<div class="cab">' + (capa ? (podeCapa() ? '<label class="capa-lbl" title="Trocar a capa"><img class="capa-g" src="' + esc(capa) + '" alt="Capa do curso (toque para trocar)"><span class="capaup" aria-hidden="true">📷</span><input type="file" data-capacurso="' + esc(nome) + '" accept="image/jpeg,image/png,image/webp" hidden></label>' : '<img class="capa-g" src="' + esc(capa) + '" alt="Capa do curso">') : '') + '<h2>' + esc(nome) + '</h2>' + (c.p ? '<div class="note">' + esc(c.p) + '</div>' : '') +
    '<div class="pg">' + barraProgresso(c.d, c.aulas.length) + '</div>' + botoesCapa(nome) +
    '<div class="row" style="gap:8px 12px"><span class="note">' + c.aulas.length + ' aulas · ' + horas(c.min) + ' de vídeo</span>' +
    '<label class="opt">Faixa do curso <select id="curfx">' + Object.keys(FAIXAS).map((f) => '<option value="' + f + '"' + (c.f === f ? ' selected' : '') + '>' + FAIXAS[f] + '</option>').join('') + '</select></label></div>' +
    '<div class="row" style="margin-top:10px;gap:8px">' + (naoVistas ? '<button class="btn primary" id="curadd">Adicionar à semana as ' + naoVistas + ' não vistas</button>' : '<span class="note">Todas as aulas já estão vistas ou na semana.</span>') +
    '<label class="opt"><input type="checkbox" id="fhide"' + (F.hide ? ' checked' : '') + '> Esconder assistidas</label></div>' +
    (pend.length ? '<div class="alert" style="margin-top:10px"><strong>Pendências no índice:</strong> ' + pend.map((p) => esc((p.m && p.m !== '-' ? p.m + ': ' : '') + p.a)).join('; ') + '</div>' : '') + '</div>';
  // módulos na ordem da pasta
  const mods = new Map();
  c.aulas.forEach((x) => { const k = x.m || ''; if (!mods.has(k)) mods.set(k, []); mods.get(k).push(x); });
  for (const [m, xs] of mods) {
    const vis = F.hide ? xs.filter((x) => !S.prog[x.id]) : xs;
    const d = xs.filter((x) => S.prog[x.id]).length;
    h += '<div class="dia"><h3 style="text-transform:none">' + esc(m || 'Aulas fora de módulo') + '</h3><span>' + d + '/' + xs.length + ' vistas · ' + fmtMin(xs.reduce((s, x) => s + (x.min || 0), 0)) + '</span></div>';
    h += vis.length ? '<div class="list">' + vis.map((x) => card(x)).join('') + '</div>' : '<p class="note">Todas as aulas deste módulo já foram vistas.</p>';
  }
  return h;
}
function abrirCurso(nome) {
  CUR = nome; lsSet('curso', CUR);
  if (location.hash !== '#cursos') location.hash = '#cursos'; else render();
  window.scrollTo(0, 0);
}

let limVistas = 60;
function rotuloDia(d) {
  const n = diasDesde(d);
  if (n === 0) return 'Hoje';
  if (n === 1) return 'Ontem';
  return new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
}
function vVistas() {
  const a = L.filter((x) => S.prog[x.id]).sort((p, q) => (S.prog[q.id] > S.prog[p.id] ? 1 : S.prog[q.id] < S.prog[p.id] ? -1 : 0));
  const mins = a.reduce((s, x) => s + (x.min || 0), 0), sete = a.filter((x) => diasDesde(S.prog[x.id]) < 7).length;
  let h = '<h2 class="h">Aulas que você assistiu</h2><p class="note">Tudo o que você marcou com <b>Assisti</b>, do dia mais recente para o mais antigo. Para desmarcar, toque em <b>✓ Vista</b>.</p>';
  const nf = nFav();
  h += '<div class="decorar"><div><b>★ Favoritas</b><p class="note">' + (nf ? nf + (nf > 1 ? ' aulas favoritas' : ' aula favorita') + '. Veja no Foco, com todos os filtros (posição, fase, tipo...).' : 'Toque em ☆ Favoritar numa aula para guardar aqui. Depois, filtre no Foco.') + '</p></div>' + (nf ? '<button class="btn primary" id="verfav">Ver favoritas</button>' : '') + '</div>';
  h += '<div class="tiles"><div class="tile"><b>' + a.length + '</b><span>aulas vistas</span></div><div class="tile"><b>' + horas(mins) + '</b><span>tempo estudado</span></div><div class="tile"><b>' + sete + '</b><span>nos últimos 7 dias</span></div></div>';
  if (!a.length) return h + '<div class="empty">Nenhuma aula marcada ainda. No Foco ou na Semana, toque em "Assisti" depois de ver uma aula.</div>';
  const dias = new Map();
  a.forEach((x) => { const d = S.prog[x.id]; if (!dias.has(d)) dias.set(d, []); dias.get(d).push(x); });
  let mostradas = 0;
  for (const [d, xs] of dias) {
    if (mostradas >= limVistas) break;
    const t = xs.reduce((s, x) => s + (x.min || 0), 0);
    h += '<div class="dia"><h3>' + esc(rotuloDia(d)) + '</h3><span>' + xs.length + (xs.length === 1 ? ' aula' : ' aulas') + ' · ' + fmtMin(t) + '</span></div>';
    const parte = xs.slice(0, limVistas - mostradas);
    h += '<div class="list">' + parte.map((x) => card(x)).join('') + '</div>';
    mostradas += parte.length;
  }
  if (a.length > mostradas) h += '<p style="text-align:center"><button class="btn" data-morev="1">Mostrar mais (' + (a.length - mostradas) + ')</button></p>';
  return h;
}
// filtroDe vazio = versão resumida, só para ler (usada na Semana); ordem = ordem fixa das barras
function barras(mapa, rot, filtroDe, ordem) {
  const ks = (ordem || Object.keys(mapa).sort((a, b) => (mapa[b].d - mapa[a].d) || (mapa[b].n - mapa[a].n))).filter((k) => mapa[k] && mapa[k].n);
  if (!filtroDe) {
    return '<div class="bars mini">' + ks.map((k) => {
      const m = mapa[k], pct = Math.max(m.d ? 2 : 0, Math.round(100 * m.d / m.n));
      return '<div class="bar" title="' + esc(rot[k]) + ': ' + m.d + ' de ' + m.n + ' vistas"><span class="nm">' + esc(rot[k]) + '</span><span class="tr"><span class="fl" style="width:' + pct + '%"></span></span><span class="v">' + m.d + '/' + m.n + '</span></div>';
    }).join('') + '</div>';
  }
  return '<div class="bars">' + ks.map((k) => {
    const m = mapa[k], pct = m.n ? Math.max(m.d ? 2 : 0, Math.round(100 * m.d / m.n)) : 0;
    return '<button class="bar" data-ir="' + filtroDe + ':' + k + '" title="' + esc(rot[k]) + ': ' + m.d + ' de ' + m.n + ' aulas vistas">' +
      '<span class="nm">' + esc(rot[k]) + '</span><span class="tr"><span class="fl" style="width:' + pct + '%"></span></span><span class="v">' + m.d + ' / ' + m.n + '</span></button>';
  }).join('') + '</div>';
}
function vPainel() {
  const vistas = L.filter((x) => S.prog[x.id]);
  const mins = vistas.reduce((s, x) => s + (x.min || 0), 0);
  const sete = vistas.filter((x) => diasDesde(S.prog[x.id]) < 7).length;
  let h = '<h2 class="h">Onde você estudou</h2>';
  h += '<div class="tiles"><div class="tile"><b>' + vistas.length + '</b><span>de ' + L.length + ' aulas vistas</span></div><div class="tile"><b>' + horas(mins) + '</b><span>tempo estudado</span></div><div class="tile"><b>' + sete + '</b><span>aulas nos últimos 7 dias</span></div></div>' +
    (vistas.length ? '<p class="note"><a href="#vistas">Ver a lista das aulas vistas, dia a dia</a></p>' : '');
  const pm = {}, tm = {}, ult = {};
  L.forEach((x) => {
    const v = S.prog[x.id];
    x.pos.forEach((p) => { const m = pm[p] || (pm[p] = { n: 0, d: 0 }); m.n++; if (v) { m.d++; if (!ult[p] || v > ult[p]) ult[p] = v; } });
    x.tipo.forEach((t) => { const m = tm[t] || (tm[t] = { n: 0, d: 0 }); m.n++; if (v) m.d++; });
  });
  const al = [];
  if (!vistas.length) al.push('<div class="alert info">Marque aulas com o botão <b>Assisti</b> e este painel passa a mostrar onde você mais estuda e o que ficou parado.</div>');
  else {
    Object.keys(ult).filter((p) => p !== 'geral').map((p) => [p, diasDesde(ult[p])]).filter(([, d]) => d >= 14).sort((a, b) => b[1] - a[1])
      .forEach(([p, d]) => al.push('<div class="alert"><strong>' + esc(POSL[p]) + ' parada:</strong> faz ' + d + ' dias desde a última aula vista (' + dataBR(ult[p]) + ').</div>'));
    if (sete < 3) al.push('<div class="alert"><strong>Meta da semana:</strong> ' + sete + ' de 3 aulas vistas nos últimos 7 dias.</div>');
  }
  const nunca = Object.keys(pm).filter((p) => p !== 'geral' && !pm[p].d && pm[p].n >= 8).sort((a, b) => pm[b].n - pm[a].n);
  if (vistas.length && nunca.length) al.push('<div class="alert"><strong>Ainda sem nenhuma aula vista:</strong> ' + nunca.map((p) => esc(POSL[p]) + ' (' + pm[p].n + ')').join(', ') + '.</div>');
  h += '<div class="alerts">' + al.join('') + '</div>';
  const jm = {};
  L.forEach((x) => { const v = S.prog[x.id]; new Set(x.jp.map((k) => k.split('|')[0])).forEach((j) => { const m = jm[j] || (jm[j] = { n: 0, d: 0 }); m.n++; if (v) m.d++; }); });
  h += '<h2 class="h">Por jogo</h2><p class="note">Toque numa barra para abrir o jogo no Foco.</p>' + barras(jm, JOGOS, 'jogo', Object.keys(JOGOS));
  h += '<h2 class="h">Por posição</h2><p class="note">Aulas vistas de cada posição. Uma aula conta em todas as posições que cobre. Toque numa barra para abrir a posição no Foco.</p>' + barras(pm, POSL, 'pos');
  h += '<h2 class="h">Por tipo de objetivo</h2>' + barras(tm, TIPOL, 'tipo');
  const cm = {};
  L.forEach((x) => { const v = S.prog[x.id]; x.con.forEach((k) => { const m = cm[k] || (cm[k] = { n: 0, d: 0 }); m.n++; if (v) m.d++; }); });
  h += '<h2 class="h">Por conceito</h2><p class="note">Aulas que trabalham cada conceito, de qualquer posição. Só conta o que está no título ou que você marcou no Editar.</p>' + barras(cm, CONL, 'con');
  // modalidade
  h += '<h2 class="h">Por modalidade</h2><p class="note">Das aulas vistas em cada posição, quantas servem no kimono e no NO GI e quantas só numa delas.</p>';
  const mm = {};
  vistas.forEach((x) => x.pos.forEach((p) => { const m = mm[p] || (mm[p] = { a: 0, k: 0, n: 0, t: 0 }); m[x.mod]++; m.t++; }));
  const ks = Object.keys(mm).sort((a, b) => mm[b].t - mm[a].t);
  if (!ks.length) h += '<div class="empty">Ainda sem aulas vistas.</div>';
  else {
    const tot = vistas.reduce((s, x) => { s[x.mod]++; return s; }, { a: 0, k: 0, n: 0 });
    h += '<div class="legend"><span style="--c:var(--m-a)">Vale nas duas · ' + tot.a + '</span><span style="--c:var(--m-k)">Só kimono · ' + tot.k + '</span><span style="--c:var(--m-n)">Só NO GI · ' + tot.n + '</span></div>';
    const mx = Math.max(...ks.map((k) => mm[k].t));
    h += '<div class="bars">' + ks.map((k) => {
      const m = mm[k], w = (v) => (100 * v / mx).toFixed(2) + '%';
      const seg = ['a', 'k', 'n'].filter((c) => m[c]).map((c) => '<span class="fl ' + c + '" style="width:' + w(m[c]) + ';border-radius:' + (c === ['a', 'k', 'n'].filter((z) => m[z]).slice(-1)[0] ? '0 4px 4px 0' : '0') + '"></span>').join('');
      return '<button class="bar" data-ir="pos:' + k + '" title="' + esc(POSL[k]) + ': ' + m.a + ' nas duas, ' + m.k + ' só kimono, ' + m.n + ' só NO GI">' +
        '<span class="nm">' + esc(POSL[k]) + '</span><span class="tr" style="background:none">' + seg + '</span><span class="v">' + m.a + ' · ' + m.k + ' · ' + m.n + '</span></button>';
    }).join('') + '</div>';
  }
  // tabela acessível do painel por posição
  h += '<details style="margin-top:10px"><summary class="note" style="cursor:pointer">Ver como tabela</summary><div class="tbl-wrap"><table><thead><tr><th>Posição</th><th class="num">Vistas</th><th class="num">Total</th><th>Última</th></tr></thead><tbody>' +
    Object.keys(pm).sort((a, b) => pm[b].n - pm[a].n).map((p) => '<tr><td>' + esc(POSL[p]) + '</td><td class="num">' + pm[p].d + '</td><td class="num">' + pm[p].n + '</td><td>' + (ult[p] ? dataBR(ult[p]) : '-') + '</td></tr>').join('') + '</tbody></table></div></details>';
  return h;
}
function vDados() {
  let h = '';
  const st = {
    'conta': ['ok', 'Histórico salvo na sua conta.', 'Abra esta mesma página no celular ou no computador (logado no claude.ai) e o histórico aparece igual nos dois.'],
    'conectando': ['', 'Conectando à sua conta...', 'Enquanto isso, tudo fica guardado neste navegador.'],
    'sem-rede': ['warn', 'Sem resposta da conta ainda.', 'O que você marcar fica neste navegador e sobe para a conta quando a conexão voltar.'],
    'erro': ['warn', 'Não consegui salvar na sua conta.', 'O histórico continua neste navegador. Use o texto de backup abaixo para não perder nada.'],
    'navegador': ['warn', 'Histórico salvo só neste navegador.', 'Se os dados do navegador forem apagados, o histórico some. Copie o texto de backup abaixo de vez em quando.'],
    'local-pc': ['', 'Versão local do computador.', 'Aqui o histórico fica no navegador deste computador, separado da página publicada. Para juntar, copie o backup daqui e importe na página publicada.'],
  }[Sync.estado] || ['', '', ''];
  h += '<h2 class="h">Histórico</h2><div class="box status"><span class="dot ' + st[0] + '"></span><div><b>' + st[1] + '</b><div class="note">' + st[2] + '</div></div></div>';

  // Biblioteca
  const segs = RAW.filter((x) => x.src === 'seg').length, totMin = RAW.reduce((s, x) => s + (x.min || 0), 0);
  const novas = L.filter(nova).length, semNome = L.filter((x) => /^Aula sem nome no arquivo/.test(x.t)).length, geral = L.filter((x) => x.pos.indexOf('geral') >= 0).length;
  h += '<h2 class="h">Biblioteca</h2><div class="box"><div><b>' + RAW.length + ' aulas</b> <span class="note">(' + segs + ' são tópicos de vídeo longo) · ' + horas(totMin) + ' de vídeo · lista gerada em ' + dataBR(META.gerado) + '</span></div>' +
    '<div class="note" style="margin-top:4px">Pasta: <span class="path" style="display:inline;padding:1px 5px">' + esc(META.raiz) + '</span></div>' +
    '<div class="row" style="margin-top:10px;gap:8px">' +
      '<button class="btn" data-ir="novas">' + novas + ' novas nos últimos ' + NOVA_DIAS + ' dias</button>' +
      '<button class="btn" data-ir="pos:geral">' + geral + ' em Geral (sem posição)</button>' +
      (semNome ? '<button class="btn" data-ir="q:sem nome no arquivo">' + semNome + ' arquivos sem nome</button>' : '') +
    '</div>' +
    (LOCAL ? '<div class="row" style="margin-top:10px"><button class="btn primary" id="regen">Ler a pasta de novo</button><span class="note" id="regenmsg"></span></div>'
           : '<p class="note" style="margin-top:10px">Quando entrar curso novo: no computador, rode <b>Atualizar lista.bat</b> na pasta do app e republique esta página.</p>') + '</div>';

  // Atualizações
  const at = META.atualizacoes || [];
  h += '<h2 class="h">Atualizações</h2><p class="note">Cada entrada de aulas na pasta, com as pendências do índice. As anteriores a 27/11/2026 foram reconstruídas pela data dos arquivos.</p>';
  h += '<div class="log">' + at.slice(0, F.limAt || 12).map((u) => '<div class="li"><div class="lh"><b>' + dataBR(u.data) + '</b><span class="lv">' + (u.removidas ? u.removidas + ' aulas saíram' : '+' + u.inseridas + (u.inseridas === 1 ? ' aula' : ' aulas')) + '</span></div>' +
    '<div>' + esc(u.curso) + '</div>' + (u.pendentes && u.pendentes.length ? '<div class="note">Pendente: ' + esc(u.pendentes.join('; ')) + '</div>' : '') + '</div>').join('') + '</div>' + (at.length > (F.limAt || 12) ? '<button class="btn" id="maisat">Ver todas (' + at.length + ')</button>' : '');

  // Pendentes
  const pe = META.pendentes || [];
  h += '<h2 class="h">Aulas pendentes</h2><p class="note">Copiadas da aba Pendentes do índice: aulas que faltam baixar ou conferir.</p>';
  h += pe.length ? '<div class="log">' + pe.map((p) => '<div class="li"><div><b>' + esc(p.c) + '</b></div>' + (p.m && p.m !== '-' ? '<div class="note">' + esc(p.m) + '</div>' : '') + '<div>' + esc(p.a) + '</div></div>').join('') + '</div>' : '<div class="empty">Nenhuma pendência no índice.</div>';

  // Faixa dos cursos
  const cursos = [...new Set(RAW.map((x) => x.c))].sort((a, b) => a.localeCompare(b, 'pt'));
  const orig = {}; RAW.forEach((x) => { orig[x.c] = x.f; });
  h += '<h2 class="h">Faixa de cada curso</h2><p class="note">Cada aula herda a faixa do curso. A faixa atual é uma estimativa pelo nome; mude aqui quando souber a certa.</p>';
  h += '<div class="row" style="gap:8px"><select id="cfc" class="full" aria-label="Curso" style="flex:1 1 260px;min-width:0;width:auto">' + cursos.map((c) => '<option value="' + esc(c) + '">' + esc(c) + ' (' + FAIXAS[S.cf[c] || orig[c]] + ')</option>').join('') + '</select>' +
    '<select id="cff" aria-label="Faixa">' + Object.keys(FAIXAS).map((f) => '<option value="' + f + '">' + FAIXAS[f] + '</option>').join('') + '</select><button class="btn primary" id="cfa">Aplicar</button></div>';
  const mud = Object.keys(S.cf).filter((c) => S.cf[c] !== orig[c]);
  if (mud.length) h += '<div class="tbl-wrap"><table><tbody>' + mud.map((c) => '<tr><td>' + esc(c) + '</td><td>' + belt(orig[c]) + ' → ' + belt(S.cf[c]) + '</td><td><button class="btn quiet" data-cfreset="' + esc(c) + '">Voltar</button></td></tr>').join('') + '</tbody></table></div>';

  // Backup
  const n = Object.keys(S.prog).length;
  h += '<h2 class="h">Backup e outro aparelho</h2><p class="note">' + n + ' aulas vistas, ' + S.queue.length + ' na fila, ' + Object.keys(S.ov).length + ' etiquetas corrigidas. Copie o texto para guardar; cole em outro aparelho para continuar de onde parou.</p>';
  h += '<textarea id="exp" readonly aria-label="Texto de backup"></textarea><div class="row" style="margin:8px 0 16px"><button class="btn" id="cpy">Copiar backup</button></div>';
  h += '<textarea id="imp" placeholder="Cole aqui o texto de backup" aria-label="Importar backup"></textarea><div class="row" style="margin-top:8px"><button class="btn primary" id="doimp">Importar</button><span class="note" id="impmsg"></span></div>';
  return h;
}

// ---------------- Dicas (hábitos, técnicas e drills, com conexões) ----------------
const INTERVALO = [1, 2, 4, 7, 15, 30]; // dias até rever, conforme o quanto você já sabe a dica
const DICAS_INICIAIS = [
  { id: 'd-cotovelos', sit: 'Por baixo (guarda, meia guarda, cem quilos, montada)', faca: 'Cotovelos fechados, colados no corpo', pq: 'Sem espaço entre o braço e o corpo ele não passa o braço nem isola o seu', fase: 'defesa', con: ['compactacao', 'estrutura'], star: true },
  { id: 'd-postura-gf', sit: 'Dentro da guarda fechada, eu por cima', faca: 'Cabeça e coluna eretas, quadril para a frente', pq: 'Com a postura quebrada ele controla e ataca à vontade', pos: ['guarda-fechada'], fase: 'defesa', con: ['postura'], star: true },
];
// Pacotes de registros trazidos de fora (ex.: planilha do Google). Cada um entra uma vez por conta/navegador (marca em S.imp).
const PACOTES = [{
    "id": "planilha-aba28-2026-12-01",
    "aviso": "golpes da planilha (aba 28) entraram em Treinos",
    "dicas": [
      {
        "id": "p28-1",
        "data": "2026-09-14",
        "sei": true,
        "sit": "Guarda fechada, eu por baixo",
        "pos": [
          "guarda-fechada"
        ],
        "tipo": [
          "finalizacao"
        ],
        "tec": [
          "estrangulamento"
        ],
        "fase": "ataque",
        "con": [
          "pegada"
        ],
        "faca": "Estrangulamento de lapela da guarda fechada (cross collar choke)\n1ª mão: 4 dedos para dentro, polegar para fora, bem funda na lapela, até a altura da nuca/etiqueta do kimono.\n2ª mão: cruza por cima (ou por baixo) do seu braço e pega a lapela do outro lado. Não precisa ser funda: serve para travar o pano.\nFinalização: cotovelos para as suas costelas, punhos em extensão (como quem acelera uma moto), trazendo a testa dele para o seu peito. Nunca abrir os cotovelos.",
        "pq": "O osso do punho na carótida é o que estrangula, não a força do aperto. Foi a sua primeira finalização: na 2ª aula, num faixa-azul.",
        "yt": [
          {
            "v": "allY9gtv3T8"
          }
        ],
        "liga": [
          {
            "id": "p28-7",
            "se": "ele estica o braço para se afastar"
          }
        ]
      },
      {
        "id": "p28-2",
        "data": "2026-09-14",
        "sei": true,
        "sit": "Guarda fechada, eu por baixo",
        "pos": [
          "guarda-fechada"
        ],
        "tipo": [
          "finalizacao"
        ],
        "tec": [
          "estrangulamento",
          "armlock"
        ],
        "fase": "ataque",
        "con": [
          "pegada"
        ],
        "faca": "Estrangulamento com lapela na guarda fechada que vira armlock\nO combo: você ataca o estrangulamento com a lapela; quando ele defende, o braço fica exposto e vira armlock.\n1. Pega a lapela com a mão direita e passa por trás do ombro dele.\n2. Pega a lapela pela frente do pescoço, com o braço direito.\n3. Entra com o braço esquerdo como se fosse estrangular.\n4. Se ele defende (esticando o braço para tirar sua mão do pescoço), o braço exposto vira armlock.",
        "pq": "Armadilha de duas pontas com o armlock (golpe 7): a mesma pegada de gola, nos dois sentidos. Se ele defende um, você tem o outro.",
        "yt": [
          {
            "v": "CuvN0sw6dpo"
          }
        ],
        "liga": [
          {
            "id": "p28-7",
            "se": "ele defende o estrangulamento esticando o braço"
          }
        ]
      },
      {
        "id": "p28-4",
        "data": "2026-09-23",
        "sei": true,
        "sit": "Cem quilos / kesa gatame, eu por cima",
        "pos": [
          "cem-kg"
        ],
        "tipo": [
          "finalizacao"
        ],
        "tec": [
          "estrangulamento"
        ],
        "fase": "ataque",
        "con": [
          "pegada"
        ],
        "faca": "Cross lapel choke do kuzure kesa gatame\n1. Você por cima, nos 100 kg.\n2. Sai dos 100 kg e vira para o kuzure kesa gatame.\n3. Puxa a SUA própria lapela.\n4. Passa a lapela pela frente do pescoço dele.\n5. Pega a ponta da lapela com a mão direita.\n6. Vira o corpo para a direita, na direção do quadril dele: é aqui que estrangula.",
        "pq": "Usa a sua lapela, não a dele, então ele não consegue estourar a pegada. A finalização vem da rotação do corpo, não do braço.",
        "yt": [
          {
            "v": "SaDBP5cNA3M"
          },
          {
            "v": "NYRsgSBxG2Q"
          }
        ]
      },
      {
        "id": "p28-5",
        "data": "2026-09-25",
        "sei": true,
        "sit": "Cem quilos, eu por cima",
        "pos": [
          "cem-kg"
        ],
        "tipo": [
          "finalizacao"
        ],
        "tec": [
          "estrangulamento"
        ],
        "fase": "ataque",
        "con": [
          "pegada"
        ],
        "faca": "Estrangulamento de gola direto do 100 kg\nMonta a pegada de lapela ainda nos 100 kg. Se ele aguenta a pressão e não vira, estrangula ali mesmo, sem girar para o kesa gatame.\nSaiu num rola de mais de 5 min, depois de já ter finalizado uma vez na mesma sessão.\nAinda sem vídeo de referência: quando achar um, cole o link aqui.",
        "pq": "Uma pegada de gola no 100 kg, várias saídas conforme a reação dele.",
        "liga": [
          {
            "id": "p28-4",
            "se": "ele vira de frente para escapar"
          }
        ]
      },
      {
        "id": "p28-6",
        "data": "2026-10-05",
        "sei": false,
        "sit": "Guarda fechada, eu por baixo",
        "pos": [
          "guarda-fechada"
        ],
        "tipo": [
          "finalizacao"
        ],
        "tec": [
          "omoplata"
        ],
        "fase": "ataque",
        "faca": "Omoplata\nAtaca o OMBRO: é a resposta para quando ele puxa o braço de volta e esconde.\nAprendida no drill de segunda: omoplata, triângulo e armlock encadeados.",
        "pq": "Se ele puxa o braço, o ombro fica exposto. A omoplata ataca o ombro, não o cotovelo.",
        "yt": [
          {
            "v": "yYMihbfBFCA"
          }
        ],
        "liga": [
          {
            "id": "p28-7",
            "se": "ele defende a omoplata rolando"
          }
        ]
      },
      {
        "id": "p28-7",
        "data": "2026-10-16",
        "sei": true,
        "sit": "Guarda fechada, eu por baixo",
        "pos": [
          "guarda-fechada"
        ],
        "tipo": [
          "finalizacao"
        ],
        "tec": [
          "armlock"
        ],
        "fase": "ataque",
        "con": [
          "pegada"
        ],
        "faca": "Armlock da guarda fechada\n1. Isca: pegada CRUZADA na gola, perto da etiqueta, como se fosse estrangular. Ele reage à ameaça errada.\n2. Pega a MANGA por cima do PUNHO de um braço.\n3. Com a outra mão, pega o pano de trás do COTOVELO dele (perto do tríceps, de preferência na costura) e PUXA.\n4. A perna do lado do braço que você pegou vai no QUADRIL dele, para ele não puxar o braço de volta.\n5. Ao pôr o pé no quadril, sobe a outra perna no OMBRO, chutando para o lado, como no triângulo. A cabeça dele vai para o lado contrário.\n6. Se estiver muito colado, empurra a cabeça dele e passa a perna.\n7. Mantém a pegada da manga e sobe o quadril.\n8. Com a outra mão, põe o punho dele para baixo e sobe o quadril. Ideal: polegar dele para cima.\nVariação com lapela (quando a entrada normal não está disponível):\n1. Tira a lapela e passa pela frente do braço dele.\n2. Ele vai querer passar o braço por cima, de volta.\n3. Aí você passa a lapela por trás do cotovelo dele, travando o braço.\n4. Com o braço travado, faz o armlock.\n5. Se ele perceber o armlock, traz ele para perto e passa a lapela no pescoço: o armlock vira estrangulamento.",
        "pq": "É a resposta para quando ele estica o braço para se afastar. Ensinada pelo professor em 16/10.",
        "yt": [
          {
            "v": "L9Bwp3l-IXU"
          },
          {
            "v": "bkMUBlqh27g"
          },
          {
            "v": "TUG66clvqyw"
          },
          {
            "v": "d1OFQNCB4MQ"
          },
          {
            "v": "iPnQx-6RYpU"
          }
        ],
        "liga": [
          {
            "id": "p28-6",
            "se": "ele puxa o braço de volta e esconde"
          },
          {
            "id": "p28-8",
            "se": "ele fica com um braço dentro e um fora"
          }
        ]
      },
      {
        "id": "p28-8",
        "data": "2026-10-05",
        "sei": false,
        "sit": "Guarda fechada, eu por baixo",
        "pos": [
          "guarda-fechada"
        ],
        "tipo": [
          "finalizacao"
        ],
        "tec": [
          "triangulo"
        ],
        "fase": "ataque",
        "faca": "Triângulo\nSai quando ele fica com UM braço dentro e um fora. A perna entra no mesmo lugar da omoplata e do armlock; o que muda é o que você ataca depois.\nCom 133 kg e o seu alcance de perna, fechar o triângulo é mais difícil. Treine, mas não force: você tem omoplata e armlock na mesma posição.\nOs links dos 2 vídeos (Triângulo e Triângulo - short) não estavam na planilha.",
        "pq": "Aprendido no drill de segunda, encadeado com omoplata e armlock."
      },
      {
        "id": "p28-9",
        "data": "2026-10-19",
        "sei": false,
        "sit": "Guarda De La Riva, eu por baixo",
        "pos": [
          "de-la-riva"
        ],
        "tipo": [
          "raspagem"
        ],
        "con": [
          "alavanca",
          "base"
        ],
        "faca": "Raspagem da De La Riva: chute no joelho contrário (na aula chamaram de \"passagem de De La Riva\")\n1. A perna da De La Riva (o gancho) chuta o JOELHO CONTRÁRIO dele.\n2. No momento do chute, põe o pé DIREITO no chão: é a sua base.\n3. Empurra ele para trás com o braço esticado.\n4. E raspa.\nA confirmar na aula: se o pé direito vai no chão, o gancho é a perna esquerda.\nTornozelo: se der desconforto no gancho, avise o professor e não force.",
        "pq": "Três forças ao mesmo tempo: o gancho tira a base dele, o braço esticado empurra o tronco e o pé no chão te dá base para girar. É de alavanca, não de força.",
        "yt": [
          {
            "v": "sNN8l6ldKLU"
          },
          {
            "v": "-bUYXOov3g0"
          }
        ]
      }
    ]
  },
  // 01/12: o que uma aba antiga apagou às 22:35 (ver salvar(): agora as abas não se sobrescrevem)
  {"id":"recupera-2026-12-01","aviso":"registro(s) recuperado(s): a dica de defesa de armlock que tinha sumido","dicas":[{"id":"dmx5fpxvhqudz","tt":"2026-12-01","k":"tecnica","sit":"Defesa de armlock na guarda fechada passando a guarda","faca":"Defesa de arm lock na guarda fechada passando a guarda. \n\n*Primeiro princípio*:\nele quer esticar meu braço, certo? Então esse braço sempre vai vir na dobra do bíceps \n\n*Segundo princípio*\n\nquando ele passa a perna, ele vai forçar pra trás. Se eu ficar ajoelhado, a chance de eu cair é muito grande, tá? Então vou fazer em único movimento, tá? Essa dobra do braço aqui e a perna, elas têm que subir simultaneamente na hora que ele passa a perna. \n\nTerceiro \nAgora um detalhe muito importante é o polegar dentro da gola, certo?  Vou começar a pôr toda a pressão, todo o meu peso no pescoço.\n\ntranco pra remover braço pego","pq":"","pos":["guarda-fechada"],"fase":"defesa","con":[],"tec":["armlock"],"tipo":["passagem","defesa"],"star":false,"refs":[{"aula":"ppl4ICzss","ts":10,"fim":108}],"orig":"","data":"","prof":"","sei":false,"yt":[],"img":[],"liga":[],"cx":0,"prox":"","criada":"2026-12-01"}],"prog":{"ppl4ICzss":"2026-12-01","puc2PmC36":"2026-12-01"},"fav":{"yHiFE0b3s":"2026-12-01"},"curr":{"df-armlock":"a"}}];
function aplicarPacotes() {
  let n = 0, aviso = '';
  PACOTES.forEach((p) => {
    if (S.imp.indexOf(p.id) >= 0) return;
    p.dicas.forEach((d) => {
      if (S.dicas.some((x) => x.id === d.id)) return;
      const nd = normDica(Object.assign({ k: 'tecnica', orig: 'treino', criada: hoje() }, d));
      if (nd) { S.dicas.push(nd); n++; }
    });
    // aulas vistas, favoritas e itens do currículo: só entram se ainda não tiverem valor
    if (p.prog) Object.keys(p.prog).forEach((k) => { if (!S.prog[k]) S.prog[k] = p.prog[k]; });
    if (p.fav) Object.keys(p.fav).forEach((k) => { if (!S.fav[k]) S.fav[k] = p.fav[k]; });
    if (p.curr) Object.keys(p.curr).forEach((k) => { if (!S.curr[k]) S.curr[k] = p.curr[k]; });
    S.imp.push(p.id); aviso = p.aviso;
  });
  if (aviso) { salvar(); if (n) setTimeout(() => toast(n + ' ' + aviso), 600); }
}
function semearDicas() {
  if (S.dseed) return;
  DICAS_INICIAIS.forEach((d) => { if (!S.dicas.some((x) => x.id === d.id)) S.dicas.push(normDica(Object.assign({ criada: hoje(), prox: hoje() }, d))); });
  S.dseed = true; salvar();
}
function addDias(n) { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); }
function dicaVence(d) { return d.star && (!d.prox || d.prox <= hoje()); }
function dicasHoje() { return S.dicas.filter(dicaVence); }
function dicaPorId(id) { return S.dicas.find((x) => x.id === id); }
// aceita o tempo do jeito que ele digitar: 1:10, 1.10, 1,10, 1 10, 110, 1m10, 1 min e 10, 70 (segundos), 1:70 (= 2:10)
function parseTempo(s) {
  s = String(s || '').trim().toLowerCase().replace(/\be\b/g, ' ').trim(); if (!s) return null;
  if (/[a-z]/.test(s)) {
    const u = s.match(/^(?:(\d+)\s*h[a-z]*\s*)?(?:(\d+)\s*m[a-z]*\s*)?(?:(\d+)\s*s[a-z]*)?\s*(\d+)?$/);
    if (!u || !(u[1] || u[2] || u[3])) return null;
    return (+u[1] || 0) * 3600 + (+u[2] || 0) * 60 + (+u[3] || 0) + (+u[4] || 0);
  }
  let p = s.split(/\s*[:.,;'"]\s*|\s+/).filter((v) => v !== '');
  if (p.length === 1 && /^\d{3,6}$/.test(p[0])) { const d = p[0]; p = d.length > 4 ? [d.slice(0, -4), d.slice(-4, -2), d.slice(-2)] : [d.slice(0, -2), d.slice(-2)]; } // 110 = 1:10
  if (!p.length || p.length > 3 || p.some((v) => !/^\d+$/.test(v))) return null;
  return p.reduce((a, v) => a * 60 + +v, 0);
}
// a aba Dicas sempre abre em "Todas" (lembrar o "★ Estrela" fazia dicas sem estrela parecerem sumidas — 01/12)
const FD = { so: 'todas', pos: '', obj: '', k: '', tec: '', vista: 'colunas', q: '', col: lsGet('dicasCol', 'pos') === 'obj' ? 'obj' : 'pos' }; // abre "Lado a lado" (uma coluna por posição)
let REV = null; // revisão em andamento: { fila: [ids], mostrar, feitas, fim }
let ASSETS = null; // armazenamento de imagens (só no app publicado, para quem pode editar)
let ASSETS_TENTOU = false; // já perguntou à plataforma (para avisar quando o envio não está disponível)
async function iniciarAssets() {
  if (LOCAL || !window.claude || typeof window.claude.use !== 'function') return;
  try { ASSETS = await window.claude.use('assets'); } catch (e) { ASSETS = null; }
  ASSETS_TENTOU = true;
  if (DI) redesenharDica();
  else if (tab === 'cursos') render();
}
const MAPA = { pos: POSL, tec: TECL, con: CONL, tipo: TIPOL };
function rotulo(g, k) { return MAPA[g][k] || S.custom[g][k] || k; }
function todos(g) { return Object.assign({}, MAPA[g], S.custom[g]); }
function onde(d) { return d.pos.length ? d.pos.map((p) => rotulo('pos', p)).join(', ') : 'Qualquer posição'; }
function ehDrill(k) { return k.indexOf('drill') === 0; }
function curtoTxt(t) { return t.length > 50 ? t.slice(0, 48) + '…' : t; }
function curto(d) { const t = d.faca.split('\n')[0]; return t.length > 70 ? t.slice(0, 68) + '…' : t; }
function vemDe(d) { const r = []; S.dicas.forEach((o) => o.liga.forEach((l) => { if (l.id === d.id) r.push({ d: o, se: l.se }); })); return r; }
function tagsDica(d) {
  const t = [];
  if (d.sei) t.push('<span class="tag vis">✓ Sei fazer</span>');
  if (d.tt && tab !== 'testado') t.push('<a class="tag" href="#testado">🥋 Testado no treino</a>');
  if (d.orig === 'treino') t.push('<span class="tag treino">Treino' + (d.data ? ' ' + dataBR(d.data).slice(0, 5) : '') + (d.prof ? ' · ' + esc(d.prof) : '') + '</span>');
  if (d.k !== 'dica') t.push('<span class="tag kind">' + KINDL[d.k] + '</span>');
  d.tipo.forEach((k) => t.push('<span class="tag">' + esc(rotulo('tipo', k)) + '</span>'));
  d.pos.forEach((p) => t.push('<span class="tag">' + esc(rotulo('pos', p)) + '</span>'));
  if (d.fase) t.push('<span class="tag">' + FASES[d.fase] + '</span>');
  d.tec.forEach((k) => t.push('<span class="tag tec">' + esc(rotulo('tec', k)) + '</span>'));
  d.con.forEach((k) => t.push('<span class="tag con">' + esc(rotulo('con', k)) + '</span>'));
  return t.join('');
}
function trechoTxt(d) { return d.ts == null ? '' : tempo(d.ts) + (d.fim != null ? '–' + tempo(d.fim) : ''); }
const PREV = new Set(); // prévias abertas: "idDaDica|n" ou "ed|n" (janela)
// na janela, a prévia usa os tempos que estão digitados (mesmo antes de salvar)
function refAtual(r) { if (r.tsTxt === undefined) return r; const a = parseTempo(r.tsTxt), z = parseTempo(r.fimTxt); return { aula: r.aula, ts: a, fim: z != null && a != null && z > a ? z : null }; }
function tocaNoNavegador(x) { return /\.(mp4|m4v|webm|mov|mkv)$/i.test(x.path); }
function previa(r, x, chave) {
  const ini = r.ts != null ? r.ts : x.ini || 0, fim = r.fim;
  const pode = LOCAL && tocaNoNavegador(x), aberta = pode && PREV.has(chave);
  const mini = '<span class="rthumb">' + fundoMini(x) + (r.ts != null ? '<span class="tdur">' + tempo(ini) + '</span>' : '') + (pode ? '<span class="play" aria-hidden="true">' + (aberta ? '■' : '▶') + '</span>' : '') + '</span>';
  if (!LOCAL && PC) return { botao: '<a class="rprev" href="' + urlNoPC(x.id, r.ts, r.fim) + '" target="_blank" rel="noopener" title="Abrir no PC">' + mini + '</a>', video: '' };
  const botao = pode ? '<button class="rprev" data-prev="' + esc(chave) + '" aria-expanded="' + aberta + '" title="' + (aberta ? 'Fechar a prévia' : 'Ver a prévia aqui') + '">' + mini + '</button>' : mini;
  const video = aberta ? '<video class="prev" controls autoplay playsinline preload="metadata" src="/video?id=' + encodeURIComponent(x.id) + '#t=' + ini + (fim != null ? ',' + fim : '') + '"></video>' : '';
  return { botao, video };
}
function linkRef(r, i, d) {
  const x = BYID.get(r.aula);
  if (!x) return '<li class="note">Aula não encontrada (saiu da pasta?)</li>';
  const q = 'id=' + encodeURIComponent(x.id) + (r.ts != null ? '&t=' + r.ts : '') + (r.fim != null ? '&f=' + r.fim : '');
  const rot = r.fim != null ? 'Ver o trecho' : r.ts != null ? 'Abrir nesse ponto' : 'Abrir o vídeo';
  const abrir = LOCAL ? ' <button class="btn quiet" data-da="abrir" data-ref="' + i + '">' + rot + '</button>'
    : ' <a class="btn quiet pc-only" href="http://localhost:' + PORTA_LOCAL + '/abrir?' + q + '" target="_blank" rel="noopener">' + rot + ' no PC</a>';
  const pv = previa(r, x, (d ? d.id : '') + '|' + i);
  return '<li class="ref">' + pv.botao + '<div>' + (r.ts != null ? '<b>' + trechoTxt(r) + '</b> · ' : '') + '<a href="#cursos" class="lc" data-abrecurso="' + esc(x.c) + '">' + esc(x.t) + '</a>' +
    ' <span class="note">· ' + esc(x.c) + '</span>' + abrir + ' ' + botaoSemana(x.id) + '</div>' + pv.video + '</li>';
}
// aceita youtube.com/watch?v=, youtu.be/, /shorts/, /live/, /embed/ e o tempo (t=80, t=1m20s, start=80)
// vários links colados de uma vez: um por linha, separados por espaço, vírgula, ou até grudados
function lerVariosYoutube(txt) {
  const partes = String(txt || '').replace(/(?=https?:\/\/)/g, ' ').split(/[\s,;]+/).filter(Boolean);
  const ok = [], ruins = [];
  partes.forEach((p) => { const y = lerYoutube(p); if (y) ok.push(y); else ruins.push(p); });
  return { ok, ruins };
}
// junta os links novos aos que já estão na dica, sem repetir e sem passar do limite
function juntarYoutube(novos) {
  let add = 0, rep = 0, sobra = 0;
  novos.forEach((y) => {
    if (DI.yt.some((o) => o.v === y.v && (o.t || null) === (y.t || null))) { rep++; return; }
    if (DI.yt.length >= YTMAX) { sobra++; return; }
    DI.yt.push(y); add++;
  });
  return { add, rep, sobra };
}
function avisoYoutube(r, ruins) {
  const m = [];
  if (r.rep) m.push(r.rep === 1 ? '1 link já estava na lista.' : r.rep + ' links já estavam na lista.');
  if (r.sobra) m.push('No máximo ' + YTMAX + ' links do YouTube; ' + (r.sobra === 1 ? '1 ficou de fora.' : r.sobra + ' ficaram de fora.'));
  if (ruins.length) m.push(ruins.length === 1 ? 'Um trecho não parece link do YouTube e ficou no campo.' : ruins.length + ' trechos não parecem links do YouTube e ficaram no campo.');
  return m.join(' ');
}
function lerYoutube(txt) {
  let u; try { u = new URL(String(txt).trim().replace(/^(?!https?:\/\/)/, 'https://')); } catch (e) { return null; }
  const h = u.hostname.replace(/^(www|m|music)\./, '');
  let v = '';
  if (h === 'youtu.be') v = u.pathname.slice(1, 12);
  else if (h === 'youtube.com' || h === 'youtube-nocookie.com') {
    v = u.searchParams.get('v') || '';
    const m = u.pathname.match(/^\/(shorts|live|embed|v)\/([A-Za-z0-9_-]{11})/); if (!v && m) v = m[2];
  }
  if (!/^[A-Za-z0-9_-]{11}$/.test(v)) return null;
  const tt = u.searchParams.get('t') || u.searchParams.get('start') || (u.hash.match(/t=([0-9hms]+)/) || [])[1] || '';
  let t = null;
  if (/^\d+s?$/.test(tt)) t = parseInt(tt, 10);
  else if (/^(\d+h)?(\d+m)?(\d+s)?$/.test(tt) && tt) { const g = (c) => +((tt.match(new RegExp('(\\d+)' + c)) || [])[1] || 0); t = g('h') * 3600 + g('m') * 60 + g('s'); }
  return { v, t };
}
function urlYoutube(y) { return 'https://www.youtube.com/watch?v=' + y.v + (y.t ? '&t=' + y.t + 's' : ''); }
function linksYoutube(d) {
  if (!d.yt.length) return '';
  return '<ul class="refs yt">' + d.yt.map((y) => '<li><a class="ytl" href="' + esc(urlYoutube(y)) + '" target="_blank" rel="noopener">' +
    '<img class="ytimg" src="https://i.ytimg.com/vi/' + esc(y.v) + '/mqdefault.jpg" alt="" loading="lazy">' +
    '<span><b>▶ YouTube</b>' + (y.t ? ' a partir de ' + tempo(y.t) : '') + '</span></a></li>').join('') + '</ul>';
}
function linkAula(d) { return d.refs.length ? '<ul class="refs">' + d.refs.map((r, i) => linkRef(r, i, d)).join('') + '</ul>' : ''; }
function semAcento(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function resultadosAula() {
  const q = semAcento(DI.busca).trim(), ps = palavrasBusca(DI.busca);
  if (q.length < 2) return '<p class="note">Digite pelo menos 2 letras do título, do curso ou do professor. Sem "de" e "até", a aula inteira fica ligada.</p>';
  const r = L.filter((x) => achaTodas(textoDaAula(x), ps));
  if (!r.length) return '<p class="note">Nenhuma aula com esse nome.</p>';
  return '<ul class="rres">' + r.slice(0, 8).map((x) => '<li><button class="btn" data-radd="' + esc(x.id) + '">Ligar</button><span><b>' + esc(x.t) + '</b> <span class="note">· ' + esc(x.c) + (dur(x) ? ' · ' + dur(x) : '') + '</span></span></li>').join('') + '</ul>' +
    (r.length > 8 ? '<p class="note">Mais ' + (r.length - 8) + ' aulas. Digite mais palavras para achar.</p>' : '');
}
function imagens(d, grande) {
  if (!d.img.length) return '';
  if (LOCAL) return '<p class="note">' + d.img.length + (d.img.length > 1 ? ' imagens' : ' imagem') + ' (aparecem no app publicado)</p>';
  return '<div class="dimgs' + (grande ? ' g' : '') + '">' + d.img.map((id) => '<a href="/_blob/' + esc(id) + '" target="_blank" rel="noopener"><img src="/_blob/' + esc(id) + '" alt="Imagem da dica" loading="lazy"></a>').join('') + '</div>';
}
function ligacoes(d) {
  let h = '';
  if (d.liga.length) {
    h += '<div class="liga"><span class="note">Daqui vai para:</span><ul>' + d.liga.map((l) => {
      const o = dicaPorId(l.id); if (!o) return '';
      return '<li>' + (l.se ? '<span class="gat">se ' + esc(l.se) + '</span> ' : '') + '→ <button class="lk" data-vai="' + esc(o.id) + '">' + esc(curto(o)) + '</button></li>';
    }).join('') + '</ul></div>';
  }
  const v = vemDe(d);
  if (v.length) h += '<div class="liga"><span class="note">Vem de:</span> ' + v.map((r) => '<button class="lk" data-vai="' + esc(r.d.id) + '">' + esc(curto(r.d)) + '</button>').join(', ') + '</div>';
  return h;
}
function dominio(d) { return '<span class="dom" title="Quanto você já sabe esta dica" aria-label="Domínio ' + d.cx + ' de 5">' + [1, 2, 3, 4, 5].map((i) => '<i' + (i <= d.cx ? ' class="on"' : '') + '></i>').join('') + '</span>'; }
function itemDica(d) {
  return '<article class="dica" id="dica-' + esc(d.id) + '" data-dica="' + esc(d.id) + '">' +
    '<div class="dbody">' + (d.sit ? '<p class="sit">' + esc(d.sit) + '</p>' : '') +
    '<p class="faca">' + esc(d.faca) + '</p>' + (d.pq ? '<p class="pq">Por quê: ' + esc(d.pq) + '</p>' : '') +
    imagens(d) + '<div class="tags">' + tagsDica(d) + '</div>' + linkAula(d) + linksYoutube(d) +
    (!d.yt.length || (!d.refs.length && d.orig !== 'treino') ? '<p class="falta">Falta ' + (!d.refs.length && d.orig !== 'treino' && !d.yt.length ? 'ligar a aula e o link do YouTube' : !d.yt.length ? 'o link do YouTube' : 'ligar a aula') + ' · <button class="lk" data-da="ed">completar</button></p>' : '') + ligacoes(d) +
    '<div class="dacts"><button class="btn quiet" data-da="ed">Editar</button><button class="btn quiet" data-da="prox">+ Próximo passo</button>' +
    '<button class="btn quiet sei" data-da="sei" aria-pressed="' + d.sei + '">' + (d.sei ? '✓ Sei fazer' : 'Sei fazer?') + '</button></div>' +
    '</div></article>';
}
function ultimoProf() { const t = S.dicas.filter((o) => o.orig === 'treino' && o.prof).sort((a, b) => (a.data < b.data ? 1 : -1)); return t.length ? t[0].prof : ''; }
function segundaDe(dia) { const d = new Date(dia + 'T12:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toLocaleDateString('sv-SE'); }
function maisDias(dia, n) { const d = new Date(dia + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); }
function vTreinos() {
  const tr = S.dicas.filter((d) => d.orig === 'treino');
  const seg0 = segundaDe(hoje()), estaSemana = tr.filter((d) => d.data >= seg0);
  let h = '<div class="sum"><div><b>Treinos</b> <span class="note">' + tr.length + ' registros das aulas práticas</span></div><button class="btn primary" id="tnovo">+ O que aprendi no treino</button></div>';
  h += '<div class="decorar"><div><b>Rotina da semana</b><p class="note">' + (estaSemana.length
    ? 'Esta semana: ' + estaSemana.length + (estaSemana.length > 1 ? ' registros' : ' registro') + '. Depois de cada treino, anote o que o professor ensinou.'
    : 'Nada registrado nesta semana (desde ' + dataBR(seg0).slice(0, 5) + '). Depois do treino, anote o que o professor ensinou: posição, técnica, detalhes.') + '</p></div></div>';
  h += cartaoTestado();
  h += cartaoCrono();
  // o que já sei fazer, por posição (de qualquer origem: treino, curso ou dica)
  const sei = S.dicas.filter((d) => d.sei);
  h += '<h2 class="h">Já sei fazer <span class="note">' + sei.length + '</span></h2>';
  if (!sei.length) h += '<p class="note">Marque "Sei fazer?" numa técnica, drill ou dica quando conseguir fazer no treino. Ela aparece aqui, por posição.</p>';
  else {
    const g = new Map();
    sei.forEach((d) => (d.pos.length ? d.pos : ['-']).forEach((p) => { if (!g.has(p)) g.set(p, []); g.get(p).push(d); }));
    const ordem = ['-'].concat(Object.keys(todos('pos'))).filter((p) => g.has(p));
    h += '<div class="seifazer">' + ordem.map((p) => '<div class="sf"><div class="label">' + (p === '-' ? 'Qualquer posição' : esc(rotulo('pos', p))) + ' <small>' + g.get(p).length + '</small></div>' +
      '<ul>' + g.get(p).map((d) => '<li><button class="lk" data-vai="' + esc(d.id) + '">' + esc(curto(d)) + '</button>' + (d.tec.length ? ' <span class="note">· ' + d.tec.map((k) => esc(rotulo('tec', k))).join(', ') + '</span>' : '') + '</li>').join('') + '</ul></div>').join('') + '</div>';
  }
  const curSei = typeof CURRICULO === 'undefined' ? [] : CURRICULO.areas.map((a) => [a, a.itens.filter((it) => S.curr[it.id] === 's')]).filter(([, its]) => its.length);
  if (curSei.length) h += '<div class="label">Do currículo da faixa branca</div><div class="seifazer">' + curSei.map(([a, its]) => '<div class="sf"><div class="label">' + esc(a.nome) + ' <small>' + its.length + '</small></div><ul>' + its.map((it) => '<li>' + esc(it.nome) + '</li>').join('') + '</ul></div>').join('') + '</div>';
  // registros por semana
  h += '<h2 class="h">O que foi ensinado</h2>';
  if (!tr.length) return h + '<div class="empty">Nenhum treino registrado ainda. Use "+ O que aprendi no treino" depois da aula.</div>';
  const porSemana = new Map();
  tr.slice().sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : a.criada < b.criada ? 1 : -1)).forEach((d) => { const k = segundaDe(d.data || d.criada || hoje()); if (!porSemana.has(k)) porSemana.set(k, []); porSemana.get(k).push(d); });
  porSemana.forEach((ds, k) => {
    h += '<div class="dia sem"><h3>' + (k === seg0 ? 'Esta semana' : 'Semana de ' + dataBR(k).slice(0, 5) + ' a ' + dataBR(maisDias(k, 6)).slice(0, 5)) + '</h3><span>' + ds.length + (ds.length > 1 ? ' registros' : ' registro') + '</span></div>' + ds.map(itemDica).join('');
  });
  return h;
}
function passaFiltroDica(d) {
  return (FD.so !== 'star' || d.star) && (FD.so !== 'sei' || d.sei) && (!FD.k || (FD.k === 'drill' ? ehDrill(d.k) : FD.k === 'treino' ? d.orig === 'treino' : d.k === FD.k)) && (!FD.tec || d.tec.indexOf(FD.tec) >= 0) &&
    (!FD.pos || (FD.pos === '-' ? !d.pos.length : d.pos.indexOf(FD.pos) >= 0)) &&
    (!FD.obj || (FD.obj === '-' ? !d.tipo.length : d.tipo.indexOf(FD.obj) >= 0));
}
function vDicas() {
  let h = '<div class="sum"><div><b>' + S.dicas.length + ' dicas</b></div><button class="btn primary" id="dnova">+ Nova dica</button></div>';
  h += '<p class="note">Aqui ficam as dicas, as técnicas e os drills que você tirou das aulas. Dentro de uma aula, use "+ Dica" para salvar o trecho do vídeo. Ligue uma dica à outra com "+ Próximo passo" para montar sequências, como guarda fechada → omoplata → armlock.</p>';
  const usadas = new Set(), tecs = new Set(); let gerais = false;
  S.dicas.forEach((d) => { if (!d.pos.length) gerais = true; d.pos.forEach((p) => usadas.add(p)); d.tec.forEach((k) => tecs.add(k)); });
  const ordemPos = Object.keys(todos('pos')).filter((p) => usadas.has(p));
  const objs = new Set(); let semObj = false; S.dicas.forEach((d) => { if (!d.tipo.length) semObj = true; d.tipo.forEach((k) => objs.add(k)); });
  h += '<div class="row" style="margin:14px 0 4px"><div class="seg" role="group" aria-label="Visão">' + [['colunas', 'Lado a lado'], ['lista', 'Lista'], ['seq', 'Sequências']].map(([k, t]) => '<button data-dvis="' + k + '" aria-pressed="' + (FD.vista === k) + '">' + t + '</button>').join('') + '</div>' +
    // lado a lado: colunas por posição ou por objetivo (pedido do Carlos, 01/12)
    (FD.vista === 'colunas' ? '<div class="seg" role="group" aria-label="Colunas por">' + [['pos', 'Colunas por posição'], ['obj', 'Colunas por objetivo']].map(([k, t]) => '<button data-dcol="' + k + '" aria-pressed="' + (FD.col === k) + '">' + t + '</button>').join('') + '</div>' : '') +
    '<div class="seg" role="group" aria-label="Quais dicas">' + [['todas', 'Todas'], ['sei', '✓ Sei fazer']].map(([k, t]) => '<button data-dso="' + k + '" aria-pressed="' + (FD.so === k) + '">' + t + '</button>').join('') + '</div></div>' +
    '<div class="row" style="margin:8px 0 4px"><select id="dk" aria-label="Tipo"><option value="">Dicas, técnicas e drills</option>' + [['dica', 'Só dicas'], ['tecnica', 'Só técnicas'], ['drill', 'Só drills'], ['treino', 'Só do treino']].map(([k, t]) => '<option value="' + k + '"' + (FD.k === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' +
    '<select id="dpos" aria-label="Posição"><option value="">Todas as posições</option>' + (gerais ? '<option value="-"' + (FD.pos === '-' ? ' selected' : '') + '>Qualquer posição</option>' : '') +
    ordemPos.map((p) => '<option value="' + p + '"' + (FD.pos === p ? ' selected' : '') + '>' + esc(rotulo('pos', p)) + '</option>').join('') + '</select>' +
    '<select id="dobj" aria-label="Objetivo"><option value="">Todos os objetivos</option>' + (semObj ? '<option value="-"' + (FD.obj === '-' ? ' selected' : '') + '>Sem objetivo</option>' : '') +
    Object.keys(todos('tipo')).filter((k) => objs.has(k)).map((k) => '<option value="' + k + '"' + (FD.obj === k ? ' selected' : '') + '>' + esc(rotulo('tipo', k)) + '</option>').join('') + '</select>' +
    (tecs.size ? '<select id="dtec" aria-label="Finalização"><option value="">Todas as finalizações</option>' + Object.keys(todos('tec')).filter((k) => tecs.has(k)).map((k) => '<option value="' + k + '"' + (FD.tec === k ? ' selected' : '') + '>' + esc(rotulo('tec', k)) + '</option>').join('') + '</select>' : '') + '</div>';
  // barra de busca (pedido do Carlos, 01/12): procura no texto, situação, por quê, posição, finalização, conceito, professor, aula ligada e categorias
  h += '<div class="dbusca"><input type="search" id="dq" class="campo" placeholder="Buscar nas dicas: armlock, montada, pegada na gola..." value="' + esc(FD.q) + '" autocomplete="off" aria-label="Buscar nas dicas"></div>';
  return h + '<div id="dres">' + resultadoDicas(ordemPos) + '</div>';
}
function textoDaDica(d) {
  const aulas = d.refs.map((r) => { const x = BYID.get(r.aula); return x ? x.t + ' ' + x.c : ''; });
  const cats = d.ttc.map((k) => (S.ttcats.find((c) => c.id === k) || {}).nome || '');
  return textoBusca([d.sit, d.faca, d.pq, d.prof, KINDL[d.k] || '', FASES[d.fase] || ''].concat(d.pos.map((k) => rotulo('pos', k)), d.tec.map((k) => rotulo('tec', k)), d.con.map((k) => rotulo('con', k)), d.tipo.map((k) => rotulo('tipo', k)), aulas, cats).join(' | '));
}
function passaBuscaDica(d) { const q = String(FD.q || '').trim(); return !q || achaTodas(textoDaDica(d), palavrasBusca(q)); }
function resultadoDicas(ordemPos) {
  let h = '';
  if (FD.vista === 'seq') return vSequencias();
  const lista = S.dicas.filter((d) => passaFiltroDica(d) && passaBuscaDica(d));
  const escondidas = S.dicas.length - lista.length, busca = String(FD.q || '').trim();
  if (busca) h += '<p class="note" style="margin:6px 0">' + (lista.length ? lista.length + (lista.length > 1 ? ' dicas encontradas' : ' dica encontrada') : 'Nenhuma dica') + ' com "' + esc(busca) + '".</p>';
  else if (escondidas) h += '<div class="alert" style="margin:8px 0"><span>' + escondidas + (escondidas > 1 ? ' dicas escondidas' : ' dica escondida') + ' pelo filtro' +
    (FD.so === 'sei' ? ' "✓ Sei fazer"' : '') + '.</span> <button class="btn quiet" id="dtodas">Mostrar todas</button></div>';
  if (!lista.length) return h + '<div class="empty">' + (busca ? 'Tente outra palavra' + (escondidas && S.dicas.filter(passaBuscaDica).length ? ', ou <button class="btn quiet" id="dtodas">tire os filtros</button>' : '') + '.' : S.dicas.length ? 'Nenhuma dica com esse filtro. Tente "Todas".' : 'Nenhuma dica ainda. Use "+ Nova dica" ou o botão "+ Dica" em qualquer aula.') + '</div>';
  if (FD.vista === 'colunas') return h + colunasDicas(lista, ordemPos);
  // agrupa: primeiro as que valem em qualquer posição, depois por posição
  const grupos = new Map([['-', []]]); ordemPos.forEach((p) => grupos.set(p, []));
  lista.forEach((d) => { const k = FD.pos && FD.pos !== '-' ? FD.pos : (d.pos[0] || '-'); grupos.get(k).push(d); });
  grupos.forEach((ds, k) => {
    if (!ds.length) return;
    ds.sort((a, b) => (a.criada < b.criada ? -1 : 1));
    h += '<h3 class="dgrupo">' + (k === '-' ? 'Sempre (qualquer posição)' : esc(rotulo('pos', k))) + '</h3>' + ds.map(itemDica).join('');
  });
  return h;
}
// "Lado a lado" (pedido do Carlos, 01/12): uma coluna por posição, cartões curtos que abrem com um toque.
// Uma dica com várias posições aparece em cada coluna. O que está aberto fica em DICA_ABERTA (sobrevive ao redesenho).
const DICA_ABERTA = new Set();
function colunasDicas(lista, ordemPos) {
  // colunas por posição (FD.col 'pos') ou por objetivo (FD.col 'obj' = o "tipo de objetivo" da dica)
  const porObj = FD.col === 'obj', campo = porObj ? 'tipo' : 'pos', escolhido = porObj ? FD.obj : FD.pos;
  const ordem = porObj ? Object.keys(todos('tipo')) : ordemPos;
  const cols = new Map(porObj ? [] : [['-', []]]); ordem.forEach((p) => cols.set(p, []));
  if (porObj) cols.set('-', []); // "Sem objetivo" fica por último
  lista.forEach((d) => (d[campo].length ? d[campo] : ['-']).forEach((p) => { if (!escolhido || escolhido === '-' || escolhido === p) { if (!cols.has(p)) cols.set(p, []); cols.get(p).push(d); } }));
  let h = '<div class="kanban dcols">';
  cols.forEach((ds, p) => {
    if (!ds.length) return;
    ds.sort((a, b) => (a.criada < b.criada ? 1 : a.criada > b.criada ? -1 : 0)); // mais novas em cima
    h += '<section class="kcol"><div class="khead"><h3>' + (p === '-' ? (porObj ? 'Sem objetivo' : 'Qualquer posição') : esc(rotulo(campo, p))) + ' <small class="note">' + ds.length + '</small></h3></div><div class="list">' +
      ds.map((d) => {
        const tr = d.refs.find((r) => r.ts != null);
        const meta = [d.k !== 'dica' ? KINDL[d.k] : '', d.fase ? FASES[d.fase] : ''].concat(porObj ? d.pos.map((k) => rotulo('pos', k)) : [], d.tec.map((k) => rotulo('tec', k)), tr ? '▶ ' + trechoTxt(tr) : '', d.sei ? '✓ Sei fazer' : '', d.orig === 'treino' ? 'Treino' : '').filter(Boolean);
        return '<details class="dmini" data-dab="' + esc(d.id) + '"' + (DICA_ABERTA.has(d.id) ? ' open' : '') + '><summary><b>' + esc(curto(d)) + '</b>' +
          (d.sit && d.sit !== curto(d) ? '<span class="note">' + esc(d.sit) + '</span>' : '') + (meta.length ? '<span class="dmeta">' + meta.map(esc).join(' · ') + '</span>' : '') + '</summary>' + itemDica(d) + '</details>';
      }).join('') + '</div></section>';
  });
  return h + '</div>';
}
document.getElementById('main').addEventListener('toggle', (e) => { const d = e.target; if (d.classList && d.classList.contains('dmini')) { if (d.open) DICA_ABERTA.add(d.dataset.dab); else DICA_ABERTA.delete(d.dataset.dab); } }, true);
// Sequências: cada dica que não vem de nenhuma outra abre uma árvore com os próximos passos
function vSequencias() {
  const temEntrada = new Set(); S.dicas.forEach((d) => d.liga.forEach((l) => temEntrada.add(l.id)));
  const ligadas = S.dicas.filter((d) => d.liga.length || temEntrada.has(d.id));
  if (!ligadas.length) return '<div class="empty">Nenhuma sequência ainda. Em uma dica, toque em "+ Próximo passo" para criar o passo seguinte já ligado, ou use "Daqui vai para" ao editar.</div>';
  const dentro = (d) => (!FD.pos || (FD.pos === '-' ? !d.pos.length : d.pos.indexOf(FD.pos) >= 0)) && (!FD.tec || d.tec.indexOf(FD.tec) >= 0) && (!FD.k || (FD.k === 'drill' ? ehDrill(d.k) : d.k === FD.k)) && (!FD.obj || (FD.obj === '-' ? !d.tipo.length : d.tipo.indexOf(FD.obj) >= 0)) && passaBuscaDica(d);
  const vistos = new Set();
  function no(d, se, cam) {
    const ciclo = cam.has(d.id); vistos.add(d.id);
    let h = '<li>' + (se ? '<span class="gat">se ' + esc(se) + '</span>' : '') +
      '<button class="no" data-vai="' + esc(d.id) + '">' + (d.k !== 'dica' ? '<span class="tag kind">' + KINDL[d.k] + '</span> ' : '') + esc(curto(d)) +
      (d.pos.length ? ' <small>' + esc(onde(d)) + '</small>' : '') + (d.refs.length ? ' <small>▶ ' + (d.refs.length > 1 ? d.refs.length + ' vídeos' : trechoTxt(d.refs[0]) || 'vídeo') + '</small>' : '') + '</button>';
    if (ciclo) return h + ' <span class="note">(volta ao início)</span></li>';
    const filhos = d.liga.map((l) => ({ o: dicaPorId(l.id), se: l.se })).filter((r) => r.o);
    if (filhos.length) { const c2 = new Set(cam); c2.add(d.id); h += '<ul>' + filhos.map((r) => no(r.o, r.se, c2)).join('') + '</ul>'; }
    return h + '</li>';
  }
  const raizes = ligadas.filter((d) => !temEntrada.has(d.id));
  let h = '';
  const desenhar = (r) => { if (dentro(r) || filhoDentro(r, new Set())) h += '<ul class="arv">' + no(r, '', new Set()) + '</ul>'; };
  function filhoDentro(d, cam) { if (cam.has(d.id)) return false; cam.add(d.id); return d.liga.some((l) => { const o = dicaPorId(l.id); return o && (dentro(o) || filhoDentro(o, cam)); }); }
  raizes.forEach(desenhar);
  ligadas.forEach((d) => { if (!vistos.has(d.id) && !raizes.length) desenhar(d); }); // só ciclos, sem começo
  ligadas.forEach((d) => { if (!vistos.has(d.id) && temEntrada.has(d.id) && !S.dicas.some((o) => vistos.has(o.id) && o.liga.some((l) => l.id === d.id))) desenhar(d); });
  return h || '<div class="empty">Nenhuma sequência com esse filtro.</div>';
}
function vRevisao() {
  if (REV.fim) return '<div class="rev"><p class="rsit">Revisão feita</p><p class="note">' + REV.feitas + (REV.feitas === 1 ? ' dica revisada.' : ' dicas revisadas.') + ' Agora leve para o treino.</p><button class="btn primary" data-rv="parar">Voltar às dicas</button></div>';
  const d = dicaPorId(REV.fila[0]);
  if (!d) { REV.fila.shift(); if (!REV.fila.length) REV.fim = true; return vRevisao(); }
  let h = '<div class="rev"><p class="note">' + (REV.fila.length === 1 ? 'Última' : 'Faltam ' + REV.fila.length) + ' · ' + dominio(d) + (d.k !== 'dica' ? ' · ' + KINDL[d.k] : '') + '</p>' +
    '<div class="label">Situação</div><p class="rsit">' + esc(d.sit || onde(d)) + '</p>' + (d.sit && d.pos.length ? '<p class="note">' + esc(onde(d)) + '</p>' : '');
  if (REV.mostrar) {
    h += '<div class="label">O que fazer</div><p class="rfaca">' + esc(d.faca) + '</p>' + (d.pq ? '<p class="note">Por quê: ' + esc(d.pq) + '</p>' : '') + imagens(d, true) +
      '<div class="row" style="margin-top:14px;gap:8px"><button class="btn primary" data-rv="sim">Lembrei</button><button class="btn" data-rv="nao">Não lembrei</button><button class="btn quiet" data-rv="parar">Parar</button></div>';
  } else {
    h += '<p class="note" style="margin-top:10px">O que você faz aqui? Responda de cabeça antes de abrir.</p><div class="row" style="margin-top:8px;gap:8px"><button class="btn primary" data-rv="ver">Mostrar o que fazer</button><button class="btn quiet" data-rv="parar">Parar</button></div>';
  }
  return h + '</div>';
}
function responderRevisao(lembrou) {
  const d = dicaPorId(REV.fila[0]); if (!d) return;
  if (lembrou) { d.prox = addDias(INTERVALO[d.cx]); d.cx = Math.min(5, d.cx + 1); REV.fila.shift(); REV.feitas++; }
  else { d.cx = 0; d.prox = hoje(); REV.fila.push(REV.fila.shift()); }
  REV.mostrar = false;
  if (!REV.fila.length) REV.fim = true;
  salvar();
}
function caixaDicasFoco() {
  if (F.pos === 'todas') return '';
  const ds = S.dicas.filter((d) => d.pos.indexOf(F.pos) >= 0);
  if (!ds.length) return '';
  const st = ds.slice().sort((a, b) => (a.criada < b.criada ? 1 : -1)).slice(0, 5); // as 5 mais recentes desta posição
  return '<div class="dfoco"><div class="label">Dicas · ' + POSL[F.pos] + '</div>' +
    '<ul>' + st.map((d) => '<li>' + (d.k !== 'dica' ? '<span class="note">' + KINDL[d.k] + ' · </span>' : '') + (d.sit ? '<span class="note">' + esc(d.sit) + ':</span> ' : '') + '<b>' + esc(curto(d)) + '</b></li>').join('') + '</ul>' +
    '<button class="btn quiet" data-dicaspos="' + F.pos + '">Ver as ' + ds.length + (ds.length === 1 ? ' dica' : ' dicas') + ' desta posição</button></div>';
}
function irParaDica(id) {
  Object.assign(FD, { so: 'todas', pos: '', obj: '', k: '', tec: '', vista: 'lista' }); REV = null;
  if (location.hash !== '#dicas') location.hash = '#dicas'; else render();
  setTimeout(() => {
    const el = document.getElementById('dica-' + id); if (!el) return;
    el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600);
  }, 30);
}

// Janela de nova dica / editar dica
let DI = null;
function abrirDica(id, aulaId, deId, treino) {
  const d = id && dicaPorId(id);
  if (d) DI = JSON.parse(JSON.stringify(d));
  else {
    const x = aulaId && BYID.get(aulaId), de = deId && dicaPorId(deId);
    const drill = x && x.tipo.find(ehDrill);
    DI = {
      id: '', k: drill || (de || treino ? 'tecnica' : 'dica'), sit: '', faca: '', pq: '',
      pos: x ? x.pos.filter((p) => p !== 'geral') : de ? de.pos.slice() : (FD.pos && FD.pos !== '-' ? [FD.pos] : []),
      fase: x && x.fs.length === 1 ? x.fs[0] : '', con: x ? x.con.slice() : [], tec: x && x.tec ? x.tec.filter((k) => TECL[k]) : [], tipo: x ? x.tipo.slice() : [],
      orig: treino || (de && de.orig === 'treino') ? 'treino' : '', data: treino ? hoje() : de && de.orig === 'treino' ? de.data : '', prof: de ? de.prof : treino ? ultimoProf() : '', sei: false,
      star: false, refs: x ? [{ aula: x.id, ts: x.ini != null ? x.ini : null, fim: null }] : [], img: [], yt: [], liga: [], de: de ? de.id : '', deSe: '', tt: '', ttc: [],
    };
  }
  DI.novas = []; DI.remover = []; DI.busca = '';
  desenharDica();
  document.getElementById('modal').hidden = false;
  document.getElementById('dfaca').focus();
}
function desenharDica() {
  const chips = (campo, rot, ks) => '<div class="chips">' + (ks || Object.keys(rot)).map((k) => '<button class="chip" data-dk="' + campo + ':' + k + '" aria-pressed="' + (DI[campo].indexOf(k) >= 0) + '">' + esc(rot[k]) + '</button>').join('') + '</div>';
  const NOVO = { pos: ['Outra posição', 'Ex.: Guarda minhoca'], tec: ['Outra finalização', 'Ex.: Ezequiel'], con: ['Outro conceito', 'Ex.: Pressão no quadril'], tipo: ['Outro objetivo', 'Ex.: Pegadas'] };
  const meus = (g) => { const ks = Object.keys(S.custom[g]); return ks.length ? chips(g, S.custom[g], ks).replace('class="chips"', 'class="chips meus" aria-label="Digitados por você"') : ''; };
  const novo = (g) => '<div class="novo"><input class="campo" id="nv-' + g + '" maxlength="60" placeholder="' + NOVO[g][1] + '" aria-label="' + NOVO[g][0] + '"><button class="btn" data-novo="' + g + '">+ ' + NOVO[g][0] + '</button></div>';
  const de = DI.de && dicaPorId(DI.de);
  const ordemPos = GRUPOS.reduce((a, g) => a.concat(g[1]), []);
  const outras = S.dicas.filter((o) => o.id !== DI.id && !DI.liga.some((l) => l.id === o.id))
    .sort((a, b) => ((b.pos.some((p) => DI.pos.indexOf(p) >= 0)) - (a.pos.some((p) => DI.pos.indexOf(p) >= 0))) || a.faca.localeCompare(b.faca));
  let imgs = '';
  if (ASSETS) {
    imgs = '<div class="dimgs ed">' + DI.img.map((id, i) => '<span class="im"><img src="/_blob/' + esc(id) + '" alt="Imagem ' + (i + 1) + '"><button data-irm="' + i + '" aria-label="Tirar imagem ' + (i + 1) + '">×</button></span>').join('') +
      (DI.img.length < 6 ? '<label class="btn addimg">+ Imagem<input type="file" id="dimg" accept="image/*" multiple hidden></label>' : '') + '</div><p class="note" id="dimgmsg"></p>';
  } else imgs = '<p class="note">' + (DI.img.length ? DI.img.length + ' imagem(ns) salva(s). ' : '') + (LOCAL ? 'Para pôr imagens, use o app publicado (no navegador ou no celular).' : 'Imagens só podem ser adicionadas por quem edita o app.') + '</p>';
  document.getElementById('sheet').innerHTML =
    '<h2 id="edtitle">' + (DI.id ? 'Editar' : DI.orig === 'treino' ? 'O que aprendi no treino' : 'Nova dica') + '</h2>' +
    '<label class="opt" style="margin-top:8px"><input type="checkbox" id="dtreino"' + (DI.orig === 'treino' ? ' checked' : '') + '> Ensinado no treino (aula prática)</label>' +
    (DI.orig === 'treino' ? '<div class="row" style="gap:8px;margin-top:6px"><label class="opt">Data <input type="date" class="campo" id="ddata" style="width:auto" value="' + esc(DI.data) + '"></label>' +
      '<label class="opt" style="flex:1">Professor <input class="campo" id="dprof" list="profs" maxlength="60" placeholder="opcional" value="' + esc(DI.prof) + '"></label>' +
      '<datalist id="profs">' + [...new Set(S.dicas.map((o) => o.prof).filter(Boolean))].map((n) => '<option value="' + esc(n) + '">').join('') + '</datalist></div>' : '') +
    (de ? '<div class="box" style="margin:8px 0"><span class="note">Próximo passo depois de:</span> <b>' + esc(curto(de)) + '</b>' +
      '<div class="label"><label for="ddese">Quando? (gatilho)</label></div><input class="campo" id="ddese" maxlength="200" placeholder="Ex.: ele defende puxando o braço" value="' + esc(DI.deSe) + '"></div>' : '') +
    '<div class="label">O que é</div><div class="chips">' + Object.keys(KINDL).map((k) => '<button class="chip" data-dkind="' + k + '" aria-pressed="' + (DI.k === k) + '">' + KINDL[k] + '</button>').join('') + '</div>' +
    '<div class="label">Tipo de objetivo</div>' + chips('tipo', TIPOL) + meus('tipo') + novo('tipo') +
    '<div class="label"><label for="dsit">Situação (quando?)</label></div><input class="campo" id="dsit" maxlength="300" placeholder="Ex.: Dentro da guarda fechada, eu por cima" value="' + esc(DI.sit) + '">' +
    '<div class="label"><label for="dfaca">' + (DI.k === 'dica' ? 'O que fazer' : ehDrill(DI.k) ? 'Como é o drill' : 'Como é a técnica') + '</label></div><textarea class="campo" id="dfaca" maxlength="2000" rows="' + Math.min(14, Math.max(2, String(DI.faca || '').split('\n').length + 1)) + '" placeholder="Ex.: Cabeça e coluna eretas, quadril para a frente">' + esc(DI.faca) + '</textarea>' +
    '<div class="label"><label for="dpq">Por quê (opcional)</label></div><input class="campo" id="dpq" maxlength="300" placeholder="Ex.: Com a postura quebrada ele controla e ataca" value="' + esc(DI.pq) + '">' +
    // links do YouTube (pedido do Carlos, 02/12): logo abaixo do texto, em destaque; colar o link já adiciona
    '<div class="ytbox"><div class="label" style="margin-top:0">▶ Links do YouTube <small>' + (DI.yt.length ? DI.yt.length + ' de ' + YTMAX : 'até ' + YTMAX) + '</small></div>' +
    (DI.yt.length ? '<ul class="refed yted">' + DI.yt.map((y, i) => '<li><div class="rt ref"><a class="ytmini" href="' + esc(urlYoutube(y)) + '" target="_blank" rel="noopener" title="Abrir no YouTube"><img src="https://i.ytimg.com/vi/' + esc(y.v) + '/mqdefault.jpg" alt="" loading="lazy"><span class="play" aria-hidden="true">▶</span></a>' +
      '<div><a href="' + esc(urlYoutube(y)) + '" target="_blank" rel="noopener">youtu.be/' + esc(y.v) + '</a>' +
      '<div class="row" style="gap:8px;margin-top:4px"><label class="opt">a partir de <input class="campo tm" data-ytt="' + i + '" inputmode="numeric" placeholder="1:20" value="' + esc(y.tTxt !== undefined ? y.tTxt : y.t ? tempo(y.t) : '') + '"></label>' +
      '<button class="btn quiet" data-ytrm="' + i + '">Tirar</button></div></div></div></li>').join('') + '</ul>' : '') +
    (DI.yt.length < YTMAX ? '<div class="novo"><textarea class="campo" id="ytin" rows="1" inputmode="url" placeholder="Cole aqui o link do YouTube" aria-label="Links do YouTube">' + esc(DI.ytTxt || '') + '</textarea><button class="btn" id="ytadd">+ Adicionar</button></div>' : '<p class="note">Limite de ' + YTMAX + ' links do YouTube. Tire um para pôr outro.</p>') +
    '<p class="note" id="ytmsg" role="status"></p></div>' +
    '<div class="label">Aulas do app: trechos (minutos:segundos)</div>' +
    (DI.refs.length ? '<ul class="refed">' + DI.refs.map((r, i) => {
      const v = BYID.get(r.aula), tv = (c, t) => esc(r[t] !== undefined ? r[t] : r[c] != null ? tempo(r[c]) : '');
      const pv = v ? previa(refAtual(r), v, 'ed|' + i) : { botao: '', video: '' };
      return '<li><div class="rt ref">' + pv.botao + '<div><b>' + esc(v ? v.t : 'Aula não encontrada') + '</b> <span class="note">' + esc(v ? v.c + (dur(v) ? ' · ' + dur(v) : '') : '') + '</span></div></div>' + pv.video +
        '<div class="row" style="gap:8px"><label class="opt">de <input class="campo tm" data-rts="' + i + '" inputmode="numeric" placeholder="3:10" value="' + tv('ts', 'tsTxt') + '"></label>' +
        '<label class="opt">até <input class="campo tm" data-rfim="' + i + '" inputmode="numeric" placeholder="4:20" value="' + tv('fim', 'fimTxt') + '"></label>' +
        '<button class="btn quiet" data-rrm="' + i + '">Tirar</button></div></li>';
    }).join('') + '</ul>' : '') +
    '<input type="search" class="campo" id="rq" placeholder="Buscar aula para ligar (título, curso ou professor)" value="' + esc(DI.busca) + '" autocomplete="off" aria-label="Buscar aula para ligar">' +
    '<div id="rres">' + resultadosAula() + '</div>' +
    '<label class="opt" style="margin-top:12px;display:flex"><input type="checkbox" id="dsei"' + (DI.sei ? ' checked' : '') + '> ✓ Já sei fazer</label>' +
    '<label class="opt" style="margin-top:6px;display:flex"><input type="checkbox" id="dtt"' + (DI.tt ? ' checked' : '') + '> 🥋 Levar para "Testado no treino"</label>' +
    (DI.tt ? (S.ttcats.length ? '<div class="chips" aria-label="Categorias do Testado no treino">' + S.ttcats.map((c) => '<button class="chip" data-dttc="' + c.id + '" aria-pressed="' + (DI.ttc.indexOf(c.id) >= 0) + '">' + esc(c.nome) + '</button>').join('') + '</div>'
      : '<p class="note">Crie suas categorias na área Testado no treino (aba Treinos).</p>') : '') +
    '<div class="label">Imagens</div>' + imgs +
    '<div class="label">Posição (nenhuma = vale em qualquer posição)</div>' + chips('pos', POSL, ordemPos.filter((p) => POSL[p] && p !== 'geral')) + meus('pos') + novo('pos') +
    '<div class="label">Fase</div><div class="seg" role="group" aria-label="Fase">' + [['', 'Qualquer'], ['defesa', 'Defesa'], ['controle', 'Controle'], ['ataque', 'Ataque']].map(([k, t]) => '<button data-dfase="' + k + '" aria-pressed="' + (DI.fase === k) + '">' + t + '</button>').join('') + '</div>' +
    '<div class="label">Finalização</div>' + chips('tec', TECL) + meus('tec') + novo('tec') +
    '<div class="label">Conceito</div>' + chips('con', CONL) + meus('con') + novo('con') +
    '<div class="label">Daqui vai para (conexões)</div>' +
    (DI.liga.length ? '<ul class="ligaed">' + DI.liga.map((l, i) => { const o = dicaPorId(l.id); return o ? '<li><span>→ <b>' + esc(curto(o)) + '</b></span><input class="campo" data-lse="' + i + '" maxlength="200" placeholder="se ele... (opcional)" value="' + esc(l.se) + '"><button class="btn quiet" data-lrm="' + i + '" aria-label="Tirar conexão">×</button></li>' : ''; }).join('') + '</ul>' : '') +
    (outras.length ? '<div class="row" style="gap:8px"><select id="lsel" aria-label="Conectar com"><option value="">Escolha a dica seguinte…</option>' + outras.map((o) => '<option value="' + esc(o.id) + '"' + (DI.lselV === o.id ? ' selected' : '') + '>' + esc((o.k !== 'dica' ? KINDL[o.k] + ': ' : '') + curto(o)) + '</option>').join('') + '</select>' +
      '<input class="campo" id="lse" style="flex:1;min-width:160px" maxlength="200" placeholder="se ele... (opcional)" value="' + esc(DI.lseV || '') + '"><button class="btn" id="ladd">Conectar</button></div>'
      : '<p class="note">Crie outras dicas para poder ligar uma à outra. Ou salve esta e use "+ Próximo passo".</p>') +
    '<p class="note" id="dmsg" role="alert"></p>' +
    '<div class="row" style="margin-top:10px;gap:8px"><button class="btn primary" id="dsave">Salvar</button><button class="btn" id="dcancel">Cancelar</button>' +
    (DI.id ? '<button class="btn danger" id="ddel">Apagar</button>' : '') + '</div>';
}
function lerCamposDica() {
  const v = (id) => { const el = document.getElementById(id); return el ? el.value : undefined; };
  DI.sit = v('dsit').trim(); DI.faca = v('dfaca').trim(); DI.pq = v('dpq').trim();
  DI.star = false;
  DI.sei = document.getElementById('dsei').checked;
  const tt = document.getElementById('dtt'); if (tt) DI.tt = tt.checked ? (DI.tt || hoje()) : '';
  DI.orig = document.getElementById('dtreino').checked ? 'treino' : '';
  if (v('ddata') !== undefined) DI.data = v('ddata'); if (v('dprof') !== undefined) DI.prof = v('dprof').trim();
  if (DI.orig === 'treino' && !DI.data) DI.data = hoje();
  document.querySelectorAll('[data-rts]').forEach((el) => { const r = DI.refs[+el.dataset.rts]; if (r) r.tsTxt = el.value; });
  document.querySelectorAll('[data-rfim]').forEach((el) => { const r = DI.refs[+el.dataset.rfim]; if (r) r.fimTxt = el.value; });
  if (v('rq') !== undefined) DI.busca = v('rq');
  document.querySelectorAll('[data-ytt]').forEach((el) => { const y = DI.yt[+el.dataset.ytt]; if (y) y.tTxt = el.value; });
  DI.ytTxt = v('ytin');
  if (v('ddese') !== undefined) DI.deSe = v('ddese').trim();
  document.querySelectorAll('[data-lse]').forEach((el) => { const l = DI.liga[+el.dataset.lse]; if (l) l.se = el.value.trim(); });
  DI.lselV = v('lsel'); DI.lseV = v('lse');
}
let confirmaApagar = 0;
function apagarAssets(ids) { if (ASSETS && ids.length) ids.forEach((id) => { ASSETS.delete(id).catch(() => {}); }); }
async function reduzirImagem(file) {
  // fotos do celular são grandes: guarda em JPEG com no máximo 1600 px
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
    return b && b.size < file.size ? b : file;
  } catch (e) { return file; }
}
async function enviarImagens(files) {
  const msg = document.getElementById('dimgmsg');
  lerCamposDica();
  for (const f of files) {
    if (DI.img.length >= 6) break;
    if (msg) msg.textContent = 'Enviando imagem...';
    try {
      const r = await ASSETS.upload(await reduzirImagem(f));
      DI.img.push(r.id); DI.novas.push(r.id);
    } catch (e) {
      const m = e && e.code === 'unsupported_type' ? 'Esse formato de imagem não é aceito. Use JPG ou PNG.' : e && e.code === 'too_large' ? 'Imagem grande demais.' : 'Não consegui enviar a imagem.';
      redesenharDica(); const el = document.getElementById('dimgmsg'); if (el) el.textContent = m; return;
    }
  }
  redesenharDica();
}
function cliqueDica(e) {
  const t = e.target, b = t.closest('.chip');
  if (b && b.dataset.dkind) { lerCamposDica(); DI.k = b.dataset.dkind; return redesenharDica(); }
  if (b && b.dataset.dk) { lerCamposDica(); const [k, v] = b.dataset.dk.split(':'); const arr = DI[k], i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); return redesenharDica(); }
  const pvb = t.closest('[data-prev]');
  if (pvb) { lerCamposDica(); const k = pvb.dataset.prev; if (PREV.has(k)) PREV.delete(k); else PREV.add(k); return redesenharDica(); }
  if (t.id === 'dtt') { lerCamposDica(); return redesenharDica(); }
  if (b && b.dataset.dttc) { lerCamposDica(); const i = DI.ttc.indexOf(b.dataset.dttc); if (i >= 0) DI.ttc.splice(i, 1); else DI.ttc.push(b.dataset.dttc); return redesenharDica(); }
  if (t.id === 'dtreino') { lerCamposDica(); if (DI.orig === 'treino' && !DI.prof) DI.prof = ultimoProf(); return redesenharDica(); }
  if (t.id === 'ytadd') return adicionarYoutube();
  const yr = t.closest('[data-ytrm]');
  if (yr) { lerCamposDica(); DI.yt.splice(+yr.dataset.ytrm, 1); return redesenharDica(); }
  const nb = t.closest('[data-novo]');
  if (nb) return adicionarOpcao(nb.dataset.novo);
  const sf = t.closest('[data-dfase]');
  if (sf) { lerCamposDica(); DI.fase = sf.dataset.dfase; return redesenharDica(); }
  const rm = t.closest('[data-irm]');
  if (rm) { lerCamposDica(); const id = DI.img.splice(+rm.dataset.irm, 1)[0]; const n = DI.novas.indexOf(id); if (n >= 0) { DI.novas.splice(n, 1); apagarAssets([id]); } else DI.remover.push(id); return redesenharDica(); }
  const ra = t.closest('[data-radd]');
  if (ra) { lerCamposDica(); if (DI.refs.length >= 10) { document.getElementById('dmsg').textContent = 'No máximo 10 vídeos por dica.'; return; } const x = BYID.get(ra.dataset.radd); DI.refs.push({ aula: ra.dataset.radd, ts: x && x.ini != null ? x.ini : null, fim: null }); DI.busca = ''; return redesenharDica(); }
  const rr = t.closest('[data-rrm]');
  if (rr) { lerCamposDica(); DI.refs.splice(+rr.dataset.rrm, 1); [...PREV].forEach((k) => { if (k.indexOf('ed|') === 0) PREV.delete(k); }); return redesenharDica(); }
  const lr = t.closest('[data-lrm]');
  if (lr) { lerCamposDica(); DI.liga.splice(+lr.dataset.lrm, 1); return redesenharDica(); }
  if (t.id === 'ladd') {
    lerCamposDica();
    if (!DI.lselV) { document.getElementById('dmsg').textContent = 'Escolha a dica seguinte na lista.'; return; }
    DI.liga.push({ id: DI.lselV, se: (DI.lseV || '').trim() }); DI.lselV = ''; DI.lseV = '';
    return redesenharDica();
  }
  if (t.id === 'dcancel') { apagarAssets(DI.novas); return fecharDica(); }
  if (t.id === 'ddel') {
    if (Date.now() - confirmaApagar > 4000) { confirmaApagar = Date.now(); t.textContent = 'Toque de novo para apagar'; return; }
    const id = DI.id;
    S.dicas = S.dicas.filter((x) => x.id !== id);
    S.dicas.forEach((o) => { o.liga = o.liga.filter((l) => l.id !== id); });
    apagarAssets(DI.img.concat(DI.remover)); salvar(); toast('Dica apagada'); return fecharDica();
  }
  if (t.id === 'dsave') {
    lerCamposDica();
    const msg0 = document.getElementById('dmsg');
    // erro ao salvar: aparece em destaque (aviso flutuante + mensagem rolada para a vista), não só em letra pequena
    const msg = { set textContent(m) { msg0.textContent = m; msg0.classList.add('erro'); toast('Não salvou: ' + m); msg0.scrollIntoView({ block: 'center', behavior: 'smooth' }); } };
    if (!DI.faca) { msg.textContent = 'Escreva ' + (DI.k === 'dica' ? 'o que fazer.' : 'como é.'); return document.getElementById('dfaca').focus(); }
    if ((DI.ytTxt || '').trim()) {
      const { ok, ruins } = lerVariosYoutube(DI.ytTxt);
      if (ruins.length) { msg.textContent = 'Há link do YouTube que não é válido no campo. Corrija ou apague antes de salvar.'; return; }
      const r = juntarYoutube(ok); DI.ytTxt = '';
      if (r.sobra) { redesenharDica(); const el = document.getElementById('dmsg'); if (el) el.textContent = avisoYoutube(r, []) + ' Confira e salve de novo.'; return; }
    }
    for (const y of DI.yt) {
      if (y.tTxt === undefined) continue;
      const a = parseTempo(y.tTxt);
      if (y.tTxt.trim() && a == null) { msg.textContent = 'Tempo do YouTube inválido. Use minutos:segundos, ex.: 1:20.'; return; }
      y.t = a;
    }
    for (const r of DI.refs) {
      if (r.tsTxt === undefined) continue;
      const a = parseTempo(r.tsTxt), z = parseTempo(r.fimTxt);
      const v = BYID.get(r.aula), nome = v ? ' (' + curtoTxt(v.t) + ')' : '';
      if ((r.tsTxt.trim() && a == null) || (String(r.fimTxt || '').trim() && z == null)) { msg.textContent = 'Não entendi o tempo do trecho' + nome + '. Escreva minutos:segundos, ex.: 1:10.'; return; }
      if (z != null && (a == null || z <= a)) { msg.textContent = 'O fim do trecho tem que ser depois do começo' + nome + '.'; return; }
      r.ts = a; r.fim = z;
    }
    const velha = DI.id && dicaPorId(DI.id);
    const nova = normDica(Object.assign({}, DI, {
      id: DI.id || 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      criada: DI.criada || hoje(), prox: DI.star && (!velha || !velha.star) ? hoje() : DI.prox,
    }));
    if (velha) S.dicas[S.dicas.indexOf(velha)] = nova; else S.dicas.push(nova);
    const de = DI.de && dicaPorId(DI.de);
    if (de && !de.liga.some((l) => l.id === nova.id)) de.liga.push({ id: nova.id, se: DI.deSe || '' });
    apagarAssets(DI.remover);
    // a aba Dicas guarda o filtro (ex.: só ★ Estrela): se a dica nova ficaria escondida por ele, volta para "Todas"
    if (!velha && !passaFiltroDica(nova)) { Object.assign(FD, { so: 'todas', pos: '', obj: '', k: '', tec: '' }); }
    salvar(); toast(velha ? 'Dica salva' : de ? 'Próximo passo ligado' : (nova.tt ? 'Salva em Dicas e em Testado no treino' : nova.orig === 'treino' ? 'Salva em Dicas e em Treinos' : 'Salva na aba Dicas') + (nova.refs.some((r) => r.ts != null) ? ' · trecho ' + trechoTxt(nova.refs.find((r) => r.ts != null)) : ''));
    const continuar = DI_PL && PL && !velha; // ao lado do vídeo: já abre outra em branco para seguir anotando
    fecharDica();
    if (continuar) { PL.a = null; PL.z = null; const m = document.getElementById('plmarca'); if (m) m.textContent = marcaTxt(); abrirDicaNoPlayer(); }
    return;
  }
}
function adicionarYoutube() {
  lerCamposDica();
  const aviso = (m) => { const el = document.getElementById('ytmsg') || document.getElementById('dmsg'); if (el) el.textContent = m; }; // aviso ao lado do campo, não lá embaixo
  const { ok, ruins } = lerVariosYoutube(DI.ytTxt);
  if (!ok.length) { aviso('Esse link não parece do YouTube. Copie o endereço do vídeo (youtube.com/watch?v=... ou youtu.be/...).'); const el = document.getElementById('ytin'); if (el) el.focus(); return; }
  const r = juntarYoutube(ok);
  DI.ytTxt = ruins.join('\n');
  redesenharDica();
  const m = avisoYoutube(r, ruins);
  aviso(m);
  if (!m) toast(r.add > 1 ? r.add + ' links do YouTube adicionados' : r.add ? 'Link do YouTube adicionado' : 'Esse link já estava na dica');
  const el = document.getElementById('ytin'); if (el) el.focus();
}
// colar um link no campo do YouTube já adiciona (sem precisar apertar o botão)
document.getElementById('sheet').addEventListener('paste', (e) => { if (DI && e.target.id === 'ytin') setTimeout(adicionarYoutube, 0); });
function adicionarOpcao(g) {
  const el = document.getElementById('nv-' + g), nome = el ? el.value.trim().replace(/\s+/g, ' ') : '';
  if (!nome) { if (el) el.focus(); return; }
  lerCamposDica();
  const chave = semAcento(nome).replace(/[^a-z0-9]+/g, ' ').trim();
  // se já existe com esse nome (fixa ou digitada), só marca
  const todas = todos(g);
  let k = Object.keys(todas).find((x) => semAcento(todas[x]).replace(/[^a-z0-9]+/g, ' ').trim() === chave);
  if (!k) {
    k = 'u-' + (chave.replace(/ /g, '-').slice(0, 40) || 'item');
    while (S.custom[g][k]) k += '-2';
    S.custom[g][k] = nome.slice(0, 60); salvar();
  }
  if (DI[g].indexOf(k) < 0) DI[g].push(k);
  redesenharDica();
  const n = document.getElementById('nv-' + g); if (n) n.focus();
}
function redesenharDica() { const y = document.getElementById('sheet').scrollTop; desenharDica(); document.getElementById('sheet').scrollTop = y; }
function fecharDica() {
  if (DI_PL) devolverEditor(); // estava ao lado do vídeo: o vídeo continua aberto
  [...PREV].forEach((k) => { if (k.indexOf('ed|') === 0) PREV.delete(k); }); document.getElementById('modal').hidden = true; DI = null; confirmaApagar = 0; render(); }
document.getElementById('sheet').addEventListener('input', (e) => {
  if (DI && e.target.id === 'rq') { DI.busca = e.target.value; document.getElementById('rres').innerHTML = resultadosAula(); }
});
document.getElementById('sheet').addEventListener('keydown', (e) => {
  if (DI && e.target.id === 'ytin' && e.key === 'Enter') { e.preventDefault(); return adicionarYoutube(); }
  if (DI && e.target.id && e.target.id.indexOf('nv-') === 0 && e.key === 'Enter') { e.preventDefault(); return adicionarOpcao(e.target.id.slice(3)); }
  if (DI && e.target.id === 'rq' && e.key === 'Enter') { e.preventDefault(); const b = document.querySelector('#rres [data-radd]'); if (b) b.click(); }
});
document.getElementById('sheet').addEventListener('change', (e) => {
  if (DI && e.target.id === 'dimg' && ASSETS && e.target.files.length) enviarImagens(Array.from(e.target.files));
  // tempo do trecho: ao sair do campo, mostra como o app entendeu (ex.: "1 min e 10" vira 1:10; "1:70" vira 2:10)
  if (DI && e.target.matches('[data-rts],[data-rfim],[data-ytt]')) {
    const el = e.target, n = parseTempo(el.value);
    el.classList.toggle('ruim', !!el.value.trim() && n == null);
    if (n != null) el.value = tempo(n);
  }
});

// ---------------- Currículo da faixa branca ----------------
let CUR_AULAS = null, CUR_OUTRAS = null; // id do item -> aulas do currículo (ordem da pasta) / de outros cursos (ordem de estudo)
function aulasDoCurriculo() {
  if (CUR_AULAS || typeof CURRICULO === 'undefined') return CUR_AULAS || new Map();
  CUR_AULAS = new Map();
  const cursos = new Map();
  L.forEach((x) => { const k = Object.keys(CURSOS_CURRICULO).find((c) => CURSOS_CURRICULO[c].test(semAcento(x.c))); if (k) cursos.set(x.id, k); });
  CURRICULO.areas.forEach((a) => a.itens.forEach((it) => {
    const xs = L.filter((x) => { const c = cursos.get(x.id); return c && it.m.some(([cc, mo, t]) => cc === c && (!mo || mo.test(semAcento(x.m))) && t.test(semAcento(x.t))); });
    CUR_AULAS.set(it.id, xs.sort(ordemDaPasta));
  }));
  // aulas de outros cursos que caem no item (regras em curriculo.js)
  CUR_OUTRAS = new Map();
  const extras = typeof CURRICULO_EXTRAS === 'undefined' ? {} : CURRICULO_EXTRAS;
  const bate = (x, r) => (!r.pos || r.pos.some((p) => x.pos.indexOf(p) >= 0)) &&
    (!r.tipo || r.tipo.some((t) => x.tipo.some((y) => y === t || (t === 'drill' && y.indexOf('drill') === 0)))) &&
    (!r.tec || r.tec.some((k) => x.tec.indexOf(k) >= 0)) && (!r.t || r.t.test(semAcento(x.t + ' ' + x.m)));
  CURRICULO.areas.forEach((a) => a.itens.forEach((it) => {
    const r = extras[it.id];
    CUR_OUTRAS.set(it.id, r ? ordenar(L.filter((x) => !cursos.has(x.id) && bate(x, r))) : []);
  }));
  return CUR_AULAS;
}
function outrasDoCurriculo(id) { aulasDoCurriculo(); return (CUR_OUTRAS && CUR_OUTRAS.get(id)) || []; }
const CUR_LIM = {};
let curFiltro = lsGet('curFiltro', 'todos');
const CUR_ABERTO = new Set();
function linhaAulaCur(x) {
  const visto = S.prog[x.id], naFila = S.queue.indexOf(x.id) >= 0;
  const tit = LOCAL ? '<a class="tlink" href="#" data-a="ver">' + esc(x.t) + '</a>' : PC ? '<a class="tlink" href="' + urlNoPC(x.id) + '" target="_blank" rel="noopener">' + esc(x.t) + '</a>' : esc(x.t);
  return '<article class="card crow' + (visto ? ' done' : '') + '" data-id="' + esc(x.id) + '">' + miniatura(x, visto) +
    '<div class="body"><h3>' + tit + '</h3><p class="src">' + esc(x.c) + (dur(x) ? ' · ' + dur(x) : '') + '</p><div class="tags">' + botaoFav(x.id) + '</div></div>' +
    '<div class="acts"><button class="ck" data-a="ck" aria-pressed="' + !!visto + '">' + (visto ? '✓ Vista' : 'Assisti') + '</button>' +
    '<button class="q" data-a="q" aria-pressed="' + naFila + '">' + (naFila ? 'Na semana' : '+ Semana') + '</button></div></article>';
}
// Finalizações em todas as posições: as aulas de outros cursos aparecem agrupadas pela posição
function porPosicaoCur(os) {
  const g = new Map();
  os.forEach((x) => { const p = x.pos[0] || 'geral'; if (!g.has(p)) g.set(p, []); g.get(p).push(x); });
  return Object.keys(POSL).filter((p) => g.has(p)).map((p) => '<div class="csub">' + esc(POSL[p]) + ' <small>' + g.get(p).length + '</small></div><div class="list clist">' + g.get(p).map(linhaAulaCur).join('') + '</div>').join('');
}
function vCurriculo() {
  if (typeof CURRICULO === 'undefined') return '<div class="empty">Currículo não carregado.</div>';
  const mapa = aulasDoCurriculo(), todos = CURRICULO.areas.reduce((n, a) => n + a.itens.length, 0);
  const nSei = Object.keys(S.curr).filter((k) => S.curr[k] === 's').length, nApr = Object.keys(S.curr).filter((k) => S.curr[k] === 'a').length;
  const pS = Math.round(100 * nSei / todos), pA = Math.round(100 * nApr / todos);
  let h = '<h2 class="h">' + esc(CURRICULO.titulo) + '</h2><p class="note">O que um faixa branca precisa aprender, tirado dos cursos Faixa Branca (Marcelo Galdino e Marcus Salgado) e Os 5 Fundamentos. Marque cada item como <b>Aprendendo</b> ou <b>Sei fazer</b>.</p>';
  h += '<div class="cprog"><div class="cbar" role="img" aria-label="' + nSei + ' de ' + todos + ' sei fazer, ' + nApr + ' aprendendo"><i class="s" style="width:' + pS + '%"></i><i class="a" style="width:' + pA + '%"></i></div>' +
    '<div class="cleg"><span class="s"><b>' + nSei + '</b> sei fazer</span><span class="a"><b>' + nApr + '</b> aprendendo</span><span><b>' + (todos - nSei - nApr) + '</b> falta</span><span class="note">de ' + todos + ' itens</span></div></div>';
  h += '<div class="row" style="margin:12px 0 6px"><div class="seg" role="group" aria-label="Mostrar">' + [['todos', 'Todos'], ['falta', 'Falta aprender'], ['a', 'Aprendendo'], ['s', 'Sei fazer']].map(([k, t]) => '<button data-curf="' + k + '" aria-pressed="' + (curFiltro === k) + '">' + t + '</button>').join('') + '</div></div>';
  let mostrados = 0;
  CURRICULO.areas.forEach((a, ai) => {
    const its = a.itens.filter((it) => { const st = S.curr[it.id]; return curFiltro === 'todos' || (curFiltro === 'falta' ? !st : st === curFiltro); });
    if (!its.length) return;
    mostrados += its.length;
    const sei = a.itens.filter((it) => S.curr[it.id] === 's').length, apr = a.itens.filter((it) => S.curr[it.id] === 'a').length;
    const aulas = [...new Set(a.itens.flatMap((it) => (mapa.get(it.id) || []).map((x) => x.id)))];
    const faltam = aulas.filter((id) => !S.prog[id] && S.queue.indexOf(id) < 0).length;
    h += '<section class="carea"><header><h3><span class="kn">' + (ai + 1) + '</span>' + esc(a.nome) + '</h3>' +
      '<span class="note">' + sei + ' de ' + a.itens.length + ' sei fazer' + (apr ? ' · ' + apr + ' aprendendo' : '') + ' · ' + aulas.length + ' aulas</span>' +
      '<div class="cbar mini"><i class="s" style="width:' + Math.round(100 * sei / a.itens.length) + '%"></i><i class="a" style="width:' + Math.round(100 * apr / a.itens.length) + '%"></i></div>' +
      (faltam ? '<button class="btn quiet" data-curarea="' + a.id + '">+ Semana (' + faltam + ' aulas)</button>' : '') + '</header>';
    h += its.map((it) => {
      const st = S.curr[it.id] || '', xs = mapa.get(it.id) || [], os = outrasDoCurriculo(it.id), vistas = xs.concat(os).filter((x) => S.prog[x.id]).length, aberto = CUR_ABERTO.has(it.id), lim = CUR_LIM[it.id] || (a.porPosicao ? 1e9 : 6);
      return '<div class="citem ' + (st === 's' ? 'sei' : st === 'a' ? 'apr' : '') + '">' +
        '<div class="ctop"><div class="cnome"><b>' + esc(it.nome) + '</b><button class="lk note" data-curabre="' + it.id + '" aria-expanded="' + aberto + '">' + xs.length + (xs.length === 1 ? ' aula' : ' aulas') + (os.length ? ' + ' + os.length + ' de outros cursos' : '') + (vistas ? ' · ' + vistas + (vistas === 1 ? ' vista' : ' vistas') : '') + (aberto ? ' ▴' : ' ▾') + '</button></div>' +
        '<div class="seg cst" role="group" aria-label="Situação: ' + esc(it.nome) + '">' + [['', '—'], ['a', 'Aprendendo'], ['s', 'Sei fazer']].map(([k, t]) => '<button data-curst="' + it.id + '|' + k + '" aria-pressed="' + (st === k) + '">' + t + '</button>').join('') + '</div></div>' +
        (aberto ? '<div class="clabel">Do currículo <small>' + xs.length + '</small></div><div class="list clist">' + xs.map(linhaAulaCur).join('') + '</div>' +
          (os.length ? '<div class="clabel">Outros cursos, mesmo assunto <small>' + os.length + '</small> <button class="btn quiet" data-curoutsem="' + it.id + '">+ Semana (todas)</button></div>' +
            (a.porPosicao ? porPosicaoCur(os) : '<div class="list clist">' + os.slice(0, lim).map(linhaAulaCur).join('') + '</div>') +
            (os.length > lim ? '<button class="btn kmais" data-curmais="' + it.id + '">Mostrar mais ' + (os.length - lim) + '</button>' : '') : '') : '') + '</div>';
    }).join('') + '</section>';
  });
  if (!mostrados) h += '<div class="empty">Nenhum item nesse filtro.</div>';
  return h;
}

// ---------------- Conta (login no Supabase) ----------------
// Login com e-mail e senha no Supabase Auth e o perfil do aluno no schema "tatame" (projeto acompanhamento-treino).
// Fala direto com a API do Supabase (sem biblioteca). A chave abaixo é a pública ("publishable"): pode ficar no app.
// As regras do banco (RLS) garantem que cada um só lê e muda o próprio perfil.
const SB = { url: 'https://inelpfvzieoekqknjuuq.supabase.co', key: 'sb_publishable_Vzs4rGZYJbQB8ypbl8UaaQ_zedJjiKF' };
let SESSAO = lsGet('sessao', null); // { access_token, refresh_token, expires_at (s), user: { id, email } }
let PERFIL = lsGet('perfil', null); // { id, nome, faixa }
const CONTA = { erro: '', ok: '', ocupado: '', banco: '' }; // banco: '' | 'ok' | 'fechado' | 'erro'
function erroAmigavel(j, st) {
  const c = (j && (j.error_code || j.code || j.error)) || '', m = (j && (j.msg || j.message || j.error_description)) || '';
  if (c === 'invalid_credentials' || /invalid login/i.test(m)) return 'E-mail ou senha errados.';
  if (c === 'weak_password') return 'Senha fraca: use pelo menos 6 caracteres, misturando letras e números.';
  if (c === 'same_password') return 'A senha nova é igual à atual.';
  if (c === 'over_request_rate_limit' || st === 429) return 'Muitas tentativas seguidas. Espere um pouco e tente de novo.';
  if (c === 'PGRST106') return 'fechado';
  return m || ('O Supabase respondeu com erro ' + st + '.');
}
async function sbFetch(url, op) {
  let r;
  try { r = await fetch(url, op); } catch (e) { throw new Error('Sem conexão com o Supabase. Confira a internet.'); }
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = null; }
  if (!r.ok) { const e = new Error(erroAmigavel(j, r.status)); e.status = r.status; throw e; }
  return j;
}
function sbAuth(caminho, corpo, token, metodo) {
  return sbFetch(SB.url + '/auth/v1/' + caminho, { method: metodo || 'POST', headers: Object.assign({ apikey: SB.key, 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: corpo ? JSON.stringify(corpo) : undefined });
}
function guardarSessao(j) {
  SESSAO = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user: { id: j.user.id, email: j.user.email } };
  lsSet('sessao', SESSAO);
}
function esquecerSessao() { SESSAO = null; PERFIL = null; CONTA.banco = ''; lsSet('sessao', null); lsSet('perfil', null); }
let RENOVANDO = null;
async function tokenValido() {
  if (!SESSAO) return null;
  if (SESSAO.expires_at * 1000 - Date.now() > 60000) return SESSAO.access_token;
  if (!RENOVANDO) RENOVANDO = sbAuth('token?grant_type=refresh_token', { refresh_token: SESSAO.refresh_token })
    .then((j) => { guardarSessao(j); return SESSAO.access_token; })
    .catch((e) => { if (e.status === 400 || e.status === 401) { esquecerSessao(); desenharContab(); } throw e; })
    .finally(() => { RENOVANDO = null; });
  return RENOVANDO;
}
// tabelas do schema "tatame" pela API do Supabase
async function sbTabela(metodo, consulta, corpo, prefer) {
  const token = await tokenValido(); if (!token) throw new Error('Entre na sua conta de novo.');
  return sbFetch(SB.url + '/rest/v1/' + consulta, { method: metodo, headers: Object.assign({ apikey: SB.key, Authorization: 'Bearer ' + token, 'Accept-Profile': 'tatame', 'Content-Profile': 'tatame', 'Content-Type': 'application/json' }, prefer ? { Prefer: prefer } : {}), body: corpo ? JSON.stringify(corpo) : undefined });
}
async function carregarPerfil() {
  if (!SESSAO) return;
  try {
    const uid = SESSAO.user.id;
    let r = await sbTabela('GET', 'perfil?select=id,nome,faixa&id=eq.' + uid);
    if (!r.length) r = await sbTabela('POST', 'perfil', { id: uid, faixa: S.myf }, 'return=representation'); // 1º acesso: cria o perfil
    PERFIL = r[0]; lsSet('perfil', PERFIL); CONTA.banco = 'ok';
    if (PERFIL.faixa && FAIXAS[PERFIL.faixa] && PERFIL.faixa !== S.myf) { S.myf = PERFIL.faixa; myf.value = S.myf; salvar(); rebuild(); }
  } catch (e) { CONTA.banco = e.message === 'fechado' ? 'fechado' : 'erro'; if (CONTA.banco === 'erro') CONTA.erro = e.message; }
  desenharContab(); if (tab === 'conta') render();
}
async function salvarFaixaNaConta() { // "Minha faixa" no topo também vale para o perfil
  if (!SESSAO || CONTA.banco !== 'ok') return;
  try { const r = await sbTabela('PATCH', 'perfil?id=eq.' + SESSAO.user.id, { faixa: S.myf }, 'return=representation'); if (r[0]) { PERFIL = r[0]; lsSet('perfil', PERFIL); } } catch (e) { /* tenta de novo na próxima mudança */ }
}
function nomeConta() { return SESSAO ? ((PERFIL && PERFIL.nome) || SESSAO.user.email.split('@')[0]) : ''; }
function desenharContab() {
  const a = document.getElementById('contab'); if (!a) return;
  a.innerHTML = '<span class="ci" aria-hidden="true">👤</span><span class="ct">' + esc(SESSAO ? nomeConta() : 'Entrar') + '</span>';
  a.classList.toggle('on', !!SESSAO);
  a.setAttribute('aria-label', SESSAO ? 'Minha conta (' + nomeConta() + ')' : 'Entrar na conta');
  if (tab === 'conta' || tab === 'dados') a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  const pc = document.getElementById('pmconta'); if (pc) pc.textContent = SESSAO ? 'Minha conta' : 'Entrar';
  document.querySelectorAll('#pmenu a').forEach((l) => { if (l.dataset.pm === tab) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current'); });
}
// menu do perfil (Minha conta / Dados): abre no botão, fecha ao escolher, ao clicar fora ou com Esc
function menuPerfil(abrir) {
  const m = document.getElementById('pmenu'), b = document.getElementById('contab'); if (!m || !b) return;
  m.hidden = !abrir; b.setAttribute('aria-expanded', abrir);
  if (abrir) { const l = m.querySelector('a'); if (l) l.focus(); }
}
document.addEventListener('click', (e) => {
  const m = document.getElementById('pmenu'); if (!m) return;
  if (e.target.closest('#contab')) return menuPerfil(m.hidden);
  if (!m.hidden && (e.target.closest('#pmenu a') || !e.target.closest('#pmenu'))) menuPerfil(false);
});
document.addEventListener('keydown', (e) => { const m = document.getElementById('pmenu'); if (e.key === 'Escape' && m && !m.hidden) { menuPerfil(false); document.getElementById('contab').focus(); } });
function vConta() {
  const msg = (CONTA.erro ? '<p class="erro" role="alert">' + esc(CONTA.erro) + '</p>' : '') + (CONTA.ok ? '<p class="ok" role="status">' + esc(CONTA.ok) + '</p>' : '');
  let h = '<div class="conta">';
  if (!SESSAO) {
    h += '<h2 class="h">Entrar</h2><div class="box"><form data-cf="entrar">' +
      '<label for="cemail">E-mail</label><input class="campo" id="cemail" type="email" autocomplete="username" required>' +
      '<label for="csenha">Senha</label><input class="campo" id="csenha" type="password" autocomplete="current-password" required>' +
      '<button class="btn primary" type="submit"' + (CONTA.ocupado ? ' disabled' : '') + '>' + (CONTA.ocupado === 'entrar' ? 'Entrando...' : 'Entrar') + '</button>' + msg + '</form></div>' +
      '<p class="note">É a sua conta do Tatame no Supabase. Por enquanto as aulas vistas, dicas e treinos continuam salvos neste navegador; a sincronização com a conta vem no próximo passo.</p>';
    return h + '</div>';
  }
  h += '<h2 class="h">Minha conta</h2>';
  h += '<p class="note">Conectado como <b>' + esc(SESSAO.user.email) + '</b></p>';
  if (CONTA.banco === 'fechado') h += '<div class="aviso"><b>Falta liberar o banco do Tatame no Supabase.</b> O login funciona, mas o app ainda não consegue ler o seu perfil. No painel do Supabase:<ol>' +
    '<li>Abra o projeto <b>acompanhamento-treino</b>.</li><li>Vá em <b>Project Settings › Data API</b>.</li><li>Em <b>Exposed schemas</b>, acrescente <b>tatame</b> e salve.</li></ol>' +
    '<button class="btn" data-cf="tentar" style="margin-top:8px">Já liberei, tentar de novo</button></div>';
  else if (CONTA.banco === 'erro') h += '<div class="aviso">Não consegui ler o seu perfil agora. <button class="btn" data-cf="tentar">Tentar de novo</button></div>';
  else if (!CONTA.banco) h += '<p class="note">Lendo o seu perfil...</p>';
  const pode = CONTA.banco === 'ok', p = PERFIL || {};
  h += '<div class="box"><div class="label" style="margin-top:2px">Perfil</div><form data-cf="perfil">' +
    '<label for="cnome">Nome</label><input class="campo" id="cnome" maxlength="60" autocomplete="name" value="' + esc(p.nome || '') + '"' + (pode ? '' : ' disabled') + '>' +
    '<label for="cfaixa">Faixa</label><select class="campo" id="cfaixa"' + (pode ? '' : ' disabled') + '>' + Object.keys(FAIXAS).map((k) => '<option value="' + k + '"' + ((p.faixa || S.myf) === k ? ' selected' : '') + '>' + FAIXAS[k] + '</option>').join('') + '</select>' +
    '<button class="btn primary" type="submit"' + (pode && !CONTA.ocupado ? '' : ' disabled') + '>' + (CONTA.ocupado === 'perfil' ? 'Salvando...' : 'Salvar perfil') + '</button>' + (CONTA.ultimo === 'perfil' ? msg : '') + '</form></div>';
  h += '<div class="box"><div class="label" style="margin-top:2px">Trocar a senha</div><form data-cf="senha">' +
    '<input type="email" autocomplete="username" value="' + esc(SESSAO.user.email) + '" hidden>' +
    '<label for="csatual">Senha atual</label><input class="campo" id="csatual" type="password" autocomplete="current-password" required>' +
    '<label for="csnova">Senha nova</label><input class="campo" id="csnova" type="password" autocomplete="new-password" minlength="8" required>' +
    '<label for="csnova2">Repita a senha nova</label><input class="campo" id="csnova2" type="password" autocomplete="new-password" minlength="8" required>' +
    '<button class="btn primary" type="submit"' + (CONTA.ocupado ? ' disabled' : '') + '>' + (CONTA.ocupado === 'senha' ? 'Trocando...' : 'Trocar senha') + '</button>' + (CONTA.ultimo === 'senha' ? msg : '') + '</form></div>';
  h += '<button class="btn" data-cf="sair">Sair da conta</button>';
  if (CONTA.ultimo === 'sair' || !CONTA.ultimo) h += msg;
  return h + '</div>';
}
async function acaoConta(qual, fn) {
  CONTA.erro = ''; CONTA.ok = ''; CONTA.ocupado = qual; CONTA.ultimo = qual; render();
  try { await fn(); } catch (e) { CONTA.erro = e.message === 'fechado' ? 'O banco do Tatame ainda não foi liberado no Supabase (veja o aviso acima).' : e.message; }
  CONTA.ocupado = ''; desenharContab(); render();
}
document.getElementById('main').addEventListener('submit', (e) => {
  if (tab !== 'conta') return;
  const f = e.target.closest('form[data-cf]'); if (!f) return;
  e.preventDefault();
  const v = (id) => (document.getElementById(id) || {}).value || '';
  const k = f.dataset.cf;
  if (k === 'entrar') {
    const email = v('cemail').trim().toLowerCase(), senha = v('csenha');
    return acaoConta('entrar', async () => {
      guardarSessao(await sbAuth('token?grant_type=password', { email, password: senha }));
      CONTA.ultimo = ''; CONTA.banco = ''; toast('Bem-vindo!'); carregarPerfil();
    });
  }
  if (k === 'perfil') {
    const nome = v('cnome').trim().replace(/\s+/g, ' ').slice(0, 60), faixa = v('cfaixa');
    return acaoConta('perfil', async () => {
      const r = await sbTabela('PATCH', 'perfil?id=eq.' + SESSAO.user.id, { nome: nome || null, faixa }, 'return=representation');
      if (!r.length) throw new Error('Não achei o seu perfil no banco. Saia e entre de novo.');
      PERFIL = r[0]; lsSet('perfil', PERFIL);
      if (faixa !== S.myf) { S.myf = faixa; myf.value = faixa; salvar(); rebuild(); }
      CONTA.ok = 'Perfil salvo.';
    });
  }
  if (k === 'senha') {
    const atual = v('csatual'), nova = v('csnova'), nova2 = v('csnova2');
    return acaoConta('senha', async () => {
      if (nova !== nova2) throw new Error('As duas senhas novas não são iguais.');
      if (nova.length < 8) throw new Error('A senha nova precisa ter pelo menos 8 caracteres.');
      if (nova === atual) throw new Error('A senha nova é igual à atual.');
      try { guardarSessao(await sbAuth('token?grant_type=password', { email: SESSAO.user.email, password: atual })); } // confere a senha atual
      catch (err) { throw new Error(err.message === 'E-mail ou senha errados.' ? 'A senha atual está errada.' : err.message); }
      await sbAuth('user', { password: nova }, SESSAO.access_token, 'PUT');
      CONTA.ok = 'Senha trocada. Use a nova da próxima vez que entrar.';
    });
  }
});
document.getElementById('main').addEventListener('click', (e) => {
  if (tab !== 'conta') return;
  const b = e.target.closest('[data-cf]'); if (!b || b.tagName === 'FORM') return;
  if (b.dataset.cf === 'tentar') { CONTA.banco = ''; CONTA.erro = ''; render(); return carregarPerfil(); }
  if (b.dataset.cf === 'sair') {
    const tk = SESSAO && SESSAO.access_token;
    if (tk) sbAuth('logout', null, tk).catch(() => {});
    esquecerSessao(); CONTA.erro = ''; CONTA.ok = 'Você saiu da conta.'; CONTA.ultimo = ''; desenharContab(); render();
  }
});

// ---------------- Renderização ----------------
function render() {
  if (!META) return;
  const m = document.getElementById('main'), y = window.scrollY;
  const voltaK = rolagemKanban();
  m.innerHTML = tab === 'foco' ? vFoco() : tab === 'cursos' ? vCursos() : tab === 'semana' ? vSemana() : tab === 'vistas' ? vVistas() : tab === 'dicas' ? vDicas() : tab === 'treinos' ? vTreinos() : tab === 'crono' ? vCrono() : tab === 'testado' ? vTestado() : tab === 'busca' ? vBusca() : tab === 'curriculo' ? vCurriculo() : tab === 'painel' ? vPainel() : tab === 'conta' ? vConta() : vDados();
  if (tab === 'dados') document.getElementById('exp').value = JSON.stringify({ v: 2, app: 'tatame', prog: S.prog, queue: S.queue, ov: S.ov, cf: S.cf, myf: S.myf, dicas: S.dicas, dseed: S.dseed, imp: S.imp, custom: S.custom, curr: S.curr, fav: S.fav, capas: S.capas, cron: S.cron, ttcats: S.ttcats, t: S.t });
  document.getElementById('nq').textContent = S.queue.length ? S.queue.length : '';
  const nv = Object.keys(S.prog).filter((id) => BYID.has(id)).length;
  document.getElementById('nv').textContent = nv ? nv : '';
  const nd = 0; // sem revisão de dicas, a aba Dicas não mostra contador
  const semTreino = !S.dicas.some((d) => d.orig === 'treino' && d.data >= segundaDe(hoje()));
  document.getElementById('nt').textContent = semTreino ? '•' : '';
  document.getElementById('nd').textContent = nd ? nd : '';
  document.getElementById('mybelt').innerHTML = belt(S.myf, true);
  window.scrollTo(0, y); voltaK();
}
// guarda a rolagem lateral do quadro por etapa ao redesenhar
function rolagemKanban() { const xs = Array.from(document.querySelectorAll('.kanban')).map((k) => k.scrollLeft); return () => { document.querySelectorAll('.kanban').forEach((k, i) => { if (xs[i]) k.scrollLeft = xs[i]; }); }; }
// guarda o abrir/fechar já no clique (antes de qualquer redesenho), senão o bloco volta a fechar
document.getElementById('main').addEventListener('click', (e) => {
  const sm = e.target.closest('details.pgrupo > summary');
  if (sm) POS_ABERTA[sm.parentElement.dataset.pgk] = !sm.parentElement.open;
}, true);
document.getElementById('main').addEventListener('click', (e) => {
  const b = e.target.closest('[data-pgtodas]'); if (!b) return;
  const [ctx, v] = b.dataset.pgtodas.split('|');
  document.querySelectorAll('details.pgrupo').forEach((d) => { if (d.dataset.pgk.startsWith(ctx + '|')) { d.open = v === '1'; POS_ABERTA[d.dataset.pgk] = d.open; } });
});
document.getElementById('main').addEventListener('toggle', (e) => { const d = e.target; if (d.classList && d.classList.contains('pgrupo')) POS_ABERTA[d.dataset.pgk] = d.open; }, true);
function renderRes() { const r = document.getElementById('res'); const volta = rolagemKanban(); if (r) r.innerHTML = resultadoFoco(); volta(); }
function irPara(t) {
  tab = ['foco', 'cursos', 'semana', 'vistas', 'curriculo', 'dicas', 'treinos', 'crono', 'testado', 'busca', 'painel', 'dados', 'conta'].indexOf(t) >= 0 ? t : 'foco';
  if (tab === 'busca') statusBusca();
  if (tab === 'conta') { CONTA.erro = ''; CONTA.ok = ''; CONTA.ultimo = ''; if (SESSAO && CONTA.banco !== 'ok') carregarPerfil(); }
  desenharContab();
  document.querySelectorAll('#tabs a').forEach((a) => { if (a.dataset.t === (tab === 'crono' || tab === 'testado' ? 'treinos' : tab)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  render();
}
window.addEventListener('hashchange', () => { irPara(location.hash.slice(1)); window.scrollTo(0, 0); });

// Menu lateral nas telas menores: ☰ abre; fecha ao escolher uma tela, tocar fora ou apertar Esc
function menuLateral(abrir) {
  const b = document.getElementById('menubtn'), f = document.getElementById('menufundo'); if (!b) return;
  document.body.classList.toggle('menu-aberto', abrir);
  b.setAttribute('aria-expanded', abrir); b.setAttribute('aria-label', abrir ? 'Fechar o menu' : 'Abrir o menu');
  if (f) f.hidden = !abrir;
  if (abrir) { const h = document.querySelector('header'); if (h) h.classList.remove('some'); const a = document.querySelector('#tabs a[aria-current="page"]') || document.querySelector('#tabs a'); if (a) a.focus(); }
}
document.getElementById('menubtn').addEventListener('click', () => menuLateral(!document.body.classList.contains('menu-aberto')));
document.getElementById('menufundo').addEventListener('click', () => menuLateral(false));
document.getElementById('tabs').addEventListener('click', (e) => { if (e.target.closest('a')) menuLateral(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-aberto')) { menuLateral(false); document.getElementById('menubtn').focus(); } });

// Celular: o topo some ao rolar para baixo e volta ao rolar para cima (sobra mais tela para as aulas)
(function () {
  const mq = window.matchMedia('(max-width:560px)'), hd = document.querySelector('header');
  let ult = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (!mq.matches || y < 120) hd.classList.remove('some');
    else if (y > ult + 8) hd.classList.add('some');
    else if (y < ult - 8) hd.classList.remove('some');
    ult = y;
  }, { passive: true });
  hd.addEventListener('focusin', () => hd.classList.remove('some'));
})();

const myf = document.getElementById('myf');
myf.addEventListener('change', () => { S.myf = myf.value; salvar(); rebuild(); render(); salvarFaixaNaConta(); });

// ---------------- Ações ----------------
function abrirFoco(f) {
  Object.assign(F, { jogo: 'todos', fase: '', pos: 'todas', tipos: [], novas: false, fav: false, q: '', tec: '', con: '', lim: 60 }, f);
  salvarFiltro();
  if (location.hash !== '#foco') location.hash = '#foco'; else render();
  window.scrollTo(0, 0);
}
function nFav() { return Object.keys(S.fav).filter((id) => BYID.has(id)).length; }
function botaoFav(id) { const on = !!S.fav[id]; return '<button class="favb" data-a="fav" aria-pressed="' + on + '" title="' + (on ? 'Tirar das favoritas' : 'Marcar como favorita') + '">' + (on ? '★ Favorita' : '☆ Favoritar') + '</button>'; }
function alternarFav(id) { if (!id) return; if (S.fav[id]) delete S.fav[id]; else S.fav[id] = hoje(); salvar(); toast(S.fav[id] ? '★ Favorita' : 'Saiu das favoritas'); }
function marcarVista(id) {
  if (S.prog[id]) { delete S.prog[id]; return salvar(); }
  S.prog[id] = hoje();
  // Currículo: item que ainda não tem situação e tem esta aula passa para "Aprendendo" ("Sei fazer" é sempre à mão)
  const novos = itensDoCurriculoDaAula(id).filter((it) => !S.curr[it.id]);
  novos.forEach((it) => { S.curr[it.id] = 'a'; });
  salvar();
  if (novos.length) toast('Currículo: ' + (novos.length === 1 ? '"' + novos[0].nome + '" passou' : novos.length + ' itens passaram') + ' para Aprendendo');
}
function itensDoCurriculoDaAula(id) {
  if (typeof CURRICULO === 'undefined') return [];
  const mapa = aulasDoCurriculo(), out = [];
  CURRICULO.areas.forEach((a) => a.itens.forEach((it) => {
    if ((mapa.get(it.id) || []).some((x) => x.id === id) || outrasDoCurriculo(it.id).some((x) => x.id === id)) out.push(it);
  }));
  return out;
}
// "+ Semana" em qualquer lugar onde a aula aparece com vídeo (pedido do Carlos, 01/12)
function botaoSemana(id, cls) {
  const on = S.queue.indexOf(id) >= 0;
  return '<button type="button" class="' + (cls || 'btn quiet') + ' semb" data-sem="' + esc(id) + '" aria-pressed="' + on + '" title="' + (on ? 'Tirar da semana' : 'Pôr na semana') + '">' + (on ? '✓ Na semana' : '+ Semana') + '</button>';
}
// troca na hora, sem redesenhar a tela (não fecha o vídeo nem a prévia que estão tocando)
function atualizarBotoesSemana(id) {
  const on = S.queue.indexOf(id) >= 0;
  document.querySelectorAll('[data-sem]').forEach((b) => { if (b.dataset.sem !== id) return; b.setAttribute('aria-pressed', on); b.textContent = on ? '✓ Na semana' : '+ Semana'; b.title = on ? 'Tirar da semana' : 'Pôr na semana'; });
  document.querySelectorAll('.card[data-id] [data-a="q"]').forEach((b) => { if (b.closest('.card').dataset.id !== id) return; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Na semana' : '+ Semana'; });
  const nq = document.getElementById('nq'); if (nq) nq.textContent = S.queue.length ? S.queue.length : '';
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-sem]'); if (!b) return;
  e.preventDefault();
  const id = b.dataset.sem; if (!BYID.has(id)) return;
  alternarFila(id);
  toast(S.queue.indexOf(id) >= 0 ? 'Entrou na semana' : 'Saiu da semana');
  if (tab === 'semana' && document.getElementById('player').hidden) render(); else atualizarBotoesSemana(id);
});
function alternarFila(id) { const i = S.queue.indexOf(id); if (i >= 0) S.queue.splice(i, 1); else S.queue.push(id); salvar(); }
async function copiar(txt, btn) {
  try { await navigator.clipboard.writeText(txt); toast('Copiado'); }
  catch (e) { const r = document.createRange(); const el = btn && btn.closest('details') && btn.closest('details').querySelector('.path'); if (el) { r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } toast('Selecionei o texto; use Ctrl+C para copiar.'); }
}
async function chamarLocal(rota, id, ts, fim) {
  try { const r = await fetch(rota + '?id=' + encodeURIComponent(id) + (ts != null ? '&t=' + ts : '') + (fim != null ? '&f=' + fim : '')); const j = await r.json(); toast(j.ok ? j.msg : (j.erro || 'Não consegui abrir.')); }
  catch (e) { toast('O servidor local não respondeu. Abra o Tatame pelo "Abrir Tatame.bat".'); }
}
let confirmaLimpar = 0;

document.getElementById('main').addEventListener('click', (e) => {
  const t = e.target;
  // Currículo
  const cst = t.closest('[data-curst]');
  if (cst) { const [id, k] = cst.dataset.curst.split('|'); if (k) S.curr[id] = k; else delete S.curr[id]; salvar(); return render(); }
  const cab = t.closest('[data-curabre]');
  if (cab) { const id = cab.dataset.curabre; if (CUR_ABERTO.has(id)) CUR_ABERTO.delete(id); else CUR_ABERTO.add(id); return render(); }
  const cf = t.closest('[data-curf]');
  if (cf) { curFiltro = cf.dataset.curf; lsSet('curFiltro', curFiltro); return render(); }
  const cm = t.closest('[data-curmais]');
  if (cm) { const id = cm.dataset.curmais; CUR_LIM[id] = (CUR_LIM[id] || 6) + 30; return render(); }
  const cos = t.closest('[data-curoutsem]');
  if (cos) { let n = 0; outrasDoCurriculo(cos.dataset.curoutsem).forEach((x) => { if (!S.prog[x.id] && S.queue.indexOf(x.id) < 0) { S.queue.push(x.id); n++; } }); salvar(); render(); return toast(n ? n + ' aulas entraram na semana' : 'Essas aulas já estavam na semana ou vistas'); }
  const ca = t.closest('[data-curarea]');
  if (ca) {
    const a = CURRICULO.areas.find((z) => z.id === ca.dataset.curarea), mapa = aulasDoCurriculo(); let n = 0;
    a.itens.forEach((it) => (mapa.get(it.id) || []).forEach((x) => { if (!S.prog[x.id] && S.queue.indexOf(x.id) < 0) { S.queue.push(x.id); n++; } }));
    salvar(); render(); return toast(n + ' aulas de ' + a.nome.toLowerCase() + ' entraram na semana');
  }
  // Testado no treino (categorias e filtros; os botões do cartão da dica seguem abaixo, em Dicas)
  if (tab === 'testado' && cliqueTestado(t)) return;
  // Dicas
  const da = t.closest('[data-da]');
  if (da) {
    const d = S.dicas.find((x) => x.id === da.closest('[data-dica]').dataset.dica); if (!d) return;
    if (da.dataset.da === 'star') { d.star = !d.star; if (d.star && !d.prox) d.prox = hoje(); salvar(); return render(); }
    if (da.dataset.da === 'ed') return abrirDica(d.id);
    if (da.dataset.da === 'abrir') { const r = d.refs[+da.dataset.ref || 0]; return r ? chamarLocal('/api/abrir', r.aula, r.ts, r.fim) : undefined; }
    if (da.dataset.da === 'prox') return abrirDica(null, null, d.id);
    if (da.dataset.da === 'sei') { d.sei = !d.sei; salvar(); toast(d.sei ? 'Marcado: já sei fazer' : 'Desmarcado'); return render(); }
  }
  const pvb = t.closest('[data-prev]');
  if (pvb) { const k = pvb.dataset.prev; if (PREV.has(k)) PREV.delete(k); else PREV.add(k); return render(); }
  const vai = t.closest('[data-vai]');
  if (vai) return irParaDica(vai.dataset.vai);
  const dv = t.closest('[data-dvis]');
  if (dv) { FD.vista = dv.dataset.dvis; return render(); }
  const dc = t.closest('[data-dcol]');
  if (dc) { FD.col = dc.dataset.dcol; lsSet('dicasCol', FD.col); return render(); }
  if (t.id === 'dnova') return abrirDica(null, null);
  if (t.id === 'tnovo') return abrirDica(null, null, null, true);
  if (t.id === 'verfav') { F.hide = false; return abrirFoco({ fav: true }); }
  if (t.id === 'drev' || t.id === 'drevall') {
    const fila = (t.id === 'drev' ? dicasHoje() : S.dicas.filter((d) => d.star)).sort((p, q) => p.cx - q.cx).map((d) => d.id);
    REV = { fila, mostrar: false, feitas: 0, fim: false }; render(); return window.scrollTo(0, 0);
  }
  const rv = t.closest('[data-rv]');
  if (rv && REV) {
    const k = rv.dataset.rv;
    if (k === 'ver') REV.mostrar = true;
    else if (k === 'sim' || k === 'nao') responderRevisao(k === 'sim');
    else if (k === 'parar') REV = null;
    return render();
  }
  const dso = t.closest('[data-dso]');
  if (dso) { FD.so = dso.dataset.dso; return render(); }
  if (t.id === 'dtodas') { Object.assign(FD, { so: 'todas', pos: '', obj: '', k: '', tec: '' }); return render(); }
  const dp = t.closest('[data-dicaspos]');
  if (dp) { FD.pos = dp.dataset.dicaspos; FD.so = 'todas'; REV = null; location.hash = '#dicas'; return; }
  // Cursos
  const ac = t.closest('[data-abrecurso]');
  if (ac) { e.preventDefault(); return abrirCurso(ac.dataset.abrecurso); }
  const cb = t.closest('[data-curso]');
  if (cb) return abrirCurso(cb.dataset.curso);
  if (t.id === 'curvoltar') { CUR = null; lsSet('curso', null); render(); return window.scrollTo(0, 0); }
  const co = t.closest('[data-cord]');
  if (co) { ordemCursos = co.dataset.cord; lsSet('ordemCursos', ordemCursos); return render(); }
  if (t.id === 'curadd') {
    let n = 0;
    L.filter((x) => x.c === CUR).sort(ordemDaPasta).forEach((x) => { if (!S.prog[x.id] && S.queue.indexOf(x.id) < 0) { S.queue.push(x.id); n++; } });
    salvar(); render(); return toast(n + ' aulas do curso entraram na semana');
  }
  const c = t.closest('.chip');
  if (c && c.dataset.pos) { F.pos = c.dataset.pos; F.lim = 60; salvarFiltro(); return render(); }
  if (c && c.dataset.tipo) { const i = F.tipos.indexOf(c.dataset.tipo); if (i >= 0) F.tipos.splice(i, 1); else F.tipos.push(c.dataset.tipo); F.lim = 60; salvarFiltro(); return render(); }
  const so = t.closest('[data-semord]');
  if (so) { semOrdem = so.dataset.semord; lsSet('semOrdem', semOrdem); return render(); }
  const sg = t.closest('.seg button');
  if (sg && sg.dataset.mod) { F.mod = sg.dataset.mod; F.lim = 60; salvarFiltro(); return render(); }
  if (sg && sg.dataset.fase !== undefined) { F.fase = sg.dataset.fase; F.lim = 60; salvarFiltro(); return render(); }
  if (c && c.dataset.jogo) {
    F.jogo = c.dataset.jogo; F.lim = 60;
    if (F.jogo !== 'todos' && F.pos !== 'todas' && !L.some((x) => x.jp.indexOf(F.jogo + '|' + F.pos) >= 0)) F.pos = 'todas';
    salvarFiltro(); return render();
  }
  if (sg && sg.dataset.vista) { F.vista = sg.dataset.vista; F.lim = 60; salvarFiltro(); return render(); }
  const ir = t.closest('[data-ir]');
  if (ir) {
    const [k, v] = ir.dataset.ir.split(/:(.*)/);
    if (k === 'pos') return abrirFoco({ pos: v, vista: 'lista' });
    if (k === 'tipo') return abrirFoco({ tipos: [v], vista: 'lista' });
    if (k === 'novas') return abrirFoco({ novas: true, vista: 'lista' });
    if (k === 'jogo') return abrirFoco({ jogo: v, vista: 'lista' });
    if (k === 'con') return abrirFoco({ con: v, vista: 'lista' });
    if (k === 'q') return abrirFoco({ q: v, outras: true, vista: 'lista' });
  }
  if (t.dataset.morev) { limVistas += 100; return render(); }
  if (t.id === 'limpafiltros') { Object.assign(F, { fase: '', tipos: [], outras: true, hide: false, novas: false, fav: false, q: '', tec: '', con: '', mod: 'todas', lim: 60 }); salvarFiltro(); render(); return toast('Filtros limpos: jogo e posição continuam'); }
  if (t.id === 'buscatudo') { Object.assign(F, { jogo: 'todos', pos: 'todas', fase: '', tipos: [], tec: '', con: '', novas: false, fav: false, hide: false, lim: 60 }); salvarFiltro(); return render(); }
  if (t.dataset.more) { F.lim += 100; return renderRes(); }
  if (t.dataset.maiset) { const [i, pk] = t.dataset.maiset.split('|'); const k = (pk || '') + i; LIM_ETAPA[k] = (LIM_ETAPA[k] || 12) + 50; return renderRes(); }
  if (t.dataset.addpos) {
    const p = t.dataset.addpos; let n = 0;
    ordenarPorEtapa(filtrar(false).filter((x) => posDe(x).indexOf(p) >= 0)).forEach((x) => { if (S.queue.indexOf(x.id) < 0) { S.queue.push(x.id); n++; } });
    salvar(); render(); return toast(n ? n + ' aulas de ' + (POSL[p] || p).toLowerCase() + ' entraram na semana' : 'Essas aulas já estavam na semana');
  }
  if (t.dataset.addetapa) {
    const [i0, p] = t.dataset.addetapa.split('|'), i = +i0; let n = 0;
    ordenarPorEtapa(filtrar(false)).filter((x) => etapaDe(x) === i && (!p || posDe(x).indexOf(p) >= 0)).forEach((x) => { if (S.queue.indexOf(x.id) < 0) { S.queue.push(x.id); n++; } });
    salvar(); render(); return toast(n ? n + ' aulas de ' + ETAPAS[i][0].toLowerCase() + (p ? ' (' + (POSL[p] || p).toLowerCase() + ')' : '') + ' entraram na semana' : 'Essas aulas já estavam na semana');
  }
  if (t.id === 'maisat') { F.limAt = 9999; return render(); }
  if (t.id === 'addall') {
    const a = (F.vista === 'etapas' ? ordenarPorEtapa(filtrar(false)) : F.vista === 'posetapa' ? ordenarPorPosEtapa(filtrar(false)) : ordenar(filtrar(false))).slice(0, LIM_SEMANA); let n = 0;
    a.forEach((x) => { if (S.queue.indexOf(x.id) < 0) { S.queue.push(x.id); n++; } });
    salvar(); render(); return toast(n ? n + ' aulas entraram na semana' : 'Essas aulas já estavam na semana');
  }
  if (t.id === 'clrdone') { S.queue = S.queue.filter((id) => !S.prog[id]); salvar(); return render(); }
  if (t.id === 'clrall') {
    if (Date.now() - confirmaLimpar > 4000) { confirmaLimpar = Date.now(); t.textContent = 'Toque de novo para limpar ' + S.queue.length + ' aulas'; return; }
    S.queue = []; confirmaLimpar = 0; salvar(); render(); return toast('Fila limpa');
  }
  if (t.id === 'cfa') {
    const cc = document.getElementById('cfc').value, ff = document.getElementById('cff').value;
    S.cf[cc] = ff; salvar(); rebuild(); render(); return toast('Faixa do curso alterada');
  }
  if (t.dataset.cfreset) { delete S.cf[t.dataset.cfreset]; salvar(); rebuild(); return render(); }
  if (t.id === 'cpy') { return copiar(document.getElementById('exp').value, null); }
  if (t.id === 'doimp') {
    const msg = document.getElementById('impmsg');
    try {
      const o = JSON.parse(document.getElementById('imp').value);
      if (!o || typeof o !== 'object' || !o.prog) throw new Error('formato');
      if (o.v !== 2) { msg.textContent = 'Esse texto é da versão 1 do app, que usava outros códigos de aula. Não dá para importar.'; return; }
      const novo = normalizar(o); const ids = new Set(RAW.map((x) => x.id));
      const fora = Object.keys(novo.prog).filter((id) => !ids.has(id)).length;
      S = novo; salvar(); rebuild(); myf.value = S.myf; render();
      toast('Backup importado' + (fora ? ' (' + fora + ' aulas não existem mais na lista)' : ''));
    } catch (er) { msg.textContent = 'Texto inválido. Cole exatamente o que foi copiado em "Copiar backup".'; }
    return;
  }
  if (t.id === 'regen') {
    const msg = document.getElementById('regenmsg'); t.disabled = true; msg.textContent = 'Lendo a pasta...';
    fetch('/api/atualizar', { method: 'POST', headers: { 'X-Tatame': '1' } }).then((r) => r.json()).then((j) => {
      if (!j.ok) throw new Error(j.erro);
      return carregar().then(() => toast('Lista atualizada: ' + RAW.length + ' aulas'));
    }).catch((er) => { msg.textContent = 'Falhou: ' + er.message; t.disabled = false; });
    return;
  }
  const b = t.closest('[data-a]'); if (!b) return;
  const art = b.closest('.card'); const id = art && art.dataset.id; const a = b.dataset.a;
  if (a === 'ck') { marcarVista(id); render(); }
  else if (a === 'q') { alternarFila(id); render(); }
  else if (a === 'fav') { alternarFav(id); render(); }
  else if (a === 'qeq') { alternarFila(b.dataset.eq); render(); }
  else if (a === 'troca') { const i = S.queue.indexOf(id); if (i >= 0) { if (S.queue.indexOf(b.dataset.eq) >= 0) S.queue.splice(i, 1); else S.queue[i] = b.dataset.eq; } salvar(); render(); toast('Aula trocada na semana'); }
  else if (a === 'ed') abrirEdicao(id);
  else if (a === 'dica') abrirDica(null, id);
  else if (a === 'copiar') copiar(BYID.get(id).path, b);
  else if (a === 'abrir') chamarLocal('/api/abrir', id);
  else if (a === 'ver') { e.preventDefault(); abrirPlayer(id, b); }
  else if (a === 'pasta') chamarLocal('/api/pasta', id);
});
document.getElementById('main').addEventListener('change', (e) => {
  const id = e.target.id;
  if (id === 'dpos') { FD.pos = e.target.value; return render(); }
  if (id === 'dobj') { FD.obj = e.target.value; return render(); }
  if (id === 'dk') { FD.k = e.target.value; return render(); }
  if (id === 'dtec') { FD.tec = e.target.value; return render(); }
  if (id === 'curfx' && CUR) { S.cf[CUR] = e.target.value; salvar(); rebuild(); render(); return toast('Faixa do curso alterada'); }
  if (id === 'fout') F.outras = e.target.checked;
  else if (id === 'fhide') F.hide = e.target.checked;
  else if (id === 'fnov') F.novas = e.target.checked;
  else if (id === 'ffav') F.fav = e.target.checked;
  else if (id === 'ftec') F.tec = e.target.value;
  else if (id === 'fcon') F.con = e.target.value;
  else return;
  F.lim = 60; salvarFiltro(); render();
});
let buscaT = null;
document.getElementById('main').addEventListener('input', (e) => {
  if (e.target.id === 'cq') {
    buscaCursos = e.target.value;
    const el = document.getElementById('listacursos'); if (el) el.innerHTML = listaCursos();
    return;
  }
  if (e.target.id === 'dq') { // busca nas dicas: redesenha só os resultados, o cursor fica no campo
    FD.q = e.target.value;
    clearTimeout(buscaT); buscaT = setTimeout(() => { const el = document.getElementById('dres'); if (el) el.innerHTML = resultadoDicas(Object.keys(todos('pos')).filter((p) => S.dicas.some((d) => d.pos.indexOf(p) >= 0))); }, 120);
    return;
  }
  if (e.target.id !== 'fq') return;
  F.q = e.target.value; F.lim = 60;
  clearTimeout(buscaT); buscaT = setTimeout(() => { salvarFiltro(); renderRes(); }, 150);
});

// ---------------- Janela de edição ----------------
let ED = null;
function abrirEdicao(id) {
  const x = BYID.get(id), r = RAW.find((v) => v.id === id);
  ED = { id, c: x.c, t: x.t, pos: x.pos.slice(), tipo: x.tipo.slice(), con: x.con.slice(), f: x.f, n: x.n, mod: x.mod, curso: false, orig: r };
  desenharEdicao();
  document.getElementById('modal').hidden = false;
  document.querySelector('#sheet button').focus();
}
function desenharEdicao() {
  const chips = (campo, rot) => '<div class="chips">' + Object.keys(rot).map((k) => '<button class="chip" data-k="' + campo + ':' + k + '" aria-pressed="' + (ED[campo].indexOf(k) >= 0) + '">' + rot[k] + '</button>').join('') + '</div>';
  const o = ED.orig;
  document.getElementById('sheet').innerHTML =
    '<h2 id="edtitle">Editar etiquetas</h2><p class="note" style="margin:2px 0 6px">' + esc(ED.t) + ' · ' + esc(ED.c) + '</p>' +
    '<p class="note" style="margin:0 0 4px">Pela regra: ' + o.pos.map((p) => POSL[p]).join(', ') + ' · ' + o.tipo.map((p) => TIPOL[p]).join(', ') + ' · ' + MODL[o.mod] + '</p>' +
    '<div class="label">Posição</div>' + chips('pos', POSL) +
    '<div class="label">Tipo</div>' + chips('tipo', TIPOL) +
    '<div class="label">Conceito (a intenção por trás da técnica)</div>' + chips('con', CONL) +
    '<div class="label">Modalidade</div><div class="seg" role="group" aria-label="Modalidade">' + Object.keys(MODL).map((k) => '<button data-emod="' + k + '" aria-pressed="' + (ED.mod === k) + '">' + (k === 'a' ? 'Ambos (vale nas duas)' : MODL[k]) + '</button>').join('') + '</div>' +
    '<div class="label">Faixa e nível</div><div class="row"><select id="edf" aria-label="Faixa">' + Object.keys(FAIXAS).map((k) => '<option value="' + k + '"' + (ED.f === k ? ' selected' : '') + '>' + FAIXAS[k] + '</option>').join('') + '</select>' +
    '<select id="edn" aria-label="Nível">' + Object.keys(NIVEIS).map((k) => '<option value="' + k + '"' + (ED.n === k ? ' selected' : '') + '>' + NIVEIS[k] + '</option>').join('') + '</select>' +
    '<label class="opt"><input type="checkbox" id="edc"' + (ED.curso ? ' checked' : '') + '> Aplicar a faixa ao curso inteiro</label></div>' +
    '<div class="row" style="margin-top:18px;gap:8px"><button class="btn primary" id="edsave">Salvar</button><button class="btn" id="edcancel">Cancelar</button>' +
    (S.ov[ED.id] ? '<button class="btn danger" id="edreset">Voltar ao original</button>' : '') + '</div>';
}
function lerCamposEdicao() { ED.f = document.getElementById('edf').value; ED.n = document.getElementById('edn').value; ED.curso = document.getElementById('edc').checked; }
document.getElementById('sheet').addEventListener('click', (e) => {
  if (DI) return cliqueDica(e);
  const t = e.target, b = t.closest('.chip');
  if (b) { lerCamposEdicao(); const [k, v] = b.dataset.k.split(':'); const arr = ED[k], i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); return desenharEdicao(); }
  const sm = t.closest('[data-emod]');
  if (sm) { lerCamposEdicao(); ED.mod = sm.dataset.emod; return desenharEdicao(); }
  if (t.id === 'edcancel') return fecharEdicao();
  if (t.id === 'edreset') { delete S.ov[ED.id]; salvar(); rebuild(); toast('Etiquetas de volta ao original'); return fecharEdicao(); }
  if (t.id === 'edsave') {
    lerCamposEdicao();
    const o = ED.orig, ov = {};
    const igual = (a, b) => a.length === b.length && a.every((v) => b.indexOf(v) >= 0);
    const pos = ED.pos.length ? ED.pos : ['geral'], tipo = ED.tipo.length ? ED.tipo : ['conceito'];
    if (!igual(pos, o.pos)) ov.pos = pos;
    if (!igual(tipo, o.tipo)) ov.tipo = tipo;
    if (ED.n !== o.n) ov.n = ED.n;
    if (ED.mod !== o.mod) ov.mod = ED.mod;
    if (!igual(ED.con, o.con || [])) ov.con = ED.con.slice();
    const fCurso = S.cf[ED.c] || o.f;
    if (ED.curso) { if (ED.f === o.f) delete S.cf[ED.c]; else S.cf[ED.c] = ED.f; }
    else if (ED.f !== fCurso) ov.f = ED.f;
    if (Object.keys(ov).length) S.ov[ED.id] = ov; else delete S.ov[ED.id];
    salvar(); rebuild(); toast(ED.curso ? 'Salvo; faixa aplicada ao curso todo' : 'Etiquetas salvas');
    return fecharEdicao();
  }
});
function fecharEdicao() { document.getElementById('modal').hidden = true; const id = ED && ED.id; ED = null; render(); const el = id && document.querySelector('.card[data-id="' + CSS.escape(id) + '"] [data-a="ed"]'); if (el) el.focus(); }
function fecharModal() { if (DI) fecharDica(); else if (ED) fecharEdicao(); }
document.getElementById('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') fecharModal(); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (PL) { if (DI_PL && document.getElementById('sheet').contains(document.activeElement)) return; return fecharPlayer(); } // Esc escrevendo a dica não fecha o vídeo
  if (ED || DI) fecharModal();
});

// ---------------- Player (no PC): vê a aula sem sair da tela; marca um trecho e salva como dica ----------------
let PL = null; // { id, a: início marcado, z: fim marcado, volta: elemento que recebe o foco ao fechar }
function abrirPlayer(id, volta, ts) {
  const x = BYID.get(id); if (!x) return;
  if (!tocaNoNavegador(x)) return chamarLocal('/api/abrir', id, ts); // .ts e .vob: só no VLC
  PL = { id, a: null, z: null, volta };
  const el = document.getElementById('player');
  el.innerHTML = '<div class="pbox comlado" role="dialog" aria-modal="true" aria-labelledby="pltit"><div class="pmain">' +
    '<div class="phead"><div><b id="pltit">' + esc(x.t) + '</b><span class="note">' + esc(x.c) + '</span></div><button class="btn" data-pl="fechar" aria-label="Fechar o vídeo">Fechar ✕</button></div>' +
    '<video id="plv" controls autoplay playsinline src="/video?id=' + encodeURIComponent(id) + '#t=' + (ts != null ? ts : (x.ini || 0)) + '"></video>' +
    '<div class="row pacts"><button class="btn" data-pl="ini">Marcar início</button><button class="btn" data-pl="fim">Marcar fim</button><span class="note" id="plmarca">Marque o trecho para salvar como dica.</span></div>' +
    '<div class="row pacts">' + botaoSemana(id, 'btn') + '<button class="btn" data-pl="fav" aria-pressed="' + !!S.fav[id] + '">' + (S.fav[id] ? '★ Favorita' : '☆ Favoritar') + '</button><button class="btn primary" data-pl="dica">+ Dica ao lado</button><button class="btn" data-pl="vlc">Continuar no VLC</button></div>' +
    (x.desc ? '<details class="desc pdesc" open><summary>Descrição</summary><p>' + esc(x.desc) + '</p></details>' : '') +
    '</div>' + ladoDoPlayer(x) +
    '<div class="pside" id="plside"></div></div>';
  el.hidden = false; document.body.classList.add('travado');
  el.querySelector('[data-pl="fechar"]').focus();
  carregarTranscricao(id);
}
// ---- coluna ao lado do vídeo: Transcrição (do que o professor fala) e Descrição (dados/descricoes.json) ----
function ladoDoPlayer(x) {
  return '<aside class="plado" aria-label="Transcrição e descrição da aula"><div class="ptabs" role="tablist">' +
    '<button role="tab" data-plt="tr" aria-selected="true">Transcrição</button>' +
    (x.desc ? '<button role="tab" data-plt="desc" aria-selected="false">Descrição</button>' : '') + '</div>' +
    '<div class="ptab" id="pltr" role="tabpanel"><p class="note">Carregando a transcrição...</p></div>' +
    (x.desc ? '<div class="ptab" id="pldesc" role="tabpanel" hidden><p class="pdtx">' + esc(x.desc) + '</p></div>' : '') + '</aside>';
}
function abaDoLado(k) {
  document.querySelectorAll('#player [data-plt]').forEach((b) => b.setAttribute('aria-selected', b.dataset.plt === k));
  const tr = document.getElementById('pltr'), ds = document.getElementById('pldesc');
  if (tr) tr.hidden = k !== 'tr'; if (ds) ds.hidden = k !== 'desc';
}
// junta os trechos do Whisper (10–20 s cada) em parágrafos: quebra numa pausa ou depois de umas 3–4 frases
function paragrafos(seg) {
  const ps = []; let cur = null;
  seg.forEach((s) => {
    const txt = String(s[2] || '').trim(); if (!txt) return;
    const fimFrase = cur && /[.!?…]["”']?$/.test(cur.txt);
    if (!cur || s[0] - cur.fim > 2.5 || (cur.txt.length > 300 && fimFrase) || cur.txt.length > 600) { cur = { ini: s[0], fim: s[1], txt: txt }; ps.push(cur); }
    else { cur.txt += ' ' + txt; cur.fim = s[1]; }
  });
  return ps;
}
const IDIOMAS = { pt: 'português', en: 'inglês', es: 'espanhol' };
async function carregarTranscricao(id) {
  let r;
  try { r = await (await fetch('/api/transcricao?id=' + encodeURIComponent(id))).json(); } catch (e) { r = { ok: false, erro: 'O servidor local não respondeu.' }; }
  if (!PL || PL.id !== id) return; // o player já foi fechado ou trocou de aula
  const box = document.getElementById('pltr'); if (!box) return;
  const x = BYID.get(id);
  if (!r.ok || !r.tem) {
    box.innerHTML = '<p class="note">' + (r.ok ? 'Esta aula ainda não foi transcrita. Para transcrever, use <b>Transcrever curso.bat</b>.' : esc(r.erro || 'Não consegui carregar a transcrição.') +
      (r.erro && /Aula não encontrada/.test(r.erro) ? '' : ' Se acabou de atualizar o app, feche e abra de novo o <b>Abrir Tatame.bat</b>.')) + '</p>';
    if (x && x.desc) abaDoLado('desc');
    return;
  }
  const ps = paragrafos(r.seg);
  PL.ps = ps;
  box.innerHTML = '<div class="ptopo"><span class="note">' + ps.length + (ps.length === 1 ? ' parágrafo' : ' parágrafos') + (r.idioma && r.idioma !== 'pt' ? ' · em ' + (IDIOMAS[r.idioma] || r.idioma) : '') + '</span>' +
    '<label class="opt"><input type="checkbox" id="plsegue" checked> Acompanhar o vídeo</label></div>' +
    '<p class="note" style="margin:0 0 6px">Para catalogar: selecione uma parte do texto (ou nada, para o parágrafo inteiro) e toque em <b>→ Dica</b>. Vai para o campo da dica em que você estava escrevendo.</p>' +
    '<div class="tlista" id="pltl">' + ps.map((p, i) => '<div class="tpar" data-t0="' + p.ini + '" data-t1="' + p.fim + '">' +
      '<button class="tts" data-pl="pular" data-t="' + Math.floor(p.ini) + '" title="Ir para este ponto do vídeo">' + tempo(p.ini) + '</button>' +
      '<p>' + esc(p.txt) + '</p>' +
      '<div class="tacts"><button class="lk tmark" data-pl="usar" data-i="' + i + '" title="Copia o texto selecionado (ou o parágrafo) para a dica">→ Dica</button>' +
      '<button class="lk tmark" data-pl="trecho" data-t="' + Math.floor(p.ini) + '" data-f="' + Math.ceil(p.fim) + '">Marcar este trecho</button></div></div>').join('') + '</div>';
  const v = document.getElementById('plv');
  if (v) v.addEventListener('timeupdate', () => seguirTranscricao(v.currentTime));
}
// destaca o parágrafo que está passando e, se "Acompanhar" estiver ligado, rola a coluna até ele
function seguirTranscricao(t) {
  const lista = document.getElementById('pltl'); if (!lista) return;
  let atual = null;
  lista.querySelectorAll('.tpar').forEach((p) => { if (+p.dataset.t0 <= t + 0.3) atual = p; });
  const antes = lista.querySelector('.tpar.agora');
  if (atual === antes) return;
  if (antes) antes.classList.remove('agora');
  if (!atual) return;
  atual.classList.add('agora');
  const segue = document.getElementById('plsegue'), tab = document.getElementById('pltr');
  if (segue && segue.checked && tab && !tab.hidden) {
    const caixa = tab.closest('.plado');
    if (caixa) caixa.scrollTop += atual.getBoundingClientRect().top - caixa.getBoundingClientRect().top - 70;
  }
}
// ---- dica ao lado do vídeo: o mesmo editor da janela de dica, movido para a lateral do player ----
let DI_PL = false; // o editor da dica está ao lado do vídeo
function abrirDicaNoPlayer() {
  if (!PL) return;
  const v = document.getElementById('plv'), agora = v ? Math.floor(v.currentTime) : null;
  const ts = PL.a != null ? PL.a : agora, fim = PL.z != null && PL.z > ts ? PL.z : null;
  if (!DI) { abrirDica(null, PL.id); DI.refs = [{ aula: PL.id, ts, fim }]; DI.tt = hoje(); } // catalogada assistindo à aula: vai para "Testado no treino"
  else { lerCamposDica(); if (!DI.refs.some((r) => r.aula === PL.id)) DI.refs.push({ aula: PL.id, ts, fim }); } // já tinha uma dica aberta: continua nela
  if (!DI_PL) CAMPO_DICA = 'dfaca';
  document.getElementById('modal').hidden = true;
  document.getElementById('plside').appendChild(document.getElementById('sheet'));
  document.querySelector('#player .pbox').classList.add('comdica');
  DI_PL = true;
  redesenharDica();
  document.getElementById('dfaca').focus();
}
function devolverEditor() {
  document.getElementById('modal').appendChild(document.getElementById('sheet'));
  const pb = document.querySelector('#player .pbox'); if (pb) pb.classList.remove('comdica');
  DI_PL = false;
}
// ---- transcrição → dica: copia o texto selecionado (ou o parágrafo inteiro) para o campo da dica em uso ----
let CAMPO_DICA = 'dfaca'; // último campo de texto da dica em que ele escreveu (Situação, O que fazer, Por quê)
document.getElementById('sheet').addEventListener('focusin', (e) => { if (/^(dsit|dfaca|dpq)$/.test(e.target.id)) CAMPO_DICA = e.target.id; });
// segura a seleção do texto quando ele aperta "→ Dica" (senão o clique no botão apaga a seleção)
document.getElementById('player').addEventListener('mousedown', (e) => { if (e.target.closest('[data-pl="usar"]')) e.preventDefault(); });
function transcricaoNaDica(i) {
  const p = PL && PL.ps && PL.ps[i]; if (!p) return;
  const sel = window.getSelection(), lista = document.getElementById('pltl');
  let txt = sel && !sel.isCollapsed && lista && lista.contains(sel.anchorNode) && lista.contains(sel.focusNode) ? sel.toString().replace(/\s+/g, ' ').trim() : '';
  if (!txt) txt = p.txt;
  if (!DI_PL) { // a dica ainda não está aberta: abre já com o trecho deste parágrafo (se ele não marcou outro)
    if (PL.a == null) { PL.a = Math.floor(p.ini); PL.z = Math.ceil(p.fim) > PL.a ? Math.ceil(p.fim) : null; document.getElementById('plmarca').textContent = marcaTxt(); }
    abrirDicaNoPlayer();
  }
  const campo = document.getElementById(CAMPO_DICA) || document.getElementById('dfaca'); if (!campo) return;
  const antes = campo.value.replace(/\s+$/, ''), area = campo.tagName === 'TEXTAREA';
  let novo = antes ? antes + (area ? '\n' : ' ') + txt : txt;
  const max = campo.maxLength > 0 ? campo.maxLength : 2000;
  if (novo.length > max) { novo = novo.slice(0, max); toast('O campo tem limite de ' + max + ' letras; o resto ficou de fora.'); }
  else toast('Copiado para "' + (CAMPO_DICA === 'dsit' ? 'Situação' : CAMPO_DICA === 'dpq' ? 'Por quê' : 'O que fazer') + '". Edite à vontade.');
  campo.value = novo;
  if (area) campo.rows = Math.min(14, Math.max(2, novo.split('\n').length + Math.floor(novo.length / 70) + 1));
  if (sel) sel.removeAllRanges();
  campo.focus(); campo.setSelectionRange(novo.length, novo.length); campo.scrollTop = campo.scrollHeight;
}
// "Marcar início/fim" no player com a dica aberta: muda o trecho desta aula na dica
function marcaNaDica() {
  if (!DI_PL || !DI) return;
  lerCamposDica();
  let r = DI.refs.find((o) => o.aula === PL.id);
  if (!r) { r = { aula: PL.id, ts: null, fim: null }; DI.refs.push(r); }
  if (PL.a != null) r.ts = PL.a;
  r.fim = PL.z != null && (r.ts == null || PL.z > r.ts) ? PL.z : null;
  delete r.tsTxt; delete r.fimTxt;
  redesenharDica();
}
function fecharPlayer() {
  if (DI_PL) { // a dica não se perde: se tem algo escrito, continua na janela normal
    lerCamposDica();
    const temAlgo = DI.faca || DI.sit || DI.pq || DI.id;
    devolverEditor();
    if (temAlgo) document.getElementById('modal').hidden = false;
    else { apagarAssets(DI.novas); DI = null; }
  }
  const el = document.getElementById('player'), v = el.querySelector('video');
  if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
  el.hidden = true; el.innerHTML = ''; document.body.classList.remove('travado');
  const volta = PL && PL.volta; PL = null;
  if (volta && document.body.contains(volta)) volta.focus();
}
function marcaTxt() { return PL.a == null && PL.z == null ? 'Marque o trecho para salvar como dica.' : 'Trecho: ' + (PL.a != null ? tempo(PL.a) : '?') + ' até ' + (PL.z != null ? tempo(PL.z) : '?'); }
document.getElementById('player').addEventListener('click', (e) => {
  if (e.target.id === 'player') return fecharPlayer();
  const tb = e.target.closest('[data-plt]'); if (tb) return abaDoLado(tb.dataset.plt);
  const b = e.target.closest('[data-pl]'); if (!b || !PL) return;
  const v = document.getElementById('plv'), agora = v ? Math.floor(v.currentTime) : 0, k = b.dataset.pl;
  if (k === 'fechar') return fecharPlayer();
  if (k === 'fav') { alternarFav(PL.id); const on = !!S.fav[PL.id]; b.setAttribute('aria-pressed', on); b.textContent = on ? '★ Favorita' : '☆ Favoritar'; render(); return; }
  if (k === 'ini') { PL.a = agora; if (PL.z != null && PL.z <= agora) PL.z = null; document.getElementById('plmarca').textContent = marcaTxt(); return marcaNaDica(); }
  if (k === 'fim') { if (PL.a != null && agora <= PL.a) { document.getElementById('plmarca').textContent = 'O fim tem que ser depois do início (' + tempo(PL.a) + ').'; return; } PL.z = agora; document.getElementById('plmarca').textContent = marcaTxt(); return marcaNaDica(); }
  if (k === 'vlc') { const id = PL.id; fecharPlayer(); return chamarLocal('/api/abrir', id, agora); }
  if (k === 'dica') return abrirDicaNoPlayer();
  if (k === 'usar') return transcricaoNaDica(+b.dataset.i);
  if (k === 'pular') { if (v) { v.currentTime = +b.dataset.t; v.play().catch(() => {}); } return; }
  if (k === 'trecho') { PL.a = +b.dataset.t; PL.z = +b.dataset.f > PL.a ? +b.dataset.f : null; document.getElementById('plmarca').textContent = marcaTxt(); toast('Trecho marcado: ' + tempo(PL.a) + (PL.z != null ? ' até ' + tempo(PL.z) : '') + '. Toque em "+ Dica ao lado" para salvar.'); return marcaNaDica(); }
});

// ---------------- Cronômetro de drill solo ----------------
// Monta uma lista de drills solo (da biblioteca, das Dicas ou escritos à mão) e roda: preparação, trabalho e descanso,
// com voz e bipes. O tempo é contado pelo relógio (Date.now), então não atrasa se o celular segurar a página.
function cronPadrao() { return { cfg: { trab: 45, desc: 15, voltas: 1, voz: true, bip: true, ver: true }, lista: [], meus: [], hist: [] }; }
function normCron(c) {
  const r = cronPadrao();
  if (!c || typeof c !== 'object') return r;
  const g = c.cfg && typeof c.cfg === 'object' ? c.cfg : {};
  const num = (v, min, max, d) => { v = Math.round(+v); return v >= min && v <= max ? v : d; };
  r.cfg = { trab: num(g.trab, 10, 600, 45), desc: num(g.desc, 0, 300, 15), voltas: num(g.voltas, 1, 5, 1), voz: g.voz !== false, bip: g.bip !== false, ver: g.ver !== false };
  if (Array.isArray(c.lista)) r.lista = c.lista.map((it) => {
    if (!it || typeof it !== 'object') return null;
    const o = {};
    if (typeof it.a === 'string' && it.a) o.a = it.a; else if (typeof it.d === 'string' && it.d) o.d = it.d;
    const n = typeof it.n === 'string' ? it.n.trim().slice(0, 60) : '';
    if (n) o.n = n;
    return o.a || o.d || o.n ? o : null;
  }).filter(Boolean).slice(0, 30);
  if (Array.isArray(c.meus)) r.meus = [...new Set(c.meus.filter((s) => typeof s === 'string').map((s) => s.trim().slice(0, 60)).filter(Boolean))].slice(0, 60);
  if (Array.isArray(c.hist)) r.hist = c.hist.filter((h) => h && /^\d{4}-\d{2}-\d{2}$/.test(h.data))
    .map((h) => ({ data: h.data, seg: Math.max(0, Math.round(+h.seg || 0)), n: Math.max(0, Math.round(+h.n || 0)), ok: !!h.ok })).slice(-200);
  return r;
}
// nome curto do drill para mostrar e falar: tira "Aula 03 -", o nome do curso e rótulos como "Drill solo"
function nomeDrill(t, curso) {
  let s = String(t || '').replace(/^\s*(aula|v[ií]deo)\s*\d+\s*[-–.:]\s*/i, '').replace(/^\s*\d+\s*[.\-–)]\s*/, '');
  let p = s.split(/\s+[-–]\s+/).map((z) => z.trim()).filter(Boolean);
  const generico = /^(drills?|exerc[ií]cios?)(\s+(de\s+)?(solo|mobilidade))?$/i;
  if (p.length > 1) p = p.filter((z) => !generico.test(z)).length ? p.filter((z) => !generico.test(z)) : p;
  const c = String(curso || '').toLowerCase();
  while (p.length > 1 && (c.indexOf(p[0].toLowerCase()) >= 0 || /^(faixa\s+branca|camp)$/i.test(p[0]))) p.shift();
  s = p.join(' - ') || String(t || '');
  if (/[a-zà-ú]/i.test(s) && s === s.toUpperCase()) s = s.charAt(0) + s.slice(1).toLowerCase();
  return s;
}
function drillsBiblioteca() { return L.filter((x) => x.tipo.indexOf('drill-solo') >= 0).sort((a, b) => a.c.localeCompare(b.c) || a.t.localeCompare(b.t, 'pt', { numeric: true })); }
function drillsDicas() { return S.dicas.filter((d) => d.k === 'drill-solo'); }
function infoItem(it) {
  if (it.a) { const x = BYID.get(it.a); if (!x && !it.n) return null; return { nome: it.n || nomeDrill(x.t, x.c), x: x || null, ori: x ? nomeDrill(x.t, x.c) : '' }; }
  if (it.d) { const d = dicaPorId(it.d); if (!d && !it.n) return null; const x = d && d.refs.length ? BYID.get(d.refs[0].aula) : null; return { nome: it.n || (d ? curtoTxt(d.faca) : ''), x: x || null, d, ori: d ? curtoTxt(d.faca) : '', ts: x ? d.refs[0].ts : null }; }
  return { nome: it.n, x: null, ori: it.n };
}
function chaveItem(it) { return it.a ? 'a:' + it.a : it.d ? 'd:' + it.d : 'n:' + String(it.n || '').toLowerCase(); }
function noTreino(chave) { return S.cron.lista.some((it) => chaveItem(it) === chave); }
function cronThumb(x) {
  const M = META && META.mini, sp = x && M && x.th && M.img[x.th[0]];
  let img = '';
  if (sp) {
    const i = x.th[1], cols = Math.min(M.cols, sp.n), rows = Math.ceil(sp.n / M.cols);
    const px = cols > 1 ? (i % M.cols) / (cols - 1) * 100 : 0, py = rows > 1 ? Math.floor(i / M.cols) / (rows - 1) * 100 : 0;
    img = '<span class="bg" style="background-image:url(&quot;' + esc(sp.f) + '&quot;);background-size:' + cols * 100 + '% ' + rows * 100 + '%;background-position:' + px.toFixed(3) + '% ' + py.toFixed(3) + '%"></span>';
  }
  return '<span class="rthumb" aria-hidden="true">' + img + (x && dur(x) ? '<span class="tdur">' + dur(x) + '</span>' : '') + '</span>';
}
function linkVideo(x) {
  if (!x) return '';
  return (LOCAL ? '<button class="btn quiet" data-cr="ver" data-id="' + esc(x.id) + '">Ver vídeo</button>'
    : PC ? '<a class="btn quiet" href="' + urlNoPC(x.id) + '" target="_blank" rel="noopener">Abrir no PC</a>' : '') + botaoSemana(x.id);
}
function fmtSeg(s) { s = Math.round(s); const m = Math.floor(s / 60), r = s % 60; return m ? (r ? m + ' min ' + r + 's' : m + ' min') : r + 's'; }
// o drill tem aula para ver antes (só no PC com o servidor local, que toca o vídeo)
function temVideo(it) { return !!(LOCAL && S.cron.cfg.ver && it && it.x && tocaNoNavegador(it.x)); }
function totalSeg() { return S.cron.lista.some(infoItem) ? montarFases().total : 0; }
let CR_SORT = 5;
function vCrono() {
  const c = S.cron.cfg, lista = S.cron.lista, tot = totalSeg();
  const opc = (k, vals, fmt) => '<div class="chips">' + vals.map((v) => '<button class="chip" data-cr="cfg" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + (c[k] === v) + '">' + fmt(v) + '</button>').join('') + '</div>';
  let h = '<div class="sum"><div><b>Cronômetro de drill solo</b> <span class="note">trabalho, descanso, voz e bipes</span></div><a class="btn quiet" href="#treinos">← Treinos</a></div>';
  h += '<div class="box">' +
    '<div class="label" style="margin-top:2px">Trabalho em cada drill</div>' + opc('trab', [30, 45, 60, 90, 120, 180], fmtSeg) +
    '<div class="label">Descanso entre drills</div>' + opc('desc', [0, 10, 15, 20, 30, 60], (v) => (v ? fmtSeg(v) : 'Sem descanso')) +
    '<div class="label">Voltas na lista</div>' + opc('voltas', [1, 2, 3, 4], (v) => v + (v > 1 ? ' voltas' : ' volta')) +
    '<div class="row" style="margin-top:10px"><label class="opt"><input type="checkbox" data-cr="voz"' + (c.voz ? ' checked' : '') + '> Voz (fala o nome do drill)</label>' +
    '<label class="opt"><input type="checkbox" data-cr="bip"' + (c.bip ? ' checked' : '') + '> Bipes</label>' +
    '<button class="btn quiet" data-cr="testar">Testar som</button></div>' +
    (LOCAL ? '<div class="row" style="margin-top:6px"><label class="opt"><input type="checkbox" data-cr="ver"' + (c.ver ? ' checked' : '') + '> Ver a aula antes de cada drill</label>' +
      '<span class="note">o cronômetro para e mostra o vídeo; quando estiver pronto, toque em "Começar o drill" (só na 1ª volta)</span></div>' : '') +
    '</div>';
  // lista do treino
  const its = lista.map((it, i) => [it, infoItem(it), i]).filter(([, inf]) => inf);
  h += '<h2 class="h">Treino de hoje <span class="note">' + (its.length ? its.length + (its.length > 1 ? ' drills' : ' drill') + ' · ' + fmtSeg(tot) : 'vazio') + '</span></h2>';
  if (!its.length) h += '<p class="note">Escolha os drills abaixo, ou toque em "Sortear". O nome de cada drill é o que a voz vai falar; dá para trocar.</p>';
  else {
    h += '<div class="crlist">' + its.map(([it, inf, i], j) => '<div class="crit">' +
      '<span class="kn">' + (j + 1) + '</span>' + cronThumb(inf.x) +
      '<div class="crn"><input class="campo" data-crn="' + i + '" maxlength="60" value="' + esc(inf.nome) + '" aria-label="Nome do drill ' + (j + 1) + '">' +
      '<span class="note">' + esc(inf.x ? inf.x.c : inf.d ? 'Dica' : 'Escrito por você') + '</span>' + linkVideo(inf.x) + '</div>' +
      '<div class="ops"><button class="btn quiet" data-cr="sobe" data-i="' + i + '" aria-label="Subir"' + (j ? '' : ' disabled') + '>↑</button>' +
      '<button class="btn quiet" data-cr="desce" data-i="' + i + '" aria-label="Descer"' + (j < its.length - 1 ? '' : ' disabled') + '>↓</button>' +
      '<button class="btn quiet" data-cr="tira" data-i="' + i + '" aria-label="Tirar do treino">×</button></div></div>').join('') + '</div>';
    const comAula = its.some(([, inf]) => temVideo(inf));
    h += '<div class="row" style="gap:8px"><button class="btn primary crgo" data-cr="comecar">▶ Começar · ' + fmtSeg(tot) + (comAula ? ' + aulas' : '') + '</button><button class="btn quiet" data-cr="limpar">Limpar lista</button></div>';
  }
  // adicionar
  const bib = drillsBiblioteca(), dds = drillsDicas(), meus = S.cron.meus;
  h += '<h2 class="h">Adicionar drills</h2>';
  h += '<div class="row" style="gap:8px;margin:6px 0"><button class="btn" data-cr="sortear">🎲 Sortear</button><select id="crsn" aria-label="Quantos drills sortear">' +
    [3, 4, 5, 6, 8, 10].map((n) => '<option value="' + n + '"' + (n === CR_SORT ? ' selected' : '') + '>' + n + ' drills</option>').join('') + '</select><span class="note">troca a lista de hoje</span></div>';
  h += '<div class="label">Escrever um drill</div><div class="novo"><input class="campo" id="crnovo" maxlength="60" placeholder="Ex.: Fuga de quadril" aria-label="Nome de um drill"><button class="btn" data-cr="escrever">+ Pôr no treino</button></div>';
  const chip = (ch, rot, attrs) => '<button class="chip" ' + attrs + ' aria-pressed="' + noTreino(ch) + '">' + (noTreino(ch) ? '✓ ' : '+ ') + esc(rot) + '</button>';
  if (meus.length) h += '<div class="label">Escritos por você</div><div class="chips wrapdesk">' + meus.map((n, i) => chip('n:' + n.toLowerCase(), n, 'data-cr="meu" data-i="' + i + '"')).join('') + '</div>';
  if (dds.length) h += '<div class="label">Das suas Dicas (drill solo)</div><div class="chips wrapdesk">' + dds.map((d) => chip('d:' + d.id, curtoTxt(d.faca), 'data-cr="dica" data-id="' + esc(d.id) + '"')).join('') + '</div>';
  h += '<div class="label">Da biblioteca <small>' + bib.length + ' aulas de drill solo</small></div>';
  if (!bib.length) h += '<p class="note">Nenhuma aula marcada como drill solo.</p>';
  else h += '<ul class="crlib">' + bib.map((x) => { const ch = 'a:' + x.id, on = noTreino(ch); return '<li>' + cronThumb(x) +
    '<div><b>' + esc(nomeDrill(x.t, x.c)) + '</b><span class="note">' + esc(x.c) + '</span>' + linkVideo(x) + '</div>' +
    '<button class="btn' + (on ? '' : ' primary') + '" data-cr="aula" data-id="' + esc(x.id) + '" aria-pressed="' + on + '">' + (on ? '✓ No treino' : '+ Treino') + '</button></li>'; }).join('') + '</ul>';
  // histórico
  const hist = S.cron.hist, seg0 = segundaDe(hoje()), sem = hist.filter((x) => x.data >= seg0);
  h += '<h2 class="h">Histórico</h2>';
  if (!hist.length) h += '<p class="note">Os treinos feitos no cronômetro aparecem aqui.</p>';
  else {
    h += '<p class="note">Esta semana: ' + (sem.length ? sem.length + (sem.length > 1 ? ' treinos, ' : ' treino, ') + fmtSeg(sem.reduce((s, x) => s + x.seg, 0)) + ' de trabalho.' : 'nenhum treino ainda.') + '</p>';
    h += '<div class="log">' + hist.slice(-10).reverse().map((x) => '<div class="li"><div class="lh"><span>' + dataBR(x.data) + '</span><span class="lv">' + fmtSeg(x.seg) + '</span></div><span class="note">' + x.n + (x.n === 1 ? ' drill' : ' drills') + (x.ok ? '' : ' · parado antes do fim') + '</span></div>').join('') + '</div>';
  }
  return h;
}
// ---------------- Testado no treino ----------------
// Área própria (aberta pela aba Treinos): o que ele catalogou assistindo às aulas, para levar ao treino e organizar
// em categorias que ele mesmo cria. Cada dica tem tt (dia em que entrou) e ttc (ids das categorias, de S.ttcats).
const TT = { cat: '' }; // filtro: '' todas, '-' sem categoria, ou o id de uma categoria
let confirmaCat = { id: '', t: 0 };
function cartaoTestado() {
  const n = S.dicas.filter((d) => d.tt).length;
  return '<div class="decorar"><div><b>🥋 Testado no treino</b><p class="note">' +
    (n ? n + (n > 1 ? ' técnicas e dicas' : ' técnica ou dica') + ' tiradas das aulas, organizadas nas suas categorias.' : 'O que você cataloga assistindo às aulas (com "+ Dica ao lado") vem para cá, para levar ao treino e organizar do seu jeito.') +
    '</p></div><a class="btn primary" href="#testado">Abrir</a></div>';
}
function vTestado() {
  const todas = S.dicas.filter((d) => d.tt), cats = S.ttcats, ids = new Set(cats.map((c) => c.id));
  const catsDe = (d) => d.ttc.filter((k) => ids.has(k));
  if (TT.cat && TT.cat !== '-' && !ids.has(TT.cat)) TT.cat = '';
  const lista = todas.filter((d) => !TT.cat || (TT.cat === '-' ? !catsDe(d).length : d.ttc.indexOf(TT.cat) >= 0))
    .sort((a, b) => (a.tt < b.tt ? 1 : a.tt > b.tt ? -1 : a.criada < b.criada ? 1 : -1));
  const chip = (k, nome, n) => '<button class="chip" data-ttf="' + k + '" aria-pressed="' + (TT.cat === k) + '">' + esc(nome) + ' <small>' + n + '</small></button>';
  let h = '<div class="sum"><div><b>🥋 Testado no treino</b> <span class="note">' + todas.length + '</span></div><a class="btn quiet" href="#treinos">← Treinos</a></div>';
  h += '<p class="note">O que você catalogou assistindo às aulas vem para cá. Leve para o treino e organize nas categorias que quiser. Para trazer outra dica, abra ela em "Editar" e marque "Levar para Testado no treino".</p>';
  h += '<div class="box"><div class="label" style="margin-top:2px">Suas categorias</div>' +
    '<div class="chips ttfil">' + chip('', 'Todas', todas.length) + chip('-', 'Sem categoria', todas.filter((d) => !catsDe(d).length).length) +
    cats.map((c) => chip(c.id, c.nome, todas.filter((d) => d.ttc.indexOf(c.id) >= 0).length)).join('') + '</div>' +
    '<div class="novo"><input class="campo" id="ttnova" maxlength="40" placeholder="Ex.: Funcionou no rola, Preciso repetir, Para mostrar ao professor" aria-label="Nova categoria"><button class="btn" id="ttadd">+ Categoria</button></div>' +
    (TT.cat && TT.cat !== '-' ? '<div class="row" style="gap:8px;margin-top:8px"><button class="btn quiet" data-ttren="' + TT.cat + '">Renomear esta categoria</button><button class="btn quiet danger" data-ttdel="' + TT.cat + '">Apagar esta categoria</button></div>' : '') +
    '</div>';
  if (!todas.length) return h + '<div class="empty">Nada aqui ainda. Abra uma aula no PC, toque em "+ Dica ao lado" e salve: a dica vem para cá.</div>';
  if (!lista.length) return h + '<div class="empty">Nenhuma dica nesta categoria.</div>';
  return h + lista.map((d) => '<div class="ttitem">' + itemDica(d) +
    '<div class="ttcats" data-ttd="' + esc(d.id) + '"><span class="note">Entrou em ' + dataBR(d.tt).slice(0, 5) + ' · categorias:</span>' +
    (cats.length ? cats.map((c) => '<button class="chip" data-ttset="' + c.id + '" aria-pressed="' + (d.ttc.indexOf(c.id) >= 0) + '">' + esc(c.nome) + '</button>').join('') : '<span class="note">crie uma acima</span>') +
    '<button class="lk" data-ttrm="1">Tirar daqui</button></div></div>').join('');
}
function novaCategoria() {
  const el = document.getElementById('ttnova'), nome = el ? el.value.trim().replace(/\s+/g, ' ').slice(0, 40) : '';
  if (!nome) { if (el) el.focus(); return; }
  const igual = S.ttcats.find((c) => semAcento(c.nome) === semAcento(nome));
  if (igual) { TT.cat = igual.id; render(); return toast('Essa categoria já existe'); }
  let id = 'c-' + (semAcento(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'cat');
  while (S.ttcats.some((c) => c.id === id)) id += '-2';
  S.ttcats.push({ id, nome }); salvar(); render();
  const n = document.getElementById('ttnova'); if (n) n.focus();
}
function cliqueTestado(t) {
  const f = t.closest('[data-ttf]'); if (f) { TT.cat = f.dataset.ttf; return render(), true; }
  if (t.id === 'ttadd') return novaCategoria(), true;
  const set = t.closest('[data-ttset]');
  if (set) {
    const d = dicaPorId(set.closest('[data-ttd]').dataset.ttd); if (!d) return true;
    const i = d.ttc.indexOf(set.dataset.ttset); if (i >= 0) d.ttc.splice(i, 1); else d.ttc.push(set.dataset.ttset);
    salvar(); return render(), true;
  }
  const rm = t.closest('[data-ttrm]');
  if (rm) { const d = dicaPorId(rm.closest('[data-ttd]').dataset.ttd); if (d) { d.tt = ''; salvar(); render(); toast('Saiu do Testado no treino (continua em Dicas)'); } return true; }
  const ren = t.closest('[data-ttren]');
  if (ren) {
    const c = S.ttcats.find((x) => x.id === ren.dataset.ttren); if (!c) return true;
    const nome = (window.prompt('Novo nome da categoria:', c.nome) || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    if (nome && nome !== c.nome) { c.nome = nome; salvar(); render(); }
    return true;
  }
  const del = t.closest('[data-ttdel]');
  if (del) {
    const id = del.dataset.ttdel, c = S.ttcats.find((x) => x.id === id); if (!c) return true;
    if (confirmaCat.id !== id || Date.now() - confirmaCat.t > 4000) { confirmaCat = { id, t: Date.now() }; del.textContent = 'Toque de novo para apagar "' + c.nome + '"'; return true; }
    S.ttcats = S.ttcats.filter((x) => x.id !== id); S.dicas.forEach((d) => { d.ttc = d.ttc.filter((k) => k !== id); });
    TT.cat = ''; confirmaCat = { id: '', t: 0 }; salvar(); render(); toast('Categoria apagada (as dicas continuam aqui)');
    return true;
  }
  return false;
}
function cartaoCrono() {
  const sem = S.cron.hist.filter((x) => x.data >= segundaDe(hoje()));
  return '<div class="decorar"><div><b>⏱ Cronômetro de drill solo</b><p class="note">' +
    (sem.length ? 'Esta semana: ' + sem.length + (sem.length > 1 ? ' treinos, ' : ' treino, ') + fmtSeg(sem.reduce((s, x) => s + x.seg, 0)) + ' de trabalho.' : 'Monte uma lista de drills solo e treine com tempo, voz e bipes.') +
    '</p></div><a class="btn primary" href="#crono">Abrir cronômetro</a></div>';
}

// ---- som e voz ----
let AC = null;
function somLigar() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } }
function bip(freq, dura, atraso) {
  if (!S.cron.cfg.bip || !AC) return;
  try {
    const t0 = AC.currentTime + (atraso || 0), o = AC.createOscillator(), g = AC.createGain();
    o.type = 'square'; o.frequency.value = freq || 880;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dura || 0.15));
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + (dura || 0.15) + 0.05);
  } catch (e) { /* sem som */ }
}
function vozPt() { try { const vs = speechSynthesis.getVoices(); return vs.find((v) => /^pt[-_]BR/i.test(v.lang)) || vs.find((v) => /^pt/i.test(v.lang)) || null; } catch (e) { return null; } }
function falar(txt) {
  if (!S.cron.cfg.voz || !('speechSynthesis' in window)) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; const v = vozPt(); if (v) u.voice = v; u.rate = 1.05; speechSynthesis.speak(u); } catch (e) { /* sem voz */ }
}
if ('speechSynthesis' in window) { try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => {}; } catch (e) { /* nada */ } }
// tela acesa durante o treino (quando o navegador deixa)
let WL = null;
async function telaAcesa() {
  if (!TM) return;
  try {
    if (!('wakeLock' in navigator)) throw new Error('sem');
    WL = await navigator.wakeLock.request('screen'); TM.tela = 'ok';
    WL.addEventListener('release', () => { WL = null; });
  } catch (e) { TM.tela = 'nao'; }
  const el = document.getElementById('crtela');
  if (el) el.textContent = TM.tela === 'nao' ? 'Não consegui manter a tela acesa: aumente o tempo de bloqueio do celular antes de treinar.' : '';
}
function soltarTela() { if (WL) { WL.release().catch(() => {}); WL = null; } }
document.addEventListener('visibilitychange', () => { if (TM && !TM.acabou && document.visibilityState === 'visible' && !WL) telaAcesa(); });

// ---- motor ----
let TM = null;
function montarFases() {
  // fase "ver": o relógio para e mostra a aula do drill (1ª volta); depois vêm 10 s de preparação e o trabalho
  const c = S.cron.cfg, itens = S.cron.lista.map(infoItem).filter(Boolean), f = [];
  for (let v = 1; v <= c.voltas; v++) itens.forEach((it, i) => {
    if (v === 1 && temVideo(it)) { f.push({ tipo: 'ver', seg: 0, i, v }); f.push({ tipo: 'prep', seg: 10, i, v }); }
    else if (!f.length) f.push({ tipo: 'prep', seg: 10, i, v });
    else if (c.desc) f.push({ tipo: 'desc', seg: c.desc, i, v });
    f.push({ tipo: 'trab', seg: c.trab, i, v });
  });
  const antes = []; let s = 0; f.forEach((z) => { antes.push(s); s += z.seg; });
  return { itens, f, antes, total: s };
}
function cronComecar() {
  const m = montarFases();
  if (!m.itens.length) return toast('Ponha pelo menos um drill no treino.');
  somLigar();
  TM = Object.assign(m, { k: 0, fimEm: Date.now() + m.f[0].seg * 1000, pausa: null, ult: null, feito: 0, drills: 0, tela: '', acabou: false, parar: 0, espera: m.f[0].tipo === 'ver' });
  let el = document.getElementById('crono');
  if (!el) { el = document.createElement('div'); el.id = 'crono'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Cronômetro'); document.body.appendChild(el); }
  el.hidden = false; document.body.classList.add('travado');
  telaAcesa(); anunciar(); desenharCrono();
  TM.int = setInterval(tique, 200);
}
function nomeFase(z) { return z.tipo === 'prep' ? 'Prepare-se' : z.tipo === 'desc' ? 'Descanso' : z.tipo === 'ver' ? 'Assista à aula' : 'Trabalho'; }
function anunciar() {
  const z = TM.f[TM.k], it = TM.itens[z.i], ant = TM.f[TM.k - 1];
  if (z.tipo === 'ver') return falar((z.i ? 'Próximo: ' : 'Primeiro drill: ') + it.nome + '. Assista à aula.');
  if (z.tipo === 'prep') return falar('Prepare-se. ' + (ant && ant.tipo === 'ver' ? '' : 'Primeiro drill: ') + it.nome + '.');
  if (z.tipo === 'desc') { bip(660, 0.12); bip(660, 0.12, 0.2); return falar('Descanso. ' + (z.v > 1 && z.i === 0 ? 'Volta ' + z.v + '. ' : '') + 'Próximo: ' + it.nome + '.'); }
  bip(1046, 0.5);
  if (ant && ant.tipo === 'trab') setTimeout(() => falar(it.nome), 450); // sem descanso: o nome vem junto com o início
  else setTimeout(() => falar('Vai!'), 450);
}
function sairFase(restaMs) {
  const z = TM.f[TM.k];
  if (z.tipo === 'trab') { const fez = z.seg - Math.max(0, restaMs) / 1000; TM.feito += Math.max(0, fez); if (fez >= Math.min(10, z.seg / 2)) TM.drills++; }
}
function tique() {
  if (!TM || TM.acabou || TM.pausa != null || TM.espera) return;
  const agora = Date.now(); let n = 0;
  while (TM.fimEm <= agora) {
    sairFase(0); TM.k++; n++;
    if (TM.k >= TM.f.length) return cronFim(true);
    if (TM.f[TM.k].tipo === 'ver') { TM.espera = true; break; } // para o relógio até tocar em "Começar o drill"
    TM.fimEm += TM.f[TM.k].seg * 1000; TM.ult = null;
  }
  if (n) { anunciar(); desenharCrono(); }
  if (TM.espera) return;
  const s = Math.ceil((TM.fimEm - agora) / 1000), z = TM.f[TM.k];
  if (s !== TM.ult) {
    TM.ult = s;
    if (s <= 3 && s >= 1) bip(880, 0.12);
    else if (z.tipo === 'trab' && s === 10 && z.seg >= 30) falar('Dez segundos');
    else if (z.tipo === 'trab' && z.seg >= 90 && s === Math.round(z.seg / 2)) falar('Metade');
  }
  numeroCrono();
}
function numeroCrono() {
  const z = TM.f[TM.k], resta = TM.espera ? 0 : TM.pausa != null ? TM.pausa : Math.max(0, TM.fimEm - Date.now()), s = Math.ceil(resta / 1000);
  const n = document.getElementById('crnum'), b = document.getElementById('crbar');
  if (n) n.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  if (b) b.style.width = Math.min(100, (TM.antes[TM.k] + z.seg - resta / 1000) / TM.total * 100).toFixed(2) + '%';
}
// para o vídeo da fase "ver" (um vídeo tirado da tela continuaria tocando o som)
function pararVideoCrono() { const v = document.getElementById('crv'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } }
function desenharCrono() {
  const el = document.getElementById('crono'); if (!el || !TM) return;
  pararVideoCrono();
  if (!TM.acabou && TM.f[TM.k].tipo === 'ver') {
    const z = TM.f[TM.k], it = TM.itens[z.i], ini = it.ts != null ? it.ts : (it.x.ini || 0);
    el.className = 'crono ver';
    el.innerHTML = '<div class="cfase">Assista à aula</div>' +
      '<div class="cnome"><small>' + (z.i ? 'Próximo' : 'Primeiro') + ':</small> ' + esc(it.nome) + '</div>' +
      '<div class="cinfo">Drill ' + (z.i + 1) + ' de ' + TM.itens.length + ' · ' + esc(it.x.c) + '</div>' +
      '<video id="crv" class="cvid" controls autoplay playsinline src="/video?id=' + encodeURIComponent(it.x.id) + '#t=' + ini + '"></video>' +
      '<div class="csem">' + botaoSemana(it.x.id) + '</div>' +
      '<div class="cbarra"><i id="crbar"></i></div>' +
      '<div class="cacts"><button data-crx="pronto" class="cgo">▶ Começar o drill</button>' +
      '<button data-crx="parar">' + (Date.now() - TM.parar < 4000 ? 'Toque de novo' : '■ Parar') + '</button></div>' +
      '<p class="cinfo ctela">O tempo está parado. Assista quanto quiser; depois vêm 10 segundos para se preparar.</p>';
    numeroCrono();
    return;
  }
  if (TM.acabou) {
    el.className = 'crono fim';
    el.innerHTML = '<div class="cfase">' + (TM.ok ? 'Treino concluído' : 'Treino parado') + '</div>' +
      '<div class="cnome">' + fmtSeg(TM.feito) + ' de trabalho</div><div class="cinfo">' + TM.drills + (TM.drills === 1 ? ' drill feito' : ' drills feitos') + (TM.salvo ? ' · salvo no histórico' : '') + '</div>' +
      '<div class="cacts"><button data-crx="fechar">Fechar</button><button data-crx="denovo">Fazer de novo</button></div>';
    return;
  }
  const z = TM.f[TM.k], it = TM.itens[z.i], prox = TM.f.slice(TM.k + 1).find((y) => y.tipo === 'trab' && (y.i !== z.i || y.v !== z.v));
  const voltas = S.cron.cfg.voltas;
  el.className = 'crono ' + z.tipo + (TM.pausa != null ? ' pausado' : '');
  el.innerHTML = '<div class="cfase">' + (TM.pausa != null ? 'Pausado · ' : '') + nomeFase(z) + '</div>' +
    '<div class="cnum" id="crnum" aria-live="off"></div>' +
    '<div class="cnome">' + (z.tipo === 'trab' ? '' : '<small>' + (z.tipo === 'prep' ? (z.i || z.v > 1 ? 'Agora' : 'Primeiro') : 'Próximo') + ':</small> ') + esc(it.nome) + '</div>' +
    '<div class="cinfo">Drill ' + (z.i + 1) + ' de ' + TM.itens.length + (voltas > 1 ? ' · Volta ' + z.v + ' de ' + voltas : '') + '</div>' +
    (z.tipo === 'trab' && prox ? '<div class="cinfo">Depois: ' + esc(TM.itens[prox.i].nome) + '</div>' : '') +
    (it.x ? cronThumb(it.x) : '') +
    '<div class="cbarra"><i id="crbar"></i></div>' +
    '<div class="cacts"><button data-crx="pausa">' + (TM.pausa != null ? '▶ Continuar' : '⏸ Pausar') + '</button><button data-crx="pular">⏭ Pular</button>' +
    '<button data-crx="parar">' + (Date.now() - TM.parar < 4000 ? 'Toque de novo' : '■ Parar') + '</button></div>' +
    '<p class="cinfo ctela" id="crtela">' + (TM.tela === 'nao' ? 'Não consegui manter a tela acesa: aumente o tempo de bloqueio do celular antes de treinar.' : '') + '</p>';
  numeroCrono();
}
function cronFim(ok) {
  clearInterval(TM.int); soltarTela(); pararVideoCrono();
  if (TM.pausa == null && !ok) sairFase(TM.fimEm - Date.now());
  TM.acabou = true; TM.ok = ok;
  if (TM.feito >= 20) { S.cron.hist.push({ data: hoje(), seg: Math.round(TM.feito), n: TM.drills, ok }); S.cron.hist = S.cron.hist.slice(-200); salvar(); TM.salvo = true; }
  if (ok) { bip(1046, 0.25); bip(1318, 0.5, 0.3); falar('Treino concluído. Bom trabalho!'); } else if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) { /* nada */ } }
  desenharCrono();
}
function cronFechar() {
  if (TM && !TM.acabou) { clearInterval(TM.int); soltarTela(); }
  pararVideoCrono();
  TM = null;
  const el = document.getElementById('crono'); if (el) { el.hidden = true; el.innerHTML = ''; }
  document.body.classList.remove('travado');
  if (tab === 'crono' || tab === 'treinos') render();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-crx]'); if (!b || !TM) return;
  const k = b.dataset.crx;
  if (k === 'fechar') return cronFechar();
  if (k === 'denovo') { cronFechar(); return cronComecar(); }
  if (TM.acabou) return;
  if (k === 'pronto' || (k === 'pular' && TM.espera)) { // sai da aula: o relógio volta a andar
    TM.espera = false; TM.pausa = null; TM.k++; somLigar();
    if (TM.k >= TM.f.length) return cronFim(true);
    TM.fimEm = Date.now() + TM.f[TM.k].seg * 1000; TM.ult = null;
    anunciar(); return desenharCrono();
  }
  if (k === 'pausa') {
    if (TM.pausa != null) { TM.fimEm = Date.now() + TM.pausa; TM.pausa = null; somLigar(); falar('Continuando'); telaAcesa(); }
    else { TM.pausa = Math.max(0, TM.fimEm - Date.now()); falar('Pausado'); }
    return desenharCrono();
  }
  if (k === 'pular') {
    const resta = TM.pausa != null ? TM.pausa : TM.fimEm - Date.now();
    sairFase(resta); TM.k++;
    if (TM.k >= TM.f.length) return cronFim(true);
    if (TM.f[TM.k].tipo === 'ver') { TM.espera = true; TM.pausa = null; TM.ult = null; anunciar(); return desenharCrono(); }
    const seg = TM.f[TM.k].seg * 1000;
    if (TM.pausa != null) TM.pausa = seg; else TM.fimEm = Date.now() + seg;
    TM.ult = null; anunciar(); return desenharCrono();
  }
  if (k === 'parar') {
    // muda só o texto do botão (redesenhar a tela reiniciaria o vídeo da aula)
    if (Date.now() - TM.parar > 4000) { TM.parar = Date.now(); b.textContent = 'Toque de novo'; setTimeout(() => { if (TM && !TM.acabou && document.body.contains(b)) b.textContent = '■ Parar'; }, 4100); return; }
    return cronFim(false);
  }
});

// ---- tela de montar o treino ----
function addItem(it) {
  const ch = chaveItem(it), i = S.cron.lista.findIndex((o) => chaveItem(o) === ch);
  if (i >= 0) S.cron.lista.splice(i, 1);
  else if (S.cron.lista.length >= 30) { toast('No máximo 30 drills por treino.'); return; }
  else S.cron.lista.push(it);
  salvar(); render();
}
document.getElementById('main').addEventListener('click', (e) => {
  if (tab !== 'crono') return;
  const b = e.target.closest('[data-cr]'); if (!b) return;
  const k = b.dataset.cr, c = S.cron.cfg;
  if (k === 'cfg') { c[b.dataset.k] = +b.dataset.v; salvar(); return render(); }
  if (k === 'voz' || k === 'bip') { c[k] = b.checked; salvar(); return; }
  if (k === 'ver') { c.ver = b.checked; salvar(); return render(); }
  if (k === 'testar') { somLigar(); const vb = c.bip, vv = c.voz; c.bip = true; c.voz = true; bip(880, 0.12); bip(880, 0.12, 0.35); bip(1046, 0.5, 0.7); setTimeout(() => falar('Teste de som. Fuga de quadril.'), 1300); c.bip = vb; c.voz = vv; if (!('speechSynthesis' in window)) toast('Este navegador não tem voz; os bipes funcionam.'); return; }
  if (k === 'ver') return abrirPlayer(b.dataset.id, b);
  if (k === 'aula') return addItem({ a: b.dataset.id });
  if (k === 'dica') return addItem({ d: b.dataset.id });
  if (k === 'meu') { const n = S.cron.meus[+b.dataset.i]; if (n) addItem({ n }); return; }
  if (k === 'escrever') {
    const inp = document.getElementById('crnovo'), n = inp ? inp.value.trim().replace(/\s+/g, ' ').slice(0, 60) : '';
    if (!n) { if (inp) inp.focus(); return toast('Escreva o nome do drill.'); }
    if (S.cron.meus.every((m) => m.toLowerCase() !== n.toLowerCase())) S.cron.meus.push(n);
    if (!noTreino('n:' + n.toLowerCase())) return addItem({ n });
    salvar(); return render();
  }
  const i = +b.dataset.i, L2 = S.cron.lista;
  if (k === 'tira') { L2.splice(i, 1); salvar(); return render(); }
  if (k === 'sobe' || k === 'desce') {
    // anda até o vizinho válido (pula itens de aulas que sumiram da lista)
    const passo = k === 'sobe' ? -1 : 1; let j = i + passo;
    while (j >= 0 && j < L2.length && !infoItem(L2[j])) j += passo;
    if (j < 0 || j >= L2.length) return;
    const t = L2[i]; L2[i] = L2[j]; L2[j] = t; salvar(); return render();
  }
  if (k === 'limpar') { S.cron.lista = []; salvar(); return render(); }
  if (k === 'sortear') {
    const sel = document.getElementById('crsn'); CR_SORT = sel ? +sel.value : 5;
    const todos = drillsBiblioteca().map((x) => ({ a: x.id })).concat(drillsDicas().map((d) => ({ d: d.id })), S.cron.meus.map((n) => ({ n })));
    if (!todos.length) return toast('Não há drills para sortear.');
    for (let a = todos.length - 1; a > 0; a--) { const r = Math.floor(Math.random() * (a + 1)); const t = todos[a]; todos[a] = todos[r]; todos[r] = t; }
    S.cron.lista = todos.slice(0, CR_SORT); salvar(); render();
    return toast('Sorteei ' + S.cron.lista.length + ' drills');
  }
  if (k === 'comecar') return cronComecar();
});
document.getElementById('main').addEventListener('change', (e) => {
  if (tab !== 'crono') return;
  const t = e.target;
  if (t.dataset && t.dataset.crn !== undefined) {
    const it = S.cron.lista[+t.dataset.crn]; if (!it) return;
    const inf = infoItem(it), n = t.value.trim().replace(/\s+/g, ' ').slice(0, 60);
    if (!n || (inf && n === inf.ori && !it.n)) delete it.n; else if (inf && n === inf.ori) delete it.n; else it.n = n;
    salvar(); render();
  }
  if (t.id === 'crsn') CR_SORT = +t.value;
});
document.getElementById('main').addEventListener('keydown', (e) => {
  if (tab === 'testado' && e.key === 'Enter' && e.target.id === 'ttnova') { e.preventDefault(); return novaCategoria(); }
  if (tab !== 'crono' || e.key !== 'Enter') return;
  if (e.target.id === 'crnovo') { e.preventDefault(); document.querySelector('[data-cr="escrever"]').click(); }
  else if (e.target.dataset && e.target.dataset.crn !== undefined) { e.preventDefault(); e.target.blur(); }
});

// ---------------- Busca nos vídeos (só no PC: o servidor local procura nas transcrições) ----------------
let BQ = { q: '', r: null, carregando: false, erro: '', status: null };
let buscaOrdem = lsGet('buscaOrdem', 'rel');
function semAcento(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function destacar(txt, marcas) {
  const m = new Set((marcas || []).map(semAcento));
  return String(txt).split(/([0-9A-Za-zÀ-ÖØ-öø-ÿ]+)/).map((p, i) => (i % 2 && m.has(semAcento(p)) ? '<mark>' + esc(p) + '</mark>' : esc(p))).join('');
}
function vBusca() {
  let h = '<div class="sum"><div><b>Busca nos vídeos</b> <span class="note">no que os professores falam nas aulas</span></div></div>';
  if (!LOCAL) return h + '<div class="empty">A busca nos vídeos funciona no app do PC (Abrir Tatame.bat). No celular, vem depois.</div>';
  h += '<form id="bform" class="novo" role="search"><input type="search" class="campo" id="bq" maxlength="200" autocomplete="off" placeholder="Ex.: como travar o quadril quando ele tenta repor a guarda" value="' + esc(BQ.q) + '" aria-label="O que você procura">' +
    '<button class="btn primary" type="submit">Buscar</button></form>';
  const st = BQ.r || BQ.status;
  if (st) {
    const pc = st.total ? Math.round(st.feitos / st.total * 100) : 0;
    h += '<p class="note">Aulas transcritas: <b>' + st.feitos + '</b> de ' + st.total + ' vídeos (' + pc + '%). A busca só acha o que já foi transcrito; para transcrever mais, use <b>Transcrever curso.bat</b>.</p>';
  }
  if (BQ.carregando) return h + '<div class="empty">Procurando...</div>';
  if (BQ.erro) return h + '<div class="alert">' + esc(BQ.erro) + '</div>';
  if (!BQ.r) {
    return h + '<p class="note">Escreva a dúvida do jeito que você falaria. A busca entende sinônimos do Jiu-Jitsu (travar = matar = prender o quadril; raspagem = raspar = sweep) e acha também os cursos em inglês.</p>' +
      '<div class="chips wrapdesk">' + ['travar o quadril', 'defesa da omoplata', 'raspar quem é pesado', 'braço na frente do rosto', 'manter a postura na guarda fechada'].map((q) => '<button class="chip" data-bex="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>';
  }
  const r = BQ.r;
  if (!r.termos.length) return h + '<div class="empty">Escreva palavras do que você procura (posição, técnica, parte do corpo...).</div>';
  const corr = (r.corrigidos || []).length ? ' Corrigi: ' + r.corrigidos.map((c) => esc(c.de) + ' → <b>' + esc(c.para) + '</b>').join(', ') + '.' : '';
  const ign = (r.ignorados || []).length ? ' Não achei nas aulas: ' + esc(r.ignorados.join(', ')) + '.' : '';
  if (!r.aulas.length) return h + '<div class="empty">Nada encontrado para: <b>' + esc(r.termos.join(', ')) + '</b>.' + corr + ign + ' Tente menos palavras, ou transcreva mais cursos.</div>';
  h += '<p class="note">Procurei: <b>' + esc(r.termos.join(' · ')) + '</b> (com sinônimos).' + corr + ign + ' ' + r.achados + (r.achados === 1 ? ' trecho' : ' trechos') + ' em ' + r.aulas.length + (r.aulas.length === 1 ? ' aula' : ' aulas') + ', os mais certos primeiro.</p>';
  h += '<div class="row" style="margin:4px 0 6px"><div class="seg" role="group" aria-label="Organizar resultados">' +
    [['rel', 'Mais certos primeiro'], ['posetapa', 'Por posição e etapa']].map(([k, t]) => '<button data-bord="' + k + '" aria-pressed="' + (buscaOrdem === k) + '">' + t + '</button>').join('') + '</div></div>';
  const cartao = (a) => {
    const x = BYID.get(a.id); if (!x) return '';
    const visto = S.prog[x.id];
    return '<article class="card bres' + (visto ? ' done' : '') + '" data-id="' + esc(x.id) + '">' + miniatura(x, visto) +
      '<div class="body"><h3>' + esc(x.t) + '</h3><p class="src"><a href="#cursos" class="lc" data-abrecurso="' + esc(x.c) + '">' + esc(x.c) + '</a>' + (x.m ? ' · ' + esc(x.m) : '') + '</p>' +
      '<div class="tags">' + botaoFav(x.id) + botaoSemana(x.id, 'favb') + belt(x.f) + (visto ? '<span class="tag vis">vista em ' + dataBR(visto) + '</span>' : '') + '</div></div>' +
      '<div class="bhits">' + a.hits.map((t) => '<div class="bhit">' +
        '<button class="btn primary bplay" data-bv="' + esc(x.id) + '|' + Math.floor(t.ts) + '" title="Ver a partir daqui">▶ ' + tempo(t.ts) + '</button>' +
        '<p>' + destacar(t.txt, t.marcas) + '</p>' +
        '<div class="row bacts"><button class="btn quiet" data-bvlc="' + esc(x.id) + '|' + Math.floor(t.ts) + '">Abrir no VLC</button>' +
        '<button class="btn quiet" data-bdica="' + esc(x.id) + '|' + Math.floor(t.ts) + '|' + Math.ceil(t.fim) + '">+ Dica com este trecho</button></div></div>').join('') + '</div></article>';
  };
  if (buscaOrdem !== 'posetapa') return h + '<div class="blist">' + r.aulas.map(cartao).join('') + '</div>';
  // por posição e, dentro dela, por etapa; em cada etapa continua a ordem dos mais certos
  const porId = new Map(r.aulas.map((a) => [a.id, a]));
  const xs = r.aulas.map((a) => BYID.get(a.id)).filter(Boolean);
  h += '<p class="note">Aula de mais de uma posição aparece em cada uma.</p>';
  const gs = gruposPosicao(xs);
  return h + barraAbrir('busca', gs.length) + gs.map(([p, ys]) => {
    const et = ETAPAS.map(() => []);
    ys.forEach((y) => et[etapaDe(y)].push(y));
    const k = 'busca|' + p;
    return '<details class="pgrupo bpos" data-pgk="' + esc(k) + '"' + (POS_ABERTA[k] ? ' open' : '') + '><summary><h3>' + esc(POSL[p] || p) + '</h3>' +
      '<span class="kmeta">' + ys.length + (ys.length === 1 ? ' aula' : ' aulas') + '</span>' + resumoEtapas(ys) + '</summary>' +
      et.map((zs, i) => (zs.length ? '<h3 class="betapa">' + ETAPAS[i][0] + ' <span class="note">(' + zs.length + ')</span></h3><div class="blist">' + zs.map((z) => cartao(porId.get(z.id))).join('') + '</div>' : '')).join('') + '</details>';
  }).join('');
}
async function fazerBusca(q) {
  BQ.q = q; BQ.carregando = true; BQ.erro = ''; render();
  try {
    const r = await (await fetch('/api/busca?q=' + encodeURIComponent(q))).json();
    if (!r.ok) throw new Error(r.erro || 'erro');
    BQ.r = r; BQ.status = { feitos: r.feitos, total: r.total };
  } catch (e) { BQ.erro = 'O servidor local não respondeu. Abra o Tatame pelo "Abrir Tatame.bat".'; }
  BQ.carregando = false;
  if (tab === 'busca') { render(); window.scrollTo(0, 0); }
}
async function statusBusca() {
  if (!LOCAL || BQ.status) return;
  try { const r = await (await fetch('/api/busca?q=')).json(); if (r.ok) { BQ.status = { feitos: r.feitos, total: r.total }; if (tab === 'busca' && !BQ.r) render(); } } catch (e) { /* sem servidor */ }
}
document.getElementById('main').addEventListener('submit', (e) => {
  if (e.target.id !== 'bform') return;
  e.preventDefault();
  const q = document.getElementById('bq').value.trim();
  if (q) fazerBusca(q);
});
document.getElementById('main').addEventListener('click', (e) => {
  if (tab !== 'busca') return;
  const t = e.target;
  const ex = t.closest('[data-bex]');
  if (ex) return fazerBusca(ex.dataset.bex);
  const bo = t.closest('[data-bord]');
  if (bo) { buscaOrdem = bo.dataset.bord; lsSet('buscaOrdem', buscaOrdem); return render(); }
  const v = t.closest('[data-bv]');
  if (v) { const [id, ts] = v.dataset.bv.split('|'); return abrirPlayer(id, v, Math.max(0, +ts - 2)); }
  const vl = t.closest('[data-bvlc]');
  if (vl) { const [id, ts] = vl.dataset.bvlc.split('|'); return chamarLocal('/api/abrir', id, Math.max(0, +ts - 2)); }
  const d = t.closest('[data-bdica]');
  if (d) { const [id, ts, fim] = d.dataset.bdica.split('|'); abrirDica(null, id); DI.refs = [{ aula: id, ts: +ts, fim: +fim > +ts ? +fim : null }]; return redesenharDica(); }
});
if (LOCAL) { const tb = document.getElementById('tabbusca'); if (tb) tb.hidden = false; }

// ---------------- Capa do curso escolhida por você (imagem guardada no app publicado) ----------------
function normCapas(o) {
  const r = {};
  if (o && typeof o === 'object') Object.keys(o).forEach((k) => { if (k.length <= 200 && typeof o[k] === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(o[k])) r[k] = o[k]; });
  return r;
}
// Duas formas de guardar a capa:
//  - app do PC (localhost): o servidor grava em dados/capas e refaz as capas da lista (vai para o app publicado na próxima publicação);
//  - app publicado: imagem no armazenamento do artifact (assets), id em S.capas (vale na hora, no celular e no PC).
function podeCapa() { return LOCAL || !!ASSETS; }
function capaMinha(nome) { return LOCAL ? (META.capasEnviadas || []).indexOf(nome) >= 0 : !!S.capas[nome]; }
function capaDe(nome) {
  const minha = S.capas[nome];
  if (minha && !LOCAL) return '/_blob/' + minha;
  return (META.capas && META.capas[nome]) || '';
}
function botoesCapa(nome) {
  if (podeCapa()) return '<div class="row capabts"><label class="btn">📷 ' + (capaDe(nome) ? 'Trocar a capa' : 'Pôr uma capa') + '<input type="file" data-capacurso="' + esc(nome) + '" accept="image/jpeg,image/png,image/webp" hidden></label>' +
    (capaMinha(nome) ? '<button class="btn quiet" id="caparm">Voltar à capa original</button>' : '') + '<span class="note" id="capamsg" role="status"></span></div>';
  if (ASSETS_TENTOU) return '<p class="note capabts">O envio de imagens não está disponível nesta tela (só quem pode editar o app consegue enviar).</p>';
  return '';
}
function avisoCapa(m, qual) { const el = document.getElementById('capamsg'); if (el && !qual) el.textContent = m; else toast(m); }
function redesenharCursos() {
  if (tab !== 'cursos') return;
  const r2 = document.getElementById('listacursos');
  if (r2 && !CUR) r2.innerHTML = listaCursos(); else render();
}
async function enviarCapa(file, qual) {
  const nome = qual || CUR;
  if (!nome || !file || !podeCapa()) return;
  avisoCapa('Enviando a imagem...', qual);
  const img = await reduzirImagem(file);
  if (LOCAL) {
    try {
      const r = await (await fetch('/api/capa?curso=' + encodeURIComponent(nome), { method: 'POST', headers: { 'X-Tatame': '1', 'Content-Type': img.type || file.type || 'application/octet-stream' }, body: img })).json();
      if (!r.ok) return avisoCapa(r.erro || 'Não consegui salvar a capa.', qual);
      META.capas = META.capas || {}; META.capas[nome] = r.capa;
      META.capasEnviadas = (META.capasEnviadas || []).filter((c) => c !== nome).concat(nome);
      redesenharCursos(); toast('Capa trocada (salva na pasta do Tatame)');
    } catch (e) { avisoCapa('O servidor local não respondeu. Feche e abra o "Abrir Tatame.bat".', qual); }
    return;
  }
  try {
    const r = await ASSETS.upload(img);
    const antiga = S.capas[nome];
    S.capas[nome] = r.id; salvar();
    if (antiga && antiga !== r.id) apagarAssets([antiga]);
    redesenharCursos(); toast('Capa trocada');
  } catch (e) {
    const c = e && e.code;
    avisoCapa(c === 'unsupported_type' ? 'Esse formato não é aceito. Use JPG ou PNG.' : c === 'too_large' ? 'Imagem grande demais.' : c === 'rate_limited' ? 'Muitos envios seguidos; espere um pouco e tente de novo.' : 'Não consegui enviar a imagem' + (c ? ' (' + c + ')' : '') + '.', qual);
  }
}
document.getElementById('main').addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset && t.dataset.capacurso && t.files && t.files[0]) { enviarCapa(t.files[0], CUR === t.dataset.capacurso ? null : t.dataset.capacurso); t.value = ''; }
});
document.getElementById('main').addEventListener('click', async (e) => {
  if (e.target.id !== 'caparm' || !CUR) return;
  const nome = CUR;
  if (LOCAL) {
    try {
      const r = await (await fetch('/api/capa?curso=' + encodeURIComponent(nome) + '&tirar=1', { method: 'POST', headers: { 'X-Tatame': '1' } })).json();
      if (!r.ok) return avisoCapa(r.erro || 'Não consegui voltar a capa.');
      if (r.capa) META.capas[nome] = r.capa; else if (META.capas) delete META.capas[nome];
      META.capasEnviadas = (META.capasEnviadas || []).filter((c) => c !== nome);
      render(); return toast('Voltou a capa original');
    } catch (er) { return avisoCapa('O servidor local não respondeu.'); }
  }
  if (!S.capas[nome]) return;
  const id = S.capas[nome]; delete S.capas[nome]; salvar(); apagarAssets([id]); render(); toast('Voltou a capa original');
});

// ---------------- Início ----------------
function carregar() {
  return fetch('lessons.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((j) => {
    META = j; RAW = j.aulas; rebuild(); eqCache.clear(); CUR_AULAS = null; CUR_OUTRAS = null;
    semearDicas();
    aplicarPacotes();
    S.queue = S.queue.filter((id) => BYID.has(id));
    myf.value = S.myf;
    irPara(location.hash.slice(1) || 'foco');
    if (SESSAO && tab !== 'conta') carregarPerfil(); // já entrou antes: confere a sessão e traz nome e faixa
  });
}
carregar().catch(() => { document.getElementById('main').innerHTML = '<div class="empty">Não consegui carregar a lista de aulas (lessons.json). Recarregue a página.</div>'; });
iniciarSync();
iniciarAssets();
document.addEventListener('error', (e) => { if (e.target && e.target.classList && e.target.classList.contains('ytimg')) e.target.remove(); }, true);
