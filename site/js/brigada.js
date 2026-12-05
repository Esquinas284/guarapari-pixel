// Operações de arcade da brigada fictícia Guarda da Costa.
export const CHAMADOS = {
  pier:{
    nome:'De volta ao píer',local:'Píer de Perocão',parada:'bus-perocao',
    briefing:'Nina ficou no galpão depois do ensaio da festa. Abra caminho e acompanhe-a até a saída.',
    grade:['....#..P.','..#.#.F..','..#...#..','E.#...#..','..#......','..A......'],agua:3,limite:44,espalha:0
  },
  mercado:{
    nome:'Corredor do mercado',local:'Praia do Morro',parada:'bus-mercado',
    briefing:'O mercado fechou cedo. Leve Rosa e Davi de volta à entrada, um de cada vez.',
    grade:['....#..P.','..#...F..','..#.#....','E.F.#.#..','..#...#..','A......P.'],agua:3,limite:62,espalha:10
  },
  radium:{
    nome:'Luzes da Areia Preta',local:'Areia Preta',parada:'bus-radium',
    briefing:'O cinema do bairro terminou a última sessão. Encontre Lia e o gato Fubá antes de fechar o plantão.',
    grade:['...#....G','...#F.#..','..F...#..','E.#.#.#..','..#...F..','..A.....P'],agua:3,limite:68,espalha:8
  },
  meaipe:{
    nome:'A última barraca',local:'Meaípe',parada:'bus-panela',
    briefing:'Dois feirantes e a gata Pipa esperam ajuda. Escolha a ordem dos resgates e faça pausas para reabastecer.',
    grade:['...#P....','.#F#..#..','.#....F.P','E..#.##..','..F#..F..','A.......G'],agua:3,limite:79,espalha:8
  }
};
export const RANKS_BRIGADA=['Recruta','Socorrista do Píer','Operador(a) de Resgate','Líder de Guarnição','Guarda da Costa'];
const ids=Object.keys(CHAMADOS);
const pontuar=n=>Number.isFinite(n)?Math.max(0,Math.min(100,Math.floor(n))):0;
export function brigadaState(raw) {
  const records=Object.fromEntries(ids.map(id=>[id,pontuar(raw?.records?.[id])]).filter(([,value])=>value>0));
  const treino=pontuar(raw?.treino);
  const total=ids.filter(id=>records[id]>=70).length;
  const index=ids.indexOf(raw?.ativo);
  const ativo=index>=0&&treino>0&&(index===0||records[ids[index-1]]>=70)?raw.ativo:null;
  return {records,treino,ativo,uniform:raw?.uniform===true,total};
}
export function nivelBrigada(state) {
  return RANKS_BRIGADA[state.total]||RANKS_BRIGADA[0];
}
export function chamadoDisponivel(state,id) {
  const i=ids.indexOf(id);
  return i>=0&&state.treino>0&&(i===0||state.records[ids[i-1]]>=70);
}
export function atualizarChamado(state,id,pontos) {
  if(state.ativo!==id||!chamadoDisponivel(state,id)||pontuar(pontos)<70)return state;
  return brigadaState({...state,ativo:null,records:{...state.records,[id]:Math.max(state.records[id]||0,pontuar(pontos))}});
}

