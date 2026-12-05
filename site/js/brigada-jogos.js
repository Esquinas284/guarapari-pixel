import { overlay,hd,hdReset } from './minigames.js';
import { onceResult } from './qualidade.js';
import { criarLinha,girarLinha,ligacoesLinha,notaLinha,criarResgate,agirResgate,STEPS } from './brigada.js';

const INK='#182c3c', CREAM='#fff0cc', BLUE='#7ddde4', AMBER='#ffbe77';
const TEAM='#da5344';
const controls=(ui,cls)=>{
  const block=document.createElement('div');
  block.className=cls;
  ui.el.querySelector('.mgGate').before(block);
  return block;
};
function arcade(title,brief,som,options,build){
  return new Promise(resolve=>{
    const ui=overlay(title,'',{ready:true});
    ui.el.classList.add('brigadaActivity');
    hd(ui);
    ui.msg(brief);
    const close=onceResult(result=>{
      window.removeEventListener('keydown',keyboard,true);
      ui.close();
      resolve(result);
    });
    let result=null, redraw=true, started=false;
    const playing=()=>ui.phase==='play'&&!document.hidden;
    const finish=(points,body)=>{
      if(result)return;
      result={pontos:points,estrelas:points>=95?3:points>=80?2:points>=70?1:0};
      options.onFinish?.(result);
      ui.msg(body);
      ui.result(()=>close(result),options.replayWhen&&!options.replayWhen(points)?null:options.onReplay);
    };
    const invalidate=()=>{redraw=true;};
    const scene=build(ui,{playing,finish,invalidate,som});
    function keyboard(e){
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close(result);return;}
      if(!playing()||e.repeat||!scene.key?.(e.key))return;
      e.preventDefault();e.stopImmediatePropagation();
    }
    window.addEventListener('keydown',keyboard,true);
    ui.el.querySelector('.mgx').onclick=()=>close(result);
    function frame(now){
      if(ui.phase==='play'&&!started){started=true;scene.start?.();}
      const beat=Math.floor(now/220);
      if(redraw||(!ui.light&&scene.animate&&beat!==scene.beat)){
        scene.beat=beat;
        hdReset(ui.c);scene.paint(beat);redraw=false;
      }
      if(ui.phase==='play')ui.frame(frame);
    }
    ui.frame(frame);
  });
}
function hit(cv,e){
  const r=cv.getBoundingClientRect();
  return [(e.clientX-r.left)*300/r.width,(e.clientY-r.top)*190/r.height];
}
function command(label,handler){
  const b=document.createElement('button');
  b.type='button';
  b.textContent=label;
  b.onclick=handler;
  return b;
}
function panel(ui,title,right){
  ui.P(0,0,300,190,INK);
  ui.P(0,0,300,28,'#23374f');
  ui.P(0,26,300,2,'#99735a');
  ui.txt(title,12,18,CREAM,8,'left');
  ui.txt(right,289,18,BLUE,8,'right');
}

