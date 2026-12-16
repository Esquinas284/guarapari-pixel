// Os moradores de verdade andando pela cidade.
// Cada um tem rotina pelo relógio real de Guarapari: casa -> trabalho -> almoço -> praia -> casa -> dormir.
// Horários por morador; deslocamentos suaves simulados localmente.
import { natalAberto } from './natal.js';
import { gorro } from './natal-cidade.js';
import { TS, MAP_W, MAP_H, PROF, SETORES, BAIRRO, LANDMARKS } from './config.js';
import { NPCNav,criarOcupacao,destinoVivo,rotaViva,passoCalmo } from './npc-nav.js';
import { desenharGesto } from './social.js';
import { rodoviaX, isRocky, SAND_W, T } from './world.js';
import { hashStr, hash2, rng, pick, pixelText } from './util.js';
import { visualDoMorador, desenharBoneco, desenharBonecoHD, retrato , ALTURA } from './boneco.js';

const SKIN = ['#F5D0B5', '#E8B48F', '#C98E66', '#A56B45', '#7A4A2E'];
const L = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));
const WALK = 0.6 * TS, CAR = 2.6 * TS;           // px por segundo
const wrap = (v, m) => ((v % m) + m) % m;
const pingpong = (v, m) => { const k = wrap(v, 2 * m); return k < m ? k : 2 * m - k; };
// praia de quem mora no interior
const PRAIA_DE = { itapebussu: 'praia-do-morro', ipiranga: 'praia-do-morro', muquicaba: 'praia-do-morro', 'bela-vista': 'centro',
  'sao-gabriel': 'enseada-azul', coroado: 'meaipe', 'village-do-sol': 'meaipe', outros: 'santa-monica' };
const TRABALHA_FDS = new Set(['mar', 'panela', 'turismo', 'ordem', 'saude', 'noite']);

export const outfitOf = m => visualDoMorador(m);

// bonequinho 5x8 px
export function mini(P, x, y, o, t, walk = false) {
  const step = walk && Math.sin(t * 14 + (o.ph || 0)) > 0 ? 1 : 0;
  P(x, y + 7, 5, 1, 'rgba(0,0,0,.25)');
  P(x + 1, y + 5, 1, 2 - step, o.pants || '#2C3E50'); P(x + 3, y + 5, 1, 1 + step, o.pants || '#2C3E50');
  P(x, y + 2, 5, 3, o.shirt); P(x + 1, y, 3, 2, o.skin || '#C98E66');
  if (o.stripes) P(x, y + 3, 5, 1, '#1B1B1B');
  if (o.tie) P(x + 2, y + 2, 1, 2, o.tie);
  if (o.hat) P(x, y - 1, 5, 1, o.hat); else P(x + 1, y - 1, 3, 1, o.hair || '#1B1B1B');
  if (o.cape) { P(x - 1, y + 2, 1, 4, o.cape); P(x + 5, y + 2, 1, 4, o.cape); }
  if (o.mask) P(x + 1, y + 1, 3, 1, o.mask);
}

const FRASES = {
  praia: ['Água tá uma delícia!', 'Alguém viu meu chinelo?', 'Queijo coalho aqui!', 'Pôr do sol de respeito hoje', 'Mar de Guarapari é outro nível', 'Passa o protetor aí'],
  casa: ['E aí, vizinho!', 'Já comentou no vídeo de hoje?', 'Chama teu primo pra morar aqui', 'Bairro tá crescendo, hein', 'Tem café passado'],
  manha: ['Bom dia, Guarapari!', 'Bora trabalhar', 'Cadê o pão de sal?'],
  indo: ['Tô atrasado!', 'Rodovia do Sol parada de novo…', 'Já tô chegando!'],
  almoco: ['Moqueca capixaba, por favor', 'Prato feito com peixe', 'Hora do almoço!'],
  role:['Bora dar uma volta?','Um açaí pra fechar o dia','O bairro tá movimentado hoje'],
  compras:['Vou passar no comércio','Faltou coisa lá em casa','Já resolvi minhas compras'],
  praca:['Que bom descansar aqui','Vamos conversar um pouco?','Hoje o bairro tá tranquilo'],
  mar: ['O peixe tá mordendo!', 'Mar tá calmo hoje', 'Olha o tamanho desse!'],
  panela: ['Moqueca saindo!', 'Sem dendê, hein', 'Água de coco geladinha!'],
  turismo: ['Bem-vindo a Guarapari!', 'Conhece a Areia Preta?', 'Passeio pras Três Ilhas!'],
  obra: ['Essa laje sai hoje', 'Passa o cimento', 'Obra entregue no prazo (talvez)'],
  saude: ['Próximo paciente!', 'Bebe água, hein', 'Tudo certo com você'],
  saber: ['Prova surpresa amanhã', 'Quem fez o dever?', 'Aula de pixel art hoje'],
  ordem: ['Tudo tranquilo por aqui', 'Circulando, circulando', 'Cidade segura'],
  noite: ['A noite tá só começando', 'Toca aquela!', 'Mais uma rodada?'],
  tech: ['Reunião que podia ser e-mail…', 'Home office com vista pro mar', 'Funciona na minha máquina'],
  prefeito: ['Vote em mim!', 'Aeroporto internacional já!', 'Prometo e cumpro (talvez)'],
  batman: ['Guarapari dorme tranquila.', 'Eu sou a noite da Praia do Morro.'],
  tartaruga: ['Pizza na orla, alguém?', 'Bora surfar!'],
  preso: ['Eu sou inocente!', 'Juro que era brincadeira', 'Quero meu advogado!'],
};