export const STEPS=[[-1,0],[0,-1],[1,0],[0,1]];
const coord=(state,i)=>[i%state.w,Math.floor(i/state.w)];
function vizinho(state,i,dir) {
  const [x,y]=coord(state,i);
  const [dx,dy]=STEPS[dir];
  const nx=x+dx,ny=y+dy;
  return nx>=0&&nx<state.w&&ny>=0&&ny<state.h?ny*state.w+nx:-1;
}
export function criarResgate(id, variante=0) {
  const def=CHAMADOS[id];
  const mapa=def.grade.map(row=>variante%2?[...row].reverse().join(''):row).join('');
  const grid=[...mapa];
  const saida=grid.indexOf('E');
  const equipe=[];
  grid.forEach((tile,i)=>{if(tile==='P'||tile==='G'){equipe.push({i,tipo:tile});grid[i]='.';}});
  return {id,def,w:def.grade[0].length,h:def.grade.length,grid,saida,pos:saida,agua:def.agua,rodada:0,
    seguindo:null,salvos:0,equipe,total:equipe.length,turno:0,excluidos:new Set(),fim:null,nota:0};
}
export function agirResgate(s,target) {
  if(s.fim)return '';
  if(target===s.pos&&s.grid[s.pos]==='A'){
    s.agua=s.def.agua;
    return 'Reservatório cheio.';
  }
  const dir=STEPS.findIndex((_,i)=>vizinho(s,s.pos,i)===target&&target!==-1);
  if(dir===-1||s.grid[target]==='#')return 'Escolha um quadrado vizinho livre.';
  let aviso='';
  if(s.grid[target]==='F'){
    if(!s.agua)return 'Sem água. Reabasteça no ponto azul.';
    s.agua--;
    s.grid[target]='.';
    s.excluidos.add(target);
    aviso='Brasa apagada. Avance.';
  }else{
    s.pos=target;
    if(s.grid[target]==='A'){s.agua=s.def.agua;aviso='Reservatório cheio.';}
    const pessoa=s.equipe.findIndex(p=>p.i===target);
    if(pessoa>=0){
      if(!s.seguindo){s.seguindo=s.equipe.splice(pessoa,1)[0];aviso='Leve o resgate até a saída verde.';}
      else aviso='Entregue o primeiro resgate na saída.';
    }
    if(target===s.saida&&s.seguindo){
      s.salvos++;
      s.seguindo=null;
      aviso='Resgate em segurança.';
    }
  }
  s.turno++;
  if(s.salvos===s.total){
    s.fim='concluido';
    s.nota=Math.max(70,100-Math.max(0,s.turno-Math.round(s.def.limite*.57))*2);
  }else if(s.turno>=s.def.limite){
    s.fim='encerrado';
  }else if(s.def.espalha&&s.turno%s.def.espalha===0){
    // A brasa avança no máximo uma casa. Saída, fonte e personagens ficam livres.
    const candidatos=[];
    s.grid.forEach((tile,i)=>{
      if(tile!=='F')return;
      for(let d=0;d<4;d++){
        const next=vizinho(s,i,d);
        if(next>=0&&s.grid[next]==='.'&&s.pos!==next&&!s.excluidos.has(next)&&!s.equipe.some(p=>p.i===next)){
          candidatos.push(next);
        }
      }
    });
    if(candidatos.length){s.grid[candidatos[s.rodada++%candidatos.length]]='F';aviso||='Uma brasa avançou.';}
  }
  return aviso;
}

const LINHAS = [
  [0,1,7,8,2,3,4,10,16,17],
  [6,7,13,14,8,9,10,16,17],
  [12,13,7,8,9,15,16,17]
];
const PORTAS=[1,2,4,8];
const rotacionar=(mask,n)=>((mask<<n)|(mask>>(4-n)))&15;
export function criarLinha(seed=0) {
  const path=LINHAS[Math.abs(seed)%LINHAS.length];
  const state={w:6,h:3,comeco:path[0],fim:path[path.length-1],celulas:Array(18).fill(0),passos:0};
  for(const [index,i] of path.entries()){
    let mask=0;
    for(let dir=0;dir<4;dir++){
      const target=vizinho(state,i,dir);
      if(index>0&&target===path[index-1]||index+1<path.length&&target===path[index+1])mask|=PORTAS[dir];
    }
    state.celulas[i]=index===0||index===path.length-1?mask:rotacionar(mask,1+(index+seed)%3);
  }
  return state;
}
export function girarLinha(state,i) {
  if(!Number.isInteger(i)||!state.celulas[i]||i===state.comeco||i===state.fim)return false;
  state.celulas[i]=rotacionar(state.celulas[i],1);
  state.passos++;
  return true;
}
export function ligacoesLinha(state) {
  const vistos=new Set([state.comeco]);
  for(const i of vistos){
    for(let d=0;d<4;d++){
      if(!(state.celulas[i]&PORTAS[d]))continue;
      const next=vizinho(state,i,d);
      if(state.celulas[next]&PORTAS[(d+2)%4])vistos.add(next);
    }
  }
  return vistos;
}
export const notaLinha=s=>Math.max(70,100-Math.max(0,s.passos-18));
