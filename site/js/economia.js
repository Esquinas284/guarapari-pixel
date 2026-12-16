import { ladoDoTrilho } from './trilhos.js';
import { scheduleSave } from './online.js';
import { cotacaoMercado } from './balanco.js';
// A vida em Guarapari Pixel: mochila, itens, horta (cresce no tempo real), mercado, pedidos dos moradores,
// amizade (corações), escavação de artefatos pro museu, cocos e cozinha. Tudo salvo no aparelho.
import { TS, PROF, LANDMARKS } from './config.js';
import { T, isRocky, SAND_W } from './world.js';
import { hash2, hashStr, rng, pick, pixelText } from './util.js';

const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); scheduleSave(); } catch {} },
};
export const hoje = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const L = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));

// ---------- catálogo ----------
export const ITENS = {
  peroa: { n: 'Peroá', e: '🐟', v: 18, t: 'peixe' }, pescada: { n: 'Pescada', e: '🐟', v: 25, t: 'peixe' }, robalo: { n: 'Robalo', e: '🐟', v: 45, t: 'peixe' },
  cherne: { n: 'Cherne (só nas ilhas)', e: '🐠', v: 140, t: 'peixe' },
  badejo: { n: 'Badejo', e: '🐠', v: 75, t: 'peixe' }, garoupa: { n: 'Garoupa', e: '🐠', v: 110, t: 'peixe' }, marlim: { n: 'Marlim azul', e: '🗡️', v: 450, t: 'peixe' },
  coco: { n: 'Coco verde', e: '🥥', v: 10, t: 'fruta' },
  s_milho: { n: 'Semente de milho', e: '🌱', v: 4, c: 10, t: 'semente', planta: 'milho' }, s_mandioca: { n: 'Muda de mandioca', e: '🌱', v: 8, c: 25, t: 'semente', planta: 'mandioca' },
  s_abobora: { n: 'Semente de abóbora', e: '🌱', v: 15, c: 50, t: 'semente', planta: 'abobora' }, s_maracuja: { n: 'Muda de maracujá', e: '🌱', v: 30, c: 110, t: 'semente', planta: 'maracuja' },
  milho: { n: 'Milho', e: '🌽', v: 20, t: 'colheita' }, mandioca: { n: 'Mandioca', e: '🥔', v: 45, t: 'colheita' }, abobora: { n: 'Abóbora', e: '🎃', v: 95, t: 'colheita' }, maracuja: { n: 'Maracujá', e: '🟡', v: 190, t: 'colheita' },
  ceramica: { n: 'Cerâmica tupiniquim', e: '🏺', v: 75, t: 'artefato' }, garrafa: { n: 'Garrafa com mensagem', e: '🍾', v: 45, t: 'artefato' },
  fossil: { n: 'Fóssil de concha', e: '🐚', v: 60, t: 'artefato' }, ancora: { n: 'Âncora antiga', e: '⚓', v: 95, t: 'artefato' },
  monazita: { n: 'Pedra de monazita', e: '💎', v: 130, t: 'artefato' }, ficha: { n: 'Ficha do cassino do Radium', e: '🎰', v: 180, t: 'artefato' },
  mapa: { n: 'Mapa do tesouro de 1677', e: '📜', v: 500, t: 'artefato' },
  moqueca: { n: 'Moqueca capixaba', e: '🍲', v: 150, t: 'prato' }, pastel: { n: 'Pastel de peixe', e: '🥟', v: 55, t: 'prato' },
  suco: { n: 'Suco de maracujá com coco', e: '🧃', v: 230, t: 'prato' }, canjica: { n: 'Canjica', e: '🥣', v: 90, t: 'prato' },
};
export const PLANTAS = { // minutos reais até colher
  milho: { n: 'Milho', min: 8, cor: '#FFD166' }, mandioca: { n: 'Mandioca', min: 30, cor: '#8A5A35' },
  abobora: { n: 'Abóbora', min: 90, cor: '#FF8C42' }, maracuja: { n: 'Maracujá', min: 240, cor: '#E8C35A' },
};
export const RECEITAS = {
  moqueca: { n: 'Moqueca capixaba', precisa: { peixe: 2, mandioca: 1 } },
  pastel: { n: 'Pastel de peixe', precisa: { peixe: 1, milho: 1 } },
  suco: { n: 'Suco de maracujá com coco', precisa: { maracuja: 1, coco: 1 } },
  canjica: { n: 'Canjica', precisa: { milho: 3, coco: 1 } },
};
export const UPGRADES = {
  vara: { n: 'Vara de carbono', e: '🎣', c: 800, d: 'Zona verde maior e mais chance de peixe raro' },
  regador: { n: 'Regador grande', e: '🚿', c: 500, d: 'Rega a horta inteira de uma vez' },
  pa: { n: 'Pá de aço', e: '⛏️', c: 400, d: 'Mais chance de artefato raro ao cavar' },
};
const ARTEFATOS = [['garrafa', 26], ['fossil', 22], ['ceramica', 18], ['ancora', 12], ['monazita', 10], ['ficha', 8], ['mapa', 4]];
const GOSTA = { mar: 'prato', panela: 'colheita', turismo: 'fruta', obra: 'prato', saude: 'fruta', saber: 'artefato', ordem: 'prato', noite: 'fruta', tech: 'artefato' };