const FUGA_ILHA = Date.parse('2026-12-03T19:00:00-03:00');
export class Gente {
  constructor(world, city, info, opts = {}) {
    this.w = world; this.city = city; this.info = info;
    this.cur = new Map();     // morador -> estado atual (posição, atividade)
    this.list = [];
    this.presos = city.moradores.filter(m => m.s === 'ilha_rasa');
    this.focus = null;
    this.novos = new Map(); // @ -> instante (s) em que chegou, para o brilho de boas-vindas
    this.nav=new NPCNav(world,MAP_W,MAP_H,TS,T,LANDMARKS);
    const ativos=city.moradores.filter(m=>m.s==='ativo'&&m.home).sort((a,b)=>hashStr(a.u)-hashStr(b.u)||a.u.localeCompare(b.u));
    for (const [i, m] of ativos.entries()) {
      m.look = outfitOf(m);
      this.list.push({m,i,places:this.placesOf(m),sched:null,seed:hashStr(m.u)});
    }
    this.presos.forEach(m => (m.look = outfitOf(m)));
    this.jail = { x: 77 * TS + 4, y: 126 * TS + 2, w: 36, h: 22 };
  }

  // ---------- lugares ----------
  sandRows(bid) {
    const b = BAIRRO[PRAIA_DE[bid] || bid] || BAIRRO['praia-do-morro'];
    const rows = [];
    for (let y = b.y0; y <= b.y1; y++) if (this.w.sandW[y] > 0 && !isRocky(y)) rows.push(y);
    return rows.length ? rows : [118];
  }
  areia(m, k, f = 0.5) { const rows = this.sandRows(m.b), y = rows[Math.floor(hash2(hashStr(m.u), k, 5) * rows.length)];
    return { x: (this.w.coast[y] + 0.6 + f * (SAND_W - 1.6)) * TS, y: y * TS + 2, beachY: y }; }
  orla(y) { return { x: (this.w.coast[y] - 1) * TS + 2, y: y * TS + 1 }; }
  placesOf(m) {
    const u = hashStr(m.u), h = k => hash2(u, k, 31);
    const l = m.home, prof = PROF[m.p] || PROF['faz-tudo'], pt = (m.pt || '').toLowerCase();
    const casa = { x: l.x * TS + 4 + (l.moradores.indexOf(m) % 3) * 3, y: l.y * TS + 15, r: 4, nome: 'Em casa', emoji: '🏠' };
    const jit = (p, r = 6) => ({ ...p, x: p.x + (h(7) - 0.5) * r * 2, y: p.y + (h(8) - 0.5) * r });
    const praia = { ...this.areia(m, 1, h(2)), r: 5, nome: 'Na praia', emoji: '🏖️', act: 'praia' };
    const ay = praia.beachY;
    const sobeAreia = (pt, f) => ({ ...pt, x: pt.x + f * TS }); // espalha na areia larga em vez de fazer fila no calçadão
    const almoco = { ...jit(sobeAreia(this.orla(ay), h(15) < 0.6 ? 1 + h(16) * 1.6 : 0), 3), r: 3, nome: 'Almoçando na orla', emoji: '🍽️', act: 'almoco' };
    const rowsPM = this.sandRows(h(19)<.35?'praia-do-morro':m.b);
    const role = { ...jit(sobeAreia(this.orla(rowsPM[Math.floor(h(9) * rowsPM.length)]), 0.8 + h(14) * (SAND_W - 2)), 3), r: 4, nome: 'Curtindo a orla', emoji: '🌙', act: 'role' };
    const bairroAleat = () => { const ids = Object.keys(this.w.bairroLots).filter(id => this.w.bairroLots[id].length); return ids[Math.floor(h(10) * ids.length)]; };
    const lotePt = (bid) => { const ls = this.w.bairroLots[bid] || []; const lt = ls[Math.floor(h(11) * ls.length)] || l; return { x: lt.x * TS + 6, y: lt.y * TS + 15 }; };
    const front = (lm, dx = 0) => ({ x: (lm.x + lm.w / 2) * TS + dx, y: (lm.y + lm.h) * TS + 2 });
    let tr;
    const sp = prof.setor;
    const cand = this.city.eleicao?.candidatos?.find(c => c.u === m.u);
    if (cand) tr = { ...front(L.camara, (cand.num / 10 - 3) * 16), r: 1, yo: (cand.num / 10) % 2 ? 0 : 9, nome: `Em campanha: vote ${cand.num}!`, emoji: '🗳️', act: 'prefeito', sign: true, num: cand.num };
    else if (/prefeit/.test(pt)) tr = { ...front(L.camara, (h(12) - 0.5) * 20), r: 3, nome: 'Em campanha na Câmara', emoji: '🗳️', act: 'prefeito', sign: true };
    else if (/batman/.test(pt)) tr = { x: (L.radium.x + 1) * TS, y: L.radium.y * TS - 1, r: 10, nome: 'Vigiando a cidade do alto do Radium', emoji: '🦇', act: 'batman' };
    else if (/tartaruga/.test(pt)) tr = { x: (this.w.coast[ay] + SAND_W + 2) * TS, y: ay * TS, r: 6, nome: 'Surfando', emoji: '🏄', act: 'tartaruga', water: true };
    else if (m.p === 'salva-vidas' && this.w.posto) tr = { x: this.w.posto.x + 2, y: this.w.posto.y + 18, r: 8, nome: 'De olho no mar, no posto', emoji: '🛟', act: 'mar' };
    else if (m.p === 'surfista') tr = { x: (this.w.coast[ay] + SAND_W + 2) * TS, y: ay * TS, r: 6, nome: 'Surfando', emoji: '🏄', act: 'mar', water: true };
    else if (sp === 'mar') tr = { x: (this.w.coast[ay] + SAND_W - 0.6) * TS, y: ay * TS + 2, r: 1, nome: 'Pescando na beira da praia', emoji: '🎣', act: 'mar', rod: true };
    else if (sp === 'panela') tr = { ...jit(this.orla(ay), 2), r: 2, nome: 'Trabalhando num quiosque da orla', emoji: '🥥', act: 'panela' };
    else if (m.p === 'motorista') tr = { x: rodoviaX(ay) * TS + 4, y: ay * TS, r: 0, nome: 'Rodando na Rodovia do Sol', emoji: '🚗', act: 'turismo', drive: true };
    else if (sp === 'turismo' && m.p !== 'corretor') tr = { ...front(L.radium, (h(12) - 0.5) * 30), r: 5, nome: 'Recebendo turista no Centro', emoji: '🛎️', act: 'turismo' };
    else if (m.p === 'policial' || /pol[ií]c|militar|delegad|coronel/.test(pt)) {
      const y0 = rowsPM[0], y1 = rowsPM[rowsPM.length - 1];
      if (L['qg-policia'] && h(14) < .20) tr = { ...front(L['qg-policia'], (h(12) - 0.5) * 56), r: 4, nome: 'De plantão no QG da Polícia', emoji: '🚓', act: 'ordem' };
      else tr = { ...this.orla(y0 + Math.floor(h(13) * (y1 - y0))), r: 0, nome: 'Patrulhando a orla', emoji: '👮', act: 'ordem', patrol: [y0, y1] };
    } else if (m.p === 'gari') { const rows = this.sandRows(m.b); tr = { ...this.orla(rows[0]), r: 0, nome: 'Varrendo a orla', emoji: '🧹', act: 'ordem', patrol: [rows[0], rows[rows.length - 1]] }; }
    else if (m.p === 'advogado' || m.p === 'servidor') tr = { ...front(L.camara, (h(12) - 0.5) * 24), r: 4, nome: 'Trabalhando na Câmara', emoji: '🏛️', act: 'ordem' };
    else if (sp === 'saude' && L['posto-saude']) tr = h(13)<.30?{ ...front(L['posto-saude'], (h(12) - 0.5) * 40), r: 4, nome: 'Atendendo no Posto de Saúde', emoji: '🩺', act: 'saude' }:{...lotePt(m.b),nome:'Em visita de saúde no bairro',emoji:'🩺',act:'saude'};
    else if (m.p === 'bombeiro') tr = { ...front(L['quartel-bombeiros'], (h(12) - .5) * 50), r: 2, nome: 'De plantão no quartel', emoji: '🚒', act: 'ordem' };
    else if (sp === 'saude') tr = { ...jit({ x: BAIRRO.centro.lx * TS, y: BAIRRO.centro.ly * TS + 4 }, 14), r: 4, nome: 'Atendendo no Centro', emoji: '🩺', act: 'saude' };
    else if (sp === 'saber') tr = { ...jit({ x: BAIRRO.ipiranga.lx * TS, y: BAIRRO.ipiranga.ly * TS + 4 }, 12), r: 4, nome: m.p === 'estudante' ? 'Na escola' : 'Dando aula na escola', emoji: '🎒', act: 'saber' };
    else if (sp === 'noite') tr = { ...role, nome: 'Trabalhando na noite da orla', emoji: '🎧', act: 'noite' };
    else if (sp === 'tech') tr = { ...casa, nome: 'Home office', emoji: '💻', act: 'tech' };
    else if (sp === 'obra') { const bid = m.p === 'pedreiro' ? bairroAleat() : m.b; tr = { ...lotePt(bid), r: 3, nome: `Numa obra em ${BAIRRO[bid]?.nome || 'Guarapari'}`, emoji: '🧱', act: 'obra' }; }
    else tr = { ...lotePt(m.b), r: 4, nome: 'Fazendo um bico no bairro', emoji: '🧰', act: 'obra' };
    if(!tr.act)tr.act=sp;
    // Reserve locations independently by purpose, so a profession cannot all occupy one tile.
    const slot=(p,k,beach=false)=>{const q=this.nav.reservar(p,k,beach);return {...p,...q,r:0,patrol:null,drive:false,water:false};};
    const local={x:casa.x+(h(21)-.5)*70,y:casa.y+(h(22)-.5)*100};
    const workBeach=sp==='mar'&&!tr.patrol&&m.p!=='salva-vidas'&&h(40)<.4;
    const work=slot(tr,'trabalho',workBeach);
    if(m.p==='salva-vidas'){work.nome='Observando o mar · ronda do posto';work.act='mar';}
    if(sp==='mar'&&!workBeach&&m.p!=='salva-vidas'){work.nome='Organizando equipamentos e atendimento na orla';work.rod=false;}
    if(m.p==='motorista'){work.nome='Aguardando corrida no bairro';work.emoji='🚕';}
    if(tr.water){work.nome='Preparando a prancha na praia';work.emoji='🏄';}
    if(tr.act==='batman')work.nome='Vigiando as ruas do Centro';
    const home={...casa,...(this.nav.reservar(casa,'casa')||casa),r:0};
    const alm=slot({...almoco,x:work.x+(h(23)-.5)*90,y:work.y+(h(24)-.5)*70,nome:'Almoçando perto do trabalho'},'almoco');
    const passeio=slot({...role,x:local.x,y:local.y,nome:'Passeando pelo bairro',emoji:'🚶',act:'role'},'role');
    const compras=slot({...local,nome:'Fazendo compras no bairro',emoji:'🛍️',act:'compras'},'compras');
    const plaza=this.w.social?.praca;const praca=slot({...local,x:plaza&&h(33)<.09?plaza.cx+(h(25)-.5)*65:local.x+(h(25)-.5)*60,y:plaza&&h(33)<.09?plaza.cy+(h(26)-.5)*80:local.y+(h(26)-.5)*60,nome:'Descansando na praça ou na rua',emoji:'🌳',act:'praca'},'praca');
    const ronda=slot({...work,x:work.x+(h(27)-.5)*100,y:work.y+(h(28)-.5)*110,nome:sp==='ordem'?'Em ronda no bairro':sp==='saude'?'Em visita de apoio no bairro':sp==='mar'?'Conferindo a orla':sp==='obra'?'Visitando outra obra':sp==='turismo'?'Orientando visitantes':sp==='panela'?'Organizando abastecimento':sp==='saber'?'Preparando atividades':'Resolvendo tarefas no bairro',emoji:tr.emoji,act:sp},'ronda',workBeach);
    return {casa:home,praia:slot(praia,'praia',true),almoco:alm,role:passeio,trabalho:work,ronda,compras,praca};

  }

