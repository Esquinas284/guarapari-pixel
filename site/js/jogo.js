import { criarLinhas, tremNoTransito, desenharVLT, desenharTrem } from './trilhos.js';
import { FALAS } from './trilhos-falas.js';
import { cachorroNoQuintal, PORTA_PET } from './petshop.js';
import { PORTA_RADIUM } from './radium.js';
import { desenharNatalCidade, presenteCidadePerto, gorro } from './natal-cidade.js';
import { mozerRoom, drawMozerRoom, MOZER_DOOR, MOZER_STATIONS, drawMozerMoto } from './mozer-room.js';
import { airportRoom, drawTerminal, TERMINAL_ENTRY, TERMINAL_RANGE, TERMINAL_STATIONS } from './terminal.js';
import { QUARTEL_POSTOS,QUARTEL_INICIO,QUARTEL_ALCANCE,salaQuartel,desenharQuartel } from './quartel.js';
import { CHAMADOS } from './brigada.js';
import { AIRPORT, AIR_STATIONS, AIRPORT_RANGE, airState, airportBlocked, inAirport } from './aviacao.js';
import { eventoAgora } from './eventos.js';
import { FESTIVAL, festivalState, festivalAdvance, selectReplacement } from './mare58.js';
import { deliveryStop } from './campo.js';
import { TITULO_FUNDADOR,modoFundador,lookNaruto } from './fundador.js';
import { recordDiary,activityForEvent,diaryStats } from './diario.js';
import { segmentFree,nearestWithin } from './qualidade.js';
import { driveMode,driveVelocity,moveCar,steeringAngle } from './direcao.js';
import { chaveAcao,ordenarAcoes } from './interacoes.js';
import { carPaint,PAINTS,showroomPoint,drawShowroom } from './cidade-viva.js';
import { natalStatus,natalAberto,natalPerto,natalClaim,drawNatal } from './natal.js';
import { visualPresente,restaurarPresente,skinLegada } from './kiss.js';
import { cleanSupport,canGesture,restoreCatGift } from './apoiadores.js';
import { GESTOS,gestoValido,gestoAtual,bancoPerto,bloqueioSocial,animarFonte,desenharGesto } from './social.js';
import { marJet,pontoJet,sairJet,desenharJet,jetCourse,drawJetGate } from './jet-ski.js';
import { paradaMaisProxima,podeEmbarcar,viagemValida } from './onibus.js';
import { scheduleSave,homeOccupants,homeSupported,nearbyPlayers } from './online.js';
import {cleanHomeStyle} from './salas.js';
import { PATRIMONIO } from './balanco.js';
import {GARAGE_IDS,CAR_IDS,DECOR,TOURS,cleanTour,nextTour,stampTour,decorRoom,safeVisit} from './horizontes.js';
import { repararTesouro,podeCavar,podeJet,JET_NIVEL } from './aventura.js';
import { barcoPraia,conchaPraia } from './praia-art.js';
import { pontoValido,podeInteragir } from './guia.js';
// Modo JOGAR: o seu bonequinho em Guarapari Pixel.
// Anda, corre, nada, pedala, dirige e cavalga (física com inércia), adota um caramelo, entra nas casas,
// conversa com os moradores, pesca, joga frescobol, acha conchas e cumpre missões do dia.
import { TS, MAP_W, MAP_H, LANDMARKS, AREAS_INFO, BAIRROS, BAIRRO, PROF, QUARTEL, QUARTEL_PORTA } from './config.js';
import { T, isRocky, SAND_W } from './world.js';
import { hashStr, rng, pick, pixelText } from './util.js';
import { outfitOf, profTxt } from './gente.js';
import { lookPadrao, normalizarLook } from './avatar.js';
import { desenharBonecoHD as BHD, ALTURA } from './boneco.js';
const desenharBoneco = (P, x, y, o, t, op = {}) => {
  if (!P.escala) return BHD(P.ctx, x, y, o, t, op);
  const c = P.ctx; c.save(); c.translate(x, y); c.scale(P.escala, P.escala); // dentro de casa o boneco aparece maior
  BHD(c, 0, 0, o, t, { ...op, corte: op.corte != null ? (op.corte - y) / P.escala : null }); c.restore();
};
import { MODOS, terreno, gerarPontos, desenharPontos, desenharCarro, desenharBike, desenharCavalo, desenharDog, CORES_CARRO, perfilCarro } from './veiculos.js';
import { Economia, ITENS, PLANTAS } from './economia.js';
import { Bicos } from './bicos.js';
import { Carreira, Quests, TRABALHOS, QID } from './quests.js';
import { pisteiros, buracos, desenharBuraco } from './tesouro.js';
import { gerarIlha, ILHAS, BICHOS, livreIlha, tileIlha, IT, desenharIlhaViva } from './ilhas.js';
import { gerarInterior, desenharInterior, livreDentro, naPorta, posCama, posSofa, ROOM_W, ROOM_H, gerarPosto, desenharPosto, indoorRoute, homeActivities } from './casa.js';
import { Policia, QG_PORTA, desenharQG } from './policia.js';

const AIR_CREW = {
  solo:{...lookPadrao(),skin:'#C98E66',hair:'#352A28',shirt:'#2E86C1',pants:'#202833'},
  cabine:{...lookPadrao(),skin:'#A56B45',shirt:'#2EC4B6',pants:'#202833',hs:'rabo'},
  torre:{...lookPadrao(),skin:'#C98E66',shirt:'#FFD166',pants:'#202833',hs:'coque'},
  voo:{...lookPadrao(),skin:'#E8B48F',shirt:'#FFFFFF',pants:'#202833',hatT:'bone',hatColor:'#2E86C1'}
};
const NEAR = 14;
const L_CAMARA = LANDMARKS.find(l => l.id === 'camara');
const PRAIAS = [...LANDMARKS, ...AREAS_INFO].filter(l => l.praia).map(l => l.id);
export const N_CONCHAS = 24;
const SKIN = ['#F5D0B5', '#E8B48F', '#C98E66', '#A56B45', '#7A4A2E'];
const SHIRTS = ['#FF3C38', '#FFD166', '#2EC4B6', '#F7B2AD', '#8E6CCF', '#2E86C1', '#FFFFFF', '#FF8C42', '#27AE60'];
const LUGARES = [...LANDMARKS, ...AREAS_INFO].filter(l => !['rodovia', 'tres-ilhas', 'ilha-rasa'].includes(l.id));
const BLOQUEIA = new Set(['radium', 'igreja', 'camara', 'mozer', 'fundadores', 'caixa', 'panela', 'posto-saude', 'qg-policia','petshop','vlt-obras',QUARTEL.id]);
const L_POSTO = LANDMARKS.find(l => l.id === 'posto-saude');
const L_RADIUM = LANDMARKS.find(l => l.id === 'radium');
const GOTHAM_POS = L_RADIUM ? { x: (L_RADIUM.x + L_RADIUM.w - 0.5) * TS, y: (L_RADIUM.y + L_RADIUM.h) * TS + 4 } : null;

export const MISSOES = [
  { id: 'falar3', txt: 'Converse com 3 moradores', meta: 3, ev: 'falar' },
  { id: 'falar6', txt: 'Converse com 6 moradores', meta: 6, ev: 'falar' },
  { id: 'fundador', txt: 'Converse com um fundador', meta: 1, ev: 'falar:fundador' },
  { id: 'ordem', txt: 'Dê um oi pra um policial', meta: 1, ev: 'falar:ordem' },
  { id: 'conchas3', txt: 'Ache 3 conchas na areia', meta: 3, ev: 'concha' },
  { id: 'banho', txt: 'Tome um banho de mar', meta: 1, ev: 'banho' },
  { id: 'marlim', txt: 'Tire uma foto no Marlim', meta: 1, ev: 'foto:marlim' },
  { id: 'radium', txt: 'Visite o Radium Hotel', meta: 1, ev: 'visita:radium' },
  { id: 'igreja', txt: 'Visite a igreja de 1677', meta: 1, ev: 'visita:igreja' },
  { id: 'panela', txt: 'Vá até a Panela de Meaípe', meta: 1, ev: 'visita:panela' },
  { id: 'placa', txt: 'Leia a Placa dos Fundadores', meta: 1, ev: 'visita:fundadores' },
  { id: 'monazito', txt: 'Ache o Monazito na Areia Preta', meta: 1, ev: 'monazito' },
  { id: 'bairros3', txt: 'Passe por 3 bairros diferentes', meta: 3, ev: 'bairro' },
  { id: 'pescar2', txt: 'Pesque 2 peixes', meta: 2, ev: 'pescar' },
  { id: 'fresco8', txt: 'Faça 8 rebatidas no frescobol', meta: 1, ev: 'fresco8' },
  { id: 'bike', txt: 'Pedale numa bike da orla', meta: 1, ev: 'bike' },
  { id: 'carro', txt: 'Dê um rolê de carro', meta: 1, ev: 'carro' },
  { id: 'cavalo', txt: 'Cavalgue saindo do Haras', meta: 1, ev: 'cavalo' },
  { id: 'carinho', txt: 'Faça carinho em 3 caramelos', meta: 3, ev: 'carinho' },
  { id: 'casa', txt: 'Visite a casa de um morador', meta: 1, ev: 'casa' },
  { id: 'plantar', txt: 'Plante algo na Horta Comunitária', meta: 1, ev: 'plantar' },
  { id: 'colher2', txt: 'Colha 2 vezes na horta', meta: 2, ev: 'colher' },
  { id: 'vender', txt: 'Venda algo no Mercado do Peixe', meta: 1, ev: 'vender' },
  { id: 'pedido', txt: 'Atenda um pedido do Quadro', meta: 1, ev: 'pedido' },
  { id: 'cavar3', txt: 'Cave 3 pontos brilhando', meta: 3, ev: 'cavar' },
  { id: 'coco3', txt: 'Sacuda 3 coqueiros', meta: 3, ev: 'coco' },
  { id: 'cozinhar', txt: 'Cozinhe na Panela de Meaípe', meta: 1, ev: 'cozinhar' },
  { id: 'presente', txt: 'Dê um presente pra um morador', meta: 1, ev: 'presente' },
  { id: 'doar', txt: 'Doe um artefato pro Museu', meta: 1, ev: 'doar' },
  { id: 'ilha', txt: 'Pegue o barco e visite uma ilha', meta: 1, ev: 'ilha' },
  { id: 'bicho2', txt: 'Registre 2 bichos nas poças de maré', meta: 2, ev: 'bicho' },
  { id: 'farol', txt: 'Suba no farol da Ilha Escalvada', meta: 1, ev: 'farol' },
  { id: 'mirante', txt: 'Suba a trilha até o Mirante do Morro', meta: 1, ev: 'mirante' },
  { id: 'pier', txt: 'Pesque na ponta do Píer de Perocão', meta: 1, ev: 'pier' },
  { id: 'praias2', txt: 'Descubra 2 praias do Guia de Praias', meta: 2, ev: 'praia' },
  { id: 'bico', txt: 'Faça um bico pra algum morador', meta: 1, ev: 'bico' },
  { id: 'lixo10', txt: 'Recolha 10 lixos da praia', meta: 10, ev: 'lixo' },
  { id: 'surf40', txt: 'Faça 40 pontos no surf da Guaibura', meta: 1, ev: 'surf40' },
  { id: 'carang15', txt: 'Faça 15 pontos na caça aos caranguejos', meta: 1, ev: 'carang15' },
  { id: 'corrida', txt: 'Termine a corrida de bike da orla', meta: 1, ev: 'corrida' },
  { id: 'perfeito', txt: 'Faça 30 pontos no frescobol', meta: 1, ev: 'fresco30' },
  { id: 'checkup', txt: 'Faça um check-up no Posto de Saúde', meta: 1, ev: 'checkup' },
];
const DICAS = [
  'Dizem que tem conchas escondidas na areia… procura brilho!',
  'Já foi ver o Monazito na Areia Preta? Ele brilha!',
  'Comenta teu nome e profissão no Instagram da @guaraparipixel que tu ganha casa aqui.',
  'O Radium reabriu todo reformado! Mas de madrugada uma janela ainda acende sozinha…',
  'Tem bike de graça nos bicicletários da orla. Só pegar!',
  'Lá no Haras, entre Setiba e Santa Mônica, dá pra cavalgar na areia.',
  'Já pescou aqui? Tem gente que jura que viu um Marlim azul…',
  'Os caramelos da orla foram pro Pet Shop, perto da Câmara. Já adotou o seu?', 'Andou de VLT? De Setiba a Meaípe vendo o mar!', 'O trenzinho turístico sai da entrada da cidade.',
  'Os carros perto da Rodovia do Sol tão com a chave na ignição. Cidade honesta!',
  'Frescobol na areia é patrimônio. Quantas rebatidas tu faz?',
];

const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); scheduleSave(); } catch {} },
};
const hojeKey = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const dist = (a,b) => a&&b?Math.hypot(a.x-b.x,a.y-b.y):Infinity;

export class Jogo {
  constructor(refs, ui) {
    this.ui = ui; this.aviacao = airState(ls.get('gp_aviacao', {})); this.festival = festivalState(ls.get('gp_festival', {})); this.eco = new Economia(refs.world, ui); this.bicos = new Bicos(); this.carreira = new Carreira(); this.quests = new Quests(ui); this.policia = new Policia(this); this.setRefs(refs);
    this.questAlvo = () => this.quests.alvo(this.ctxQuest(), this.city.moradores, this.gente);
    this.on = false; this.p = null; this.alvo = null; this.keys = new Set(); this.joy = { x: 0, y: 0 }; this.run = false;
    this.album = new Set(ls.get('gp_album', []));
    this.conchasPegas = new Set(ls.get('gp_conchas', []));
    this.peixes = ls.get('gp_peixes', {});
    this.frescoBest = ls.get('gp_fresco', 0);
    this.pet = ls.get('gp_pet', null);
    this.dia = ls.get('gp_missoes', null);
    if (!this.dia || this.dia.d !== hojeKey() || !Array.isArray(this.dia.ids) || !this.dia.ids.every(id => MISSOES.some(m => m.id === id))) this.novoDia();
    this.bairrosHoje = new Set(this.dia.bairros || []);
    this.visto = new Set(); this.visitados=new Set(ls.get('gp_visitados',[]));this.casasVistas=new Set(ls.get('gp_casas_vistas',[])); this.fx = []; this.audio = null; this.trilha = []; this.dentro = null; this.bateuEm = 0;
    this.mudo = ls.get('gp_mudo', false);
    this.praias = new Set(ls.get('gp_praias', [])); this.bichos = ls.get('gp_bichos', {}); this.tesouro = ls.get('gp_tesouro', false);this.pistaTesouro=!!ls.get('gp_pista_tesouro',false);
    this.ilhaDia = ls.get('gp_ilhadia', null); if (!this.ilhaDia || this.ilhaDia.d !== hojeKey()) this.ilhaDia = { d: hojeKey(), pocas: [], naufragio: false, farol: false, mirante: false };
    this.ilhasGer = {};
    this.repararMissoes();
  }
  setRefs({ world, gente, live, city }) {
    this.w = world; this.gente = gente; this.live = live; this.city = city;
    // píer de madeira em Perocão (sai da areia e entra no mar)
    { const y = 79, x0 = (world.coast[y] + SAND_W - 1) * TS; this.pier = { x0, x1: x0 + 9 * TS, y0: y * TS + 1, y1: y * TS + 7, ponta: { x: x0 + 9 * TS - 4, y: y * TS + 4 } }; }
    this.mirante = { x: 62 * TS + 4, y: 87 * TS + 6 };
    this.npcs = pisteiros(world, this.pier); this.buracos = buracos(world); this.cavados = new Set(ls.get('gp_buracos', []));
    // pontos dos mini-games no mapa
    const areia = y => ({ x: (world.coast[y] + SAND_W / 2) * TS, y: y * TS + 4 });
    this.spotsJogo = { jet: {...areia(132),nome:'Jet ski'}, surf: { ...areia(184), nome: 'Escolinha de Surf' }, carang: { ...areia(157), nome: 'Toca dos caranguejos' }, corrida: { x: (world.coast[104] - 1) * TS, y: 104 * TS + 4, nome: 'Largada da corrida' } };
    this.cps = [113, 118, 123, 128, 133, 138].map(y => ({ x: (world.coast[y] - 1) * TS + 4, y: y * TS + 4 }));
    this.recordes = ls.get('gp_recordes', { peixe: {} });
    this.conchas = this.gerarConchas(); this.eco?.setWorld(world);
    if (!this.pt||this._pointsWorld!==world){const old=this.pt,next=gerarPontos(world);if(old&&this.on){next.carros=old.carros.filter(c=>this.livre(c.x,c.y,'carro'));next.cavalos=old.cavalos.filter(c=>this.livre(c.x,c.y,'cavalo'));}this.pt=next;this._pointsWorld=world;this.showroom=showroomPoint(world);}
  }

  // ---------- missões do dia ----------
  novoDia() {
    const r = rng(hashStr('missoes' + hojeKey())), pool = MISSOES.filter(m=>m.ev!=='concha'||(this.conchasPegas?.size||0)+m.meta<=N_CONCHAS), esc = [];
    while (esc.length < 3 && pool.length) { const m = pool.splice(Math.floor(r() * pool.length), 1)[0]; if (!esc.some(e => e.ev.split(':')[0] === m.ev.split(':')[0])) esc.push(m); }
    this.dia = { d: hojeKey(), ids: esc.map(m => m.id), prog: {}, feitas: [], bairros: [] }; ls.set('gp_missoes', this.dia);
  }
  substituirDiaria(id) {
    const replacement=selectReplacement(MISSOES,this.dia,id,hashStr(this.dia.d+id),m=>m.ev!=='concha'||this.conchasPegas.size+m.meta<=N_CONCHAS);
    if (!replacement) return false;
    this.dia.ids=this.dia.ids.map(old=>old===id?replacement.id:old);
    if (this.dia.foco===id) this.dia.foco=replacement.id;
    this.dia.changed=true;
    this.salvarDia();
    this.ui.hud();
    return true;
  }
  salvarDia(){ls.set('gp_missoes',this.dia);}
  missoes() { return this.dia.ids.map(id => MISSOES.find(m => m.id === id)).filter(Boolean).map(m => ({ ...m, n: Math.min(m.meta, this.dia.prog[m.id] || 0), ok: this.dia.feitas.includes(m.id) })); }
  journal(){return diaryStats(ls.get('gp_diario_cidade',{}));}
  journalMark(id){
    if(!id)return;const before=this.journal();if(before.today.includes(id))return;
    ls.set('gp_diario_cidade',recordDiary(ls.get('gp_diario_cidade',{}),id));scheduleSave();
    if(this.journal().today.length===5)this.ui.toast('🌟 Dia completo no Diário da Cidade!');
  }
  evento(ev) {
    const festival = festivalAdvance(this.festival, ev);
    if (festival) {
      this.saveFestival(festival.state);
      if (festival.complete) {
        this.prog?.ganhar(35, 45, 'Festival da Orla · ' + festival.task.name);
        this.ui.banner('Carimbo do festival!', festival.task.name);
      }
    }
    this.journalMark(activityForEvent(ev));
    for (const r of this.quests.evento(ev)) {
      const q = QID[r.id], dono = this.quests.doador(q, this.city.moradores);
      setTimeout(() => this.ui.toast(r.fimPassos ? `📜 ${q.titulo}: pronto! Volte pra falar com @${dono?.u || 'quem te pediu'} ❓` : `📜 ${q.titulo}: ✅ ${r.passo.txt}`), 700);
      if (r.fimPassos) this.som('missao');
    }
    { const [et, ed] = ev.split(':'); if ((et === 'foto' || et === 'visita') && ed && this.bicos?.evento(et, ed)) setTimeout(() => this.ui.toast('📜 Etapa do bico feita! Agora volte e conte pro morador.'), 600); }
    for (const m of this.missoes()) {
      if (m.ok) continue;
      const [tipo, det] = m.ev.split(':'), [et, ed] = ev.split(':');
      if (tipo !== et || (det && !(ed || '').split('|').includes(det))) continue;
      this.dia.prog[m.id] = (this.dia.prog[m.id] || 0) + 1;
      if (this.dia.prog[m.id] >= m.meta) {
        this.dia.feitas.push(m.id); this.som('missao'); this.prog?.ganhar(60, 30, '✅ Missão'); setTimeout(() => this.evento('missao_dia'), 50);
        if (this.dia.feitas.length === this.dia.ids.length) this.prog?.ganhar(100, 60, '🏆 Dia completo');
        this.ui.banner(this.dia.feitas.length === this.dia.ids.length ? '🏆 Todas as missões de hoje!' : '✅ Missão cumprida!', m.txt);
      }
    }
    ls.set('gp_missoes', this.dia); this.ui.hud();
  }

  saveFestival(state) {
    this.festival = festivalState(state);
    ls.set('gp_festival', this.festival);
  }
  festivalPlace(id) {
    if (id === 'fresco') return this.beira(false);
    if (id === 'palco') return { x: (this.w.coast[126] - 1) * TS + 4, y: 126 * TS + 4 };
    if (id === 'feira') return this.w.social?.praca && { x: this.w.social.praca.cx, y: this.w.social.praca.cy + 6 };
    return this.eco.lg[id];
  }
  festivalTarget() {
    const task = FESTIVAL.find(stage => stage.id === this.festival.active);
    if (!task) return null;
    const place = this.festivalPlace(task.id === 'entrega' && this.festival.carrying ? 'feira' : task.place);
    return place ? { ...place, label: task.id === 'entrega' && this.festival.carrying ? 'Entregar na praça' : task.name, missao: true } : null;
  }
  festivalAction(type) {
    const { festival, p } = this;
    if (this.dentro || this.ilha || p.modo !== 'pe') return false;
    if (festival.active === 'entrega') {
      const target = this.festivalTarget();
      if (!target || dist(target, p) > 16) return false;
      if (type === 'festivalPickup' && !festival.carrying) {
        this.saveFestival({ ...festival, carrying: true });
        this.ui.toast('📦 Encomenda retirada. Entregue na praça.');
        return true;
      }
      if (type === 'festivalDrop' && festival.carrying) {
        this.evento('festival:entrega');
        this.ui.toast('📦 Encomenda entregue.');
        return true;
      }
    }
    return false;
  }