// ---------- lugares (px do mapa) ----------
export function lugaresEco(world) {
  const orla = y => ({ x: (world.coast[y] - 1) * TS + 4, y: y * TS + 4 });
  return {
    horta: { x: 44 * TS, y: 42 * TS, w: 12 * TS, h: 5 * TS },
    lavoura: { x: 57 * TS + 4, y: 44 * TS + 6 },
    mercado: { x: ladoDoTrilho(world, 131, 18), y: 131 * TS + 4, nome: 'Mercado do Peixe' },
    quadro: { x: L.camara.x * TS - 8, y: (L.camara.y + L.camara.h) * TS + 2 },
    museu: { x: (L.radium.x + 3) * TS, y: (L.radium.y + L.radium.h) * TS + 4 },
    cozinha: { x: (L.panela.x + 2) * TS, y: (L.panela.y + L.panela.h) * TS + 4 },
  };
}
export function canteiros(lg) { // 12 canteiros 2x2 tiles
  const out = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) out.push({ id: j * 6 + i, x: lg.horta.x + 4 + i * 2 * TS, y: lg.horta.y + 4 + j * 2 * TS + j * 4 });
  return out;
}

export class Economia {
  constructor(world, ui) {
    this.ui = ui; this.setWorld(world);
    this.inv = ls.get('gp_inv', {}); this.horta = ls.get('gp_horta', {}); this.amizade = ls.get('gp_amizade', {});
    this.museu = new Set(ls.get('gp_museu', [])); this.upg = new Set(ls.get('gp_upg', []));
    this.diaK = hoje(); this.diario = ls.get('gp_diario', null);
    if (!this.diario || this.diario.d !== this.diaK) this.diario = { d: this.diaK, cavados: [], cocos: [], pedidos: [], conversas: [], presentes: [] };
    this.diario.lixo ||= [];
  }
  setWorld(world) { this.w = world; this.lg = lugaresEco(world); this.cant = canteiros(this.lg); this.spots = this.gerarSpots(); this.lixos = this.gerarLixo(); }
  salvar() { ls.set('gp_inv', this.inv); ls.set('gp_horta', this.horta); ls.set('gp_amizade', this.amizade); ls.set('gp_museu', [...this.museu]); ls.set('gp_upg', [...this.upg]); ls.set('gp_diario', this.diario); }

