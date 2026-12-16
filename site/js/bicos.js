import { scheduleSave } from './online.js';
// Bicos: mini missões que os moradores pedem na conversa (até 3 ao mesmo tempo, salvas no aparelho).
// Tipos: entregar recado a outro morador, trazer um item, tirar foto num lugar, visitar um lugar, achar o cachorro.
import { TS, LANDMARKS, AREAS_INFO, BAIRRO } from './config.js';
import { ITENS } from './economia.js';

const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); scheduleSave(); } catch {} } };
const LUG = Object.fromEntries([...LANDMARKS, ...AREAS_INFO].map(l => [l.id, l]));
const FOTOS = ['marlim', 'radium', 'igreja', 'mirante-morro', 'pier', 'areia-preta', 'castanheiras', 'panela', 'fundadores'];
const ITENS_PEDIDO = ['coco', 'peroa', 'milho', 'pescada', 'mandioca', 'garrafa'];
const FALAS = {
  entrega: ['Faz um favor? Leva esse recado pro @{t}. É importante!', 'Tô sem tempo… entrega esse bilhete pro @{t}? Te pago!'],
  busca: ['Tô com uma vontade de {item}… consegue um pra mim?', 'Preciso de {item} pra hoje. Me arruma um?'],
  foto: ['Nunca fui no {lugar}! Tira uma foto lá e me mostra?', 'Me manda uma foto do {lugar}? Quero postar!'],
  visita: ['Dá uma passada no {lugar} e me conta como tá?', 'Ouvi dizer que tem novidade no {lugar}. Vai lá ver pra mim?'],
  cachorro: ['Meu cachorro {dog} fugiu! Acho que levaram ele pro Pet Shop… me ajuda a achar?', 'Socorro, o {dog} sumiu! Vê se ele foi parar no Pet Shop?'],
};
const pick = a => a[Math.floor(Math.random() * a.length)];

export class Bicos {
  constructor() { this.lista = ls.get('gp_bicos', []); this.feitos = ls.get('gp_bicos_n', 0); }
  salvar() { ls.set('gp_bicos', this.lista); ls.set('gp_bicos_n', this.feitos); }
  ativo(u) { return this.lista.find(b => b.g === u); }
  // chamado na conversa: talvez o morador peça um bico
  oferecer(m, moradores, dogs, pet) {
    if (this.lista.length >= 3 || this.ativo(m.u) || Math.random() > 0.45) return null;
    const outros = moradores.filter(x => x.s === 'ativo' && x.u !== m.u);
    const tipos = ['entrega', 'busca', 'foto', 'visita', 'cachorro'].filter(t => t !== 'cachorro' || dogs.some(d => d.id !== pet?.id));
    const tipo = pick(tipos), b = { id: Date.now().toString(36), tipo, g: m.u, gn: m.n, etapa: 0, em: Date.now() };
    if (tipo === 'entrega') { const t = pick(outros); b.t = t.u; b.tn = t.n; }
    if (tipo === 'busca') b.item = pick(ITENS_PEDIDO);
    if (tipo === 'foto' || tipo === 'visita') b.lugar = pick(FOTOS.filter(id => LUG[id]));
    if (tipo === 'cachorro') { const d = pick(dogs.filter(d => d.id !== pet?.id)); b.dog = d.id; b.dogn = d.nome; }
    b.moedas = { entrega: 45, busca: 55, foto: 65, visita: 50, cachorro: 80 }[tipo] + Math.floor(Math.random() * 16);
    b.xp = 30 + Math.floor(Math.random() * 25);
    this.lista.push(b); this.salvar();
    return pick(FALAS[tipo]).replace('{t}', b.t || '').replace('{item}', ITENS[b.item]?.n.toLowerCase() || '').replace('{lugar}', LUG[b.lugar]?.nome || '').replace('{dog}', b.dogn || '');
  }
  texto(b) {
    if (b.tipo === 'entrega') return `Levar o recado do @${b.g} pro @${b.t}`;
    if (b.tipo === 'busca') return b.etapa ? `Entregar ${ITENS[b.item].e} pro @${b.g}` : `Trazer 1× ${ITENS[b.item].e} ${ITENS[b.item].n} pro @${b.g}`;
    if (b.tipo === 'foto') return b.etapa ? `Mostrar a foto pro @${b.g}` : `Tirar foto no ${LUG[b.lugar].nome} 📸`;
    if (b.tipo === 'visita') return b.etapa ? `Contar pro @${b.g} como tá o lugar` : `Visitar o ${LUG[b.lugar].nome}`;
    if (b.tipo === 'cachorro') return b.etapa ? `Avisar o @${b.g} que o ${b.dogn} tá bem` : `Achar o ${b.dogn} no Pet Shop 🐶`;
  }
  // pra onde a seta aponta (px do mapa), usando as posições atuais
  alvo(b, cur, byU, dogPos) {
    const pessoa = u => { const m = byU.get(u), st = m && cur.get(m); return st ? { x: st.x, y: st.y, dormindo: st.hidden } : m?.home ? { x: m.home.x * TS + 8, y: m.home.y * TS + 15 } : null; };
    if (b.tipo === 'entrega') return pessoa(b.t);
    if (b.etapa || b.tipo === 'busca') return pessoa(b.g);
    if (b.tipo === 'cachorro') return dogPos(b.dog);
    const l = LUG[b.lugar]; return { x: (l.x + l.w / 2) * TS, y: (l.y + l.h / 2) * TS };
  }
  // eventos do jogo avançam as etapas
  evento(ev, extra) {
    let mudou = false;
    for (const b of this.lista) {
      if (b.etapa) continue;
      if (b.tipo === 'foto' && ev === 'foto' && extra === b.lugar) { b.etapa = 1; mudou = true; }
      if (b.tipo === 'visita' && ev === 'visita' && extra === b.lugar) { b.etapa = 1; mudou = true; }
      if (b.tipo === 'cachorro' && ev === 'dog' && extra === b.dog) { b.etapa = 1; mudou = true; }
    }
    if (mudou) this.salvar(); return mudou;
  }
  // conversa com alguém: completa o que der
  conversar(m, eco) {
    const prontos = [];
    for (const b of [...this.lista]) {
      const ok = (b.tipo === 'entrega' && b.t === m.u)
        || (b.g === m.u && b.tipo === 'busca' && eco.tem(b.item))
        || (b.g === m.u && b.etapa && b.tipo !== 'entrega');
      if (!ok) continue;
      if (b.tipo === 'busca') eco.tirar(b.item);
      this.lista = this.lista.filter(x => x !== b); this.feitos++; prontos.push(b);
    }
    if (prontos.length) this.salvar();
    return prontos;
  }
  desistir(id) { this.lista = this.lista.filter(b => b.id !== id); this.salvar(); }
}
export const LUGARES_BICO = LUG;