  // ---------- rotina (horas do dia, cada pessoa com seu atraso) ----------
  schedule(m,fds){
    const u=hashStr(m.u),h=k=>hash2(u,k,41),o=(h(1)-.5)*1.8,late=(h(4)-.5)*1.2;
    const prof=PROF[m.p]||PROF['faz-tudo'],pt=(m.pt||'').toLowerCase(),lazer=h(7)<(fds?.30:.16)?'praia':h(8)<.5?'praca':'compras';
    const sort=s=>s.sort((a,b)=>a[0]-b[0]);
    if(/batman/.test(pt))return sort([[0,'ronda'],[5.5,'dorme'],[13+o,'casa'],[15+late,'compras'],[18.5,'trabalho'],[21+o,'ronda']]);
    if(prof.setor==='noite')return sort([[0,'trabalho'],[2.8+o,'dorme'],[10.5+o,'casa'],[12.5+late,'almoco'],[14.2+o,lazer],[16.8+o,'compras'],[18.2+late,'ronda'],[20+o,'trabalho']]);
    if(fds&&!TRABALHA_FDS.has(prof.setor)&&!/prefeit/.test(pt))return sort([[0,'dorme'],[8+o,'casa'],[9.6+o,h(3)<.25?'praia':'compras'],[12+late,'almoco'],[13.6+o,lazer],[16.2+late,'praca'],[18.1+o,'casa'],[20+late,h(2)<.4?'role':'casa'],[23+o,'dorme']]);
    const s=[[0,'dorme'],[6+o,'casa'],[7.4+o,'trabalho'],[10+late,'ronda'],[11.8+o,'almoco'],[13.5+late,'trabalho'],[15.5+o,'ronda'],[17.3+late,lazer],[19+o,'casa'],[20.5+late,h(2)<.35?'role':'casa'],[23+o,'dorme']];
    if(m.p==='estudante')return sort([[0,'dorme'],[6+o,'casa'],[7.4+o,'trabalho'],[12+late,'almoco'],[13.6+o,'casa'],[15.5+late,lazer],[18.1+o,'casa'],[21.8+late,'dorme']]);
    return sort(s);
  }