  atualizarDia(){const d=hoje();if(this.diaK===d)return;this.diaK=d;this.diario={d,cavados:[],cocos:[],pedidos:[],conversas:[],presentes:[],lixo:[]};this.spots=this.gerarSpots();this.lixos=this.gerarLixo();this.salvar();}
  cotarVenda(id,n){this.atualizarDia();const it=ITENS[id];if(!it||!Number.isInteger(n)||n<=0||it.t==='semente')return 0;return cotacaoMercado(this.diario.vendas?.[it.t]||0,it.v*n);}
  vender(id,n){const it=ITENS[id];if(!it||it.t==='semente'||!Number.isInteger(n)||n<=0||!this.tem(id,n))return null;const v=this.cotarVenda(id,n);this.tirar(id,n);const sales=this.diario.vendas||={};sales[it.t]=(sales[it.t]||0)+it.v*n;this.salvar();return v;}
  // ---------- mochila ----------
  tem(id,n=1){return Object.hasOwn(ITENS,id)&&Number.isSafeInteger(n)&&n>0&&(this.inv[id]||0)>=n;}
  add(id,n=1){if(!Object.hasOwn(ITENS,id)||!Number.isSafeInteger(n)||n<=0)return false;this.inv[id]=(this.inv[id]||0)+n; this.salvar(); this.ui.hud?.(); }
  tirar(id, n = 1) { if (!this.tem(id, n)) return false; this.inv[id] -= n; if (!this.inv[id]) delete this.inv[id]; this.salvar(); return true; }
  lista(tipo) { return Object.entries(this.inv).filter(([id, n]) => Number.isSafeInteger(n)&&n>0&&Object.hasOwn(ITENS,id)&&(!tipo||ITENS[id].t===tipo)).map(([id, n]) => ({ id, ...ITENS[id], qtd: n })); }
  contaTipo(t) { return this.lista(t).reduce((a, b) => a + b.qtd, 0); }
  tirarTipo(t,n){ // operação não consome nada se a quantidade não estiver disponível
    if(!Number.isSafeInteger(n)||n<=0||this.contaTipo(t)<n)return false;
    const l = this.lista(t).sort((a, b) => a.v - b.v); let falta = n;
    for (const it of l) { const k = Math.min(falta, it.qtd); this.tirar(it.id, k); falta -= k; if (!falta) break; }
    return falta === 0;
  }
  temReceita(r) { if(!Object.hasOwn(RECEITAS,r))return false;return Object.entries(RECEITAS[r].precisa).every(([k, n]) => (ITENS[k] ? this.tem(k, n) : this.contaTipo(k) >= n)); }
  cozinhar(r) {
    if (!this.temReceita(r)) return false;
    for (const [k, n] of Object.entries(RECEITAS[r].precisa)) ITENS[k] ? this.tirar(k, n) : this.tirarTipo(k, n);
    this.add(r); return true;
  }

  // ---------- horta ----------
  estado(c, agora = Date.now()) {
    const h = this.horta[c.id]; if (!h) return { fase: 'vazio' };
    const P = PLANTAS[h.p];if(!P)return {fase:'vazio'};const tot = P.min * 60e3 * (h.regado ? 0.6 : 1), k = Math.max(0,Math.min(1,(agora-h.em)/tot));
    return { fase: k >= 1 ? 'pronto' : 'crescendo', k, p: h.p, regado: !!h.regado, falta: Math.max(0, tot - (agora - h.em)) };
  }
  plantar(c, semente) { const it = ITENS[semente]; if (this.horta[c.id] || !it?.planta || !this.tirar(semente)) return false; this.horta[c.id] = { p: it.planta, em: Date.now(), regado: false }; this.salvar(); return true; }
  regar(c) { const h = this.horta[c.id]; if (!h || h.regado) return false; h.regado = true; this.salvar(); return true; }
  regarTudo() { let n = 0; for (const c of this.cant) if (this.regar(c)) n++; return n; }
  colher(c) { const e = this.estado(c); if (e.fase !== 'pronto') return null; delete this.horta[c.id]; const n = e.regado ? 2 : 1; this.add(e.p, n); return { id: e.p, n }; }

  // ---------- amizade ----------
  pontos(u) { return this.amizade[u]?.p || 0; }
  coracoes(u) { return Math.min(10, Math.floor(this.pontos(u) / 25)); }
  somar(u, n) { const a = this.amizade[u] ||= { p: 0 }, antes = this.coracoes(u); a.p = Math.min(250, a.p + n); this.salvar(); return this.coracoes(u) > antes; }
  conversouHoje(u) { this.atualizarDia();if (this.diario.conversas.includes(u)) return false; this.diario.conversas.push(u); return this.somar(u, 10); }
  presentear(m, id) {
    if (this.diario.presentes.includes(m.u) || !this.tirar(id)) return null;
    this.diario.presentes.push(m.u);
    const gosta = GOSTA[PROF[m.p]?.setor] === ITENS[id].t, sub = this.somar(m.u, gosta ? 45 : 20);
    return { gosta, subiu: sub };
  }

