import { AIR_STATIONS } from './aviacao.js';
import { SPECIALTIES, specialtyBonus } from './mare58.js';
// Carreira (profissões do jogador, turnos e salário) e Quests (aceitar, cumprir, entregar, títulos) de Guarapari Pixel.
// Tudo fica no aparelho (e na conta online, que salva as chaves gp_*).
import { TS, LANDMARKS, BAIRRO, PROF, QUARTEL, QUARTEL_PORTA } from './config.js';
import { brigadaState } from './brigada.js';
import { hashStr } from './util.js';
import { scheduleSave } from './online.js';
import { PISTAS } from './tesouro.js';
import { objectRecord,nonnegative,validList } from './qualidade.js';
import {cleanShiftLog,addShiftLog} from './plantao53.js';

const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); scheduleSave(); } catch {} },
};
const hoje = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const L = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));
const frente = id => { const l = L[id]; return l ? { x: (l.x + l.w / 2) * TS, y: (l.y + l.h) * TS + 4 } : null; };

// ================= PROFISSÕES DO JOGADOR =================
// jogo: qual jogo de trabalho; onde(ctx): lugar do turno; setor: profissões dos moradores que caem nela
export const TRABALHOS = {
  aviador:{ nome:'Aviação', emoji:'✈️', jogo:'aviacao', salario:55, lugar:AIR_STATIONS.solo.nome, onde:()=>AIR_STATIONS.solo },
  medico: { nome: 'Médico(a)', emoji: '🩺', jogo: 'consulta', salario: 70, lugar: 'Posto de Saúde', onde: () => frente('posto-saude'), setores: ['saude'] },
  policial: { nome: 'Policial', emoji: '👮', jogo: 'suspeito', salario: 60, lugar: 'QG da Polícia (ao lado da Câmara)', onde: c => c.qg?.() || c.orla(120), setores: ['ordem'] },
  salvavidas: { nome: 'Salva-vidas', emoji: '🛟', jogo: 'resgate', salario: 55, lugar: 'Posto de salva-vidas', onde: c => c.w.posto ? { x: c.w.posto.x + 4, y: c.w.posto.y + 20 } : c.orla(117), profs: ['salva-vidas'] },
  professor: { nome: 'Professor(a)', emoji: '📚', jogo: 'quiz', salario: 55, lugar: 'Escola do Ipiranga', onde: () => ({ x: BAIRRO.ipiranga.lx * TS, y: BAIRRO.ipiranga.ly * TS + 4 }), setores: ['saber'] },
  pizzaiolo:{nome:'Pizzaiolo(a)',emoji:'🍕',jogo:'mozer',salario:55,lugar:'Pizzaria Pixel',onde:()=>frente('mozer'),profs:['pizzaiolo']},
  cozinheiro: { nome: 'Cozinheiro(a)', emoji: '🍲', jogo: 'receita', salario: 50, lugar: 'Panela de Meaípe', onde: () => frente('panela'), setores: ['panela'] },
  bombeiro: { nome: 'Bombeiro(a)', emoji: '🚒', jogo: 'fogo', salario: 65, lugar: QUARTEL.nome, onde: () => QUARTEL_PORTA, profs: ['bombeiro'] },
  pedreiro: { nome: 'Pedreiro(a)', emoji: '🧱', jogo: 'obra', salario: 50, lugar: 'Obra perto do Radium', onde: () => ({ x: (L.radium.x - 2) * TS, y: (L.radium.y + L.radium.h + 1) * TS }), setores: ['obra'] },
  vendedor: { nome: 'Comerciante', emoji: '💰', jogo: 'troco', salario: 45, lugar: 'Mercado do Peixe', onde: c => c.lg?.mercado, setores: ['turismo', 'tech'] },
  dj: { nome: 'DJ', emoji: '🎧', jogo: 'ritmo', salario: 50, lugar: 'Orla (à noite rende mais)', onde: c => c.orla(126), setores: ['noite'] },
  pescador: { nome: 'Pescador(a)', emoji: '🎣', jogo: 'pescar', salario: 45, lugar: 'Píer de Perocão', onde: c => c.pier?.ponta, setores: ['mar'] },
  mecanico:{nome:'Mecânico(a)',emoji:'🧰',jogo:'oficina',salario:60,lugar:'Concessionária e oficina',onde:c=>c.showroom||c.agencia,profs:['mecanico']},
  bartender:{nome:'Bartender',emoji:'🍹',jogo:'sucos',salario:55,lugar:'Quiosques da Praia do Morro',onde:c=>c.orla(126),profs:['bartender']},
  entregador:{nome:'Entregador(a)',emoji:'📦',jogo:'entregas',salario:55,lugar:'Quadro de Pedidos',onde:c=>c.lg?.quadro,profs:['motorista','entregador']},
  surfista: { nome: 'Surfista', emoji: '🏄', jogo: 'surf', salario: 40, lugar: 'Escolinha de surf da Guaibura', onde: c => c.spotsJogo?.surf, profs: ['surfista'] },
};
export const CARGOS = ['Estagiário(a)', 'Aprendiz', 'Júnior', 'Pleno', 'Sênior', 'Chefe', 'Mestre', 'Referência', 'Lenda', 'Lenda de Guarapari'];
export const nivelTrabalho = xp => Math.min(10, 1 + Math.floor(Math.sqrt((xp || 0) / 45)));
export const xpParaNivel = n => 45 * (n - 1) ** 2;
const TURNOS_PAGOS = 4;