  gerarConchas() {
    const rows = []; for (let y = 2; y < MAP_H - 2; y++) if (this.w.sandW[y] > 0 && !isRocky(y)) rows.push(y);
    const out = [], r = rng(777);
    for (let i = 0; i < N_CONCHAS; i++) { const y = rows[Math.floor(r() * rows.length)];
      out.push({ id: i, x: (this.w.coast[y] + 0.4 + r() * (SAND_W - 0.8)) * TS, y: y * TS + 2 + r() * 4, c: pick(r, ['#F7B2AD', '#FFE8D6', '#FFD166', '#FFFFFF']) }); }
    return out;
  }

  // ---------- começar ----------
  start(eu,privilegio=false) {
    // só joga como morador quem entrou com o @ (o servidor confirma qual @ é desta conta)
    let meu = null; try { meu = JSON.parse(localStorage.getItem('gp_arroba') || 'null'); } catch {}
    if (eu.u && eu.u !== meu?.u) { const legacy = this.city.moradores.find(m => m.u === eu.u); eu = { nome: legacy?.n || 'Visitante', v: eu.v || 0 }; }
    this.eu = eu;this._tourCache=null;this._tourTarget=null;this._tourTargetAt=0; ls.set('gp_eu', eu);
    let x, y, nome, look;
    const m = eu.u && this.city.moradores.find(mm => mm.u === eu.u);
    this.morador=m||null;this.fundador=!!privilegio&&m?.u==='o.yagoporto';if(this.prog)this.prog.fundador=this.fundador;if(this.carreira)this.carreira.fundador=this.fundador;
    if (m) this.carreira.inicial(m);
    if (m) { nome = '@' + m.u; look = m.look || outfitOf(m); if (m.home) { x = m.home.x * TS + 8; y = m.home.y * TS + 15; } }
    else {
      nome = eu.nome || 'Visitante';
      const r = rng(hashStr(nome) + (eu.v || 0));
      look = { ...lookPadrao(), skin: pick(r, SKIN), shirt: pick(r, SHIRTS), hair: pick(r, ['#1B1B1B', '#3B2A1E', '#6B4423', '#E8C35A']), hs: pick(r, ['curto', 'longo', 'coque', 'cacheado', 'blackpower']), hatT: r() < 0.35 ? 'bone' : 'nenhum' };
    }
    // visual salvo neste aparelho (por identidade: o seu @ ou visitante)
    const salvos = ls.get('gp_looks', {}), chave = m ? '@' + m.u : 'visitante';
    if (salvos[chave]) look = normalizarLook(salvos[chave]);
    else if (!m) { const antigo = normalizarLook(ls.get('gp_look', null)); if (antigo) look = antigo; }
    look=cleanSupport(m?.u,restaurarPresente(m?.u,normalizarLook(look)));if(this.fundador&&look.skinPresente==='naruto')look=lookNaruto(look);
    look=restoreCatGift(m?.u,look);
    if(skinLegada(m?.u)||look?.catGiftV===1){salvos[chave]=look;ls.set('gp_looks',salvos);}
    if (x == null || !this.livre(x, y, 'pe')) { const yy = 123; x = (this.w.coast[yy] - 1) * TS + 4; y = yy * TS + 4; }
    const pos = ls.get('gp_pos', null);
    if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)) {
      if (this.livre(pos.x,pos.y,'pe')) { x = pos.x; y = pos.y; }
      else if (this.w.airport && airportBlocked(pos.x,pos.y)) ({ x,y } = AIR_STATIONS.solo);
    }
    this.jetRetorno=null;this.jetCircuit=null;this.jetTrial=null;this.p = { x, y, vx: 0, vy: 0, ang: 0, look, nome, moving: false, nadando: false, modo: 'pe', veic: null };
    this.trilha = []; this.rota = []; this.run=!!this.fundador; this.on = true; this.alvo = this.alvoFixo = null; this._routeGoal=null;this._routeRetry=0;this.driveStyle=driveMode(ls.get('gp_drive_style','easy'));this.dentro = null; this.policia.restaurar(); this.ui.hud();
  }
  stop() { this.fimPasseio(false);if(this.mozerDelivery)this.encerrarEntregaMozer(false);this.policia?.cancelarPerseguicao({ preserve: true }); if (this.dentro) this.sairDeCasa(); if (this.ilha) this.sairIlha(true); if(this.p)ls.set('gp_pos',this.p.modo==='jet'?(this.jetRetorno||this.spotsJogo.jet):{x:this.p.x,y:this.p.y});this.on = false; this.alvo = null; this.rota=[];this.corrida=null; this.keys.clear(); this.joy = { x: 0, y: 0 }; }
  setLook(l) {
    if(!this.p)return;let clean=cleanSupport(this.morador?.u,visualPresente(this.morador?.u,l));if(skinLegada(this.morador?.u))clean.legacySkinV='34';if(this.fundador&&clean.skinPresente==='naruto')clean=lookNaruto(clean);this.p.look=clean;l=clean;
    const salvos = ls.get('gp_looks', {}); salvos[this.morador ? '@' + this.morador.u : 'visitante'] = l; ls.set('gp_looks', salvos);
  }

  salvarAviacao(value) { this.aviacao = airState(value); ls.set('gp_aviacao',this.aviacao); }

  viajarOnibus(origem,destino){if(!this.on||this.passeio||this.mozerDelivery||this.dentro||this.ilha||this.corrida||this.p.modo==='jet')return false;const b=viagemValida(this.w.paradas||[],origem,destino,this.p);if(!b||!this.livre(b.x,b.y,'pe'))return false;this.p.x=b.x;this.p.y=b.y;this.p.vx=this.p.vy=0;this.p.moving=false;this.p.nadando=false;this.stopRoute(false);this.keys.clear();this.joy={x:0,y:0};this.trilha=[];this.resumeDestination();ls.set('gp_pos',{x:b.x,y:b.y});this.ui.hud();return true;}
  // ---------- colisão ----------
  tile(x, y) { return this.w.get(Math.floor(x / TS), Math.floor(y / TS)); }
  livre(x, y, modo = this.p?.modo || 'pe') {
    if(!Number.isFinite(x)||!Number.isFinite(y))return false;
    const pr = this.pier; if (pr && x >= pr.x0 && x <= pr.x1 && y >= pr.y0 && y <= pr.y1) return modo === 'pe' || modo === 'bike';
    if(modo==='jet')return marJet(this.w,x,y);
    if(bloqueioSocial(this.w.social,x,y)||(this.w.airport&&airportBlocked(x,y)))return false;
    const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return false;
    if (!terreno(modo, this.w.get(tx, ty))) return false;
    const id = this.w.lotMap[ty * MAP_W + tx];
    if (id >= 0 && this.w.lots[id].moradores?.length) { const ly = y - this.w.lots[id].y * TS; if (ly < 14 || modo === 'carro') return false; }
    for (const l of LANDMARKS) if (BLOQUEIA.has(l.id) && x >= l.x * TS && x < (l.x + l.w) * TS && y >= l.y * TS && y < (l.y + (l.bh ?? l.h)) * TS - 3) return false;
    return true;
  }

  input() {
    let dx = 0, dy = 0; const k = this.keys;
    if (k.has('ArrowLeft') || k.has('a')) dx -= 1; if (k.has('ArrowRight') || k.has('d')) dx += 1;
    if (k.has('ArrowUp') || k.has('w')) dy -= 1; if (k.has('ArrowDown') || k.has('s')) dy += 1;
    if (this.joy.x || this.joy.y) { dx = this.joy.x; dy = this.joy.y; }
    const pos = this.dentro ? this.dentro.p : this.ilha ? this.ilha.p : this.p;
    if (dx || dy) { this.alvo = null; this.rota = []; this._routeGoal=null; }
    else if (this.alvo) {
      if (Math.hypot(this.alvo.x - pos.x, this.alvo.y - pos.y) < (this.dentro ? .45 : 3)) {
        this.alvo = this.rota?.shift() || null;
      }
      if (this.alvo) { const ax = this.alvo.x - pos.x, ay = this.alvo.y - pos.y, d = Math.hypot(ax, ay); if (d > 0.01) { dx = ax / d; dy = ay / d; } }
    } else this.rota = [];
    const len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; }
    return { dx, dy, len: Math.min(1, len) };
  }

  // ---------- passo ----------
  gesto(id,ocupados=[]){
    if(!this.on||this.ilha||this.corrida||!gestoValido(id)||!canGesture(this.morador?.u,id))return false;
    const D=this.dentro,p=D?D.p:this.p;
    if(D?(D.posto||D.qg||id==='sit'):(p.modo!=='pe'||p.nadando))return false;
    if(id==='sit'){const q=bancoPerto(this.w.social,p,ocupados);if(!q)return false;p.x=q.x;p.y=q.y;}
    if(D){D.rest=null;}this.stopRoute(false);this.keys.clear();this.joy={x:0,y:0};p.moving=false;p.gesto=id;p.gestoInicio=Date.now();p.gestoAte=p.gestoInicio+GESTOS[id].ms;p.gestoSeq=(Number(p.gestoSeq)||0)+1;return true;
  }
  stopGesture(){const D=this.dentro,p=D?D.p:this.p;if(!p)return;if(D)D.rest=null;p.gesto=null;p.gestoInicio=0;p.gestoAte=0;}
  update(dt, t) {
    if (!this.on) return;
    if(this.dia.d!==hojeKey()){this.novoDia();this.bairrosHoje=new Set();this.visto.clear();this.banhou=this.dirigiu=this.pedalou=this.cavalgou=this.achouMonazito=false;this.eco.atualizarDia();this.ilhaDia={d:hojeKey(),pocas:[],naufragio:false,farol:false,mirante:false};}
    dt = Math.max(0,Math.min(dt, 0.05));this.t=t;
    if(this.passeio&&(this.dentro||this.ilha||this.corrida))this.fimPasseio(false);
    if (this.dentro) return this.updateDentro(dt, t);
    if (this.ilha) return this.updateIlha(dt, t);
    if(this.passeio){this.alvo=null;this.rota=[];this.p.vx=this.p.vy=0;this.p.moving=false;return this.ui.prompt();}
    const p = this.p, { dx, dy, len } = this.input(), M = MODOS[p.modo];
    if (this.corrida?.elapsed < 0) { this.passoCorrida(t, dt); return; }
    if(len||p.modo!=='pe'||p.nadando||!gestoAtual(p))p.gesto=null;
    const correndo = p.modo === 'pe' && (this.run || this.keys.has('Shift'));
    const via=this.w.vias?.[Math.floor(p.y/TS)*MAP_W+Math.floor(p.x/TS)];
    const fac = (p.modo==='carro'&&via===2?1:p.modo==='bike'&&via===4?1.12:terreno(p.modo,this.tile(p.x,p.y))) || 0.3;
    const car=p.modo==='carro'?perfilCarro(p.veic?.proprio):null;const transport=p.modo==='bike'&&!p.veic?.proprio&&!this.corrida ? .72 : 1;
    const routeSpeed=this.alvo&&!this.corrida?Math.min(1,Math.max(.18,Math.hypot(this.alvo.x-p.x,this.alvo.y-p.y)/(p.modo==='pe'?10:18))):1;
    const chakra=modoFundador(this.fundador,p.modo,this.corrida,p.nadando||this.tile(p.x,p.y)===T.SHALLOW,this.alvo);const max=(chakra?(correndo?120:55):(correndo?M.run:car?car.max:M.max))*fac*transport*routeSpeed;
    if(car){const v=driveVelocity(p,{dx,dy},car,dt,{mode:this.driveStyle,terrain:fac,routeFactor:routeSpeed,routeDistance:this.alvo?dist(this.alvo,p):null,brake:this.keys.has(' '),free:(x,y)=>this.livre(x,y,'carro')});p.vx=v.vx;p.vy=v.vy;}
    else{const b=1-Math.exp(-M.k*(len?1:1.6)*dt);p.vx+=(dx*max-p.vx)*b;p.vy+=(dy*max-p.vy)*b;}
    const sp = Math.hypot(p.vx, p.vy);
    if(!car&&sp>4)p.ang=Math.atan2(p.vy,p.vx);
    p.moving = sp > 6;
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    let bateu = false;
    const veic = p.modo === 'carro' || p.modo === 'cavalo' || p.modo==='moto';
    // quina: se bater de raspão, escorrega pro lado livre em vez de travar (a pé e de bike)
    const quina = (ok, eixo) => { if (veic) return false; for (const o of [2, -2, 4, -4]) { const qx = eixo === 'x' ? nx : p.x + o, qy = eixo === 'x' ? p.y + o : ny;
      if (ok(qx, qy)) { const passo = Math.sign(o) * Math.min(Math.abs(o), 45 * dt); if (eixo === 'x') { if (this.livre(p.x, p.y + passo)) p.y += passo; } else if (this.livre(p.x + passo, p.y)) p.x += passo; return true; } } return false; };
    const segmento=(x0,y0,x1,y1)=>{const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/2));for(let k=1;k<=n;k++)if(!this.livre(x0+(x1-x0)*k/n,y0+(y1-y0)*k/n))return false;return true;};
    const wasRouting=!!this.alvo, oldX=p.x, oldY=p.y;
    if(car){
      const result=moveCar(p,dt,(x,y)=>this.livre(x,y,'carro'),this.driveStyle);
      p.x=result.x;p.y=result.y;p.vx=result.vx;p.vy=result.vy;p.moving=Math.hypot(p.vx,p.vy)>2;
      p.ang=steeringAngle(p.ang,p.vx,p.vy,dt,this.driveStyle);bateu=result.impact>80&&this.driveStyle==='sport';
      if(result.blocked&&this.alvo&&Math.hypot(p.x-oldX,p.y-oldY)<.2){this.alvo=null;this.rota=[];}
    }else{
      if (segmento(p.x,p.y,nx,p.y)) p.x = nx; else if (!quina((x, y) => this.livre(x, y), 'x')) { bateu = veic && Math.abs(p.vx) > 60; p.vx *= veic ? -0.35 : 0; if (this.alvo) {this.alvo=null;this.rota=[];} }
      if (segmento(p.x,p.y,p.x,ny)) p.y = ny; else if (!quina((x, y) => this.livre(x, y), 'y')) { bateu = bateu || (veic && Math.abs(p.vy) > 60); p.vy *= veic ? -0.35 : 0; if (this.alvo) {this.alvo=null;this.rota=[];} }
    }
    if(wasRouting&&!this.alvo&&this._routeGoal&&this._routeRetry<2&&!this.corrida){const g=this._routeGoal;this._routeRetry++;this.rotaAte(g.x,g.y,true);}
    if(!this.alvo&&!this.rota.length)this._routeGoal=null;
    if(this.alvoFixo&&dist(this.alvoFixo,p)<(this.alvoFixo.ponto==='casa'?6:8)){const d=this.alvoFixo;if(!d.bus&&!this.mozerDelivery)this.alvoFixo=null;else this._routeGoal=null;if(this._lastArrival!==d){this._lastArrival=d;this.ui.chegou?.(d);}}
    if (bateu && t - this.bateuEm > 1.2) { this.bateuEm = t; if(this.mozerDelivery)this.mozerDelivery.hits++;this.som('batida'); this.ui.shake(); if (p.modo === 'carro') this.ui.toast('💥 Opa! Dirija com cuidado em Guarapari Pixel.'); }
    // trilha pro caramelo seguir
    if (p.moving) { this.trilha.push({ x: p.x, y: p.y }); if (this.trilha.length > 40) this.trilha.shift(); }
    // caramelo: corre atrás de você (mola), fica do lado quando você para e olha pra onde você vai
    if (this.pet) { const q = this.petPos ||= { x: p.x - 9, y: p.y + 2, dir: 1, moving: false };
      if (Math.abs(p.vx) > 4) q.lado = p.vx > 0 ? -1 : 1;
      const alvo = { x: p.x + (q.lado || -1) * 9, y: p.y + 3 }, dx = alvo.x - q.x, dy = alvo.y - q.y, d = Math.hypot(dx, dy);
      if (d > 80) { q.x = alvo.x; q.y = alvo.y; }
      else if (d > 1.5) { const v = Math.min(d * 5, d > 25 ? 95 : 60) * dt; q.x += dx / d * v; q.y += dy / d * v; }
      q.moving = d > 2.5; if (Math.abs(dx) > 1) q.dir = dx > 0 ? 1 : -1; else if (!q.moving) q.dir = p.x >= q.x ? 1 : -1; }
    if (p.modo === 'pe' && p.moving) p.stride = ((p.stride || 0) + Math.hypot(p.x - oldX, p.y - oldY) * .42) % (Math.PI * 2);
    p.nadando = p.modo==='pe'&&this.tile(p.x, p.y) === T.SHALLOW;
    if (p.nadando && !this.banhou) { this.banhou = true; this.evento('banho'); this.ui.toast('🌊 Que água boa! Banho de mar tomado.'); }
    if (this.corrida) this.passoCorrida(t, dt);
    if (p.modo === 'cavalo' && !this.cavalgou) { const h = this.pt.haras; if (p.x < h.x - 10 || p.x > h.x + h.w + 10 || p.y < h.y - 10 || p.y > h.y + h.h + 10) { this.cavalgou = true; this.evento('cavalo'); } }
    if (p.modo === 'carro' && sp > 28 && !this.dirigiu) { this.dirigiu = true; this.evento('carro'); }
    if (p.modo === 'bike' && sp > 24 && !this.pedalou) { this.pedalou = true; this.evento('bike'); }
    if(p.modo==='jet'){this.passoJet(dt);this.ui.prompt();return;}
    // conchas
    for (const c of this.conchas) {
      if (this.conchasPegas.has(c.id) || Math.abs(c.x - p.x) > 7 || Math.abs(c.y - p.y) > 7) continue;
      this.conchasPegas.add(c.id); ls.set('gp_conchas', [...this.conchasPegas]); this.som('concha');
      this.fx.push({ x: c.x, y: c.y, t0: t }); this.evento('concha'); this.prog?.ganhar(15, 10, '🐚 Concha');
      const n = this.conchasPegas.size;
      this.ui.toast(n >= N_CONCHAS ? `🐚 TODAS as ${N_CONCHAS} conchas! Você é lenda da orla.` : `🐚 Concha ${n}/${N_CONCHAS}!`);
    }
    // lixo na praia: passou por cima, recolheu
    { const l = this.eco.recolher(p.x, p.y); if (l) { this.som('oi'); this.fx.push({ x: l.x, y: l.y, t0: t }); this.evento('lixo'); this.prog?.ganhar(2, 2, '🧹 Lixo recolhido');
      if (!this.tutLixo) { this.tutLixo = true; this.ui.tutorial('lixo'); } } }
    // lugares e bairros
    const tx = p.x / TS, ty = p.y / TS;
    for (const l of LUGARES) {
      if (tx < l.x - 1.5 || tx > l.x + l.w + 1.5 || ty < l.y - 1.5 || ty > l.y + l.h + 1.5) continue;
      if (!this.visto.has(l.id)) { this.visto.add(l.id); this.evento('visita:' + l.id); this.ui.lugar(l); if(!this.visitados.has(l.id)){this.visitados.add(l.id);ls.set('gp_visitados',[...this.visitados]);this.prog?.ganhar(8,3,'');}
        if(l.praia)this.evento('praia');
        if (l.praia && !this.praias.has(l.id)) { this.praias.add(l.id); ls.set('gp_praias', [...this.praias]); this.prog?.ganhar(30, 25, `📖 Guia de Praias: ${this.praias.size}/${PRAIAS.length}`);
          if (this.praias.size === PRAIAS.length) { this.prog?.ganhar(300, 400, '📖 GUIA DE PRAIAS COMPLETO'); this.ui.banner('📖 Guia de Praias completo!', 'Você conhece todas as praias de Guarapari Pixel'); } } }
    }
    const bq = this.bairroAqui();
    if (bq && !this.bairrosHoje.has(bq.id)) { this.bairrosHoje.add(bq.id); this.dia.bairros = [...this.bairrosHoje]; this.prog?.ganhar(10, 5, ''); this.evento('bairro'); this.ui.toast(`📍 Você chegou em ${bq.nome}`); }
    const cr = this.live.crab;
    if (cr && dist(cr, p) < 12 && !this.achouMonazito) { this.achouMonazito = true; this.evento('monazito'); }
    this.policia.update(dt, t);
    this.ui.prompt();
  }

  bairroAqui() {
    const tx = this.p.x / TS, ty = this.p.y / TS;
    return BAIRROS.find(b => b.id !== 'outros' && b.bx0 != null && tx >= b.bx0 - 1 && tx <= b.bx1 + 1 && ty >= b.by0 - 1 && ty <= b.by1 + 1) || null;
  }
  ondeEstou() {
    if (this.dentro?.mozer) return {nome:'Pizzaria Pixel',id:'mozer'};
    if (this.dentro?.aero) return {nome:'Terminal Costa do Sol',id:'aeroporto'};
    if (this.dentro?.brigada) return QUARTEL;
    if (this.dentro?.posto) return { nome: 'Posto de Saúde', id: 'posto-saude' };
    if (this.dentro?.qg) return { nome: 'QG da Polícia', id: 'qg-policia' };
    if (this.dentro) return { nome: `Casa de @${this.dentro.dono.u}`, id: 'casa' };
    if (this.ilha) return { nome: this.ilha.il.def.nome, id: this.ilha.il.id };
    const tx = this.p.x / TS, ty = this.p.y / TS;
    if (inAirport(tx,ty)) return { nome:AIRPORT.name,id:'aeroporto' };
    if(dist(this.p,QUARTEL_PORTA)<=13)return QUARTEL;
    const l = LUGARES.find(l => tx >= l.x - 2 && tx <= l.x + l.w + 2 && ty >= l.y - 2 && ty <= l.y + l.h + 2);
    if (l) return { nome: l.nome, id: l.id };
    const h = this.pt.haras; if (this.p.x > h.x - 8 && this.p.x < h.x + h.w + 8 && this.p.y > h.y - 8 && this.p.y < h.y + h.h + 8) return { nome: 'Haras de Guarapari', id: 'haras' };
    const b = this.bairroAqui(), areia = [T.SAND, T.BLACK, T.SHALLOW].includes(this.tile(this.p.x, this.p.y));
    const perto = b || BAIRROS.filter(x => x.lado === 'leste').find(x => ty >= x.y0 - 4 && ty <= x.y1 + 4);
    if (areia) return { nome: `Praia ${perto ? 'de ' + perto.nome : 'de Guarapari'}`, id: 'praia' };
    return { nome: perto ? perto.nome : 'Guarapari Pixel', id: perto?.id || '' };
  }

  // ---------- o que dá pra fazer aqui ----------
  dogPos(d, t) { return cachorroNoQuintal(d, t); } // os caramelos moram no Pet Shop
  // jeito do seu pet: senta quando você para e cochila se você demora
  jeitoPet(t, andando) { const p = this.pet; if (andando || this._petDesde == null || t < this._petDesde) this._petDesde = t; const s = t - this._petDesde, feliz = t < (this._petFeliz || 0), a = p.acessorio;
    return { id: p.id, pose: feliz || s > 2.5 && s < 16 ? 'senta' : s >= 16 ? 'dorme' : 'pe', feliz, acessorio: a === 'nada' || (a === 'gorro' && !natalAberto()) ? '' : a }; }
  salvarPet() { ls.set('gp_pet', this.pet); scheduleSave(); }
  adotar(d) {
    const antes = this.pet, nova = !ls.get('gp_adotou', 0) && !antes;
    this.pet = { id: d.id, nome: d.nome, cor: d.cor, ...(antes?.tem ? { tem: antes.tem, acessorio: antes.acessorio } : {}) }; this.petPos = null; this._petFeliz = (this.t || 0) + 5; this.salvarPet(); ls.set('gp_adotou', 1);
    if (nova) this.prog?.ganhar(50, 0, '🐶 Adoção'); this.som('missao'); this.ui.banner('🐶 Você adotou o ' + d.nome + '!', 'Agora ele vai junto com você pra todo lado.'); this.evento('adotar');
  }

  // ---------- VLT e trenzinho turístico ----------
  trilhos() { return this.linhas ||= criarLinhas(this.w); }
  paradaTrilho(id) { let m = null, d = 13; for (const q of this.trilhos()[id].paradas) { const k = dist(q, this.p); if (k < d) { d = k; m = q; } } return m; }
  embarcar(id, origem, destino) {
    const linha = this.trilhos()[id], aqui = this.paradaTrilho(id);
    if (!this.on || this.passeio || this.mozerDelivery || this.dentro || this.ilha || this.corrida || this.policia.ativa || this.p.modo !== 'pe' || aqui?.id !== origem || !linha.chamar(origem, destino)) return false;
    const v = linha.viagem, f = linha.fechada, L = linha.L, total = f ? ((v.destino.s - v.origem.s) % L + L) % L : Math.abs(v.destino.s - v.origem.s);
    this.passeio = { linha, origem: v.origem, destino: v.destino, total, fala: '', ditas: new Set(), embarcado: false };
    this.stopRoute(false); this.keys.clear(); this.joy = { x: 0, y: 0 }; this.p.gesto = null; this.som('motor'); this.ui.prompt(); return true;
  }
  passoTrilhos(t) { // chamado a cada quadro pelo desenho
    const { vlt, trem } = this.trilhos(); vlt.passo(t); trem.passo(t); tremNoTransito(trem, this.live?.traffic);
    const R = this.passeio; if (!R) return; const V = R.linha.viagem;
    if (!V || !this.on) return this.fimPasseio(false);
    if (V.fase === 'viagem') {
      if (!R.embarcado) { R.embarcado = true; this.som('oi'); this.ui.prompt(); }
      const q = R.linha.pos(R.linha.s); this.p.x = q.x; this.p.y = q.y;
      for (const [id, x, y, txt] of FALAS[R.linha.id]) if (!R.ditas.has(id) && Math.hypot(q.x - x, q.y - y) < 62) { R.ditas.add(id); R.fala = txt; }
    } else if (V.fase === 'chegou') return this.fimPasseio(true);
    this.ui.passeio?.({ linha: R.linha, destino: R.destino, fase: V.fase, fala: R.fala, k: V.fase === 'viagem' ? Math.max(0, Math.min(1, 1 - Math.abs(R.linha.falta(V.destino.s)) / R.total)) : 0 });
  }
  fimPasseio(chegou) {
    const R = this.passeio; if (!R) return; this.passeio = null; R.linha.cancelar(); this.ui.passeio?.(null); if (!this.p) return;
    if (R.embarcado || chegou) { const q = chegou ? R.destino : R.origem; let x = q.x, y = q.y;
      busca: for (let r = 0; r <= 24 && !this.livre(x, y, 'pe'); r += 4) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, xx = q.x + Math.cos(a) * r, yy = q.y + Math.sin(a) * r; if (this.livre(xx, yy, 'pe')) { x = xx; y = yy; break busca; } }
      this.p.x = x; this.p.y = y; this.p.vx = this.p.vy = 0; this.p.nadando = false; this.trilha = []; this.petPos = null; ls.set('gp_pos', { x, y }); }
    if (chegou) { this.som('missao'); this.ui.toast(`${R.linha.emoji} Você chegou: ${R.destino.nome}!`); const hj = hojeKey(), d = ls.get('gp_passeios', {}), v = d.d === hj ? d : { d: hj };
      if (!v[R.linha.id]) { v[R.linha.id] = 1; ls.set('gp_passeios', v); this.prog?.ganhar(30, 15, `${R.linha.emoji} Passeio do dia`); } this.evento(R.linha.id); }
    this.ui.prompt(); this.ui.hud();
  }
  natalCidade() { const raw = ls.get('gp_natal26_cidade', []); return Array.isArray(raw) ? [...new Set(raw.filter(x => /^cidade26-[0-9]$/.test(x)))] : []; }
  perto(){return this.acoesPerto()[0]||null;}
  acoesPerto(manualId=null){const actions=[...this._acoesPerto()];const manual=manualId?this.acaoPonto(manualId):null;return ordenarAcoes(actions,manual?{...manual,pontoId:manualId}:null);}
  *_acoesPerto(){
    if(!this.on)return;const p=this.p,t=this.t||0;
    if(this.mozerDelivery){if(dist(p,this.mozerDelivery.target)<=8&&Math.hypot(p.vx,p.vy)<15)yield {tipo:'mozerDeliver',label:'📦 Entregar pizza a @'+String(this.mozerDelivery.cliente?.u||'cliente')};yield {tipo:'mozerCancel',label:'✕ Cancelar entrega'};return;}
    if(this.passeio){yield {tipo:'passeioFim',label:this.passeio.embarcado?'⏩ Chegar logo':'✕ Desistir do passeio'};return;}
    if(this.ilha){const ac=this.pertoIlha();if(ac)yield ac;return;}
    if(this.dentro?.mozer){
      const D=this.dentro;for(const [id,station] of Object.entries(MOZER_STATIONS))if(dist(station,D.p)<=9)yield {tipo:id==='mesa'?'mozerMenu':'mozer',label:station.label};
      for(const peer of homeOccupants(D).filter(p=>dist(p,D.p)<15).slice(0,4))yield {tipo:'homeHello',pontoId:peer.id,peer,label:'👋 Cumprimentar '+peer.nome};
      yield {tipo:'sairCasa',label:'🚪 Sair da pizzaria'};return;
    }
    if(this.dentro?.brigada){
      for(const id of Object.keys(QUARTEL_POSTOS)){
        const action=this.acaoPonto('brigada-'+id);
        if(action)yield action;
      }
      yield {tipo:'sairCasa',label:'↩ Sair do quartel'};
      return;
    }
    if (this.dentro?.aero) {
      const D=this.dentro;
      for(const [id,station] of Object.entries(TERMINAL_STATIONS)){
        if(dist(station,D.p)<=TERMINAL_RANGE)yield {tipo:'aviacao',pontoId:'aero-'+id,label:station.label};
      }
      yield {tipo:'sairCasa',label:'↩ Sair do aeroporto'};
      return;
    }
    if(this.dentro){    if (this.dentro?.qg) {yield* this.policia.acoesDentro(this.dentro);return;}
    if (this.dentro?.posto) {
      const D = this.dentro, q = D.p, pt = D.room.pontos;
      for (const n of D.npcs) if (dist({ x: n.x ?? n.base.x, y: n.y ?? n.base.y }, q) < 10) yield { tipo: 'npc', m: n.m, label: `💬 Falar com @${n.m.u}` };
      if (dist(pt.recepcao, q) < 11) yield { tipo: 'checkup', label: '🩺 Recepção: check-up do dia' };
      if (dist(pt.maca, q) < 12) yield this.carreira.atual === 'medico' ? { tipo: 'turno', label: `🩺 Atender pacientes · turno ${Math.min(this.carreira.turnosHoje() + 1, 4)}/4` } : { tipo: 'consultorio', label: '🛏️ Consultório (só médicos atendem)' };
      if (dist(pt.vacina, q) < 10) yield { tipo: 'vacina', label: localStorage.getItem('gp_vacina') ? '💉 Vacina já tomada ✅' : '💉 Tomar a vacina da gripe' };
      if (dist(pt.farmacia, q) < 9) yield { tipo: 'farmacia', label: '💊 Farmacinha (protetor solar)' };
      yield { tipo: 'sairCasa', label: '🚪 Sair do Posto' };return;
    }
    if (this.dentro) {
      const D = this.dentro;
      if(D.rest){yield {tipo:'homeStand',label:'⬆ Levantar'};return;}
      yield* homeActivities(D.room,D.p,t);
      for(const peer of homeOccupants(D).filter(p=>dist(p,D.p)<15).sort((a,b)=>dist(a,D.p)-dist(b,D.p)).slice(0,4))yield {tipo:'homeHello',pontoId:peer.id,peer,label:'👋 Cumprimentar '+peer.nome};
      const liveOwner=homeOccupants(D).find(p=>p.nome==='@'+D.dono.u);const ownerPos=liveOwner||D.donoPos;
      if (ownerPos && dist(ownerPos, D.p) < 14) yield { tipo: 'npc', m: D.dono, label: D.dormindo&&!liveOwner ? `😴 @${D.dono.u} tá dormindo… acordar?` : `💬 Falar com @${D.dono.u}` };
      yield { tipo: 'sairCasa', label: D.minha ? '🚪 Sair da minha casa' : '🚪 Sair da casa' };return;
    }

return;}
    if (p.modo === 'jet') {
      if (this.jetCircuit) yield { tipo: 'jetCancel', label: 'Encerrar circuito' };
      else if (!this.jetTrial && this.jetRetorno && dist(this.jetRetorno, p) < 54) yield { tipo: 'jetCourse', label: '🏁 Iniciar circuito das boias' };
      if (sairJet(this.w, p, (x, y) => this.livre(x, y, 'pe'))) yield { tipo: 'descer', label: '⬇ Desembarcar na areia' };
      return;
    }
    const delivery = this.carreira.atual === 'entregador' && deliveryStop(this.carreira.d.entrega);
    if (delivery && p.modo === 'pe' && dist(p, delivery) <= 13) yield { tipo: 'deliverParcel', missao: true, label: '📦 Conferir encomenda' };
    if(p.gesto==='sit'){yield {tipo:'levantar',label:'⬆ Levantar'};return;}
    if(p.modo!=='pe'){if(this.corrida && p.modo==='bike')yield {tipo:'raceReset',label:'↶ Voltar ao último arco'};const pc=!this.corrida&&this.policia.pertoCena(p);if(pc)yield pc;yield {tipo:'descer',label:`⬇ Descer ${p.modo==='carro'?'do carro':p.modo==='bike'?'da bike':'do cavalo'}`};if(p.modo==='bike'&&!this.corrida&&this.spotsJogo&&dist(this.spotsJogo.corrida,p)<14)yield {tipo:'corrida',label:'🏁 Corrida de bike da orla'};return;}
    if(this.corrida)return;
    const festival = this.festivalTarget();
    if (festival && dist(p, festival) <= 16) {
      if (this.festival.active === 'entrega') yield { tipo: this.festival.carrying ? 'festivalDrop' : 'festivalPickup', missao: true, label: this.festival.carrying ? '📦 Entregar na feira' : '📦 Retirar encomenda da feira' };
      if (this.festival.active === 'palco') yield { tipo: 'festivalDJ', missao: true, label: '🎧 Tocar no festival' };
    }

    const tour=this.tourNext();if(tour&&!this.policia.ativa&&dist(tour,p)<=Math.min(15,tour.limite||12))yield {tipo:'tourStamp',missao:true,label:'📍 Registrar visita: '+tour.nome};
    if(this.showroom&&dist(this.showroom.entrada,p)<=13)yield {tipo:'showroom',label:'🚘 Visitar concessionária'};
    if(this.w.social?.vila&&dist(this.w.social.vila.entrada,p)<=12)yield {tipo:'vilaNatal',label:'🎄 Vila Natalina'};
    if(natalAberto())for(const q of natalPerto(this.w.social?.vila,p,this.natalItens()))yield {tipo:'natalPresente',s:q,label:'🎁 Colecionar presente de Natal'};
    if(natalAberto()&&p.modo==='pe'){const q=presenteCidadePerto(this.w,p,this.natalCidade());if(q)yield {tipo:'natalCidade',s:q,label:'🎁 Abrir presente escondido'};}
    if(p.modo==='pe'){for(const id of ['vlt','trem'])if(this.paradaTrilho(id))yield {tipo:id,label:id==='vlt'?'🚊 Embarcar no VLT':'🚂 Passear de trenzinho'};
      if(dist(PORTA_RADIUM,p)<9)yield {tipo:'radium',label:'🏨 Entrar no Radium Hotel'};if(dist(PORTA_PET,p)<12)yield {tipo:'petshop',label:'🐶 Entrar no Pet Shop'};}
    if(p.modo==='pe'&&this.w.social?.praca&&dist(this.w.social.praca.entrada,p)<12)yield {tipo:'pracaSocial',label:'⛲ Praça do Encontro'};
    if(p.modo==='pe'&&!this.dentro&&bancoPerto(this.w.social,p))yield {tipo:'sentar',label:'🪑 Sentar no banco'};
    if (!this.dentro && !this.ilha) { const pc = this.policia.pertoCena(p); if (pc) yield pc; }
    if(!this.dentro&&!this.corrida){const bus=paradaMaisProxima(this.w.paradas||[],p);if(podeEmbarcar(bus,p)&&bus.dist<=15)yield {tipo:'onibus',label:'🚌 Pegar ônibus'};}
    if (!this.dentro && this.npcs) { const n = this.npcs.find(n => dist(n, p) < 12); if (n) yield { tipo: 'pisteiro', n, label: `💬 Falar com ${n.n}` }; }
    if (!this.dentro && p.modo === 'pe') { const at = this.quests.buracosAtivos(); const b = this.buracos?.find(b => at.has(b.id) && dist(b, p) < 9); if (b) yield { tipo: 'buraco', b, label: '⛏️ Cavar no X' }; }
    if (!this.dentro && p.modo === 'pe' && dist(this.agencia, p) < 13) yield { tipo: 'agencia', label: '💼 Agência do Trabalhador' };
    // Turnos solicitados por uma missão têm prioridade sobre as ações comuns da área.
    if (!this.dentro && p.modo === 'pe') {
      const id=this.quests.d.rastreada, passo=id&&this.quests.passoAtual(id);
      const job=passo?.ev?.startsWith('turno:')&&passo.ev.split(':')[1];
      if(job&&job!=='policial'&&TRABALHOS[job]) {const loc=this.localTrabalho(job);if(loc&&dist(loc,p)<18)yield {tipo:'turno',como:job===this.carreira.atual?null:job,missao:true,label:TRABALHOS[job].emoji+' Trabalhar de '+TRABALHOS[job].nome+' (missão)'};}
    }
    if (this.w.airport && p.modo==='pe') {
      for (const [id,loc] of Object.entries(AIR_STATIONS)) if (dist(loc,p)<=AIRPORT_RANGE) {
        yield {tipo:id==='mirante'?'aviacao':'aeroIn',pontoId:'aero-'+id,label:id==='mirante'?loc.emoji+' '+loc.label:'✈️ Entrar no aeroporto'};
      }
    }
    if(!this.dentro&&p.modo==='pe'){
      if(dist(QUARTEL_PORTA,p)<=12)yield {tipo:'brigada:entrar',pontoId:QUARTEL.id,label:'🚒 Entrar no quartel'};
      const local=this.alvoBrigada();
      if(local&&dist(local,p)<=12)yield {tipo:'brigada:campo',pontoId:'brigada-campo',label:'🚒 Atender chamado',missao:true};
    }
    if (!this.dentro && p.modo === 'pe' && this.carreira.atual && !['policial','aviador','bombeiro'].includes(this.carreira.atual)) { const lt = this.localTrabalho(); if (lt && dist(lt, p) < 16) { const tr = TRABALHOS[this.carreira.atual], n = this.carreira.turnosHoje(); yield { tipo: 'turno', label: `${tr.emoji} Trabalhar de ${tr.nome} · turno ${Math.min(n + 1, 4)}/4` }; } }
    if (!this.dentro && p.modo === 'pe') for (const id of this.quests.turnosPedidos()) { if (id === this.carreira.atual || id === 'policial') continue; const lt = this.localTrabalho(id); if (lt && dist(lt, p) < 16) yield { tipo: 'turno', como: id, missao:true,label: `${TRABALHOS[id].emoji} Fazer o turno de ${TRABALHOS[id].nome} (quest)` }; }
    if (!this.dentro && p.modo === 'pe' && this.pier && dist(this.pier.ponta, p) < 12) yield { tipo: 'barco', label: '⛵ Barco para as ilhas' };
    if (!this.dentro && p.modo === 'pe' && this.pier && p.x > this.pier.x0 + 20 && p.x <= this.pier.x1 && Math.abs(p.y - (this.pier.y0 + 3)) < 6) yield { tipo: 'pescar', pier: true, label: '🎣 Pescar no píer (peixe maior)' };
    if (!this.dentro && p.modo === 'pe' && dist(this.mirante, p) < 12) yield { tipo: 'mirante', label: '🔭 Olhar a vista do Mirante' };
    if (!this.dentro && p.modo === 'pe' && GOTHAM_POS && dist(GOTHAM_POS, p) < 10) yield { tipo: 'gotham', label: '🦇 Descer pelo porão do Radium · GOTHAMPARI' };
    if (!this.dentro && L_POSTO && dist({ x: (L_POSTO.x + 4.5) * TS, y: (L_POSTO.y + L_POSTO.h) * TS + 3 }, p) < 12) yield { tipo: 'posto', label: '🏥 Entrar no Posto de Saúde' };
    if (!this.dentro) { const pa = this.policia.perto(p); if (pa) yield pa; }
    if (!this.dentro && this.city.eleicao && dist({ x: (L_CAMARA.x + 2) * TS, y: (L_CAMARA.y + L_CAMARA.h) * TS + 6 }, p) < 13) yield { tipo: 'urna', label: '🗳️ Ver a apuração da eleição' };
    if (!this.dentro && this.spotsJogo && !this.corrida) {
      const sj = this.spotsJogo, rec = this.recordes;
      if(p.modo==='pe'&&dist(sj.jet,p)<13)yield {tipo:'jet',label:podeJet(this.prog?.nivel)?'🌊 Pilotar jet ski':'🌊 Experimentar jet ski'};
      if (p.modo === 'pe' && dist(sj.surf, p) < 14) yield { tipo: 'surf', label: `🏄 Surfar na Guaibura${rec.surf ? ` (recorde ${rec.surf})` : ''}` };
      if (p.modo === 'pe' && dist(sj.carang, p) < 14) yield { tipo: 'carang', label: `🦀 Caçar caranguejos${rec.carang ? ` (recorde ${rec.carang})` : ''}` };
      if (dist(sj.corrida, p) < 14) {
        yield { tipo: 'corrida', label: `🏁 Corrida de bike da orla${rec.corrida ? ` (recorde ${(rec.corrida / 1000).toFixed(1)}s)` : ''}` };
        yield { tipo: 'corridaTreino', label: '🚲 Treinar nos três primeiros arcos' };
      }
    }
    // em cima de um lugar fixo (quadro, mercado, lavoura, museu, cozinha): ele tem prioridade sobre quem passa
    { const lg = this.eco.lg;
      for (const [k, lbl] of [['quadro', '📋 Quadro de Pedidos'], ['mercado', '🐟 Mercado do Peixe (vender)'], ['lavoura', '🏪 Casa da Lavoura (sementes e ferramentas)'], ['museu', '🏛️ Museu do Radium (doar artefatos)'], ['cozinha', '🍲 Cozinhar na Panela de Meaípe']])
        if (dist(lg[k], p) < 9) yield { tipo: k, label: lbl }; }
    // colado na porta: entrar tem prioridade (o dono costuma ficar parado ali na frente)
    const porta = (this.t || 0) > (this.portaBloq || 0) && this.portaPerto(5); if (porta) yield { tipo: 'casa', lot: porta, label: porta.moradores.length > 1 ? `🏢 Entrar no prédio (${porta.moradores.length} aptos)` : `🚪 Entrar na casa de @${porta.moradores[0].u}` };
    if(p.modo==='pe'&&!p.nadando)for(const peer of nearbyPlayers(p,15).slice(0,3))yield {tipo:'playerHello',pontoId:peer.id,peer,label:'👋 Cumprimentar '+peer.nome};
    const pertos = [];
    for (const [m, st] of this.gente.cur) {
      if (st.hidden || st.car || st.act === 'preso' || m === this.morador) continue;
      const d = dist(st, p); if (d < NEAR) pertos.push([d, m]);
    }
    if (pertos.length) { pertos.sort((a, b) => a[0] - b[0]); const best = pertos[0][1], n = pertos.length - 1;
      yield { tipo: 'npc', m: best, lista: n ? pertos.slice(0, 8).map(x => x[1]) : null, label: `💬 Falar com @${best.u}${n ? ` · +${n} por perto` : ''}` }; }
    for (const d of this.pt.dogs) {
      if (this.pet && this.pet.id === d.id) continue;
      if (dist(this.dogPos(d, t), p) < 12) yield { tipo: 'dog', d, label: this.pet ? `🐶 Fazer carinho no ${d.nome}` : `🐶 Adotar o ${d.nome}` };
    }
    // lugares da vida na cidade
    const E = this.eco, lg = E.lg;
    const cant = E.cant.find(c => Math.hypot(p.x - (c.x + 7), p.y - (c.y + 8)) < 9);
    if (cant) {
      const e = E.estado(cant);
      const label = e.fase === 'vazio' ? (E.lista('semente').length ? '🌱 Plantar aqui' : '🌱 Sem sementes: compre na Lavoura')
        : e.fase === 'pronto' ? `🧺 Colher ${PLANTAS[e.p].n}` : !e.regado ? `💧 Regar (${PLANTAS[e.p].n})` : `⏳ ${PLANTAS[e.p].n}: falta ${Math.ceil(e.falta / 60000)} min`;
      yield { tipo: 'canteiro', c: cant, e, label };
    }
    if (dist(lg.lavoura, p) < 16) yield { tipo: 'lavoura', label: '🏪 Casa da Lavoura (sementes e ferramentas)' };
    if (dist(lg.mercado, p) < 16) yield { tipo: 'mercado', label: '🐟 Mercado do Peixe (vender)' };
    if (dist(lg.quadro, p) < 14) yield { tipo: 'quadro', label: '📋 Quadro de Pedidos' };
    if (dist(lg.museu, p) < 14) yield { tipo: 'museu', label: '🏛️ Museu do Radium (doar artefatos)' };
    if (dist(lg.cozinha, p) < 16) yield { tipo: 'cozinha', label: '🍲 Cozinhar na Panela de Meaípe' };
    const sp = E.spots.find(s => !E.diario.cavados.includes(s.id) && dist(s, p) < 8); if (sp) yield { tipo: 'cavar', s: sp, label: '⛏️ Cavar aqui' };
    const pa = this.w.palms.find(q => Math.hypot(p.x - (q.x * TS + 5), p.y - (q.y * TS + 6)) < 9 && !E.diario.cocos.includes((q.x * TS + 1) + ',' + q.y * TS));
    if (pa) yield { tipo: 'coco', pa, label: '🥥 Sacudir o coqueiro' };
    for(const car of nearestWithin(this.pt.carros,p,12).slice(0,3))yield {tipo:'carro',c:car,label:'🚗 Dirigir carro'+(car===nearestWithin(this.pt.carros,p,12)[0]?' (mais próximo)':'')};
    const bk = this.pt.bikes.find(b => dist(b, p) < 14); if (bk) yield { tipo: 'bike', label: '🚲 Pegar uma bike' };
    const cv = nearestWithin(this.pt.cavalos,p,13)[0]; if (cv) yield { tipo: 'cavalo', c: cv, label: '🐴 Montar no cavalo' };
    const lot = (this.t || 0) > (this.portaBloq || 0) && this.portaPerto(); if (lot) yield { tipo: 'casa', lot, label: lot.moradores.length > 1 ? `🏢 Entrar no prédio (${lot.moradores.length} aptos)` : `🚪 Entrar na casa de @${lot.moradores[0].u}` };
    const cr = this.live.crab; if (cr && dist(cr, p) < 14) yield { tipo: 'monazito', label: '🦀 Falar com o Monazito' };
    const v = this.tile(p.x, p.y), tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS);
    if (v === T.SAND || v === T.BLACK || v === T.SHALLOW) {
      const agua = v === T.SHALLOW || [1, 2].some(k => this.w.get(tx + k, ty) === T.SHALLOW);
      yield agua ? { tipo: 'pescar', label: '🎣 Pescar aqui' } : { tipo: 'fresco', label: '🏓 Jogar frescobol' };
    }

  }
  portaPerto(r = 8) {
    const tx = Math.floor(this.p.x / TS), ty = Math.floor(this.p.y / TS);
    for (let dy = -2; dy <= 0; dy++) for (let dx = -1; dx <= 1; dx++) {
      const id = this.w.lotMap[(ty + dy) * MAP_W + tx + dx]; if (id == null || id < 0) continue;
      const lot = this.w.lots[id]; if (!lot.moradores?.length) continue;
      if (Math.hypot(this.p.x - (lot.x * TS + 8), this.p.y - (lot.y * TS + 15)) < r) return lot;
    }
    return null;
  }

  // executa a ação do botão / tecla E
  tourData(){return this._tourCache||(this._tourCache=cleanTour(ls.get('gp_tours',{})));}
  saveTour(d){this._tourCache=d;this._tourTarget=null;this._tourTargetAt=0;ls.set('gp_tours',d);}
  selectTour(id){if(!Object.hasOwn(TOURS,id))return false;const d=cleanTour(this.tourData());d.active=id;this.saveTour(d);return true;}
  tourNext(){if(!this.tourData().active)return null;const now=Date.now();if(now-this._tourTargetAt<500)return this._tourTarget;this._tourTargetAt=now;const q=nextTour(this.tourData(),this.pontosGuia());this._tourTarget=q?{...q,...safeVisit(q,(x,y)=>this.livre(x,y,'pe'))}:null;return this._tourTarget;}
  stampTour(){const q=this.tourNext(),points=this.pontosGuia().map(p=>q&&p.id===q.id?q:p);const d=stampTour(this.tourData(),points,this.p,this.on&&!this.dentro&&!this.ilha&&!this.corrida&&!this.policia.ativa);if(!d)return false;this.saveTour(d);return true;}
  natalItens(){const raw=ls.get('gp_natal26',[]);return Array.isArray(raw)?[...new Set(raw.filter(x=>typeof x==='string'&&/^natal26-[0-5]$/.test(x)))]:[];}
  pontosGuia(){
    const lg=this.eco.lg,sj=this.spotsJogo||{},home=this.morador?.home,tr=TRABALHOS[this.carreira.atual];
    return [
      ['praca-encontro','⛲','Praça do Encontro','Chafariz e bancos',this.w.social?.praca.entrada,12,'pracaSocial'],
      ['vila-natal','🎄','Vila Natalina',natalStatus()==='obras'?'Em obras · inauguração dia 10/12':natalAberto()?'Aberta · caça aos presentes':'Temporada encerrada',this.w.social?.vila.entrada,12,'vilaNatal'],
      ['petshop','🐶','Pet Shop Caramelo','Adotar e cuidar do seu caramelo',PORTA_PET,12,'petshop'],
      ['radium','🏨','Radium Hotel','Recepção, terraço e museu',PORTA_RADIUM,9,'radium'],
      ...Object.values(this.trilhos()).flatMap(l=>l.paradas.map(q=>[l.id+'-'+q.id,l.emoji,(l.id==='vlt'?'VLT · ':'Trenzinho · ')+q.nome,l.id==='vlt'?'Embarcar no VLT':'Passear de trenzinho',q,13,l.id])),
      ['showroom','🚘','Concessionária','Conheça e personalize os carros',this.showroom?.entrada,13,'showroom'],
      ['agencia','💼','Agência','Escolher profissão',this.agencia,12,'agencia'],
      ['mozer','🍕','Pizzaria Pixel','Entrar na pizzaria',MOZER_DOOR,14,'mozer'],
      ['mercado','🐟','Mercado','Vender produtos',lg.mercado,12,'mercado'],
      ['lavoura','🌱','Lavoura','Comprar sementes',lg.lavoura,12,'lavoura'],
      ['quadro','📋','Pedidos','Entregar pedidos',lg.quadro,12,'quadro'],
      ['museu','🏛️','Museu','Doar artefatos',lg.museu,12,'museu'],
      ['cozinha','🍲','Cozinha','Preparar refeições',lg.cozinha,12,'cozinha'],
      ['barco','⛵','Ilhas','Embarcar',this.pier?.ponta,11,'barco'],
      ['jet','🌊','Jet ski','Passeio de teste · circuito no nível '+JET_NIVEL,sj.jet,13,'jet'],
      ['surf','🏄','Surf','Surfar',sj.surf,13,'surf'],
      ['carang','🦀','Caranguejos','Jogar',sj.carang,13,'carang'],
      ['corrida','🏁','Corrida','Iniciar corrida',sj.corrida,13,'corrida'],
      ['gotham','🦇','Gothampari','Descer pelo porão do Radium',GOTHAM_POS,10,'gotham'],
      ['qg','🚓','QG da Polícia','Carreira policial e ocorrências',QG_PORTA,12,'pol:entrar'],
      ['mirante','🔭','Mirante','Ver paisagem',this.mirante,11,'mirante'],
      ['urna','🗳️','Eleição','Ver apuração',this.city.eleicao?this.urna:null,12,'urna'],
      [QUARTEL.id,'🚒',QUARTEL.nome,'Entrar no quartel',QUARTEL_PORTA,12,'brigada:entrar'],
      ['brigada-campo','🚒','Chamado da brigada','Atender chamado',this.alvoBrigada(),12,'brigada:campo'],
      ['trabalho',tr?.emoji||'💼','Meu trabalho',tr?'Trabalhar como '+tr.nome:'Trabalhar',tr&&this.carreira.atual!=='bombeiro'?this.localTrabalho():null,15,this.carreira.atual==='policial'?'pol:entrar':this.carreira.atual==='aviador'?'aviacao':'turno'],
      ['casa','🏠','Minha casa','Entrar em casa',home?{x:home.x*TS+8,y:home.y*TS+15}:null,7,'casa']
    ].concat(this.w.airport?Object.entries(AIR_STATIONS).map(([id,p])=>['aero-'+id,p.emoji,p.nome,p.label,p,AIRPORT_RANGE,'aviacao']):[]).filter(x=>pontoValido(x[4])).map(([id,emoji,nome,label,pos,limite,tipo])=>({id,emoji,nome,label,x:pos.x,y:pos.y,limite,tipo})).concat(this.w.paradas||[]);
  }
  acaoPonto(id){
    if(this.dentro?.brigada&&typeof id==='string'&&id.startsWith('brigada-')){
      const station=QUARTEL_POSTOS[id.slice(8)];
      return station&&dist(station,this.dentro.p)<=QUARTEL_ALCANCE?{tipo:'brigada:posto',pontoId:id,label:station.label}:null;
    }
    if(this.dentro?.aero&&typeof id==='string'&&id.startsWith('aero-')){
      const station=TERMINAL_STATIONS[id.slice(5)];
      return station&&dist(station,this.dentro.p)<=TERMINAL_RANGE?{tipo:'aviacao',pontoId:id,label:station.label}:null;
    }
    if(!this.on||this.dentro||this.ilha||this.corrida||this.p.gesto==='sit'||this.p.modo!=='pe')return null;
    const p=this.pontosGuia().find(x=>x.id===id);
    if(!p||!podeInteragir(p,this.p,this.p.modo,p.limite))return null;
    if(id==='casa'){const lot=this.portaPerto(7);if(!lot?.moradores?.some(m=>m.u===this.morador?.u))return null;return {tipo:'minhaCasa',lot,label:p.label};}
    if(p.tipo==='aviacao'){
      const station=id==='trabalho'?'aero-solo':id;
      return {tipo:station==='aero-mirante'?'aviacao':'aeroIn',pontoId:station,label:station==='aero-mirante'?p.label:'Entrar no aeroporto'};
    }
    if(p.tipo.startsWith('brigada:'))return {tipo:p.tipo,label:p.label,pontoId:id};
    return {tipo:p.tipo,label:p.label};
  }
  async agir(pontoId=null,acaoId=null,manualId=null) {
    const a=acaoId?this.acoesPerto(manualId).find(x=>chaveAcao(x)===acaoId):pontoId?this.acaoPonto(pontoId):this.perto();if(!a){if(acaoId||pontoId)this.ui.toast('Aproxime-se novamente para interagir.');return;}
    if(a.tipo==='mozerDeliver')return this.encerrarEntregaMozer(true);
    if(a.tipo==='mozerCancel')return this.encerrarEntregaMozer(false);
    if((a.tipo==='homeHello'&&this.dentro)||(a.tipo==='playerHello'&&!this.dentro)){if(!this.gesto('wave'))return;this.journalMark('social');this.som('oi');this.ui.toast('👋 Você acenou para '+a.peer.nome);return;}
    if(a.tipo==='homeStand'&&this.dentro){this.dentro.rest=null;this.ui.prompt();return;}
    if(a.tipo==='catPet'&&this.dentro){
      this.journalMark('home');
      this.dentro.homeFX={x:a.cat.x,y:a.cat.y-8,until:(this.t||0)+2,icon:'♥'};
      this.som('oi');this.ui.toast('🐾 '+a.cat.nome+' está ronronando!');return;
    }
    if(a.tipo==='homeActivity'&&this.dentro){
      this.journalMark('home');
      const D=this.dentro;this.alvo=null;this.rota=[];this.keys.clear();this.joy={x:0,y:0};
      const messages={sofa:'🛋️ Relaxando no sofá. Mova-se para levantar.',cama:'💤 Descansando. Mova-se para levantar.',mesa:'☕ Uma pausa à mesa.',geladeira:'🧃 Água geladinha!',pc:'💻 Explorando o computador.',som:'🎵 Curtindo a música.'};
      if(['sofa','cama','mesa'].includes(a.activity))D.rest=a.activity;
      D.homeFX={x:D.p.x,y:D.p.y-12,until:(this.t||0)+2,icon:({sofa:'♪',cama:'Z',mesa:'♥',geladeira:'♥',pc:'✦',som:'♪'})[a.activity]||'✦'};
      this.som('oi');this.ui.toast(messages[a.activity]);this.ui.prompt();return;
    }
    if(a.tipo==='minhaCasa')return this.entrarCasa(a.lot,this.morador);
    if(a.tipo==='onibus')return this.ui.onibus();
    if(a.tipo==='passeioFim')return this.fimPasseio(!!this.passeio?.embarcado);
    if(a.tipo==='vlt'||a.tipo==='trem'){const q=this.paradaTrilho(a.tipo);return q&&this.ui.trilho(a.tipo,q);}
    if(a.tipo==='petshop')return this.ui.petshop();
    if(a.tipo==='radium'){this.evento('visita:radium');return this.ui.radium();}
    if(a.tipo==='natalCidade'){const got=this.natalCidade();if(got.includes(a.s.id))return;got.push(a.s.id);ls.set('gp_natal26_cidade',got);this.som('missao');this.prog?.ganhar(15,10,'🎁 Presente de Natal');
      if(got.length===10){this.prog?.ganhar(100,150,'🎅 Achou os 10 presentes');this.quests.ganharTitulo('Ajudante do Noel');this.ui.banner('🎅 Todos os presentes!','Título Ajudante do Noel e gorro liberados.');}else this.ui.toast('🎁 Presente encontrado! '+got.length+'/10 pela cidade');return;}
    const p = this.p;
    if(a.tipo==='sentar')return this.ui.gesto('sit');if(a.tipo==='levantar'){p.gesto=null;return;}
    if(a.tipo==='pracaSocial')return this.ui.meeting?.();if(a.tipo==='vilaNatal')return this.ui.natal?.();
    if (a.tipo === 'festivalPickup' || a.tipo === 'festivalDrop') return this.festivalAction(a.tipo);
    if (a.tipo === 'festivalDJ') return this.ui.festivalDJ();
    if(a.tipo==='showroom')return this.ui.showroom?.();
    if(a.tipo==='tourStamp'){if(this.stampTour()){this.som('missao');this.ui.toast('📍 Carimbo registrado!');this.ui.tours?.();}return;}
    if(a.tipo==='natalPresente'){const next=natalClaim(this.w.social?.vila,p,this.natalItens(),a.s.id);if(!next)return;ls.set('gp_natal26',next);this.som('missao');this.ui.toast('🎁 Presente colecionado! '+next.length+'/6');return;}
    if (this.ilha) return this.agirIlha(a);
    if (a.tipo?.startsWith('pol:')) return this.policia.agir(a);
    if (a.tipo === 'urna') { this.evento('urna'); return this.ui.eleicao(); }
    if (a.tipo === 'agencia') { this.evento('agencia'); return this.ui.agencia(); }
    if (a.tipo === 'mozer') return this.dentro?.mozer?this.ui.mozer?.():this.entrarMozer();
    if (a.tipo === 'mozerMenu') return this.ui.mozerMenu?.();
    if (a.tipo === 'checkup') return this.ui.posto();
    if (a.tipo === 'pisteiro') {
      if (a.n.id === 'tito' && this.quests.d.ativas['varal-perocao']?.passo === 0) return this.ui.varalChoice();
      return this.ui.falarNpc(a.n, this.conversarNpc(a.n));
    }
    if (a.tipo === 'buraco') { this.som('cavar'); this.ui.shake?.();
      const first = !this.cavados.has(a.b.id); this.cavados.add(a.b.id); ls.set('gp_buracos', [...this.cavados]); const n = [...this.cavados].filter(id => this.buracos.some(b => b.id === id)).length;
      if (first) this.prog?.ganhar(30, 20, `📜 Pedaço do mapa (${a.b.nome})`); this.evento('buraco:' + a.b.id);
      return this.ui.banner('📜 Pedaço do mapa!', `${Math.min(n, 3)} de 3 pedaços do mapa de 1677`); }
    if (a.tipo === 'consultorio') return this.ui.toast('🩺 Quem atende aqui é médico(a). Vire médico(a) na Agência do Trabalhador (Câmara)!');
    if (a.tipo === 'vacina') { if (localStorage.getItem('gp_vacina')) return this.ui.toast('💉 Você já tá vacinado(a). Protegido(a)!');
      try { localStorage.setItem('gp_vacina', '1'); } catch {} this.som('missao'); this.prog?.ganhar(50, 0, '💉 Vacina da gripe'); this.quests.ganharTitulo('Vacinado(a)'); this.evento('vacina'); return this.ui.toast('💉 Picadinha rápida! Ganhou o título «Vacinado(a)»'); }
    if (a.tipo === 'farmacia') return this.ui.farmacia();
    if (a.tipo === 'deliverParcel') return this.ui.delivery();
    if (a.tipo==='aeroIn')return this.entrarAeroporto(a.pontoId.slice(5));
    if (a.tipo === 'aviacao') return this.ui.aviacao(a.pontoId?.slice(5)||'solo');
    if(a.tipo==='brigada:entrar')return this.entrarQuartel();
    if(a.tipo==='brigada:posto')return this.ui.brigada(a.pontoId.slice(8));
    if(a.tipo==='brigada:campo')return this.ui.resgateBrigada();
    if (a.tipo === 'turno') return this.ui.turno(a.como);
    if (a.tipo === 'posto') return this.entrarPosto();
    if (a.tipo === 'gotham') { this.evento('gotham'); return this.ui.gotham(); }
    if (a.tipo === 'jetCourse') return this.iniciarJet();
    if (a.tipo === 'jetCancel') { this.jetCircuit = null; return this.ui.toast('Circuito encerrado. Continue o passeio ou desembarque.'); }
    if (a.tipo === 'jet') {
      if (p.modo !== 'pe' || dist(this.spotsJogo.jet, p) > 13) return this.ui.toast('Aproxime-se do aluguel de jet ski.');
      const position = pontoJet(this.w,p,(x,y)=>this.livre(x,y,'jet'));
      if (!position) return this.ui.toast('Não há acesso ao mar neste ponto.');
      this.jetRetorno = { x: p.x, y: p.y };
      this.jetTrial = podeJet(this.prog?.nivel) ? null : { remaining: 35 };
      Object.assign(p,{ ...position, modo:'jet', veic:{cor:'#E95643'}, vx:0, vy:0, ang:0, nadando:false, moving:false });
      this.stopRoute();this.keys.clear();this.joy={x:0,y:0};
      this.som('motor');
      this.ui.toast(this.jetTrial ? 'Passeio de teste: 35 segundos na enseada. O circuito abre no nível ' + JET_NIVEL + '.' : 'Pilote pelo mar. Aproxime-se da areia para desembarcar.');
      this.ui.prompt();
      return;
    }
    if (a.tipo === 'barco') { await this.ui.tutorial('barco'); return this.ui.barco(); }
    if (['surf','carang','pescar','fresco'].includes(a.tipo)) return this.playLeisure(a.tipo, { pier: !!a.pier });
    if (a.tipo === 'raceReset') {
      const cp = this.cps[this.corrida.i-1] || this.spotsJogo.corrida;
      if (this.livre(cp.x,cp.y,'bike')) Object.assign(p,cp,{vx:0,vy:0,moving:false});
      return;
    }
    if (a.tipo === 'corrida' || a.tipo === 'corridaTreino') {
      await this.ui.tutorial('corrida');
      return this.iniciarCorrida(a.tipo === 'corridaTreino');
    }
    if (a.tipo === 'mirante') { this.som('missao'); if (!this.ilhaDia.mirante) { this.ilhaDia.mirante = true; ls.set('gp_ilhadia', this.ilhaDia); this.evento('mirante'); this.prog?.ganhar(40, 30, '🔭 Mirante'); } return this.ui.mirante(); }
    if (a.tipo === 'npc') return a.lista ? this.ui.escolherNpc(a.lista) : this.ui.falar(a.m);
    if (a.tipo === 'descer') return this.descer();
    if (a.tipo === 'sairCasa') return this.sairDeCasa();
    if (a.tipo === 'dog') {
      a.d.feliz = (this.t || 0) + 3;
      if (!this.pet) this.adotar(a.d);
      else { this.som('oi'); this.ui.toast(`🐶 ${a.d.nome} abanou o rabo de felicidade!`); }
      this.evento('carinho'); if (this.bicos.evento('dog', a.d.id)) this.ui.toast(`📜 Achou o ${a.d.nome}! Agora avise o dono.`); return;
    }
    const E = this.eco, G = (xp, m, txt) => this.prog?.ganhar(xp, m, txt);
    const TUTS = { canteiro: 'horta', lavoura: 'lavoura', mercado: 'mercado', quadro: 'quadro', museu: 'museu', cozinha: 'cozinha', cavar: 'cavar', pescar: 'pescar', fresco: 'fresco', dog: 'dog' };
    if (TUTS[a.tipo]) await this.ui.tutorial(TUTS[a.tipo]);
    if (a.tipo === 'canteiro') {
      const e = a.e;
      if (e.fase === 'vazio') return this.ui.escolherSemente(a.c);
      if (e.fase === 'pronto') { const r = E.colher(a.c); if (r) { this.som('concha'); G(15 * r.n, 0, `🧺 ${r.n}× ${ITENS[r.id].n}`); this.evento('colher'); } return; }
      if (!e.regado) { const n = E.upg.has('regador') ? E.regarTudo() : (E.regar(a.c) ? 1 : 0); if (n) { this.som('oi'); this.ui.toast(n > 1 ? `🚿 ${n} canteiros regados: crescem mais rápido e dão o dobro!` : '💧 Regado! Cresce mais rápido e dá o dobro.'); } return; }
      return this.ui.toast(`⏳ Ainda crescendo. Volte em ${Math.ceil(e.falta / 60000)} min (o tempo passa mesmo com o site fechado).`);
    }
    if (a.tipo === 'lavoura') return this.ui.lavoura();
    if (a.tipo === 'mercado') return this.ui.mercado();
    if (a.tipo === 'quadro') return this.ui.pedidos();
    if (a.tipo === 'museu') return this.ui.museu();
    if (a.tipo === 'cozinha') return this.ui.cozinha();
    if (a.tipo === 'cavar') {
      const r = E.cavar(a.s); this.evento('cavar');
      if (!r || r.nada) { this.som('erro'); this.ui.toast('⛏️ Só tinha areia… tenta outro ponto brilhando!'); G(3, 2, ''); return; }
      this.som('missao'); G(25, 0, `⛏️ ${ITENS[r.id].e} ${ITENS[r.id].n}!`); this.fx.push({ x: a.s.x, y: a.s.y, t0: this.t }); return;
    }
    if (a.tipo === 'coco') { const n = E.sacudir({ x: a.pa.x * TS + 1, y: a.pa.y * TS }); if (n) { this.som('oi'); G(3, 0, `🥥 +${n} coco${n > 1 ? 's' : ''}`); this.evento('coco'); } return; }
    if (a.tipo === 'carro') { const index=this.pt.carros.indexOf(a.c);if(index<0||p.modo!=='pe'||!this.livre(a.c.x,a.c.y,'carro'))return this.ui.toast('Carro indisponível. Escolha outro.');this.stopRoute(false);this.pt.carros.splice(index, 1); Object.assign(p, { modo: 'carro', veic: { cor: a.c.cor }, ang: a.c.ang, vx: 0, vy: 0, x: a.c.x, y: a.c.y }); this.som('motor'); this.ui.zoom(-1); if (!(await this.ui.tutorial('carro'))) this.ui.toast('🚗 Vrum!'); return; }
    if (a.tipo === 'bike') { Object.assign(p, { modo: 'bike', veic: {} }); this.som('oi'); if (!(await this.ui.tutorial('bike'))) this.ui.toast('🚲 Bike pega!'); return; }
    if (a.tipo === 'cavalo') { const index=this.pt.cavalos.indexOf(a.c);if(index<0||p.modo!=='pe'||!this.livre(a.c.x,a.c.y,'cavalo'))return this.ui.toast('Montaria indisponível.');this.stopRoute(false);this.pt.cavalos.splice(index, 1); Object.assign(p, { modo: 'cavalo', veic: { cor: a.c.cor }, x: a.c.x, y: a.c.y }); this.som('cavalo'); if (!(await this.ui.tutorial('cavalo'))) this.ui.toast('🐴 Upa!'); return; }
    if (a.tipo === 'casa') return a.lot.moradores.length > 1 ? this.ui.escolherApto(a.lot, m => this.entrarCasa(a.lot, m)) : this.entrarCasa(a.lot, a.lot.moradores[0]);
    if (a.tipo === 'monazito') return this.ui.monazito();
  }

  async playLeisure(kind, options = {}) {
    const player = this.p, island = this.ilha;
    const intro = this.introActivity === kind && !localStorage.getItem('gp_primeira_orla');
    if (!intro) await this.ui.tutorial(kind);
    let replay;
    do {
      replay = false;
      const treino = this.introActivity === kind && !localStorage.getItem('gp_primeira_orla');
      const festival = kind === 'fresco' && this.festival.active === 'esporte';
      const result = await this.ui.minigame(kind, { ...options, treino, festival, evento: kind === 'surf' && eventoAgora().tipo === 'surf', replay: () => { replay = true; } });
      if (!this.on || this.p !== player || this.ilha !== island) return;
      if (result) this.finishLeisure(kind, result, options, treino);
    } while (replay);
  }

  finishLeisure(kind, result, options, treino) {
    if (treino && (kind === 'pescar' || result.hits >= 3)) {
      ls.set('gp_primeira_orla', true);
      this.introActivity = null;
      this.prog?.ganhar(25, 30, 'Primeira tarde na orla');
      this.ui.banner('Primeiro desafio concluído!', 'Explore a orla ou escolha outra atividade no menu.');
    }
    if (kind === 'pescar') {
      this.recordePeixe(result);
      if (options.pier) this.evento('pier');
      this.eco.add(result.id);
      const xp = { comum: 10, bom: 20, raro: options.ilha ? 45 : 40, 'LENDÁRIO': 90 }[result.raro] || 10;
      this.prog?.ganharRepetivel('pesca', xp, 0, '🎣 ' + result.nome);
      this.peixes[result.id] = (this.peixes[result.id] || 0) + 1;
      ls.set('gp_peixes', this.peixes);
      this.evento('pescar');
      this.evento('peixe:' + result.id);
      return;
    }
    const { pontos, hits } = result;
    if (pontos > 0) this.journalMark('leisure');
    const sunscreen = localStorage.getItem('gp_protetor') === hojeKey() ? 1.3 : 1;
    if (kind === 'fresco') {
      if (hits >= 8) this.evento('fresco8');
      if (hits >= 3) this.evento('festival:fresco');
      if (pontos >= 30) this.evento('fresco30');
      if (pontos > 0) this.prog?.ganharRepetivel('fresco', Math.min(70,pontos), Math.min(60,Math.round(pontos*.8*sunscreen)), '🏓 Frescobol: ' + pontos + ' pontos');
      if (pontos > this.frescoBest) { this.frescoBest=pontos; ls.set('gp_fresco',pontos); }
      return;
    }
    const record = pontos > (this.recordes[kind] || 0);
    if (record) { this.recordes[kind]=pontos; ls.set('gp_recordes',this.recordes); }
    const multiplier = kind === 'surf' ? sunscreen : 1;
    if (pontos > 0) this.prog?.ganharRepetivel(kind, Math.min(80,Math.round(pontos/2)), Math.min(70,Math.round(pontos*.6*multiplier)), (kind === 'surf' ? '🏄 Surf' : '🦀 Caranguejos') + ': ' + pontos + ' pontos');
    if (kind === 'surf' && pontos >= 40) this.evento('surf40');
    if (kind === 'carang' && pontos >= 15) this.evento('carang15');
  }
  descer() {
    if(this.mozerDelivery)return this.encerrarEntregaMozer(false);
    const p = this.p, modo = p.modo;
    if(modo==='jet'){const pos=sairJet(this.w,p,(x,y)=>this.livre(x,y,'pe'));if(!pos)return this.ui.toast('Aproxime-se da areia para desembarcar.');Object.assign(p,{...pos,modo:'pe',veic:null,vx:0,vy:0,nadando:false,moving:false});this.alvo=this.alvoFixo=null;this.rota=[];this.jetRetorno=null;this.jetCircuit=null;this.jetTrial=null;ls.set('gp_pos',pos);this.ui.toast('🌴 Jet ski devolvido.');return;}
    // acha um lugar livre a pé do lado
    let pos = null;
    for (const [dx, dy] of [[0, 8], [8, 0], [-8, 0], [0, -8], [10, 10], [-10, 10]]) if (this.livre(p.x + dx, p.y + dy, 'pe')) { pos = { x: p.x + dx, y: p.y + dy }; break; }
    if (!pos && !this.livre(p.x, p.y, 'pe')) { this.ui.toast('Aqui não dá pra descer.'); return; }
    if (modo === 'carro') { if(!p.veic?.proprio)this.pt.carros.push({ x: p.x, y: p.y, ang: p.ang, cor: p.veic.cor }); this.ui.zoom(1); }
    if (modo === 'cavalo') this.pt.cavalos.push({ x: p.x, y: p.y, cor: p.veic.cor, ph: 0 });
    if (modo === 'bike' && this.corrida) { this.corrida = null; this.ui.toast('Corrida encerrada. Volte à largada para recomeçar.'); }
    else if (modo === 'bike') this.ui.toast(p.veic?.proprio?'🚲 Bicicleta guardada na garagem.':'🚲 Bike devolvida.');
    this.stopRoute(false);Object.assign(p, { modo: 'pe', veic: null, vx: 0, vy: 0,moving:false }); if (pos) { p.x = pos.x; p.y = pos.y; }
  }

  // ---------- dentro de casa ----------
  patrimonio() {if(this.fundador)return {casa:this.morador?.home?3:0,veiculos:[...GARAGE_IDS]};const p=ls.get('gp_patrimonio',{});return {casa:Math.max(0,Math.min(3,Math.floor(Number(p.casa)||0))),veiculos:Array.isArray(p.veiculos)?[...new Set(p.veiculos.filter(x=>GARAGE_IDS.includes(x)))]:[]};}
  comprarPatrimonio(id) {
    const p=this.patrimonio();if(!Object.hasOwn(PATRIMONIO,id)||!this.prog)return 'Item inválido.';
    const {base,preco:price,nivel:level}=PATRIMONIO[id];if(base!==null&&!this.morador?.home)return 'Entre com um @ que tenha casa.';
    if(base!==null?p.casa!==base:p.veiculos.includes(id))return 'Item já adquirido ou etapa anterior necessária.';
    if(this.prog.nivel<level)return 'Disponível no nível '+level+'.';
    if(this.prog.moedas<price)return 'Faltam '+(price-this.prog.moedas).toLocaleString('pt-BR')+' moedas.';
    if(base!==null)p.casa=base+1;else p.veiculos.push(id);
    this.prog.moedas-=price;this.prog.salvar();ls.set('gp_patrimonio',p);
    if(this.dentro?.minha)this.dentro.room=this.applyHomeTheme(gerarInterior(this.dentro.dono));
    this.ui.hud();return null;
  }
  corVeiculo(id){return carPaint(id,ls.get('gp_car_paint',{})?.[id]);}
  pintarVeiculo(id,cor){if(!CAR_IDS.includes(id)||!this.patrimonio().veiculos.includes(id)||!Object.hasOwn(PAINTS,cor))return false;const colors={...ls.get('gp_car_paint',{})};colors[id]=cor;ls.set('gp_car_paint',colors);if(this.p?.veic?.proprio===id)this.p.veic.cor=PAINTS[cor];return true;}
  usarVeiculo(id) {
    if(!this.on||this.dentro||this.ilha||this.p.modo!=='pe')return 'Saia para a cidade e fique a pé primeiro.';
    if(!this.patrimonio().veiculos.includes(id))return 'Você ainda não possui este veículo.';
    const mode=id==='bike'?'bike':'carro',p=this.p;
    let spot=null;for(let r=0;r<=22&&!spot;r+=2)for(let k=0;k<12;k++){const ang=k*Math.PI/6,x=p.x+Math.cos(ang)*r,y=p.y+Math.sin(ang)*r;if(this.livre(x,y,mode)&&this.livre(x,y,'pe')){spot={x,y};break;}}
    if(!spot)return 'Aproxime-se de uma rua ou área livre.';
    this.stopRoute(false);Object.assign(p,{...spot,modo:mode,veic:{proprio:id,cor:this.corVeiculo(id)},vx:0,vy:0});
    if(mode==='carro')this.ui.zoom(-1);this.som(mode==='carro'?'motor':'oi');return null;
  }
  homeTheme() { return ls.get('gp_casa_tema','original'); }
  homeStyle(){return cleanHomeStyle({theme:this.homeTheme(),decor:this.homeDecor(),tier:this.patrimonio().casa});}
  applyHomeTheme(room,style=this.homeStyle()) {
    const themes={praia:['#BFE3E0',['#E8D9B5','#D8C9A5'],'#2E86C1'],moderna:['#E3E0F5',['#9FB7C9','#8FA7B9'],'#3B3A40'],tropical:['#D7EBC6',['#B5C99A','#A5B98A'],'#27AE60'],elegante:['#FFF1B8',['#C8955C','#B8854C'],'#8E6CCF']};
    const t=themes[style.theme];if(t){room.parede=t[0];room.piso=t[1];for(const f of room.moveis)if(['tapete','sofa','cama'].includes(f.tipo))f.cor=t[2];}
    const tier=style.tier;
    if(tier>=1){room.moveis.push({tipo:'estante',x:43,y:18,w:10,h:6,solid:false});room.moveis.push({tipo:'planta',x:34,y:18,w:6,h:8,solid:false});}
    if(tier>=2){room.moveis.push({tipo:'pc',x:56,y:20,w:10,h:6,solid:false});room.moveis.push({tipo:'som',x:58,y:55,w:10,h:6,solid:false});}
    if(tier>=3){room.parede='#FFF1B8';room.piso=['#E8D9B5','#D8C9A5'];room.moveis.push({tipo:'cofre',x:28,y:59,w:10,h:6,solid:false});room.moveis.push({tipo:'tapete',x:40,y:56,w:16,h:10,solid:false,cor:'#8E3B46'});}
    return decorRoom(room,style.decor);
  }
  homeDecor(){const id=ls.get('gp_home_decor','original');return Object.hasOwn(DECOR,id)?id:'original';}
  setHomeDecor(id){if(!this.morador||!Object.hasOwn(DECOR,id)||(!this.fundador&&this.prog.nivel<DECOR[id].level))return false;ls.set('gp_home_decor',id);if(this.dentro?.minha)this.dentro.room=this.applyHomeTheme(gerarInterior(this.dentro.dono));return true;}
  setHomeTheme(id) {
    const levels={original:1,praia:3,moderna:7,tropical:12,elegante:20};if(!Object.hasOwn(levels,id)||!this.morador?.home||(!this.fundador&&(this.prog?.nivel||1)<levels[id]))return false;
    ls.set('gp_casa_tema',id);ls.set('gp_home_decor','original');
    if(this.dentro?.minha)this.dentro.room=this.applyHomeTheme(gerarInterior(this.dentro.dono));
    return true;
  }
  entrarCasa(lot, dono) {
    if(this.dentro||!dono?.home||this.p.modo!=='pe'||!lot?.moradores?.some(m=>m.u===dono.u))return;
    const room = gerarInterior(dono), st = this.gente.cur.get(dono);
    if(this.morador?.u===dono.u)this.applyHomeTheme(room);
    const emCasa = st && (st.k === 'casa' || st.hidden);
    const minha = this.morador && dono.u === this.morador.u;
    this.dentro = { lot, dono, room, minha, desde: this.t || 0, p: { x: ROOM_W / 2, y: ROOM_H - 16, moving: false }, dormindo: !minha && !!st?.hidden,
      donoPos: !minha && emCasa ? (st.hidden ? posCama(room) : posSofa(room)) : null, fora: { x: this.p.x, y: this.p.y } };
    this.alvo = null; this.keys.clear(); this.joy = { x: 0, y: 0 }; this.stopRoute(false);this.som('porta'); if (!minha) { this.evento('casa'); if (!this.casasVistas?.has(dono.u)) { this.casasVistas.add(dono.u);ls.set('gp_casas_vistas',[...this.casasVistas]);this.prog?.ganhar(10,3,'🏠 Visita'); } }
    this.journalMark('home');if(minha)this.ui.marcoInicial?.('casa');this.ui.entrou(this.dentro, minha || emCasa ? null : st); this.ui.tutorial('casa');
  }
  // conversa com quem dá pista: quest, pista do passo atual ou uma dica da cidade
  conversarNpc(n) {
    const r = this.quests.conversar(n, this.city.moradores), linhas = [`${n.n} · ${n.titulo}`];
    if (r?.pista) { linhas.push(...r.pista); setTimeout(() => this.evento('conversa:' + n.u), 50); return { linhas, quest: null }; }
    if (r?.oferta) return { linhas: [...linhas, '❗ Chega mais… tenho uma história pra te contar.'], quest: r };
    if (r?.entregar) return { linhas: [...linhas, `❓ "${r.entregar.titulo}"… Você conseguiu! 🎉`], quest: r };
    linhas.push(n.dicas[Math.floor(((this.t || 0) * 7) % n.dicas.length)]);
    return { linhas, quest: null };
  }
  // Posto de Saúde: a equipe de verdade (moradores da saúde) trabalhando e pacientes esperando
  entrarAeroporto(id) {
    const station=TERMINAL_STATIONS[id], entrance=AIR_STATIONS[id];
    if(!station||!entrance||this.acaoPonto('aero-'+id)?.tipo!=='aeroIn')return false;
    this.stopRoute();
    this.stopGesture();
    this.keys.clear();this.joy={x:0,y:0};this.p.moving=false;
    const local=id==='solo'?TERMINAL_ENTRY:{x:station.x,y:station.y+3};
    this.dentro={aero:true,room:airportRoom(),desde:this.t||0,p:{...local,moving:false},fora:{x:entrance.x,y:entrance.y}};
    ls.set('gp_pos',{x:entrance.x,y:entrance.y});
    this.som('porta');this.ui.entrouAeroporto();this.ui.prompt();
    return true;
  }
  andarNoAeroporto(id) {
    const D=this.dentro,to=TERMINAL_STATIONS[id];
    if(!D?.aero||!to)return false;
    const route=indoorRoute(D.room,D.p,to);
    this.alvo=route.shift()||null;this.rota=route;
    return !!this.alvo;
  }
  iniciarEntregaMozer({path,cliente}){
    if(!this.on||!this.dentro?.mozer||this.mozerDelivery||!Array.isArray(path)||path.length<1)return Promise.resolve({ok:false});
    const valid=path.map(p=>({x:p.x*TS+TS/2,y:p.y*TS+TS/2}));
    if(!valid.length||valid.some(p=>!this.livre(p.x,p.y,'moto'))||valid.some((p,i)=>i>0&&!segmentFree(valid[i-1],p,(x,y)=>this.livre(x,y,'moto')))){this.ui.toast('Rota bloqueada. Escolha outro pedido.');return Promise.resolve({ok:false});}
    const start=valid[0],target=valid.at(-1),p=this.p;
    this.sairDeCasa();this.stopRoute(false);this.keys.clear();this.joy={x:0,y:0};
    Object.assign(p,{...start,modo:'moto',veic:{cor:'#C83338'},vx:0,vy:0,moving:false,ang:0,nadando:false});
    this.alvoFixo={...target,label:'Entrega de pizza · @'+String(cliente?.u||'morador')};
    return new Promise(resolve=>{this.mozerDelivery={target,cliente,path:valid,hits:0,resolve};this.som('motor');this.ui.toast('🛵 Entrega de pizza! Use o joystick e siga a seta até a casa.');this.ui.hud();this.ui.prompt();});
  }
  encerrarEntregaMozer(ok){
    const d=this.mozerDelivery;if(!d)return false;
    if(ok&&(dist(this.p,d.target)>8||Math.hypot(this.p.vx,this.p.vy)>=15))return false;
    this.mozerDelivery=null;this.alvoFixo=null;this.stopRoute(false);this.keys.clear();this.joy={x:0,y:0};
    Object.assign(this.p,{modo:'pe',veic:null,vx:0,vy:0,moving:false});
    this.som(ok?'missao':'porta');this.ui.toast(ok?'📦 Pizza entregue!':'Entrega cancelada.');this.ui.hud();this.ui.prompt();d.resolve({ok,hits:d.hits});return true;
  }
  entrarMozer(direto=false){
    if(!this.on||this.dentro||this.ilha||this.corrida||this.mozerDelivery)return false;
    if(direto)Object.assign(this.p,{x:MOZER_DOOR.x,y:MOZER_DOOR.y,modo:'pe',veic:null,vx:0,vy:0});
    else if(this.acaoPonto('mozer')?.tipo!=='mozer')return false;
    this.stopRoute(false);this.stopGesture();this.keys.clear();this.joy={x:0,y:0};this.p.moving=false;
    const staff={...lookPadrao(),shirt:'#18191C',pants:'#202025',fantasia:'mozer',hatT:'bandana',hatColor:'#D63838'};
    this.dentro={mozer:true,dono:{u:'mozer',n:'Pizzaria Pixel'},room:mozerRoom(),desde:this.t||0,p:{x:48,y:42,moving:false},fora:{x:this.p.x,y:this.p.y},npcs:[{m:{u:'Pizzaiolo',look:staff},base:{x:67,y:28},ph:1,sentado:true},{m:{u:'Atendente',look:staff},base:{x:49,y:21},ph:2,sentado:true},{m:{u:'Cliente',look:{...lookPadrao(),shirt:'#5B99BF'}},base:{x:13,y:41},ph:3,sentado:true}]};
    this.som('porta');this.ui.entrouMozer?.();this.ui.prompt();return true;
  }
  entrarQuartel(){
    if(this.acaoPonto(QUARTEL.id)?.tipo!=='brigada:entrar')return false;
    this.stopRoute();this.stopGesture();
    this.keys.clear();this.joy={x:0,y:0};this.p.moving=false;
    this.dentro={brigada:true,room:salaQuartel(),desde:this.t||0,p:{...QUARTEL_INICIO,moving:false},fora:{...QUARTEL_PORTA}};
    ls.set('gp_pos',QUARTEL_PORTA);
    this.som('porta');this.ui.entrouQuartel();this.ui.prompt();
    return true;
  }
  andarNoQuartel(id){
    const D=this.dentro,posto=QUARTEL_POSTOS[id];
    if(!D?.brigada||!posto)return false;
    const rota=indoorRoute(D.room,D.p,posto);
    this.alvo=rota.shift()||null;this.rota=rota;
    return !!this.alvo;
  }
  alvoBrigada(){
    const chamado=CHAMADOS[this.carreira.brigada.ativo];
    if(!chamado)return null;
    const ponto=this.w.paradas.find(p=>p.id===chamado.parada);
    return ponto?{x:ponto.x,y:ponto.y,ponto:'brigada-campo',label:chamado.nome,missao:true}:null;
  }
  entrarPosto() {
    const room = gerarPosto(), ms = this.city.moradores.filter(m => m.s === 'ativo' && m !== this.morador);
    const equipe = ms.filter(m => PROF[m.p]?.setor === 'saude').sort((a, b) => hashStr(a.u + hojeKey()) - hashStr(b.u + hojeKey())).slice(0, 3);
    const pacientes = ms.filter(m => PROF[m.p]?.setor !== 'saude').sort((a, b) => hashStr(a.u + 'pac' + hojeKey()) - hashStr(b.u + 'pac' + hojeKey())).slice(0, 3);
    const npcs = [
      ...equipe.map((m, i) => ({ m, papel: ['Atendendo no consultório', 'Na recepção', 'Aplicando vacinas'][i], base: [{ x: 26, y: 50 }, { x: 48, y: 22 }, { x: 80, y: 33 }][i], ph: i * 2 })),
      ...pacientes.map((m, i) => ({ m, papel: 'Esperando a consulta', base: [{ x: 61, y: 49 }, { x: 73, y: 49 }, { x: 14, y: 53 }][i], sentado: true, ph: i })),
    ];
    this.dentro = { posto: true, room, dono: { u: 'posto', n: 'Posto' }, minha: false, desde: this.t || 0, p: { x: ROOM_W / 2, y: ROOM_H - 16, moving: false }, npcs, fora: { x: this.p.x, y: this.p.y } };
    this.alvo = null; this.keys.clear(); this.joy = { x: 0, y: 0 }; this.som('porta'); this.evento('visita:posto');
    this.ui.entrouPosto(this.dentro); this.ui.tutorial('posto');
  }
  sairDeCasa() {
    if(!this.dentro)return;const f=this.dentro.fora;this.dentro=null;this.stopRoute(false);this.keys.clear();this.joy={x:0,y:0};this.p.moving=false;
    // sai pra calçada, um passo pra fora da porta
    let pos = { x: f.x, y: f.y };
    for (const dy of [7, 9, 5, 3]) if (this.livre(f.x, f.y + dy, 'pe')) { pos = { x: f.x, y: f.y + dy }; break; }
    this.p.x = pos.x; this.p.y = pos.y; this.portaBloq = (this.t || 0) + 1.2; this.som('porta'); this.resumeDestination(); this.ui.saiu();
  }
  updateDentro(dt, t) {
    const D=this.dentro,q=D.p,{dx,dy}=this.input(),v=34;
    if(!D.minha&&!D.posto&&!D.qg&&!D.aero&&!D.brigada&&!D.mozer){const host=homeOccupants(D).find(p=>p.nome==='@'+D.dono.u),style=cleanHomeStyle(host?.homeStyle);if(style){const key=JSON.stringify(style);if(D.styleKey!==key){D.room=this.applyHomeTheme(gerarInterior(D.dono),style);D.styleKey=key;}}}
    q.moving = !!(dx || dy);
    if(q.moving){D.rest=null;q.gesto=null;}else if(!gestoAtual(q))q.gesto=null;
    const step=this.alvo?Math.min(v*dt,Math.hypot(this.alvo.x-q.x,this.alvo.y-q.y)):v*dt;
    const nx = q.x + dx * step, ny = q.y + dy * step;
    const lv = D.room.livre || ((x, y) => livreDentro(D.room, x, y)), np = D.room.naPorta || ((x, y) => naPorta(D.room, x, y));
    if (lv(nx, q.y)) q.x = nx; if (lv(q.x, ny)) q.y = ny;
    if (dy > 0 && t - D.desde > 0.6 && np(q.x, q.y + 1)) return this.sairDeCasa();
    if (D.donoPos && !D.dormindo) D.donoPos.x = posSofa(D.room).x + Math.sin(t * 0.6) * 6;
    if (D.npcs) for (const n of D.npcs) { n.x = n.base.x + (n.sentado ? 0 : Math.sin(t * 0.7 + n.ph) * 5); n.y = n.base.y + (n.sentado ? 0 : Math.cos(t * 0.5 + n.ph) * 2); }
    this.ui.prompt();
  }
  // desenho do cômodo, em tela cheia (chamado pelo app no lugar do mapa)
  renderDentro(ctx, cw, ch, t, dpr) {
    const D = this.dentro, RW = D.room.W || ROOM_W, RH = D.room.H || ROOM_H, s = Math.max(D.aero||D.brigada?1:2, Math.floor(Math.min(cw / (RW + 8), (ch - 120 * dpr) / (RH + 8))));
    const ox = Math.round((cw - RW * s) / 2), oy = Math.round((ch - RH * s) / 2 - 20 * dpr);
    D.tf = { s, ox, oy };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0B1730'; ctx.fillRect(0, 0, cw, ch);
    ctx.setTransform(s, 0, 0, s, ox, oy); ctx.imageSmoothingEnabled = false;
    const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }; P.ctx = ctx; P.escala = D.aero||D.posto||D.qg||D.brigada||D.mozer ? 1.3 : 1.8;
    if (D.qg) desenharQG(P, ctx, D.room, t); else if (D.posto) desenharPosto(P, ctx, D.room, t); else if(D.aero) drawTerminal(P,ctx,t); else if(D.brigada) desenharQuartel(P,ctx,t); else if(D.mozer) drawMozerRoom(P,ctx,t); else desenharInterior(P, ctx, D.room, t);
    const ents = [],visitors=homeOccupants(D,t),ownerOnline=visitors.some(p=>p.nome==='@'+D.dono?.u);
    for(const p of visitors){const x=p.dx??p.x,y=p.dy??p.y;ents.push({y,f:()=>desenharGesto(ctx,(xx,yy,pose)=>desenharBoneco(P,xx,yy,p.look||{},t,{walk:p.moving,corte:p.rest?yy-2:null,pose}),x,y+1+(p.rest?2:0),p.look,t,p.rest?null:gestoAtual(p),p.gestoInicio,P.escala)});}
    if (D.npcs) for (const n of D.npcs) ents.push({ y: n.y ?? n.base.y, f: () => desenharBoneco(P, n.x ?? n.base.x, (n.y ?? n.base.y) + 1, n.m.look || outfitOf(n.m), t, { walk: !n.sentado }) });
    if (D.donoPos&&!ownerOnline) ents.push({ y: D.donoPos.y, f: () => {
      const lk = restoreCatGift(D.dono.u,D.dono.look || outfitOf(D.dono));
      if (D.dormindo) { desenharBoneco(P, D.donoPos.x, D.donoPos.y, lk, t, { corte: D.donoPos.y - 7 }); const cama = D.room.moveis.find(f => f.tipo === 'cama'); P(cama.x + 1, D.donoPos.y - 7, cama.w - 2, 8, cama.cor); const zy = D.donoPos.y - 18 - ((t * 5) % 6); pixelText(ctx, 'Z', D.donoPos.x + 4, zy, '#0B2545'); }
      else desenharBoneco(P, D.donoPos.x, D.donoPos.y + 1, lk, t, { walk: true });
    } });
    if (D.aero) for (const [id,pos] of Object.entries(TERMINAL_STATIONS)){
      const y=pos.y-10;
      ents.push({y,f:()=>desenharBoneco(P,pos.x+4,y,AIR_CREW[id],t)});
    }
    if (D.room.ents) ents.push(...D.room.ents(P, ctx, t, desenharBoneco));
    if(D.brigada)for(const [i,spot] of Object.values(QUARTEL_POSTOS).entries()){
      const y=spot.y-11,x=spot.x+Math.sin(t*1.1+i)*3;
      ents.push({y,f:()=>desenharBoneco(P,x,y,spot.look,t,{walk:Math.cos(t*1.1+i)>.35})});
    }
    const playerLook=D.aero?this.visualAviacao():D.brigada?this.visualBrigada():this.p.look;
    ents.push({ y: D.p.y, f: () => {
      if(!D.rest&&gestoAtual(D.p))desenharGesto(ctx,(x,y,pose)=>desenharBoneco(P,x,y,playerLook,t,{pose}),D.p.x,D.p.y+1,playerLook,t,gestoAtual(D.p),D.p.gestoInicio,P.escala);
      else desenharBoneco(P,D.p.x,D.p.y+1+(D.rest?2:0),playerLook,t,{walk:D.p.moving,corte:D.rest?D.p.y-1:null});
    } });
    if (this.pet) ents.push({ y: D.p.y + 6, f: () => desenharDog(P, Math.round(D.p.x - 8), Math.round(D.p.y + 2), this.pet.cor, t, D.p.moving, 1, this.jeitoPet(t, D.p.moving)) });
    ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
    // nomes (tela)
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const tag = (txt, x, y, cor) => { ctx.font = `600 ${Math.round(12 * dpr)}px "Pixelify Sans", sans-serif`; ctx.lineWidth = 3 * dpr; ctx.strokeStyle = 'rgba(11,23,48,.95)'; ctx.strokeText(txt, x, y); ctx.fillStyle = cor; ctx.fillText(txt, x, y); };
    tag('▼ ' + this.p.nome, ox + D.p.x * s, oy + (D.p.y - 16) * s, '#FFD166');
    if(D.homeFX&&D.homeFX.until>t)tag(D.homeFX.icon,ox+D.homeFX.x*s,oy+(D.homeFX.y-(2-D.homeFX.until+t)*4)*s,'#F6A9EA');
    if(D.rest)tag(D.rest==='cama'?'Zz':'♪',ox+(D.p.x+5)*s,oy+(D.p.y-8)*s,'#C8B9FF');
    if (D.room.tags) for (const g of D.room.tags) tag(g.txt, ox + g.x * s, oy + g.y * s, g.cor);
    for(const p of visitors){const x=p.dx??p.x,y=p.dy??p.y;tag('● '+p.nome,ox+x*s,oy+(y-16)*s,'#64E9D3');if(p.rest)tag(p.rest==='cama'?'Zz':'♪',ox+(x+5)*s,oy+(y-8)*s,'#C8B9FF');if(p.look?.supportTitle)tag(p.look.supportTitle,ox+x*s,oy+(y-20)*s,'#FFD166');}
    if (D.donoPos&&!ownerOnline) {
      const title=restoreCatGift(D.dono.u,D.dono.look||outfitOf(D.dono)).supportTitle;
      tag('@' + D.dono.u, ox + D.donoPos.x * s, oy + (D.donoPos.y - 15) * s, '#FFFFFF');
      if(title)tag(title,ox+D.donoPos.x*s,oy+(D.donoPos.y-19)*s,'#FFD166');
    }
    if(this.p.look?.supportTitle)tag(this.p.look.supportTitle,ox+D.p.x*s,oy+(D.p.y-20)*s,'#FFD166');
    if (D.npcs) for (const n of D.npcs) { const mk = this.quests.marcador(n.m.u, this.city.moradores); tag((mk ? (mk === '?' ? '❓ ' : '❗ ') : '') + '@' + n.m.u, ox + (n.x ?? n.base.x) * s, oy + ((n.y ?? n.base.y) - 15) * s, mk ? '#FFD166' : '#FFFFFF'); }
    if(D.brigada)for(const spot of Object.values(QUARTEL_POSTOS))tag(spot.nome,ox+spot.x*s,oy+(spot.y-25)*s,'#ffe3b6');
    if(!D.qg&&!D.posto&&!D.aero&&!D.brigada&&homeSupported())tag('● '+(visitors.length+1)+(D.mozer?' na pizzaria':' na casa'),cw/2,oy-4*dpr,'#64E9D3');
    ctx.font = `${Math.round(9 * dpr)}px "Press Start 2P", monospace`; ctx.fillStyle = '#FFD166';
    if(!D.mozer)ctx.fillText(D.brigada?'QUARTEL GUARDA DA COSTA':D.aero?'TERMINAL COSTA DO SOL':D.qg?'QG DA POLÍCIA':D.posto?'POSTO DE SAÚDE':D.minha ? 'MINHA CASA' : `CASA DE @${D.dono?.u||''}`.toUpperCase(), cw / 2, oy - 16 * dpr);
  }
  tapDentro(px,py){
    const D=this.dentro,tf=D?.tf;if(!tf)return;
    const to={x:(px-tf.ox)/tf.s,y:(py-tf.oy)/tf.s};
    if(to.x<0||to.y<0||to.x>(D.room.W||ROOM_W)||to.y>(D.room.H||ROOM_H))return;
    const route=indoorRoute(D.room,D.p,to);D.rest=null;D.p.gesto=null;this.alvo=route.shift()||null;this.rota=route;
  }

  conversar(m) {
    this.journalMark('social');const st = this.gente.cur.get(m), prof = profTxt(m), b = BAIRRO[m.b];
    const novo = !this.album.has(m.u);
    if (novo) { this.album.add(m.u); ls.set('gp_album', [...this.album]); this.som('oi'); this.prog?.ganhar(10, 5, '📒 Novo amigo'); }
    this.eco.atualizarDia();if(!this.eco.diario.conversas.includes(m.u))this.evento('falar:' + [PROF[m.p]?.setor, m.fundador ? 'fundador' : ''].filter(Boolean).join('|'));
    const slot = Math.floor((this.gente.s || 0) / 6);
    const linhas = [];
    if (this.dentro && this.dentro.dormindo) linhas.push('Hã?! Quem tá aí?! 😳 Ah… oi. Eu tava dormindo…');
    else if (this.dentro) linhas.push(`Opa, entra! Fica à vontade, a casa é tua. 🏠`);
    linhas.push(`Eu sou ${m.n}, ${prof.toLowerCase()}${b && m.b !== 'outros' ? ' de ' + b.nome : ''}.`);
    if (m.fundador) linhas.push(`Sabia que eu sou o fundador nº ${m.fundador}? Meu nome tá cravado na placa lá na entrada da cidade!`);
    if (st && !st.hidden && !this.dentro) linhas.push(`${st.emoji} ${this.gente.frase(m, st, slot)}`);
    if (this.pet && hashStr(m.u) % 3 === 0) linhas.push(`Que caramelo lindo! Como ele chama? ${this.pet.nome}? Perfeito. 🐶`);
    linhas.push(DICAS[hashStr(m.u + slot) % DICAS.length]);
    let bicoNovo = false;
    const feitos = this.bicos.conversar(m, this.eco);
    for (const b of feitos) {
      linhas.splice(1, 0, b.tipo === 'entrega' && b.t === m.u ? `Ah, recado do @${b.g}! Valeu por trazer. 📜` : `Você conseguiu! Muito obrigado(a)! 📜✅`);
      this.prog?.ganhar(b.xp, b.moedas, `📜 Bico pro @${b.g}`); this.eco.somar(b.g, 30); this.evento('bico');
    }
    if (!feitos.length && !this.dentro) { const fala = this.bicos.oferecer(m, this.city.moradores, this.pt.dogs, this.pet); if (fala) { linhas.splice(1, 0, `${fala} (📜 bico aceito!)`); bicoNovo = true; } }
    const subiu = this.eco.conversouHoje(m.u), cor = this.eco.coracoes(m.u);
    if (subiu) { linhas.push(`❤️ A gente tá ficando amigo! (${cor} coração${cor > 1 ? 'ões' : ''})`); this.prog?.ganhar(10, 20, '❤️ Amizade'); }
    const ped = this.eco.pedidos(this.city.moradores).find(p => p.m.u === m.u && !p.feito);
    if (ped) linhas.splice(1, 0, `Ah! Deixei um pedido no Quadro da Câmara: preciso de ${ped.n}× ${ITENS[ped.k]?.n || { peixe: 'peixe', artefato: 'artefato', prato: 'prato pronto' }[ped.k]}. Me ajuda?`);
    const quest = this.quests.conversar(m, this.city.moradores);
    if (quest?.oferta) linhas.splice(1, 0, `❗ Ei, ${this.p.nome.replace(/^@/, '')}! Preciso da tua ajuda com uma coisa…`);
    if (quest?.entregar) linhas.splice(1, 0, `❓ E aí, conseguiu? "${quest.entregar.titulo}"… Conseguiu mesmo! Muito obrigado(a)! 🎉`);
    return { m, linhas, novo, total: this.album.size, coracoes: cor, bicoNovo, quest };
  }

  // Navegação em grade: escolhe um ponto alcançável e não atravessa casas.
  rotaAte(wx, wy, retry=false) {
    if (!this.on || this.dentro || this.ilha || this.corrida || !Number.isFinite(wx) || !Number.isFinite(wy)||wx<0||wy<0||wx>=MAP_W*TS||wy>=MAP_H*TS) return false;
    this.rota = []; this.alvo = null;this._routeGoal={x:wx,y:wy};if(!retry)this._routeRetry=0;
    const mode=this.p.modo||'pe';
    const W = MAP_W, H = MAP_H, N = W * H, S = TS;
    const tx = Math.max(0, Math.min(W - 1, Math.floor(wx / S))), ty = Math.max(0, Math.min(H - 1, Math.floor(wy / S)));
    const sx = Math.max(0, Math.min(W - 1, Math.floor(this.p.x / S))), sy = Math.max(0, Math.min(H - 1, Math.floor(this.p.y / S)));
    const idx = (x,y) => y * W + x, pt = k => ({x:(k % W + .5) * S,y:(Math.floor(k / W) + .5) * S});
    const can = (a,b) => segmentFree(a,b,(x,y)=>this.livre(x,y,mode));
    const start = idx(sx,sy), target = idx(tx,ty), prev = new Int32Array(N).fill(-2), q = new Int32Array(N);
    let read=0, write=0, best=start, bd=Infinity;
    const pos = {x:this.p.x,y:this.p.y};
    if(can(pos,{x:wx,y:wy})){if(Math.hypot(wx-pos.x,wy-pos.y)>=3)this.alvo={x:wx,y:wy};return true;}
    for(let y=Math.max(0,sy-1);y<=Math.min(H-1,sy+1);y++) for(let x=Math.max(0,sx-1);x<=Math.min(W-1,sx+1);x++) {
      const k=idx(x,y), p=pt(k); if(can(pos,p)) {prev[k]=-1;q[write++]=k;}
    }
    if(!write) { if(can(pos,{x:wx,y:wy})) {this.alvo={x:wx,y:wy};return true;} return false; }
    while(read<write) {
      const k=q[read++], p=pt(k), x=k%W, y=Math.floor(k/W), d=(p.x-wx)**2+(p.y-wy)**2;
      if(d<bd){bd=d;best=k;}
      if(k===target)break;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;
        const n=idx(nx,ny);if(prev[n]!==-2||!can(p,pt(n)))continue;
        prev[n]=k;q[write++]=n;
      }
    }
    const route=[];for(let k=best;k>=0;k=prev[k])route.push(pt(k));route.reverse();
    if(can(pt(best),{x:wx,y:wy}))route.push({x:wx,y:wy});
    const simple=[];let origin=pos;
    for(let i=0;i<route.length;){let j=i;while(j+1<route.length&&j-i<(mode==='pe'?8:3)&&can(origin,route[j+1]))j++;simple.push(route[j]);origin=route[j];i=j+1;}
    while(simple.length&&Math.hypot(simple[0].x-pos.x,simple[0].y-pos.y)<3)simple.shift();
    this.alvo=simple.shift()||null;this.rota=simple;return !!this.alvo || bd<S*S;
  }
  tap(wx, wy) { if (this.on && !this.dentro && !this.ilha&&!this.corrida) return this.rotaAte(wx, wy); }
  resumeDestination() {
    if (this.alvoFixo?.bus) this.alvoFixo = this.alvoFixo.afterBus || null;
    if (this.alvoFixo) this.rotaAte(this.alvoFixo.x, this.alvoFixo.y);
  }
  guideTarget() {
    if (this.dentro || this.ilha) return null;
    if (this.corrida) return { ...this.cps[this.corrida.i], label: 'Próximo arco da corrida' };
    return this.alvoFixo || this.alvoMissao() || this.alvoBico();
  }
  stopRoute(clearMarker=true){this.alvo=null;this.rota=[];this._routeGoal=null;this._routeRetry=0;if(clearMarker)this.alvoFixo=null;if(this.p){this.p.vx=this.p.vy=0;}}

  recordePeixe(pe) {
    const r = this.recordes.peixe ||= {}, antes = r[pe.id] || 0;
    if (pe.cm > antes) { r[pe.id] = pe.cm; ls.set('gp_recordes', this.recordes); if (antes) setTimeout(() => this.ui.toast(`🏅 Recorde pessoal de ${pe.nome}: ${pe.cm} cm!`), 2500); }
  }
  iniciarJet() {
    if (this.p.modo !== 'jet' || !this.jetRetorno || this.jetCircuit || this.jetTrial) return;
    const gates = jetCourse(this.w, this.jetRetorno);
    if (gates.length !== 5) return this.ui.toast('Circuito indisponível. O passeio está aberto.');
    this.jetCircuit = { gates, index: 0, elapsed: 0 };
    this.ui.banner('Circuito das boias', 'Siga a seta e passe entre as cinco duplas de boias. Você tem 60 segundos.');
  }
  passoJet(dt) {
    if (this.jetTrial) {
      this.jetTrial.remaining -= dt;
      if (this.jetTrial.remaining <= 0 || dist(this.p, this.jetRetorno) > 82) {
        const position = this.jetRetorno;
        Object.assign(this.p, position, { modo:'pe',veic:null,vx:0,vy:0,moving:false });
        this.jetRetorno = this.jetTrial = null;
        this.ui.toast('Fim do passeio de teste. Use o aluguel para experimentar de novo.');
      }
      return;
    }
    const run = this.jetCircuit;
    if (!run) return;
    run.elapsed += dt;
    if (run.elapsed > 60) {
      this.jetCircuit = null;
      return this.ui.toast('Tempo esgotado. Volte ao aluguel para tentar novamente.');
    }
    if (dist(run.gates[run.index], this.p) > 12) return;
    this.som('concha');
    if (++run.index < run.gates.length) return;
    this.jetCircuit = null;
    const ms = Math.round(run.elapsed * 1000), best = this.recordes.jet;
    if (!best || ms < best) {
      this.recordes.jet = ms;
      ls.set('gp_recordes', this.recordes);
    }
    this.journalMark('leisure');
    const coins = this.prog?.ganharRepetivel('jet', 35, 35, 'Circuito das boias') || 0;
    this.ui.banner(!best || ms < best ? 'Recorde no jet ski!' : 'Circuito concluído!', (ms / 1000).toFixed(1) + ' s · +' + coins + ' 🪙');
  }
  // ---------- corrida de bike pela orla ----------
  iniciarCorrida(treino = false) {
    const p = this.p;
    if (p.modo !== 'bike') Object.assign(p, { modo: 'bike', veic: {} });
    p.x = this.spotsJogo.corrida.x; p.y = this.spotsJogo.corrida.y; p.vx = p.vy = 0;
    this.stopRoute();
    this.corrida = { i: 0, elapsed: -2500, treino, limit: treino ? 3 : this.cps.length, trace: [], sample: 0, splits: [] };
    this.ui.banner(treino ? '🚲 Treino da orla' : '🏁 Corrida da orla', '3… 2… 1… passe pelos ' + this.corrida.limit + ' arcos.'); this.som('motor');
  }
  passoCorrida(t, dt) {
    const C = this.corrida;
    C.elapsed += dt * 1000;
    if (C.elapsed < 0) { this.p.vx = this.p.vy = 0; return; }
    if (!C.largou) { C.largou = true; this.som('missao'); this.ui.toast('🚴 VAI!'); }
    if (!C.treino && C.elapsed >= C.sample && C.trace.length < 480) {
      C.trace.push([Math.round(this.p.x),Math.round(this.p.y)]);
      C.sample += 250;
    }
    const cp = this.cps[C.i];
    if (Math.hypot(cp.x - this.p.x, cp.y - this.p.y) < 11) { C.splits.push(Math.round(C.elapsed)); C.i++; this.som('concha'); this.fx.push({ x: cp.x, y: cp.y, t0: t }); try { navigator.vibrate?.(20); } catch {} }
    if (C.i >= C.limit) {
      if (C.treino) {
        this.corrida = null;
        return this.ui.banner('Treino concluído!', 'Volte à largada para tentar os seis arcos.');
      }
      const ms = C.elapsed, rec = this.recordes.corrida, novo = !rec || ms < rec; this.corrida = null;
      if (novo) { this.recordes.corrida = ms; this.recordes.corridaGhost = C.trace; this.recordes.corridaSplits = C.splits; ls.set('gp_recordes', this.recordes); }
      const moedas = this.prog?.ganharRepetivel('corrida',40,Math.max(15,Math.min(90,Math.round(100-ms/1000))), `🏁 Corrida em ${(ms / 1000).toFixed(1)}s${novo ? ' · 🏅 RECORDE' : ''}`)||0; this.evento('corrida');
      this.ui.banner(novo ? '🏅 Novo recorde!' : '🏁 Chegou!', `${(ms / 1000).toFixed(1)} segundos · +${moedas} 🪙`);
    } else if (C.elapsed > 120000) { this.corrida = null; this.ui.toast('⏱️ Tempo esgotado. Tenta de novo!'); }
  }

  // ---------- ilhas ----------
  repararMissoes() {
    const facts = {
      praia: this.praias.size,
      'peixe:marlim': this.peixes?.marlim > 0 ? 1 : 0,
      cargo3: Object.values(this.carreira.d.xp).some(xp => xp >= 180) ? 1 : 0,
      checkup: localStorage.getItem('gp_checkup') === hojeKey() ? 1 : 0,
      'ilha:escalvada': this.pistaTesouro || this.tesouro ? 1 : 0,
      'farol:escalvada': this.pistaTesouro || this.tesouro ? 1 : 0,
      tesouro: this.tesouro ? 1 : 0
    };
    for (const id of this.cavados) facts['buraco:' + id] = 1;
    for (const id of ['igreja', 'radium']) if (this.visitados.has(id)) facts['visita:' + id] = 1;
    const changed = this.quests.recuperar(facts);
    return this.repararQuestTesouro() || changed;
  }
  proximaPraia() {
    let nearest = null, distance = Infinity;
    for (const beach of LUGARES) {
      if (!beach.praia || this.praias.has(beach.id)) continue;
      const point = { x: (beach.x + beach.w / 2) * TS, y: (beach.y + beach.h / 2) * TS };
      const d = dist(point, this.p);
      if (d < distance) { nearest = point; distance = d; }
    }
    return nearest;
  }
  repararQuestTesouro(){if(repararTesouro(this.quests.d.ativas['tesouro-2'],this.tesouro)){this.quests.salvar();return true;}return false;}
  irIlha(id) {
    const il = this.ilhasGer[id] ||= gerarIlha(id);
    this.ilha = { il, p: { x: il.spawn.x, y: il.spawn.y, vx: 0, vy: 0, moving: false } };
    this.alvo = null; this.keys.clear(); this.joy = { x: 0, y: 0 }; this.trilha = [];
    if (!this.ilhaDia.visitou?.includes(id)) { (this.ilhaDia.visitou ||= []).push(id); ls.set('gp_ilhadia', this.ilhaDia); this.prog?.ganhar(40, 20, `⛵ ${il.def.nome}`); }
    this.evento('ilha:'+id);this.repararQuestTesouro();this.ui.entrouIlha(il);
  }
  sairIlha(silencioso) {
    this.ilha = null; this.alvo = null; this.p.x = this.pier.ponta.x - 10; this.p.y = this.pier.ponta.y; this.p.vx = this.p.vy = 0;
    if (!silencioso) this.ui.saiuIlha();
  }
  updateIlha(dt, t) {
    const I = this.ilha, q = I.p, { dx, dy, len } = this.input();
    const v = tileIlha(I.il, q.x, q.y), raso = v === IT.SHALLOW, mata = v === IT.FOREST;
    const correndo = this.run || this.keys.has('Shift');
    const max = (correndo ? 32 : 20) * (raso ? 0.55 : mata ? 0.7 : 1), b = 1 - Math.exp(-14 * dt);
    q.vx += (dx * max - q.vx) * b; q.vy += (dy * max - q.vy) * b; q.moving = Math.hypot(q.vx, q.vy) > 5; q.nadando = raso;
    const nx = q.x + q.vx * dt, ny = q.y + q.vy * dt;
    if (livreIlha(I.il, nx, q.y)) q.x = nx; else { q.vx = 0; this.alvo = null; }
    if (livreIlha(I.il, q.x, ny)) q.y = ny; else { q.vy = 0; this.alvo = null; }
    if (q.moving) { this.trilha.push({ x: q.x, y: q.y }); if (this.trilha.length > 40) this.trilha.shift(); }
    this.ui.prompt();
  }
  pertoIlha() {
    const I = this.ilha, il = I.il, q = I.p, D = this.ilhaDia;
    if (Math.hypot(q.x - il.spawn.x, q.y - il.spawn.y) < 12) return { tipo: 'voltar', label: '⛵ Voltar pro continente' };
    for (const o of il.obj) {
      if (Math.hypot(o.x - q.x, o.y - q.y) > 14) continue;
      if (o.tipo === 'farol') return { tipo: 'farol', label: '🗼 Subir no farol' };
      if (o.tipo === 'mirante') return { tipo: 'olhar', label: '🔭 Olhar o horizonte' };
      if (o.tipo === 'naufragio') return { tipo: 'naufragio', label: D.naufragio ? '⚓ O naufrágio (já explorado hoje)' : '⚓ Explorar o naufrágio' };
      if(o.tipo==='tesouro'&&!this.tesouro&&this.quests.ativa('tesouro-2'))return {tipo:'tesouro',label:podeCavar(this.quests.d.ativas['tesouro-2'],this.eco.tem('mapa')||this.eco.museu.has('mapa'),this.pistaTesouro,this.tesouro)?'⛏️ Escavar o baú':'🔎 Investigar a areia'};
    }
    const pc = il.pocas.find(p => Math.hypot(p.x - q.x, p.y - q.y) < 9 && !D.pocas.includes(il.id + p.id));
    if (pc) return { tipo: 'poca', pc, label: '🦀 Olhar a poça de maré' };
    const v = tileIlha(il, q.x, q.y), tx = Math.floor(q.x / 8), ty = Math.floor(q.y / 8);
    if (v === IT.SAND || v === IT.CAIS || v === IT.SHALLOW) {
      const agua = [-2, -1, 1, 2].some(k => [IT.WATER, IT.SHALLOW].includes(il.g[ty * il.W + tx + k]) || [IT.WATER, IT.SHALLOW].includes(il.g[(ty + k) * il.W + tx]));
      if (agua) return { tipo: 'pescar', label: '🎣 Pescar (peixe de ilha)' };
    }
    return null;
  }
  async agirIlha(a) {
    const D = this.ilhaDia, G = (xp, m, txt) => this.prog?.ganhar(xp, m, txt), salva = () => ls.set('gp_ilhadia', D);
    if (a.tipo === 'voltar') return this.sairIlha();
    if(a.tipo==='farol'){const st=this.quests.d.ativas['tesouro-2'];if(st?.passo===0)this.evento('ilha:escalvada');if(st&&(st.passo===1||st.passo===2)&&!this.tesouro&&!this.pistaTesouro){const ok=await this.ui.minigame('pistaTesouro');if(!ok)return;this.pistaTesouro=true;ls.set('gp_pista_tesouro',true);}if(!D.farol){D.farol=true;salva();G(60,40,'🗼 Farol');this.evento('farol:escalvada');}else if(st?.passo===1)this.quests.evento('farol:escalvada');if(this.repararQuestTesouro())return this.ui.banner('📜 Missão recuperada!','Volte ao Tito para concluir.');return this.ui.toast(this.pistaTesouro?'🧭 Pista guardada! Procure o X ao sul da ilha.':'🗼 Que vista da costa de Guarapari!');}
    if (a.tipo === 'olhar') { this.som('oi'); return this.ui.toast(['🐬 Golfinhos passando lá no fundo!', '🐋 Será uma baleia jubarte? Elas passam por aqui no inverno.', '⛵ Um veleiro cruzando o horizonte.', '🌅 Daqui o pôr do sol deve ser lindo.'][Math.floor(Math.random() * 4)]); }
    if (a.tipo === 'naufragio') {
      if (D.naufragio) return this.ui.toast('⚓ Já vasculhou o naufrágio hoje. A maré traz coisa nova amanhã.');
      D.naufragio = true; salva(); const id = ['ancora', 'garrafa', 'ficha', 'garrafa'][Math.floor(Math.random() * 4)]; this.eco.add(id); this.som('missao'); return G(40, 0, `⚓ Achou: ${ITENS[id].e} ${ITENS[id].n}`);
    }
    if (a.tipo === 'tesouro') {
      if(this.tesouro)return this.ui.toast('Tesouro já encontrado.');
      if (!(this.eco.tem('mapa') || this.eco.museu.has('mapa'))) return this.ui.toast('❌ Sem o Mapa do tesouro de 1677 você não sabe onde cavar. Procure cavando os pontos brilhando no continente!');
      if(!podeCavar(this.quests.d.ativas['tesouro-2'],this.eco.tem('mapa')||this.eco.museu.has('mapa'),this.pistaTesouro,this.tesouro))return this.ui.toast('🗼 Falta decifrar a pista no farol.');
      const ilha=this.ilha;
      const ok=await this.ui.minigame('escavaTesouro',{
        camada:ls.get('gp_camadas_tesouro',0), guardarCamada:n=>ls.set('gp_camadas_tesouro',n)
      });
      if(!ok||this.tesouro||this.ilha!==ilha||!this.on)return;
      this.tesouro = true; ls.set('gp_tesouro', true); ls.set('gp_camadas_tesouro',0); this.som('missao'); G(400, 1200, '💰 TESOURO DE 1677'); this.evento('tesouro');this.ui.registrarTesouro?.();
      return this.ui.banner('💰 Você achou o tesouro de 1677!', 'Um baú cheio de moedas antigas.  +1.200 🪙');
    }
    if (a.tipo === 'poca') {
      D.pocas.push(this.ilha.il.id + a.pc.id); salva();
      let tot = 0; BICHOS.forEach(b => (tot += b.p)); let r = Math.random() * tot, b = BICHOS[0]; for (const x of BICHOS) { if ((r -= x.p) < 0) { b = x; break; } }
      const novo = !this.bichos[b.id]; this.bichos[b.id] = (this.bichos[b.id] || 0) + 1; ls.set('gp_bichos', this.bichos); this.evento('bicho'); this.som(novo ? 'missao' : 'oi');
      if (novo) { G(50, 60, `📸 Espécie nova: ${b.e} ${b.n}`); if (Object.keys(this.bichos).length === BICHOS.length) this.ui.banner('🔬 Todos os bichos da maré!', 'Você é bióloga(o) marinha(o) honorária(o)'); }
      else G(10, 5, `📸 ${b.e} ${b.n} (foto e soltou)`);
      return;
    }
    if (a.tipo === 'pescar') return this.playLeisure('pescar', { ilha: true });
  }
  renderIlha(ctx, cw, ch, t, dpr, z) {
    const I = this.ilha, il = I.il, q = I.p, s = z * dpr, Wp = il.W * 8, Hp = il.H * 8;
    const vw = cw / s, vh = ch / s;
    let cx = q.x - vw / 2, cy = q.y - vh * 0.48;
    cx = vw >= Wp ? (Wp - vw) / 2 : Math.max(0, Math.min(Wp - vw, cx)); cy = vh >= Hp ? (Hp - vh) / 2 : Math.max(0, Math.min(Hp - vh, cy));
    I.tf = { s, cx, cy };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0B4F6C'; ctx.fillRect(0, 0, cw, ch);
    ctx.setTransform(s, 0, 0, s, -Math.round(cx * s), -Math.round(cy * s)); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(il.canvas, 0, 0, Wp, Hp);
    const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }; P.ctx = ctx; P.escala = 0;
    desenharIlhaViva(P, il, t, { pocas: this.ilhaDia.pocas.filter(x => x.startsWith(il.id)).map(x => x), tesouro: this.tesouro,pista:this.pistaTesouro&&this.quests.d.ativas['tesouro-2']?.passo===2 });
    if (this.pet) { const tr = this.trilha[Math.max(0, this.trilha.length - 14)] || { x: q.x - 8, y: q.y + 2 }; desenharDog(P, Math.round(tr.x), Math.round(tr.y + 2), this.pet.cor, t, q.moving, q.vx >= 0 ? 1 : -1, this.jeitoPet(t, q.moving)); }
    if (q.nadando) desenharBoneco(P, q.x, q.y + 2, this.p.look, t, { corte: q.y - 2 }); else desenharBoneco(P, q.x, q.y + 1, this.p.look, t, { walk: q.moving });
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.font = `600 ${Math.round(13 * dpr)}px "Pixelify Sans", sans-serif`; ctx.lineWidth = 3.5 * dpr; ctx.strokeStyle = 'rgba(11,23,48,.95)';
    const st=this.quests.d.ativas['tesouro-2'],dest=il.id==='escalvada'&&st?(st.passo<2||!this.pistaTesouro&&!this.tesouro?il.obj.find(o=>o.tipo==='farol'):st.passo===2&&!this.tesouro?il.obj.find(o=>o.tipo==='tesouro'):st.passo>=3?il.spawn:null):null;if(dest&&Math.hypot(dest.x-q.x,dest.y-q.y)>15){const a=Math.atan2(dest.y-q.y,dest.x-q.x);ctx.save();ctx.translate((q.x-cx)*s+Math.cos(a)*34*dpr,(q.y-cy)*s+Math.sin(a)*34*dpr);ctx.rotate(a);ctx.fillStyle='#FFD166';ctx.beginPath();ctx.moveTo(10*dpr,0);ctx.lineTo(-6*dpr,-6*dpr);ctx.lineTo(-6*dpr,6*dpr);ctx.closePath();ctx.fill();ctx.restore();}
    const lx = (q.x - cx) * s, ly = (q.y - 12 - cy) * s; ctx.strokeText('▼ ' + this.p.nome, lx, ly); ctx.fillStyle = '#FFD166'; ctx.fillText('▼ ' + this.p.nome, lx, ly);
  }
  tapIlha(px, py) { const tf = this.ilha?.tf; if (tf) this.alvo = { x: px / tf.s + tf.cx, y: py / tf.s + tf.cy }; }

  // ---------- desenho no mapa ----------
  draw(ctx, t, P, view) {
    if (!P.ctx) P.ctx = ctx; // cachorros e detalhes HD desenham direto no canvas
    this.t = t; P.ctx = ctx; P.escala = 0;
    this.passoTrilhos(t);
    desenharNatalCidade(P, this.w, t, view, this.on ? this.natalCidade() : []);
    desenharPontos(P, this.pt, t, view, pixelText, ctx);
    this.eco.draw(P, ctx, t, view);if(this.showroom&&Math.abs(this.showroom.y-view.y)<view.h+30&&Math.abs(this.showroom.x-view.x)<view.w+30)drawShowroom(ctx,P,this.showroom,t);if(this.w.social?.vila&&Math.abs(this.w.social.vila.cy-view.y)<view.h+130)drawNatal(P,this.w.social.vila,t,this.on?this.natalItens():[]);if(this.w.social&&Math.abs(this.w.social.praca.cy-view.y)<view.h+70)animarFonte(P,this.w.social,t);
    { const pr = this.pier; if (pr && pr.x1 > view.x - 20 && pr.x0 < view.x + view.w + 20 && pr.y0 > view.y - 30 && pr.y0 < view.y + view.h + 30) {
      P(pr.x0, pr.y0 + 7, pr.x1 - pr.x0, 1, 'rgba(0,0,0,.25)'); P(pr.x0, pr.y0, pr.x1 - pr.x0, 6, '#A0703F');
      for (let x = pr.x0; x < pr.x1; x += 2) P(x, pr.y0, 0.5, 6, '#7A5230');
      for (let x = pr.x0 + 4; x < pr.x1; x += 10) { P(x, pr.y0 + 6, 1, 3, '#5A3A22'); P(x, pr.y0 - 2, 1, 2, '#5A3A22'); }
      const bx=pr.ponta.x+12,by=pr.y0+3;barcoPraia(P,bx,by,t);
    } }
    { const ag = this.agencia; if (ag.y > view.y - 30 && ag.y < view.y + view.h + 30) { // placa da Agência do Trabalhador
      P(ag.x - 1, ag.y - 12, 1, 12, '#555'); P(ag.x - 9, ag.y - 19, 18, 8, '#0B2545'); P(ag.x - 9, ag.y - 19, 18, 1, '#2E86C1'); pixelText(ctx, 'VAGAS', ag.x - 9 + 0.5, ag.y - 18, '#FFD166'); } }
    if (this.on && this.carreira.atual && !this.dentro) { const lt = this.localTrabalho(); if (lt && lt.y > view.y - 20 && lt.y < view.y + view.h + 20) { // marca do teu lugar de trabalho
      const b = Math.abs(Math.sin(t * 3)) * 2; P(lt.x - 4, lt.y + 2, 9, 1, 'rgba(255,209,102,.7)'); P(lt.x - 3, lt.y - 9 - b, 7, 5, '#8A5A35'); P(lt.x - 1, lt.y - 10 - b, 3, 1, '#5A3A22'); P(lt.x - 3, lt.y - 7 - b, 7, 1, '#FFD166'); } }
    if (this.w.airport) for (const [id,pos] of Object.entries(AIR_STATIONS)) {
      if (pos.x < view.x-18 || pos.x > view.x+view.w+18 || pos.y < view.y-20 || pos.y > view.y+view.h+20) continue;
      const x=pos.x, y=pos.y, coach=AIR_CREW[id];
      P(x-4,y+2,9,1,'#d5e6d1');
      if (coach) desenharBoneco(P,x+5,y-4,coach,t,{ front:true });
      else { P(x+4,y-7,1,9,'#3b5961');P(x+2,y-7,6,2,'#226173');P(x+7,y-7,1,1,'#a2beb9'); }
    }
    if (this.buracos && !this.dentro) { const at = this.quests.buracosAtivos(); for (const b of this.buracos) { if (b.y < view.y - 20 || b.y > view.y + view.h + 20) continue; if (at.has(b.id)) desenharBuraco(P, b, t, false); else if (this.cavados.has(b.id)) desenharBuraco(P, b, t, true); } }
    if (this.npcs && !this.dentro) for (const n of this.npcs) { if (n.y < view.y - 30 || n.y > view.y + view.h + 30) continue;
      if (n.agua) { P(n.x - 5, n.y + 1, 11, 1, 'rgba(255,255,255,.75)'); desenharBoneco(P, n.x, n.y + 2, n.look, t, { corte: Math.round(n.y) - 1 }); P(n.x + 3, n.y - 12, 1, 5, '#FFD166'); }
      else { desenharBoneco(P, n.x, n.y + 1, n.look, t, {}); if (n.id === 'cida') { P(n.x + 4, n.y - 8, 1, 9, '#6B4423'); P(n.x + 5, n.y - 9, 1, 14, 'rgba(255,255,255,.55)'); } } }
    if (this.city.eleicao) { // urna eletrônica em frente à Câmara
      const ux = (L_CAMARA.x + 2) * TS, uy = (L_CAMARA.y + L_CAMARA.h) * TS + 6;
      P(ux - 5, uy - 2, 10, 7, '#3B3A40'); P(ux - 4, uy - 1, 8, 3, '#8ECAE6'); P(ux - 4, uy + 3, 8, 1, '#1B1B1B'); P(ux - 1, uy + 5, 2, 4, '#5A3A22');
      if (Math.sin(t * 3) > 0) P(ux + 3, uy - 4, 1, 1, '#E63946');
    }
    if (this.spotsJogo) {
      const sj = this.spotsJogo, vis = (q) => q.x > view.x - 30 && q.x < view.x + view.w + 30 && q.y > view.y - 30 && q.y < view.y + view.h + 30;
      if(vis(sj.jet)){const q=sj.jet;P(q.x-7,q.y-1,14,3,'rgba(30,50,64,.25)');P(q.x-6,q.y-5,12,5,'#F4F4E8');P(q.x-4,q.y-6,8,4,'#F15A44');P(q.x-2,q.y-8,4,4,'#10253E');P(q.x-7,q.y-20,16,7,'#0B2545');pixelText(ctx,'JET',q.x-4,q.y-19,'#FFD166');}
      if (vis(sj.surf)) { const q = sj.surf; for (const [i, c] of ['#E63946', '#FFD166', '#2EC4B6'].entries()) { P(q.x - 6 + i * 4, q.y - 12, 3, 12, c); P(q.x - 6 + i * 4, q.y - 13, 3, 1, '#FFFFFF'); } P(q.x - 8, q.y, 14, 1, '#8A5A35'); pixelText(ctx, 'SURF', q.x - 7, q.y - 20, '#0B2545'); }
      if (vis(sj.carang)) { const q = sj.carang; P(q.x - 1, q.y - 14, 1, 14, '#8A5A35'); P(q.x - 8, q.y - 16, 16, 7, '#F2E2C4'); P(q.x - 4, q.y - 14, 8, 3, '#E63946'); P(q.x - 6, q.y - 15, 2, 2, '#E63946'); P(q.x + 4, q.y - 15, 2, 2, '#E63946'); }
      if (vis(sj.corrida)) { const q = sj.corrida; P(q.x + 4, q.y - 14, 1, 14, '#555'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) P(q.x + 5 + i * 2, q.y - 14 + j * 2, 2, 2, (i + j) % 2 ? '#1B1B1B' : '#FFFFFF'); }
      if (this.corrida) for (let i = this.corrida.i; i < this.corrida.limit; i++) { const c = this.cps[i], pulse = i === this.corrida.i ? Math.round(Math.sin(t * 8) * 1.5) : 0, cor = i === this.corrida.i ? '#FFD166' : 'rgba(255,209,102,.45)';
        P(c.x - 9 - pulse, c.y - 12 - pulse, 2, 14 + pulse * 2, cor); P(c.x + 7 + pulse, c.y - 12 - pulse, 2, 14 + pulse * 2, cor); P(c.x - 9 - pulse, c.y - 13 - pulse, 18 + pulse * 2, 2, cor); }
    }
    { const m = this.mirante; if (m && m.x > view.x - 20 && m.x < view.x + view.w + 20 && m.y > view.y - 20 && m.y < view.y + view.h + 20) {
      P(m.x - 6, m.y - 1, 9, 2, '#8A5A35'); P(m.x - 6, m.y + 1, 1, 2, '#5A3A22'); P(m.x + 2, m.y + 1, 1, 2, '#5A3A22');
      P(m.x + 5, m.y - 6, 1, 8, '#555'); P(m.x + 3, m.y - 8, 5, 2, '#3B3A40'); P(m.x + 7, m.y - 8, 1, 1, '#8ECAE6');
    } }
    const vis = (x, y) => x > view.x - 20 && x < view.x + view.w + 20 && y > view.y - 20 && y < view.y + view.h + 20;
    for (const c of this.pt.carros) if (vis(c.x, c.y)) desenharCarro(P, c.x, c.y, c.ang, c.cor, t);
    if (this.on && !this.ilha) this.policia.draw(P, t, view);
    for (const c of this.pt.cavalos) if (vis(c.x, c.y)) desenharCavalo(P, c.x, c.y, Math.sin(t * 0.2 + c.ph) > 0 ? 0 : Math.PI, c.cor, t, false);
    desenharVLT(ctx, this.trilhos().vlt, view); desenharTrem(ctx, this.trilhos().trem, t, view, natalAberto());
    for (const d of this.pt.dogs) { if (this.pet && this.pet.id === d.id && this.on) continue; const q = this.dogPos(d, t); if (vis(q.x, q.y)) desenharDog(P, q.x, q.y, d.cor, t, q.moving, q.dir, { id: d.id, rua: true, pose: t < (d.feliz || 0) ? 'senta' : q.pose, feliz: !q.moving && t < (d.feliz || 0) }); }
    for (const c of this.conchas) {
      if (this.conchasPegas.has(c.id) || !vis(c.x, c.y)) continue;
      conchaPraia(P,c.x,c.y,c.c);
      if (Math.sin(t * 4 + c.id) > 0.75) { P(c.x + 2, c.y - 3, 1, 1, '#FFFFFF'); P(c.x + 1, c.y - 4, 3, 1, 'rgba(255,255,255,.6)'); }
    }
    this.fx = this.fx.filter(f => t - f.t0 < 0.8);
    for (const f of this.fx) { const k = (t - f.t0) / 0.8; for (let j = 0; j < 8; j++) { const a = j * 0.785, r = 2 + k * 10; P(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r - k * 6, 1, 1, j % 2 ? '#FFD166' : '#FFFFFF'); } }
    if (!this.on) return;
    const p = this.p, x = Math.round(p.x), y = Math.round(p.y);
    const tier=this.patrimonio().casa,home=this.morador?.home;if(tier&&home&&vis(home.x*TS+8,home.y*TS+15)){const hx=home.x*TS,hy=home.y*TS;P(hx+1,hy+15,14,1,'#FFD166');P(hx+2,hy+13,2,2,'#2EC4B6');P(hx+12,hy+13,2,2,'#2EC4B6');if(tier>=2){P(hx+1,hy+10,3,2,'#8ECAE6');P(hx+2,hy+10,1,1,'#FFFFFF');}if(tier>=3){P(hx+6,hy+13,4,2,'#FFD166');P(hx+7,hy+12,2,1,'#FFD166');}}
    if (this.corrida && !this.corrida.treino && this.corrida.elapsed >= 0) {
      const trace = this.recordes.corridaGhost;
      const point = Array.isArray(trace) && trace[Math.floor(this.corrida.elapsed / 250)];
      if (point && Number.isFinite(point[0]) && Number.isFinite(point[1])) {
        ctx.save();ctx.globalAlpha=.38;
        desenharBike(P, point[0], point[1], 0, t, true);
        ctx.restore();
      }
    }
    if (this.quests.feita('varal-perocao') && this.pier) {
      const x=this.pier.x0-10,y=this.pier.y0+5;
      if (x>view.x-12&&x<view.x+view.w+12&&y>view.y-15&&y<view.y+view.h+15) {
        P(x-5,y-10,1,11,'#795a43');P(x+7,y-10,1,11,'#795a43');
        P(x-4,y-9,11,1,'#f2c78a');P(x-3,y-8,4,4,'#fcf1d4');P(x+2,y-8,4,4,'#9bddd2');
      }
    }
    if (this.jetCircuit) {
      const gate = this.jetCircuit.gates[this.jetCircuit.index];
      if (gate.x >= view.x - 15 && gate.x <= view.x + view.w + 15 && gate.y >= view.y - 15 && gate.y <= view.y + view.h + 15) drawJetGate(P, gate, t);
    }
    if(this.mozerDelivery){const d=this.mozerDelivery;for(const q of d.path){if(q.x<view.x-8||q.x>view.x+view.w+8||q.y<view.y-8||q.y>view.y+view.h+8)continue;P(q.x-1,q.y-1,3,3,'rgba(255,209,102,.72)');}P(d.target.x-4,d.target.y-4,9,9,'rgba(255,209,102,.55)');}
    if (this.alvo && !this.dentro) { const b = Math.sin(t * 8) > 0; P(this.alvo.x - 2, this.alvo.y, 5, 1, b ? '#FFD166' : '#FFFFFF'); P(this.alvo.x, this.alvo.y - 2, 1, 5, b ? '#FFD166' : '#FFFFFF'); }
    if(this.passeio?.embarcado)return;
    // caramelo adotado vem atrás
    if(p.modo==='jet'){desenharJet(ctx,x,y,p.ang,t,p.moving,p.look);return;}
    if(p.modo==='moto'){drawMozerMoto(ctx,x,y,p.ang,p.moving,p.look);return;}
    if (this.pet && p.modo !== 'carro' && p.modo!=='jet') {
      const q = this.petPos || { x: p.x - 8, y: p.y + 2, dir: 1, moving: false };
      desenharDog(P, q.x, q.y, this.pet.cor, t, q.moving, q.dir, this.jeitoPet(t, q.moving));
    }
    if (p.modo === 'carro') { desenharCarro(P, x, y, p.ang, p.veic.cor, t, p.look.skin, p.moving, p.veic?.proprio); if (p.veic?.proprio === 'viatura') this.policia.giroflex(P, x, y, p.ang, t, true); return; }
    if (p.modo === 'bike') { desenharBoneco(P, x, y - 1, p.look, t, { walk: p.moving }); desenharBike(P, x, y + 1, p.ang, t, p.moving); return; }
    if (p.modo === 'cavalo') { desenharCavalo(P, x, y, p.ang, p.veic.cor, t, p.moving); desenharBoneco(P, x, y - 3, p.look, t, { corte: y - 5 }); return; }
    P(x - 3, y + 1, 7, 1, 'rgba(255,209,102,.8)');
    if (p.nadando) {
      desenharBoneco(P, x, y + 2, p.look, t, { corte: y - 2 });
      P(x - 5, y - 2, 11, 1, 'rgba(255,255,255,.8)'); if (Math.sin(t * 6) > 0) P(x - 6, y - 3, 2, 1, 'rgba(255,255,255,.6)');
    } else {
      const look=inAirport(x/TS,y/TS)?this.visualAviacao():this.alvoBrigada()?this.visualBrigada():p.look;
      desenharGesto(ctx,(xx,yy,pose)=>desenharBoneco(P,xx,yy,look,t,{walk:p.moving,ang:p.ang,pose,stride:p.stride}),x,y+1,look,t,gestoAtual(p),p.gestoInicio);
      if(natalAberto()&&!look.supportSkin&&!look.skinPresente&&this.natalCidade().length===10)gorro(P,x,y+.5-ALTURA); // prêmio dos 10 presentes
    }
  }
  visualAviacao() {
    const look=this.p.look;
    if (this.carreira.atual!=='aviador'||!this.aviacao.uniform||(this.aviacao.records.solo||0)<70||
        look.supportSkin||['naruto','kiss'].includes(look.skinPresente))return look;
    return {...look,fantasia:'nenhuma',shirt:'#FFFFFF',pants:'#223A52',hatT:'bone',hatColor:'#246C79',estampa:'lisa'};
  }
  visualBrigada(){
    const look=this.p.look;
    if(this.carreira.atual!=='bombeiro'||!this.carreira.brigada.uniform||look.supportSkin||look.skinPresente)return look;
    return {...look,fantasia:'bombeiro'};
  }
  // guia das missões do dia: aponta pro lugar da primeira missão que ainda falta (quando não tem bico nem corrida)
  alvoMissao() {
    // a seta só aparece quando o jogador escolhe o que quer fazer (missão do dia ou quest rastreada)
    { const pa = this.policia?.alvo(); if (pa && this.policia.ativa?.fase === 'perseguicao') return pa; }
    if (this.dentro || this.ilha) return null;
    if (this.p?.modo === 'jet') {
      const run = this.jetCircuit;
      return run ? { ...run.gates[run.index], missao: true } : null;
    }
    const delivery = this.carreira.atual === 'entregador' && deliveryStop(this.carreira.d.entrega);
    if (delivery) return { ...delivery, missao: true };
    const chamado=this.alvoBrigada();if(chamado)return chamado;
    if (this.questAlvo) { const q = this.questAlvo(); if (q) return q; }
    if (!this.dia.foco) { const police=this.policia?.alvo(); if(police)return police; const festival = this.festivalTarget(); if (festival) return festival; }
    if (!this.dia?.foco || this.dia.feitas.includes(this.dia.foco)) return null;
    const p = this.p, perto = arr => arr.reduce((a, b) => (!a || dist(b, p) < dist(a, p) ? b : a), null);
    const frente = id => { const l = LANDMARKS.find(x => x.id === id); return l ? { x: (l.x + l.w / 2) * TS, y: (l.y + l.h) * TS + 4 } : null; };
    const beira = molhada => { // ponto da praia mais perto (na beira d'água pra pescar, no meio da areia pro resto)
      const y0 = Math.floor(p.y / TS); let best = null;
      for (let d = 0; d < 60 && !best; d++) for (const y of [y0 + d, y0 - d]) if (this.w.sandW[y] > 0 && !isRocky(y)) { best = { x: (this.w.coast[y] + (molhada ? SAND_W - 0.6 : SAND_W / 2)) * TS, y: y * TS + 4 }; break; }
      return best; };
    const lg = this.eco?.lg || {}, sj = this.spotsJogo || {};
    const morador = (novo, filtro) => { let best = null, bd = 1e9; // morador acordado mais perto (de preferência um que você ainda não conhece)
      for (const [m, st] of this.gente.cur) { if (st.hidden || st.car || m.s !== 'ativo' || m.u === this.gente.oculto || (novo && this.eco.diario.conversas.includes(m.u)) || (filtro && !filtro(m))) continue;
        const d = Math.hypot(st.x - p.x, st.y - p.y); if (d < bd) { bd = d; best = st; } } return best && { x: best.x, y: best.y }; };
    const ALVO = {
      radium: () => frente('radium'), igreja: () => frente('igreja'), panela: () => frente('panela'), placa: () => frente('fundadores'), checkup: () => frente('posto-saude'),
      marlim: () => ({ x: 53.3 * TS, y: 123.4 * TS }), monazito: () => this.live?.crab || null,
      pescar2: () => beira(true), banho: () => beira(true), fresco8: () => beira(false), perfeito: () => beira(false), conchas3: () => beira(false), lixo10: () => beira(false),
      bike: () => perto(this.pt.bikes), carro: () => perto(this.pt.carros), cavalo: () => perto(this.pt.cavalos),
      carinho: () => perto(this.pt.dogs.map(d => this.dogPos(d, this.t || 0))), coco3: () => perto(this.w.palms.map(q => ({ x: q.x * TS + 5, y: q.y * TS + 8 }))),
      plantar: () => lg.horta && { x: lg.horta.x + lg.horta.w / 2, y: lg.horta.y + lg.horta.h + 4 }, colher2: () => lg.horta && { x: lg.horta.x + lg.horta.w / 2, y: lg.horta.y + lg.horta.h + 4 },
      vender: () => lg.mercado, pedido: () => lg.quadro, cozinhar: () => lg.cozinha, doar: () => lg.museu,
      praias2: () => this.proximaPraia() || this.beira(false),
      bairros3: () => perto(BAIRROS.filter(b => b.lx != null && !this.bairrosHoje.has(b.id)).map(b => ({ x: b.lx * TS, y: b.ly * TS }))),
      bico: () => this.alvoBico() || morador(true),
      cavar3: () => perto(this.eco.spots.filter(q => !this.eco.diario.cavados.includes(q.id))),
      pier: () => this.pier?.ponta, ilha: () => this.pier?.ponta, bicho2: () => this.pier?.ponta, farol: () => this.pier?.ponta, mirante: () => this.mirante,
      surf40: () => sj.surf, carang15: () => sj.carang, corrida: () => sj.corrida,
      falar3: () => morador(true), falar6: () => morador(true), presente: () => morador(false), casa: () => morador(false),
    };
    const ordem = [this.dia.foco];
    for (const mi of MISSOES) if (!ALVO[mi.id] && mi.ev.startsWith('falar:')) { const k = mi.ev.slice(6); ALVO[mi.id] = () => morador(false, m => k === 'fundador' ? m.fundador : PROF[m.p]?.setor === k); }
    for (const id of ordem) { if (this.dia.feitas.includes(id) || !ALVO[id]) continue; const a = ALVO[id](); if (a) return { x: a.x, y: a.y, missao: MISSOES.find(m => m.id === id) }; }
    return null;
  }
  beira(molhada) { // ponto da praia mais perto (na beira d'água pra pescar, no meio da areia pro resto)
    const p = this.p, y0 = Math.floor(p.y / TS);
    for (let d = 0; d < 60; d++) for (const y of [y0 + d, y0 - d]) if (this.w.sandW[y] > 0 && !isRocky(y)) return { x: (this.w.coast[y] + (molhada ? SAND_W - 0.6 : SAND_W / 2)) * TS, y: y * TS + 4 };
    return null;
  }
  get agencia() { return { x: (L_CAMARA.x + L_CAMARA.w) * TS + 8, y: (L_CAMARA.y + L_CAMARA.h) * TS + 4 }; }
  get urna() { return { x: (L_CAMARA.x + 2) * TS, y: (L_CAMARA.y + L_CAMARA.h) * TS + 6 }; }
  localTrabalho(id = this.carreira.atual) { const t = TRABALHOS[id]; return t ? t.onde(this.ctxQuest()) : null; }
  ctxQuest() {
    const self = this;
    return { w: this.w, lg: this.eco?.lg, showroom:this.showroom?.entrada,escolhaVaral:this.quests.d.ativas['varal-perocao']?.escolha,pier: this.pier, spotsJogo: this.spotsJogo, pos:this.p, conversas:this.eco?.diario?.conversas, get agencia() { return self.agencia; }, get urna() { return self.urna; },
      orla: y => ({ x: (this.w.coast[y] - 1) * TS + 4, y: y * TS + 4 }), qg: () => QG_PORTA, beira: m => this.beira(m), proximaPraia: () => this.proximaPraia(), localTrabalho: () => this.localTrabalho(),
      npc: id => this.npcs?.find(n => n.id === id), buraco: id => this.buracos?.find(b => b.id === id) };
  }
  alvoBico() {
    const b = this.bicos.lista[0]; if (!b) return null;
    this.byU ||= new Map(); if (this.byU.size !== this.city.moradores.length) this.byU = new Map(this.city.moradores.map(m => [m.u, m]));
    const d = id => { const dg = this.pt.dogs.find(x => x.id === id); return dg ? this.dogPos(dg, this.t || 0) : null; };
    const a = this.bicos.alvo(b, this.gente.cur, this.byU, d); return a ? { ...a, b } : null;
  }
  labels(ctx, toScreen) {
    if (!this.on || this.dentro) return;
    const al = this.guideTarget();
    if (al) { // seta apontando pro destino (amarela = bico/corrida, azul = missão do dia)
      const dx = al.x - this.p.x, dy = al.y - this.p.y, d = Math.hypot(dx, dy);
      if (d > 14) {
        const [px, py] = toScreen(this.p.x, this.p.y - 6), ang = Math.atan2(dy, dx), r = 34;
        ctx.save(); ctx.translate(px + Math.cos(ang) * r, py + Math.sin(ang) * r); ctx.rotate(ang);
        ctx.fillStyle = '#0B1730'; ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-7, -9); ctx.lineTo(-3, 0); ctx.lineTo(-7, 9); ctx.closePath(); ctx.fill();
        ctx.fillStyle = al.pol ? '#FF5A5F' : al.missao ? '#8ECAE6' : '#FFD166'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-5, -6); ctx.lineTo(-2, 0); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill(); ctx.restore();
      } else {
        const [px, py] = toScreen(al.x, al.y - 16); ctx.fillStyle = '#FFD166'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(al.quest?.passos?.[this.quests.d.ativas[al.quest.id]?.passo]?.ev?.startsWith('turno:') ? '💼' : al.missao ? '🎯' : '📜', px, py - Math.abs(Math.sin((this.t || 0) * 4)) * 5);
        if (!this.perto() && (this.t || 0) - (this._avisoChegou || 0) > 6) { this._avisoChegou = this.t || 0; const passo = al.quest && this.quests.passoAtual(al.quest.id); this.ui.toast(passo ? `📜 Você chegou! Agora: ${passo.txt}` : '🎯 Você chegou!'); }
      }
    }
    // ❗ / ❓ em cima de quem tem quest (atualiza a cada 1,5 s)
    if (!this.ilha) {
      if (!this._marc || (this.t || 0) - this._marcT > 1.5) { this._marcT = this.t || 0; this._marc = new Map();
        for (const q of Object.values(QID)) { const m = this.quests.doador(q, this.city.moradores); if (!m) continue;
          if (this.quests.pronta(q.id)) this._marc.set(m.u, '?'); else if (this.quests.livre(q) && !this._marc.has(m.u)) this._marc.set(m.u, '!'); } }
      const bob = Math.abs(Math.sin((this.t || 0) * 3)) * 4;
      for (const [u, mk] of this._marc) {
        const m = this.gente.list.find(x => x.m.u === u)?.m, st = m && this.gente.cur.get(m); if (!st || st.hidden || (this.dentro && !this.dentro.dono)) continue;
        if (this.dentro) continue;
        const [mx, my] = toScreen(st.x, st.y - 11); if (mx < -20 || my < -20 || mx > ctx.canvas.width + 20 || my > ctx.canvas.height + 20) continue;
        const y = my - 22 - bob;
        ctx.fillStyle = '#0B1730'; ctx.beginPath(); ctx.arc(mx, y, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = mk === '?' ? '#8ECAE6' : '#FFD166'; ctx.beginPath(); ctx.arc(mx, y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0B1730'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(mk, mx, y + 1);
      }
    }
    if (this.npcs && !this.dentro && !this.ilha) for (const n of this.npcs) {
      const [nx, ny] = toScreen(n.x, n.y - 11); if (nx < -40 || ny < -40 || nx > ctx.canvas.width + 40 || ny > ctx.canvas.height + 40) continue;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '600 11px "Pixelify Sans", sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(11,23,48,.95)'; ctx.strokeText(n.n, nx, ny - 4); ctx.fillStyle = '#B8E0D2'; ctx.fillText(n.n, nx, ny - 4);
      const mk = this.quests.marcador(n.u, this.city.moradores) || '💡', bob = Math.abs(Math.sin((this.t || 0) * 3)) * 4, y = ny - 24 - bob;
      ctx.fillStyle = '#0B1730'; ctx.beginPath(); ctx.arc(nx, y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = mk === '?' ? '#8ECAE6' : mk === '!' ? '#FFD166' : mk === '💬' ? '#FFFFFF' : '#2EC4B6'; ctx.beginPath(); ctx.arc(nx, y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0B1730'; ctx.font = mk.length > 1 ? '12px sans-serif' : '900 14px sans-serif'; ctx.fillText(mk, nx, y + 1);
    }
    const [sx, sy] = toScreen(this.p.x, this.p.y - (this.p.modo === 'pe' ? 11 : this.p.modo === 'carro' ? 9 : 15));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const compact=typeof window!=='undefined'&&window.innerWidth<760;ctx.font = '600 '+(compact?11:13)+'px "Pixelify Sans", sans-serif';
    const txt = '▼ ' + this.p.nome;
    ctx.lineWidth = compact?2.5:3.5; ctx.strokeStyle = 'rgba(11,23,48,.95)'; ctx.strokeText(txt, sx, sy - 6); ctx.fillStyle = '#FFD166'; ctx.fillText(txt, sx, sy - 6);
    const tit=this.p.look?.skinPresente==='naruto'&&!this.p.look?.supportSkin?TITULO_FUNDADOR:this.p.look?.supportTitle||(this.p.look?.fantasia==='policial'&&this.policia.tag())||this.quests.titulo||this.policia.tag()||this.carreira.cargo();
    if (tit) { ctx.font = '600 '+(compact?9:10)+'px "Pixelify Sans", sans-serif'; ctx.lineWidth = compact?2:3; ctx.strokeText('« ' + tit + ' »', sx, sy - 19); ctx.fillStyle=this.fundador?'#FFD166':'#B8E0D2';ctx.fillText('« '+tit+' »',sx,sy-19); }
    if (this.pet && !this.passeio?.embarcado && this.p.modo !== 'carro' && this.p.modo!=='jet') {
      const tr = this.petPos || { x: this.p.x - 8, y: this.p.y + 2 };
      const [dx, dy] = toScreen(tr.x, tr.y - 6); ctx.font = '600 11px "Pixelify Sans", sans-serif'; ctx.strokeText(this.pet.nome, dx, dy); ctx.fillStyle = '#FFE8D6'; ctx.fillText(this.pet.nome, dx, dy);
    }
  }
  setDriveStyle(id){this.driveStyle=driveMode(id);ls.set('gp_drive_style',this.driveStyle);return this.driveStyle;}
  brakeCar(){if(this.p?.modo!=='carro')return false;this.stopRoute(false);this.keys.clear();this.joy={x:0,y:0};this.p.moving=false;return true;}
  velocidade() { return this.p ? Math.round(Math.hypot(this.p.vx, this.p.vy) / TS * 3.6 * 2) : 0; } // "km/h" do jogo

  // ---------- sons curtinhos ----------
  som(tipo) {
    try {
      if (this.mudo) return;
      this.audio ||= new (window.AudioContext || window.webkitAudioContext)();
      const a = this.audio, t0 = a.currentTime;
      const N = { concha: [988, 1319], missao: [784, 988, 1175, 1568], oi: [660], erro: [220, 165], batida: [110, 82], batidaDJ: [88], motor: [98, 131, 165], cavalo: [520, 390, 520], porta: [330, 262], buzina: [392, 392] }[tipo] || [660];
      const wave = tipo === 'batidaDJ' ? 'sine' : tipo === 'batida' || tipo === 'motor' ? 'sawtooth' : 'square';
      N.forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain(); o.type = wave; o.frequency.value = f;
        const d = tipo === 'buzina' ? 0.18 : 0.12, st = t0 + i * (tipo === 'buzina' ? 0.22 : 0.09);
        g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.05, st + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, st + d);
        o.connect(g).connect(a.destination); o.start(st); o.stop(st + d + 0.02);
      });
    } catch {}
  }
}