  // ---------- pedidos do dia (moradores de verdade) ----------
  pedidos(moradores) {
    this.atualizarDia();const r = rng(hashStr('pedidos' + this.diaK)), ativos = moradores.filter(m => m.s === 'ativo');
    const tipos = [['peixe', 2], ['coco', 3], ['milho', 2], ['artefato', 1], ['mandioca', 1], ['prato', 1], ['peixe', 3], ['abobora', 1]];
    const out = [];
    for (let i = 0; i < 4 && ativos.length; i++) {
      const m = ativos[Math.floor(r() * ativos.length)], [k, n] = tipos[Math.floor(r() * tipos.length)];
      const valor = (ITENS[k]?.v || { peixe: 25, artefato: 70, prato: 100 }[k] || 50) * n;
      out.push({ id: i,d:this.diaK, m, k, n, moedas: Math.round(valor * 1.25 + 15), xp: 20 + Math.round(valor / 15), feito: this.diario.pedidos.includes(i) });
    }
    return out;
  }
  temPedido(p) { return ITENS[p.k] ? this.tem(p.k, p.n) : this.contaTipo(p.k) >= p.n; }
  entregar(p) { this.atualizarDia();if (!p||p.d!==this.diaK||p.feito || this.diario.pedidos.includes(p.id) || !this.temPedido(p)) return false; ITENS[p.k] ? this.tirar(p.k, p.n) : this.tirarTipo(p.k, p.n); this.diario.pedidos.push(p.id); this.somar(p.m.u, 40); this.salvar(); return true; }

  // ---------- lixo nas praias (novo todo dia): recolher dá moedas ----------
  gerarLixo() {
    const r = rng(hashStr('lixo' + hoje())), rows = [], out = [];
    for (let y = 3; y < 236; y++) if (this.w.sandW[y] > 0 && !isRocky(y)) rows.push(y);
    for (let i = 0; i < 26; i++) { const y = rows[Math.floor(r() * rows.length)]; out.push({ id: i, x: (this.w.coast[y] + 0.3 + r() * (SAND_W - 0.6)) * TS, y: y * TS + 1 + r() * 6, k: Math.floor(r() * 4) }); }
    return out;
  }
  recolher(px, py) {
    for (const l of this.lixos) { if (this.diario.lixo.includes(l.id) || Math.abs(l.x - px) > 6 || Math.abs(l.y - py) > 6) continue; this.diario.lixo.push(l.id); this.salvar(); return l; }
    return null;
  }

  // ---------- escavação (pontos novos todo dia) ----------
  gerarSpots() {
    const r = rng(hashStr('cavar' + hoje())), out = [];
    let tries = 0;
    while (out.length < 14 && tries++ < 4000) {
      const x = 3 + Math.floor(r() * 85), y = 3 + Math.floor(r() * 232), v = this.w.get(x, y);
      if (!(v === T.GRASS || v === T.SAND || v === T.RESTINGA || v === T.HILL) || this.w.lotMap[y * 96 + x] >= 0 || this.w.owner[y * 96 + x]) continue;
      out.push({ id: out.length, x: x * TS + 4, y: y * TS + 4 });
    }
    return out;
  }
  cavar(s) {
    if (this.diario.cavados.includes(s.id)) return null;
    this.diario.cavados.push(s.id);
    const r = Math.random();
    if (r < 0.3) { this.salvar(); return { nada: true }; }
    const pesos = ARTEFATOS.map(([id, p], i) => [id, this.upg.has('pa') && i >= 3 ? p * 1.8 : p]), tot = pesos.reduce((a, b) => a + b[1], 0);
    let x = Math.random() * tot, id = pesos[0][0]; for (const [k, p] of pesos) { if ((x -= p) < 0) { id = k; break; } }
    this.add(id); return { id };
  }
  doar(id) { if (this.museu.has(id) || !this.tirar(id)) return false; this.museu.add(id); this.salvar(); return true; }

  // ---------- cocos ----------
  sacudir(palma) { const k = palma.x + ',' + palma.y; if (this.diario.cocos.includes(k)) return 0; this.diario.cocos.push(k); const n = Math.random() < 0.3 ? 2 : 1; this.add('coco', n); return n; }