export function trabalhoDoMorador(m) {
  if (!m) return null; const setor = PROF[m.p]?.setor;
  for (const [id, t] of Object.entries(TRABALHOS)) if (t.profs?.includes(m.p)) return id;
  for (const [id, t] of Object.entries(TRABALHOS)) if (t.setores?.includes(setor)) return id;
  return null;
}

export class Carreira {
  constructor(){const d=objectRecord(ls.get('gp_carreira',{}));this.d={...d,atual:Object.hasOwn(TRABALHOS,d.atual)?d.atual:null,xp:Object.fromEntries(Object.entries(objectRecord(d.xp)).filter(([id])=>Object.hasOwn(TRABALHOS,id)).map(([id,x])=>[id,nonnegative(x)])),trocas:nonnegative(d.trocas),turnos:{...objectRecord(d.turnos),n:nonnegative(d.turnos?.n)},contratos:objectRecord(d.contratos),atendimentos:objectRecord(d.atendimentos),log:cleanShiftLog(d.log)};}
  salvar() { ls.set('gp_carreira', this.d); }
  get brigada() { return this._brigada ??= brigadaState(this.d.brigada); }
  salvarBrigada(value) { this.d.brigada=this._brigada=brigadaState(value);this.salvar(); }
  get atual() { return this.d.atual; }
  nivel(id=this.d.atual){return this.fundador&&id?10:nivelTrabalho(this.d.xp[id]);}
  cargo(id = this.d.atual) { if (!id) return null; return `${TRABALHOS[id].nome} ${CARGOS[this.nivel(id) - 1]}`; }
  precoTroca() { return this.d.trocas === 0 ? 0 : Math.min(300, 60 + 40 * (this.d.trocas - 1)); }
  trocar(id) { if (!TRABALHOS[id] || id === this.d.atual) return false; if (this.d.atual) this.d.trocas++; this.d.atual = id; this.salvar(); return true; }
  // primeira vez como morador: começa na profissão que comentou no Instagram (de graça)
  inicial(m) { if (this.d.atual) return; const id = trabalhoDoMorador(m); if (id) { this.d.atual = id; this.salvar(); } }
  turnosHoje() { if (this.d.turnos.d !== hoje()) this.d.turnos = { d: hoje(), n: 0 }; return this.d.turnos.n; }
  contratos(id=this.atual) {
    const s=this.d.contratos?.[id]||{},n=Number(s.turnos)||0,stars=Number(s.perfeitos)||0,claimed=Array.isArray(s.claimed)?s.claimed:[];
    return [{id:'inicio',nome:'Primeiros passos',value:n,target:5,coins:100},{id:'qualidade',nome:'Excelência no trabalho',value:stars,target:8,coins:180},{id:'experiencia',nome:'Experiência de verdade',value:n,target:25,coins:350},{id:'mestre',nome:'Domínio da profissão',value:stars,target:40,coins:600}].map(x=>({...x,claimed:claimed.includes(x.id)}));
  }
  registrarTurno(id,mode,res,pay){this.d.log=addShiftLog(this.d.log,id,mode,res,pay);this.salvar();}
  registrarAtendimento(id,stars){if(!Object.hasOwn(TRABALHOS,id))return;const all=this.d.atendimentos||={},v=all[id]||={total:0,perfeitos:0};v.total++;if(stars===3)v.perfeitos++;this.salvar();}
  claimContract(id,key) {const x=this.contratos(id).find(c=>c.id===key);if(!x||x.claimed||x.value<x.target||!Object.hasOwn(TRABALHOS,id))return 0;const s=(this.d.contratos||={})[id]||={turnos:0,perfeitos:0,claimed:[]};s.claimed=[...validList(s.claimed),key];this.salvar();return x.coins;}
  especializacao(id = this.atual) {
    const focus = this.d.especializacoes?.[id];
    return ['pratica','apoio'].includes(focus) ? focus : null;
  }
  escolherEspecializacao(id, focus) {
    if (!Object.hasOwn(SPECIALTIES,id) || this.nivel(id)<3 || !['pratica','apoio'].includes(focus)) return false;
    this.d.especializacoes={...objectRecord(this.d.especializacoes),[id]:focus};
    this.salvar();
    return true;
  }
  estimativa(id, stars, hora, visita=false) {
    const tr=TRABALHOS[id];
    if (!tr) return 0;
    const n=this.turnosHoje(), quality=.4+.2*stars;
    const night=id==='dj'&&(hora>=19||hora<3)?1.5:1;
    return Math.round(tr.salario*(1+.08*(this.nivel(id)-1))*quality*night*(n<TURNOS_PAGOS?1:n<8?.45:.20)*(visita?.65:1));
  }
  pagar(res, hora, comoId = null, modo = 'classico') {
    const id = comoId || this.d.atual, tr = TRABALHOS[id];
    if (!tr || !res || !Number.isFinite(Number(res.pontos??0))) return null;
    const visita = !!comoId && comoId !== this.d.atual;
    const antes = this.nivel(id), n = this.turnosHoje();
    const noite = id === 'dj' && (hora >= 19 || hora < 3);
    const stars=Math.max(0,Math.min(3,Number(res.estrelas??Math.round((res.pontos||0)/15))||0));
    const moedas=this.estimativa(id,stars,hora,visita), bonus=specialtyBonus(this.especializacao(id),modo,stars);
    const xp = Math.min(70,Math.round(8 + Math.max(0,res.pontos||0)*.4)) + bonus;
    this.d.xp[id] = (this.d.xp[id] || 0) + xp;
    this.d.turnos.n = n + 1;
    const contract=(this.d.contratos||={})[id]||={turnos:0,perfeitos:0,claimed:[]};
    if(stars>0)contract.turnos=(contract.turnos||0)+1;
    if(stars>=3)contract.perfeitos=(contract.perfeitos||0)+1;
    this.salvar();
    return { moedas, xp, bonus, subiu: this.nivel(id) > antes ? this.nivel(id) : 0, extra: n >= TURNOS_PAGOS, noite, visita };
  }
}