  placeOf(p, k) { return k === 'dorme' ? p.places.casa : p.places[k]; }
  atividade(p,s,fds){
    if(!p.sched||p.weekend!==fds){p.sched=this.schedule(p.m,fds);p.weekend=fds;}
    const h=s/3600,sch=p.sched;let i=sch.length-1;for(let j=0;j<sch.length;j++)if(sch[j][0]<=h)i=j;
    return sch[i][1];
  }
  update(s,fds,t){
    this.s=s;this.fds=fds;this.t=t;
    const dt=this._tick==null?0:Math.min(.10,Math.max(0,t-this._tick));this._tick=t;
    if(!this.destinos)this.destinos=criarOcupacao(16);
    const positions=criarOcupacao(12);let planning=0;
    for(const p of this.list)if(p.pos&&!p.hidden)positions.add(p.seed,p.pos);
    // Rotate the planning priority so the same few residents cannot monopolize the route budget.
    const count=this.list.length,offset=count?Math.floor(t*7)%count:0;
    for(let i=0;i<count;i++){
      const p=this.list[(i+offset)%count],k=this.atividade(p,s,fds),base=this.placeOf(p,k);
      const old=p.task;p.serial??=0;
      if(k==='dorme'){
        if(p.target)this.destinos.remove(p.seed,p.target);if(p.pos)positions.remove(p.seed,p.pos);
        p.target=null;p.route=null;p.task=k;p.hidden=true;this.cur.set(p.m,{x:base.x,y:base.y,k,hidden:true,moving:false,act:'dorme',nome:'Dormindo',emoji:'😴'});continue;
      }
      const beach=k==='praia'||this.nav.beachSetHas(base.k);
      const assign=(target)=>{if(p.target)this.destinos.remove(p.seed,p.target);p.target=target;this.destinos.add(p.seed,target);p.route=null;p.ri=0;p.wait=0;p.task=k;p.serial++;};
      if(!p.pos||p.hidden||!p.target){
        const dest=destinoVivo(this.nav,base,p.seed,p.serial,this.destinos,positions,{beach});
        if(!dest)continue;assign(dest);p.pos={x:dest.x,y:dest.y};p.hidden=false;p.nextWalk=t+1+(p.seed%100)/10;positions.add(p.seed,p.pos);
      }else if(old!==k&&planning<5){
        const dest=destinoVivo(this.nav,base,p.seed,p.serial,this.destinos,positions,{beach});
        if(dest){assign(dest);p.nextWalk=t+3+p.seed%10;planning++;}
      }
      const active=this.placeOf(p,p.task),atBase=Math.hypot(p.pos.x-p.target.x,p.pos.y-p.target.y)<.35;
      if(atBase&&t>=p.nextWalk&&planning<5){
        // Each pause is short and different; vary destinations instead of pacing back and forth.
        const fixed=active.sign||active.rod,working=p.task==='trabalho',longPause=fixed?18:working?7:3;
        const chance=fixed?.33:working?.86:.97,roll=hash2(p.seed,p.serial+Math.floor(t),112);
        p.nextWalk=t+longPause+(p.seed%11)*.45;
        if(roll<chance){const target=destinoVivo(this.nav,active,p.seed,p.serial,this.destinos,positions,{beach,from:p.pos,local:true});if(target){assign(target);planning++;}}
      }
      if(p.route==null&&planning<5&&Math.hypot(p.pos.x-p.target.x,p.pos.y-p.target.y)>.35){
        p.route=rotaViva(this.nav,p.pos,p.target)||[];p.ri=0;planning++;
      }
      let moving=false,dir=p.dir||1;
      if(p.route&&p.ri<p.route.length){
        const q=p.route[p.ri];positions.remove(p.seed,p.pos);
        const speed=7.0+(p.seed%7)*.48,livre=(x,y)=>this.nav.livre(x,y),free=x=>positions.free(p.seed,x,7.5);
        let next=passoCalmo(p.pos,q,dt,speed,livre,free);
        // Give way by walking a tiny lateral step, rather than displacing a neighbor.
        if(!next&&p.wait>.65&&dt>0){
          const a=Math.atan2(q.y-p.pos.y,q.x-p.pos.x),side=p.seed%2?1:-1;
          for(const off of [side*.85,-side*.85,side*1.5,-side*1.5]){const step={x:p.pos.x+Math.cos(a+off)*speed*dt*.65,y:p.pos.y+Math.sin(a+off)*speed*dt*.65};if(livre(step.x,step.y)&&free(step)){next={...step,arrived:false};break;}}
        }
        if(next){moving=Math.hypot(next.x-p.pos.x,next.y-p.pos.y)>.015;dir=Math.sign(next.x-p.pos.x)||dir;p.pos={x:next.x,y:next.y};if(next.arrived)p.ri++;p.wait=0;if(p.ri===p.route.length){p.nextWalk=t+(active.rod||active.sign?14:3)+(p.seed%13)*.65;}}
        else {p.wait=(p.wait||0)+dt;if(p.wait>3+(p.seed%4)&&planning<5){const target=destinoVivo(this.nav,active,p.seed,p.serial,this.destinos,positions,{beach,from:p.pos,local:true});if(target)assign(target);else{p.route=null;p.wait=0;}planning++;}}
        positions.add(p.seed,p.pos);
      }else positions.add(p.seed,p.pos);
      // Idle body language is independent from navigation and never modifies world coordinates.
      const phase=(t+p.seed%43)% (9+p.seed%7),idle=!moving&&phase<1.8&&!active.sign&&!active.rod;
      const pose=idle?(p.task==='praca'?'wave':p.task==='role'?'dance':p.seed%3===0?'wave':p.seed%3===1?'clap':null):null;
      p.dir=dir;this.cur.set(p.m,{...p.pos,moving,dir,pose,car:false,k:p.task,act:moving?'indo':active.act||p.task,nome:moving?'Indo pela cidade':active.nome,emoji:moving?'🚶':active.emoji,hidden:false,water:false,rod:!moving&&!!active.rod,sign:!moving&&!!active.sign,num:active.num});
    }
    const fugiram=Date.now()>=FUGA_ILHA; // 03/12 19h: o Dr. Maré soltou os presos (Gothampari)
    this.presos.forEach((m,j)=>{if(fugiram){this.cur.delete(m);return;}const {x,y,w}=this.jail,k=pingpong(t*3+j*9,w-12);this.cur.set(m,{x:x+3+k,y:y+9+(j%2)*3,moving:true,act:'preso',nome:'Na cadeia da Ilha Rasa',emoji:'🚔'});});
  }