  // ---------- desenho no mapa ----------
  draw(P, ctx, t, view) {
    const vis = (x, y, m = 40) => x > view.x - m && x < view.x + view.w + m && y > view.y - m && y < view.y + view.h + m;
    const { horta, lavoura, mercado, quadro, museu, cozinha } = this.lg;
    if (vis(horta.x + 48, horta.y + 20, 80)) {
      P(horta.x - 2, horta.y - 2, horta.w + 4, horta.h + 4, '#7A5230'); // cerca
      for (let x = horta.x - 2; x <= horta.x + horta.w + 2; x += 4) { P(x, horta.y - 4, 1, 3, '#A0703F'); P(x, horta.y + horta.h + 1, 1, 3, '#A0703F'); }
      P(horta.x, horta.y, horta.w, horta.h, '#8DBF5A');
      for (const c of this.cant) {
        const e = this.estado(c);
        P(c.x, c.y, 14, 12, e.regado ? '#4A2E1A' : '#6B4423'); for (let k = 0; k < 3; k++) P(c.x + 1, c.y + 2 + k * 4, 12, 1, e.regado ? '#3A2414' : '#5A3A22');
        if (e.fase !== 'vazio') desenharPlanta(P, c.x + 7, c.y + 10, e.p, e.fase === 'pronto' ? 1 : e.k, t);
        if (e.fase === 'pronto' && Math.sin(t * 5 + c.id) > 0.3) P(c.x + 12, c.y - 2, 1, 1, '#FFFFFF');
      }
      P(horta.x + 2, horta.y - 11, 72, 8, '#F2E2C4'); P(horta.x + 2, horta.y - 4, 72, 1, '#B89B82'); pixelText(ctx, 'HORTA COMUNITARIA', horta.x + 4, horta.y - 10, '#2F6B1F');
    }
    if (vis(lavoura.x, lavoura.y)) barraca(P, ctx, lavoura.x, lavoura.y, '#27AE60', 'LAVOURA', t, () => { P(lavoura.x - 4, lavoura.y - 2, 3, 3, '#FFD166'); P(lavoura.x + 1, lavoura.y - 2, 3, 3, '#FF8C42'); });
    if (vis(mercado.x, mercado.y)) barraca(P, ctx, mercado.x, mercado.y, '#2E86C1', 'PEIXE', t, () => { P(mercado.x - 5, mercado.y - 2, 4, 2, '#9AA3AD'); P(mercado.x + 1, mercado.y - 2, 4, 2, '#6E8BA3'); });
    if (vis(quadro.x, quadro.y)) { P(quadro.x - 1, quadro.y - 12, 1, 12, '#5A3A22'); P(quadro.x + 12, quadro.y - 12, 1, 12, '#5A3A22'); P(quadro.x - 2, quadro.y - 14, 16, 9, '#8A5A35'); P(quadro.x - 1, quadro.y - 13, 14, 7, '#E8D9B5');
      for (let i = 0; i < 4; i++) P(quadro.x + i * 3.5, quadro.y - 12 + (i % 2), 3, 4, i === 0 ? '#FFFFFF' : '#FFE8A0'); if (Math.sin(t * 3) > 0) P(quadro.x + 6, quadro.y - 16, 1, 1, '#FFD166'); }
    if (vis(museu.x, museu.y)) { P(museu.x - 8, museu.y - 4, 16, 3, '#8E3B46'); pixelText(ctx, 'MUSEU', museu.x - 7, museu.y - 4, '#FFD166'); }
    if (vis(cozinha.x, cozinha.y)) { P(cozinha.x - 6, cozinha.y - 3, 12, 3, '#B5651D'); P(cozinha.x - 2, cozinha.y - 6, 4, 3, '#F2F2F2'); }
    // lixo na areia
    for (const l of this.lixos) {
      if (this.diario.lixo.includes(l.id) || !vis(l.x, l.y, 10)) continue;
      if (l.k === 0) { P(l.x, l.y, 1, 3, '#8ECAE6'); P(l.x, l.y - 1, 1, 1, '#2E86C1'); }            // garrafa pet
      else if (l.k === 1) { P(l.x, l.y, 2, 2, '#C0392B'); P(l.x, l.y, 2, 1, '#E8E8E8'); }            // latinha
      else if (l.k === 2) { P(l.x - 1, l.y, 3, 2, 'rgba(240,240,240,.85)'); P(l.x, l.y - 1, 1, 1, 'rgba(240,240,240,.85)'); } // sacolinha
      else { P(l.x, l.y, 2, 1, '#F2F2F2'); P(l.x + 2, l.y, 1, 1, '#FF8C42'); }                       // bituca
    }
    // pontos de escavação (brilham)
    for (const s of this.spots) {
      if (this.diario.cavados.includes(s.id) || !vis(s.x, s.y, 10)) continue;
      P(s.x - 2, s.y, 5, 2, '#7A5230'); P(s.x - 1, s.y - 1, 3, 1, '#8A6240'); P(s.x - 2, s.y - 1, 1, 1, '#5A3A22'); P(s.x + 2, s.y + 1, 1, 1, '#5A3A22');
      if (Math.sin(t * 4 + s.id) > 0.6) { P(s.x, s.y - 4, 1, 2, '#FFFFFF'); P(s.x - 1, s.y - 3, 3, 0.5, '#FFE8A0'); }
    }
    // coqueiros com coco (ainda não sacudidos hoje)
    for (const pa of this.w.palms) {
      const px = pa.x * TS + 1, py = pa.y * TS; if (!vis(px, py, 10) || this.diario.cocos.includes(px + ',' + py)) continue;
      P(px + 4, py - 6, 1, 1, '#3E8424'); P(px + 3, py - 6, 1, 1, '#5A8A2A');
    }
  }
}

