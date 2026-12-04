import { arrobaFundador } from './fundador.js';
import { scheduleSave } from './online.js';
import { DIA, premioAtividade } from './balanco.js';
// Progressão do jogador: XP e nível, moedas, prêmio diário (sequência de dias), loja de visuais e envio pro ranking.
// Tudo salvo no aparelho; o ranking (quando o servidor estiver no ar) recebe só os números e o apelido.
import { SITE } from './config.js';
import { multEvento } from './eventos.js';
import { request } from './online.js';
// ?api=http://127.0.0.1:5190 só para testar localmente (nunca outro endereço)
const _q = new URLSearchParams(location.search).get('api');
const API = _q && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(_q) ? _q : SITE.api;

const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); scheduleSave(); } catch {} },
};
const hoje = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const ontem = () => new Date(Date.now() - 27 * 3600e3).toISOString().slice(0, 10);

// XP para chegar no nível n: 60·n·(n−1)/2 (cada nível pede 60 a mais que o anterior)
export const xpDoNivel = n => 30 * n * (n - 1);
export const nivelDe = xp => Math.floor((1 + Math.sqrt(1 + xp / 7.5)) / 2);
export const TITULOS = ['Turista', 'Visitante', 'Morador', 'Vizinho', 'Figura da orla', 'Conhecido no bairro', 'Rei da praia', 'Lenda local', 'Patrimônio de Guarapari', 'Prefeito honorário'];
export const titulo = n => TITULOS[Math.min(TITULOS.length - 1, Math.floor((n - 1) / 3))];

// preço em moedas dos visuais especiais (o resto é de graça)
export const LOJA = {
  segura: { guitarra: 400, microfone: 300, camera: 250, filhote: 600, dinheiro: 1000, espeto: 120 },
  calcado: { bota: 150 },
  rosto: { pintura: 80 },
  fantasia: { aranha: 1200, pirata: 900, sereia: 1500, vampiro: 900, batman: 1200, tartaruga: 1000, astronauta: 1500, mulhermaravilha: 1200, prefeito: 600, policial: 400, bombeiro: 400, chef: 300, medico: 300, salvavidas: 300, pescador: 200, obra: 200, gari: 150 },
  hair: { '#E63946': 150, '#F7B2AD': 150, '#2E86C1': 150, '#8E6CCF': 150 },
  hatT: { gorro: 100, flor: 80, tiara: 80, cowboy: 300, viseira: 120, bandana: 150, coroa: 2500 },
  acc: { prancha: 300, colar: 120, mochila: 150, relogio: 200, brinco: 120, cachecol: 150, asas: 1800, boia: 250 },
  oculos: { escuros: 100, redondo: 120, coracao: 150, mergulho: 200 },
  estampa: { florida: 120, brasil: 150, coracao: 120, raio: 120, xadrez: 100 },
};
// itens novos à venda (somam aos de cima)
const NOVOS = {
  hs: { undercut: 150, mariachiquinha: 120 }, barba: { cheia: 100 }, rosto: { brilho: 80, pinta: 40 },
  estampa: { tiedye: 150, oncinha: 150, time: 200, havaiana: 120, marinheiro: 100 }, calcado: { patins: 500, sandalia: 80 },
  hatT: { boina: 150, praia: 120, flores: 180, fone: 250, gatinho: 220 }, oculos: { estrela: 180, aviador: 250 },
  acc: { colarconchas: 150, capa: 900, pochete: 120, violao: 600 }, segura: { raquete: 150, pipa: 200, vara: 250, buque: 200, trofeu: 3000, picole: 60 },
  fantasia: { surfista: 500, capoeira: 600, rei: 4000, mergulhador: 900, palhaco: 700, robo: 2500 },
};
for (const [k, v] of Object.entries(NOVOS)) LOJA[k] = { ...(LOJA[k] || {}), ...v };
// nível mínimo pra liberar a compra (dá pra provar antes)
export const NIVEL_MIN = {
  segura: { trofeu: 15, dinheiro: 5, guitarra: 4 }, fantasia: { rei: 20, robo: 12, mergulhador: 8, capoeira: 6, astronauta: 10, sereia: 9, aranha: 7, batman: 7 },
  acc: { capa: 10, violao: 5, asas: 14 }, calcado: { patins: 7 }, hatT: { coroa: 18, fone: 4, cowboy: 3 }, oculos: { aviador: 6 }, estampa: { time: 3 },
};
export const PREMIO_DIA = [15]; // bônus fixo, sem escalada ou perda por ausência