  // ---------- desenho (espaço do mundo) ----------
  draw(ctx, t, P, view) {
    const vis = (x, y) => x > view.x - 20 && x < view.x + view.w + 20 && y > view.y - 20 && y < view.y + view.h + 20;
    const ord = [...this.cur.entries()].filter(([m, st]) => !st.hidden && m.u !== this.oculto && vis(st.x, st.y)).sort((a, b) => a[1].y - b[1].y);
    const natal = natalAberto(), J = this.jail, jailVis = vis(J.x + 18, J.y + 10);
    if (jailVis) P(J.x + 1, J.y + 7, J.w - 2, J.h - 8, '#3A3A44');
    for (const [m, st] of ord) {
      const x = Math.round(st.x - 2), y = Math.round(st.y - 7);
      if (st.car) {
        P(x, y + 7, 5, 1, 'rgba(0,0,0,.25)'); P(x, y, 5, 8, m.look.shirt); P(x, y + (st.dir < 0 ? 1 : 4), 5, 2, '#8ECAE6'); P(x + 1, y + 3, 3, 1, m.look.skin);
        continue;
      }
      if (st.water) { P(x - 3, y + 6, 11, 2, '#F2F2F2'); P(x - 3, y + 7, 11, 1, '#FFD166'); }
      if(st.pose)desenharGesto(ctx,(xx,yy,pose)=>desenharBonecoHD(ctx,xx,yy,m.look,t,{pose}),st.x,st.y+1,m.look,t,st.pose);else if(st.moving&&st.dir<0&&!st.water){ctx.save();ctx.translate(st.x,0);ctx.scale(-1,1);desenharBonecoHD(ctx,0,st.y+1,m.look,t,{walk:true});ctx.restore();}else desenharBonecoHD(ctx,st.x,st.y+1,m.look,t,{walk:st.moving&&!st.water,corte:st.water?Math.round(st.y)-1:null});
      if (natal && m.look && !m.look.supportSkin && !m.look.skinPresente && hashStr(m.u) % 4 === 0) gorro(P, st.x, st.y + .5 - ALTURA);
      if (st.rod) { P(x + 6, y - 6, 1, 8, '#6B4423'); P(x + 7, y - 7, 1, 1, '#6B4423'); P(x + 8, y - 6, 1, 12, 'rgba(255,255,255,.6)'); }
      if (st.sign) { // plaquinha de campanha na metade do tamanho (proporcional ao boneco)
        const tx = st.num ? 'VOTE ' + st.num : 'VOTE', w = tx.length * 4 + 3; ctx.save(); ctx.translate(Math.round(st.x) + 2, Math.round(st.y) - 13); ctx.scale(0.5, 0.5);
        P(0, 0, 1, 16, '#555'); P(1, 0, w, 8, '#FFD166'); P(1, 7, w, 1, '#C9A13A'); pixelText(ctx, tx, 3, 1, '#8E3B46'); ctx.restore(); }
    }
    if (jailVis) { // grades por cima de quem está preso
      P(J.x, J.y, J.w, 7, '#5A5560'); pixelText(ctx, 'CADEIA', J.x + 6, J.y + 1, '#FFD166');
      for (let bx = J.x + 1; bx < J.x + J.w; bx += 3) P(bx, J.y + 7, 1, J.h - 7, '#9A9AA6');
      P(J.x, J.y + 7, J.w, 1, '#9A9AA6'); P(J.x, J.y + J.h - 1, J.w, 1, '#9A9AA6');
    }
    // balõezinhos de quem tá parado (conversa, risada, música…), sem custar quase nada
    const EMO = ['fala', 'fala', 'risada', 'nota', 'coracao', 'ideia', 'zzz'];
    for (const [m, st] of ord) {
      if (st.moving || st.car || st.water) continue;
      const h = hashStr(m.u), jan = Math.floor((t + (h % 97)) / 7); if (hash2(h, jan, 9) > 0.07) continue;
      const fase = ((t + (h % 97)) % 7) / 7; if (fase > 0.4) continue;
      const e = EMO[Math.floor(hash2(h, jan, 10) * EMO.length)], bx = Math.round(st.x + 2), by = Math.round(st.y - 13 - fase * 3);
      P(bx, by, 7, 5, '#FFFFFF'); P(bx + 1, by + 5, 1, 1, '#FFFFFF'); P(bx, by - 0.5, 7, 0.5, 'rgba(0,0,0,.15)');
      if (e === 'fala') { P(bx + 1, by + 2, 1, 1, '#3B3A40'); P(bx + 3, by + 2, 1, 1, '#3B3A40'); P(bx + 5, by + 2, 1, 1, '#3B3A40'); }
      else if (e === 'risada') { P(bx + 1, by + 1, 5, 1, '#E8A33D'); P(bx + 2, by + 3, 3, 1, '#E63946'); }
      else if (e === 'nota') { P(bx + 4, by + 1, 1, 3, '#8E6CCF'); P(bx + 2, by + 3, 2, 1, '#8E6CCF'); P(bx + 4, by + 1, 2, 1, '#8E6CCF'); }
      else if (e === 'coracao') { P(bx + 2, by + 1, 1, 1, '#E63946'); P(bx + 4, by + 1, 1, 1, '#E63946'); P(bx + 1, by + 2, 5, 1, '#E63946'); P(bx + 2, by + 3, 3, 1, '#E63946'); P(bx + 3, by + 4, 1, 0.5, '#E63946'); }
      else if (e === 'ideia') { P(bx + 3, by + 1, 1, 2, '#FFD166'); P(bx + 3, by + 3.5, 1, 0.5, '#FFD166'); }
      else { P(bx + 1, by + 1, 2, 0.5, '#2E86C1'); P(bx + 2, by + 1.5, 1, 1, '#2E86C1'); P(bx + 1, by + 2.5, 2, 0.5, '#2E86C1'); P(bx + 4, by + 2, 2, 0.5, '#2E86C1'); P(bx + 4, by + 3, 2, 0.5, '#2E86C1'); }
    }
    // quem acabou de chegar: brilho dourado por 8 s
    for (const [m, st] of ord) {
      const t0 = this.novos.get(m.u); if (t0 == null) continue;
      const k = t - t0; if (k < 0 || k > 8) continue;
      for (let j = 0; j < 8; j++) { const a = j * 0.785 + t * 2, r = 6 + Math.sin(t * 5 + j) * 2;
        P(st.x + Math.cos(a) * r, st.y - 4 + Math.sin(a) * r, 1, 1, j % 2 ? '#FFD166' : '#FFFFFF'); }
    }
    // quem está sendo seguido: seta piscando
    const f = this.focus && this.cur.get(this.focus);
    if (f) {
      const hx = Math.round(f.x - 3), b = Math.round(Math.abs(Math.sin(t * 4)) * 3);
      if (f.hidden) { // dormindo: Zzz em cima da casa
        const zy = f.y - 26 - ((t * 6) % 8);
        pixelText(ctx, 'Z', hx + 8, zy, '#FFFFFF'); pixelText(ctx, 'z', hx + 12, zy - 5, '#FFFFFF');
      } else {
        const ay = Math.round(f.y) - 18 - b;
        P(hx + 1, ay, 5, 4, '#0B2545'); P(hx + 2, ay, 3, 3, '#FFD166'); P(hx, ay + 3, 7, 2, '#0B2545'); P(hx + 1, ay + 3, 5, 1, '#FFD166'); P(hx + 2, ay + 4, 3, 1, '#FFD166'); P(hx + 3, ay + 5, 1, 1, '#FFD166');
      }
    }
  }

