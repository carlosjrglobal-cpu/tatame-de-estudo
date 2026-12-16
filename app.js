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

function estadoVazio() { return { prog: {}, queue: [], ov: {}, cf: {}, myf: 'branca', dicas: [], dseed: false, imp: [], custom: { pos: {}, tec: {}, con: {}, tipo: {} }, curr: {}, fav: {}, capas: {}, cron: cronPadrao(), ttcats: [], crg: {}, pres: {}, planos: [], colet: [], mapas: [], mapaGeral: normMapa(null), fixos: [], t: 0 }; }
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
    .map((r) => { const a = seg(r.ts), z = seg(r.fim); return { aula: r.aula, ts: a, fim: z != null && a != null && z > a ? z : null, nome: String(r.nome || '').trim().slice(0, 80) }; }); // nome do trecho (13/12)
  return {
    id: d.id, k: KINDL[d.k] ? d.k : 'dica', imp: !!d.imp || d.k === 'trecho', // imp = "📌 Trecho importante" (12/12)
    sit: String(d.sit || '').slice(0, 300), faca: String(d.faca).slice(0, 2000), pq: String(d.pq || '').slice(0, 300),
    pos: arr(d.pos, POSL, 'pos'), fase: FASES[d.fase] ? d.fase : '', con: arr(d.con, CONL, 'con'), tec: arr(d.tec, TECL, 'tec'), tipo: arr(d.tipo, TIPOL, 'tipo'), star: false, // 01/12: ele tirou a dica-estrela e a revisão do app

    refs,
    orig: d.orig === 'treino' ? 'treino' : '', data: /^\d{4}-\d{2}-\d{2}$/.test(d.data || '') ? d.data : '', prof: String(d.prof || '').slice(0, 60), sei: !!d.sei,
    yt: Array.isArray(d.yt) ? d.yt.filter((y) => y && typeof y.v === 'string' && /^[A-Za-z0-9_-]{11}$/.test(y.v)).slice(0, YTMAX).map((y) => ({ v: y.v, t: seg(y.t) })) : [],
    img: Array.isArray(d.img) ? d.img.filter((x) => typeof x === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(x)).slice(0, 6) : [],
    liga: Array.isArray(d.liga) ? d.liga.filter((l) => l && typeof l.id === 'string' && l.id !== d.id).map((l) => ({ id: l.id, se: String(l.se || '').slice(0, 200) })).slice(0, 12) : [],
    mt: typeof d.mt === 'number' && d.mt > 0 ? d.mt : 0, // hora (ms) da última mudança: entre abas, vale a versão mais nova (12/12)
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
// Presença nos treinos (pedido do Carlos, 10/12): { 'AAAA-MM-DD': minutos no tatame } (0 = fui, tempo não anotado)
function normPres(v) {
  const r = {};
  if (v && typeof v === 'object') Object.keys(v).forEach((d) => { const m = Math.round(+v[d]); if (/^\d{4}-\d{2}-\d{2}$/.test(d) && m >= 0 && m <= 600) r[d] = m; });
  return r;
}
// aba Cronograma: o que ele já fez de cada cronograma — { idDoCronograma: { 'semana.treino.item': 'AAAA-MM-DD' } }
function normCrg(v) {
  const r = {};
  if (!v || typeof v !== 'object') return r;
  Object.keys(v).forEach((c) => {
    if (!/^[a-z0-9-]{3,60}$/.test(c) || !v[c] || typeof v[c] !== 'object') return;
    const m = {};
    Object.keys(v[c]).forEach((k) => { if (/^\d{1,2}\.\d{1,2}\.\d{1,3}$/.test(k) && /^\d{4}-\d{2}-\d{2}$/.test(v[c][k])) m[k] = v[c][k]; });
    if (Object.keys(m).length) r[c] = m;
  });
  return r;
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
  e.crg = normCrg(o.crg);
  e.pres = normPres(o.pres);
  e.planos = normPlanos(o.planos, e.custom);
  e.colet = normColet(o.colet, e.custom);
  e.mapas = normMapas(o.mapas, o.mapa);
  e.mapaGeral = normMapa(o.mapaGeral);
  if (Array.isArray(o.fixos)) e.fixos = [...new Set(o.fixos.filter((c) => typeof c === 'string' && c.trim()).map((c) => c.slice(0, 200)))].slice(0, 100); // cursos fixados no topo (13/12) // o que ele pôs direto no Mapa geral + as posições das bolinhas nele // 13/12: vários mapas com nome (antes era um só, S.mapa)
  e.t = +o.t || 0;
  return e;
}
let S = normalizar(lsGet('estado', null));
// Aulas marcadas (FICAM) ou desmarcadas (SAIU) nesta tela: não somem no clique; só saem quando você trocar de tela ou ligar "Esconder" de novo
const FICAM = new Set(), SAIU = new Map();
function limparFicam() { FICAM.clear(); SAIU.clear(); }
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
function temDados(e) { return Object.keys(e.prog).length || e.queue.length || Object.keys(e.ov).length || Object.keys(e.cf).length || e.dicas.length || Object.keys(e.curr).length || e.cron.lista.length || e.cron.hist.length || Object.keys(e.fav).length || Object.keys(e.capas).length || Object.keys(e.crg).length || Object.keys(e.pres).length || (e.planos || []).length || (e.colet || []).length || (e.mapas || []).length || (e.mapaGeral && e.mapaGeral.aulas.length) || (e.fixos || []).length; }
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
// 12/12: uma aba aberta ANTES de o app ser atualizado roda o código velho e, ao salvar, apaga campos novos (a marca 📌 sumiu assim).
// Agora a aba confere o app.js quando volta a ficar visível: se mudou, recarrega sozinha (ou avisa, se houver algo aberto para escrever).
let APP_ASS = '', APP_VELHA = false, APP_CONF = 0;
async function assinaturaApp() {
  try {
    if (LOCAL) { const t = await (await fetch('app.js', { cache: 'no-store' })).text(); let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return t.length + ':' + (h >>> 0); }
    if (!/^https?:$/.test(location.protocol) || window.claude) return '';
    const r = await fetch('app.js', { method: 'HEAD', cache: 'no-store' });
    return r.ok ? r.headers.get('etag') || r.headers.get('last-modified') || '' : '';
  } catch (e) { return ''; }
}
function recarregarSePuder() {
  if (DI || ED || PL || MC.tr || MC.modal || MC.dlg) { // tem algo aberto: não recarrega no meio, só avisa
    if (!document.getElementById('appvelha')) document.body.insertAdjacentHTML('beforeend', '<div id="appvelha" class="appvelha" role="alert">O Tatame foi atualizado. Salve o que está escrevendo e toque em <button class="btn primary" id="appreload">Recarregar</button></div>');
    return;
  }
  location.reload();
}
async function conferirVersaoApp() {
  if (APP_VELHA) return recarregarSePuder();
  if (!APP_ASS || Date.now() - APP_CONF < 4000) return;
  APP_CONF = Date.now();
  const a = await assinaturaApp();
  if (a && a !== APP_ASS) { APP_VELHA = true; recarregarSePuder(); }
}
assinaturaApp().then((a) => { APP_ASS = a; });
window.addEventListener('focus', conferirVersaoApp);
document.addEventListener('click', (e) => { if (e.target.id === 'appreload') location.reload(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { trazerDeOutraAba(); conferirVersaoApp(); } });
window.addEventListener('focus', () => { trazerDeOutraAba(); });
// junta o que outra aba salvou (fora) com o desta aba (meu): nada que existe em um dos dois se perde; no conflito vale o desta aba
function juntarEstados(fora, meu) {
  const r = Object.assign({}, meu);
  const ids = new Set(meu.dicas.map((d) => d.id));
  const deFora = new Map(fora.dicas.map((d) => [d.id, d]));
  r.dicas = meu.dicas.map((d) => { const f = deFora.get(d.id); return f && (f.mt || 0) > (d.mt || 0) ? f : d; }).concat(fora.dicas.filter((d) => !ids.has(d.id)));
  ['prog', 'fav', 'curr', 'ov', 'cf', 'capas', 'pres'].forEach((k) => { r[k] = Object.assign({}, fora[k], meu[k]); });
  r.queue = [...new Set(meu.queue.concat(fora.queue))];
  const plFora = new Map(fora.planos.map((p) => [p.id, p])), plMeus = new Set(meu.planos.map((p) => p.id));
  r.planos = meu.planos.map((p) => { const f = plFora.get(p.id); return f && (f.mt || 0) > (p.mt || 0) ? f : p; }).concat(fora.planos.filter((p) => !plMeus.has(p.id)));
  const coFora = new Map(fora.colet.map((p) => [p.id, p])), coMeus = new Set(meu.colet.map((p) => p.id));
  r.colet = meu.colet.map((p) => { const f = coFora.get(p.id); return f && (f.mt || 0) > (p.mt || 0) ? f : p; }).concat(fora.colet.filter((p) => !coMeus.has(p.id)));
  r.imp = [...new Set(meu.imp.concat(fora.imp))];
  const mpFora = new Map(fora.mapas.map((m) => [m.id, m])), mpMeus = new Set(meu.mapas.map((m) => m.id));
  r.fixos = [...new Set(meu.fixos.concat(fora.fixos))];
  r.mapaGeral = (fora.mapaGeral.mt || 0) > (meu.mapaGeral.mt || 0) ? fora.mapaGeral : meu.mapaGeral;
  r.mapas = meu.mapas.map((m) => { const f = mpFora.get(m.id); return f && (f.mt || 0) > (m.mt || 0) ? f : m; }).concat(fora.mapas.filter((m) => !mpMeus.has(m.id)));
  r.custom = {}; ['pos', 'tec', 'con', 'tipo'].forEach((g) => { r.custom[g] = Object.assign({}, fora.custom[g], meu.custom[g]); });
  const cids = new Set(meu.ttcats.map((c) => c.id));
  r.ttcats = meu.ttcats.concat(fora.ttcats.filter((c) => !cids.has(c.id)));
  r.crg = Object.assign({}, fora.crg); Object.keys(meu.crg).forEach((c) => { r.crg[c] = Object.assign({}, fora.crg[c], meu.crg[c]); });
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
    if (F.hide && S.prog[x.id] && !FICAM.has(x.id)) return false;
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
  const visto = S.prog[x.id], naFila = emAlgumPlano(x.id), pt = principalTipo(x);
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
      '<button class="q" data-a="q" aria-pressed="' + naFila + '">' + (naFila ? 'No plano' : '+ Plano') + '</button>' +
      '<button data-a="ed">Editar</button>' +
      '<button data-a="dica">+ Dica</button>' +
    '</div>' + (extra || '') + '</article>';
}
function linhaEquiv(x) {
  const y = equiv(x);
  if (!y) return '<div class="extra note">Nenhuma aula NO GI com a mesma posição e o mesmo tipo na biblioteca.</div>';
  return '<div class="extra"><span class="note">' + (y.mod === 'n' ? 'Equivalente NO GI' : 'Alternativa sem kimono (vale nas duas)') + ':</span> ' +
    '<span class="eqt">' + esc(y.t) + '</span> <span class="note">· ' + esc(y.c) + (dur(y) ? ' · ' + dur(y) : '') + '</span> ' +
    '<button class="btn quiet" data-a="qeq" data-eq="' + esc(y.id) + '">' + (emAlgumPlano(y.id) ? 'no plano' : '+ Plano') + '</button></div>';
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
      (limitar ? '<button class="btn quiet" data-addetapa="' + i + '|' + esc(pk) + '">+ Plano (' + xs.length + ')</button>' : '') + '</header>' +
      '<div class="list">' + xs.slice(0, lim).map((x) => (extra ? extra(x) : card(x))).join('') + '</div>' +
      (xs.length > lim ? '<button class="btn kmais" data-maiset="' + i + '|' + esc(pk) + '">Mostrar mais ' + (xs.length - lim) + '</button>' : '') + '</section>';
  });
  return '<div class="kanban">' + h + '</div>';
}
function vEtapas() {
  const a = ordenarPorEtapa(filtrar(false));
  const tot = a.reduce((s2, x) => s2 + (x.min || 0), 0), vistas = a.filter((x) => S.prog[x.id]).length;
  let h = '<div class="sum"><div><b>' + a.length + ' aulas</b> <span class="note">' + horas(tot) + ' de vídeo · ' + vistas + ' vistas</span></div>' +
    (a.length ? '<button class="btn primary" id="addall">Adicionar ao plano nesta ordem' + (a.length > LIM_SEMANA ? ' (as ' + LIM_SEMANA + ' primeiras)' : '') + '</button>' : '') + '</div>';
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
      (limitar ? '<button class="btn quiet" data-addpos="' + esc(p) + '">+ Plano: toda a posição nesta ordem (' + xs.length + ')</button>' : '') +
      blocosEtapa(ordenarPorEtapa(xs), extra, limitar, p) + '</details>';
  }).join('');
}
function vPosEtapas() {
  const a = filtrar(false);
  const tot = a.reduce((s2, x) => s2 + (x.min || 0), 0), vistas = a.filter((x) => S.prog[x.id]).length;
  let h = '<div class="sum"><div><b>' + a.length + ' aulas</b> <span class="note">' + horas(tot) + ' de vídeo · ' + vistas + ' vistas</span></div>' +
    (a.length ? '<button class="btn primary" id="addall">Adicionar ao plano nesta ordem' + (a.length > LIM_SEMANA ? ' (as ' + LIM_SEMANA + ' primeiras)' : '') + '</button>' : '') + '</div>';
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
    (a.length ? '<button class="btn primary" id="addall">Adicionar ao plano' + (a.length > LIM_SEMANA ? ' (as ' + LIM_SEMANA + ' primeiras)' : '') + '</button>' : '') + '</div>';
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
// Módulos com partes (abas no topo): Semana = fila de aulas + feedback do professor; Treinos = registros + dicas
function abasModulo(tit, abas, at) {
  return '<h2 class="h">' + tit + '</h2><div class="semabas" role="navigation" aria-label="Partes de ' + tit + '">' +
    abas.map(([t, nome, n]) => '<a href="#' + t + '"' + (t === at ? ' aria-current="page"' : '') + '>' + nome + (n ? ' <small>' + n + '</small>' : '') + '</a>').join('') + '</div>';
}
function abasSemana(at) { return abasModulo('Plano de estudo', [['planos', 'Meus planos', S.planos.length], ['coletaneas', '📚 Coletâneas', S.colet.length], ['dicas', 'Dicas', S.dicas.length], ['importantes', '📌 Dicas importantes', S.dicas.filter((d) => d.imp).length], ['semana', 'Fila de aulas', S.queue.length], ['cronograma', 'Feedback do professor']], at); }
function abasTreino() { return '<h2 class="h">Treinos</h2>'; } // 12/12: Dicas e Dicas importantes foram para o Plano de estudo
function abasPainel(at) { return abasModulo('Painel', [['painel', 'Onde você estudou'], ['vistas', 'Aulas vistas', Object.keys(S.prog).filter((id) => BYID.has(id)).length]], at); }
function vSemana() { return abasSemana('semana') + corpoDaLista(S.queue, ''); }
// lista que está aberta: a Fila de aulas ou um plano com nome (12/12)
function pidAberto() { return tab === 'plano' && planoPorId(PLA) ? PLA : ''; }
function listaAberta() { return listaDoPlano(pidAberto()); }
// busca dentro do plano aberto ou da Fila (16/12): digitando, ficam só as aulas que batem
let buscaPlano = '';
function corpoDaLista(ids, pid) {
  if (!ids.some((id) => BYID.has(id))) return mioloDaLista(ids, pid);
  return '<input type="search" id="pq" style="margin:10px 0 4px" placeholder="' + (pid ? 'Buscar neste plano' : 'Buscar na fila') + ': aula, curso, professor ou posição" value="' + esc(buscaPlano) + '" autocomplete="off" aria-label="' + (pid ? 'Buscar neste plano' : 'Buscar na fila') + '">' +
    '<div id="plres">' + mioloDaLista(ids, pid) + '</div>';
}
function mioloDaLista(ids, pid) {
  const todasAulas = ids.map((id) => BYID.get(id)).filter(Boolean), ps = buscaPlano.trim() && todasAulas.length ? palavrasBusca(buscaPlano) : [];
  const a = ps.length ? todasAulas.filter((x) => achaTodas(textoDaAula(x), ps)) : todasAulas;
  const cartaoSemana = (x) => {
    const tira = pid ? '<div class="row" style="margin-top:6px"><button class="btn quiet" data-tirapl="' + esc(x.id) + '">Tirar deste plano</button></div>' : '';
    if (F.mod !== 'nogi' || x.mod !== 'k') return card(x, tira || undefined);
    const y = equiv(x);
    const av = '<div class="aviso"><strong>Depende de lapela ou pegada no kimono.</strong> ' +
      (y ? 'Alternativa: <b>' + esc(y.t) + '</b> <span class="note">· ' + esc(y.c) + '</span> <button class="btn quiet" data-a="troca" data-eq="' + esc(y.id) + '">Trocar por esta</button>'
         : 'Não achei uma aula NO GI com a mesma posição e o mesmo tipo.') + '</div>';
    return card(x, av + tira);
  };
  // buscando: só o resultado, sem os números, os gráficos e os botões que mexem na lista inteira
  if (ps.length) {
    if (!a.length) return '<div class="empty">Nenhuma aula ' + (pid ? 'deste plano' : 'da fila') + ' com "' + esc(buscaPlano.trim()) + '".</div>';
    return '<p class="note" role="status"><b>' + a.length + '</b> de ' + todasAulas.length + (todasAulas.length === 1 ? ' aula' : ' aulas') + '</p><div class="list">' + a.map(cartaoSemana).join('') + '</div>';
  }
  const tot = a.reduce((s, x) => s + (x.min || 0), 0), vistas = a.filter((x) => S.prog[x.id]).length;
  let h = '<div class="row" style="margin:6px 0 4px"><div class="seg" role="group" aria-label="Ordem da fila">' + [['fila', 'Na ordem em que entraram'], ['etapas', 'Por etapa'], ['posetapa', 'Por posição e etapa']].map(([k, t]) => '<button data-semord="' + k + '" aria-pressed="' + (semOrdem === k) + '">' + t + '</button>').join('') + '</div></div>' +
    '<p class="note">' + (semOrdem === 'etapas' ? 'Fundamentos e conceitos, raspagem, defesa, passagem e depois o resto.' : semOrdem === 'posetapa' ? 'Cada posição em um bloco e, dentro dela, as etapas. Aula de mais de uma posição aparece em cada uma.' : 'As aulas que você separou no Foco, na ordem em que entraram.') + '</p>';
  h += '<div class="tiles"><div class="tile"><b>' + a.length + '</b><span>' + (pid ? 'aulas no plano' : 'aulas na fila') + '</span></div><div class="tile"><b>' + vistas + '</b><span>já vistas</span></div><div class="tile"><b>' + horas(tot) + '</b><span>tempo total</span></div></div>';
  if (!a.length && pid) return h + '<div class="empty">Este plano ainda não tem aulas. Em qualquer aula, toque em <b>+ Plano</b> e escolha este plano.</div>';
  if (!a.length) return h + '<div class="empty">A fila está vazia. No Foco, escolha uma posição e toque em "+ Plano" ou "Adicionar ao plano".<br>Ou, em <a href="#cronograma">Feedback do professor</a>, escreva o que o professor pediu e escolha os vídeos.</div>';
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
  h += '<div class="row" style="margin-bottom:10px"><button class="btn" id="clrdone"' + (vistas ? '' : ' disabled') + '>Tirar as vistas (' + vistas + ')</button><button class="btn danger" id="clrall">' + (pid ? 'Esvaziar o plano' : 'Limpar a fila') + '</button></div>';
  h += semOrdem === 'etapas' ? blocosEtapa(ordenarPorEtapa(a), cartaoSemana, false) : semOrdem === 'posetapa' ? blocosPosEtapa(a, cartaoSemana, false, pid ? 'plano' : 'semana') : '<div class="list">' + a.map(cartaoSemana).join('') + '</div>';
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
  // 13/12 (pedido do Carlos): cursos fixados ficam no topo, na ordem em que ele fixou
  const fixos = S.fixos.map((n) => cs.find((c) => c.nome === n)).filter(Boolean), resto = cs.filter((c) => S.fixos.indexOf(c.nome) < 0);
  if (!fixos.length) return cartoesCursos(cs);
  return '<h3 class="cfixh">📌 Fixados <span class="note">(' + fixos.length + ')</span></h3>' + cartoesCursos(fixos, true) +
    (resto.length ? '<h3 class="cfixh">Todos os cursos</h3>' + cartoesCursos(resto) : '');
}
function botaoFixar(nome, cls) {
  const on = S.fixos.indexOf(nome) >= 0;
  return '<button type="button" class="' + (cls || 'cfix') + '" data-fixar="' + esc(nome) + '" aria-pressed="' + on + '" title="' + (on ? 'Tirar do topo' : 'Fixar no topo') + '" aria-label="' + (on ? 'Tirar do topo: ' : 'Fixar no topo: ') + esc(nome) + '">' + (cls ? (on ? '📌 Fixado no topo' : '📌 Fixar no topo') : '📌') + '</button>';
}
function cartoesCursos(cs, fixados) {
  return '<div class="cursos' + (fixados ? ' fixados' : '') + '">' + cs.map((c, i) => {
    const mod = c.mods.n === c.aulas.length ? 'NO GI' : c.mods.k > c.aulas.length / 2 ? 'Kimono' : '';
    const capa = capaDe(c.nome);
    return '<div class="cwrap"><button class="curso" data-curso="' + esc(c.nome) + '">' +
      (capa ? '<span class="capa"><img src="' + esc(capa) + '" alt="" loading="lazy" decoding="async"></span>' : '<span class="thumb">' + fundoMini(c.aulas[0]) + '</span>') +
      '<span><b class="cursonome">' + esc(c.nome) + '</b><span class="meta">' + belt(c.f) + '<span>' + c.aulas.length + ' aulas · ' + horas(c.min) + '</span>' +
      (mod ? '<span class="tag mod ' + (mod === 'NO GI' ? 'n' : 'k') + '">' + mod + '</span>' : '') + (c.novas ? '<span class="tag nova">' + (c.novas === c.aulas.length ? 'Novo' : c.novas + ' novas') + '</span>' : '') + '</span></span>' +
      '<span class="pg">' + barraProgresso(c.d, c.aulas.length) + '</span></button>' + botaoFixar(c.nome) +
      (fixados && cs.length > 1 ? '<span class="cmove">' + (i > 0 ? '<button type="button" data-fixmov="' + esc(c.nome) + '|-1" title="Subir" aria-label="Subir ' + esc(c.nome) + '">↑</button>' : '') + (i < cs.length - 1 ? '<button type="button" data-fixmov="' + esc(c.nome) + '|1" title="Descer" aria-label="Descer ' + esc(c.nome) + '">↓</button>' : '') + '</span>' : '') + '</div>';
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
    '<div class="pg">' + barraProgresso(c.d, c.aulas.length) + '</div>' + botoesCapa(nome) + '<p style="margin:8px 0 0">' + botaoFixar(nome, 'btn') + '</p>' +
    '<div class="row" style="gap:8px 12px"><span class="note">' + c.aulas.length + ' aulas · ' + horas(c.min) + ' de vídeo</span>' +
    '<label class="opt">Faixa do curso <select id="curfx">' + Object.keys(FAIXAS).map((f) => '<option value="' + f + '"' + (c.f === f ? ' selected' : '') + '>' + FAIXAS[f] + '</option>').join('') + '</select></label></div>' +
    '<div class="row" style="margin-top:10px;gap:8px">' + (naoVistas ? '<button class="btn primary" id="curadd">Adicionar ao plano as ' + naoVistas + ' não vistas</button>' : '<span class="note">Todas as aulas já estão vistas ou no plano.</span>') +
    '<label class="opt"><input type="checkbox" id="fhide"' + (F.hide ? ' checked' : '') + '> Esconder assistidas</label></div>' +
    (pend.length ? '<div class="alert" style="margin-top:10px"><strong>Pendências no índice:</strong> ' + pend.map((p) => esc((p.m && p.m !== '-' ? p.m + ': ' : '') + p.a)).join('; ') + '</div>' : '') + '</div>';
  // módulos na ordem da pasta
  const mods = new Map();
  c.aulas.forEach((x) => { const k = x.m || ''; if (!mods.has(k)) mods.set(k, []); mods.get(k).push(x); });
  for (const [m, xs] of mods) {
    const vis = F.hide ? xs.filter((x) => !S.prog[x.id] || FICAM.has(x.id)) : xs;
    const d = xs.filter((x) => S.prog[x.id]).length;
    h += '<div class="dia"><h3 style="text-transform:none">' + esc(m || 'Aulas fora de módulo') + '</h3><span>' + d + '/' + xs.length + ' vistas · ' + fmtMin(xs.reduce((s, x) => s + (x.min || 0), 0)) + '</span></div>';
    h += vis.length ? '<div class="list">' + vis.map((x) => card(x)).join('') + '</div>' : '<p class="note">Todas as aulas deste módulo já foram vistas.</p>';
  }
  return h;
}
function abrirCurso(nome) {
  CUR = nome; lsSet('curso', CUR); limparFicam();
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
  const dt = (x) => S.prog[x.id] || SAIU.get(x.id);
  const a = L.filter((x) => dt(x)).sort((p, q) => (dt(q) > dt(p) ? 1 : dt(q) < dt(p) ? -1 : 0));
  const reais = a.filter((x) => S.prog[x.id]);
  const mins = reais.reduce((s, x) => s + (x.min || 0), 0), sete = reais.filter((x) => diasDesde(S.prog[x.id]) < 7).length;
  let h = abasPainel('vistas') + '<p class="note">Tudo o que você marcou com <b>Assisti</b>, do dia mais recente para o mais antigo. Para desmarcar, toque em <b>✓ Vista</b>.</p>';
  const nf = nFav();
  h += '<div class="decorar"><div><b>★ Favoritas</b><p class="note">' + (nf ? nf + (nf > 1 ? ' aulas favoritas' : ' aula favorita') + '. Veja no Foco, com todos os filtros (posição, fase, tipo...).' : 'Toque em ☆ Favoritar numa aula para guardar aqui. Depois, filtre no Foco.') + '</p></div>' + (nf ? '<button class="btn primary" id="verfav">Ver favoritas</button>' : '') + '</div>';
  h += '<div class="tiles"><div class="tile"><b>' + reais.length + '</b><span>aulas vistas</span></div><div class="tile"><b>' + horas(mins) + '</b><span>tempo estudado</span></div><div class="tile"><b>' + sete + '</b><span>nos últimos 7 dias</span></div></div>';
  if (!a.length) return h + '<div class="empty">Nenhuma aula marcada ainda. No Foco ou no Plano de estudo, toque em "Assisti" depois de ver uma aula.</div>';
  const dias = new Map();
  a.forEach((x) => { const d = dt(x); if (!dias.has(d)) dias.set(d, []); dias.get(d).push(x); });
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
  let h = abasPainel('painel');
  h += '<div class="tiles"><div class="tile"><b>' + vistas.length + '</b><span>de ' + L.length + ' aulas vistas</span></div><div class="tile"><b>' + horas(mins) + '</b><span>tempo estudado</span></div><div class="tile"><b>' + sete + '</b><span>aulas nos últimos 7 dias</span></div></div>';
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
  {"id":"recupera-2026-12-12-imp","aviso":"dica voltou a ser 📌 Trecho importante (uma aba antiga tinha apagado a marca)","dicas":[],"importantes":["dmxktieru8m0y"]},
  {"id":"recupera-2026-12-01","aviso":"registro(s) recuperado(s): a dica de defesa de armlock que tinha sumido","dicas":[{"id":"dmx5fpxvhqudz","tt":"2026-12-01","k":"tecnica","sit":"Defesa de armlock na guarda fechada passando a guarda","faca":"Defesa de arm lock na guarda fechada passando a guarda. \n\n*Primeiro princípio*:\nele quer esticar meu braço, certo? Então esse braço sempre vai vir na dobra do bíceps \n\n*Segundo princípio*\n\nquando ele passa a perna, ele vai forçar pra trás. Se eu ficar ajoelhado, a chance de eu cair é muito grande, tá? Então vou fazer em único movimento, tá? Essa dobra do braço aqui e a perna, elas têm que subir simultaneamente na hora que ele passa a perna. \n\nTerceiro \nAgora um detalhe muito importante é o polegar dentro da gola, certo?  Vou começar a pôr toda a pressão, todo o meu peso no pescoço.\n\ntranco pra remover braço pego","pq":"","pos":["guarda-fechada"],"fase":"defesa","con":[],"tec":["armlock"],"tipo":["passagem","defesa"],"star":false,"refs":[{"aula":"ppl4ICzss","ts":10,"fim":108}],"orig":"","data":"","prof":"","sei":false,"yt":[],"img":[],"liga":[],"cx":0,"prox":"","criada":"2026-12-01"}],"prog":{"ppl4ICzss":"2026-12-01","puc2PmC36":"2026-12-01"},"fav":{"yHiFE0b3s":"2026-12-01"},"curr":{"df-armlock":"a"}},
  // 11/12: histórico de check-ins da academia (26 treinos de Jiu-Jitsu, 12/09 a 09/12). O tempo de cada um ele anota no calendário.
  {"id":"checkins-academia-2026-12-11","aviso":"treinos do check-in da academia entraram no calendário","dicas":[],"pres":{"2026-12-09":0,"2026-12-02":0,"2026-11-27":0,"2026-11-25":0,"2026-11-18":0,"2026-11-16":0,"2026-11-14":0,"2026-11-10":0,"2026-11-07":0,"2026-11-02":0,"2026-10-30":0,"2026-10-28":0,"2026-10-23":0,"2026-10-21":0,"2026-10-19":0,"2026-10-16":0,"2026-10-09":0,"2026-10-07":0,"2026-10-06":0,"2026-10-02":0,"2026-09-30":0,"2026-09-25":0,"2026-09-23":0,"2026-09-16":0,"2026-09-14":0,"2026-09-12":0}}];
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
    if (p.importantes) p.importantes.forEach((id) => { const d = dicaPorId(id); if (d && !d.imp) { d.imp = true; d.mt = Date.now(); n++; } });
    if (p.pres) Object.keys(p.pres).forEach((k) => { if (!(k in S.pres)) { S.pres[k] = p.pres[k]; n++; } });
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
  if (d.imp) t.push('<span class="tag kind">📌 Trecho importante</span>');
  d.tipo.forEach((k) => t.push('<span class="tag">' + esc(rotulo('tipo', k)) + '</span>'));
  d.pos.forEach((p) => t.push('<span class="tag">' + esc(rotulo('pos', p)) + '</span>'));
  if (d.fase) t.push('<span class="tag">' + FASES[d.fase] + '</span>');
  d.tec.forEach((k) => t.push('<span class="tag tec">' + esc(rotulo('tec', k)) + '</span>'));
  d.con.forEach((k) => t.push('<span class="tag con">' + esc(rotulo('con', k)) + '</span>'));
  return t.join('');
}
function trechoTxt(d) { return d.ts == null ? '' : tempo(d.ts) + (d.fim != null ? '–' + tempo(d.fim) : ''); }
// nome + tempo do trecho, já escapado: "Entrada pela aranha · 3:10–4:20"
function trechoRot(r) { const t = trechoTxt(r); return r.nome ? esc(r.nome) + (t ? ' · ' + t : '') : t; }
const PREV = new Set(); // prévias abertas: "idDaDica|n" ou "ed|n" (janela)
// na janela, a prévia usa os tempos que estão digitados (mesmo antes de salvar)
function refAtual(r) { if (r.tsTxt === undefined) return r; const a = parseTempo(r.tsTxt), z = parseTempo(r.fimTxt); return { aula: r.aula, ts: a, fim: z != null && a != null && z > a ? z : null, nome: r.nome || '' }; }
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
  return '<li class="ref">' + pv.botao + '<div>' + (r.ts != null || r.nome ? '<b>' + trechoRot(r) + '</b> · ' : '') + '<a href="#cursos" class="lc" data-abrecurso="' + esc(x.c) + '">' + esc(x.t) + '</a>' +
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
// Busca da Nova dica (13/12): puxa um trecho já salvo (coletâneas, dicas, 📌 importantes) ou liga uma aula
const BESC = [['tudo', 'Tudo'], ['colet', '📚 Coletâneas'], ['imp', '📌 Importantes'], ['dicas', 'Dicas'], ['aulas', 'Aulas']];
function resultadosAula() {
  const onde = DI.bq || 'tudo', q = semAcento(DI.busca).trim(), ps = palavrasBusca(DI.busca);
  let h = '<div class="chips bqesc" role="group" aria-label="Onde buscar">' + BESC.map(([k, t]) => '<button type="button" class="chip" data-bq="' + k + '" aria-pressed="' + (onde === k) + '">' + t + '</button>').join('') + '</div>';
  let col = null;
  if (onde === 'colet') {
    if (!S.colet.length) return h + '<p class="note">Você ainda não tem coletâneas. Crie uma em "📚 Salvar nas coletâneas", mais abaixo.</p>';
    col = S.colet.find((c) => c.id === DI.bcol) || null;
    h += '<div class="chips" aria-label="Coletâneas">' + S.colet.map((c) => '<button type="button" class="chip" data-bqcol="' + esc(c.id) + '" aria-pressed="' + (!!col && col.id === c.id) + '">' + esc(c.nome) + ' <small>' + c.itens.length + '</small></button>').join('') + '</div>';
    if (!col) return h + '<p class="note">Escolha uma coletânea para ver os trechos dela.</p>';
  }
  if (onde === 'tudo' && q.length < 2) return h + '<p class="note">Digite pelo menos 2 letras: nome do trecho, texto da dica, aula, curso ou professor. Ou escolha onde buscar acima.</p>';
  if (onde === 'aulas' && q.length < 2) return h + '<p class="note">Digite pelo menos 2 letras do título, do curso ou do professor. Sem "de" e "até", a aula inteira fica ligada.</p>';
  let out = '';
  if (onde !== 'aulas') {
    const montar = (ps) => {
    const ds = S.dicas.filter((d) => d.id !== DI.id && (onde !== 'imp' || d.imp) && (!col || col.itens.indexOf(d.id) >= 0));
    const ja = new Set(DI.refs.map((o) => { const a = refAtual(o); return a.aula + '|' + a.ts + '|' + a.fim; }));
    const itens = [];
    ds.forEach((d) => {
      const cs = emColetaneas(d.id).map((c) => c.nome), base = textoDaDica(d) + ' ' + textoBusca(cs.join(' '));
      const marca = (d.imp ? '📌 ' : '') + (cs.length ? '📚 ' + cs.join(', ') + ' · ' : '') + 'dica: ' + curto(d);
      const perto = d.pos.some((p) => DI.pos.indexOf(p) >= 0) ? 1 : 0;
      const okTxt = !ps.length || achaTodas(base, ps);
      d.yt.forEach((y, i) => {
        if (!okTxt) return;
        const tem = DI.yt.some((o) => o.v === y.v && (o.t || 0) === (y.t || 0));
        itens.push({ tr: 1, perto, html: '<li>' + (tem ? '<span class="btn" aria-disabled="true">✓ Já está</span>' : '<button type="button" class="btn" data-rpuxayt="' + esc(d.id) + '|' + i + '">+ Puxar</button>') +
          '<span><b>▶ YouTube' + (y.t ? ' · ' + tempo(y.t) : '') + '</b> · youtu.be/' + esc(y.v) + ' <span class="note">· ' + esc(marca) + '</span></span></li>' });
      });
      if (!d.refs.length) {
        if (d.yt.length || DI.liga.some((l) => l.id === d.id)) return;
        if (!ps.length || achaTodas(base, ps)) itens.push({ tr: 0, perto, html: '<li><button type="button" class="btn" data-rliga="' + esc(d.id) + '" title="Ligar esta dica em Daqui vai para">→ Conectar</button><span><b>' + esc(curto(d)) + '</b> <span class="note">· ' + esc((d.imp ? '📌 ' : '') + (cs.length ? '📚 ' + cs.join(', ') + ' · ' : '') + 'dica sem trecho de aula') + '</span></span></li>' });
        return;
      }
      d.refs.forEach((o, i) => {
        const v = BYID.get(o.aula); if (!v) return;
        if (ps.length && !achaTodas(base + ' ' + textoDaAula(v), ps)) return;
        const rot = trechoRot(o) || 'Aula inteira', tem = ja.has(o.aula + '|' + o.ts + '|' + o.fim);
        itens.push({ tr: 1, perto, html: '<li>' + (tem ? '<span class="btn" aria-disabled="true">✓ Já está</span>' : '<button type="button" class="btn" data-rpuxa="' + esc(d.id) + '|' + i + '">+ Puxar</button>') +
          '<span><b>' + rot + '</b> · ' + esc(v.t) + ' <span class="note">· ' + esc(marca) + '</span></span></li>' });
      });
    });
    itens.sort((a, b) => (b.tr - a.tr) || (b.perto - a.perto));
    return itens; };
    let itens = montar(ps);
    if (!itens.length && ps.length && (onde === 'colet' || onde === 'imp')) { const todos = montar([]); if (todos.length) { out += '<p class="note">Nada com "' + esc(DI.busca.trim()) + '" aqui. Mostrando todos os trechos.</p>'; itens = todos; } }
    if (itens.length) out += (onde === 'tudo' ? '<div class="label" style="margin-top:6px">Trechos das suas dicas</div>' : '') + '<ul class="rres">' + itens.slice(0, 12).map((o) => o.html).join('') + '</ul>' +
      (itens.length > 12 ? '<p class="note">Mais ' + (itens.length - 12) + '. Digite mais palavras para achar.</p>' : '');
    else if (onde !== 'tudo') out += '<p class="note">' + (ps.length ? 'Nenhum trecho com essas palavras aqui.' : onde === 'imp' ? 'Nenhuma dica marcada como 📌 Trecho importante.' : onde === 'colet' ? 'Esta coletânea ainda não tem dicas.' : 'Nenhuma dica ainda.') + '</p>';
  }
  if (onde === 'tudo' || onde === 'aulas') {
    const rA = L.filter((x) => achaTodas(textoDaAula(x), ps));
    if (rA.length) out += (onde === 'tudo' ? '<div class="label" style="margin-top:6px">Aulas</div>' : '') + '<ul class="rres">' + rA.slice(0, 8).map((x) => '<li><button type="button" class="btn" data-radd="' + esc(x.id) + '">Ligar</button><span><b>' + esc(x.t) + '</b> <span class="note">· ' + esc(x.c) + (dur(x) ? ' · ' + dur(x) : '') + '</span></span></li>').join('') + '</ul>' +
      (rA.length > 8 ? '<p class="note">Mais ' + (rA.length - 8) + ' aulas. Digite mais palavras para achar.</p>' : '');
  }
  return h + (out || '<p class="note">Nada encontrado com essas palavras.</p>');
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
    '<button class="btn quiet sei" data-da="sei" aria-pressed="' + d.sei + '">' + (d.sei ? '✓ Sei fazer' : 'Sei fazer?') + '</button>' + botaoColet(d) + '</div>' +
    '</div></article>';
}
function ultimoProf() { const t = S.dicas.filter((o) => o.orig === 'treino' && o.prof).sort((a, b) => (a.data < b.data ? 1 : -1)); return t.length ? t[0].prof : ''; }
function segundaDe(dia) { const d = new Date(dia + 'T12:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toLocaleDateString('sv-SE'); }
function maisDias(dia, n) { const d = new Date(dia + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); }
// ---- Presença: marcar "fui" e o tempo de treino em cada dia da semana ----
let presSem = 0; // 0 = esta semana, -1 = a anterior...
const PRES_MIN = [30, 45, 60, 75, 90, 105, 120, 150, 180, 240];
const DIAS_SEM = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
function minTxt(m) { return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : ''); }
function ultimoTempo() { const ds = Object.keys(S.pres).filter((d) => S.pres[d] > 0).sort(); return ds.length ? S.pres[ds[ds.length - 1]] : 60; }
function somaPres(dias) { const f = dias.filter((d) => d in S.pres); return { n: f.length, min: f.reduce((s, d) => s + S.pres[d], 0) }; }
function resumoPres(r) { return r.n + (r.n === 1 ? ' treino' : ' treinos') + (r.min ? ' · ' + minTxt(r.min) : ''); }
let presVista = lsGet('presVista', 'mes'), presMes = 0, presSel = ''; // calendário: 'semana' ou 'mes'
function opsTempo(m) { return '<option value="0"' + (m ? '' : ' selected') + '>Tempo?</option>' + (PRES_MIN.indexOf(m) < 0 && m ? PRES_MIN.concat(m).sort((a, b) => a - b) : PRES_MIN).map((v) => '<option value="' + v + '"' + (v === m ? ' selected' : '') + '>' + minTxt(v) + '</option>').join(''); }
function mesDe(off) { const d = new Date(hoje().slice(0, 7) + '-01T12:00:00'); d.setMonth(d.getMonth() + off); return d.toLocaleDateString('sv-SE'); }
function nomeMes(d1, ano) { return new Date(d1 + 'T12:00:00').toLocaleDateString('pt-BR', ano ? { month: 'long', year: 'numeric' } : { month: 'long' }).replace(/^./, (c) => c.toUpperCase()); }
function diasDoMes(d1) { const ym = d1.slice(0, 7); return Object.keys(S.pres).filter((d) => d.slice(0, 7) === ym); }
// gráfico "Treinos por mês" do ano (pedido do Carlos, 11/12); tocar numa barra abre o mês no calendário
const MESES_C = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
function graficoMeses(ano, mesAberto) {
  const n = Array(12).fill(0), mn = Array(12).fill(0), hm = hoje().slice(0, 7);
  Object.keys(S.pres).forEach((d) => { if (d.slice(0, 4) === ano) { const i = +d.slice(5, 7) - 1; n[i]++; mn[i] += S.pres[d]; } });
  const max = Math.max(1, ...n), anos = Object.keys(S.pres).map((d) => d.slice(0, 4)).concat(hm.slice(0, 4));
  return '<div class="pgraf"><div class="label">Treinos por mês · ' + ano + '</div><div class="pbars">' + n.map((k, i) => {
    const ym = ano + '-' + String(i + 1).padStart(2, '0'), desc = MESES_C[i] + ': ' + (k ? resumoPres({ n: k, min: mn[i] }) : 'nenhum treino');
    return '<button class="pbar' + (ym === mesAberto ? ' at' : '') + '" data-presir="' + ym + '"' + (ym > hm ? ' disabled' : '') + ' title="' + desc + '" aria-label="' + desc + '">' +
      '<b>' + (k || '') + '</b><i style="height:' + (k ? Math.max(6, Math.round(k / max * 96)) : 0) + 'px"></i><span>' + MESES_C[i] + '</span></button>';
  }).join('') + '</div></div>';
}
function cartaoPresenca(nReg) {
  const hj = hoje(), mes = presVista === 'mes';
  let h = '<section class="pres" aria-label="Treinos"><div class="presh">';
  if (mes) {
    const d1 = mesDe(presMes), r = somaPres(diasDoMes(d1));
    h += '<div><b>Treinos de ' + nomeMes(d1, true).toLowerCase() + '</b><p class="note">' + (r.n ? '<b>' + resumoPres(r) + '</b> no tatame' : 'Toque no dia em que você foi treinar.') + '</p></div>';
  } else {
    const seg = maisDias(segundaDe(hj), presSem * 7), r = somaPres(DIAS_SEM.map((_, i) => maisDias(seg, i)));
    h += '<div><b>' + (presSem === 0 ? 'Treinos desta semana' : 'Semana de ' + dataBR(seg).slice(0, 5) + ' a ' + dataBR(maisDias(seg, 6)).slice(0, 5)) + '</b><p class="note">' + (r.n ? '<b>' + resumoPres(r) + '</b> no tatame' : 'Marque os dias em que foi treinar e quanto tempo ficou.') + '</p></div>';
  }
  const off = mes ? presMes : presSem, at = mes ? 'presmes' : 'presem';
  h += '<div class="row presctl"><div class="seg" role="group" aria-label="Ver por"><button data-presvista="semana" aria-pressed="' + !mes + '">Semana</button><button data-presvista="mes" aria-pressed="' + mes + '">Mês</button></div>' +
    '<div class="seg" role="group" aria-label="Trocar de ' + (mes ? 'mês' : 'semana') + '"><button data-' + at + '="-1" aria-label="' + (mes ? 'Mês anterior' : 'Semana anterior') + '">‹</button><button data-' + at + '="0"' + (off === 0 ? ' disabled' : '') + '>' + (mes ? 'Este mês' : 'Esta semana') + '</button><button data-' + at + '="1" aria-label="' + (mes ? 'Próximo mês' : 'Próxima semana') + '"' + (off >= 0 ? ' disabled' : '') + '>›</button></div></div></div>';
  if (mes) {
    const d1 = mesDe(presMes), ym = d1.slice(0, 7), cel = [];
    for (let d = segundaDe(d1); ; d = maisDias(d, 1)) { if (d.slice(0, 7) > ym && cel.length % 7 === 0) break; cel.push(d); }
    h += '<div class="pmes" role="grid" aria-label="' + nomeMes(d1, true) + '">' + DIAS_SEM.map((n) => '<span class="pmh">' + n + '</span>').join('') + cel.map((d) => {
      const fui = d in S.pres, m = S.pres[d], fora = d.slice(0, 7) !== ym;
      return '<button class="pmd' + (fora ? ' fora' : '') + (fui ? ' fui' : '') + (d === hj ? ' hoje' : '') + (d === presSel ? ' sel' : '') + '" data-presd="' + d + '"' + (d > hj ? ' disabled' : '') +
        ' aria-pressed="' + fui + '" aria-label="' + dataBR(d) + (fui ? ', fui treinar' + (m ? ', ' + minTxt(m) : '') : '') + '"><span>' + +d.slice(8) + '</span>' + (fui ? '<small>' + (m ? minTxt(m) : 'Oss!') + '</small>' : '') + '</button>';
    }).join('') + '</div>';
    if (presSel && presSel.slice(0, 7) === ym) {
      const nd = DIAS_SEM[(new Date(presSel + 'T12:00:00').getDay() + 6) % 7] + ', ' + dataBR(presSel).slice(0, 5);
      h += '<div class="psel">' + (presSel in S.pres
        ? '<b>' + nd + '</b> <span>Oss! · tempo</span> <select class="ptempo" data-prestempo="' + presSel + '" aria-label="Tempo de treino em ' + nd + '">' + opsTempo(S.pres[presSel]) + '</select> <button class="btn quiet" data-pres="' + presSel + '">Não fui</button>'
        : '<b>' + nd + '</b> <span class="note">sem treino marcado</span> <button class="btn quiet" data-pres="' + presSel + '">Oss! Treinei</button>') + '</div>';
    } else h += '<p class="note" style="margin:6px 0">Toque no dia em que treinou para dar um Oss! Toque num dia com Oss! para anotar o tempo ou desmarcar.</p>';
    const ant = [1, 2, 3].map((k) => { const m1 = mesDe(presMes - k); return [m1, somaPres(diasDoMes(m1))]; });
    h += '<div class="presant">' + ant.map(([m1, x]) => '<span class="note">' + nomeMes(m1) + ': ' + (x.n ? resumoPres(x) : '—') + '</span>').join('') +
      '<span class="note">Total: <b>' + resumoPres(somaPres(Object.keys(S.pres))) + '</b></span></div>';
    h += graficoMeses(d1.slice(0, 4), d1.slice(0, 7));
  } else {
    const seg = maisDias(segundaDe(hj), presSem * 7), dias = DIAS_SEM.map((_, i) => maisDias(seg, i));
    h += '<div class="presdias">' + dias.map((d, i) => {
      const fui = d in S.pres, m = S.pres[d], futuro = d > hj;
      return '<div class="pdia' + (fui ? ' fui' : '') + (d === hj ? ' hoje' : '') + '"><span class="pdn">' + DIAS_SEM[i] + ' <small>' + dataBR(d).slice(0, 5) + '</small></span>' +
        '<button class="pfui" data-pres="' + d + '" aria-pressed="' + fui + '"' + (futuro ? ' disabled' : '') + ' aria-label="' + (fui ? 'Fui treinar' : 'Não marquei') + ' em ' + DIAS_SEM[i] + ' ' + dataBR(d).slice(0, 5) + '">' + (fui ? 'Oss!' : futuro ? '·' : 'Oss?') + '</button>' +
        (fui ? '<select class="ptempo" data-prestempo="' + d + '" aria-label="Tempo de treino em ' + DIAS_SEM[i] + '">' + opsTempo(m) + '</select>' : '') + '</div>';
    }).join('') + '</div>';
    const ant = [1, 2, 3, 4].map((k) => { const s0 = maisDias(seg, -7 * k); return [s0, somaPres(DIAS_SEM.map((_, i) => maisDias(s0, i)))]; });
    const rm = somaPres(diasDoMes(hj));
    h += '<div class="presant"><span class="note">' + nomeMes(hj) + ': <b>' + resumoPres(rm) + '</b></span>' +
      ant.map(([s0, x]) => '<span class="note">' + dataBR(s0).slice(0, 5) + ': ' + (x.n ? resumoPres(x) : '—') + '</span>').join('') + '</div>';
    h += graficoMeses(seg.slice(0, 4), '');
  }
  if ((hj in S.pres) && !nReg && (mes ? presMes === 0 : presSem === 0)) h += '<p class="note" style="margin:8px 0 0">Treinou hoje? Anote o que o professor ensinou em "+ O que aprendi no treino".</p>';
  return h + '</section>';
}
function vTreinos() {
  const tr = S.dicas.filter((d) => d.orig === 'treino');
  const seg0 = segundaDe(hoje()), estaSemana = tr.filter((d) => d.data >= seg0);
  let h = abasTreino('treinos') + '<div class="sum"><div><b>' + tr.length + (tr.length === 1 ? ' registro' : ' registros') + '</b> <span class="note">das aulas práticas</span></div><button class="btn primary" id="tnovo">+ O que aprendi no treino</button></div>';
  h += filtroTreinos(S.dicas.filter((d) => d.orig === 'treino' || d.sei)); // filtra "Já sei fazer" e "O que foi ensinado" (o calendário e os cartões não)
  h += cartaoPresenca(estaSemana.length);
  h += cartaoTestado();
  h += cartaoCrono();
  // o que já sei fazer, por posição (de qualquer origem: treino, curso ou dica)
  const sei = S.dicas.filter((d) => d.sei && passaFT(d));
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
  const trf = tr.filter((d) => passaFT(d));
  if (!trf.length) return h + '<div class="empty">Nenhum registro de treino com este filtro. <button class="btn quiet" data-ft="limpar:1">Limpar filtro</button></div>';
  const porSemana = new Map();
  trf.slice().sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : a.criada < b.criada ? 1 : -1)).forEach((d) => { const k = segundaDe(d.data || d.criada || hoje()); if (!porSemana.has(k)) porSemana.set(k, []); porSemana.get(k).push(d); });
  porSemana.forEach((ds, k) => {
    h += '<div class="dia sem"><h3>' + (k === seg0 ? 'Esta semana' : 'Semana de ' + dataBR(k).slice(0, 5) + ' a ' + dataBR(maisDias(k, 6)).slice(0, 5)) + '</h3><span>' + ds.length + (ds.length > 1 ? ' registros' : ' registro') + '</span></div>' + ds.map(itemDica).join('');
  });
  return h;
}
// ---- Filtro de Treinos (pedido do Carlos, 12/12): o mesmo do Foco, valendo nas 3 abas (Treinos, Dicas, Dicas importantes) ----
const FT_PADRAO = { jogo: 'todos', pos: 'todas', fase: '', tipos: [], mod: 'todas', tec: '', con: '', novas: false };
const FT = Object.assign({}, FT_PADRAO, lsGet('filtroTreinos', {}));
if (!JOGOS[FT.jogo]) FT.jogo = 'todos';
if (!Array.isArray(FT.tipos)) FT.tipos = [];
function salvarFT() { lsSet('filtroTreinos', FT); }
function limparFT() { Object.assign(FT, FT_PADRAO, { tipos: [] }); salvarFT(); }
function ftLigado() { return FT.jogo !== 'todos' || FT.pos !== 'todas' || FT.fase || FT.tipos.length || FT.mod !== 'todas' || FT.tec || FT.con || FT.novas; }
function passaFT(d, semPos, semJogo) {
  if (!semJogo && FT.jogo !== 'todos') {
    const jp = jogoPos(d);
    if (!jp.some((k) => k.startsWith(FT.jogo + '|'))) return false;
    if (!semPos && FT.pos !== 'todas' && jp.indexOf(FT.jogo + '|' + FT.pos) < 0) return false;
  } else if (!semPos && FT.pos !== 'todas' && d.pos.indexOf(FT.pos) < 0) return false;
  if (FT.fase && d.fase && d.fase !== FT.fase) return false; // sem fase marcada = vale nas três (como no Foco)
  if (FT.tipos.length && !d.tipo.some((t) => FT.tipos.indexOf(t) >= 0)) return false;
  if (FT.tec && d.tec.indexOf(FT.tec) < 0) return false;
  if (FT.con && d.con.indexOf(FT.con) < 0) return false;
  if (FT.mod !== 'todas' && !d.refs.some((r) => { const x = BYID.get(r.aula); return x && passaModalidade(x, FT.mod); })) return false; // pela aula ligada
  if (FT.novas && !(d.criada && d.criada >= maisDias(hoje(), -NOVA_DIAS))) return false;
  return true;
}
function filtroTreinos(universo) {
  const jc = {}, base0 = universo.filter((d) => passaFT(d, true, true));
  base0.forEach((d) => new Set(jogoPos(d).map((k) => k.split('|')[0])).forEach((j) => { jc[j] = (jc[j] || 0) + 1; }));
  const posDoJogo = (d) => (FT.jogo === 'todos' ? d.pos : jogoPos(d).filter((k) => k.startsWith(FT.jogo + '|')).map((k) => k.split('|')[1]));
  const base = universo.filter((d) => passaFT(d, true)), pc = {}, existe = {};
  base.forEach((d) => posDoJogo(d).forEach((p) => { pc[p] = (pc[p] || 0) + 1; }));
  universo.forEach((d) => posDoJogo(d).forEach((p) => { existe[p] = 1; }));
  let h = '<div class="box ftr"><div class="label" style="margin-top:2px">Jogo</div><div class="chips wrapdesk">' +
    '<button class="chip" data-ft="jogo:todos" aria-pressed="' + (FT.jogo === 'todos') + '">Todos<small>' + base0.length + '</small></button>' +
    Object.keys(JOGOS).map((j) => '<button class="chip" data-ft="jogo:' + j + '" aria-pressed="' + (FT.jogo === j) + '"' + (jc[j] ? '' : ' disabled') + '>' + JOGOS[j] + '<small>' + (jc[j] || 0) + '</small></button>').join('') + '</div>';
  h += '<div class="label">Posição</div><div class="chips wrapdesk"><button class="chip" data-ft="pos:todas" aria-pressed="' + (FT.pos === 'todas') + '">Todas<small>' + base.length + '</small></button>';
  GRUPOS.forEach(([, ks]) => {
    const vis = ks.filter((k) => existe[k]); if (!vis.length) return;
    h += '<span class="sep" aria-hidden="true"></span>' + vis.map((k) => '<button class="chip" data-ft="pos:' + k + '" aria-pressed="' + (FT.pos === k) + '"' + (pc[k] ? '' : ' disabled') + '>' + esc(rotulo('pos', k)) + '<small>' + (pc[k] || 0) + '</small></button>').join('');
  });
  h += '</div><div class="label">Fase</div><div class="seg" role="group" aria-label="Fase">' +
    [['', 'Todas'], ['defesa', 'Defesa'], ['controle', 'Controle'], ['ataque', 'Ataque']].map(([k, t]) => '<button data-ft="fase:' + k + '" aria-pressed="' + (FT.fase === k) + '">' + t + '</button>').join('') + '</div>';
  h += '<div class="label">Tipo de objetivo</div><div class="chips wrapdesk">' + Object.keys(todos('tipo')).map((k) => '<button class="chip" data-ft="tipo:' + k + '" aria-pressed="' + (FT.tipos.indexOf(k) >= 0) + '">' + esc(rotulo('tipo', k)) + '</button>').join('') + '</div>';
  h += '<div class="row" style="margin-top:12px"><div class="seg" role="group" aria-label="Modalidade">' + [['todas', 'Todas'], ['kimono', 'Só kimono'], ['nogi', 'Só NO GI']].map(([k, t]) => '<button data-ft="mod:' + k + '" aria-pressed="' + (FT.mod === k) + '">' + t + '</button>').join('') + '</div>' +
    '<select id="fttec" aria-label="Técnica"><option value="">Todas as técnicas</option>' + Object.keys(todos('tec')).map((k) => '<option value="' + k + '"' + (FT.tec === k ? ' selected' : '') + '>' + esc(rotulo('tec', k)) + '</option>').join('') + '</select>' +
    '<select id="ftcon" aria-label="Conceito"><option value="">Todos os conceitos</option>' + Object.keys(todos('con')).map((k) => '<option value="' + k + '"' + (FT.con === k ? ' selected' : '') + '>' + esc(rotulo('con', k)) + '</option>').join('') + '</select></div>';
  const n = universo.filter((d) => passaFT(d)).length;
  h += '<div class="row" style="margin:10px 0 0;gap:12px"><label class="opt"><input type="checkbox" id="ftnov"' + (FT.novas ? ' checked' : '') + '> Só novas (' + NOVA_DIAS + ' dias)</label>' +
    (ftLigado() ? '<span class="note">' + n + ' de ' + universo.length + ' com este filtro</span><button class="btn quiet" data-ft="limpar:1">Limpar filtro</button>' : '') + '</div></div>';
  return h;
}
function cliqueFT(t) {
  const b = t.closest('[data-ft]'); if (!b) return false;
  const i = b.dataset.ft.indexOf(':'), k = b.dataset.ft.slice(0, i), v = b.dataset.ft.slice(i + 1);
  if (k === 'limpar') limparFT();
  else if (k === 'tipo') { const j = FT.tipos.indexOf(v); if (j >= 0) FT.tipos.splice(j, 1); else FT.tipos.push(v); }
  else { FT[k] = v; if (k === 'jogo' && FT.jogo !== 'todos' && FT.pos !== 'todas' && !S.dicas.some((d) => jogoPos(d).indexOf(FT.jogo + '|' + FT.pos) >= 0)) FT.pos = 'todas'; }
  salvarFT(); render(); return true;
}
function passaFiltroDica(d) {
  return (FD.so !== 'star' || d.star) && (FD.so !== 'sei' || d.sei) && (!FD.k || (FD.k === 'drill' ? ehDrill(d.k) : FD.k === 'imp' ? d.imp : FD.k === 'treino' ? d.orig === 'treino' : d.k === FD.k)) && passaFT(d);
}
function vDicas() {
  let h = abasSemana('dicas') + '<div class="sum"><div><b>' + S.dicas.length + ' dicas</b></div><button class="btn primary" id="dnova">+ Nova dica</button></div>';
  h += filtroTreinos(S.dicas);
  h += '<p class="note">Aqui ficam as dicas, as técnicas e os drills que você tirou das aulas. Dentro de uma aula, use "+ Dica" para salvar o trecho do vídeo. Ligue uma dica à outra com "+ Próximo passo" para montar sequências, como guarda fechada → omoplata → armlock.</p>';
  const usadas = new Set(), tecs = new Set(); let gerais = false;
  S.dicas.forEach((d) => { if (!d.pos.length) gerais = true; d.pos.forEach((p) => usadas.add(p)); d.tec.forEach((k) => tecs.add(k)); });
  const ordemPos = Object.keys(todos('pos')).filter((p) => usadas.has(p));
  const objs = new Set(); let semObj = false; S.dicas.forEach((d) => { if (!d.tipo.length) semObj = true; d.tipo.forEach((k) => objs.add(k)); });
  h += '<div class="row" style="margin:14px 0 4px"><div class="seg" role="group" aria-label="Visão">' + [['colunas', 'Lado a lado'], ['lista', 'Lista'], ['seq', 'Sequências']].map(([k, t]) => '<button data-dvis="' + k + '" aria-pressed="' + (FD.vista === k) + '">' + t + '</button>').join('') + '</div>' +
    // lado a lado: colunas por posição ou por objetivo (pedido do Carlos, 01/12)
    (FD.vista === 'colunas' ? '<div class="seg" role="group" aria-label="Colunas por">' + [['pos', 'Colunas por posição'], ['obj', 'Colunas por objetivo']].map(([k, t]) => '<button data-dcol="' + k + '" aria-pressed="' + (FD.col === k) + '">' + t + '</button>').join('') + '</div>' : '') +
    '<div class="seg" role="group" aria-label="Quais dicas">' + [['todas', 'Todas'], ['sei', '✓ Sei fazer']].map(([k, t]) => '<button data-dso="' + k + '" aria-pressed="' + (FD.so === k) + '">' + t + '</button>').join('') + '</div></div>' +
    '<div class="row" style="margin:8px 0 4px"><select id="dk" aria-label="Tipo"><option value="">Dicas, técnicas e drills</option>' + [['dica', 'Só dicas'], ['tecnica', 'Só técnicas'], ['drill', 'Só drills'], ['imp', 'Só trechos importantes'], ['treino', 'Só do treino']].map(([k, t]) => '<option value="' + k + '"' + (FD.k === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' +
    '</div>';
  // barra de busca (pedido do Carlos, 01/12): procura no texto, situação, por quê, posição, finalização, conceito, professor, aula ligada e categorias
  h += '<div class="dbusca"><input type="search" id="dq" class="campo" placeholder="Buscar nas dicas: armlock, montada, pegada na gola..." value="' + esc(FD.q) + '" autocomplete="off" aria-label="Buscar nas dicas"></div>';
  return h + '<div id="dres">' + resultadoDicas(ordemPos) + '</div>';
}
function textoDaDica(d) {
  const aulas = d.refs.map((r) => { const x = BYID.get(r.aula); return (r.nome || '') + ' ' + (x ? x.t + ' ' + x.c : ''); });
  const cats = d.ttc.map((k) => (S.ttcats.find((c) => c.id === k) || {}).nome || '');
  return textoBusca([d.sit, d.faca, d.pq, d.prof, KINDL[d.k] || '', d.imp ? 'trecho importante' : '', FASES[d.fase] || ''].concat(d.pos.map((k) => rotulo('pos', k)), d.tec.map((k) => rotulo('tec', k)), d.con.map((k) => rotulo('con', k)), d.tipo.map((k) => rotulo('tipo', k)), aulas, cats).join(' | '));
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
  lista.forEach((d) => { const k = FT.pos !== 'todas' && d.pos.indexOf(FT.pos) >= 0 ? FT.pos : (d.pos[0] || '-'); grupos.get(k).push(d); });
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
  const porObj = FD.col === 'obj', campo = porObj ? 'tipo' : 'pos';
  const colOk = (p) => (porObj ? !FT.tipos.length || FT.tipos.indexOf(p) >= 0 : FT.pos === 'todas' || FT.pos === p); // filtro de Treinos escolheu posição/objetivo: só essas colunas
  const ordem = porObj ? Object.keys(todos('tipo')) : ordemPos;
  const cols = new Map(porObj ? [] : [['-', []]]); ordem.forEach((p) => cols.set(p, []));
  if (porObj) cols.set('-', []); // "Sem objetivo" fica por último
  lista.forEach((d) => (d[campo].length ? d[campo] : ['-']).forEach((p) => { if (colOk(p)) { if (!cols.has(p)) cols.set(p, []); cols.get(p).push(d); } }));
  let h = '<div class="kanban dcols">';
  cols.forEach((ds, p) => {
    if (!ds.length) return;
    ds.sort((a, b) => (a.criada < b.criada ? 1 : a.criada > b.criada ? -1 : 0)); // mais novas em cima
    h += '<section class="kcol"><div class="khead"><h3>' + (p === '-' ? (porObj ? 'Sem objetivo' : 'Qualquer posição') : esc(rotulo(campo, p))) + ' <small class="note">' + ds.length + '</small></h3></div><div class="list">' +
      ds.map((d) => {
        const tr = d.refs.find((r) => r.ts != null);
        const meta = [d.imp ? '📌 Importante' : '', d.k !== 'dica' ? KINDL[d.k] : '', d.fase ? FASES[d.fase] : ''].concat(porObj ? d.pos.map((k) => rotulo('pos', k)) : [], d.tec.map((k) => rotulo('tec', k)), tr ? '▶ ' + trechoTxt(tr) : '', d.sei ? '✓ Sei fazer' : '', d.orig === 'treino' ? 'Treino' : '').filter(Boolean);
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
  const dentro = (d) => passaFT(d) && (!FD.k || (FD.k === 'drill' ? ehDrill(d.k) : FD.k === 'imp' ? d.imp : d.k === FD.k)) && passaBuscaDica(d);
  const vistos = new Set();
  function no(d, se, cam) {
    const ciclo = cam.has(d.id); vistos.add(d.id);
    let h = '<li>' + (se ? '<span class="gat">se ' + esc(se) + '</span>' : '') +
      '<button class="no" data-vai="' + esc(d.id) + '">' + (d.k !== 'dica' ? '<span class="tag kind">' + KINDL[d.k] + '</span> ' : '') + esc(curto(d)) +
      (d.pos.length ? ' <small>' + esc(onde(d)) + '</small>' : '') + (d.refs.length ? ' <small>▶ ' + (d.refs.length > 1 ? d.refs.length + ' vídeos' : trechoRot(d.refs[0]) || 'vídeo') + '</small>' : '') + '</button>';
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
  Object.assign(FD, { so: 'todas', pos: '', obj: '', k: '', tec: '', vista: 'lista' }); limparFT(); REV = null;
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
      pos: x ? x.pos.filter((p) => p !== 'geral') : de ? de.pos.slice() : (FT.pos !== 'todas' ? [FT.pos] : []),
      fase: x && x.fs.length === 1 ? x.fs[0] : '', con: x ? x.con.slice() : [], tec: x && x.tec ? x.tec.filter((k) => TECL[k]) : [], tipo: x ? x.tipo.slice() : [],
      orig: treino || (de && de.orig === 'treino') ? 'treino' : '', data: treino ? hoje() : de && de.orig === 'treino' ? de.data : '', prof: de ? de.prof : treino ? ultimoProf() : '', sei: false,
      star: false, refs: x ? [{ aula: x.id, ts: x.ini != null ? x.ini : null, fim: null }] : [], img: [], yt: [], liga: [], de: de ? de.id : '', deSe: '', tt: '', ttc: [],
    };
  }
  DI.novas = []; DI.remover = []; DI.busca = ''; DI.colet = DI.id ? emColetaneas(DI.id).map((c) => c.id) : [];
  DI.mapas = DI.id ? mapasDaDica(DI.id) : [];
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
    '<button type="button" class="btn quiet irbusca" data-irbusca="1">🔎 Puxar trecho de coletânea, dica, 📌 importante ou aula</button>' +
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
        '<input class="campo rnome" data-rnome="' + i + '" maxlength="80" placeholder="Nome do trecho (ex.: entrada pela aranha)" aria-label="Nome do trecho" value="' + esc(r.nome || '') + '">' +
        '<div class="row" style="gap:8px"><label class="opt">de <input class="campo tm" data-rts="' + i + '" inputmode="numeric" placeholder="3:10" value="' + tv('ts', 'tsTxt') + '"></label>' +
        '<label class="opt">até <input class="campo tm" data-rfim="' + i + '" inputmode="numeric" placeholder="4:20" value="' + tv('fim', 'fimTxt') + '"></label>' +
        '<button class="btn quiet" data-rrm="' + i + '">Tirar</button>' + (DI.refs.length < 10 ? '<button class="btn quiet" data-rmais="' + i + '" title="Mais uma variação desta mesma aula, nesta dica">+ Outro trecho desta aula</button>' : '') + (DI_PL && PL && r.aula === PL.id && (DI.ra === i || (DI.ra == null && !DI.novoTr && DI.refs.map((o) => o.aula).lastIndexOf(PL.id) === i)) ? '<span class="note">◀ marcando pelo vídeo</span>' : '') + '</div></li>';
    }).join('') + '</ul>' : '') +
    '<input type="search" class="campo" id="rq" placeholder="🔎 Buscar trecho: coletâneas, dicas, 📌 importantes ou aulas" value="' + esc(DI.busca) + '" autocomplete="off" aria-label="Buscar trecho ou aula para ligar">' +
    '<div id="rres">' + resultadosAula() + '</div>' +
    '<label class="opt" style="margin-top:12px;display:flex"><input type="checkbox" id="dsei"' + (DI.sei ? ' checked' : '') + '> ✓ Já sei fazer</label>' +
    '<label class="opt" style="margin-top:6px;display:flex"><input type="checkbox" id="dimp"' + (DI.imp ? ' checked' : '') + '> 📌 Trecho importante</label>' +
    '<label class="opt" style="margin-top:6px;display:flex"><input type="checkbox" id="dtt"' + (DI.tt ? ' checked' : '') + '> 🥋 Levar para "Testado no treino"</label>' +
    (DI.tt ? (S.ttcats.length ? '<div class="chips" aria-label="Categorias do Testado no treino">' + S.ttcats.map((c) => '<button class="chip" data-dttc="' + c.id + '" aria-pressed="' + (DI.ttc.indexOf(c.id) >= 0) + '">' + esc(c.nome) + '</button>').join('') + '</div>'
      : '<p class="note">Crie suas categorias na área Testado no treino (aba Treinos).</p>') : '') +
    '<div class="label">📚 Salvar nas coletâneas</div><div class="chips" aria-label="Coletâneas">' + S.colet.map((c) => '<button type="button" class="chip" data-dcol="' + c.id + '" aria-pressed="' + (DI.colet.indexOf(c.id) >= 0) + '">' + esc(c.nome) + '</button>').join('') +
    '<button type="button" class="chip" data-dcolnova="1">+ Nova coletânea</button></div>' +
    '<div class="label">🗺 Pôr no mapa de conexões</div><div class="chips" aria-label="Mapas">' + [{ id: 'geral', nome: '🌐 Mapa geral' }].concat(S.mapas).map((m) => '<button type="button" class="chip" data-dmapa="' + esc(m.id) + '" aria-pressed="' + ((DI.mapas || []).indexOf(m.id) >= 0) + '">' + esc(m.nome) + '</button>').join('') +
    '<button type="button" class="chip" data-dmapanovo="1">+ Novo mapa</button></div><p class="note" style="margin:4px 0 0">Ao salvar, cada trecho (com de e até) vira uma bolinha com o nome do trecho, presa à aula dela. Aula sem trecho entra como aula.</p>' +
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
  const imp = document.getElementById('dimp'); if (imp) DI.imp = imp.checked;
  const tt = document.getElementById('dtt'); if (tt) DI.tt = tt.checked ? (DI.tt || hoje()) : '';
  DI.orig = document.getElementById('dtreino').checked ? 'treino' : '';
  if (v('ddata') !== undefined) DI.data = v('ddata'); if (v('dprof') !== undefined) DI.prof = v('dprof').trim();
  if (DI.orig === 'treino' && !DI.data) DI.data = hoje();
  document.querySelectorAll('[data-rts]').forEach((el) => { const r = DI.refs[+el.dataset.rts]; if (r) r.tsTxt = el.value; });
  document.querySelectorAll('[data-rfim]').forEach((el) => { const r = DI.refs[+el.dataset.rfim]; if (r) r.fimTxt = el.value; });
  document.querySelectorAll('[data-rnome]').forEach((el) => { const r = DI.refs[+el.dataset.rnome]; if (r) r.nome = el.value.trim().slice(0, 80); });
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
  if (b && b.dataset.dcol) { lerCamposDica(); const i = DI.colet.indexOf(b.dataset.dcol); if (i >= 0) DI.colet.splice(i, 1); else DI.colet.push(b.dataset.dcol); return redesenharDica(); }
  if (b && b.dataset.dmapa) { lerCamposDica(); DI.mapas = DI.mapas || []; const i = DI.mapas.indexOf(b.dataset.dmapa); if (i >= 0) DI.mapas.splice(i, 1); else DI.mapas.push(b.dataset.dmapa); return redesenharDica(); }
  if (b && b.dataset.dmapanovo) { lerCamposDica(); const nome = (prompt('Nome do novo mapa (ex.: Meu jogo de meia guarda):') || '').trim().slice(0, 60); if (!nome) return; if (S.mapas.some((m) => m.nome.toLowerCase() === nome.toLowerCase())) { toast('Já existe um mapa com esse nome.'); return; } const m = mapaCriar(nome); DI.mapas = (DI.mapas || []).concat(m.id); toast('Mapa "' + nome + '" criado'); return redesenharDica(); }
  if (b && b.dataset.dcolnova) { lerCamposDica(); const nome = (prompt('Nome da nova coletânea (ex.: Drills solo de quadril):') || '').trim(); if (!nome) return; const c = { id: novoIdC('colet'), nome: nome.slice(0, 60), itens: [], cat: catVazia(), criado: hoje(), mt: Date.now() }; S.colet.push(c); DI.colet.push(c.id); salvar(); toast('Coletânea "' + c.nome + '" criada'); return redesenharDica(); }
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
  const bq = t.closest('[data-bq]');
  if (bq) { lerCamposDica(); DI.bq = bq.dataset.bq; document.getElementById('rres').innerHTML = resultadosAula(); return; }
  const bqc = t.closest('[data-bqcol]');
  if (bqc) { lerCamposDica(); DI.bcol = DI.bcol === bqc.dataset.bqcol ? '' : bqc.dataset.bqcol; document.getElementById('rres').innerHTML = resultadosAula(); return; }
  if (t.closest('[data-irbusca]')) { const q = document.getElementById('rq'); if (q) { q.scrollIntoView({ block: 'center', behavior: 'smooth' }); q.focus({ preventScroll: true }); } return; }
  const rp = t.closest('[data-rpuxa]');
  if (rp) {
    lerCamposDica();
    if (DI.refs.length >= 10) { toast('No máximo 10 trechos por dica. Tire um para puxar outro.'); return; }
    const [did, k] = rp.dataset.rpuxa.split('|'), d = dicaPorId(did), o = d && d.refs[+k]; if (!o) return;
    DI.refs.push({ aula: o.aula, ts: o.ts != null ? o.ts : null, fim: o.fim != null ? o.fim : null, nome: o.nome || '' });
    toast('Trecho puxado' + (o.nome ? ': ' + o.nome : '')); return redesenharDica();
  }
  const ry = t.closest('[data-rpuxayt]');
  if (ry) {
    lerCamposDica();
    if (DI.yt.length >= YTMAX) { toast('No máximo ' + YTMAX + ' links do YouTube por dica.'); return; }
    const [did, k] = ry.dataset.rpuxayt.split('|'), d = dicaPorId(did), y = d && d.yt[+k]; if (!y) return;
    DI.yt.push({ v: y.v, t: y.t || 0 }); toast('Trecho do YouTube puxado'); return redesenharDica();
  }
  const rl = t.closest('[data-rliga]');
  if (rl) { lerCamposDica(); if (!DI.liga.some((l) => l.id === rl.dataset.rliga)) DI.liga.push({ id: rl.dataset.rliga, se: '' }); toast('Dica conectada em "Daqui vai para"'); return redesenharDica(); }
  const ra = t.closest('[data-radd]');
  if (ra) { lerCamposDica(); if (DI.refs.length >= 10) { document.getElementById('dmsg').textContent = 'No máximo 10 vídeos por dica.'; return; } const x = BYID.get(ra.dataset.radd); DI.refs.push({ aula: ra.dataset.radd, ts: x && x.ini != null ? x.ini : null, fim: null }); DI.busca = ''; return redesenharDica(); }
  const rmt = t.closest('[data-rmais]');
  if (rmt) {
    lerCamposDica();
    if (DI.refs.length >= 10) { document.getElementById('dmsg').textContent = 'No máximo 10 trechos por dica.'; return; }
    const aula = DI.refs[+rmt.dataset.rmais] && DI.refs[+rmt.dataset.rmais].aula; if (!aula) return;
    const pos = DI.refs.map((o) => o.aula).lastIndexOf(aula) + 1;
    DI.refs.splice(pos, 0, { aula, ts: null, fim: null });
    [...PREV].forEach((k) => { if (k.indexOf('ed|') === 0) PREV.delete(k); });
    if (DI_PL && PL && PL.id === aula) { // ao lado do vídeo: os próximos "Marcar início/fim" vão para este trecho novo
      DI.ra = pos; DI.novoTr = false; PL.a = null; PL.z = null;
      const n = DI.refs.filter((o) => o.aula === aula).length;
      document.getElementById('plmarca').textContent = 'Trecho ' + n + ' desta aula: marque o início e o fim.';
    } else DI.ra = null;
    redesenharDica();
    const campo = document.querySelector('[data-rts="' + pos + '"]'); if (campo && !DI_PL) campo.focus();
    return;
  }
  const rr = t.closest('[data-rrm]');
  if (rr) { lerCamposDica(); DI.refs.splice(+rr.dataset.rrm, 1); DI.ra = null; [...PREV].forEach((k) => { if (k.indexOf('ed|') === 0) PREV.delete(k); }); return redesenharDica(); }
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
    DI.refs = DI.refs.filter((r, i) => (r.ts != null || r.fim != null || !DI.refs.some((o, j) => j !== i && o.aula === r.aula && o.ts != null)) &&
      DI.refs.findIndex((o) => o.aula === r.aula && o.ts === r.ts && o.fim === r.fim) === i); // tira repetidos
    const velha = DI.id && dicaPorId(DI.id);
    const nova = normDica(Object.assign({}, DI, {
      id: DI.id || 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      criada: DI.criada || hoje(), mt: Date.now(), prox: DI.star && (!velha || !velha.star) ? hoje() : DI.prox,
    }));
    if (velha) S.dicas[S.dicas.indexOf(velha)] = nova; else S.dicas.push(nova);
    dicaNosMapas(nova, DI.mapas || []);
    S.colet.forEach((c) => { const quer = (DI.colet || []).indexOf(c.id) >= 0, tem = c.itens.indexOf(nova.id) >= 0; if (quer && !tem) { c.itens.push(nova.id); c.mt = Date.now(); } else if (!quer && tem) { c.itens = c.itens.filter((id) => id !== nova.id); c.mt = Date.now(); } });
    const de = DI.de && dicaPorId(DI.de);
    if (de && !de.liga.some((l) => l.id === nova.id)) { de.liga.push({ id: nova.id, se: DI.deSe || '' }); de.mt = Date.now(); }
    apagarAssets(DI.remover);
    // a aba Dicas guarda o filtro (ex.: só ★ Estrela): se a dica nova ficaria escondida por ele, volta para "Todas"
    if (!velha && !passaFiltroDica(nova)) { Object.assign(FD, { so: 'todas', pos: '', obj: '', k: '', tec: '' }); limparFT(); }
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
  if (DI && e.target.id === 'rq' && e.key === 'Enter') { e.preventDefault(); const b = document.querySelector('#rres [data-rpuxa], #rres [data-radd]'); if (b) b.click(); }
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
    // a regra pode ser uma lista de regras: basta uma bater
    CUR_OUTRAS.set(it.id, r ? ordenar(L.filter((x) => !cursos.has(x.id) && [].concat(r).some((q) => bate(x, q)))) : []);
  }));
  return CUR_AULAS;
}
function outrasDoCurriculo(id) { aulasDoCurriculo(); return (CUR_OUTRAS && CUR_OUTRAS.get(id)) || []; }
const CUR_LIM = {};
let curFiltro = lsGet('curFiltro', 'todos');
const CUR_ABERTO = new Set();
function linhaAulaCur(x) {
  const visto = S.prog[x.id], naFila = emAlgumPlano(x.id);
  const tit = LOCAL ? '<a class="tlink" href="#" data-a="ver">' + esc(x.t) + '</a>' : PC ? '<a class="tlink" href="' + urlNoPC(x.id) + '" target="_blank" rel="noopener">' + esc(x.t) + '</a>' : esc(x.t);
  return '<article class="card crow' + (visto ? ' done' : '') + '" data-id="' + esc(x.id) + '">' + miniatura(x, visto) +
    '<div class="body"><h3>' + tit + '</h3><p class="src">' + esc(x.c) + (dur(x) ? ' · ' + dur(x) : '') + '</p><div class="tags">' + botaoFav(x.id) + '</div></div>' +
    '<div class="acts"><button class="ck" data-a="ck" aria-pressed="' + !!visto + '">' + (visto ? '✓ Vista' : 'Assisti') + '</button>' +
    '<button class="q" data-a="q" aria-pressed="' + naFila + '">' + (naFila ? 'No plano' : '+ Plano') + '</button></div></article>';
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
      (faltam ? '<button class="btn quiet" data-curarea="' + a.id + '">+ Plano (' + faltam + ' aulas)</button>' : '') + '</header>';
    h += its.map((it) => {
      const st = S.curr[it.id] || '', xs = mapa.get(it.id) || [], os = outrasDoCurriculo(it.id), vistas = xs.concat(os).filter((x) => S.prog[x.id]).length, aberto = CUR_ABERTO.has(it.id), lim = CUR_LIM[it.id] || (a.porPosicao ? 1e9 : 6);
      return '<div class="citem ' + (st === 's' ? 'sei' : st === 'a' ? 'apr' : '') + '">' +
        '<div class="ctop"><div class="cnome"><b>' + esc(it.nome) + '</b><button class="lk note" data-curabre="' + it.id + '" aria-expanded="' + aberto + '">' + xs.length + (xs.length === 1 ? ' aula' : ' aulas') + (os.length ? ' + ' + os.length + ' de outros cursos' : '') + (vistas ? ' · ' + vistas + (vistas === 1 ? ' vista' : ' vistas') : '') + (aberto ? ' ▴' : ' ▾') + '</button></div>' +
        '<div class="seg cst" role="group" aria-label="Situação: ' + esc(it.nome) + '">' + [['', '—'], ['a', 'Aprendendo'], ['s', 'Sei fazer']].map(([k, t]) => '<button data-curst="' + it.id + '|' + k + '" aria-pressed="' + (st === k) + '">' + t + '</button>').join('') + '</div></div>' +
        (aberto ? '<div class="clabel">Do currículo <small>' + xs.length + '</small></div><div class="list clist">' + xs.map(linhaAulaCur).join('') + '</div>' +
          (os.length ? '<div class="clabel">Outros cursos, mesmo assunto <small>' + os.length + '</small> <button class="btn quiet" data-curoutsem="' + it.id + '">+ Plano (todas)</button></div>' +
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
  m.innerHTML = tab === 'foco' ? vFoco() : tab === 'cursos' ? vCursos() : tab === 'semana' ? vSemana() : tab === 'planos' ? vPlanos() : tab === 'plano' ? vPlano() : tab === 'coletaneas' ? vColetaneas() : tab === 'coletanea' ? vColetanea() : tab === 'cronograma' ? vCronograma() : tab === 'vistas' ? vVistas() : tab === 'dicas' ? vDicas() : tab === 'treinos' ? vTreinos() : tab === 'crono' ? vCrono() : tab === 'testado' ? vTestado() : tab === 'importantes' ? vImportantes() : tab === 'biblioteca' ? vBusca() + vBiblioteca() : tab === 'curriculo' ? vCurriculo() : tab === 'painel' ? vPainel() : tab === 'conta' ? vConta() : tab === 'mapa' ? vMapa() : vDados();
  if (tab === 'mapa') ligarMapa(); else if (MC.el || document.body.classList.contains('commapa')) sairDoMapa();
  if (tab === 'dados') document.getElementById('exp').value = JSON.stringify({ v: 2, app: 'tatame', prog: S.prog, queue: S.queue, ov: S.ov, cf: S.cf, myf: S.myf, dicas: S.dicas, dseed: S.dseed, imp: S.imp, custom: S.custom, curr: S.curr, fav: S.fav, capas: S.capas, cron: S.cron, ttcats: S.ttcats, crg: S.crg, pres: S.pres, planos: S.planos, colet: S.colet, mapas: S.mapas, mapaGeral: S.mapaGeral, fixos: S.fixos, t: S.t });
  document.getElementById('nq').textContent = S.queue.length ? S.queue.length : '';
  const semTreino = !S.dicas.some((d) => d.orig === 'treino' && d.data >= segundaDe(hoje()));
  document.getElementById('nt').textContent = semTreino ? '•' : '';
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
  tab = ['foco', 'cursos', 'semana', 'planos', 'plano', 'coletaneas', 'coletanea', 'cronograma', 'vistas', 'curriculo', 'dicas', 'treinos', 'crono', 'testado', 'importantes', 'biblioteca', 'painel', 'dados', 'conta', 'mapa'].indexOf(t) >= 0 ? t : t === 'busca' ? 'biblioteca' : 'foco';
  if (tab === 'biblioteca') statusBusca();
  if (tab === 'cronograma' && SESSAO && FB.lista) carregarFeedbacks(); // traz o que ele escreveu no outro aparelho
  if (tab === 'conta') { CONTA.erro = ''; CONTA.ok = ''; CONTA.ultimo = ''; if (SESSAO && CONTA.banco !== 'ok') carregarPerfil(); }
  desenharContab();
  document.querySelectorAll('#tabs a').forEach((a) => { if (a.dataset.t === (tab === 'crono' || tab === 'testado' ? 'treinos' : tab === 'dicas' || tab === 'importantes' || tab === 'cronograma' || tab === 'planos' || tab === 'plano' || tab === 'coletaneas' || tab === 'coletanea' ? 'semana' : tab === 'vistas' ? 'painel' : tab)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  render();
}
window.addEventListener('hashchange', () => { limparFicam(); buscaPlano = ''; irPara(location.hash.slice(1)); window.scrollTo(0, 0); });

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
  if (S.prog[id]) { SAIU.set(id, S.prog[id]); FICAM.delete(id); delete S.prog[id]; return salvar(); }
  S.prog[id] = hoje(); FICAM.add(id); SAIU.delete(id);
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
// "+ Plano" em qualquer lugar onde a aula aparece com vídeo (pedido do Carlos, 01/12)
function botaoSemana(id, cls) {
  const on = emAlgumPlano(id);
  return '<button type="button" class="' + (cls || 'btn quiet') + ' semb" data-sem="' + esc(id) + '" aria-pressed="' + on + '" title="' + (on ? 'Tirar do plano' : 'Pôr no plano') + '">' + (on ? '✓ No plano' : '+ Plano') + '</button>';
}
// troca na hora, sem redesenhar a tela (não fecha o vídeo nem a prévia que estão tocando)
function atualizarBotoesSemana(id) {
  const on = emAlgumPlano(id);
  document.querySelectorAll('[data-sem]').forEach((b) => { if (b.dataset.sem !== id) return; b.setAttribute('aria-pressed', on); b.textContent = on ? '✓ No plano' : '+ Plano'; b.title = on ? 'Tirar do plano' : 'Pôr no plano'; });
  document.querySelectorAll('.card[data-id] [data-a="q"]').forEach((b) => { if (b.closest('.card').dataset.id !== id) return; b.setAttribute('aria-pressed', on); b.textContent = on ? 'No plano' : '+ Plano'; });
  const nq = document.getElementById('nq'); if (nq) nq.textContent = S.queue.length ? S.queue.length : '';
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-sem]'); if (!b) return;
  e.preventDefault();
  const id = b.dataset.sem; if (!BYID.has(id)) return;
  if (MP && MP.anchor === b) return fecharMenuPlano();
  abrirMenuPlano([id], b); // 12/12: escolhe em qual plano (ou cria um com nome)
});
function alternarFila(id) { const i = S.queue.indexOf(id); if (i >= 0) S.queue.splice(i, 1); else S.queue.push(id); salvar(); }
// ---------------- Meus planos e Coletâneas (pedidos do Carlos, 12/12) ----------------
// Plano = playlist de AULAS:   S.planos = [{ id: 'pl-…', nome, aulas: [ids de aula],  cat, criado, mt }]
// Coletânea = playlist de TRECHOS (dicas, drills solo/dupla): S.colet = [{ id: 'co-…', nome, itens: [ids de dica], cat, criado, mt }]
// cat = etiquetas do filtro: { jogo, pos: [], fase, tipos: [], mod }. A "Fila de aulas" (S.queue) é a 1ª opção do menu de planos.
function catVazia() { return { jogo: '', pos: [], fase: '', tipos: [], mod: '' }; }
function normCatPlano(c, cu) {
  const r = catVazia(); if (!c || typeof c !== 'object') return r;
  cu = cu || S.custom;
  if (JOGOS[c.jogo]) r.jogo = c.jogo;
  if (Array.isArray(c.pos)) r.pos = [...new Set(c.pos.filter((k) => typeof k === 'string' && (POSL[k] || cu.pos[k])))].slice(0, 30);
  if (FASES[c.fase]) r.fase = c.fase;
  if (Array.isArray(c.tipos)) r.tipos = [...new Set(c.tipos.filter((k) => typeof k === 'string' && (TIPOL[k] || cu.tipo[k])))].slice(0, 30);
  if (c.mod === 'kimono' || c.mod === 'nogi') r.mod = c.mod;
  return r;
}
function normColecao(v, cu, prefixo, campo) {
  if (!Array.isArray(v)) return [];
  const vistos = new Set(), re = new RegExp('^' + prefixo + '-[a-z0-9]{4,24}$');
  return v.filter((p) => p && typeof p.id === 'string' && re.test(p.id) && typeof p.nome === 'string' && p.nome.trim() && !vistos.has(p.id) && vistos.add(p.id))
    .map((p) => ({
      id: p.id, nome: p.nome.trim().slice(0, 60),
      [campo]: Array.isArray(p[campo]) ? [...new Set(p[campo].filter((x) => typeof x === 'string' && x.length <= 40))].slice(0, 600) : [],
      cat: normCatPlano(p.cat, cu), criado: /^\d{4}-\d{2}-\d{2}$/.test(p.criado || '') ? p.criado : '',
      mt: typeof p.mt === 'number' && p.mt > 0 ? p.mt : 0,
    })).slice(0, 100);
}
function normPlanos(v, cu) { return normColecao(v, cu, 'pl', 'aulas'); }
function normColet(v, cu) { return normColecao(v, cu, 'co', 'itens'); }
// o que muda entre plano e coletânea
const KC = {
  plano: { lista: () => S.planos, campo: 'aulas', pref: 'pl', um: 'plano', varios: 'planos', novo: '+ Novo plano', unid: ['aula', 'aulas'], abas: 'planos', aberta: 'plano', ex: 'Raspagens da guarda fechada', o: 'o' },
  colet: { lista: () => S.colet, campo: 'itens', pref: 'co', um: 'coletânea', varios: 'coletâneas', novo: '+ Nova coletânea', unid: ['trecho', 'trechos'], abas: 'coletaneas', aberta: 'coletanea', ex: 'Drills solo de quadril', o: 'a' },
};
function porIdC(tipo, id) { return KC[tipo].lista().find((p) => p.id === id); }
function planoPorId(id) { return porIdC('plano', id); }
function coletPorId(id) { return porIdC('colet', id); }
function emAlgumPlano(id) { return S.queue.indexOf(id) >= 0 || S.planos.some((p) => p.aulas.indexOf(id) >= 0); }
function emColetaneas(dId) { return S.colet.filter((c) => c.itens.indexOf(dId) >= 0); }
function novoIdC(tipo) { return KC[tipo].pref + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function listaDe(tipo, pid) { if (tipo === 'plano' && !pid) return S.queue; const p = porIdC(tipo, pid); return p ? p[KC[tipo].campo] : null; }
function listaDoPlano(pid) { return listaDe('plano', pid); }
function tocouC(tipo, pid) { const p = pid && porIdC(tipo, pid); if (p) p.mt = Date.now(); }
function tocouPlano(pid) { tocouC('plano', pid); }
function nomeDe(tipo, pid) { const p = pid && porIdC(tipo, pid); return p ? p.nome : 'Fila de aulas'; }
function nomeDoPlano(pid) { return nomeDe('plano', pid); }
function unidade(tipo, n) { return n + ' ' + KC[tipo].unid[n === 1 ? 0 : 1]; }
// etiquetas de um plano novo: as do filtro do Foco (aulas) ou do filtro de Treinos (trechos), se ele está lá
function catDoFoco() {
  if (tab === 'foco') return normCatPlano({ jogo: F.jogo !== 'todos' ? F.jogo : '', pos: F.pos !== 'todas' ? [F.pos] : [], fase: F.fase, tipos: F.tipos.slice(), mod: F.mod !== 'todas' ? F.mod : '' });
  if (['treinos', 'dicas', 'importantes'].indexOf(tab) >= 0) return normCatPlano({ jogo: FT.jogo !== 'todos' ? FT.jogo : '', pos: FT.pos !== 'todas' ? [FT.pos] : [], fase: FT.fase, tipos: FT.tipos.slice(), mod: FT.mod !== 'todas' ? FT.mod : '' });
  return catVazia();
}
function rotulosCat(c) {
  return [c.jogo ? JOGOS[c.jogo] : ''].concat(c.pos.map((k) => rotulo('pos', k)), c.fase ? [FASES[c.fase]] : [], c.tipos.map((k) => rotulo('tipo', k)), c.mod === 'kimono' ? ['Só kimono'] : c.mod === 'nogi' ? ['Só NO GI'] : []).filter(Boolean);
}
// o trecho que uma dica mostra: o primeiro vídeo de aula ligado
function trechoDaDica(d) { const r = d && d.refs.find((o) => BYID.has(o.aula)); return r ? { r, x: BYID.get(r.aula) } : null; }

// ---- menu "Salvar em…": planos (aulas) ou coletâneas (trechos) ----
let MP = null; // { tipo, ids, anchor, rect, criando }
function abrirMenuPlano(ids, anchor, tipo) {
  tipo = tipo || 'plano';
  ids = [...new Set(ids.filter((id) => (tipo === 'colet' ? dicaPorId(id) : BYID.has(id))))];
  if (!ids.length) return toast(tipo === 'colet' ? 'Nenhum trecho para pôr na coletânea.' : 'Nenhuma aula para pôr no plano (já vistas ou fora do filtro).');
  MP = { tipo, ids, anchor, criando: false, rect: anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : null };
  desenharMenuPlano();
}
function linhaMenuPlano(pid, nome, lista) {
  const n = MP.ids.length, tem = MP.ids.filter((id) => lista.indexOf(id) >= 0).length;
  const estado = tem === n ? '✓ ' + (MP.tipo === 'colet' ? 'todos' : 'todas') : tem ? tem + ' de ' + n : '';
  return '<button type="button" class="mpl" data-mpl="' + esc(pid) + '" aria-pressed="' + (tem === n) + '"><span class="mplc" aria-hidden="true">' + (tem === n ? '✓' : tem ? '–' : '') + '</span>' +
    '<span class="mpln">' + esc(nome) + '<small>' + unidade(MP.tipo, lista.length) + '</small></span>' + (n > 1 && estado ? '<span class="note">' + estado + '</span>' : '') + '</button>';
}
function desenharMenuPlano() {
  let el = document.getElementById('mplano');
  if (!MP) { if (el) el.remove(); document.removeEventListener('mousedown', foraDoMenuPlano, true); return; }
  if (!el) { el = document.createElement('div'); el.id = 'mplano'; el.className = 'mplano'; el.setAttribute('role', 'dialog'); document.body.appendChild(el); document.addEventListener('mousedown', foraDoMenuPlano, true); }
  const k = KC[MP.tipo], n = MP.ids.length, cols = k.lista().slice().sort((a, b) => (b.mt || 0) - (a.mt || 0));
  el.setAttribute('aria-label', 'Salvar em ' + k.um);
  const titulo = MP.tipo === 'colet' ? (n === 1 ? 'Salvar na coletânea…' : 'Pôr ' + n + ' trechos na coletânea…') : (n === 1 ? 'Salvar em…' : 'Pôr ' + n + ' aulas em…');
  el.innerHTML = '<div class="mphead"><b>' + titulo + '</b><button type="button" class="lk" data-mpx="1" aria-label="Fechar">✕</button></div>' +
    '<div class="mplista">' + (MP.tipo === 'plano' ? linhaMenuPlano('', 'Fila de aulas', S.queue) : '') + cols.map((p) => linhaMenuPlano(p.id, p.nome, p[k.campo])).join('') +
    (MP.tipo === 'colet' && !cols.length ? '<p class="note" style="margin:4px 8px">Você ainda não tem coletâneas. Crie a primeira:</p>' : '') + '</div>' +
    (MP.criando || (MP.tipo === 'colet' && !cols.length) ? '<div class="mpnovo"><input id="mpnome" maxlength="60" placeholder="Nome d' + k.o + ' ' + k.um + ', ex.: ' + k.ex + '" aria-label="Nome d' + k.o + ' nov' + k.o + ' ' + k.um + '"><button type="button" class="btn primary" data-mpcria="1">Criar</button></div>' +
      (rotulosCat(catDoFoco()).length ? '<p class="note mpcat">Etiquetas do filtro: ' + rotulosCat(catDoFoco()).map(esc).join(' · ') + '</p>' : '')
      : '<button type="button" class="btn mpbtnnovo" data-mpnovo="1">' + k.novo + '</button>');
  // posição: perto do botão no PC; embaixo da tela no celular
  const r = MP.anchor && document.body.contains(MP.anchor) ? MP.anchor.getBoundingClientRect() : MP.rect;
  if (r && window.innerWidth > 640) {
    const w = 320, h = el.offsetHeight || 300;
    el.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left)) + 'px';
    const topo = r.bottom + h + 8 < window.innerHeight ? r.bottom + 6 : r.top - h - 6;
    el.style.top = Math.max(8, Math.min(window.innerHeight - h - 8, topo)) + 'px'; // nunca fora da tela
    el.classList.remove('folha');
  } else { el.style.left = ''; el.style.top = ''; el.classList.add('folha'); }
  if (MP.criando) { const i = document.getElementById('mpnome'); if (i) i.focus(); }
}
function foraDoMenuPlano(e) { const el = document.getElementById('mplano'); if (el && !el.contains(e.target) && !(MP && MP.anchor && MP.anchor.contains(e.target))) fecharMenuPlano(); }
function fecharMenuPlano() { MP = null; desenharMenuPlano(); }
function depoisDeMudarPlano(ids, tipo) {
  salvar();
  if (tipo !== 'colet' && ids.length === 1) atualizarBotoesSemana(ids[0]);
  const telas = tipo === 'colet' ? ['coletaneas', 'coletanea', 'dicas', 'importantes', 'testado', 'treinos'] : ['semana', 'planos', 'plano', 'foco', 'cursos', 'curriculo'];
  if (telas.indexOf(tab) >= 0 && document.getElementById('player').hidden && !DI) { const m = MP; render(); MP = m; }
}
function escolherNoMenuPlano(pid) {
  const tipo = MP.tipo, lista = listaDe(tipo, pid); if (!lista) return;
  const ids = MP.ids, nome = nomeDe(tipo, pid);
  if (ids.length === 1) {
    const i = lista.indexOf(ids[0]);
    if (i >= 0) lista.splice(i, 1); else lista.push(ids[0]);
    tocouC(tipo, pid); toast(i >= 0 ? 'Saiu de "' + nome + '"' : 'Entrou em "' + nome + '"');
    depoisDeMudarPlano(ids, tipo); desenharMenuPlano(); return;
  }
  let k = 0; ids.forEach((id) => { if (lista.indexOf(id) < 0) { lista.push(id); k++; } });
  tocouC(tipo, pid); toast(k ? unidade(tipo, k) + ' em "' + nome + '"' : 'Já estavam em "' + nome + '"');
  fecharMenuPlano(); depoisDeMudarPlano(ids, tipo);
}
function criarPlanoDoMenu() {
  const tipo = MP.tipo, k = KC[tipo], i = document.getElementById('mpnome'), nome = (i && i.value || '').trim();
  if (!nome) { if (i) { i.focus(); i.placeholder = 'Escreva um nome para ' + k.o + ' ' + k.um; } return; }
  const p = { id: novoIdC(tipo), nome: nome.slice(0, 60), [k.campo]: MP.ids.slice(), cat: catDoFoco(), criado: hoje(), mt: Date.now() };
  k.lista().push(p);
  toast((tipo === 'colet' ? 'Coletânea "' : 'Plano "') + p.nome + '" criad' + k.o + ' com ' + unidade(tipo, MP.ids.length));
  const ids = MP.ids; fecharMenuPlano(); depoisDeMudarPlano(ids, tipo);
}
document.addEventListener('click', (e) => {
  const el = document.getElementById('mplano'); if (!el || !el.contains(e.target) || !MP) return;
  const b = e.target.closest('[data-mpl],[data-mpx],[data-mpnovo],[data-mpcria]'); if (!b) return;
  e.preventDefault();
  if (b.dataset.mpx) return fecharMenuPlano();
  if (b.dataset.mpnovo) { MP.criando = true; return desenharMenuPlano(); }
  if (b.dataset.mpcria) return criarPlanoDoMenu();
  return escolherNoMenuPlano(b.dataset.mpl);
});
document.addEventListener('keydown', (e) => {
  if (!MP) return;
  if (e.key === 'Escape') { e.stopPropagation(); return fecharMenuPlano(); }
  if (e.key === 'Enter' && e.target.id === 'mpnome') { e.preventDefault(); criarPlanoDoMenu(); }
}, true);
window.addEventListener('resize', () => { if (MP) desenharMenuPlano(); });
// botão "📚 Coletânea" nos cartões de dica/trecho
function botaoColet(d) {
  const n = emColetaneas(d.id).length;
  return '<button type="button" class="btn quiet" data-coletm="' + esc(d.id) + '" aria-pressed="' + !!n + '">' + (n ? '📚 Em ' + (n === 1 ? '1 coletânea' : n + ' coletâneas') : '📚 + Coletânea') + '</button>';
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-coletm]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  if (MP && MP.anchor === b) return fecharMenuPlano();
  abrirMenuPlano([b.dataset.coletm], b, 'colet');
}, true);

// ---- filtro pelas etiquetas (Meus planos e Coletâneas, cada um com o seu) ----
const FP = Object.assign({ jogo: '', pos: '', fase: '', tipo: '', mod: '' }, lsGet('filtroPlanos', {}));
const FCO = Object.assign({ jogo: '', pos: '', fase: '', tipo: '', mod: '' }, lsGet('filtroColet', {}));
function passaCat(c, o) { return (!o.jogo || c.jogo === o.jogo) && (!o.pos || c.pos.indexOf(o.pos) >= 0) && (!o.fase || c.fase === o.fase) && (!o.tipo || c.tipos.indexOf(o.tipo) >= 0) && (!o.mod || c.mod === o.mod); }
function passaFP(p) { return passaCat(p.cat, FP); }
function filtroEtiquetas(ps, est, attr, quais) {
  const conta = (campo, v) => ps.filter((p) => passaCat(p.cat, Object.assign({}, est, { [campo]: v }))).length;
  const usadas = (campo) => { const s = new Set(); ps.forEach((p) => [].concat(p.cat[campo] || []).forEach((k) => k && s.add(k))); return s; };
  const chips = (campo, ks, rot) => '<button class="chip" ' + attr + '="' + campo + ':" aria-pressed="' + !est[campo] + '">Todos<small>' + conta(campo, '') + '</small></button>' +
    ks.map((k) => '<button class="chip" ' + attr + '="' + campo + ':' + k + '" aria-pressed="' + (est[campo] === k) + '">' + esc(rot(k)) + '<small>' + conta(campo, k) + '</small></button>').join('');
  const jogos = Object.keys(JOGOS).filter((k) => usadas('jogo').has(k)), pos = Object.keys(todos('pos')).filter((k) => usadas('pos').has(k)), tipos = Object.keys(todos('tipo')).filter((k) => usadas('tipos').has(k));
  if (!jogos.length && !pos.length && !tipos.length && !usadas('fase').size && !usadas('mod').size) return '<p class="note">Dê etiquetas a' + (quais === 'coletâneas' ? 's ' : 'os ') + quais + ' (jogo, posição, fase, objetivo) em "Editar" para poder filtrar aqui.</p>';
  let h = '<div class="box ftr">';
  if (jogos.length) h += '<div class="label" style="margin-top:2px">Jogo</div><div class="chips wrapdesk">' + chips('jogo', jogos, (k) => JOGOS[k]) + '</div>';
  if (pos.length) h += '<div class="label">Posição</div><div class="chips wrapdesk">' + chips('pos', pos, (k) => rotulo('pos', k)) + '</div>';
  if (usadas('fase').size) h += '<div class="label">Fase</div><div class="chips wrapdesk">' + chips('fase', Object.keys(FASES).filter((k) => usadas('fase').has(k)), (k) => FASES[k]) + '</div>';
  if (tipos.length) h += '<div class="label">Tipo de objetivo</div><div class="chips wrapdesk">' + chips('tipo', tipos, (k) => rotulo('tipo', k)) + '</div>';
  if (usadas('mod').size) h += '<div class="label">Modalidade</div><div class="chips wrapdesk">' + chips('mod', ['kimono', 'nogi'].filter((k) => usadas('mod').has(k)), (k) => (k === 'kimono' ? 'Só kimono' : 'Só NO GI')) + '</div>';
  return h + '</div>';
}
function tagsHtml(c) { const t = rotulosCat(c); return t.length ? '<div class="impmeta">' + t.map((x) => '<span class="tag">' + esc(x) + '</span>').join('') + '</div>' : ''; }

// ---- aba "Meus planos" ----
function vPlanos() {
  const lista = S.planos.filter(passaFP).sort((a, b) => (b.mt || 0) - (a.mt || 0));
  let h = abasSemana('planos') + '<div class="sum"><div><b>' + S.planos.length + (S.planos.length === 1 ? ' plano' : ' planos') + '</b> <span class="note">como playlists: dê um nome, junte as aulas e etiquete</span></div><button class="btn primary" data-cnovo="plano">+ Novo plano</button></div>';
  if (!S.planos.length) return h + '<div class="empty">Nenhum plano ainda. Toque em <b>+ Novo plano</b>, ou em <b>+ Plano</b> em qualquer aula e escolha "+ Novo plano". No Foco, o plano novo já vem com as etiquetas do filtro.</div>';
  h += filtroEtiquetas(S.planos, FP, 'data-fp', 'planos');
  if (!lista.length) return h + '<div class="empty">Nenhum plano com essas etiquetas. <button class="btn quiet" data-fp="limpar:1">Mostrar todos</button></div>';
  return h + '<div class="pllista">' + lista.map(cartaoPlano).join('') + '</div>';
}
function cartaoPlano(p) {
  const xs = p.aulas.map((id) => BYID.get(id)).filter(Boolean), vistas = xs.filter((x) => S.prog[x.id]).length, tot = xs.reduce((s, x) => s + (x.min || 0), 0);
  const pct = xs.length ? Math.round(vistas / xs.length * 100) : 0;
  const capa = xs.slice(0, 4).map((x) => '<span class="rthumb">' + fundoMini(x) + '</span>').join('') || '<span class="rthumb plvazio">▶</span>';
  return '<article class="plcard"><a class="plcapa" href="#plano" data-plabre="' + esc(p.id) + '" aria-label="Abrir o plano ' + esc(p.nome) + '">' + capa + '<span class="pln">' + xs.length + '</span></a>' +
    '<div class="pltx"><a class="pltit" href="#plano" data-plabre="' + esc(p.id) + '">' + esc(p.nome) + '</a>' +
    '<div class="note">' + unidade('plano', xs.length) + ' · ' + vistas + ' vistas · ' + horas(tot) + '</div>' +
    '<div class="bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>' + (tagsHtml(p.cat) || '<div class="note">Sem etiquetas</div>') +
    '<div class="row impacts"><button class="btn" data-plabre="' + esc(p.id) + '">Abrir</button><button class="btn quiet" data-ced="plano|' + esc(p.id) + '">Editar</button></div></div></article>';
}
let PLA = lsGet('planoAberto', '');
function vPlano() {
  const p = planoPorId(PLA);
  if (!p) return abasSemana('planos') + '<div class="empty">Esse plano não existe mais. <a href="#planos">Ver meus planos</a></div>';
  return abasSemana('planos') + '<div class="sum"><div><a class="lk" href="#planos">← Meus planos</a><h3 class="plnome">' + esc(p.nome) + '</h3>' + tagsHtml(p.cat) + '</div>' +
    '<div class="row" style="gap:6px"><button class="btn" data-ced="plano|' + esc(p.id) + '">Editar nome e etiquetas</button></div></div>' + corpoDaLista(p.aulas, p.id);
}

// ---- aba "Coletâneas": playlists de trechos ----
function itensDaColet(c) { return c.itens.map(dicaPorId).filter(Boolean); }
function duracaoTrechos(ds) { return ds.reduce((s, d) => { const t = trechoDaDica(d); return s + (t && t.r.ts != null && t.r.fim != null ? t.r.fim - t.r.ts : 0); }, 0); }
function vColetaneas() {
  const lista = S.colet.filter((c) => passaCat(c.cat, FCO)).sort((a, b) => (b.mt || 0) - (a.mt || 0));
  let h = abasSemana('coletaneas') + '<div class="sum"><div><b>' + S.colet.length + (S.colet.length === 1 ? ' coletânea' : ' coletâneas') + '</b> <span class="note">playlists de trechos: dicas, drills solo e em dupla, para rever em sequência</span></div><button class="btn primary" data-cnovo="colet">+ Nova coletânea</button></div>';
  if (!S.colet.length) return h + '<div class="empty">Nenhuma coletânea ainda. Toque em <b>+ Nova coletânea</b>. Para pôr um trecho nela: em qualquer dica ou drill (Dicas, Dicas importantes, Testado no treino), toque em <b>📚 + Coletânea</b>; ou marque a coletânea na própria <b>Nova dica</b>, ao salvar um trecho de aula.</div>';
  h += filtroEtiquetas(S.colet, FCO, 'data-fco', 'coletâneas');
  if (!lista.length) return h + '<div class="empty">Nenhuma coletânea com essas etiquetas. <button class="btn quiet" data-fco="limpar:1">Mostrar todas</button></div>';
  return h + '<div class="pllista">' + lista.map(cartaoColet).join('') + '</div>';
}
function cartaoColet(c) {
  const ds = itensDaColet(c), seg = duracaoTrechos(ds);
  const capa = ds.map(trechoDaDica).filter(Boolean).slice(0, 4).map((t) => '<span class="rthumb">' + fundoMini(t.x) + '</span>').join('') || '<span class="rthumb plvazio">📚</span>';
  const kinds = {}; ds.forEach((d) => { kinds[d.k] = (kinds[d.k] || 0) + 1; });
  return '<article class="plcard"><a class="plcapa" href="#coletanea" data-coabre="' + esc(c.id) + '" aria-label="Abrir a coletânea ' + esc(c.nome) + '">' + capa + '<span class="pln">' + ds.length + '</span></a>' +
    '<div class="pltx"><a class="pltit" href="#coletanea" data-coabre="' + esc(c.id) + '">' + esc(c.nome) + '</a>' +
    '<div class="note">' + unidade('colet', ds.length) + (seg ? ' · ' + tempo(seg) + ' de vídeo' : '') + (ds.length ? ' · ' + Object.keys(kinds).map((k) => kinds[k] + ' ' + KINDL[k].toLowerCase()).join(', ') : '') + '</div>' +
    (tagsHtml(c.cat) || '<div class="note">Sem etiquetas</div>') +
    '<div class="row impacts">' + (ds.some((d) => trechoDaDica(d)) && LOCAL ? '<button class="btn primary" data-coplay="' + esc(c.id) + '|0">▶ Assistir em sequência</button>' : '') +
    '<button class="btn" data-coabre="' + esc(c.id) + '">Abrir</button><button class="btn quiet" data-ced="colet|' + esc(c.id) + '">Editar</button></div></div></article>';
}
let COA = lsGet('coletAberta', '');
function vColetanea() {
  const c = coletPorId(COA);
  if (!c) return abasSemana('coletaneas') + '<div class="empty">Essa coletânea não existe mais. <a href="#coletaneas">Ver coletâneas</a></div>';
  const ds = itensDaColet(c), seg = duracaoTrechos(ds);
  let h = abasSemana('coletaneas') + '<div class="sum"><div><a class="lk" href="#coletaneas">← Coletâneas</a><h3 class="plnome">' + esc(c.nome) + '</h3>' + tagsHtml(c.cat) +
    '<div class="note">' + unidade('colet', ds.length) + (seg ? ' · ' + tempo(seg) + ' de vídeo' : '') + '</div></div>' +
    '<div class="row" style="gap:6px">' + (ds.some((d) => trechoDaDica(d)) && LOCAL ? '<button class="btn primary" data-coplay="' + esc(c.id) + '|0">▶ Assistir em sequência</button>' : '') +
    '<button class="btn" data-ced="colet|' + esc(c.id) + '">Editar nome e etiquetas</button></div></div>';
  if (!ds.length) return h + '<div class="empty">Esta coletânea ainda não tem trechos. Em qualquer dica ou drill, toque em <b>📚 + Coletânea</b> e escolha esta.</div>';
  return h + '<ol class="implist colist">' + ds.map((d, i) => itemColet(c, d, i, ds.length)).join('') + '</ol>';
}
function itemColet(c, d, i, n) {
  const t = trechoDaDica(d), ri = t ? d.refs.indexOf(t.r) : -1;
  let thumb = '<span class="rthumb impvazio" aria-hidden="true">📚</span>', video = '';
  if (t) { const pv = previa(t.r, t.x, 'co|' + c.id + '|' + d.id); thumb = pv.botao; video = pv.video; }
  else if (d.yt.length) thumb = '<a class="ytmini" href="' + esc(urlYoutube(d.yt[0])) + '" target="_blank" rel="noopener" title="Abrir no YouTube"><img src="https://i.ytimg.com/vi/' + esc(d.yt[0].v) + '/mqdefault.jpg" alt="" loading="lazy"><span class="play" aria-hidden="true">▶</span></a>';
  const linhas = d.faca.split('\n'), meta = (d.k !== 'dica' ? [KINDL[d.k]] : []).concat(d.imp ? ['📌 Importante'] : [], d.pos.map((k) => rotulo('pos', k)), d.fase ? [FASES[d.fase]] : []);
  const ver = t && LOCAL && tocaNoNavegador(t.x) ? '<button class="btn quiet" data-coplay="' + esc(c.id) + '|' + i + '">▶ Daqui em diante</button>' : t && LOCAL ? '<button class="btn quiet" data-da="abrir" data-ref="' + ri + '">Abrir o vídeo</button>' : '';
  return '<li class="impit" data-dica="' + esc(d.id) + '">' + thumb + '<div class="imptx"><b><span class="conum">' + (i + 1) + '.</span> ' + esc(linhas[0]) + '</b>' +
    (meta.length ? '<div class="impmeta">' + meta.map((m) => '<span class="tag">' + esc(m) + '</span>').join('') + '</div>' : '') +
    (t ? '<div class="note">' + (t.r.ts != null || t.r.nome ? '<b>▶ ' + trechoRot(t.r) + '</b> · ' : '') + esc(t.x.t) + ' · ' + esc(t.x.c) + '</div>' : '') +
    '<div class="row impacts">' + ver + '<button class="btn quiet" data-da="ed">Editar</button>' +
    '<button class="btn quiet" data-comove="' + i + '|-1"' + (i ? '' : ' disabled') + ' aria-label="Subir">↑</button><button class="btn quiet" data-comove="' + i + '|1"' + (i < n - 1 ? '' : ' disabled') + ' aria-label="Descer">↓</button>' +
    '<button class="btn quiet" data-cotira="' + esc(d.id) + '">Tirar da coletânea</button></div></div>' + video + '</li>';
}
// ---- assistir a coletânea em sequência: um trecho depois do outro no player ----
function tocarColetanea(cid, i) {
  const c = coletPorId(cid); if (!c) return;
  const seq = itensDaColet(c).map((d) => ({ d, t: trechoDaDica(d) })).filter((o) => o.t && tocaNoNavegador(o.t.x));
  if (!seq.length) return toast('Nenhum trecho desta coletânea abre no player (só no VLC).');
  const todos = itensDaColet(c), alvo = todos[i];
  let j = alvo ? seq.findIndex((o) => o.d.id === alvo.id) : 0; if (j < 0) j = 0;
  tocarItemSeq({ cid, nome: c.nome, seq, j });
}
function tocarItemSeq(Q) {
  const o = Q.seq[Q.j]; if (!o) return;
  if (PL) fecharPlayer();
  abrirPlayer(o.t.x.id, null, o.t.r.ts != null ? o.t.r.ts : undefined);
  if (!PL) return;
  PL.seq = Q;
  const head = document.querySelector('#player .phead');
  if (head) head.insertAdjacentHTML('afterend', '<div class="coseq"><span>📚 <b>' + esc(Q.nome) + '</b> · trecho ' + (Q.j + 1) + ' de ' + Q.seq.length + ': ' + esc(curto(o.d)) + (o.t.r.ts != null || o.t.r.nome ? ' <span class="note">(' + trechoRot(o.t.r) + ')</span>' : '') + '</span>' +
    '<span class="row" style="gap:6px"><button class="btn quiet" data-pl="seqant"' + (Q.j ? '' : ' disabled') + '>⏮ Anterior</button><button class="btn quiet" data-pl="seqprox"' + (Q.j < Q.seq.length - 1 ? '' : ' disabled') + '>Próximo ⏭</button></span></div>');
  const v = document.getElementById('plv'); if (!v) return;
  const fim = o.t.r.fim;
  const passar = () => { if (!PL || PL.seq !== Q) return; if (Q.j < Q.seq.length - 1) { tocarItemSeq(Object.assign({}, Q, { j: Q.j + 1 })); } else { v.pause(); toast('Fim da coletânea "' + Q.nome + '"'); } };
  if (fim != null) v.addEventListener('timeupdate', function ver() { if (v.currentTime >= fim) { v.removeEventListener('timeupdate', ver); passar(); } });
  v.addEventListener('ended', passar);
}

// ---- editor de plano ou coletânea (nome + etiquetas do filtro) ----
let PE = null; // { tipo, id, nome, cat, ids }
function abrirEditorPlano(id, ids, tipo) {
  tipo = tipo || 'plano';
  const p = id && porIdC(tipo, id);
  PE = p ? { tipo, id: p.id, nome: p.nome, cat: JSON.parse(JSON.stringify(p.cat)), ids: null } : { tipo, id: '', nome: '', cat: catDoFoco(), ids: ids || [] };
  desenharEditorPlano();
}
function desenharEditorPlano() {
  let el = document.getElementById('pledit');
  if (!PE) { if (el) el.remove(); if (!PL && !DI && !ED) document.body.classList.remove('travado'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'pledit'; el.className = 'pledit'; document.body.appendChild(el); }
  const k = KC[PE.tipo], c = PE.cat, chip = (campo, kk, nome, on) => '<button type="button" class="chip" data-pe="' + campo + ':' + kk + '" aria-pressed="' + on + '">' + esc(nome) + '</button>';
  let pos = '';
  GRUPOS.forEach(([, ks]) => { const vis = ks.filter((kk) => POSL[kk]); if (vis.length) pos += (pos ? '<span class="sep" aria-hidden="true"></span>' : '') + vis.map((kk) => chip('pos', kk, POSL[kk], c.pos.indexOf(kk) >= 0)).join(''); });
  el.innerHTML = '<div class="plsheet" role="dialog" aria-modal="true" aria-labelledby="petit"><h3 id="petit">' + (PE.id ? 'Editar ' + k.um : (k.o === 'a' ? 'Nova ' : 'Novo ') + k.um) + '</h3>' +
    '<label class="label" for="penome">Nome</label><input id="penome" class="campo" maxlength="60" value="' + esc(PE.nome) + '" placeholder="Ex.: ' + k.ex + '">' +
    '<p class="note">Etiquetas (as mesmas do filtro). Servem para achar ' + k.o + ' ' + k.um + ' depois.</p>' +
    '<div class="label">Jogo</div><div class="chips wrapdesk">' + Object.keys(JOGOS).map((kk) => chip('jogo', kk, JOGOS[kk], c.jogo === kk)).join('') + '</div>' +
    '<div class="label">Posição</div><div class="chips wrapdesk">' + pos + '</div>' +
    '<div class="label">Fase</div><div class="chips wrapdesk">' + Object.keys(FASES).map((kk) => chip('fase', kk, FASES[kk], c.fase === kk)).join('') + '</div>' +
    '<div class="label">Tipo de objetivo</div><div class="chips wrapdesk">' + Object.keys(todos('tipo')).map((kk) => chip('tipos', kk, rotulo('tipo', kk), c.tipos.indexOf(kk) >= 0)).join('') + '</div>' +
    '<div class="label">Modalidade</div><div class="chips wrapdesk">' + chip('mod', 'kimono', 'Só kimono', c.mod === 'kimono') + chip('mod', 'nogi', 'Só NO GI', c.mod === 'nogi') + '</div>' +
    '<p class="note" id="pemsg"></p><div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn primary" data-pea="salvar">Salvar</button><button type="button" class="btn" data-pea="cancelar">Cancelar</button>' +
    (PE.id ? '<button type="button" class="btn quiet danger" data-pea="apagar" style="margin-left:auto">' + (PE.apagar ? 'Toque de novo para apagar' : 'Apagar ' + k.um) + '</button>' : '') + '</div></div>';
  document.body.classList.add('travado');
}
document.addEventListener('click', (e) => {
  const el = document.getElementById('pledit'); if (!el || !PE) return;
  if (e.target === el) { PE = null; return desenharEditorPlano(); }
  const b = e.target.closest('[data-pe],[data-pea]'); if (!b || !el.contains(b)) return;
  PE.nome = document.getElementById('penome').value;
  if (b.dataset.pe) {
    const [campo, kk] = b.dataset.pe.split(':'), c = PE.cat;
    if (campo === 'pos' || campo === 'tipos') { const i = c[campo].indexOf(kk); if (i >= 0) c[campo].splice(i, 1); else c[campo].push(kk); }
    else c[campo] = c[campo] === kk ? '' : kk;
    return desenharEditorPlano();
  }
  const a = b.dataset.pea, tipo = PE.tipo, k = KC[tipo];
  if (a === 'cancelar') { PE = null; return desenharEditorPlano(); }
  if (a === 'apagar') {
    if (!PE.apagar) { PE.apagar = true; return desenharEditorPlano(); }
    const p = porIdC(tipo, PE.id), arr = k.lista(); arr.splice(arr.indexOf(p), 1); PE = null; desenharEditorPlano(); salvar();
    toast((tipo === 'colet' ? 'Coletânea "' : 'Plano "') + (p ? p.nome : '') + '" apagad' + k.o + (tipo === 'colet' ? ' (os trechos continuam em Dicas)' : ' (as aulas continuam na biblioteca)'));
    if (tab === k.aberta) location.hash = '#' + k.abas; else render(); return;
  }
  if (a === 'salvar') {
    const nome = PE.nome.trim(); if (!nome) { document.getElementById('pemsg').textContent = 'Escreva um nome.'; return document.getElementById('penome').focus(); }
    let p = PE.id && porIdC(tipo, PE.id);
    if (p) { p.nome = nome.slice(0, 60); p.cat = normCatPlano(PE.cat); p.mt = Date.now(); toast('Salvo'); }
    else { p = { id: novoIdC(tipo), nome: nome.slice(0, 60), [k.campo]: PE.ids.slice(), cat: normCatPlano(PE.cat), criado: hoje(), mt: Date.now() }; k.lista().push(p); toast((tipo === 'colet' ? 'Coletânea "' : 'Plano "') + p.nome + '" criad' + k.o); }
    PE = null; desenharEditorPlano(); salvar(); render();
  }
});
document.addEventListener('keydown', (e) => { if (PE && e.key === 'Escape') { e.stopPropagation(); PE = null; desenharEditorPlano(); } }, true);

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
  if (cos) return abrirMenuPlano(outrasDoCurriculo(cos.dataset.curoutsem).filter((x) => !S.prog[x.id]).map((x) => x.id), cos);
  const ca = t.closest('[data-curarea]');
  if (ca) {
    const a = CURRICULO.areas.find((z) => z.id === ca.dataset.curarea), mapa = aulasDoCurriculo(), ids = [];
    a.itens.forEach((it) => (mapa.get(it.id) || []).forEach((x) => { if (!S.prog[x.id]) ids.push(x.id); }));
    return abrirMenuPlano(ids, ca);
  }
  // Testado no treino (categorias e filtros; os botões do cartão da dica seguem abaixo, em Dicas)
  if (tab === 'testado' && cliqueTestado(t)) return;
  // Dicas
  const da = t.closest('[data-da]');
  if (da) {
    const d = S.dicas.find((x) => x.id === da.closest('[data-dica]').dataset.dica); if (!d) return;
    if (da.dataset.da === 'star') { d.star = !d.star; d.mt = Date.now(); if (d.star && !d.prox) d.prox = hoje(); salvar(); return render(); }
    if (da.dataset.da === 'ed') return abrirDica(d.id);
    if (da.dataset.da === 'abrir') { const r = d.refs[+da.dataset.ref || 0]; return r ? chamarLocal('/api/abrir', r.aula, r.ts, r.fim) : undefined; }
    if (da.dataset.da === 'prox') return abrirDica(null, null, d.id);
    if (da.dataset.da === 'sei') { d.sei = !d.sei; d.mt = Date.now(); salvar(); toast(d.sei ? 'Marcado: já sei fazer' : 'Desmarcado'); return render(); }
  }
  const pvb = t.closest('[data-prev]');
  if (pvb) { const k = pvb.dataset.prev; if (PREV.has(k)) PREV.delete(k); else PREV.add(k); return render(); }
  const iv = t.closest('[data-impver]');
  if (iv) { const [id, ts] = iv.dataset.impver.split('|'); return abrirPlayer(id, iv, ts === '' ? undefined : +ts); }
  const vai = t.closest('[data-vai]');
  if (vai) return irParaDica(vai.dataset.vai);
  const dv = t.closest('[data-dvis]');
  if (dv) { FD.vista = dv.dataset.dvis; return render(); }
  const dc = t.closest('[data-dcol]');
  if (dc) { FD.col = dc.dataset.dcol; lsSet('dicasCol', FD.col); return render(); }
  if (t.id === 'dnova') { abrirDica(null, null); if (tab === 'importantes') { DI.imp = true; redesenharDica(); } return; } // nova dica aberta em "Dicas importantes" já vem marcada
  if (t.id === 'tnovo') return abrirDica(null, null, null, true);
  const pr = t.closest('[data-pres]');
  if (pr) { const d = pr.dataset.pres; if (d in S.pres) delete S.pres[d]; else S.pres[d] = ultimoTempo(); salvar(); return render(); }
  const pdd = t.closest('[data-presd]');
  if (pdd) { const d = pdd.dataset.presd; if (!(d in S.pres)) { S.pres[d] = ultimoTempo(); salvar(); } presSel = d; return render(); }
  const pvs = t.closest('[data-presvista]');
  if (pvs) { presVista = pvs.dataset.presvista; lsSet('presVista', presVista); return render(); }
  const pir = t.closest('[data-presir]');
  if (pir) { const [a, m] = pir.dataset.presir.split('-').map(Number), hj = hoje(); presVista = 'mes'; lsSet('presVista', presVista); presMes = (a - +hj.slice(0, 4)) * 12 + m - +hj.slice(5, 7); presSel = ''; return render(); }
  const pms = t.closest('[data-presmes]');
  if (pms) { const k = +pms.dataset.presmes; presMes = k ? Math.min(0, presMes + k) : 0; presSel = ''; return render(); }
  const pss = t.closest('[data-presem]');
  if (pss) { const k = +pss.dataset.presem; presSem = k ? Math.min(0, presSem + k) : 0; return render(); }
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
  if (t.id === 'dtodas') { Object.assign(FD, { so: 'todas', pos: '', obj: '', k: '', tec: '' }); limparFT(); return render(); }
  if (cliqueFT(t)) return;
  const dp = t.closest('[data-dicaspos]');
  if (dp) { limparFT(); if (dp.dataset.dicaspos && dp.dataset.dicaspos !== '-') FT.pos = dp.dataset.dicaspos; salvarFT(); FD.so = 'todas'; REV = null; location.hash = '#dicas'; return; }
  // Cursos
  const ac = t.closest('[data-abrecurso]');
  if (ac) { e.preventDefault(); return abrirCurso(ac.dataset.abrecurso); }
  const fx = t.closest('[data-fixar]');
  if (fx) {
    const nome = fx.dataset.fixar, i = S.fixos.indexOf(nome);
    if (i >= 0) S.fixos.splice(i, 1); else S.fixos.push(nome);
    salvar(); render(); return toast(i >= 0 ? 'Saiu do topo' : 'Fixado no topo dos cursos');
  }
  const fm = t.closest('[data-fixmov]');
  if (fm) {
    const p = fm.dataset.fixmov.lastIndexOf('|'), nome = fm.dataset.fixmov.slice(0, p), d = +fm.dataset.fixmov.slice(p + 1);
    const vis = S.fixos.filter((n) => L.some((x) => x.c === n)), i = vis.indexOf(nome), j = i + d; if (i < 0 || j < 0 || j >= vis.length) return;
    const outro = vis[j], a = S.fixos.indexOf(nome), b = S.fixos.indexOf(outro); S.fixos[a] = outro; S.fixos[b] = nome;
    salvar(); return render();
  }
  const cb = t.closest('[data-curso]');
  if (cb) return abrirCurso(cb.dataset.curso);
  if (t.id === 'curvoltar') { limparFicam(); CUR = null; lsSet('curso', null); render(); return window.scrollTo(0, 0); }
  const co = t.closest('[data-cord]');
  if (co) { ordemCursos = co.dataset.cord; lsSet('ordemCursos', ordemCursos); return render(); }
  if (t.id === 'curadd') {
    return abrirMenuPlano(L.filter((x) => x.c === CUR && !S.prog[x.id]).sort(ordemDaPasta).map((x) => x.id), t);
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
    const p = t.dataset.addpos;
    return abrirMenuPlano(ordenarPorEtapa(filtrar(false).filter((x) => posDe(x).indexOf(p) >= 0)).map((x) => x.id), t);
  }
  if (t.dataset.addetapa) {
    const [i0, p] = t.dataset.addetapa.split('|'), i = +i0;
    return abrirMenuPlano(ordenarPorEtapa(filtrar(false)).filter((x) => etapaDe(x) === i && (!p || posDe(x).indexOf(p) >= 0)).map((x) => x.id), t);
  }
  if (t.id === 'maisat') { F.limAt = 9999; return render(); }
  if (t.id === 'addall') {
    const a = (F.vista === 'etapas' ? ordenarPorEtapa(filtrar(false)) : F.vista === 'posetapa' ? ordenarPorPosEtapa(filtrar(false)) : ordenar(filtrar(false))).slice(0, LIM_SEMANA);
    return abrirMenuPlano(a.map((x) => x.id), t);
  }
  if (t.id === 'clrdone') { const l = listaAberta(); if (l) { const f = l.filter((id) => !S.prog[id]); l.length = 0; l.push(...f); tocouPlano(pidAberto()); salvar(); } return render(); }
  if (t.id === 'clrall') {
    const l = listaAberta(); if (!l) return;
    if (Date.now() - confirmaLimpar > 4000) { confirmaLimpar = Date.now(); t.textContent = 'Toque de novo para tirar ' + l.length + ' aulas'; return; }
    l.length = 0; tocouPlano(pidAberto()); confirmaLimpar = 0; salvar(); render(); return toast(pidAberto() ? 'Plano esvaziado' : 'Fila limpa');
  }
  const tpl = t.closest('[data-tirapl]');
  if (tpl) { const l = listaAberta(), i = l ? l.indexOf(tpl.dataset.tirapl) : -1; if (i >= 0) { l.splice(i, 1); tocouPlano(pidAberto()); salvar(); render(); toast('Saiu de "' + nomeDoPlano(pidAberto()) + '"'); } return; }
  const pab = t.closest('[data-plabre]');
  if (pab) { e.preventDefault(); PLA = pab.dataset.plabre; buscaPlano = ''; lsSet('planoAberto', PLA); if (location.hash === '#plano') render(); else location.hash = '#plano'; return; }
  const ced = t.closest('[data-ced]');
  if (ced) { const [tp, id] = ced.dataset.ced.split('|'); return abrirEditorPlano(id, null, tp); }
  const cnv = t.closest('[data-cnovo]');
  if (cnv) return abrirEditorPlano(null, null, cnv.dataset.cnovo);
  const coab = t.closest('[data-coabre]');
  if (coab) { e.preventDefault(); COA = coab.dataset.coabre; lsSet('coletAberta', COA); if (location.hash === '#coletanea') render(); else location.hash = '#coletanea'; return; }
  const cpl = t.closest('[data-coplay]');
  if (cpl) { const [cid, i] = cpl.dataset.coplay.split('|'); return tocarColetanea(cid, +i || 0); }
  const cmv = t.closest('[data-comove]');
  if (cmv) { const c = coletPorId(COA); if (!c) return; const vivos = c.itens.filter((id) => dicaPorId(id)); const [i0, dlt] = cmv.dataset.comove.split('|').map(Number), j = i0 + dlt; if (j < 0 || j >= vivos.length) return; [vivos[i0], vivos[j]] = [vivos[j], vivos[i0]]; c.itens = vivos; c.mt = Date.now(); salvar(); return render(); }
  const ctr = t.closest('[data-cotira]');
  if (ctr) { const c = coletPorId(COA); if (!c) return; c.itens = c.itens.filter((id) => id !== ctr.dataset.cotira); c.mt = Date.now(); salvar(); render(); return toast('Saiu de "' + c.nome + '" (continua em Dicas)'); }
  const fcb = t.closest('[data-fco]');
  if (fcb) { const [k, v] = fcb.dataset.fco.split(':'); if (k === 'limpar') Object.assign(FCO, { jogo: '', pos: '', fase: '', tipo: '', mod: '' }); else FCO[k] = v; lsSet('filtroColet', FCO); return render(); }
  const fpb = t.closest('[data-fp]');
  if (fpb) { const [k, v] = fpb.dataset.fp.split(':'); if (k === 'limpar') Object.assign(FP, { jogo: '', pos: '', fase: '', tipo: '', mod: '' }); else FP[k] = v; lsSet('filtroPlanos', FP); return render(); }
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
  else if (a === 'q') { if (MP && MP.anchor === b) fecharMenuPlano(); else abrirMenuPlano([id], b); }
  else if (a === 'fav') { alternarFav(id); render(); }
  else if (a === 'qeq') abrirMenuPlano([b.dataset.eq], b);
  else if (a === 'troca') { const l = listaAberta() || S.queue, i = l.indexOf(id); if (i >= 0) { if (l.indexOf(b.dataset.eq) >= 0) l.splice(i, 1); else l[i] = b.dataset.eq; } tocouPlano(pidAberto()); salvar(); render(); toast('Aula trocada no plano'); }
  else if (a === 'ed') abrirEdicao(id);
  else if (a === 'dica') abrirDica(null, id);
  else if (a === 'copiar') copiar(BYID.get(id).path, b);
  else if (a === 'abrir') chamarLocal('/api/abrir', id);
  else if (a === 'ver') { e.preventDefault(); abrirPlayer(id, b); }
  else if (a === 'pasta') chamarLocal('/api/pasta', id);
});
document.getElementById('main').addEventListener('change', (e) => {
  const id = e.target.id;
  if (id === 'fttec' || id === 'ftcon') { FT[id === 'fttec' ? 'tec' : 'con'] = e.target.value; salvarFT(); return render(); }
  if (id === 'ftnov') { FT.novas = e.target.checked; salvarFT(); return render(); }
  if (e.target.dataset.prestempo) { const d = e.target.dataset.prestempo; S.pres[d] = +e.target.value || 0; salvar(); render(); return toast(S.pres[d] ? 'Treino de ' + minTxt(S.pres[d]) + ' anotado' : 'Tempo apagado'); }
  if (id === 'dk') { FD.k = e.target.value; return render(); }
  if (id === 'curfx' && CUR) { S.cf[CUR] = e.target.value; salvar(); rebuild(); render(); return toast('Faixa do curso alterada'); }
  if (id === 'fout') F.outras = e.target.checked;
  else if (id === 'fhide') { F.hide = e.target.checked; limparFicam(); }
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
  if (e.target.id === 'pq') { // busca no plano aberto ou na fila: redesenha só a lista, o cursor fica no campo
    buscaPlano = e.target.value;
    clearTimeout(buscaT); buscaT = setTimeout(() => { const el = document.getElementById('plres'), l = listaAberta(); if (el && l) el.innerHTML = mioloDaLista(l, pidAberto()); }, 120);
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
    '<div class="row pacts"><button class="btn" data-pl="ini">Marcar início</button><button class="btn" data-pl="fim">Marcar fim</button><button class="btn" data-pl="maistr" id="plmais" hidden title="Guarda o trecho marcado e começa outro desta aula, na mesma dica">+ Outro trecho</button><span class="note" id="plmarca">Marque o trecho para salvar como dica.</span></div>' +
    '<div class="row pacts">' + botaoSemana(id, 'btn') + botaoVistaPlayer(id) + '<button class="btn" data-pl="fav" aria-pressed="' + !!S.fav[id] + '">' + (S.fav[id] ? '★ Favorita' : '☆ Favoritar') + '</button><button class="btn primary" data-pl="dica">+ Dica ao lado</button><button class="btn" data-pl="vlc">Continuar no VLC</button></div>' +
    (x.desc ? '<details class="desc pdesc" open><summary>Descrição</summary><p>' + esc(x.desc) + '</p></details>' : '') +
    '</div>' + ladoDoPlayer(x) +
    '<div class="pside" id="plside"></div></div>';
  el.hidden = false; document.body.classList.add('travado');
  el.querySelector('[data-pl="fechar"]').focus();
  carregarTranscricao(id);
}
// botão "Já assisti" do player: marca/desmarca a aula como vista sem fechar o vídeo
function botaoVistaPlayer(id) { const v = S.prog[id]; return '<button class="btn" data-pl="vista" aria-pressed="' + !!v + '" title="' + (v ? 'Toque para desmarcar' : 'Marcar esta aula como vista') + '">' + (v ? '✓ Vista em ' + dataBR(v) : '✓ Já assisti') + '</button>'; }
// ---- coluna ao lado do vídeo: Transcrição (do que o professor fala) e Descrição (dados/descricoes.json) ----
function ladoDoPlayer(x) {
  return '<aside class="plado" aria-label="Transcrição e descrição da aula"><div class="ptabs" role="tablist">' +
    '<button role="tab" data-plt="tr" aria-selected="true">Transcrição</button>' +
    (x.desc ? '<button role="tab" data-plt="desc" aria-selected="false">Descrição</button>' : '') +
    '</div>' +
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
  const bm = document.getElementById('plmais'); if (bm) bm.hidden = false;
  redesenharDica();
  document.getElementById('dfaca').focus();
}
function devolverEditor() {
  document.getElementById('modal').appendChild(document.getElementById('sheet'));
  const pb = document.querySelector('#player .pbox'); if (pb) pb.classList.remove('comdica');
  DI_PL = false;
  const bm = document.getElementById('plmais'); if (bm) bm.hidden = true;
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
  let r = DI.ra != null && DI.refs[DI.ra] && DI.refs[DI.ra].aula === PL.id ? DI.refs[DI.ra] : null;
  if (!r && !DI.novoTr) for (let i = DI.refs.length - 1; i >= 0; i--) if (DI.refs[i].aula === PL.id) { r = DI.refs[i]; break; } // o último desta aula
  if (!r) {
    if (DI.refs.length >= 10) { toast('No máximo 10 trechos por dica.'); return; }
    r = { aula: PL.id, ts: null, fim: null }; DI.refs.push(r);
  }
  DI.novoTr = false; DI.ra = DI.refs.indexOf(r);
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
  if (k === 'vista') { toast(S.prog[PL.id] ? 'Aula desmarcada' : '✓ Aula marcada como vista'); marcarVista(PL.id); b.outerHTML = botaoVistaPlayer(PL.id); render(); return; } // o aviso do Currículo (se houver) substitui este
  if (k === 'fav') { alternarFav(PL.id); const on = !!S.fav[PL.id]; b.setAttribute('aria-pressed', on); b.textContent = on ? '★ Favorita' : '☆ Favoritar'; render(); return; }
  if (k === 'ini') { PL.a = agora; if (PL.z != null && PL.z <= agora) PL.z = null; document.getElementById('plmarca').textContent = marcaTxt(); return marcaNaDica(); }
  if (k === 'fim') { if (PL.a != null && agora <= PL.a) { document.getElementById('plmarca').textContent = 'O fim tem que ser depois do início (' + tempo(PL.a) + ').'; return; } PL.z = agora; document.getElementById('plmarca').textContent = marcaTxt(); return marcaNaDica(); }
  if (k === 'vlc') { const id = PL.id; fecharPlayer(); return chamarLocal('/api/abrir', id, agora); }
  if (k === 'dica') return abrirDicaNoPlayer();
  if (k === 'maistr') { // mais um trecho desta aula na mesma dica: o próximo "Marcar início" começa um trecho novo
    if (!DI_PL || !DI) return;
    lerCamposDica();
    if (DI.refs.length >= 10) return toast('No máximo 10 trechos por dica.');
    DI.novoTr = true; DI.ra = null; PL.a = null; PL.z = null;
    const n = DI.refs.filter((o) => o.aula === PL.id).length + 1;
    document.getElementById('plmarca').textContent = 'Trecho ' + n + ' desta aula: marque o início e o fim.';
    redesenharDica(); return;
  }
  if ((k === 'seqprox' || k === 'seqant') && PL.seq) { const Q = PL.seq, j = Q.j + (k === 'seqprox' ? 1 : -1); if (j >= 0 && j < Q.seq.length) tocarItemSeq(Object.assign({}, Q, { j })); return; }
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
// ---- Treinos › Dicas importantes (pedido do Carlos, 12/12): só as dicas marcadas "📌 Trecho importante", em lista, com a miniatura do trecho ----
function vImportantes() {
  const todas = S.dicas.filter((d) => d.imp), xs = todas.filter((d) => passaFT(d)).sort((a, b) => (a.criada < b.criada ? 1 : a.criada > b.criada ? -1 : 0));
  let h = abasSemana('importantes') + '<div class="sum"><div><b>📌 ' + todas.length + (todas.length === 1 ? ' dica importante' : ' dicas importantes') + '</b> <span class="note">as mais novas primeiro</span></div><button class="btn primary" id="dnova">+ Nova dica</button></div>';
  if (todas.length) h += filtroTreinos(todas);
  if (todas.length && !xs.length) return h + '<div class="empty">Nenhuma dica importante com este filtro. <button class="btn quiet" data-ft="limpar:1">Limpar filtro</button></div>';
  if (!xs.length) return h + '<div class="empty">Nada aqui ainda. Ao salvar uma dica (no player, em "+ Dica ao lado", ou na aba Dicas), marque <b>📌 Trecho importante</b>: ela aparece nesta lista.</div>';
  return h + '<ul class="implist">' + xs.map(itemImportante).join('') + '</ul>';
}
function itemImportante(d) {
  const i = d.refs.findIndex((r) => BYID.has(r.aula)), r = i >= 0 ? d.refs[i] : null, x = r && BYID.get(r.aula);
  let thumb = '<span class="rthumb impvazio" aria-hidden="true">📌</span>', video = '';
  if (x) { const pv = previa(r, x, 'imp|' + d.id + '|' + i); thumb = pv.botao; video = pv.video; }
  else if (d.yt.length) thumb = '<a class="ytmini" href="' + esc(urlYoutube(d.yt[0])) + '" target="_blank" rel="noopener" title="Abrir no YouTube"><img src="https://i.ytimg.com/vi/' + esc(d.yt[0].v) + '/mqdefault.jpg" alt="" loading="lazy"><span class="play" aria-hidden="true">▶</span></a>';
  const linhas = d.faca.split('\n'), resto = linhas.slice(1).join(' ').trim();
  const meta = d.pos.map((k) => rotulo('pos', k)).concat(d.k !== 'dica' ? [KINDL[d.k]] : [], d.fase ? [FASES[d.fase]] : [], d.sei ? ['✓ Sei fazer'] : []);
  const aula = x ? '<div class="note">' + (r.ts != null || r.nome ? '<b>▶ ' + trechoRot(r) + '</b> · ' : '') + esc(x.t) + ' · ' + esc(x.c) + '</div>' : '';
  const ver = x && LOCAL && tocaNoNavegador(x) ? '<button class="btn quiet" data-impver="' + esc(x.id) + '|' + (r.ts != null ? r.ts : '') + '">Ver no player</button>'
    : x && LOCAL ? '<button class="btn quiet" data-da="abrir" data-ref="' + i + '">Abrir o vídeo</button>' : '';
  return '<li class="impit" data-dica="' + esc(d.id) + '">' + thumb + '<div class="imptx">' +
    '<b>' + esc(linhas[0]) + '</b>' + (resto ? '<p>' + esc(resto.length > 220 ? resto.slice(0, 218) + '…' : resto) + '</p>' : '') +
    (d.sit ? '<p class="note">Quando: ' + esc(d.sit) + '</p>' : '') +
    (meta.length ? '<div class="impmeta">' + meta.map((m) => '<span class="tag">' + esc(m) + '</span>').join('') + '</div>' : '') + aula +
    '<div class="row impacts">' + ver + '<button class="btn quiet" data-da="ed">Editar</button>' + botaoColet(d) + (x ? botaoSemana(x.id) : '') + '</div></div>' + video + '</li>';
}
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
    const i = d.ttc.indexOf(set.dataset.ttset); if (i >= 0) d.ttc.splice(i, 1); else d.ttc.push(set.dataset.ttset); d.mt = Date.now();
    salvar(); return render(), true;
  }
  const rm = t.closest('[data-ttrm]');
  if (rm) { const d = dicaPorId(rm.closest('[data-ttd]').dataset.ttd); if (d) { d.tt = ''; d.mt = Date.now(); salvar(); render(); toast('Saiu do Testado no treino (continua em Dicas)'); } return true; }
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

// ---------------- Busca rápida (seção no topo da Biblioteca IA; só no PC: o servidor local procura nas transcrições, sem IA) ----------------
let BQ = { q: '', r: null, carregando: false, erro: '', status: null };
let buscaOrdem = lsGet('buscaOrdem', 'rel');
function destacar(txt, marcas) {
  const m = new Set((marcas || []).map(semAcento));
  return String(txt).split(/([0-9A-Za-zÀ-ÖØ-öø-ÿ]+)/).map((p, i) => (i % 2 && m.has(semAcento(p)) ? '<mark>' + esc(p) + '</mark>' : esc(p))).join('');
}
function vBusca() { return LOCAL ? '<section id="buscarapida" class="bibrapida">' + vBuscaCorpo() + '</section>' : ''; }
function vBuscaCorpo() {
  let h = '<div class="sum"><div><b>Busca rápida</b><span class="note sumdesc">Para achar na hora onde o professor fala uma palavra ou técnica, sem IA.</span></div></div>';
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
  if (tab === 'biblioteca') { render(); const s = document.getElementById('buscarapida'); if (s) s.scrollIntoView({ block: 'start' }); }
}
async function statusBusca() {
  if (!LOCAL || BQ.status) return;
  try { const r = await (await fetch('/api/busca?q=')).json(); if (r.ok) { BQ.status = { feitos: r.feitos, total: r.total }; if (tab === 'biblioteca' && !BQ.r) render(); } } catch (e) { /* sem servidor */ }
}
document.getElementById('main').addEventListener('submit', (e) => {
  if (e.target.id !== 'bform') return;
  e.preventDefault();
  const q = document.getElementById('bq').value.trim();
  if (q) fazerBusca(q);
});
document.getElementById('main').addEventListener('click', (e) => {
  if (tab !== 'biblioteca') return;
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

// ---------------- Biblioteca Inteligente (só no PC: o servidor local busca nos blocos e o Claude responde só com as aulas) ----------------
let BIB = { q: '', ctx: lsGet('bibCtx', ''), prof: '', curso: '', r: null, pergunta: '', carregando: false, erro: '', opcoes: null, hist: null, t0: 0 };
async function bibCabecalhos(extra) {
  const h = Object.assign({ 'X-Tatame': '1' }, extra || {});
  try { const tk = await tokenValido(); if (tk) h.Authorization = 'Bearer ' + tk; } catch (e) { /* sem login: histórico sem dono */ }
  return h;
}
async function bibCarregarApoio() {
  if (!LOCAL) return;
  const h = await bibCabecalhos();
  try { const r = await (await fetch('/api/biblioteca/opcoes')).json(); BIB.opcoes = r.ok ? r : { erro: r.erro }; } catch (e) { BIB.opcoes = { erro: 'O servidor local não respondeu. Abra o Tatame pelo "Abrir Tatame.bat".' }; }
  try { const r = await (await fetch('/api/biblioteca/historico', { headers: h })).json(); BIB.hist = r.ok ? r.itens : []; } catch (e) { BIB.hist = []; }
  if (tab === 'biblioteca' && !BIB.carregando) render();
}
function bibVideoCartao(v, i) {
  const x = v.aula_id ? BYID.get(v.aula_id) : null;
  const selo = v.tipo === 'aula_dedicada' ? '<span class="tag bibselo ded">Aula dedicada</span>' : '<span class="tag bibselo">Menção rápida</span>';
  const onde = [v.professor, v.curso, v.modulo].filter(Boolean).map(esc).join(' · ');
  const abrir = x
    ? '<button class="btn primary" data-bibv="' + esc(v.aula_id) + '|' + v.inicio_seg + '">▶ Ver em ' + esc(v.minuto_inicio) + '</button>' +
      '<button class="btn quiet" data-bibvlc="' + esc(v.aula_id) + '|' + v.inicio_seg + '">Abrir no VLC</button>' + botaoSemana(v.aula_id, 'btn quiet')
    : '<p class="note">Arquivo: <code>' + esc(v.caminho || '?') + '</code> — minuto <b>' + esc(v.minuto_inicio) + '</b></p>';
  const outros = v.trechos.length > 1 ? '<p class="note bibmais">Também em: ' + v.trechos.slice(1).map((t) => x
    ? '<button class="chip" data-bibv="' + esc(v.aula_id) + '|' + t.inicio_seg + '">' + esc(t.minuto) + '</button>' : '<b>' + esc(t.minuto) + '</b>').join(' ') + '</p>' : '';
  return '<article class="bibvid' + (v.tipo === 'aula_dedicada' ? ' ded' : '') + '">' +
    '<div class="bibtop"><span class="bibn">' + (i + 1) + '</span><div class="bibtit"><h3>' + esc(v.titulo) + '</h3><p class="src">' + onde + '</p></div>' +
    '<span class="bibmin" title="Minuto em que o assunto aparece">' + esc(v.minuto_inicio) + '</span></div>' +
    '<div class="tags">' + selo + (x ? belt(x.f) : '') + '</div>' +
    '<p class="bibres">' + esc(v.resumo_do_trecho) + '</p>' +
    (v.detalhes_chave.length ? '<ul class="bibdet">' + v.detalhes_chave.map((d) => '<li>' + esc(d) + '</li>').join('') + '</ul>' : '') +
    outros + '<div class="row bibacts">' + abrir + '</div></article>';
}
function vBiblioteca() {
  let h = '<div class="sum"><div><b>Biblioteca Inteligente</b><span class="note sumdesc">Para tirar uma dúvida e ir direto ao minuto da aula em que o professor explica.</span></div></div>';
  if (!LOCAL) return h + '<div class="empty">A Biblioteca Inteligente funciona no app do PC (Abrir Tatame.bat).</div>';
  if (!BIB.opcoes) bibCarregarApoio();
  const op = BIB.opcoes || {};
  const sel = (id, rot, lista, val) => '<label class="bibfil"><span>' + rot + '</span><select id="' + id + '" class="full"><option value="">Todos</option>' +
    (lista || []).map((p) => '<option' + (p === val ? ' selected' : '') + '>' + esc(p) + '</option>').join('') + '</select></label>';
  h += '<form id="bibform" class="bibform">' +
    '<label for="bibq" class="lbl">Sua pergunta</label>' +
    '<textarea id="bibq" class="campo" rows="2" maxlength="1000" placeholder="Ex.: como sair da montada quando o cara está pesado?">' + esc(BIB.q) + '</textarea>' +
    '<label for="bibctx" class="lbl">Contexto <span class="note">(opcional)</span></label>' +
    '<input id="bibctx" class="campo" maxlength="500" placeholder="Ex.: faixa branca, treino sem kimono" value="' + esc(BIB.ctx) + '">' +
    '<div class="bibfils">' + sel('bibprof', 'Professor', op.professores, BIB.prof) + sel('bibcurso', 'Curso', op.cursos, BIB.curso) + '</div>' +
    '<div class="row"><button class="btn primary" type="submit"' + (BIB.carregando ? ' disabled' : '') + '>' + (BIB.carregando ? 'Procurando...' : 'Perguntar') + '</button>' +
    (op.blocos != null ? '<span class="note">' + op.blocos.toLocaleString('pt-BR') + ' trechos de ' + op.videos + ' vídeos prontos para a busca.</span>' : '') + '</div></form>';
  if (op.erro) h += '<div class="alert">' + esc(op.erro) + '</div>';
  else if (op.blocos === 0) h += '<div class="alert">A biblioteca ainda não foi indexada. Rode <b>Indexar biblioteca.bat</b> (pasta banco) uma vez; depois, sempre que chegar curso novo.</div>';
  if (BIB.carregando) return h + '<div class="empty">Procurando nas aulas e escrevendo a resposta... (leva uns 10 a 40 segundos)</div>';
  if (BIB.erro) h += '<div class="alert">' + esc(BIB.erro) + '</div>';
  const r = BIB.r;
  if (r) {
    h += '<section class="bibresumo"><p class="note">Pergunta: <b>' + esc(BIB.pergunta) + '</b></p><p>' + esc(r.resumo) + '</p>' +
      '<p class="note">' + r.videos.length + (r.videos.length === 1 ? ' vídeo' : ' vídeos') + ' · ' + r.info.blocos + ' trechos lidos · busca por ' + (r.info.busca === 'vetor+palavras' ? 'sentido e palavras' : 'palavras') + ' · ' + esc(r.info.modelo) + ' · ' + Math.round(r.info.ms / 1000) + ' s</p></section>';
    if (r.videos.length) h += '<div class="biblist">' + r.videos.map(bibVideoCartao).join('') + '</div>';
    if (r.comparacao) h += '<section class="bibsec"><h3>Comparando os professores</h3><p>' + esc(r.comparacao) + '</p></section>';
    if (r.ordem_de_estudo.length) h += '<section class="bibsec"><h3>Ordem de estudo sugerida</h3><ol class="bibordem">' + r.ordem_de_estudo.map((o) => {
      const x = o.aula_id ? BYID.get(o.aula_id) : null;
      return '<li><b>' + esc(o.titulo) + '</b>' + (o.professor ? ' <span class="note">(' + esc(o.professor) + ')</span>' : '') +
        (x ? ' <button class="chip" data-bibv="' + esc(o.aula_id) + '|' + o.inicio_seg + '">▶ ' + esc(o.minuto_inicio) + '</button>' : ' <span class="note">' + esc(o.minuto_inicio) + '</span>') +
        '<br><span class="note">' + esc(o.motivo) + '</span></li>';
    }).join('') + '</ol></section>';
  } else if (!BIB.erro) {
    h += '<div class="chips wrapdesk">' + ['Como sair da montada?', 'Detalhes da raspagem de tesoura', 'Como manter a postura na guarda fechada?', 'Erros comuns no triângulo', 'Como passar a meia guarda?']
      .map((q) => '<button class="chip" data-bibex="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>';
  }
  if (BIB.hist && BIB.hist.length) h += '<details class="bibhist"' + (r ? '' : ' open') + '><summary>Últimas perguntas</summary><ul>' + BIB.hist.map((it) =>
    '<li><button class="lc" data-bibh="' + esc(it.id) + '"' + (it.ok ? '' : ' disabled') + '>' + esc(it.pergunta) + '</button> <span class="note">' + esc(dataHoraBR(it.criada_em)) + (it.ok ? '' : ' · deu erro') + '</span></li>').join('') + '</ul></details>';
  return h;
}
function dataHoraBR(s) { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
function bibLerForm() {
  const g = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
  BIB.q = g('bibq'); BIB.ctx = g('bibctx'); BIB.prof = g('bibprof'); BIB.curso = g('bibcurso');
  lsSet('bibCtx', BIB.ctx);
}
async function bibPerguntar() {
  if (BIB.carregando) return;
  if (BIB.q.length < 3) { BIB.erro = 'Escreva a pergunta.'; return render(); }
  BIB.carregando = true; BIB.erro = ''; BIB.r = null; BIB.pergunta = BIB.q; render();
  try {
    const filtros = {}; if (BIB.prof) filtros.professor = BIB.prof; if (BIB.curso) filtros.curso = BIB.curso;
    const res = await fetch('/api/biblioteca/perguntar', { method: 'POST', headers: await bibCabecalhos({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ pergunta: BIB.q, contexto: BIB.ctx || undefined, filtros }) });
    const j = await res.json();
    if (!j.ok) throw new Error(j.erro || 'Não consegui responder.');
    BIB.r = j;
  } catch (e) { BIB.erro = e instanceof TypeError ? 'O servidor local não respondeu. Abra o Tatame pelo "Abrir Tatame.bat".' : e.message; }
  BIB.carregando = false; BIB.hist = null; bibCarregarApoio();
  if (tab === 'biblioteca') { render(); window.scrollTo(0, 0); }
}
async function bibAbrirHistorico(id) {
  try {
    const j = await (await fetch('/api/biblioteca/resposta?id=' + encodeURIComponent(id), { headers: await bibCabecalhos() })).json();
    if (!j.ok || !j.resposta) throw new Error(j.erro || 'Essa pergunta não tem resposta salva.');
    BIB.r = j.resposta; BIB.pergunta = j.pergunta; BIB.q = j.pergunta; BIB.ctx = j.contexto || ''; BIB.prof = (j.filtros && j.filtros.professor) || ''; BIB.curso = (j.filtros && j.filtros.curso) || ''; BIB.erro = '';
  } catch (e) { BIB.erro = e.message; }
  render(); window.scrollTo(0, 0);
}
document.getElementById('main').addEventListener('submit', (e) => {
  if (e.target.id !== 'bibform') return;
  e.preventDefault(); bibLerForm(); bibPerguntar();
});
document.getElementById('main').addEventListener('keydown', (e) => {
  // Enter envia; Shift+Enter quebra a linha
  if (e.target.id === 'bibq' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); bibLerForm(); bibPerguntar(); }
});
document.getElementById('main').addEventListener('click', (e) => {
  if (tab !== 'biblioteca') return;
  const t = e.target;
  const ex = t.closest('[data-bibex]');
  if (ex) { bibLerForm(); BIB.q = ex.dataset.bibex; return bibPerguntar(); }
  const v = t.closest('[data-bibv]');
  if (v) { const [id, ts] = v.dataset.bibv.split('|'); return abrirPlayer(id, v, Math.max(0, +ts - 2)); }
  const vl = t.closest('[data-bibvlc]');
  if (vl) { const [id, ts] = vl.dataset.bibvlc.split('|'); return chamarLocal('/api/abrir', id, Math.max(0, +ts - 2)); }
  const hi = t.closest('[data-bibh]');
  if (hi) return bibAbrirHistorico(hi.dataset.bibh);
});
if (LOCAL) { const tb = document.getElementById('tabbib'); if (tb) tb.hidden = false; }
if (PC) { const tm = document.getElementById('tabmapa'); if (tm) tm.hidden = false; } // mapa de conexões: só no computador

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

// ---------------- Cronograma personalizado ----------------
// Montado pelo Claude (skill "cronograma-feedback") a partir do feedback do professor; fica em app/cronogramas.json
// (gravado por ferramentas/cronograma.js). O app só mostra; o que ele já fez fica em S.crg (sincroniza com a conta).
let CRG = { lista: null, sel: lsGet('crgSel', '') };
function carregarCronogramas() {
  return fetch('cronogramas.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
    .then((j) => { CRG.lista = Array.isArray(j && j.cronogramas) ? j.cronogramas.filter((c) => c && c.id && Array.isArray(c.semanas)) : []; if (tab === 'cronograma') render(); });
}
const CRG_K = { aula: 'Aula', 'drill-solo': 'Drill solo', 'drill-dupla': 'Drill em dupla', rola: 'Rola específico', tarefa: 'Tarefa' };
const CRG_META = { defesa: 'Defesa', controle: 'Controle', ataque: 'Ataque', conceito: 'Conceito' };
function crgAtual() { const L = CRG.lista || []; return L.find((c) => c.id === CRG.sel) || L[0] || null; }
function crgItens(c) { const o = []; c.semanas.forEach((s, si) => (s.treinos || []).forEach((d, di) => (d.itens || []).forEach((it, ii) => o.push({ k: si + '.' + di + '.' + ii, it, si })))); return o; }
function crgFeito(c, k) { return !!(S.crg[c.id] && S.crg[c.id][k]); }
function crgBarra(feitos, total) { const p = total ? Math.round(feitos / total * 100) : 0; return '<div class="crgbar" title="' + feitos + ' de ' + total + ' feitos"><span style="width:' + p + '%"></span></div><span class="note">' + feitos + ' de ' + total + ' feitos</span>'; }
function crgVideo(x, ts, fim) {
  if (LOCAL) return '<button class="btn primary" data-crgv="' + esc(x.id) + '|' + (ts != null ? ts : '') + '">▶ ' + (ts != null ? 'Ver o trecho' : 'Ver a aula') + '</button>' +
    (tocaNoNavegador(x) ? ' <button class="btn quiet" data-crgvlc="' + esc(x.id) + '|' + (ts != null ? ts : '') + '|' + (fim != null ? fim : '') + '">Abrir no VLC</button>' : '');
  if (PC) return '<a class="btn quiet" href="' + urlNoPC(x.id, ts, fim) + '" target="_blank" rel="noopener">▶ Ver no PC</a>';
  return '';
}
function crgItem(c, k, it) {
  const feito = crgFeito(c, k), x = it.aula ? BYID.get(it.aula) : null;
  const ck = '<button class="crgck" data-crgck="' + k + '" aria-pressed="' + feito + '" title="' + (feito ? 'Desmarcar' : 'Marcar como feito') + '" aria-label="' + (feito ? 'Feito. Desmarcar' : 'Marcar como feito') + '">✓</button>';
  const ts = typeof it.ts === 'number' ? it.ts : null, fim = typeof it.fim === 'number' ? it.fim : null;
  const trecho = ts != null ? tempo(ts) + (fim != null ? '–' + tempo(fim) : '') : '';
  let corpo = '<span class="crgk">' + esc(CRG_K[it.k] || it.k) + (trecho ? ' · ' + trecho : '') + '</span>';
  if (it.k === 'aula') {
    if (!x) corpo += '<p class="note">Aula não encontrada (saiu da pasta?)</p>';
    else corpo += '<h4>' + esc(x.t) + '</h4><p class="note"><a href="#cursos" class="lc" data-abrecurso="' + esc(x.c) + '">' + esc(x.c) + '</a>' + (S.prog[x.id] ? ' · <b class="crgvis">vista em ' + dataBR(S.prog[x.id]) + '</b>' : '') + '</p>';
    if (it.nome) corpo += '<p class="crgfoco">' + esc(it.nome) + '</p>';
  } else {
    corpo += '<h4>' + esc(it.nome) + '</h4>';
    if (x) corpo += '<p class="note">Veja em: ' + esc(x.t) + ' · ' + esc(x.c) + '</p>';
  }
  if (it.como) corpo += '<p class="crgcomo">' + esc(it.como) + '</p>';
  if (it.pq) corpo += '<p class="note crgpq">' + esc(it.pq) + '</p>';
  if (x) corpo += '<div class="row crgacts">' + crgVideo(x, ts, fim) + botaoSemana(x.id) + '</div>';
  const mini = x ? '<span class="rthumb">' + fundoMini(x) + (trecho ? '<span class="tdur">' + tempo(ts) + '</span>' : '') + '</span>' : '';
  return '<li class="crgit' + (feito ? ' feito' : '') + (x ? ' comvid' : '') + '">' + ck + mini + '<div class="crgtx">' + corpo + '</div></li>';
}
// ---- Feedbacks do professor: ele escreve aqui (celular ou PC), fica na conta (Supabase, tabela tatame.feedback_professor);
// o Claude no PC lê os que estão aguardando, monta ou continua o cronograma e marca qual (banco/src/feedbacks.ts).
const FB = { lista: null, carregando: false, erro: '', salvando: false, todos: false, apagar: '', fala: {}, rascunho: lsGet('fbRascunho', { texto: '', prof: '', data: '' }) };
async function carregarFeedbacks() {
  if (!SESSAO || FB.carregando) return;
  FB.carregando = true;
  try { FB.lista = await sbTabela('GET', 'feedback_professor?select=id,data,texto,professor,cronograma_id,resposta&order=data.desc,id.desc&limit=100'); FB.erro = ''; }
  catch (e) { FB.erro = e.message === 'fechado' ? 'O banco da conta não está liberado (Data API).' : e.message; if (!FB.lista) FB.lista = []; }
  FB.carregando = false;
  if (tab === 'cronograma') render();
}
// ---- Aulas sugeridas para cada feedback: o app lê o texto (posição, o que está dando errado, técnica) e procura na hora ----
// Mesmas ideias de .claude/skills/cronograma-feedback/references/feedback-comum.md. O plano completo, semana a semana, é com o Claude.
const LEITOR_FB = [
  // posições
  [/\bmontad|\bmont(a|am|ou|aram|ar)\b|\bmount/, { pos: ['montada'] }],
  [/\bcem (k|q)|\b100 ?k|\bcem quilos|\bside control|\blateral\b/, { pos: ['cem-kg'] }],
  [/\bcostas\b|\bmata ?leao|\bback take/, { pos: ['costas'] }],
  [/quatro apoios|tartaruga|turtle/, { pos: ['quatro-apoios'] }],
  [/meia ?guarda|\bmeia profunda/, { pos: ['meia-guarda'] }],
  [/guarda fechada/, { pos: ['guarda-fechada'] }],
  [/joelho na barriga|knee on belly/, { pos: ['joelho-barriga'] }],
  [/norte ?sul/, { pos: ['norte-sul'] }],
  [/\bem pe\b|\bqueda|\bderrub|\bbaiana|\bsingle\b|\bdouble\b|\bclinch/, { pos: ['em-pe'], tipo: ['queda'] }],
  [/\baranha|\bspider/, { pos: ['aranha'] }], [/\blacada|\blasso/, { pos: ['lacada'] }], [/de ?la ?riva|\bdlr\b/, { pos: ['de-la-riva'] }],
  [/borboleta|butterfly/, { pos: ['borboleta'] }], [/guarda x\b/, { pos: ['guarda-x'] }], [/one ?leg/, { pos: ['one-leg'] }], [/\b50 ?50\b/, { pos: ['50-50'] }],
  [/chave de pe|leg ?lock|calcanhar|heel hook/, { pos: ['chave-de-pe'], tec: ['chave-de-pe'] }],
  [/dentro da guarda|\babrir (a )?guarda|\bquebrar (a )?guarda/, { pos: ['guarda-fechada'] }],
  // o que está dando errado
  [/\b(sair|saio|sai|saida|escap|fug|preso|presa|defend|defes|sofr|expost|expoe|exponho|entreg|esmag|amass|pegam|pegaram|finalizam|finalizaram|travad|tomand|tomei|tomo\b|levand|levei)/, { tipo: ['defesa'] }],
  [/\bpassam|\bpassaram|\bpassa facil|\brepor\b|\brepo(e|nho)|\breposic|\breter\b|\bretenc/, { tipo: ['retencao', 'defesa'] }],
  [/(nao|n) (consigo|consegue) passar|\bpassar a guarda|\bpassage(m|ns)|\babrir (a )?guarda|\bquebrar (a )?guarda/, { tipo: ['passagem'] }],
  [/\brasp|\bsweep/, { tipo: ['raspagem'] }],
  [/(nao|n) (consigo|consegue) finaliz|\bfinalizar\b|\btermin(ar|o) a finaliz|\batacar\b/, { tipo: ['finalizacao'] }],
  [/\bmanter|\bmantenho|\bestabiliz|\bperc?o a (posicao|montada)|\bperde a (posicao|montada)|\bca(i|io) da|\bcontrolar\b/, { tipo: ['controle'] }],
  // técnicas
  [/\bbraco|\bcotovelo|armi? ?lock|chave de braco/, { tec: ['armlock', 'americana', 'kimura'], con: ['estrutura'] }],
  [/pescoco|estrangul|\bgola\b|mata ?leao|choke|ezequiel/, { tec: ['estrangulamento'] }],
  [/triangulo/, { tec: ['triangulo'] }], [/omoplata/, { tec: ['omoplata'] }], [/\bkimura/, { tec: ['kimura'] }], [/americana/, { tec: ['americana'] }], [/guilhotina/, { tec: ['guilhotina'] }],
  // conceitos
  [/postura/, { con: ['postura'], tipo: ['conceito'] }], [/\bbase\b/, { con: ['base'] }], [/pegada/, { con: ['pegada'] }], [/pesad|\bpeso\b/, { con: ['peso'] }],
  [/\bforca\b|\bcans|\bgas\b|respir|afob/, { tipo: ['conceito'], con: ['timing', 'estrutura'] }],
];
const PARADAS_FB = new Set('para como quando mais muito pouco ainda esta estou esta voce porque sempre nunca dele dela isso essa esse aqui tambem minha minhas meus fazer fica ficar professor disse falou treino hoje consigo consegue deixando deixar'.split(' '));
// nomes de passagem que os professores falam nas aulas (o título quase nunca traz): viram passagem e vão para a busca na fala
const PASSAGENS_NOME = /miragai\w*|emborcad\w*|toread\w*|tourea\w*|over ?under|under ?over|knee ?cut|joelho cruzad\w*|leg ?drag|smash|estourad\w*|bullfight\w*|x ?pass/;
// "todo" = o feedback inteiro, quando "texto" é só um pedaço dele (um problema): o assunto do texto todo muda o sentido das palavras
function lerFeedback(texto, todo) {
  let t = normBusca(texto);
  const ctx = todo != null ? normBusca(todo) : t, r = { pos: new Set(), tipo: new Set(), tec: new Set(), con: new Set() };
  // quem está passando: "sair da guarda" é passar (não escapar) e "em pé" é passar em pé (não queda)
  r.passando = /\bpassage(m|ns)\b|\bpassar\b|\babrir (a )?guarda|\bquebrar (a )?guarda/.test(ctx) || PASSAGENS_NOME.test(ctx);
  r.emPe = /\bem pe\b/.test(t);
  // "monta um plano pra mim" é pedido de plano, não montada
  t = t.replace(/\bmont(a|ar|e|ou)( (um|uma|o|a|meu|minha|pra|para|mim))* (plano|cronograma|treino|programa|estudo)\b/g, ' ');
  if (r.passando) t = t.replace(/\b(sair|saio|sai) d(a|e)( minha| sua| dele| do adversario)? guarda\b/g, ' abrir a guarda ').replace(/\bem pe\b/g, ' ');
  if (PASSAGENS_NOME.test(t)) r.tipo.add('passagem');
  LEITOR_FB.forEach(([re, o]) => { if (re.test(t)) ['pos', 'tipo', 'tec', 'con'].forEach((k) => (o[k] || []).forEach((v) => r[k].add(v))); });
  r.palavras = [...new Set(t.split(' ').filter((w) => w.length >= 4 && !PARADAS_FB.has(w)))];
  return r;
}
const SUG_CACHE = new Map();
let CUR_SET = null;
// (nome próprio: "ehDrill" já existe lá em cima, para o tipo da dica; dois com o mesmo nome quebravam o "O que aprendi no treino")
function aulaDrill(x) { return x.tipo.some((t) => t.indexOf('drill') === 0); }
// grupo pela etapa do método dele; drill fica sempre em "Drills"
function grupoSug(x) { return aulaDrill(x) ? ETAPAS.length - 1 : etapaDe(x); }
function sugestoesFeedback(texto) {
  const chave = S.myf + '|' + L.length + '|' + texto; // muda com "Minha faixa" e com aulas novas
  if (SUG_CACHE.has(chave)) return SUG_CACHE.get(chave);
  const r = lerFeedback(texto), ordemF = Object.keys(FAIXAS), minha = ordemF.indexOf(S.myf);
  if (!CUR_SET) { CUR_SET = new Set(); aulasDoCurriculo().forEach((xs) => xs.forEach((x) => CUR_SET.add(x.id))); }
  const temTag = r.pos.size || r.tipo.size || r.tec.size || r.con.size;
  const pts = [];
  L.forEach((x) => {
    const pp = x.pos.filter((p) => r.pos.has(p)).length, tt = x.tipo.filter((p) => r.tipo.has(p)).length;
    const kk = x.tec.filter((p) => r.tec.has(p)).length, cc = x.con.filter((p) => r.con.has(p)).length;
    const tit = normBusca(x.t + ' ' + (x.m || '')), np = r.palavras.filter((w) => tit.indexOf(w) >= 0).length;
    if (temTag) {
      // falou de uma posição: só aulas dela (menos retenção de guarda, que é de qualquer guarda: "passam minha guarda")
      // passagem também: "passar dentro da guarda" é a preferida (soma pontos), mas passagem de outra guarda também serve
      if (r.pos.size && !pp && !(r.tipo.has('retencao') && x.tipo.indexOf('retencao') >= 0) && !(r.tipo.has('passagem') && x.tipo.indexOf('passagem') >= 0)) return;
      if ((r.tipo.size || r.tec.size || r.con.size) && !tt && !kk && !cc && np < 2) return;
    } else if (np < 2) return;
    let sc = pp * 3 + tt * 2 + kk * 2 + cc * 1.5 + Math.min(np, 3) * 0.7;
    const fi = ordemF.indexOf(x.f);
    sc += fi <= minha ? 1.5 : fi === minha + 1 ? 0.5 : -2;
    if (CUR_SET.has(x.id)) sc += 1.5;
    if (x.min > 30) sc -= 1;
    if (r.passando && r.emPe && x.pos.indexOf('em-pe') >= 0 && x.tipo.indexOf('passagem') >= 0) sc += 2; // "passar em pé"
    // o assunto é passar: fica só aula de passagem (ou conceito que fala de passar), não a defesa de armlock da mesma guarda
    if (r.passando && r.tipo.has('passagem') && x.tipo.indexOf('passagem') < 0 && !(x.tipo.indexOf('conceito') >= 0 && /passa/.test(tit))) return;
    // o problema é defender: aula só de atacar com a mesma técnica (ex.: dar o armlock na montada) não é sobre o problema
    if (r.tipo.has('defesa') && !r.tipo.has('finalizacao') && !r.tipo.has('controle') && x.tipo.indexOf('defesa') < 0 && x.tipo.indexOf('retencao') < 0 && x.tipo.some((t) => t === 'finalizacao' || t === 'controle')) return;
    pts.push({ x, sc });
  });
  pts.sort((a, b) => b.sc - a.sc);
  // sem limite: vem tudo o que é sobre o problema (ele escolhe o que assistir); só fica de fora o que mal encosta no assunto
  const todas = pts.filter((p) => p.sc >= 3).map((p) => p.x);
  const res = { r, todas, aulas: todas.filter((x) => !aulaDrill(x)), drills: todas.filter(aulaDrill) };
  SUG_CACHE.set(chave, res);
  return res;
}
// No PC: o que os professores FALAM nas aulas (transcrições, pelo servidor local), com o minuto
function buscasFala(r, texto) {
  const verbo = r.tipo.has('defesa') ? 'sair da ' : r.tipo.has('passagem') ? 'passar ' : r.tipo.has('raspagem') ? 'raspagem ' : r.tipo.has('controle') ? 'manter a ' : r.tipo.has('finalizacao') ? 'finalizar ' : '';
  const qs = [...r.pos].slice(0, 2).map((p) => verbo + (POSL[p] || p).toLowerCase());
  if (r.tipo.has('retencao')) qs.unshift('reposição de guarda');
  if (r.tec.has('armlock')) qs.push('cotovelo colado no corpo');
  if (r.tec.has('estrangulamento')) qs.push('proteger o pescoço');
  if (r.tipo.has('passagem') && r.con.has('peso')) qs.unshift('passagem de pressão');
  const nome = normBusca(texto).match(PASSAGENS_NOME); // ex.: "Miragai" -> procura "miragaia" no que os professores falam
  if (nome) qs.unshift(/^miragai/.test(nome[0]) ? 'miragaia' : nome[0]);
  return qs.length ? qs.slice(0, 3) : [String(texto).slice(0, 120)];
}
// ---- Feedback do professor (Plano de estudo › Feedback do professor) ----
// Ele digita o que o professor passou e o app traz TODOS os vídeos que servem, num quadro em colunas:
// uma coluna para cada problema que ele contou (ou por etapa do método), mais Drills e, no PC, o que os professores falam.
// Com login, o texto fica salvo na conta (tatame.feedback_professor) para reabrir depois, no celular ou no PC.
FB.atual = lsGet('fbAtual', '');
FB.locais = lsGet('fbLocais', []); // sem login: os feedbacks ficam neste aparelho
FB.modo = lsGet('fbModo', '');
FB.semVistas = lsGet('fbSemVistas', false);
FB.cols = [];
function rotulosFb(r) { return [...r.pos].map((p) => POSL[p]).concat([...r.tipo].map((t) => TIPOL[t]), [...r.tec].map((t) => TECL[t]), [...r.con].map((t) => CONL[t])).filter(Boolean); }
// separa o texto em problemas: "não sai da montada e deixa o braço exposto" vira duas colunas
function problemasFeedback(texto) {
  const out = [];
  String(texto).split(/[.;!?\n]+|,\s*|\s+e\s+|\s+mas\s+|\s+tamb[eé]m\s+/i).map((s) => s.trim()).filter((s) => s.length > 2).forEach((p) => {
    const r = lerFeedback(p, texto), n = r.pos.size + r.tipo.size + r.tec.size + r.con.size;
    const ant = out[out.length - 1];
    if (!n) { if (ant) ant.txt += ', ' + p; return; } // pedaço sem posição nem técnica: fica junto do anterior
    const sig = [...r.pos, ...r.tipo, ...r.tec, ...r.con].sort().join(',');
    if (ant && ant.sig === sig) { ant.txt += ', ' + p; return; } // mesmo assunto dito duas vezes
    // não traz nada novo ("que eu sou pesado" depois de "passagens de pesados"): fica junto do anterior
    if (ant && [...r.pos].every((v) => ant.r.pos.has(v)) && [...r.tipo].every((v) => ant.r.tipo.has(v)) && [...r.tec].every((v) => ant.r.tec.has(v)) && [...r.con].every((v) => ant.r.con.has(v))) { ant.txt += ', ' + p; return; }
    // sem posição, vale a da frase anterior: "não saio da montada e deixo o braço exposto" = o braço exposto NA montada
    if (!r.pos.size && ant) ant.r.pos.forEach((v) => r.pos.add(v));
    out.push({ txt: p, r, sig });
  });
  return out;
}
function notaProblema(x, r) {
  return x.pos.filter((p) => r.pos.has(p)).length * 3 + x.tipo.filter((p) => r.tipo.has(p)).length * 2 +
    x.tec.filter((p) => r.tec.has(p)).length * 2.5 + x.con.filter((p) => r.con.has(p)).length * 1.5;
}
function colunasFeedback(texto) {
  const sg = sugestoesFeedback(texto), probs = problemasFeedback(texto);
  const xs = FB.semVistas ? sg.todas.filter((x) => !S.prog[x.id] || FICAM.has(x.id)) : sg.todas;
  const modo = probs.length > 1 && FB.modo !== 'etapa' ? 'problema' : 'etapa';
  let cols;
  if (modo === 'problema') {
    cols = probs.map((p) => ({ tit: '“' + p.txt.charAt(0).toUpperCase() + p.txt.slice(1) + '”', sub: rotulosFb(p.r).join(' · '), xs: [] }));
    const dr = { tit: 'Drills', sub: 'repetição solo e em dupla', xs: [] };
    xs.forEach((x) => {
      if (aulaDrill(x)) return dr.xs.push(x);
      let b = 0, bn = -1;
      probs.forEach((p, i) => { const n = notaProblema(x, p.r); if (n > bn) { bn = n; b = i; } });
      cols[b].xs.push(x);
    });
    cols.push(dr);
  } else {
    cols = ETAPAS.map((e) => ({ tit: e[0], sub: '', xs: [] }));
    xs.forEach((x) => cols[grupoSug(x)].xs.push(x));
  }
  return { sg, probs, modo, cols: cols.filter((c) => c.xs.length), total: xs.length, vistas: sg.todas.length - xs.length };
}
// No PC: o que os professores FALAM nas aulas (transcrições, pelo servidor local), com o minuto
async function carregarFala(texto) {
  if (!LOCAL || FB.fala[texto]) return;
  FB.fala[texto] = { carregando: true, itens: [] };
  const vistos = new Map(), rf = lerFeedback(texto);
  // trecho de aula de outra posição não serve (ex.: "cotovelo colado" numa aula de queda)
  const serve = (x) => !rf.pos.size || x.pos.some((p) => rf.pos.has(p)) || (rf.tipo.has('retencao') && x.tipo.indexOf('retencao') >= 0) || (rf.tipo.has('passagem') && x.tipo.indexOf('passagem') >= 0);
  // o 1º achado costuma ser a abertura (0:00, "nessa aula a gente vai trabalhar..."): prefere o trecho em que ele explica
  const melhor = (hs) => hs.find((h) => h.ts >= 20) || hs[0];
  try {
    for (const q of buscasFala(rf, texto)) {
      const j = await (await fetch('/api/busca?q=' + encodeURIComponent(q))).json();
      (j.aulas || []).filter((a) => BYID.has(a.id) && serve(BYID.get(a.id))).slice(0, 8).forEach((a) => { if (!vistos.has(a.id) && a.hits && a.hits[0]) { const h = melhor(a.hits); vistos.set(a.id, { id: a.id, ts: Math.floor(h.ts), txt: h.txt }); } });
    }
    FB.fala[texto] = { itens: [...vistos.values()].slice(0, 15) };
  } catch (e) { FB.fala[texto] = { erro: true, itens: [] }; }
  if (tab === 'cronograma') render();
}
// Os feedbacks em lista: cada um abre e mostra, dentro dele, o quadro com os vídeos.
// Com login vêm da conta; sem login ficam só neste aparelho (fbLocais). O aberto que não está salvo entra no topo.
function itensFeedback() {
  const xs = (SESSAO ? FB.lista || [] : FB.locais).slice();
  if (FB.atual && !xs.some((f) => f.texto === FB.atual)) xs.unshift({ id: 'atual', texto: FB.atual, data: '', professor: '' });
  return xs;
}
function itemFeedback(f) {
  const on = f.texto === FB.atual, ap = FB.apagar === String(f.id), n = sugestoesFeedback(f.texto).todas.length;
  const quando = [f.data ? dataBR(f.data) : '', f.professor ? esc(f.professor) : ''].filter(Boolean).join(' · ');
  return '<li class="fbitem' + (on ? ' aberto' : '') + '"><div class="fbitemh">' +
    '<button class="fbitemb" data-fbver="' + esc(String(f.id)) + '" aria-expanded="' + on + '"><span class="fbseta" aria-hidden="true">▸</span>' +
    '<span class="fbitemt">' + (quando ? '<small>' + quando + '</small>' : '') + '<span>“' + esc(f.texto) + '”</span></span>' +
    '<span class="fbitemn">' + n + (n === 1 ? ' vídeo' : ' vídeos') + '</span></button>' +
    '<button class="fbhx" data-fbdel="' + esc(String(f.id)) + '" title="Apagar" aria-label="' + (ap ? 'Toque de novo para apagar' : 'Apagar este feedback') + '">' + (ap ? 'Apagar?' : '×') + '</button></div>' +
    (on ? quadroFeedback(f.texto) : '') + '</li>';
}
function listaFeedbacks() {
  let aviso = '';
  if (!SESSAO) aviso = '<p class="note fbdica">Sem login, os feedbacks ficam só neste aparelho. Entre na <a href="#conta">sua conta</a> para abrir no celular e no PC.</p>';
  else {
    if (FB.uid !== SESSAO.user.id) { FB.uid = SESSAO.user.id; FB.lista = null; FB.erro = ''; } // trocou de conta neste aparelho
    if (FB.lista === null) { carregarFeedbacks(); aviso = '<p class="note fbdica">Carregando os feedbacks salvos...</p>'; }
  }
  const xs = itensFeedback();
  if (!xs.length) return aviso + '<div class="empty">Escreva acima o que o professor falou depois do treino, do jeito que ele falou.<br>O feedback entra nesta lista e, dentro dele, ficam os vídeos em colunas: uma para cada problema que você contou, mais os drills.</div>';
  const vis = FB.todos ? xs : xs.slice(0, 10);
  return '<section class="fblista"><h2 class="h">Seus feedbacks <small class="note">' + xs.length + '</small></h2>' + aviso +
    '<ol class="fbitens">' + vis.map(itemFeedback).join('') + '</ol>' +
    (xs.length > 10 ? '<button class="btn quiet" data-fbtodos>' + (FB.todos ? 'Mostrar menos' : 'Ver todos (' + xs.length + ')') + '</button>' : '') + '</section>';
}
function quadroFeedback(texto) {
  const q = colunasFeedback(texto), r = q.sg.r, rot = rotulosFb(r);
  FB.cols = q.cols;
  const marc = q.sg.todas.filter((x) => S.queue.indexOf(x.id) >= 0).length;
  let h = '<section class="fbres">' +
    (rot.length ? '<div class="chips wrapdesk fbent"><span class="note">Entendi:</span>' + rot.map((t) => '<span class="tag">' + esc(t) + '</span>').join('') + '</div>'
      : '<p class="note">Não reconheci posição nem técnica no texto; procurei pelas palavras. Escrever a posição ajuda (ex.: "montada", "meia guarda").</p>');
  h += '<div class="fbbar"><div><b class="fbtot">' + q.sg.todas.length + (q.sg.todas.length === 1 ? ' vídeo' : ' vídeos') + '</b>' +
    (marc ? ' <span class="fbmarc">· ' + marc + ' no plano</span>' : '') + (q.vistas && FB.semVistas ? ' <span class="note">· ' + q.vistas + ' vistas escondidas</span>' : '') + '</div><div class="row" style="gap:8px">' +
    (q.probs.length > 1 ? '<div class="seg" role="group" aria-label="Separar as colunas"><button data-fbmodo="problema" aria-pressed="' + (q.modo === 'problema') + '">Por problema</button><button data-fbmodo="etapa" aria-pressed="' + (q.modo === 'etapa') + '">Por etapa</button></div>' : '') +
    '<button class="chip" data-fbvistas aria-pressed="' + !!FB.semVistas + '">Esconder as vistas</button></div></div>';
  if (!q.total) return h + '<div class="empty">' + (q.sg.todas.length ? 'Você já viu todos. Desligue "Esconder as vistas" para revê-los.' : 'Não achei vídeos para esse texto na biblioteca. Tente dizer a posição e o que acontece (ex.: "não consigo sair do cem quilos").') + '</div></section>';
  // mesmo layout da Fila de aulas: um bloco por grupo (problema ou etapa, drills, fala), cada um com a grade de cards
  const cabeca = (n, tit, sub, meta) => '<div class="fbgh"><div><h3><span class="kn">' + n + '</span><span>' + esc(tit) + '</span></h3>' +
    (sub ? '<div class="fbsub">' + esc(sub) + '</div>' : '') + '</div>' + (meta ? '<div class="fbgmeta">' + meta + '</div>' : '') + '</div>';
  h += q.cols.map((c, i) => {
    const m = c.xs.filter((x) => S.queue.indexOf(x.id) >= 0).length, tot = c.xs.reduce((s2, x) => s2 + (x.min || 0), 0), tudo = m === c.xs.length;
    const meta = '<span>' + c.xs.length + (c.xs.length === 1 ? ' vídeo' : ' vídeos') + ' · ' + horas(tot) + (m ? ' · <b class="fbmarc">' + m + ' no plano</b>' : '') + '</span>' +
      '<span class="kbar" aria-hidden="true"><i style="width:' + Math.round(100 * m / c.xs.length) + '%"></i></span>' +
      '<button class="btn quiet" data-fbcol="' + i + '|' + (tudo ? '0' : '1') + '">' + (tudo ? 'Tirar todos do plano' : '+ Plano (' + (c.xs.length - m) + ')') + '</button>';
    return '<section class="fbgrupo" aria-label="' + esc(c.tit) + '">' + cabeca(i + 1, c.tit, c.sub, meta) + '<div class="list">' + c.xs.map((x) => card(x)).join('') + '</div></section>';
  }).join('');
  if (LOCAL) {
    carregarFala(texto);
    const fa = FB.fala[texto];
    // o card da aula com o trecho falado embaixo: minuto, o que ele fala e o botão que abre no ponto
    const trecho = (it) => { const x = BYID.get(it.id); return card(x, '<div class="extra fbtrecho"><p><b class="fbmin">' + tempo(it.ts) + '</b> “' + esc(it.txt.slice(0, 180)) + '”</p>' + (crgVideo(x, it.ts, null) ? '<div class="row crgacts">' + crgVideo(x, it.ts, null) + '</div>' : '') + '</div>'); };
    h += '<section class="fbgrupo fbgfala" aria-label="Na fala dos professores">' + cabeca('🎙', 'Na fala dos professores', 'trechos das aulas com o minuto (só no PC)', fa && fa.itens.length ? '<span>' + fa.itens.length + ' trechos</span>' : '') +
      (!fa || fa.carregando ? '<p class="note">Procurando nas transcrições...</p>' : fa.erro ? '<p class="note">O servidor local não respondeu.</p>' : !fa.itens.length ? '<p class="note">Nada nas transcrições.</p>'
        : '<div class="list">' + fa.itens.map(trecho).join('') + '</div>') + '</section>';
  }
  h += '<p class="note">Toque em <b>+ Plano</b> nos vídeos que quer assistir: eles vão para a <a href="#semana">Fila de aulas</a>.</p>';
  return h + '</section>';
}
function vCronograma() {
  const r = FB.rascunho;
  let h = abasSemana('cronograma') + '<div class="sum"><div><b>Feedback do professor</b><span class="note sumdesc">Para corrigir um erro do seu jogo e seguir um plano de estudo.</span></div></div>' +
    '<section class="fbbox fbbusca"><form id="fbform"><label for="fbtexto" class="fbperg">O que o professor te passou?</label>' +
    '<textarea id="fbtexto" class="campo" maxlength="2000" rows="3" required placeholder="Ex.: não está conseguindo sair da montada e está deixando o braço exposto">' + esc(r.texto) + '</textarea>' +
    '<div class="fblinha3"><div><label for="fbprof">Professor (opcional)</label><input id="fbprof" class="campo" maxlength="60" value="' + esc(r.prof) + '"></div>' +
    '<div><label for="fbdata">Dia do treino</label><input id="fbdata" class="campo" type="date" value="' + esc(r.data || hoje()) + '" max="' + hoje() + '"></div>' +
    '<button class="btn primary fbir" type="submit"' + (FB.salvando ? ' disabled' : '') + '>' + (FB.salvando ? 'Buscando...' : '🔎 Buscar os vídeos') + '</button></div></form>' +
    (FB.erro ? '<p class="erro" role="alert">' + esc(FB.erro) + '</p>' : '') + '</section>';
  return h + listaFeedbacks() + blocoPlanos();
}
// Planos semana a semana montados pelo Claude no PC (skill "cronograma-feedback"): só aparecem se existir algum
function blocoPlanos() {
  const c = crgAtual(); if (!c) return '';
  const L = CRG.lista;
  let h = '<h2 class="h" style="margin-top:26px">Planos montados pelo Claude</h2>';
  if (L.length > 1) h += '<div class="chips wrapdesk" style="margin:8px 0 4px">' + L.map((x) => '<button class="chip" data-crgsel="' + esc(x.id) + '" aria-pressed="' + (x.id === c.id) + '">' + esc(x.titulo) + ' <small>' + dataBR(x.criado).slice(0, 5) + '</small></button>').join('') + '</div>';
  const todos = crgItens(c), nf = todos.filter((o) => crgFeito(c, o.k)).length;
  h += '<section class="crghead"><div class="crgtop"><div><b class="crgtit">' + esc(c.titulo) + '</b><p class="note">Montado em ' + dataBR(c.criado) + (c.prof ? ' · feedback de ' + esc(c.prof) : '') + ' · ' + c.semanas.length + (c.semanas.length > 1 ? ' semanas' : ' semana') + '</p></div>' +
    '<div class="crgprog">' + crgBarra(nf, todos.length) + '</div></div>' +
    '<blockquote class="crgfb">“' + esc(c.feedback) + '”</blockquote>';
  if ((c.problemas || []).length) h += '<div class="label">O que trabalhar</div><ul class="crgprob">' + c.problemas.map((p) => '<li><b>' + esc(p.nome) + '</b>' + (p.causa ? '<span class="note"> — ' + esc(p.causa) + '</span>' : '') + '</li>').join('') + '</ul>';
  if ((c.principios || []).length) h += '<div class="label">Princípios para levar ao treino</div><ul class="crgprin">' + c.principios.map((p) => '<li>' + esc(p) + '</li>').join('') + '</ul>';
  h += '</section>';
  c.semanas.forEach((s, si) => {
    const its = todos.filter((o) => o.si === si), f = its.filter((o) => crgFeito(c, o.k)).length;
    const aulas = [...new Set(its.map((o) => o.it.aula).filter((id) => id && BYID.has(id)))];
    const fora = aulas.filter((id) => S.queue.indexOf(id) < 0).length;
    h += '<section class="crgsem"><div class="crgsemh"><div><h3>' + esc(s.titulo) + '</h3>' + (s.objetivo ? '<p class="note">' + esc(s.objetivo) + '</p>' : '') + '</div><div class="crgprog">' + crgBarra(f, its.length) + '</div></div>';
    (s.treinos || []).forEach((d, di) => {
      h += '<div class="crgtreino"><h4 class="crgdia">' + esc(d.titulo) + '</h4>' + (d.foco ? '<p class="note">' + esc(d.foco) + '</p>' : '') +
        '<ul class="crglist">' + (d.itens || []).map((it, ii) => crgItem(c, si + '.' + di + '.' + ii, it)).join('') + '</ul></div>';
    });
    if ((s.metas || []).length) h += '<div class="crgmetas"><div class="label">Metas no tatame</div><ul>' + s.metas.map((m) => '<li>' + (CRG_META[m.tipo] ? '<span class="crgk">' + CRG_META[m.tipo] + '</span> ' : '') + esc(m.txt) + '</li>').join('') + '</ul></div>';
    if (aulas.length) h += '<div class="row" style="margin-top:10px">' + (fora ? '<button class="btn" data-crgsem="' + si + '">+ Pôr as ' + fora + ' aulas desta semana no plano</button>' : '<span class="note">As aulas desta semana já estão no plano.</span>') + '</div>';
    h += '</section>';
  });
  return h;
}
document.getElementById('main').addEventListener('input', (e) => {
  if (tab !== 'cronograma' || !e.target.closest('#fbform')) return;
  FB.rascunho = { texto: document.getElementById('fbtexto').value, prof: document.getElementById('fbprof').value, data: document.getElementById('fbdata').value };
  lsSet('fbRascunho', FB.rascunho);
});
function mostrarFeedback(texto) {
  FB.atual = texto; lsSet('fbAtual', texto); render();
  const r = document.querySelector('.fbitem.aberto'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function fecharFeedback() { FB.atual = ''; lsSet('fbAtual', ''); render(); }
document.getElementById('main').addEventListener('submit', async (e) => {
  if (e.target.id !== 'fbform') return;
  e.preventDefault();
  const texto = document.getElementById('fbtexto').value.trim(), prof = document.getElementById('fbprof').value.trim(), data = document.getElementById('fbdata').value || hoje();
  if (!texto) return;
  FB.erro = '';
  FB.rascunho = { texto: '', prof: prof, data: '' }; lsSet('fbRascunho', FB.rascunho);
  if (SESSAO && !(FB.lista || []).some((f) => f.texto === texto)) { // guarda na conta (a busca não depende disso)
    FB.salvando = true; render();
    try {
      if (CONTA.banco !== 'ok') await carregarPerfil(); // o perfil precisa existir antes (o feedback aponta para ele)
      const novo = await sbTabela('POST', 'feedback_professor', { perfil_id: SESSAO.user.id, texto: texto.slice(0, 2000), professor: prof.slice(0, 60) || null, data: /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : hoje() }, 'return=representation');
      if (novo && novo[0] && FB.lista) FB.lista.unshift(novo[0]);
    } catch (er) { FB.erro = 'Os vídeos estão abaixo, mas não consegui guardar o feedback na conta: ' + er.message; }
    FB.salvando = false;
  } else if (!SESSAO && !FB.locais.some((f) => f.texto === texto)) { // sem login: guarda neste aparelho
    FB.locais.unshift({ id: 'l' + Date.now(), texto: texto.slice(0, 2000), professor: prof.slice(0, 60), data: /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : hoje() });
    FB.locais = FB.locais.slice(0, 100); lsSet('fbLocais', FB.locais);
  }
  mostrarFeedback(texto);
});
document.getElementById('main').addEventListener('click', (e) => {
  if (tab !== 'cronograma') return;
  const t = e.target;
  if (t.closest('[data-fbtodos]')) { FB.todos = !FB.todos; return render(); }
  const ver = t.closest('[data-fbver]');
  if (ver) { // abre o feedback com os vídeos dentro; tocar no aberto fecha
    const f = itensFeedback().find((y) => String(y.id) === ver.dataset.fbver); if (!f) return;
    return f.texto === FB.atual ? fecharFeedback() : mostrarFeedback(f.texto);
  }
  const fd = t.closest('[data-fbdel]');
  if (fd) {
    const id = fd.dataset.fbdel;
    if (FB.apagar !== id) { FB.apagar = id; clearTimeout(FB.tApagar); FB.tApagar = setTimeout(() => { FB.apagar = ''; if (tab === 'cronograma') render(); }, 4000); return render(); }
    FB.apagar = '';
    const f = itensFeedback().find((y) => String(y.id) === id);
    const sumir = () => { if (f && f.texto === FB.atual) { FB.atual = ''; lsSet('fbAtual', ''); } toast('Feedback apagado'); render(); }; // apagou o aberto: fecha
    if (id === 'atual') return sumir(); // só estava aberto, não foi guardado
    if (id.charAt(0) === 'l') { FB.locais = FB.locais.filter((y) => y.id !== id); lsSet('fbLocais', FB.locais); return sumir(); }
    sbTabela('DELETE', 'feedback_professor?id=eq.' + encodeURIComponent(id)).then(() => { FB.lista = (FB.lista || []).filter((y) => String(y.id) !== id); sumir(); })
      .catch((er) => { FB.erro = 'Não consegui apagar: ' + er.message; render(); });
    return;
  }
  const md = t.closest('[data-fbmodo]');
  if (md) { FB.modo = md.dataset.fbmodo; lsSet('fbModo', FB.modo); return render(); }
  if (t.closest('[data-fbvistas]')) { limparFicam(); FB.semVistas = !FB.semVistas; lsSet('fbSemVistas', FB.semVistas); return render(); }
  const cl = t.closest('[data-fbcol]');
  if (cl) {
    const [i, marcar] = cl.dataset.fbcol.split('|'), c = FB.cols[+i]; if (!c) return;
    let n = 0;
    c.xs.forEach((x) => { const k = S.queue.indexOf(x.id); if (marcar === '1' && k < 0) { S.queue.push(x.id); n++; } else if (marcar === '0' && k >= 0) { S.queue.splice(k, 1); n++; } });
    salvar(); render(); return toast(n + (n === 1 ? ' vídeo ' : ' vídeos ') + (marcar === '1' ? 'entraram no plano' : 'saíram do plano'));
  }
  const v0 = t.closest('[data-crgv]');
  if (v0) { const [id, ts] = v0.dataset.crgv.split('|'); return abrirPlayer(id, v0, ts === '' ? undefined : Math.max(0, +ts - 2)); }
  const vl0 = t.closest('[data-crgvlc]');
  if (vl0) { const [id, ts, fim] = vl0.dataset.crgvlc.split('|'); return chamarLocal('/api/abrir', id, ts === '' ? null : Math.max(0, +ts - 2), fim === '' ? null : +fim); }
  const c = crgAtual(); if (!c) return;
  const sel = t.closest('[data-crgsel]');
  if (sel) { CRG.sel = sel.dataset.crgsel; lsSet('crgSel', CRG.sel); return render(); }
  const ck = t.closest('[data-crgck]');
  if (ck) {
    const k = ck.dataset.crgck, m = S.crg[c.id] || (S.crg[c.id] = {});
    if (m[k]) delete m[k]; else m[k] = hoje();
    if (!Object.keys(m).length) delete S.crg[c.id];
    salvar(); return render();
  }
  const sm = t.closest('[data-crgsem]');
  if (sm) {
    let n = 0;
    crgItens(c).filter((o) => o.si === +sm.dataset.crgsem).forEach((o) => { const id = o.it.aula; if (id && BYID.has(id) && S.queue.indexOf(id) < 0) { S.queue.push(id); n++; } });
    salvar(); render(); return toast(n ? n + (n > 1 ? ' aulas entraram' : ' aula entrou') + ' no plano' : 'Já estavam no plano');
  }
});

// ---------------- Início ----------------
function carregar() {
  return fetch('lessons.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((j) => {
    META = j; RAW = j.aulas; rebuild(); eqCache.clear(); CUR_AULAS = null; CUR_OUTRAS = null;
    semearDicas();
    aplicarPacotes();
    migrarMapaProto();
    S.queue = S.queue.filter((id) => BYID.has(id));
    carregarCronogramas();
    myf.value = S.myf;
    irPara(location.hash.slice(1) || 'foco');
    if (SESSAO && tab !== 'conta') carregarPerfil(); // já entrou antes: confere a sessão e traz nome e faixa
  });
}
carregar().catch(() => { document.getElementById('main').innerHTML = '<div class="empty">Não consegui carregar a lista de aulas (lessons.json). Recarregue a página.</div>'; });
iniciarSync();
iniciarAssets();
document.addEventListener('error', (e) => { if (e.target && e.target.classList && e.target.classList.contains('ytimg')) e.target.remove(); }, true);


// ---------------- Mapa de conexões (13/12: saiu do protótipo e entrou no app) ----------------
// Grafo estilo Obsidian, só no computador: aulas e trechos (aula + início–fim) são bolinhas; de perto viram cartões.
// "Minhas conexões" têm um motivo (Variação de, Continua em…); as automáticas são calculadas (cinzas tracejadas).
// 13/12 (pedido do Carlos): vários mapas com nome, que ele cria, renomeia e apaga. S.mapas = [{ id:'mp-…', nome, criado, aulas, trechos, links, pos, mt }]
// Cada mapa = { aulas:[ids], trechos:[{id, aula, ini, fim, nome}], links:[{id, a, b, tipo, nota}], pos:{nó:[x,y]}, mt }. MA() = o mapa aberto.
// Nó = 'a:<id da aula>' ou 't:<id do trecho>'. Sincroniza com o resto do estado (o mais novo pelo mt vence).
// Função declarada (hoisted): normalizar() a usa logo no carregamento.
function normMapa(m) {
  const r = { aulas: [], trechos: [], links: [], pos: {}, mt: 0 };
  if (!m || typeof m !== 'object') return r;
  const okId = (s) => typeof s === 'string' && /^[A-Za-z0-9_-]{2,40}$/.test(s);
  const okNo = (s) => typeof s === 'string' && /^[at]:[A-Za-z0-9_-]{2,40}$/.test(s);
  const seg = (v) => typeof v === 'number' && isFinite(v) && v >= 0;
  if (Array.isArray(m.aulas)) r.aulas = [...new Set(m.aulas.filter(okId))].slice(0, 2000);
  if (Array.isArray(m.trechos)) m.trechos.forEach((t) => {
    if (!t || !okId(t.id) || !okId(t.aula) || !seg(t.ini) || !seg(t.fim) || t.fim <= t.ini || r.trechos.some((o) => o.id === t.id)) return;
    r.trechos.push({ id: t.id, aula: t.aula, ini: Math.round(t.ini), fim: Math.round(t.fim), nome: String(t.nome || '').trim().slice(0, 120) || 'Trecho' });
  });
  const tipos = ['var', 'seq', 'def', 'ctr', 'con', 'base', 'out'];
  if (Array.isArray(m.links)) m.links.forEach((l) => {
    if (!l || typeof l.id !== 'string' || !okNo(l.a) || !okNo(l.b) || l.a === l.b || tipos.indexOf(l.tipo) < 0) return;
    r.links.push({ id: l.id.slice(0, 40), a: l.a, b: l.b, tipo: l.tipo, nota: String(l.nota || '').trim().slice(0, 300) });
  });
  if (m.pos && typeof m.pos === 'object') Object.keys(m.pos).slice(0, 3000).forEach((k) => {
    const p = m.pos[k]; if (okNo(k) && Array.isArray(p) && isFinite(p[0]) && isFinite(p[1])) r.pos[k] = [Math.round(p[0]), Math.round(p[1])];
  });
  r.mt = +m.mt || 0;
  return r;
}
function normMapas(v, velho) {
  const r = [];
  const um = (m, id, nome, criado) => { const x = normMapa(m); x.id = id; x.nome = String(nome || '').trim().slice(0, 60) || 'Mapa sem nome'; x.criado = /^\d{4}-\d{2}-\d{2}$/.test(criado || '') ? criado : ''; return x; };
  if (Array.isArray(v)) v.forEach((m) => { if (m && typeof m.id === 'string' && /^mp-[a-z0-9]{1,20}$/.test(m.id) && !r.some((o) => o.id === m.id)) r.push(um(m, m.id, m.nome, m.criado)); });
  else if (velho && typeof velho === 'object' && Array.isArray(velho.aulas) && (velho.aulas.length || (velho.trechos || []).length)) r.push(um(velho, 'mp-1', 'Meu mapa', '')); // o mapa único de antes vira "Meu mapa"
  return r.slice(0, 60);
}
// 13/12 (pedido do Carlos): da Nova dica direto para o mapa. Trecho da dica no mapa tem id "<id da dica>-<n>".
function mapaPorId(id) { return id === 'geral' ? S.mapaGeral : S.mapas.find((m) => m.id === id); }
function dicaDoTrecho(tid) { const k = String(tid).lastIndexOf('-'); return k > 0 ? dicaPorId(tid.slice(0, k)) : null; }
function mapasDaDica(did) { const p = did + '-'; return [{ id: 'geral', m: S.mapaGeral }].concat(S.mapas.map((m) => ({ id: m.id, m }))).filter((o) => o.m.trechos.some((t) => t.id.indexOf(p) === 0)).map((o) => o.id); }
function dicaNosMapas(d, ids) {
  const p = d.id + '-', titulo = d.faca.split('\n')[0].trim().slice(0, 80) || 'Trecho';
  const quer = [];
  d.refs.forEach((r, i) => { if (r.ts != null && r.fim != null) quer.push({ id: p + i, aula: r.aula, ini: r.ts, fim: r.fim, nome: r.nome || (d.refs.filter((o) => o.ts != null && o.fim != null).length > 1 ? titulo + ' (' + (i + 1) + ')' : titulo) }); });
  const ids2 = new Set(quer.map((t) => t.id));
  ['geral'].concat(S.mapas.map((m) => m.id)).forEach((mid) => {
    const M = mapaPorId(mid); if (!M) return;
    const antes = JSON.stringify([M.aulas, M.trechos, M.links]);
    const usa = ids.indexOf(mid) >= 0;
    // tira os trechos desta dica que não valem mais (ou todos, se desmarcou o mapa)
    const sai = new Set(M.trechos.filter((t) => t.id.indexOf(p) === 0 && (!usa || !ids2.has(t.id))).map((t) => 't:' + t.id));
    if (sai.size) { M.trechos = M.trechos.filter((t) => !sai.has('t:' + t.id)); M.links = M.links.filter((l) => !sai.has(l.a) && !sai.has(l.b)); }
    if (usa) {
      quer.forEach((t) => { const o = M.trechos.find((x) => x.id === t.id); if (o) Object.assign(o, t); else M.trechos.push(Object.assign({}, t)); if (M.aulas.indexOf(t.aula) < 0) M.aulas.push(t.aula); });
      d.refs.forEach((r) => { if ((r.ts == null || r.fim == null) && BYID.has(r.aula) && M.aulas.indexOf(r.aula) < 0) M.aulas.push(r.aula); });
    }
    if (JSON.stringify([M.aulas, M.trechos, M.links]) !== antes) M.mt = Date.now();
  });
  if (ids.length && d.refs.length) toast('Dica salva e posta no mapa');
}
// O protótipo (prototipo-mapa.html, no mesmo endereço do app do PC) guardava o mapa à parte: traz uma vez para o app.
function migrarMapaProto() {
  if (!LOCAL || S.mapas.some((m) => m.aulas.length) || S.imp.indexOf('mapa-proto') >= 0) return;
  let p = null; try { p = JSON.parse(localStorage.getItem('tatame.mapaProto.v1')); } catch (e) { p = null; }
  if (!p || !Array.isArray(p.aulas) || !p.aulas.length) return;
  const m = normMapas([Object.assign({}, p, { id: 'mp-proto', nome: 'Omoplata (do protótipo)', criado: hoje() })])[0]; m.mt = Date.now();
  S.mapas.push(m); S.imp.push('mapa-proto'); salvar();
}

const MAPA_MOT = {
  var:  { nome: 'Variação de',    cor: '#6366F1', seta: false, trac: false, ex: 'mesma técnica, outro detalhe' },
  seq:  { nome: 'Continua em',    cor: '#16A34A', seta: true,  trac: false, ex: 'o que eu faço depois' },
  def:  { nome: 'Defesa contra',  cor: '#DC2626', seta: true,  trac: false, ex: 'uma defende a outra' },
  ctr:  { nome: 'Contra-ataque',  cor: '#EA580C', seta: true,  trac: false, ex: 'resposta quando ele defende' },
  con:  { nome: 'Mesmo conceito', cor: '#C026D3', seta: false, trac: true,  ex: 'mesmo princípio' },
  base: { nome: 'Base para',      cor: '#64748B', seta: true,  trac: false, ex: 'aprender esta antes' },
  out:  { nome: 'Outro',          cor: '#CA8A04', seta: true,  trac: false, ex: 'você escreve o motivo' },
};
const MAPA_AUTO = { ta: 'Trecho ↔ sua aula', pos: 'Mesma posição', cu: 'Aula seguinte do curso', ti: 'Mesmo tipo (defesa, raspagem…)' };
const MAPA_TIPO_COR = [['drill', 'Drill', '#CA8A04'], ['defesa', 'Defesa', '#2563EB'], ['raspagem', 'Raspagem', '#0D9488'], ['passagem', 'Passagem', '#059669'], ['finalizacao', 'Finalização', '#DB2777'], ['conceito', 'Conceito', '#7C3AED'], ['', 'Outros', '#64748B']];
const MAPA_POS_PALETA = ['#DB2777', '#2563EB', '#0D9488', '#CA8A04', '#7C3AED', '#EA580C', '#16A34A', '#DC2626', '#64748B', '#0891B2', '#A16207', '#65A30D'];
// exemplo do protótipo: 19 aulas de omoplata e 6 trechos com os minutos tirados das transcrições
const MAPA_EXEMPLO = {
  aulas: 'dJqUteMPH hkybTrEHH Vo8FvYxCS Mg5BiwCmb ZtNzc3wyv p9e0TaDhb Jyqj4r2Xp ho3gDJ8np IKOsByEpY KrjgA99x8 Gp5KkGpYC R6IddDhC0 ATfn8jutq S9YWZeuwW N0D0vJ871 Snj9jWaVP lzvgqSCmv qGqBmIcrL h9QRj5yMz'.split(' '),
  trechos: [
    { id: 'canela1', aula: 'hkybTrEHH', ini: 104, fim: 116, nome: 'Mobilidade ruim: puxa a canela' },
    { id: 'quadril', aula: 'hkybTrEHH', ini: 59, fim: 116, nome: 'Entrada pelo quadril' },
    { id: 'aranha', aula: 'hkybTrEHH', ini: 184, fim: 231, nome: 'Entrada pela aranha' },
    { id: 'dobra', aula: 'hkybTrEHH', ini: 235, fim: 259, nome: 'Estica, puxa e dobra' },
    { id: 'estr', aula: 'Vo8FvYxCS', ini: 38, fim: 172, nome: 'Ameaça o pescoço, pega o ombro' },
    { id: 'canela2', aula: 'Vo8FvYxCS', ini: 321, fim: 332, nome: 'Sem alongamento: cata a canela' },
  ],
  links: [
    ['t:canela1', 't:canela2', 'var', 'Puxar a canela quando falta mobilidade'], ['a:dJqUteMPH', 't:quadril', 'var', 'Mesma entrada, explicada com mais detalhe'],
    ['t:aranha', 'a:ZtNzc3wyv', 'var', ''], ['t:dobra', 'a:h9QRj5yMz', 'var', 'Ajuste final da finalização'], ['t:estr', 'a:qGqBmIcrL', 'con', 'Uma ameaça abre a outra'],
    ['a:hkybTrEHH', 'a:p9e0TaDhb', 'seq', 'Se ele tirar o ombro, vou pro braço'], ['a:hkybTrEHH', 'a:Jyqj4r2Xp', 'seq', ''], ['a:hkybTrEHH', 'a:ho3gDJ8np', 'seq', 'Se ele rolar, pego as costas'],
    ['a:hkybTrEHH', 'a:IKOsByEpY', 'seq', 'Se for pesado e não descer, raspo'], ['a:KrjgA99x8', 'a:IKOsByEpY', 'var', ''], ['a:Gp5KkGpYC', 'a:dJqUteMPH', 'def', ''],
    ['a:R6IddDhC0', 'a:hkybTrEHH', 'def', 'Ele gira para sair'], ['a:ATfn8jutq', 'a:hkybTrEHH', 'def', ''], ['a:S9YWZeuwW', 'a:R6IddDhC0', 'ctr', 'Quando ele gira para sair, eu raspo'],
    ['a:N0D0vJ871', 'a:hkybTrEHH', 'ctr', ''], ['a:Snj9jWaVP', 'a:hkybTrEHH', 'base', 'Mobilidade de quadril antes'], ['a:Mg5BiwCmb', 'a:lzvgqSCmv', 'con', 'Adaptar a omoplata ao pesado'], ['a:Mg5BiwCmb', 'a:IKOsByEpY', 'con', 'Pesado'],
  ],
};

// estado da tela (não vai para a conta): câmera, filtros, seleção. Posições e conexões ficam em MA().
const MC = {
  nodes: [], nmap: new Map(), edges: [], alfa: 0, novos: false, pedido: false, cv: null, ctx: null, el: null, W: 0, H: 0, dpr: 1, imgs: new Map(), cores: null, posCor: new Map(),
  cam: null, sel: null, hover: null, ligar: null, tr: null, modal: null, dlg: null, atual: lsGet('mapaAtual', ''), nada: normMapa(null),
  ui: Object.assign({ auto: { ta: true, pos: false, cu: false, ti: false }, mot: { var: true, seq: true, def: true, ctr: true, con: true, base: true, out: true }, fPos: '', fMod: '', corPor: 'tipo' }, lsGet('mapaFiltro', {})),
  arr: { no: null, fundo: false, sx: 0, sy: 0, moveu: false, dx: 0, dy: 0 },
};
// o mapa aberto (se ele apagou todos, um vazio que não é salvo)
// 13/12: "Mapa geral" (pedido do Carlos: "um mapa geral que capta tudo") = junta aulas, trechos e conexões de TODOS os mapas.
// O que ele põe direto no geral fica em S.mapaGeral (com as posições das bolinhas no geral). MA() = onde gravar; MV() = o que mostrar.
function ehGeral() { return MC.atual === 'geral'; }
function MA() { if (ehGeral()) return S.mapaGeral; return S.mapas.find((m) => m.id === MC.atual) || S.mapas[0] || MC.nada; }
function temMapa() { return ehGeral() || S.mapas.indexOf(MA()) >= 0; }
function MV() {
  if (!ehGeral()) return MA();
  const G = S.mapaGeral, v = { aulas: [], trechos: [], links: [], pos: G.pos, onde: {} }, aul = new Set(), trs = new Set(), lks = new Map();
  const marca = (no, nome) => { const o = v.onde[no] || (v.onde[no] = []); if (o.indexOf(nome) < 0) o.push(nome); };
  S.mapas.concat([G]).forEach((m) => {
    const nome = m === G ? 'Mapa geral' : m.nome;
    m.aulas.forEach((id) => { if (!aul.has(id)) { aul.add(id); v.aulas.push(id); } marca('a:' + id, nome); });
    m.trechos.forEach((t) => { if (!trs.has(t.id)) { trs.add(t.id); v.trechos.push(t); } marca('t:' + t.id, nome); });
    m.links.forEach((l) => { const k = l.a + '|' + l.b + '|' + l.tipo, c = lks.get(k); if (!c) { const n = Object.assign({}, l); lks.set(k, n); v.links.push(n); } else if (!c.nota && l.nota) c.nota = l.nota; });
  });
  return v;
}
// tira um nó (e as conexões dele) de um mapa; devolve true se mudou
function mapaTirarNo(M, n) {
  const antes = M.aulas.length + M.trechos.length + M.links.length;
  if (n.kind === 'aula') { const fora = new Set([n.id].concat(M.trechos.filter((tr) => tr.aula === n.x0.id).map((tr) => 't:' + tr.id))); M.aulas = M.aulas.filter((id) => id !== n.x0.id); M.trechos = M.trechos.filter((tr) => tr.aula !== n.x0.id); M.links = M.links.filter((l) => !fora.has(l.a) && !fora.has(l.b)); }
  else { M.trechos = M.trechos.filter((tr) => 't:' + tr.id !== n.id); M.links = M.links.filter((l) => l.a !== n.id && l.b !== n.id); }
  const mudou = antes !== M.aulas.length + M.trechos.length + M.links.length; if (mudou) M.mt = Date.now(); return mudou;
}
function mapaTrocar(id) { MC.atual = id || ''; lsSet('mapaAtual', MC.atual); MC.sel = null; MC.tr = null; MC.ligar = null; MC.modal = null; MC.dlg = null; MC.cam = null; MC.nodes = []; render(); }
function mapaCriar(nome) {
  let id; do { id = 'mp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); } while (S.mapas.some((o) => o.id === id));
  const m = normMapas([{ id, nome, criado: hoje() }])[0]; m.mt = Date.now();
  S.mapas.push(m); salvar(); return m;
}
function mapaContagem(m) { const p = (n, um, v) => n + ' ' + (n === 1 ? um : v); return p(m.aulas.length, 'aula', 'aulas') + ' · ' + p(m.trechos.length, 'trecho', 'trechos') + ' · ' + p(m.links.length, 'conexão', 'conexões'); }
// janelinha de novo mapa / renomear / apagar
function mapaDesenharDlg() {
  const box = document.getElementById('mdlg'), D = MC.dlg; if (!box) return;
  if (!D) { box.innerHTML = ''; return; }
  const M = MA();
  let h = '<div class="mmodal" data-md="fundo"><div class="mbox" role="dialog" aria-modal="true" aria-labelledby="mdt">';
  if (D.tipo === 'apagar') h += '<h3 id="mdt">Apagar o mapa “' + esc(M.nome) + '”?</h3><p>Saem deste mapa: ' + esc(mapaContagem(M)) + '. As aulas continuam na biblioteca. Não dá para desfazer.</p>' +
    '<div class="mrodape"><button class="btn" data-md="cancelar">Cancelar</button><button class="btn perigo" data-md="apagar">Apagar mapa</button></div>';
  else h += '<h3 id="mdt">' + (D.tipo === 'novo' ? 'Novo mapa' : 'Renomear o mapa') + '</h3><p>' + (D.tipo === 'novo' ? 'Dê um nome, por exemplo “Omoplata”, “Passagem de meia guarda” ou “Defesas da montada”.' : 'Novo nome para “' + esc(M.nome) + '”.') + '</p>' +
    '<input id="mdnome" class="campo" maxlength="60" placeholder="Nome do mapa" value="' + esc(D.nome || '') + '" autocomplete="off">' +
    (D.tipo === 'novo' ? '<label class="mdex"><input type="checkbox" id="mdex"' + (D.ex ? ' checked' : '') + '> Começar com o exemplo da omoplata</label>' : '') +
    '<div class="mrodape"><button class="btn" data-md="cancelar">Cancelar</button><button class="btn primary" data-md="ok">' + (D.tipo === 'novo' ? 'Criar mapa' : 'Salvar nome') + '</button></div>';
  box.innerHTML = h + '</div></div>';
  const f = box.querySelector('#mdnome') || box.querySelector('[data-md="cancelar"]'); if (f) { f.focus(); if (f.select) f.select(); }
}
function mapaAbrirDlg(tipo) { MC.dlg = { tipo, nome: tipo === 'renomear' ? MA().nome : '', ex: false }; mapaDesenharDlg(); }
function mapaPorExemplo(M) {
  MAPA_EXEMPLO.aulas.forEach((id) => { if (M.aulas.indexOf(id) < 0) M.aulas.push(id); });
  MAPA_EXEMPLO.trechos.forEach((tr) => { if (!M.trechos.some((o) => o.id === tr.id)) M.trechos.push(Object.assign({}, tr)); });
  MAPA_EXEMPLO.links.forEach((l, i) => M.links.push({ id: 'lex' + i + Date.now().toString(36), a: l[0], b: l[1], tipo: l[2], nota: l[3] }));
  M.mt = Date.now();
}
function mapaCliqueDlg(b) {
  const D = MC.dlg, v = b.dataset.md, nm = document.getElementById('mdnome'), ex = document.getElementById('mdex');
  if (nm) D.nome = nm.value; if (ex) D.ex = ex.checked;
  if (v === 'fundo' || v === 'cancelar') { MC.dlg = null; return mapaDesenharDlg(); }
  if (v === 'apagar') {
    const M = MA(), nome = M.nome, i = S.mapas.indexOf(M); if (i < 0 || ehGeral()) return;
    S.mapas.splice(i, 1); salvar();
    const prox = S.mapas[Math.min(i, S.mapas.length - 1)];
    toast('Mapa “' + nome + '” apagado'); return mapaTrocar(prox ? prox.id : '');
  }
  if (v === 'ok') {
    const nome = String(D.nome || '').trim().slice(0, 60);
    if (!nome) { if (nm) nm.focus(); return toast('Escreva um nome para o mapa.'); }
    if (S.mapas.some((m) => m.nome.toLowerCase() === nome.toLowerCase() && (D.tipo === 'novo' || m !== MA()))) { if (nm) nm.focus(); return toast('Já existe um mapa com esse nome.'); }
    if (D.tipo === 'renomear') { if (ehGeral()) return; const M = MA(); M.nome = nome; M.mt = Date.now(); salvar(); MC.dlg = null; toast('Nome trocado'); return render(); }
    const m = mapaCriar(nome); if (D.ex) { mapaPorExemplo(m); salvar(); }
    toast('Mapa “' + nome + '” criado'); return mapaTrocar(m.id);
  }
}
function salvarFiltroMapa() { const u = MC.ui; lsSet('mapaFiltro', { auto: u.auto, mot: u.mot, fPos: u.fPos, fMod: u.fMod, corPor: u.corPor }); }
function mapaTitulo(x) {
  let t = String(x.t || '').replace(/^\s*(aula\s*)?\d+(\.\d+)?\s*[-–.]?\s*/i, '');
  const partes = t.split(' - '), curso = semAcento(x.c);
  // tira o que repete o curso e a faixa: "Omoplata - Faixa branca - Quatro formas…" vira "Quatro formas…"
  while (partes.length > 1 && (curso.includes(semAcento(partes[0]).trim()) || /^faixa (branca|azul|roxa|marrom|preta)$/.test(semAcento(partes[0]).trim()))) partes.shift();
  if (partes.length > 1 && curso.includes(semAcento(partes[partes.length - 1]).slice(0, 12))) partes.pop();
  return partes.join(' - ').replace(/^[^▶]*▶\s*/, '') || x.t;
}
function mapaRotulo(id) { const n = MC.nmap.get(id); if (!n) return '?'; return n.kind === 'trecho' ? '⏱ ' + n.tr.nome : mapaTitulo(n.x0); }
function mapaTipoPrincipal(x) { const ts = x.tipo || []; for (const [k] of MAPA_TIPO_COR) if (k && ts.some((t) => t.indexOf(k) === 0)) return k; return ''; }
function mapaCorPos(k) { if (!MC.posCor.has(k)) MC.posCor.set(k, MAPA_POS_PALETA[MC.posCor.size % MAPA_POS_PALETA.length]); return MC.posCor.get(k); }
function mapaCorNo(n) {
  if (MC.ui.corPor === 'pos') return mapaCorPos((n.x0.pos || []).find((p) => p !== 'geral') || 'geral');
  const tp = mapaTipoPrincipal(n.x0); return (MAPA_TIPO_COR.find((t) => t[0] === tp) || MAPA_TIPO_COR[MAPA_TIPO_COR.length - 1])[2];
}

// monta as bolinhas a partir de MA() (mantém onde já estavam)
function mapaMontar() {
  const M = MV(), velhos = new Map(MC.nodes.map((n) => [n.id, n]));
  const ns = [];
  M.aulas.forEach((id) => { const x = BYID.get(id); if (x) ns.push({ id: 'a:' + id, kind: 'aula', x0: x }); });
  M.trechos.forEach((t) => { const x = BYID.get(t.aula); if (x) ns.push({ id: 't:' + t.id, kind: 'trecho', x0: x, tr: t }); });
  const nmap = new Map(ns.map((n) => [n.id, n]));
  ns.forEach((n, i) => {
    n.w = n.kind === 'aula' ? 210 : 172; n.th = Math.round(n.w * 9 / 16); n.h = n.th + (n.kind === 'aula' ? 82 : 74);
    const v = velhos.get(n.id), p = M.pos[n.id];
    if (v) { n.x = v.x; n.y = v.y; } else if (p) { n.x = p[0]; n.y = p[1]; }
    else {
      MC.novos = true; MC.qtdNovos = (MC.qtdNovos || 0) + 1;
      const a = n.kind === 'trecho' && (nmap.get('a:' + n.tr.aula));
      if (a && (a.x != null)) { n.x = a.x + (Math.random() - 0.5) * 200; n.y = a.y + 160 + Math.random() * 60; }
      else { const ang = i * 2.399, r = 140 * Math.sqrt(i + 1); n.x = Math.cos(ang) * r; n.y = Math.sin(ang) * r; }
    }
    n.vx = 0; n.vy = 0;
  });
  MC.nodes = ns; MC.nmap = nmap;
  mapaArestas();
}
function mapaArestas() {
  const E = MV().links.filter((l) => MC.nmap.has(l.a) && MC.nmap.has(l.b)).map((l) => ({ a: l.a, b: l.b, tipo: l.tipo, nota: l.nota, meu: true, id: l.id }));
  MC.nodes.forEach((n) => { if (n.kind === 'trecho') E.push({ a: n.id, b: 'a:' + n.tr.aula, tipo: 'ta', auto: true }); });
  const aulas = MC.nodes.filter((n) => n.kind === 'aula');
  for (let i = 0; i < aulas.length; i++) for (let j = i + 1; j < aulas.length; j++) {
    const p = aulas[i].x0, q = aulas[j].x0;
    if ((p.pos || []).some((k) => k !== 'geral' && (q.pos || []).indexOf(k) >= 0)) E.push({ a: aulas[i].id, b: aulas[j].id, tipo: 'pos', auto: true });
    const tp = mapaTipoPrincipal(p); if (tp && tp !== 'finalizacao' && tp === mapaTipoPrincipal(q)) E.push({ a: aulas[i].id, b: aulas[j].id, tipo: 'ti', auto: true });
  }
  const porCurso = new Map();
  aulas.forEach((n) => { const c = n.x0.c; if (!porCurso.has(c)) porCurso.set(c, []); porCurso.get(c).push(n); });
  porCurso.forEach((xs) => { xs.sort((p, q) => String(p.x0.path).localeCompare(String(q.x0.path), 'pt', { numeric: true })); for (let i = 1; i < xs.length; i++) E.push({ a: xs[i - 1].id, b: xs[i].id, tipo: 'cu', auto: true }); });
  MC.edges = E;
}
function mapaArestaVisivel(e) { return e.auto ? MC.ui.auto[e.tipo] : MC.ui.mot[e.tipo]; }
function mapaPassa(n) {
  const x = n.x0, u = MC.ui;
  if (u.fPos && (x.pos || []).indexOf(u.fPos) < 0) return false;
  if (u.fMod && x.mod !== 'a' && x.mod !== u.fMod) return false;
  return true;
}
// guarda as posições e o mapa na conta
function mapaGravar() {
  if (!temMapa()) return;
  MC.nodes.forEach((n) => { MA().pos[n.id] = [Math.round(n.x), Math.round(n.y)]; });
  const vivos = new Set(MC.nodes.map((n) => n.id)); Object.keys(MA().pos).forEach((k) => { if (!vivos.has(k)) delete MA().pos[k]; });
  MA().mt = Date.now(); salvar();
}

// ---- física (força) ----
function mapaAquecer(a) { MC.alfa = Math.max(MC.alfa, a || 0.6); mapaPedir(); }
function mapaPasso() {
  const ns = MC.nodes, n = ns.length, A = MC.alfa;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const p = ns[i], q = ns[j]; let dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy; if (d2 < 1) { dx = Math.random(); dy = Math.random(); d2 = 1; }
    const d = Math.sqrt(d2), minD = (p.w + q.w) * 0.62;
    let f = 260000 / d2; if (d < minD) f += (minD - d) * 0.6;
    const fx = dx / d * f * A, fy = dy / d * f * A;
    p.vx -= fx; p.vy -= fy; q.vx += fx; q.vy += fy;
  }
  MC.edges.forEach((e) => {
    if (!mapaArestaVisivel(e) && !(e.meu || e.tipo === 'ta')) return;
    const p = MC.nmap.get(e.a), q = MC.nmap.get(e.b); if (!p || !q) return;
    const L0 = e.tipo === 'ta' ? 190 : e.auto ? 420 : 340, k = e.tipo === 'ta' ? 0.12 : e.auto ? 0.004 : 0.02;
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1, f = (d - L0) * k * A;
    p.vx += dx / d * f; p.vy += dy / d * f; q.vx -= dx / d * f; q.vy -= dy / d * f;
  });
  ns.forEach((p) => {
    p.vx -= p.x * 0.004 * A; p.vy -= p.y * 0.004 * A;
    if (p === MC.arr.no) { p.vx = p.vy = 0; return; }
    p.vx *= 0.6; p.vy *= 0.6; p.x += p.vx; p.y += p.vy;
  });
  MC.alfa *= 0.985;
}

// ---- miniatura da aula (folha de miniaturas do curso) ----
function mapaFolha(x) {
  const M = META && META.mini, sp = M && x.th && M.img[x.th[0]]; if (!sp) return null;
  let im = MC.imgs.get(sp.f);
  if (!im) { im = new Image(); im.onload = mapaPedir; im.src = sp.f; MC.imgs.set(sp.f, im); }
  if (!im.complete || !im.naturalWidth) return null;
  const cols = Math.min(M.cols, sp.n), rows = Math.ceil(sp.n / M.cols), sw = im.naturalWidth / cols, sh = im.naturalHeight / rows, i = x.th[1];
  return { im, sx: (i % M.cols) * sw, sy: Math.floor(i / M.cols) * sh, sw, sh };
}

// ---- desenho ----
function mapaPedir() { if (!MC.pedido) { MC.pedido = true; requestAnimationFrame(mapaQuadro); } }
function mapaQuadro() {
  MC.pedido = false;
  if (!MC.cv || !document.body.contains(MC.cv)) return; // saiu da tela do mapa
  if (MC.alfa > 0.02) {
    for (let i = 0; i < 2; i++) mapaPasso();
    if (MC.alfa <= 0.02 && MC.novos) { MC.novos = false; mapaGravar(); }
    mapaPedir();
  }
  mapaDesenhar();
}
function mapaTamanho() {
  if (!MC.cv || !MC.el) return;
  const h = document.querySelector('header');
  MC.el.style.setProperty('--mapatop', (window.innerWidth < 900 && h ? Math.max(0, h.getBoundingClientRect().bottom) : 0) + 'px');
  const r = MC.cv.getBoundingClientRect();
  MC.dpr = window.devicePixelRatio || 1; MC.W = r.width; MC.H = r.height;
  MC.cv.width = Math.round(r.width * MC.dpr); MC.cv.height = Math.round(r.height * MC.dpr);
  mapaPedir();
}
function mapaLerCores() {
  const cs = getComputedStyle(document.documentElement), v = (k, d) => (cs.getPropertyValue(k) || '').trim() || d;
  MC.cores = { bg: v('--sunk', '#E5DEC9'), card: v('--surface', '#FAF8F3'), ink: v('--ink', '#1B2A4A'), muted: v('--muted', '#5A6270'), line: v('--line', 'rgba(27,42,74,.2)'), accent: v('--accent', '#B8292F') };
}
function mapaCartao() { return MC.cam.k >= 0.55; }
function mapaVizinhos(id) { const s = new Set([id]); MC.edges.forEach((e) => { if (!mapaArestaVisivel(e)) return; if (e.a === id) s.add(e.b); if (e.b === id) s.add(e.a); }); return s; }
function mapaBorda(n, ux, uy) {
  const k = MC.cam.k;
  if (!mapaCartao()) { const r = (n.kind === 'aula' ? 11 : 8) / k + 3 / k; return [n.x + ux * r, n.y + uy * r]; }
  const hw = n.w / 2 + 4, hh = n.h / 2 + 4, t = Math.min(ux ? hw / Math.abs(ux) : 1e9, uy ? hh / Math.abs(uy) : 1e9);
  return [n.x + ux * t, n.y + uy * t];
}
function mapaRR(x, y, w, h, r) { const c = MC.ctx; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function mapaQuebra(txt, max, linhas) {
  const c = MC.ctx, ps = String(txt).split(/\s+/), out = []; let l = '';
  for (const p of ps) { const t = l ? l + ' ' + p : p; if (c.measureText(t).width > max && l) { out.push(l); l = p; if (out.length === linhas) break; } else l = t; }
  if (out.length < linhas && l) out.push(l);
  if (out.length === linhas && ps.join(' ') !== out.join(' ')) { let u = out[linhas - 1]; while (c.measureText(u + '…').width > max && u.length) u = u.slice(0, -1); out[linhas - 1] = u + '…'; }
  return out;
}
function mapaDesenhar() {
  const ctx = MC.ctx, C = MC.cores, W = MC.W, H = MC.H, CAM = MC.cam, D = MC.dpr;
  ctx.setTransform(D, 0, 0, D, 0, 0);
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  const passoG = 40 * CAM.k;
  if (passoG > 14) { ctx.globalAlpha = 0.12; ctx.fillStyle = C.ink; const ox = ((W / 2 + CAM.x * CAM.k) % passoG + passoG) % passoG, oy = ((H / 2 + CAM.y * CAM.k) % passoG + passoG) % passoG; for (let x = ox; x < W; x += passoG) for (let y = oy; y < H; y += passoG) ctx.fillRect(x, y, 1.5, 1.5); ctx.globalAlpha = 1; }
  ctx.setTransform(D * CAM.k, 0, 0, D * CAM.k, D * (W / 2 + CAM.x * CAM.k), D * (H / 2 + CAM.y * CAM.k));
  const foco = MC.hover || MC.sel, viz = foco ? mapaVizinhos(foco) : null, k = CAM.k, cartao = mapaCartao();
  // arestas: pares repetidos ganham curvas diferentes
  const pares = new Map(), vis = MC.edges.filter(mapaArestaVisivel), chave = (e) => (e.a < e.b ? e.a + '|' + e.b : e.b + '|' + e.a);
  vis.forEach((e) => { const ch = chave(e); e._i = pares.get(ch) || 0; pares.set(ch, e._i + 1); });
  const rotulos = [];
  vis.forEach((e) => {
    const p = MC.nmap.get(e.a), q = MC.nmap.get(e.b); if (!p || !q) return;
    const nPar = pares.get(chave(e));
    const apagado = (viz && !(viz.has(e.a) && viz.has(e.b) && (e.a === foco || e.b === foco))) || !mapaPassa(p) || !mapaPassa(q);
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const off = (e._i - (nPar - 1) / 2) * 46;
    const mx = (p.x + q.x) / 2 - uy * off, my = (p.y + q.y) / 2 + ux * off;
    const a1 = Math.hypot(mx - p.x, my - p.y) || 1, b1 = Math.hypot(q.x - mx, q.y - my) || 1;
    const [x1, y1] = mapaBorda(p, (mx - p.x) / a1, (my - p.y) / a1), [x2, y2] = mapaBorda(q, (mx - q.x) / b1, (my - q.y) / b1);
    const m = e.auto ? null : MAPA_MOT[e.tipo], kk = Math.max(k, 0.4);
    ctx.globalAlpha = apagado ? 0.08 : e.auto ? 0.5 : 0.95;
    ctx.strokeStyle = m ? m.cor : C.muted; ctx.lineWidth = (m ? 2.4 : 1.3) / kk;
    ctx.setLineDash(e.auto || (m && m.trac) ? [7 / kk, 6 / kk] : []);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke(); ctx.setLineDash([]);
    if (m && m.seta) { const tx = x2 - mx, ty = y2 - my, tl = Math.hypot(tx, ty) || 1, ax = tx / tl, ay = ty / tl, s = 12 / Math.max(k, 0.45); ctx.fillStyle = m.cor; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - ax * s - ay * s * 0.55, y2 - ay * s + ax * s * 0.55); ctx.lineTo(x2 - ax * s + ay * s * 0.55, y2 - ay * s - ax * s * 0.55); ctx.closePath(); ctx.fill(); }
    if (m && !apagado && (k >= 0.8 || (foco && (e.a === foco || e.b === foco)))) rotulos.push({ x: 0.25 * x1 + 0.5 * mx + 0.25 * x2, y: 0.25 * y1 + 0.5 * my + 0.25 * y2, t: m.nome, c: m.cor });
  });
  ctx.globalAlpha = 1;
  // bolinhas / cartões
  MC.nodes.forEach((n) => {
    const apagado = !mapaPassa(n) || (viz && !viz.has(n.id));
    ctx.globalAlpha = apagado ? 0.18 : 1;
    const cor = mapaCorNo(n), sel = MC.sel === n.id, hov = MC.hover === n.id, lig = MC.ligar === n.id;
    if (!cartao) {
      const r = (n.kind === 'aula' ? 11 : 8) / k;
      ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2); ctx.fillStyle = n.kind === 'aula' ? cor : C.card; ctx.fill();
      if (n.kind === 'trecho') { ctx.lineWidth = 3 / k; ctx.strokeStyle = cor; ctx.stroke(); }
      if (sel || hov || lig) { ctx.lineWidth = 3 / k; ctx.strokeStyle = lig ? C.accent : C.ink; ctx.beginPath(); ctx.arc(n.x, n.y, r + 4 / k, 0, Math.PI * 2); ctx.stroke(); }
      if (k > 0.3 || sel || hov) {
        ctx.font = '500 ' + (12.5 / k) + 'px "Plus Jakarta Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = C.ink;
        mapaQuebra(n.kind === 'trecho' ? '⏱ ' + n.tr.nome : mapaTitulo(n.x0), 170 / k, 2).forEach((l, i) => ctx.fillText(l, n.x, n.y + r + 5 / k + i * 15 / k));
      }
      return;
    }
    const x = n.x - n.w / 2, y = n.y - n.h / 2;
    ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    mapaRR(x, y, n.w, n.h, 14); ctx.fillStyle = C.card; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.lineWidth = sel || hov || lig ? 3 : 1.5; ctx.strokeStyle = lig ? C.accent : sel || hov ? C.ink : n.kind === 'trecho' ? cor : C.line;
    if (n.kind === 'trecho') ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); mapaRR(x + 6, y + 6, n.w - 12, n.th - 6, 10); ctx.clip();
    const f = mapaFolha(n.x0);
    if (f) ctx.drawImage(f.im, f.sx, f.sy, f.sw, f.sh, x + 6, y + 6, n.w - 12, n.th - 6); else { ctx.fillStyle = C.bg; ctx.fillRect(x + 6, y + 6, n.w - 12, n.th - 6); }
    ctx.restore();
    ctx.fillStyle = cor; mapaRR(x + 12, y + 12, 34, 6, 3); ctx.fill();
    const tt = n.kind === 'trecho' ? '⏱ ' + tempo(n.tr.ini) + '–' + tempo(n.tr.fim) : Math.round(n.x0.min || 0) + ' min';
    ctx.font = '700 11px "Space Mono", monospace'; const tw = ctx.measureText(tt).width + 12;
    ctx.fillStyle = 'rgba(13,21,38,.85)'; mapaRR(x + n.w - 12 - tw, y + n.th - 26, tw, 20, 10); ctx.fill();
    ctx.fillStyle = n.kind === 'trecho' ? '#E9C46A' : '#F4F1EA'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(tt, x + n.w - 6 - tw, y + n.th - 16);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = C.ink; ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    mapaQuebra(n.kind === 'trecho' ? n.tr.nome : mapaTitulo(n.x0), n.w - 20, 2).forEach((l, i) => ctx.fillText(l, x + 10, y + n.th + 6 + i * 16));
    ctx.font = '500 10.5px "Plus Jakarta Sans", sans-serif';
    const tipos = n.x0.tipo || [];
    const tags = (n.kind === 'trecho' ? ['de: ' + mapaTitulo(n.x0)] : []).concat((n.x0.pos || []).filter((p) => p !== 'geral').map((p) => POSL[p] || p), tipos.filter((t) => t !== 'finalizacao' || tipos.length === 1).map((t) => TIPOL[t] || t), n.x0.mod === 'k' || n.x0.mod === 'n' ? [MODL[n.x0.mod]] : []);
    let tx = x + 10; const ty = y + n.h - 24;
    for (const t of tags.slice(0, 3)) {
      let s = t; while (ctx.measureText(s).width > 120 && s.length > 4) s = s.slice(0, -2); if (s !== t) s += '…';
      const w = ctx.measureText(s).width + 12; if (tx + w > x + n.w - 8) break;
      ctx.globalAlpha = (apagado ? 0.18 : 1) * 0.08; ctx.fillStyle = C.ink; mapaRR(tx, ty, w, 18, 9); ctx.fill();
      ctx.globalAlpha = (apagado ? 0.18 : 1) * 0.85; ctx.textBaseline = 'middle'; ctx.fillText(s, tx + 6, ty + 9.5); tx += w + 5;
    }
  });
  ctx.globalAlpha = 1;
  const fs = 11 / Math.max(k, 0.8);
  ctx.font = '700 ' + fs + 'px "Plus Jakarta Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  rotulos.forEach((r) => { const w = ctx.measureText(r.t).width + 12 / Math.max(k, 0.8); ctx.fillStyle = C.card; mapaRR(r.x - w / 2, r.y - fs * 0.9, w, fs * 1.8, fs * 0.9); ctx.fill(); ctx.strokeStyle = r.c; ctx.lineWidth = 1.2 / Math.max(k, 0.8); ctx.stroke(); ctx.fillStyle = r.c; ctx.fillText(r.t, r.x, r.y + 0.5); });
}

// ---- a tela ----
function vMapa() {
  if (!PC) return '<h2 class="mapah">Mapa de conexões</h2><div class="empty">O mapa de conexões é para o computador (mouse e tela grande). Abra o Tatame no PC para ver e ligar as aulas.</div>';
  const M = MA(), V = MV(), tem = temMapa(), geral = ehGeral(), vazio = !V.aulas.length && !V.trechos.length;
  const escolhe = '<div class="mescolhe"><select id="mmapa" aria-label="Escolher o mapa"><option value="geral"' + (geral ? ' selected' : '') + '>🌐 Mapa geral (tudo)</option>' +
    (!tem ? '<option value="" selected>— escolha um mapa —</option>' : '') + S.mapas.map((m) => '<option value="' + esc(m.id) + '"' + (m === M && !geral ? ' selected' : '') + '>' + esc(m.nome) + '</option>').join('') + '</select>' +
    (tem && !geral ? '<button class="btn" data-mp="renomear" title="Renomear este mapa">✎ Renomear</button><button class="btn danger" data-mp="apagar" title="Apagar este mapa">Apagar</button>' : '') +
    '<button class="btn" data-mp="novo">+ Novo mapa</button></div>';
  return '<div class="mapa" id="mapa">' +
    '<div class="mtop"><h2>Mapas</h2>' + escolhe +
      (!tem ? '' : '<div class="mbusca"><input id="mbq" type="search" placeholder="+ Pôr uma aula no mapa…" autocomplete="off" aria-label="Procurar aula para pôr no mapa"><div class="mres" id="mres" hidden></div></div>') +
      '<label class="mcor">Cor das bolinhas <select id="mcorpor"><option value="tipo"' + (MC.ui.corPor === 'tipo' ? ' selected' : '') + '>por tipo</option><option value="pos"' + (MC.ui.corPor === 'pos' ? ' selected' : '') + '>por posição</option></select></label>' +
      '<button class="btn" data-mp="centro">Centralizar</button></div>' +
    '<canvas id="mcv"></canvas>' +
    '<aside class="mleg" id="mleg" aria-label="Legenda e filtros do mapa"></aside>' +
    '<aside class="mpainel" id="mpainel" hidden></aside>' +
    '<div class="maviso" id="maviso" hidden></div>' +
    (!tem ? '<div class="mvazio"><h3>Nenhum mapa ainda</h3><p>Crie um mapa para cada assunto que você quer estudar ligando aulas e trechos (ex.: “Omoplata”, “Passagem de meia guarda”).</p><div class="row" style="justify-content:center;gap:8px"><button class="btn primary" data-mp="novo">+ Criar um mapa</button><button class="btn" data-mp="exemplo">Criar com o exemplo da omoplata</button></div></div>'
      : vazio && geral ? '<div class="mvazio"><h3>O Mapa geral está vazio</h3><p>Ele junta sozinho tudo o que estiver nos seus mapas. Crie um mapa, ou procure uma aula lá em cima para pôr direto aqui.</p><div class="row" style="justify-content:center;gap:8px"><button class="btn primary" data-mp="novo">+ Criar um mapa</button><button class="btn" data-mp="exemplo">Pôr o exemplo da omoplata</button></div></div>'
      : vazio ? '<div class="mvazio"><h3>O mapa “' + esc(M.nome) + '” está vazio</h3><p>Procure uma aula no campo lá em cima para pôr no mapa. Depois abra a aula e use <b>🔗 Ligar a outra bolinha</b>.</p><button class="btn primary" data-mp="exemplo">Começar com o exemplo da omoplata</button></div>' : '') +
    '<div class="mdica">Roda do mouse: zoom (de perto viram cartões) · arraste o fundo para andar · arraste uma bolinha para mudar de lugar · clique para abrir · botão direito ou Delete: tirar do mapa</div>' +
    '<div id="mmodal"></div><div id="mdlg"></div></div>';
}
// depois de desenhar a tela: liga o canvas e os cliques (a tela é refeita a cada render)
function ligarMapa() {
  document.body.classList.add('commapa');
  const el = document.getElementById('mapa'); if (!el) { MC.cv = null; return; }
  MC.el = el; MC.cv = document.getElementById('mcv'); MC.ctx = MC.cv.getContext('2d');
  mapaLerCores();
  const primeira = !MC.cam;
  if (primeira) MC.cam = { x: 0, y: 0, k: 0.75 };
  mapaMontar(); mapaLegenda(); mapaTamanho();
  if (MC.novos && MC.nodes.length) { const tudo = (MC.qtdNovos || 0) >= MC.nodes.length; MC.alfa = tudo ? 1 : 0.35; for (let i = 0; i < (tudo ? 400 : 120); i++) mapaPasso(); MC.novos = false; mapaGravar(); }
  else MC.alfa = Math.max(MC.alfa, 0.05);
  MC.qtdNovos = 0;
  if (primeira) mapaCentralizar();
  if (MC.sel && !MC.nmap.has(MC.sel)) MC.sel = null;
  if (MC.sel) mapaPainel();
  if (MC.ligar) mapaComecarLigar(MC.ligar);
  const cv = MC.cv;
  cv.addEventListener('pointerdown', mapaDown); cv.addEventListener('pointermove', mapaMove); cv.addEventListener('pointerup', mapaUp);
  cv.addEventListener('pointerleave', () => { if (MC.hover) { MC.hover = null; mapaPedir(); } });
  cv.addEventListener('wheel', mapaRoda, { passive: false });
  cv.addEventListener('contextmenu', mapaMenu);
  el.addEventListener('click', mapaClique); el.addEventListener('change', mapaMuda); el.addEventListener('input', mapaDigita);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mapaPedir);
  mapaPedir();
}
function sairDoMapa() { document.body.classList.remove('commapa'); MC.cv = null; MC.el = null; }
window.addEventListener('resize', () => { if (tab === 'mapa' && MC.cv) mapaTamanho(); });
if (window.matchMedia) { const mq = window.matchMedia('(prefers-color-scheme: dark)'); const f = () => { if (MC.cv) { mapaLerCores(); mapaPedir(); } }; if (mq.addEventListener) mq.addEventListener('change', f); }

function mapaMundo(ev) { const r = MC.cv.getBoundingClientRect(), C = MC.cam; return [(ev.clientX - r.left - MC.W / 2) / C.k - C.x, (ev.clientY - r.top - MC.H / 2) / C.k - C.y]; }
function mapaNoEm(px, py) {
  for (let i = MC.nodes.length - 1; i >= 0; i--) {
    const n = MC.nodes[i];
    if (mapaCartao()) { if (Math.abs(px - n.x) <= n.w / 2 && Math.abs(py - n.y) <= n.h / 2) return n; }
    else { const r = 16 / MC.cam.k; if ((px - n.x) ** 2 + (py - n.y) ** 2 <= r * r) return n; }
  }
  return null;
}
function mapaDown(ev) {
  if (ev.button === 2) return; // botão direito abre o menu
  mapaFecharMenu();
  const A = MC.arr; MC.cv.setPointerCapture(ev.pointerId);
  const [px, py] = mapaMundo(ev), n = mapaNoEm(px, py);
  A.sx = ev.clientX; A.sy = ev.clientY; A.moveu = false;
  if (n) { A.no = n; A.dx = px - n.x; A.dy = py - n.y; } else { A.fundo = true; MC.cv.classList.add('arrasta'); }
  const r = document.getElementById('mres'); if (r) r.hidden = true;
}
function mapaMove(ev) {
  const A = MC.arr, [px, py] = mapaMundo(ev);
  if (Math.abs(ev.clientX - A.sx) + Math.abs(ev.clientY - A.sy) > 4) A.moveu = true;
  if (A.no && A.moveu) { A.no.x = px - A.dx; A.no.y = py - A.dy; mapaAquecer(0.25); return; }
  if (A.fundo) { MC.cam.x += ev.movementX / MC.cam.k; MC.cam.y += ev.movementY / MC.cam.k; mapaPedir(); return; }
  const n = mapaNoEm(px, py), h = n ? n.id : null; if (h !== MC.hover) { MC.hover = h; mapaPedir(); }
  MC.cv.style.cursor = MC.ligar ? 'crosshair' : n ? 'pointer' : '';
}
function mapaUp() {
  const A = MC.arr, n = A.no, clique = !A.moveu, eraFundo = A.fundo;
  A.no = null; A.fundo = false; MC.cv.classList.remove('arrasta');
  if (n && !clique) { mapaGravar(); return; }
  if (!clique || (!n && !eraFundo)) return;
  if (MC.ligar) { if (n && n.id !== MC.ligar) mapaEscolherMotivo(MC.ligar, n.id); else if (!n) mapaCancelarLigar(); return; }
  mapaSelecionar(n ? n.id : null);
}
function mapaRoda(ev) {
  ev.preventDefault(); const [px, py] = mapaMundo(ev), C = MC.cam;
  C.k = Math.min(2.2, Math.max(0.15, C.k * Math.exp(-ev.deltaY * 0.0015)));
  const r = MC.cv.getBoundingClientRect(); C.x = (ev.clientX - r.left - MC.W / 2) / C.k - px; C.y = (ev.clientY - r.top - MC.H / 2) / C.k - py;
  mapaPedir();
}
function mapaLivre() { return { esq: 260, dir: MC.sel ? 420 : 0 }; }
function mapaCentralizar() {
  const ns = MC.nodes.filter(mapaPassa), C = MC.cam; if (!ns.length) { C.x = 0; C.y = 0; mapaPedir(); return; }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  ns.forEach((n) => { x0 = Math.min(x0, n.x - n.w / 2); y0 = Math.min(y0, n.y - n.h / 2); x1 = Math.max(x1, n.x + n.w / 2); y1 = Math.max(y1, n.y + n.h / 2); });
  const L0 = mapaLivre(), livreW = Math.max(200, MC.W - L0.esq - L0.dir);
  C.k = Math.min(1.1, Math.max(0.15, Math.min(livreW / (x1 - x0 + 80), MC.H / (y1 - y0 + 80))));
  C.x = -(x0 + x1) / 2 + (L0.esq - L0.dir) / 2 / C.k; C.y = -(y0 + y1) / 2; mapaPedir();
}
function mapaFocar(id) { const n = MC.nmap.get(id); if (!n) return; const L0 = mapaLivre(); MC.cam.x = -n.x + (L0.esq - L0.dir) / 2 / MC.cam.k; MC.cam.y = -n.y; mapaPedir(); }

// ---- legenda e filtros ----
function mapaLegenda() {
  const el = document.getElementById('mleg'); if (!el) return;
  const u = MC.ui, V = MV(), conta = (t) => V.links.filter((l) => l.tipo === t).length;
  const amostra = (cor, trac) => '<span class="mamostra' + (trac ? ' trac' : '') + '" style="border-color:' + cor + '"></span>';
  const posUsadas = [...new Set(MC.nodes.flatMap((n) => n.x0.pos || []))].sort((a, b) => String(POSL[a] || a).localeCompare(String(POSL[b] || b)));
  let h = '<h3>Minhas conexões</h3>' + Object.keys(MAPA_MOT).map((k) => '<label><input type="checkbox" data-mmot="' + k + '"' + (u.mot[k] ? ' checked' : '') + '>' + amostra(MAPA_MOT[k].cor, MAPA_MOT[k].trac) + MAPA_MOT[k].nome + (MAPA_MOT[k].seta ? ' →' : '') + '<span class="n">' + conta(k) + '</span></label>').join('') +
    '<h3>Automáticas</h3>' + Object.keys(MAPA_AUTO).map((k) => '<label><input type="checkbox" data-mauto="' + k + '"' + (u.auto[k] ? ' checked' : '') + '>' + amostra('var(--muted)', true) + MAPA_AUTO[k] + '<span class="n">' + MC.edges.filter((e) => e.tipo === k).length + '</span></label>').join('') +
    '<p class="note">As automáticas são calculadas pelo app (linhas cinzas tracejadas). Ligue só a que quiser ver.</p>' +
    '<h3>Mostrar</h3><select id="mfpos" aria-label="Filtrar por posição"><option value="">Todas as posições</option>' + posUsadas.map((p) => '<option value="' + esc(p) + '"' + (u.fPos === p ? ' selected' : '') + '>' + esc(POSL[p] || p) + '</option>').join('') + '</select>' +
    '<select id="mfmod" aria-label="Filtrar por kimono ou NO GI"><option value="">Kimono e NO GI</option><option value="k"' + (u.fMod === 'k' ? ' selected' : '') + '>Só kimono</option><option value="n"' + (u.fMod === 'n' ? ' selected' : '') + '>Só NO GI</option></select>' +
    '<h3>Cor das bolinhas</h3>';
  if (u.corPor === 'tipo') h += MAPA_TIPO_COR.map((t) => '<span class="mcorl"><span class="mbola" style="background:' + t[2] + '"></span>' + t[1] + '</span>').join('');
  else h += posUsadas.filter((p) => p !== 'geral').concat(['geral']).map((p) => '<span class="mcorl"><span class="mbola" style="background:' + mapaCorPos(p) + '"></span>' + esc(POSL[p] || p) + '</span>').join('');
  h += '<span class="mcorl"><span class="mbola trac"></span>Trecho (borda tracejada)</span>';
  if (MC.nodes.length) h += '<p class="mrod">' + esc(mapaContagem(V)) + (ehGeral() ? '<br>Junta tudo de ' + S.mapas.length + (S.mapas.length === 1 ? ' mapa' : ' mapas') + ' + o que você pôs direto aqui.' : '<br><button class="lk" data-mp="esvaziar">Esvaziar o mapa</button>') + '</p>';
  el.innerHTML = h;
}

// ---- painel da bolinha aberta ----
function mapaSelecionar(id) {
  MC.sel = id; MC.tr = null; mapaPedir();
  const p = document.getElementById('mpainel'); if (!p) return;
  if (!id) { p.hidden = true; p.innerHTML = ''; return; }
  mapaPainel();
}
function mapaMini(x, ini, fim) {
  const M = META && META.mini, sp = M && x.th && M.img[x.th[0]];
  let st = '';
  if (sp) { const i = x.th[1], cols = Math.min(M.cols, sp.n), rows = Math.ceil(sp.n / M.cols), px = cols > 1 ? (i % M.cols) / (cols - 1) * 100 : 0, py = rows > 1 ? Math.floor(i / M.cols) / (rows - 1) * 100 : 0; st = ' style="background-image:url(&quot;' + esc(sp.f) + '&quot;);background-size:' + cols * 100 + '% ' + rows * 100 + '%;background-position:' + px.toFixed(3) + '% ' + py.toFixed(3) + '%"'; }
  const link = LOCAL ? '<button class="btn" data-mp="vlc">Abrir no VLC</button>' : '<a class="btn" href="' + urlNoPC(x.id, ini, fim) + '" target="_blank" rel="noopener">Abrir no PC</a>';
  return '<div class="mthumb"' + st + '></div><p class="note">' + (LOCAL ? 'Este vídeo não toca no navegador; abre no VLC.' : 'O vídeo toca no Tatame do PC (o que abre pelo "Abrir Tatame.bat").') + ' ' + link + '</p>';
}
function mapaPainel() {
  const el = document.getElementById('mpainel'), n = MC.nmap.get(MC.sel); if (!el) return; if (!n) return mapaSelecionar(null);
  const x = n.x0, ini = n.kind === 'trecho' ? n.tr.ini : (x.ini || 0), fim = n.kind === 'trecho' ? n.tr.fim : null, TR = MC.tr;
  const V = MV(), minhas = V.links.filter((l) => l.a === n.id || l.b === n.id);
  const autos = MC.edges.filter((e) => e.auto && MC.ui.auto[e.tipo] && (e.a === n.id || e.b === n.id));
  const tags = (x.pos || []).map((p) => POSL[p] || p).concat((x.tipo || []).map((t) => TIPOL[t] || t), [MODL[x.mod] || 'Kimono e NO GI']);
  const toca = LOCAL && tocaNoNavegador(x);
  let h = '<button class="btn mfechar" data-mp="fechar">Fechar ✕</button><div style="clear:both;height:8px"></div>' +
    (toca ? '<video id="mpv" controls preload="metadata" src="/video?id=' + encodeURIComponent(x.id) + '#t=' + ini + '"></video>' : mapaMini(x, ini, fim)) +
    '<h3>' + esc(n.kind === 'trecho' ? n.tr.nome : x.t) + '</h3>' +
    '<p class="mcurso">' + (n.kind === 'trecho' ? 'Trecho de <b>' + esc(mapaTitulo(x)) + '</b> · ' : '') + esc(x.c) + '</p>' +
    (n.kind === 'trecho' && dicaDoTrecho(n.tr.id) ? '<p class="monde">📝 Vem da dica <b>' + esc(curto(dicaDoTrecho(n.tr.id))) + '</b> · <button class="lk" data-mp="verdica">Abrir a dica</button></p>' : '') +
    (V.onde ? '<p class="monde">🗺 Está em: <b>' + esc((V.onde[n.id] || []).join(', ')) + '</b></p>' : '') +
    '<div class="mchips">' + (n.kind === 'trecho' ? '<span class="mchip t">⏱ ' + tempo(n.tr.ini) + ' – ' + tempo(n.tr.fim) + '</span>' : '<span class="mchip t">' + Math.round(x.min || 0) + ' min</span>') + tags.map((t) => '<span class="mchip">' + esc(t) + '</span>').join('') + '</div>' +
    '<div class="macoes"><button class="btn primary" data-mp="ligar">🔗 Ligar a outra bolinha</button>' + (n.kind === 'trecho' && toca ? '<button class="btn" data-mp="repetir">▶ Ver o trecho</button>' : '') +
      (LOCAL && toca ? '<button class="btn" data-mp="player">Abrir no player</button>' : '') + '<button class="btn" data-mp="trecho">✂ Marcar um trecho</button>' + botaoSemana(x.id, 'btn') + '<button class="btn" data-mp="tirar">' + (ehGeral() ? 'Tirar de todos os mapas' : 'Tirar do mapa') + '</button></div>';
  if (TR) h += '<div class="mcaixa"><h4>Novo trecho desta aula</h4><div class="mtrech">' +
    (toca ? '<button class="btn" data-mp="tini">Marcar início</button><button class="btn" data-mp="tfim">Marcar fim</button>' : '') +
    '<label>Início<input id="mtini" class="campo" inputmode="numeric" placeholder="ex.: 1:45" value="' + (TR.ini != null ? tempo(TR.ini) : '') + '"></label><label>Fim<input id="mtfim" class="campo" inputmode="numeric" placeholder="ex.: 2:10" value="' + (TR.fim != null ? tempo(TR.fim) : '') + '"></label>' +
    '<input id="mtnome" class="campo largo" maxlength="120" placeholder="Nome do trecho (ex.: entrada pela aranha)" value="' + esc(TR.nome || '') + '">' +
    '<p class="note largo">' + (toca ? 'Toque o vídeo e marque o começo e o fim da variação (ou escreva os minutos).' : 'Escreva o minuto do começo e do fim da variação.') + '</p>' +
    '<button class="btn primary" data-mp="tsalvar">Salvar trecho</button><button class="btn" data-mp="tcancelar">Cancelar</button></div></div>';
  h += '<div class="mcaixa"><h4>Minhas conexões (' + minhas.length + ')</h4>' + (minhas.length ? minhas.map((l) => {
    const m = MAPA_MOT[l.tipo], sai = l.a === n.id, outro = sai ? l.b : l.a;
    const volta = { seq: 'vem de', base: 'precisa de', def: 'é defendida por', ctr: 'respondida por' }[l.tipo] || m.nome + ' (de)';
    const frase = m.seta ? (sai ? m.nome + ' → ' : '← ' + volta + ' ') : m.nome + ' · ';
    return '<div class="mlig"><span class="mamostra' + (m.trac ? ' trac' : '') + '" style="border-color:' + m.cor + '"></span><button class="ir" data-mir="' + esc(outro) + '"><b style="color:' + m.cor + '">' + esc(frase) + '</b>' + esc(mapaRotulo(outro)) + (l.nota ? '<small>“' + esc(l.nota) + '”</small>' : '') + '</button><button class="x" data-mdel="' + esc(l.id) + '" title="Apagar esta conexão" aria-label="Apagar esta conexão">✕</button></div>';
  }).join('') : '<p class="note" style="margin:0">Nenhuma ainda. Use “🔗 Ligar a outra bolinha”.</p>') + '</div>';
  if (autos.length) h += '<div class="mcaixa"><h4>Automáticas (' + autos.length + ')</h4>' + autos.map((e) => { const outro = e.a === n.id ? e.b : e.a; return '<div class="mlig"><span class="mamostra trac" style="border-color:var(--muted)"></span><button class="ir" data-mir="' + esc(outro) + '"><b class="note">' + esc(MAPA_AUTO[e.tipo]) + ' · </b>' + esc(mapaRotulo(outro)) + '</button></div>'; }).join('') + '</div>';
  el.innerHTML = h; el.hidden = false;
  const v = document.getElementById('mpv');
  if (v && n.kind === 'trecho') v.addEventListener('timeupdate', () => { if (v.currentTime >= n.tr.fim && !v.paused && !MC.tr) v.pause(); });
}
function mapaLerTrecho() {
  const TR = MC.tr; if (!TR) return;
  const a = document.getElementById('mtini'), z = document.getElementById('mtfim'), nm = document.getElementById('mtnome');
  if (a) { const t = parseTempo(a.value); TR.ini = t == null ? null : t; }
  if (z) { const t = parseTempo(z.value); TR.fim = t == null ? null : t; }
  if (nm) TR.nome = nm.value;
}

// ---- criar conexão ----
function mapaComecarLigar(id) {
  MC.ligar = id; const av = document.getElementById('maviso');
  if (av) { av.textContent = 'Agora clique na outra bolinha · Esc cancela'; av.hidden = false; }
  if (MC.cv) MC.cv.classList.add('ligando'); mapaPedir();
}
function mapaCancelarLigar() { MC.ligar = null; const av = document.getElementById('maviso'); if (av) av.hidden = true; if (MC.cv) MC.cv.classList.remove('ligando'); mapaPedir(); }
function mapaEscolherMotivo(a, b) { mapaCancelarLigar(); MC.modal = { de: a, para: b, tipo: null, nota: '' }; mapaDesenharModal(); }
function mapaDesenharModal() {
  const box = document.getElementById('mmodal'), M = MC.modal; if (!box) return;
  if (!M) { box.innerHTML = ''; return; }
  const am = (k) => '<span class="mamostra' + (MAPA_MOT[k].trac ? ' trac' : '') + '" style="border-color:' + MAPA_MOT[k].cor + '"></span>';
  box.innerHTML = '<div class="mmodal" data-mm="fundo"><div class="mbox" role="dialog" aria-modal="true" aria-labelledby="mmt"><h3 id="mmt">Por que estão ligadas?</h3><p><b>' + esc(mapaRotulo(M.de)) + '</b> e <b>' + esc(mapaRotulo(M.para)) + '</b></p>' +
    '<div class="mmotivos">' + Object.keys(MAPA_MOT).map((k) => '<button data-mm="m:' + k + '" aria-pressed="' + (M.tipo === k) + '">' + am(k) + '<span>' + MAPA_MOT[k].nome + '<small>' + MAPA_MOT[k].ex + '</small></span></button>').join('') + '</div>' +
    '<textarea id="mmnota" class="campo" maxlength="300" placeholder="Nota (opcional; no “Outro”, escreva o motivo). Ex.: se ele defender com a mão no tatame…">' + esc(M.nota) + '</textarea>' +
    '<div class="mrodape"><span class="dir">' + (M.tipo && MAPA_MOT[M.tipo].seta ? esc(mapaRotulo(M.de).slice(0, 26)) + ' → ' + esc(mapaRotulo(M.para).slice(0, 26)) + ' <button class="btn" data-mm="inv">⇄ Inverter</button>' : '') + '</span><button class="btn" data-mm="cancelar">Cancelar</button><button class="btn primary" data-mm="salvar"' + (M.tipo ? '' : ' disabled') + '>Salvar conexão</button></div></div></div>';
  const f = box.querySelector(M.tipo ? '[data-mm="salvar"]' : '[data-mm^="m:"]'); if (f) f.focus();
}
function mapaCliqueModal(b) {
  const M = MC.modal, v = b.dataset.mm, nota = document.getElementById('mmnota'); if (nota) M.nota = nota.value;
  if (v === 'fundo' || v === 'cancelar') { MC.modal = null; return mapaDesenharModal(); }
  if (v.indexOf('m:') === 0) { M.tipo = v.slice(2); return mapaDesenharModal(); }
  if (v === 'inv') { const t = M.de; M.de = M.para; M.para = t; return mapaDesenharModal(); }
  if (v === 'salvar' && M.tipo) {
    if (M.tipo === 'out' && !M.nota.trim()) return toast('No “Outro”, escreva o motivo na nota.');
    MA().links.push({ id: 'l' + Date.now().toString(36), a: M.de, b: M.para, tipo: M.tipo, nota: M.nota.trim().slice(0, 300) });
    const nome = MAPA_MOT[M.tipo].nome; MC.modal = null; mapaDesenharModal();
    mapaArestas(); mapaGravar(); mapaLegenda(); mapaAquecer(0.3); if (MC.sel) mapaPainel(); toast('Conexão salva: ' + nome);
  }
}

// ---- cliques, filtros e busca ----
function mapaPorNaTela(id) {
  if (MV().aulas.indexOf(id) < 0) {
    MA().aulas.push(id); const C = MC.cam;
    MA().pos['a:' + id] = [Math.round(-C.x + (Math.random() - 0.5) * 80), Math.round(-C.y + (Math.random() - 0.5) * 80)];
    mapaMontar(); MC.novos = false; mapaGravar(); mapaLegenda(); mapaAquecer(0.4);
    const vz = MC.el && MC.el.querySelector('.mvazio'); if (vz) vz.remove();
  }
  mapaSelecionar('a:' + id); mapaFocar('a:' + id);
}
function mapaClique(e) {
  const t = e.target;
  const mx = t.closest('[data-mx]');
  if (mx) { const id = MC.menu, k = mx.dataset.mx, n0 = MC.nmap.get(id); mapaFecharMenu(); if (!n0) return; if (k === 'abrir') { mapaSelecionar(id); return; } if (k === 'ligar') { mapaSelecionar(id); return mapaComecarLigar(id); } return mapaTirar(n0); }
  if (MC.menu && !t.closest('#mctx')) mapaFecharMenu();
  if (t.closest('[data-mp="desfazer"]')) return mapaDesfazer();
  const md = t.closest('[data-md]'); if (md) { if (md.dataset.md === 'fundo' && t !== md) return; return mapaCliqueDlg(md); }
  const mm = t.closest('[data-mm]'); if (mm) { if (mm.dataset.mm === 'fundo' && t !== mm) return; return mapaCliqueModal(mm); }
  const add = t.closest('[data-madd]'); if (add) { const r = document.getElementById('mres'), q = document.getElementById('mbq'); r.hidden = true; q.value = ''; return mapaPorNaTela(add.dataset.madd); }
  if (!t.closest('.mbusca')) { const r = document.getElementById('mres'); if (r) r.hidden = true; }
  const ir = t.closest('[data-mir]'); if (ir) { mapaSelecionar(ir.dataset.mir); mapaFocar(ir.dataset.mir); return; }
  const del = t.closest('[data-mdel]');
  if (del && ehGeral()) {
    const l0 = MV().links.find((l) => l.id === del.dataset.mdel); if (!l0) return;
    S.mapas.concat([S.mapaGeral]).forEach((m) => { const n0 = m.links.length; m.links = m.links.filter((l) => !(l.a === l0.a && l.b === l0.b && l.tipo === l0.tipo)); if (m.links.length !== n0) m.mt = Date.now(); });
    mapaArestas(); mapaGravar(); mapaLegenda(); mapaPainel(); mapaPedir(); return toast('Conexão apagada de todos os mapas');
  }
  if (del) { MA().links = MA().links.filter((l) => l.id !== del.dataset.mdel); mapaArestas(); mapaGravar(); mapaLegenda(); mapaPainel(); mapaPedir(); return toast('Conexão apagada'); }
  const b = t.closest('[data-mp]'); if (!b) return;
  const p = b.dataset.mp, n = MC.nmap.get(MC.sel), v = document.getElementById('mpv');
  if (p === 'centro') return mapaCentralizar();
  if (p === 'exemplo') {
    let M = MA(); if (!temMapa()) { M = mapaCriar(S.mapas.some((m) => m.nome === 'Omoplata (exemplo)') ? 'Omoplata (exemplo ' + (S.mapas.length + 1) + ')' : 'Omoplata (exemplo)'); MC.atual = M.id; lsSet('mapaAtual', M.id); }
    mapaPorExemplo(M); salvar(); MC.cam = null; MC.nodes = []; return render();
  }
  if (p === 'novo' || p === 'renomear' || p === 'apagar') return mapaAbrirDlg(p);
  if (p === 'esvaziar') {
    if (!confirm('Esvaziar o mapa “' + MA().nome + '”? Saem todas as aulas, trechos e conexões do mapa (as aulas continuam na biblioteca).')) return;
    const M = MA(); M.aulas = []; M.trechos = []; M.links = []; M.pos = {}; M.mt = Date.now(); salvar(); MC.sel = null; MC.cam = null; MC.nodes = []; return render();
  }
  if (!n) return;
  if (p === 'fechar') return mapaSelecionar(null);
  if (p === 'ligar') return mapaComecarLigar(n.id);
  if (p === 'repetir' && v) { v.currentTime = n.tr.ini; v.play().catch(() => {}); return; }
  if (p === 'player') { if (v) v.pause(); return abrirPlayer(n.x0.id, b, v ? Math.floor(v.currentTime) : (n.kind === 'trecho' ? n.tr.ini : null)); }
  if (p === 'vlc') return chamarLocal('/api/abrir', n.x0.id, n.kind === 'trecho' ? n.tr.ini : null, n.kind === 'trecho' ? n.tr.fim : null);
  if (p === 'tirar') return mapaTirar(n);
  if (p === 'verdica') { const d = dicaDoTrecho(n.tr.id); if (d) { if (v) v.pause(); abrirDica(d.id); } return; }
  if (p === 'trecho') { MC.tr = { ini: null, fim: null, nome: '' }; mapaPainel(); const c = document.getElementById(v ? 'mtnome' : 'mtini'); if (c) c.focus(); return; }
  if (p === 'tcancelar') { MC.tr = null; return mapaPainel(); }
  if (p === 'tini' || p === 'tfim') {
    mapaLerTrecho(); if (!v) return;
    const t = Math.floor(v.currentTime); if (p === 'tini') MC.tr.ini = t; else MC.tr.fim = t;
    const campo = document.getElementById(p === 'tini' ? 'mtini' : 'mtfim'); if (campo) campo.value = tempo(t);
    return toast((p === 'tini' ? 'Início' : 'Fim') + ' marcado em ' + tempo(t));
  }
  if (p === 'tsalvar') {
    mapaLerTrecho(); const TR = MC.tr; TR.nome = String(TR.nome || '').trim();
    if (TR.ini == null || TR.fim == null || TR.fim <= TR.ini) return toast('Marque o início e depois o fim (o fim tem que vir depois).');
    if (!TR.nome) { const c = document.getElementById('mtnome'); if (c) c.focus(); return toast('Dê um nome ao trecho.'); }
    const id = 'u' + Date.now().toString(36), aula = n.x0.id, M = MA();
    if (M.aulas.indexOf(aula) < 0) M.aulas.push(aula);
    M.trechos.push({ id, aula, ini: TR.ini, fim: TR.fim, nome: TR.nome.slice(0, 120) });
    MC.tr = null; mapaMontar(); MC.novos = false; mapaGravar(); mapaLegenda(); mapaAquecer(0.5); mapaSelecionar('t:' + id);
    return toast('Trecho salvo. Agora ligue ele a outra bolinha.');
  }
}
// 13/12 (pedido do Carlos: "deletar as bolinhas"): tira pelo painel, pela tecla Delete ou pelo botão direito; dá para desfazer
function mapaTirar(n) {
  if (!n) return;
  if (ehGeral()) {
    const onde = (MV().onde[n.id] || []).filter((x) => x !== 'Mapa geral');
    if (onde.length > 1 && !confirm('No Mapa geral, tirar tira de todos os mapas. Tirar “' + mapaRotulo(n.id) + '” de: ' + onde.join(', ') + '?')) return;
  }
  const nome = mapaRotulo(n.id), antes = JSON.stringify({ mapas: S.mapas, geral: S.mapaGeral, pos: MC.nodes.map((o) => [o.id, o.x, o.y]) });
  if (ehGeral()) S.mapas.concat([S.mapaGeral]).forEach((m) => mapaTirarNo(m, n)); else mapaTirarNo(MA(), n);
  mapaFecharMenu(); mapaSelecionar(null); mapaMontar(); mapaGravar(); mapaLegenda(); mapaAquecer(0.2);
  mapaAvisoDesfazer('“' + nome + '” saiu ' + (ehGeral() ? 'de todos os mapas' : 'do mapa') + '.', antes);
}
function mapaAvisoDesfazer(txt, antes) {
  MC.desfazer = antes; clearTimeout(MC.desfazerT);
  const el = MC.el; if (!el) return;
  let b = document.getElementById('mdesfaz'); if (!b) { el.insertAdjacentHTML('beforeend', '<div class="mdesfaz" id="mdesfaz" role="status"></div>'); b = document.getElementById('mdesfaz'); }
  b.innerHTML = '<span>' + esc(txt) + '</span><button class="btn" data-mp="desfazer">↶ Desfazer</button>'; b.hidden = false;
  MC.desfazerT = setTimeout(() => { MC.desfazer = null; const x = document.getElementById('mdesfaz'); if (x) x.hidden = true; }, 10000);
}
function mapaDesfazer() {
  if (!MC.desfazer) return;
  const o = JSON.parse(MC.desfazer); MC.desfazer = null; clearTimeout(MC.desfazerT);
  const agora = Date.now();
  S.mapas = normMapas(o.mapas); S.mapas.forEach((m) => { m.mt = agora; });
  S.mapaGeral = normMapa(o.geral); S.mapaGeral.mt = agora;
  const p = new Map(o.pos.map((q) => [q[0], q]));
  mapaMontar(); MC.nodes.forEach((n) => { const q = p.get(n.id); if (q) { n.x = q[1]; n.y = q[2]; } });
  mapaGravar(); mapaLegenda(); mapaPedir();
  const b = document.getElementById('mdesfaz'); if (b) b.hidden = true;
  const vz = MC.el && MC.el.querySelector('.mvazio'); if (vz && MC.nodes.length) vz.remove();
  toast('Voltou para o mapa');
}
// menu do botão direito numa bolinha
function mapaMenu(ev) {
  ev.preventDefault();
  const [px, py] = mapaMundo(ev), n = mapaNoEm(px, py); mapaFecharMenu(); if (!n) return;
  const r = MC.el.getBoundingClientRect();
  MC.menu = n.id;
  MC.el.insertAdjacentHTML('beforeend', '<div class="mctx" id="mctx" role="menu" style="left:' + Math.min(ev.clientX - r.left, r.width - 240) + 'px;top:' + Math.min(ev.clientY - r.top, r.height - 150) + 'px">' +
    '<div class="mctxt">' + esc(mapaRotulo(n.id)) + '</div>' +
    '<button role="menuitem" data-mx="abrir">Abrir</button><button role="menuitem" data-mx="ligar">🔗 Ligar a outra bolinha</button>' +
    '<button role="menuitem" class="perigo" data-mx="tirar">🗑 ' + (ehGeral() ? 'Tirar de todos os mapas' : 'Tirar do mapa') + ' <kbd>Delete</kbd></button></div>');
  const b = document.querySelector('#mctx [data-mx="abrir"]'); if (b) b.focus();
}
function mapaFecharMenu() { MC.menu = null; const m = document.getElementById('mctx'); if (m) m.remove(); }
function mapaMuda(e) {
  const t = e.target, u = MC.ui;
  if (t.dataset.mmot) u.mot[t.dataset.mmot] = t.checked;
  else if (t.dataset.mauto) { u.auto[t.dataset.mauto] = t.checked; mapaAquecer(0.3); }
  else if (t.id === 'mfpos') u.fPos = t.value;
  else if (t.id === 'mfmod') u.fMod = t.value;
  else if (t.id === 'mcorpor') { u.corPor = t.value; mapaLegenda(); }
  else if (t.id === 'mmapa') return mapaTrocar(t.value);
  else if (t.id === 'mdex') { if (MC.dlg) MC.dlg.ex = t.checked; return; }
  else return;
  salvarFiltroMapa(); if (MC.sel && !MC.tr) mapaPainel(); mapaPedir();
}
function mapaDigita(e) {
  if (e.target.id !== 'mbq') return;
  const r = document.getElementById('mres'), q = palavrasBuscaMapa(e.target.value);
  if (!q.length) { r.hidden = true; return; }
  const xs = L.filter((x) => { const s = semAcento(x.t + ' ' + x.c + ' ' + (x.prof || '')); return q.every((w) => s.indexOf(w) >= 0); }).slice(0, 12);
  r.innerHTML = xs.length ? xs.map((x) => '<button data-madd="' + esc(x.id) + '">' + esc(x.t) + (MV().aulas.indexOf(x.id) >= 0 ? ' <b class="ja">· já está no mapa</b>' : '') + '<small>' + esc(x.c) + '</small></button>').join('') : '<p class="note" style="margin:8px">Nenhuma aula com essas palavras.</p>';
  r.hidden = false;
}
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target && e.target.id === 'mdnome') { e.preventDefault(); const b = document.querySelector('[data-md="ok"]'); if (b) b.click(); } });
function palavrasBuscaMapa(s) { return semAcento(s).split(/\s+/).filter(Boolean); }
document.addEventListener('keydown', (e) => {
  if (tab !== 'mapa' || !MC.el || !document.getElementById('player').hidden || !document.getElementById('modal').hidden || MC.dlg || MC.modal) return;
  const escrevendo = e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable]');
  if (escrevendo) return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && (MC.menu || MC.sel)) { e.preventDefault(); return mapaTirar(MC.nmap.get(MC.menu || MC.sel)); }
  if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z') && MC.desfazer) { e.preventDefault(); return mapaDesfazer(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || tab !== 'mapa' || !MC.el) return;
  if (MC.menu) { mapaFecharMenu(); return; }
  if (!document.getElementById('player').hidden || !document.getElementById('modal').hidden) return;
  if (MC.dlg) { MC.dlg = null; mapaDesenharDlg(); return; }
  if (MC.modal) { MC.modal = null; mapaDesenharModal(); return; }
  const r = document.getElementById('mres'); if (r && !r.hidden) { r.hidden = true; return; }
  if (MC.ligar) return mapaCancelarLigar();
  const p = document.getElementById('mpainel');
  if (MC.sel && p && !p.contains(document.activeElement)) mapaSelecionar(null);
});