export function linhaBrigada(seed,som,options={}){
  return arcade('Pátio · Linha d’água','Gire os trechos para ligar a bomba à saída. As peças nas duas pontas ficam fixas.',som,options,(ui,{playing,finish,invalidate})=>{
    const s=criarLinha(seed);
    const cell=42,x0=24,y0=37;
    const field=controls(ui,'brigadaLineControl');
    const label=document.createElement('label');
    label.textContent='Trecho ';
    const choice=document.createElement('select');
    const {P,txt}=ui;
    ui.cv.setAttribute('aria-label','Tabuleiro de mangueiras. As peças numeradas giram com um toque.');
    function turn(i){
      if(!playing()||!girarLinha(s,i))return;
      const ligados=ligacoesLinha(s);
      invalidate();
      if(ligados.has(s.fim)){
        paint();
        som('missao');
        finish(notaLinha(s),'<b>Linha pronta!</b><br>Água na saída em '+s.passos+' giros · '+notaLinha(s)+'/100');
        return;
      }
      som('oi');
      ui.msg('A água chegou a '+ligados.size+' de '+s.celulas.filter(Boolean).length+' trechos.');
    }
    for(const [i,t] of s.celulas.entries())if(t&&i!==s.comeco&&i!==s.fim)choice.add(new Option(String(i+1),i));
    label.append(choice);
    field.append(label,command('Girar trecho',()=>turn(Number(choice.value))));
    ui.cv.onpointerup=e=>{
      if(e.button!==0)return;
      const [px,py]=hit(ui.cv,e),x=Math.floor((px-x0)/cell),y=Math.floor((py-y0)/cell);
      if(x>=0&&x<s.w&&y>=0&&y<s.h)turn(y*s.w+x);
    };
    function paint(){
      const ligados=ligacoesLinha(s);
      panel(ui,'LINHA D’AGUA',s.passos+' GIROS');
      for(const [i,t] of s.celulas.entries()){
        const x=x0+i%s.w*cell,y=y0+Math.floor(i/s.w)*cell,mid=cell/2;
        const fixed=i===s.comeco||i===s.fim,wet=ligados.has(i);
        P(x,y,cell-2,cell-2,t?'#374d58':'#243846');
        if(!t)continue;
        const col=wet?BLUE:'#d7b083';
        for(let j=0;j<4;j++)if(t&(1<<j)){
          const [dx,dy]=STEPS[j];
          P(x+mid-4+Math.min(dx*mid,0),y+mid-4+Math.min(dy*mid,0),8+Math.abs(dx)*mid,8+Math.abs(dy)*mid,col);
        }
        P(x+mid-5,y+mid-5,10,10,fixed?AMBER:col);
        txt(i===s.comeco?'BOMBA':i===s.fim?'SAIDA':String(i+1),x+mid,y+34,CREAM,6);
      }
      txt('GIRE OS TRECHOS NUMERADOS',150,179,CREAM,8);
    }
    return {paint,start:()=>ui.msg('Toque em um trecho numerado para girá-lo.')};
  });
}