// ================= QUESTS =================
// quem dá a quest: um morador escolhido de forma fixa (sempre o mesmo) pelo filtro
const giver = (filtro, chave) => moradores => { const l = moradores.filter(m => m.s === 'ativo' && m.home && filtro(m)).sort((a, b) => hashStr(a.u + chave) - hashStr(b.u + chave)); return l[0] || null; };
const setor = s => m => PROF[m.p]?.setor === s;
// quest dada por um personagem fixo da cidade (pescador/mergulhador das pistas)
const NPCS = { ze: { u: 'npc:ze', n: 'Seu Zé Mergulhador' }, cida: { u: 'npc:cida', n: 'Dona Cida Pescadora' }, tito: { u: 'npc:tito', n: 'Tito do Barco' } };
const npc = id => () => NPCS[id];
// passo: { txt, ev (evento do jogo, "tipo:detalhe"), meta, alvo(ctx) pro rastreio no mapa }
export const QUESTS = [
  { id: 'boas-vindas', titulo: 'Boas-vindas a Guarapari Pixel', de: giver(m => m.fundador, 'bv'), desc: 'Todo mundo aqui é gente de verdade. Conheça a cidade antes de tudo!',
    passos: [{ txt: 'Converse com 3 moradores', ev: 'falar', meta: 3 }, { txt: 'Tire uma foto no Marlim da Praia do Morro', ev: 'foto:marlim', meta: 1, alvo: () => ({ x: 53.3 * TS, y: 123.4 * TS }) }],
    premio: { moedas: 80, xp: 60, titulo: 'Recém-chegado(a)' } },
  { id: 'primeiro-emprego', req: ['boas-vindas'], titulo: 'Primeiro emprego', de: giver(m => m.fundador, 'pe'), desc: 'Cidade boa é cidade que trabalha. Passa na Agência do Trabalhador, escolhe tua profissão e faz um turno!',
    passos: [{ txt: 'Vá até a Agência do Trabalhador (Câmara)', ev: 'agencia', meta: 1, alvo: c => c.agencia }, { txt: 'Faça 1 turno de trabalho', ev: 'turno', meta: 1, alvo: c => c.localTrabalho() }],
    premio: { moedas: 150, xp: 80, titulo: 'Trabalhador(a)' } },
  { id: 'posto-1', titulo: 'O Posto precisa de você', de: giver(setor('saude'), 'p1'), desc: 'O Posto de Saúde ficou pronto porque vocês pediram. Vem conhecer por dentro!',
    passos: [{ txt: 'Entre no Posto de Saúde', ev: 'visita:posto', meta: 1, alvo: () => frente('posto-saude') }, { txt: 'Faça um check-up', ev: 'checkup', meta: 1, alvo: () => frente('posto-saude') }],
    premio: { moedas: 100, xp: 70 } },
  { id: 'posto-2', req: ['posto-1'], titulo: 'Plantão de emergência', de: giver(setor('saude'), 'p1'), desc: 'Chegou muita gente no Posto! Ajuda no consultório: faça um turno de médico(a) com 2 estrelas ou mais.',
    passos: [{ txt: 'Turno no consultório com ⭐⭐', ev: 'turno:medico:2', meta: 1, alvo: () => frente('posto-saude') }],
    premio: { moedas: 220, xp: 120, titulo: 'Amigo(a) da Saúde' } },
  { id: 'praia-limpa', titulo: 'Praia limpa', de: giver(m => m.p === 'gari' || m.p === 'salva-vidas' || setor('ordem')(m), 'pl'), desc: 'Turista deixou lixo na areia de novo… Bora deixar Guarapari brilhando?',
    passos: [{ txt: 'Recolha 15 lixos da areia', ev: 'lixo', meta: 15, alvo: c => c.beira(false) }],
    premio: { moedas: 150, xp: 90, titulo: 'Guardião(ã) da Praia' } },
  { id: 'pescador-1', titulo: 'Peixe na brasa', de: giver(setor('mar'), 'pe1'), desc: 'Hoje tem peixe na brasa lá em casa, mas falta o peixe! Pesca 3 pra mim?',
    passos: [{ txt: 'Pesque 3 peixes', ev: 'pescar', meta: 3, alvo: c => c.beira(true) }],
    premio: { moedas: 120, xp: 70 } },
  { id: 'pescador-2', req: ['pescador-1'], titulo: 'Na ponta do píer', de: giver(setor('mar'), 'pe1'), desc: 'Peixe grande mesmo fica na ponta do Píer de Perocão. Mostra que você é bom(boa)!',
    passos: [{ txt: 'Pesque na ponta do píer', ev: 'pier', meta: 1, alvo: c => c.pier?.ponta }, { txt: 'Pesque mais 4 peixes', ev: 'pescar', meta: 4, alvo: c => c.beira(true) }],
    premio: { moedas: 200, xp: 120, titulo: 'Pescador(a) de Respeito' } },
  { id: 'marlim', req: ['pescador-2'], titulo: 'A lenda do Marlim', de: giver(setor('mar'), 'pe1'), desc: 'Dizem que só os pescadores de verdade já fisgaram um Marlim azul. Vai encarar?',
    passos: [{ txt: 'Pesque um MARLIM AZUL', ev: 'peixe:marlim', meta: 1, alvo: c => c.pier?.ponta }],
    premio: { moedas: 1000, xp: 400, titulo: 'Lenda do Marlim' } },
  { id: 'frescobol', titulo: 'Desafio do frescobol', de: giver(m => m.p === 'surfista' || setor('turismo')(m), 'fr'), desc: 'Aposto que você não consegue 30 pontos no frescobol!',
    passos: [{ txt: 'Faça 30 pontos no frescobol', ev: 'fresco30', meta: 1, alvo: c => c.beira(false) }],
    premio: { moedas: 150, xp: 90, titulo: 'Rei/Rainha do Frescobol' } },
  { id: 'ronda', titulo: 'Ronda na orla', de: giver(setor('ordem'), 'rd'), desc: 'Tão dizendo que tem gente suspeita na orla. Faz uma ronda comigo?',
    passos: [{ txt: 'Faça 1 turno de Policial no QG da Polícia', ev: 'turno:policial', meta: 1, alvo: c => c.qg?.() || c.orla(120) }],
    premio: { moedas: 180, xp: 100, titulo: 'Xerife da Orla' } },
  { id: 'moqueca', titulo: 'A moqueca perfeita', de: giver(setor('panela'), 'mq'), desc: 'Moqueca capixaba de verdade é na panela de barro! Me ajuda na cozinha?',
    passos: [{ txt: 'Cozinhe algo na Panela de Meaípe', ev: 'cozinhar', meta: 1, alvo: () => frente('panela') }, { txt: 'Faça 1 turno de Cozinheiro(a)', ev: 'turno:cozinheiro', meta: 1, alvo: () => frente('panela') }],
    premio: { moedas: 200, xp: 110, titulo: 'Chef da Panela' } },
  { id: 'explorador', titulo: 'Guia de praias', de: giver(setor('turismo'), 'ex'), desc: 'Guarapari tem praia que até morador não conhece. Descobre 4 delas pra eu colocar no guia!',
    passos: [{ txt: 'Descubra 4 praias', ev: 'praia', meta: 4 }],
    premio: { moedas: 160, xp: 100, titulo: 'Explorador(a)' } },
  { id: 'coracao', titulo: 'Coração de ouro', de: giver(m => !!m.fundador, 'co'), desc: 'Cidade boa é cidade de vizinho amigo. Que tal dar uns presentes pros moradores?',
    passos: [{ txt: 'Dê 3 presentes pra moradores', ev: 'presente', meta: 3 }],
    premio: { moedas: 150, xp: 100, titulo: 'Coração de Ouro' } },
  { id: 'eleitor', titulo: 'Cidadania', de: giver(m => /prefeit|vereador|advog|servidor/i.test((m.pt || '') + m.p), 'el'), desc: 'Tem eleição pra prefeito! Vai lá na urna da Câmara ver a apuração.',
    passos: [{ txt: 'Veja a apuração na urna da Câmara', ev: 'urna', meta: 1, alvo: c => c.urna }],
    premio: { moedas: 80, xp: 60, titulo: 'Cidadão(ã) Consciente' } },
  { id: 'dedicado', titulo: 'Dedicação total', de: giver(m => !!m.fundador, 'dd'), desc: 'Quem cumpre as missões do dia vira lenda. Cumpra 6 missões do dia (pode ser em dias diferentes).',
    passos: [{ txt: 'Cumpra 6 missões do dia', ev: 'missao_dia', meta: 6 }],
    premio: { moedas: 300, xp: 200, titulo: 'Dedicado(a)' } },
  { id: 'tesouro-1', titulo: 'A lenda do tesouro de 1677', de: npc('ze'), desc: PISTAS.ze1.join(' '), npc: true,
    passos: [{ txt: 'Cave o X na Praia do Morro (perto do Marlim)', ev: 'buraco:morro', meta: 1, cavar: 'morro', alvo: c => c.buraco('morro') },
      { txt: 'Fale com a Dona Cida na Areia Preta', ev: 'conversa:npc:cida', meta: 1, quem: 'npc:cida', pista: 'cida1', alvo: c => c.npc('cida') },
      { txt: 'Cave o X na Areia Preta', ev: 'buraco:areia', meta: 1, cavar: 'areia', alvo: c => c.buraco('areia') },
      { txt: 'Mostre os pedaços pro Tito do Barco, no píer', ev: 'conversa:npc:tito', meta: 1, quem: 'npc:tito', pista: 'tito1', alvo: c => c.npc('tito') },
      { txt: 'Cave o X em Peracanga', ev: 'buraco:peracanga', meta: 1, cavar: 'peracanga', alvo: c => c.buraco('peracanga') }],
    premio: { moedas: 300, xp: 200, item: 'mapa' } },
  { id: 'tesouro-2', req: ['tesouro-1'], titulo: 'O X da Ilha Escalvada', de: npc('tito'), desc: PISTAS.tito2.join(' '), npc: true,
    passos: [{ txt: 'Pegue o barco pra Ilha Escalvada (no píer)', ev: 'ilha:escalvada', meta: 1, alvo: c => c.pier?.ponta }, { txt: 'Suba no farol e decifre a pista', ev: 'farol:escalvada', meta: 1 }, { txt: 'Localize o X e escave o baú', ev: 'tesouro', meta: 1 }],
    premio: { moedas: 500, xp: 300, titulo: 'Caçador(a) de Tesouros' } },
  { id: 'carreira', req: ['primeiro-emprego'], titulo: 'Subindo na carreira', de: giver(m => !!m.fundador, 'cr'), desc: 'Chegue ao nível 3 na sua profissão. Turno bem feito dá mais experiência!',
    passos: [{ txt: 'Chegue ao nível 3 numa profissão', ev: 'cargo3', meta: 1, alvo: c => c.localTrabalho() }],
    premio: { moedas: 300, xp: 180, titulo: 'Profissional' } },
  { id:'capitulo-centro', req:['boas-vindas'], titulo:'Capítulo 2 · Memórias do Centro', de:giver(m=>!!m.fundador,'hist-centro'),desc:'A história da cidade está espalhada pelas ruas. Explore a igreja e o Radium, e ajude o museu a preservar nossas memórias.',
    passos:[{txt:'Visite a Igreja de 1677',ev:'visita:igreja',meta:1,alvo:()=>frente('igreja')},{txt:'Visite o Radium Hotel',ev:'visita:radium',meta:1,alvo:()=>frente('radium')},{txt:'Doe um artefato ao Museu',ev:'doar',meta:1,alvo:c=>c.lg?.museu}],premio:{moedas:240,xp:160,titulo:'Guardião(ã) da Memória'} },
  { id:'capitulo-mercado',req:['capitulo-centro'],titulo:'Capítulo 3 · Sabores da cidade',de:giver(setor('panela'),'hist-cozinha'),desc:'Da horta à mesa: descubra como os pequenos produtores alimentam Guarapari.',
    passos:[{txt:'Plante algo na horta',ev:'plantar',meta:1,alvo:c=>c.lg?.horta&&{x:c.lg.horta.x+c.lg.horta.w/2,y:c.lg.horta.y+c.lg.horta.h+4}},{txt:'Venda um produto no Mercado do Peixe',ev:'vender',meta:1,alvo:c=>c.lg?.mercado},{txt:'Cozinhe um prato em Meaípe',ev:'cozinhar',meta:1,alvo:c=>c.lg?.cozinha}],premio:{moedas:220,xp:150,titulo:'Sabores Capixabas'} },
  { id: 'mare-de-memorias', titulo: 'Maré de memórias', de: npc('cida'), npc: true,
    desc: 'No meu caderno de marés cabem duas histórias. A primeira é dos caranguejos da Areia Preta. A outra está no píer, onde a gente aprendeu a ler a água pelo movimento da boia. Você me ajuda a registrar as duas?',
    passos: [
      { txt: 'Faça 15 pontos observando caranguejos na Areia Preta', ev: 'carang15', meta: 1, alvo: c => c.spotsJogo?.carang },
      { txt: 'Pesque na ponta do Píer de Perocão', ev: 'pier', meta: 1, alvo: c => c.pier?.ponta }
    ],
    premio: { moedas: 145, xp: 100, titulo: 'Cronista das Marés' } },
  { id:'varal-perocao', titulo:'O varal de Perocão', de:npc('tito'), npc:true,
    desc:'Tito quer que os visitantes levem uma lembrança da cidade. Você pode trazer uma foto do Marlim ou uma história de pesca para pendurar no varal do píer.',
    passos:[
      {txt:'Escolha com Tito o que levar para o varal',ev:'varal:escolha',meta:1,alvo:c=>c.npc('tito')},
      {txt:'Prepare a lembrança escolhida',ev:'varal:lembranca',meta:1,alvo:c=>c.escolhaVaral==='foto'?{x:53.3*TS,y:123.4*TS}:c.pier?.ponta}
    ],premio:{moedas:170,xp:115,titulo:'Amigo(a) do Píer'} },
  { id:'capitulo-ilhas',req:['capitulo-centro'],titulo:'Capítulo 4 · Além da orla',de:npc('tito'),npc:true,desc:'O mar guarda paisagens e pequenos seres incríveis. Vamos explorar as ilhas e conhecer a vida marinha.',
    passos:[{txt:'Visite uma ilha de barco',ev:'ilha',meta:1,alvo:c=>c.pier?.ponta},{txt:'Registre 2 bichos nas poças de maré',ev:'bicho',meta:2,alvo:c=>c.pier?.ponta},{txt:'Visite o farol',ev:'farol',meta:1,alvo:c=>c.pier?.ponta}],premio:{moedas:280,xp:180,titulo:'Explorador(a) das Ilhas'} },
];
const QID = Object.fromEntries(QUESTS.map(q => [q.id, q]));

