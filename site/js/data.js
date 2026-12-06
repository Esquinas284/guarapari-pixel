// Carrega o estado da cidade (gerado diariamente pelo pipeline em data/cidade.json).
// Se "demo": true, gera moradores FICTÍCIOS só para pré-visualização.
import { PROFISSOES, BAIRROS } from './config.js';
import { rng, pick } from './util.js';

const VAZIA = {
  demo: false, dia: 0, populacao: 0, tesouro: 100, estacao: 'verao', agua_setiba: 100,
  fundados_iniciais: ['praia-do-morro'], prefeito: null, episodios: [], votacao: null, misterio: null,
  profissoes_em_falta: [], anuncios: [], moradores: [],
};

// A cópia publicada pode ficar atrasada em relação ao cartório.
let ultimaDataPublica = 0;
const stamp = d => Date.parse(d?.atualizado_em || '') || 0;
async function lerCidade(f, fresco) {
  const url = fresco ? f + '?v=' + Date.now() : f;
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 6000) : null;
  try {
    const r = await fetch(url, { cache: fresco ? 'no-store' : 'default', ...(ctrl ? { signal: ctrl.signal } : {}) });
    if (!r.ok) return null;
    const d = await r.json();
    if (!d || !Array.isArray(d.moradores) || d.moradores.some(m => !m || typeof m.u !== 'string') ||
        !Number.isFinite(d.populacao) || d.populacao < 0) return null;
    return d;
  } catch { return null; } finally { if (timer !== null) clearTimeout(timer); }
}

export async function loadCity(opts = {}) {
  let d;
  try {
    const alt = new URLSearchParams(location.search).get('dados');
    const publico = /\.vercel\.app$|\.github\.io$|^pixel\.esquinasbar\.com\.br$/i.test(location.hostname) && !alt;
    if (publico) {
      const remoto = 'https://raw.githubusercontent.com/Esquinas284/guarapari-pixel/cidade/site/data/cidade.json';
      const [atual, local] = await Promise.all([lerCidade(remoto, true), lerCidade('data/cidade.json', true)]);
      const melhor = [atual, local].filter(v => v && v.demo !== true)
        .sort((a, b) => stamp(b) - stamp(a))[0];
      if (!melhor || (opts.refresh && stamp(melhor) < ultimaDataPublica)) return opts.refresh ? null : { ...VAZIA };
      ultimaDataPublica = Math.max(ultimaDataPublica, stamp(melhor));
      d = { ...VAZIA, ...melhor };
    } else {
      const f = 'data/' + (alt && /^[a-z0-9-]+$/.test(alt) ? alt : 'cidade') + '.json';
      const local = await lerCidade(f, !!opts.refresh);
      if (!local) throw new Error('dados indisponíveis');
      d = { ...VAZIA, ...local };
    }
  } catch { if (opts.refresh) return null; d = { ...VAZIA }; }
  // ?vazia = pré-visualizar o Dia 1 (cidade com 0 moradores)
  if (new URLSearchParams(location.search).has('vazia')) d = { ...VAZIA, anuncios: ['Atenção, Guarapari Pixel! Tá aberta a mudança!'] };
  if (d.demo) gerarDemo(d);
  d.moradores.sort((a, b) => a.o - b.o);
  let ativos = 0;
  d.moradores.forEach((m, i) => {
    if (m.o == null) m.o = i;
    if (m.s !== 'ilha_rasa' && ++ativos <= 20) { m.fundador = ativos; if (!m.c) m.c = `Fundador(a) nº ${ativos} de Guarapari Pixel`; }
  });
  return d;
}

const NOMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabi', 'Heitor', 'Iara', 'João', 'Kelly', 'Lucas',
  'Mari', 'Nando', 'Otávio', 'Paula', 'Rafa', 'Sara', 'Tiago', 'Úrsula', 'Vini', 'Wesley', 'Yasmin', 'Zé',
  'Bia', 'Caio', 'Duda', 'Enzo', 'Flávia', 'Gui', 'Helena', 'Igor', 'Júlia', 'Léo', 'Malu', 'Nina', 'Pedro',
  'Quel', 'Rose', 'Samuel', 'Téo', 'Valéria', 'Wagner', 'Xande', 'Yuri', 'Zilda', 'Dona Cida', 'Seu Jorge'];
const PESOS_BAIRRO = { 'praia-do-morro': 22, centro: 12, muquicaba: 8, meaipe: 7, setiba: 6, 'santa-monica': 6,
  perocao: 4, 'enseada-azul': 4, itapebussu: 4, ipiranga: 4, 'bela-vista': 3, 'sao-gabriel': 3, coroado: 2,
  'village-do-sol': 2, outros: 9 };

function gerarDemo(d) {
  const r = rng(2026);
  const N = d.demo_moradores || 640;
  const bairros = Object.entries(PESOS_BAIRRO);
  const tot = bairros.reduce((s, [, w]) => s + w, 0);
  const pickBairro = () => { let k = r() * tot; for (const [id, w] of bairros) { if ((k -= w) <= 0) return id; } return 'outros'; };
  const profs = PROFISSOES.map(p => p.id);
  d.moradores = [];
  for (let i = 0; i < N; i++) {
    const n = pick(r, NOMES);
    const p = r() < 0.09 ? 'advogado' : pick(r, profs);
    const dia = Math.min(d.dia, 1 + Math.floor((r() ** 2.2) * d.dia));
    d.moradores.push({
      u: `demo.${n.toLowerCase().replace(/[^a-z]/g, '')}${i}`, n, p, b: pickBairro(), d: dia, o: i,
      s: i === 77 || i === 301 ? 'ilha_rasa' : 'ativo',
      ep: r() < 0.3 ? [Math.max(1, dia), Math.min(d.dia, dia + 1)] : [],
    });
  }
  d.moradores.sort((a, b) => a.d - b.d || a.o - b.o).forEach((m, i) => (m.o = i));
  const pref = d.moradores[3]; pref.c = 'Prefeito(a) interino(a)'; d.prefeito = pref.u;
  d.moradores[40].c = 'Detetive oficial';
  if (!BAIRROS.length) return;
}