function desenharPlanta(P, x, y, p, k, t) {
  const sway = Math.round(Math.sin(t * 1.5 + x) * 0.6);
  if (k < 0.25) { P(x - 1, y - 2, 1, 2, '#3E8424'); P(x, y - 3, 1, 1, '#5AA832'); return; }
  if (k < 0.6) { P(x, y - 5, 1, 5, '#3E8424'); P(x - 2 + sway, y - 4, 2, 1, '#5AA832'); P(x + 1 + sway, y - 3, 2, 1, '#5AA832'); return; }
  const c = PLANTAS[p].cor, maduro = k >= 1;
  if (p === 'milho') { P(x, y - 9, 1, 9, '#3E8424'); P(x - 2 + sway, y - 6, 2, 1, '#5AA832'); P(x + 1 + sway, y - 4, 2, 1, '#5AA832'); if (maduro) { P(x + 1, y - 8, 2, 3, c); P(x + 1, y - 9, 2, 1, '#E8D9B5'); } }
  else if (p === 'mandioca') { P(x, y - 8, 1, 8, '#6B8E23'); for (const [dx, dy] of [[-3, -8], [1, -9], [-2, -5], [1, -6]]) P(x + dx + sway, y + dy, 3, 1, '#3E8424'); if (maduro) P(x - 2, y - 1, 5, 1, c); }
  else if (p === 'abobora') { P(x - 4, y - 3, 9, 1, '#3E8424'); P(x - 3 + sway, y - 5, 2, 2, '#5AA832'); P(x + 2, y - 5, 2, 2, '#5AA832'); if (maduro) { P(x - 2, y - 4, 5, 4, c); P(x - 2, y - 4, 5, 1, '#FFB070'); P(x, y - 5, 1, 1, '#3E8424'); } }
  else { P(x - 3, y - 10, 1, 10, '#8A5A35'); P(x + 3, y - 10, 1, 10, '#8A5A35'); P(x - 3, y - 10, 7, 1, '#8A5A35'); P(x - 3, y - 9, 7, 3, '#3E8424'); if (maduro) { P(x - 2, y - 6, 2, 2, c); P(x + 1, y - 7, 2, 2, c); } }
}
function barraca(P, ctx, x, y, cor, txt, t, merc) {
  P(x - 9, y + 3, 19, 1, 'rgba(0,0,0,.2)');
  P(x - 8, y - 2, 17, 5, '#B5651D'); P(x - 8, y - 2, 17, 1, '#C8803A');
  P(x - 8, y - 11, 1, 9, '#5A3A22'); P(x + 8, y - 11, 1, 9, '#5A3A22');
  for (let i = 0; i < 9; i++) P(x - 9 + i * 2, y - 13, 2, 3, i % 2 ? '#FFFFFF' : cor);
  P(x - 9, y - 10, 19, 1, 'rgba(0,0,0,.2)');
  merc();
  P(x - 7, y - 17, 15, 5, '#F2E2C4'); pixelText(ctx, txt, x - 6, y - 17, '#0B2545');
}