  // ---------- @ e balões (espaço da tela) ----------
  labels(ctx, toScreen, z, W, H) {
    const boxes = [];
    const free = (x, y, w, h) => { for (const b of boxes) if (x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y) return false; boxes.push({ x, y, w, h }); return true; };
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const tag = (txt, sx, sy, size, color, sub) => {
      ctx.font = `600 ${size}px "Pixelify Sans", sans-serif`;
      const w = ctx.measureText(txt).width + 12, h = size + (sub ? size + 5 : 5);
      if (!free(sx - w / 2, sy - size / 2 - 1, w, h)) return false;
      ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(11,23,48,.95)'; ctx.strokeText(txt, sx, sy); ctx.fillStyle = color; ctx.fillText(txt, sx, sy);
      if (sub) { ctx.font = `${Math.round(size * 0.82)}px "Pixelify Sans", sans-serif`; ctx.strokeText(sub, sx, sy + size); ctx.fillStyle = '#B8E0D2'; ctx.fillText(sub, sx, sy + size); }
      return true;
    };
    const items = [];
    for (const [m, st] of this.cur) {
      if (m.u === this.oculto) continue;
      const [sx, sy] = toScreen(st.x, st.y - (st.hidden ? 22 : 10.5));
      if (sx < -60 || sx > W + 60 || sy < -30 || sy > H + 30) continue;
      items.push({ m, st, sx, sy });
    }
    // primeiro quem está sendo seguido, depois fundadores, depois o resto
    const f = this.focus;
    items.sort((a, b) => (b.m === f) - (a.m === f) || (!!b.m.fundador - !!a.m.fundador) || a.sy - b.sy);
    const size = z >= 7 ? 12 : z >= 5 ? 11 : 10;
    for (const it of items) {
      const isF = it.m === f;
      if (it.st.hidden && !isF) continue;
      const sub = it.m.look?.supportTitle || (isF || z >= 6.5 ? `${it.st.emoji} ${profTxt(it.m)}` : null);
      const novo = this.novos.has(it.m.u) && this.t - this.novos.get(it.m.u) < 20;
      if(!isF&&!novo&&(z<5.5||boxes.length>=(W<600?4:8)))continue;
      tag((novo ? '✨ NOVO · @' : '@') + it.m.u, it.sx, it.sy - 6, isF || novo ? 13 : size, isF || novo ? '#FFD166' : it.m.fundador ? '#FFE08A' : '#FFFFFF', sub);
    }
    // balões de fala: uns poucos por vez, sorteados a cada 6 s (iguais pra todo mundo)
    if (z < 4) return;
    const slot = Math.floor(this.s / 6), into = this.s / 6 - slot;
    if (into > 0.8) return;
    let n = 0;
    for (const it of items) {
      if (n >= (W < 600 ? 1 : 3) || it.st.hidden) continue;
      const idx = hashStr(it.m.u) % 9973;
      if (hash2(idx, slot, 91) > (it.m === f ? 0.5 : 0.05)) continue;
      const txt = this.frase(it.m, it.st, slot);
      ctx.font = `15px "Pixelify Sans", sans-serif`;
      const w = ctx.measureText(txt).width + 16, h = 24, bx = Math.max(4, Math.min(W - w - 4, it.sx - w / 2)), by = it.sy - 46;
      if (!free(bx, by, w, h)) continue;
      ctx.fillStyle = '#0B1730'; ctx.fillRect(bx - 2, by - 2, w + 4, h + 4);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(bx, by, w, h);
      ctx.fillRect(it.sx - 3, by + h, 6, 4); ctx.fillStyle = '#0B1730'; ctx.fillRect(it.sx - 3, by + h + 4, 6, 2);
      ctx.fillStyle = '#0B1730'; ctx.fillText(txt, bx + w / 2, by + h / 2 + 1);
      n++;
    }
  }