const RESCUE_PALETTES={pier:['#4d6871','#657d7c'],mercado:['#765d51','#846955'],radium:['#554d72','#665b7d'],meaipe:['#546b52','#62794f']};
function pessoa(P,x,y,cat,color){
  if(cat){
    P(x+1,y+5,12,8,'#d69660');P(x+1,y+2,3,6,'#f5bd75');P(x+9,y+2,4,6,'#f5bd75');
    P(x+4,y+7,1,1,INK);P(x+9,y+7,1,1,INK);P(x+12,y+11,4,2,'#e5a86e');
  }else{
    P(x+2,y+1,10,7,'#edb48d');P(x+2,y,10,3,color===TEAM?'#ffd27a':'#493542');
    P(x+1,y+8,12,9,color);P(x+3,y+17,3,3,INK);P(x+9,y+17,3,3,INK);
    P(x+4,y+4,1,1,INK);P(x+9,y+4,1,1,INK);
    if(color===TEAM)P(x+1,y+12,12,2,'#ffe6aa');
  }
}
export function resgateBrigada(id,seed,som,options={}){
  return arcade('Resgate · '+options.local,'Toque num quadrado vizinho ou use as setas. Apague as chamas com água, passe pelo ponto azul para reabastecer e guie um resgate de cada vez até a saída.',som,{...options,replayWhen:points=>points===0},(ui,{playing,finish,invalidate})=>{
    const s=criarResgate(id,seed);
    const {P,txt}=ui;
    const x0=15,y0=32,w=30,h=23;
    const pad=controls(ui,'brigadaPad');
    const state=document.createElement('output');
    state.className='brigadaStats';
    pad.before(state);
    const directions=['← Esquerda','↑ Cima','Direita →','↓ Baixo'];
    function status(){
      state.textContent='Água '+s.agua+'/'+s.def.agua+' · Resgates '+s.salvos+'/'+s.total+' · '+(s.def.limite-s.turno)+' ações';
    }
    function move(i){
      if(!playing()||i<0)return;
      const before=s.turno;
      const note=agirResgate(s,i);
      if(note)ui.msg(note);
      else if(!s.seguindo)ui.msg('Procure quem espera ajuda.');
      else ui.msg('Leve o resgate até a saída verde.');
      status();invalidate();
      if(s.fim){
        paint(0);
        const win=s.fim==='concluido';
        som(win?'missao':'erro');
        finish(s.nota,win?'<b>Todos em segurança</b><br>'+s.salvos+'/'+s.total+' resgates · '+s.nota+'/100':'<b>Turno encerrado</b><br>'+s.salvos+'/'+s.total+' em segurança. Tente o caminho mais curto e reabasteça antes de voltar.');
      }else if(s.turno!==before&&note)som('oi');
    }
    function arrow(dir){
      const [dx,dy]=STEPS[dir],x=s.pos%s.w+dx,y=Math.floor(s.pos/s.w)+dy;
      move(x>=0&&x<s.w&&y>=0&&y<s.h?y*s.w+x:-1);
    }
    for(const [index,label] of directions.entries())pad.append(command(label,()=>arrow(index)));
    ui.cv.setAttribute('aria-label','Mapa do resgate. Saída verde, fonte azul, personagens e chamas.');
    ui.cv.onpointerup=e=>{
      if(e.button!==0)return;
      const [x,y]=hit(ui.cv,e),cx=Math.floor((x-x0)/w),cy=Math.floor((y-y0)/h);
      if(cx>=0&&cx<s.w&&cy>=0&&cy<s.h)move(cy*s.w+cx);
    };
    const [floor,lit]=RESCUE_PALETTES[id];
    function paint(beat){
      panel(ui,'PLANTAO · '+s.def.local.toUpperCase().slice(0,17),s.salvos+'/'+s.total);
      for(const [i,t] of s.grid.entries()){
        const x=x0+i%s.w*w,y=y0+Math.floor(i/s.w)*h;
        P(x,y,w-1,h-1,i%2?floor:lit);
        P(x+1,y+h-3,w-3,1,'#253949');
        if(t==='#'){
          P(x,y,w-1,h-1,'#27374f');P(x,y,w-1,4,'#a89887');P(x+3,y+7,w-7,1,'#546075');
        }else if(t==='A'||t==='E'){
          P(x+2,y+2,w-5,h-5,t==='A'?'#246876':'#2d604b');
          txt(t==='A'?'AGUA':'SAIR',x+w/2,y+14,CREAM,7);
        }else if(t==='F'){
          const off=ui.light?0:(beat+i)%3;
          P(x+3,y+13,w-7,7,'#9b493d');P(x+9,y+5+off,13,11,'#e66b46');
          P(x+11,y+9-off,8,10,'#ffd378');P(x+16,y+4+off,3,4,AMBER);
        }
      }
      for(const p of s.equipe)pessoa(P,x0+p.i%s.w*w+8,y0+Math.floor(p.i/s.w)*h+1,p.tipo==='G','#93d1c3');
      const x=x0+s.pos%s.w*w,y=y0+Math.floor(s.pos/s.w)*h;
      P(x+1,y+1,4,2,CREAM);P(x+1,y+2,2,4,CREAM);
      pessoa(P,x+6,y+1,false,TEAM);
      if(s.seguindo)pessoa(P,x+17,y+1,s.seguindo.tipo==='G','#93d1c3');
      for(let i=0;i<s.def.agua;i++)P(15+i*15,177,12,5,i<s.agua?BLUE:'#4b6274');
      txt('ACOES '+s.turno+'/'+s.def.limite,285,182,CREAM,8,'right');
    }
    status();
    return {paint,animate:true,start:()=>ui.msg('Ache os resgates. A saída está em verde.'),key:key=>{
      const dir=['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].indexOf(key);
      if(dir<0)return false;
      arrow(dir);return true;
    }};
  });
}