export class Progresso {
  constructor(ui) {
    this.ui = ui;
    const number=(x)=>Number.isFinite(Number(x))?Math.max(0,Math.floor(Number(x))):0;this.xp=number(ls.get('gp_xp',0));this.moedas=number(ls.get('gp_moedas',0));
    const bought=ls.get('gp_comprados',[]);this.comprados=new Set(Array.isArray(bought)?bought.filter(x=>typeof x==='string'):[]);
    const streak=ls.get('gp_streak',{});this.streak={d:typeof streak?.d==='string'?streak.d:null,n:Number.isFinite(Number(streak?.n))?Math.max(0,Math.floor(Number(streak.n))):0};
    this.id = ls.get('gp_id', null); if (!this.id) { this.id = 'p' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); ls.set('gp_id', this.id); }
    this.apelido = ls.get('gp_apelido', null);
    this.ultimoEnvio = 0;
  }
  get nivel(){return this.fundador?Math.max(100,nivelDe(this.xp)):nivelDe(this.xp);}
  faixa() { const n = nivelDe(this.xp), a = xpDoNivel(n), b = xpDoNivel(n + 1); return { n, de: this.xp - a, ate: b - a, titulo: titulo(n) }; }
  salvar() { ls.set('gp_xp', this.xp); ls.set('gp_moedas', this.moedas); ls.set('gp_comprados', [...this.comprados]); }

  ganhar(xp, moedas = 0, motivo = '') {
    xp=Number.isFinite(Number(xp))?Math.max(0,Math.floor(Number(xp))):0;moedas=Number.isFinite(Number(moedas))?Math.max(0,Math.floor(Number(moedas))):0;
    const antes = nivelDe(this.xp);
    this.xp += Math.round(xp); this.moedas += Math.round(moedas); this.salvar();
    if (motivo && (xp || moedas)) this.ui.ganho(`${motivo} · +${Math.round(xp)} XP${moedas ? ` · +${Math.round(moedas)} 🪙` : ''}`);
    const depois = nivelDe(this.xp);
    if (depois > antes) { const bonus = Math.min(60,15 + depois * 2); this.moedas += bonus; this.salvar(); this.ui.subiu(depois, titulo(depois), bonus); }
    this.ui.hud(); this.enviar();
  }

  // Retorno decrescente por atividade repetida; recordes e objetivos continuam disponíveis.
  repeticoes(){const d=DIA();if(this._repeticoes?.d!==d){const s=ls.get('gp_repeticoes',{});this._repeticoes=s?.d===d&&s.counts&&typeof s.counts==='object'&&!Array.isArray(s.counts)?s:{d,counts:{}};}return this._repeticoes;}
  ganharRepetivel(tipo,xp,moedas,motivo){const r=this.repeticoes(),n=r.counts[tipo]||0,p=premioAtividade(n,xp,moedas),m=multEvento(tipo);r.counts[tipo]=n+1;ls.set('gp_repeticoes',r);if(m>1){p.xp*=m;p.coins*=m;motivo+=' · 🎉 evento 2x';}this.ganhar(p.xp,p.coins,motivo);return p.coins;}
  // Bônus de entrada modesto e fixo, sem prêmio crescente por sequência.
  premioDiario() {
    const d = hoje();
    if (this.streak.d === d) return null;
    const n = this.streak.d === ontem() ? this.streak.n + 1 : 1;
    this.streak = { d, n }; ls.set('gp_streak', this.streak);
    const v = PREMIO_DIA[Math.min(PREMIO_DIA.length - 1, n - 1)];
    this.moedas += v; this.xp += 5; this.salvar(); this.enviar();
    return { dia: n, moedas: v };
  }

  // loja
  nivelMin(k, v) { if(this.fundador)return 0;return this.comprados.has(k + ':' + v) ? 0 : NIVEL_MIN[k]?.[v] || 0; }
  preco(k, v, gratis) { if(this.fundador)return 0;const p = LOJA[k]?.[v]; if (!p || gratis) return 0; return this.comprados.has(k + ':' + v) ? 0 : Math.round(p * 1.6); }
  comprar(k, v) {
    if (this.nivelMin(k, v) > this.nivel) return false;
    const p = this.preco(k,v); if (!p || this.comprados.has(k + ':' + v)) return true;
    if (this.moedas < p) return false;
    this.moedas -= p; this.comprados.add(k + ':' + v); this.salvar(); this.ui.hud(); this.enviar(); return true;
  }

  // ---------- ranking ----------
  stats(extra) { return { id: this.id, nome: this.apelido || extra.nome || 'Visitante', u: extra.u || null, xp: this.xp, nivel: this.nivel, ...extra.n }; }
  async enviar(forcar = false) {
    if (!API || !this.extra) return;
    const agora = Date.now(); if (!forcar && agora - this.ultimoEnvio < 20000) { clearTimeout(this.tEnv); this.tEnv = setTimeout(() => this.enviar(true), 20500 - (agora - this.ultimoEnvio)); return; }
    const extra=this.extra();if(!extra||arrobaFundador(extra.u))return;this.ultimoEnvio=agora;
    try { await request('/api/placar', { method: 'POST', body: JSON.stringify(this.stats(extra)) }); } catch {}
  }
  async ranking(cat = 'xp') {
    if (!API) return null;
    try {
      return await request(`/api/ranking?cat=${encodeURIComponent(cat)}`, { cache: 'no-store' });
    } catch { return null; }
  }
}