  frase(m, st, slot) {
    const pt = (m.pt || '').toLowerCase(), prof = PROF[m.p] || PROF['faz-tudo'];
    let key = st.act;
    if (m.s === 'ilha_rasa') key = 'preso';
    else if (/prefeit/.test(pt)) key = 'prefeito';
    else if (/batman/.test(pt) && st.act !== 'indo') key = 'batman';
    else if (/tartaruga/.test(pt)) key = 'tartaruga';
    else if (st.act === 'casa' || st.k === 'casa') key = this.s / 3600 < 9 ? 'manha' : 'casa';
    else if (st.k === 'trabalho' && !FRASES[key]) key = prof.setor;
    const arr = FRASES[key] || FRASES.casa;
    return arr[Math.floor(hash2(hashStr(m.u) % 9973, slot, 92) * arr.length)];
  }

  hit(wx, wy, r) {
    let best = null, bd = r;
    for (const [m, st] of this.cur) {
      if (st.hidden) continue;
      if (m.u === this.oculto) continue;
      const d = Math.hypot(st.x - wx, st.y - 4 - wy);
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  }

  resumo() {
    const g = {};
    for (const [m, st] of this.cur) {
      const k = st.act === 'preso' ? 'cadeia' : st.hidden ? 'dormindo' : st.act === 'indo' ? 'indo' : st.k === 'praia' ? 'praia' : st.k === 'casa' ? 'casa' : ['role','praca','compras'].includes(st.k) ? 'orla' : st.k === 'almoco' ? 'almoco' : 'trabalho';
      (g[k] ||= []).push(m);
    }
    return g;
  }
}

export const profTxt = m => {
  if (m.s === 'ilha_rasa') return 'Preso(a)';
  const p = PROF[m.p] || PROF['faz-tudo'];
  return m.pt || p.nome;
};

// retrato do morador (fichas, álbum, cards): o mesmo boneco do mapa, em escala
export function avatarFantasia(_drawAvatar, ctx, x, y, s, m) { retrato(ctx, x, y, Math.max(1, Math.round(s * 1.5)), m.look || visualDoMorador(m)); }