export class Quests {
  constructor(ui) {
    this.ui = ui;
    const d=objectRecord(ls.get('gp_quests',{})),t=objectRecord(ls.get('gp_titulos',{}));const feitas=[...new Set(validList(d.feitas).filter(id=>Object.hasOwn(QID,id)))];const ativas={};for(const [id,st] of Object.entries(objectRecord(d.ativas))){if(!Object.hasOwn(QID,id)||feitas.includes(id)||!st||typeof st!=='object')continue;const passo=Math.min(QID[id].passos.length,nonnegative(st.passo));ativas[id]={...st,passo,n:Math.min(nonnegative(st.n),Math.max(0,(QID[id].passos[passo]?.meta||1)-1))};}
    this.d={...d,ativas,feitas,rastreada:Object.hasOwn(ativas,d.rastreada)?d.rastreada:null};const tem=[...new Set(validList(t.tem).filter(x=>typeof x==='string'))];this.t={...t,tem,ativo:tem.includes(t.ativo)?t.ativo:null};
  }
  salvar() { ls.set('gp_quests', this.d); ls.set('gp_titulos', this.t); }
  feita(id) { return this.d.feitas.includes(id); }
  ativa(id) { return !!this.d.ativas[id]; }
  livre(q) { return !this.feita(q.id) && !this.ativa(q.id) && (q.req || []).every(r => this.feita(r)); }
  doador(q, moradores) { if(this._moradores!==moradores){this._moradores=moradores;this._cache=new Map();} return (this._cache ||= new Map()).get(q.id) || (() => { const m = q.de(moradores) || NPCS.cida; if (m) this._cache.set(q.id, m); return m; })(); }
  disponiveis(moradores) { return QUESTS.filter(q => this.livre(q)).map(q => ({ q, m: this.doador(q, moradores) })).filter(x => x.m); }
  ativas() { return Object.entries(this.d.ativas).map(([id, st]) => ({ q: QID[id], st })).filter(x => x.q); }
  passoAtual(id) { const st = this.d.ativas[id], q = QID[id]; if (!st || !q) return null; return q.passos[st.passo] || null; }
  pronta(id) { const st = this.d.ativas[id], q = QID[id]; return !!(st && q && st.passo >= q.passos.length); }
  aceitar(id) { if (!QID[id] || !this.livre(QID[id])) return false; this.d.ativas[id] = { passo: 0, n: 0, em: Date.now() }; this.d.rastreada = id; this.salvar(); return true; }
  abandonar(id) { delete this.d.ativas[id]; if (this.d.rastreada === id) this.d.rastreada = null; this.salvar(); }
  rastrear(id) { this.d.rastreada = this.d.rastreada === id || !this.ativa(id) ? null : id; this.salvar(); }
  // eventos do jogo avançam o passo atual de cada quest ativa
  evento(ev) {
    const [et, ed, ex] = ev.split(':'); let mudou = [], alterou=false;
    for (const [id, st] of Object.entries(this.d.ativas)) {
      const p = QID[id]?.passos[st.passo]; if (!p) continue;
      const [pt, pd, px] = p.ev.split(':');
      if (p.ev === 'varal:lembranca') {
        if (!(st.escolha === 'foto' && ev === 'foto:marlim') && !(st.escolha === 'pesca' && ev === 'pier')) continue;
        st.passo++;
        st.n=0;
        mudou.push({id,fimPassos:true,passo:p});
        alterou=true;
        continue;
      }
      if (pt !== et) continue;
      if (pt === 'conversa') { if (ev !== p.ev) continue; }
      else if (pd && !(ed || '').split('|').includes(pd)) continue;
      if (pt !== 'conversa' && px && !(Number(ex) >= Number(px))) continue;
      st.n++; alterou=true; if (st.n >= p.meta) { st.passo++; st.n = 0; mudou.push({ id, fimPassos: st.passo >= QID[id].passos.length, passo: p }); }
    }
    if (alterou) this.salvar();
    return mudou;
  }
  escolherVaral(choice) {
    const state = this.d.ativas['varal-perocao'];
    if (state?.passo !== 0 || !['foto','pesca'].includes(choice)) return false;
    state.escolha = choice;
    this.evento('varal:escolha');
    return true;
  }
  recuperar(facts) {
    let changed = false;
    for (const { q, st } of this.ativas()) {
      while (st.passo < q.passos.length) {
        const step = q.passos[st.passo];
        const known = Math.min(step.meta, Math.max(st.n, Number(facts[step.ev]) || 0));
        if (known < step.meta) {
          if (known !== st.n) { st.n = known; changed = true; }
          break;
        }
        st.passo++;
        st.n = 0;
        changed = true;
      }
    }
    if (changed) this.salvar();
    return changed;
  }
  // entregar a quest pro doador: dá o prêmio
  entregar(id) {
    const q = QID[id]; if (!this.pronta(id)) return null;
    delete this.d.ativas[id]; this.d.feitas.push(id); if (this.d.rastreada === id) this.d.rastreada = null;
    if (q.premio.titulo) this.ganharTitulo(q.premio.titulo);
    this.salvar(); return q.premio;
  }
  ganharTitulo(t) { if (!this.t.tem.includes(t)) { this.t.tem.push(t); if (!this.t.ativo) this.t.ativo = t; this.salvar(); return true; } return false; }
  usarTitulo(t) { this.t.ativo = this.t.tem.includes(t) || t === null ? t : this.t.ativo; this.salvar(); }
  get titulo() { return this.t.ativo; }
  // marcador em cima da cabeça do morador: '!' tem quest pra dar, '?' é só voltar pra entregar
  marcador(u, moradores) {
    for (const { q, st } of this.ativas()) { const p = q.passos[st.passo]; if (p?.quem === u) return '💬'; }
    for (const { q, st } of this.ativas()) if (this.pronta(q.id) && this.doador(q, moradores)?.u === u) return '?';
    for (const q of QUESTS) if (this.livre(q) && this.doador(q, moradores)?.u === u) return '!';
    return null;
  }
  // o que a conversa com o morador faz com as quests
  conversar(m, moradores) {
    for (const { q, st } of this.ativas()) { const p = q.passos[st.passo]; if (p?.quem === m.u) return { pista: PISTAS[p.pista] || [], quest: q }; }
    for (const { q } of this.ativas()) if (this.pronta(q.id) && this.doador(q, moradores)?.u === m.u) return { entregar: q };
    const nova = QUESTS.find(q => this.livre(q) && this.doador(q, moradores)?.u === m.u);
    return nova ? { oferta: nova } : null;
  }
  turnosPedidos() { const out = new Set(); for (const { q, st } of this.ativas()) { const p = q.passos[st.passo]; if (p?.ev?.startsWith('turno:')) out.add(p.ev.split(':')[1]); } return out; }
  buracosAtivos() { const out = new Set(); for (const { q, st } of this.ativas()) { const p = q.passos[st.passo]; if (p?.cavar) out.add(p.cavar); } return out; }
  // pra seta: o passo atual da quest rastreada (ou voltar pro doador)
  alvo(ctx, moradores, gente) {
    const id = this.d.rastreada; if (!id || !this.d.ativas[id]) return null;
    const q = QID[id];if(!q)return null;
    if (this.pronta(id) && this.doador(q, moradores)?.u.startsWith('npc:')) { const a = ctx.npc(this.doador(q, moradores).u.slice(4)); return a ? { x: a.x, y: a.y, quest: q, entregar: true } : null; }
    if (this.pronta(id)) { const m = this.doador(q, moradores), st = m && gente.cur.get(m); return st && !st.hidden ? { x: st.x, y: st.y, quest: q, entregar: true } : m?.home ? { x: m.home.x * TS + 8, y: m.home.y * TS + 16, quest: q, entregar: true } : null; }
    const p = this.passoAtual(id);
    const job=p?.ev?.startsWith('turno:')&&p.ev.split(':')[1];
    let a=job&&TRABALHOS[job]?TRABALHOS[job].onde(ctx):p?.alvo?.(ctx);
    if(!a&&p?.ev==='falar') {const candidates=[...gente.cur].filter(([m,s])=>!s.hidden&&!s.car&&m.u!==gente.oculto&&!ctx.conversas?.includes(m.u));const pos=ctx.pos;candidates.sort(([,x],[,y])=>pos?Math.hypot(x.x-pos.x,x.y-pos.y)-Math.hypot(y.x-pos.x,y.y-pos.y):0);a=candidates[0]?.[1];}
    if(!a&&p?.ev==='praia')a=ctx.proximaPraia?.() || ctx.beira(false);
    return a&&Number.isFinite(a.x)&&Number.isFinite(a.y) ? { x: a.x, y: a.y, quest: q } : null;
  }
}
export { QID };
