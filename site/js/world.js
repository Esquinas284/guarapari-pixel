import { AIRPORT, inAirport } from './aviacao.js';
import { criarEspacos } from './social.js';
import { gerarParadas } from './onibus.js';
// Geografia estilizada de Guarapari (norte no topo, mar a leste).
// Determinística: o mesmo código gera exatamente o mesmo mapa sempre.
import { MAP_W, MAP_H, BAIRROS, LANDMARKS, QUARTEL } from './config.js';
import { hash2 } from './util.js';

export const T = {
  DEEP: 0, WATER: 1, SHALLOW: 2, SAND: 3, BLACK: 4, GRASS: 5, ROCK: 6, FOREST: 7,
  RESTINGA: 8, LAGOON: 9, RIVER: 10, ROAD: 11, STREET: 12, ORLA: 13, PLAZA: 14, HILL: 15,
};

// Pontos de controle da orla [y, x]
const COAST = [
  [0, 62], [20, 64], [34, 60], [44, 67], [52, 60], [66, 62], [74, 58], [82, 66], [88, 74],
  [95, 66], [101, 56], [120, 52], [136, 58], [142, 64], [150, 62], [156, 63], [164, 70],
  [172, 60], [182, 62], [190, 70], [200, 62], [214, 60], [226, 64], [239, 66],
];
const ROCKY = [[42, 46], [82, 95], [162, 166], [188, 192]];
export const BLACK_RANGE = [154, 161];

export function coastX(y) {
  let i = 0;
  while (i < COAST.length - 2 && COAST[i + 1][0] < y) i++;
  const [y0, x0] = COAST[i], [y1, x1] = COAST[i + 1];
  const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  const s = t * t * (3 - 2 * t);
  return x0 + (x1 - x0) * s + Math.sin(y * 0.9) * 0.5;
}
export const SAND_W = 8; // largura da faixa de areia (tiles)
export const rodoviaX = y => 30 + Math.round(Math.sin(y * 0.035) * 1.5);
export const RODOVIA_LARGURA=4;
export const rodoviaInicio=y=>rodoviaX(y)-1;
export const rodoviaFim=y=>rodoviaInicio(y)+RODOVIA_LARGURA-1;
const inRanges = (y, r) => r.some(([a, b]) => y >= a && y <= b);
export const isRocky = y => inRanges(y, ROCKY);

export function buildWorld() {
  const g = new Uint8Array(MAP_W * MAP_H);
  const inb = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
  const set = (x, y, v) => { if (inb(x, y)) g[y * MAP_W + x] = v; };
  const get = (x, y) => inb(x, y) ? g[y * MAP_W + x] : T.DEEP;
  const coast = new Int16Array(MAP_H);
  const sandW = new Int8Array(MAP_H);

  // 1. Terra, praia, mar
  for (let y = 0; y < MAP_H; y++) {
    const cx = Math.round(coastX(y));
    coast[y] = cx;
    const rocky = isRocky(y);
    const sw = rocky ? 0 : SAND_W;
    sandW[y] = sw;
    const black = y >= BLACK_RANGE[0] && y <= BLACK_RANGE[1];
    for (let x = 0; x < MAP_W; x++) {
      let v;
      if (x < cx) v = T.GRASS;
      else if (x < cx + sw) v = black ? T.BLACK : T.SAND;
      else if (rocky && x < cx + 2) v = T.ROCK;
      else {
        const d = x - (cx + Math.max(sw, 2));
        v = d < 3 ? T.SHALLOW : d < 13 + hash2(x, y, 3) * 2 ? T.WATER : T.DEEP;
      }
      set(x, y, v);
    }
  }

  const ellipse = (cx, cy, rx, ry, fn) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d <= 1) fn(x, y, d);
      }
  };

  // 2. Ilhas
  ellipse(80, 128, 4.2, 3, (x, y, d) => set(x, y, d > 0.55 ? T.SAND : T.FOREST));            // Ilha Rasa
  [[76, 70, 2.2, 1.7], [82, 74, 2.6, 2.1], [78.5, 79, 1.9, 1.6]].forEach(([a, b, c, e]) =>
    ellipse(a, b, c, e, (x, y, d) => set(x, y, d > 0.5 ? T.ROCK : T.FOREST)));                // Três Ilhas
  ellipse(73, 30, 2, 1.6, (x, y, d) => set(x, y, d > 0.5 ? T.ROCK : T.FOREST));              // ilhota de Setiba
  ellipse(coast[151] + SAND_W + 1.5, 151, 1.6, 1.4, (x, y) => set(x, y, T.ROCK));                     // Pedra da Paquera

  // 3. Morro da Pescaria
  ellipse(63, 88, 11, 8, (x, y, d) => {
    const v = get(x, y);
    if (v === T.GRASS || v === T.SAND) set(x, y, d < 0.4 ? T.HILL : T.FOREST);
  });
  // Três Praias (enseadinhas no costão)
  for (const y of [89, 90, 93, 94]) { set(coast[y], y, T.SAND); set(coast[y] + 1, y, T.SAND); }

  // 4. Parque Paulo César Vinha (restinga) + Lagoa de Caraís
  for (let y = 0; y <= 16; y++)
    for (let x = rodoviaX(y) + 3; x < coast[y]; x++) set(x, y, T.RESTINGA);
  ellipse(52, 9, 6, 3.4, (x, y) => set(x, y, T.LAGOON));

  // 5. Matas no interior norte
  for (let y = 0; y < 44; y++)
    for (let x = 0; x < rodoviaX(y) - 1; x++)
      if (hash2(x >> 1, y >> 1, 9) < 0.55) set(x, y, T.FOREST);

  // 6. Rio Perocão e canal do Centro/Muquiçaba
  const river = (fy, x1) => {
    for (let x = 0; x <= x1; x++) {
      const yy = Math.round(fy(x));
      set(x, yy, T.RIVER); set(x, yy + 1, T.RIVER);
    }
  };
  river(x => 74 + Math.sin(x * 0.3) * 1.2, coast[74] + SAND_W);
  river(x => 145 + Math.sin(x * 0.22) * 0.8, coast[145] + SAND_W);

  // 7. Rodovia do Sol (passa por cima dos rios = ponte)
  for (let y = 0; y < MAP_H; y++) { for(let rx=rodoviaInicio(y);rx<=rodoviaFim(y);rx++)set(rx,y,T.ROAD); }

  // 8. Orla (calçadão)
  for (let y = 0; y < MAP_H; y++) {
    if (isRocky(y)) continue;
    const x = coast[y] - 1;
    if (get(x, y) === T.GRASS) set(x, y, T.ORLA);
  }

  // 9. Landmarks reservam terreno
  for (const L of LANDMARKS.filter(l => l.id !== 'mozer'))
    for (let y = L.y; y < L.y + L.h; y++)
      for (let x = L.x; x < L.x + L.w; x++)
        if (get(x, y) === T.GRASS || get(x, y) === T.RESTINGA) set(x, y, T.PLAZA);

  // Malha 31: quadras de 8x8, ruas de 3-4 tiles, rodovia com 4 tiles.
  // Os moradores conservam seu bairro; os lotes são redistribuídos deterministicamente.
  const lots=[],lotMap=new Int32Array(MAP_W*MAP_H).fill(-1),owner=new Uint8Array(MAP_W*MAP_H),streetBlock=new Int32Array(MAP_W*MAP_H).fill(-1),bairroLots={},vias=new Uint8Array(MAP_W*MAP_H),eixo=new Uint8Array(MAP_W*MAP_H),equipamentos=[];
  let blockId=0;
  const reserved=(x,y)=>LANDMARKS.some(l=>l!==QUARTEL&&l.id!=='mozer'&&x>=l.x-1&&x<l.x+l.w+1&&y>=l.y-1&&y<l.y+l.h+1)||(x>=33&&x<=58&&y>=41&&y<=47)||(x>=53&&y>=82&&y<=95);
  const land=(x,y)=>inb(x,y)&&x<coast[y]-1&&!reserved(x,y)&&[T.GRASS,T.STREET,T.ROAD].includes(get(x,y));
  const road=(x,y,k,dir)=>{if(!land(x,y))return false;const i=y*MAP_W+x;if(get(x,y)===T.ROAD)return true;set(x,y,T.STREET);vias[i]=vias[i]===2||k===2?2:3;eixo[i]=dir;return true;};
  for(let y=0;y<MAP_H;y++)for(let x=0;x<MAP_W;x++){const t=get(x,y);vias[y*MAP_W+x]=t===T.ROAD?1:t===T.ORLA?4:0;}
  for(let y=1;y<MAP_H;y++){const rx=rodoviaX(y),prev=rodoviaX(y-1);if(rx!==prev){const x=Math.min(rx,prev);if(land(x,y)){set(x,y,T.ROAD);vias[y*MAP_W+x]=1;}}}
  for(const [bi,b] of BAIRROS.entries()){
    const list=[],east=b.lado==='leste',x0=b.x0,x1=b.x1??Math.max(...Array.from({length:b.y1-b.y0+1},(_,i)=>coast[b.y0+i]-2));
    const step=12, top=b.y0;
    // Avenidas transversais começam na rodovia e cruzam os bairros; ruas locais formam a grade.
    for(let y=top;y<=b.y1;y++){
      const avenue=Math.floor((y-top)/step)%2===0, horizontal=(y-top)%step<(avenue&&b.id!=='perocao'?4:3);
      for(let x=east?rodoviaFim(y)+1:x0-1;x<=(east?coast[y]-2:rodoviaInicio(y)-1);x++){
        const vertical=x>=x0&&x<=x1&&(x-x0)%step>=8;
        if(horizontal||vertical)road(x,y,horizontal&&avenue?2:3,horizontal?1:2);
      }
      // Transverse streets meet the highway; no redundant asphalt strip along its shoulder.
    }
    for(let by=top+(b.id==='perocao'?3:4);by+1<=b.y1;by+=step)for(let bx=x0;bx+1<=x1;bx+=step){
      const blk=blockId++;
      for(const [dx,dy] of Array.from({length:16},(_,i)=>[(i%4)*2,Math.floor(i/4)*2])){
        const lx=bx+dx,ly=by+dy;if(lx+1>x1||ly+1>b.y1)continue;let ok=true;
        for(let yy=ly;yy<ly+2;yy++)for(let xx=lx;xx<lx+2;xx++)if(!land(xx,yy)||get(xx,yy)!==T.GRASS||lotMap[yy*MAP_W+xx]!==-1)ok=false;
        if(!ok)continue;const lot={id:lots.length,x:lx,y:ly,b:b.id,block:blk};lots.push(lot);list.push(lot);
        for(let yy=ly;yy<ly+2;yy++)for(let xx=lx;xx<lx+2;xx++){lotMap[yy*MAP_W+xx]=lot.id;owner[yy*MAP_W+xx]=bi+1;}
      }
    }
    // Fill irregular residual blocks without touching roads, landmarks or existing lots.
    for(let ly=b.y0;ly+1<=b.y1;ly++)for(let lx=x0;lx+1<=x1;lx++){
      let ok=true;for(let yy=ly;yy<ly+2;yy++)for(let xx=lx;xx<lx+2;xx++)if(!land(xx,yy)||get(xx,yy)!==T.GRASS||lotMap[yy*MAP_W+xx]!==-1)ok=false;
      if(!ok)continue;
      if(![[lx-1,ly],[lx-1,ly+1],[lx+2,ly],[lx+2,ly+1],[lx,ly-1],[lx+1,ly-1],[lx,ly+2],[lx+1,ly+2]].some(([xx,yy])=>[T.ROAD,T.STREET].includes(get(xx,yy))))continue;
      const lot={id:lots.length,x:lx,y:ly,b:b.id,block:blockId++};lots.push(lot);list.push(lot);
      for(let yy=ly;yy<ly+2;yy++)for(let xx=lx;xx<lx+2;xx++){lotMap[yy*MAP_W+xx]=lot.id;owner[yy*MAP_W+xx]=bi+1;}
    }
    // Pavimento público e mobiliário em áreas livres, fora dos terrenos residenciais.
    const mid=Math.floor((b.y0+b.y1)/2),options=[];
    for(let y=b.y0;y<=b.y1;y++)for(let x=x0;x<=x1;x++){
      if(!land(x,y)||get(x,y)!==T.GRASS||lotMap[y*MAP_W+x]!==-1)continue;
      if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>[T.STREET,T.ROAD].includes(get(x+dx,y+dy))))options.push({x,y,rank:Math.abs(y-mid)+hash2(x,y,412)});
    }
    options.sort((a,c)=>a.rank-c.rank);
    if(options.length){const {x,y}=options[0];set(x,y,T.PLAZA);const tipo=({'centro':'praca','santa-monica':'praca','praia-do-morro':'bike','meaipe':'feira','enseada-azul':'jardim'})[b.id]||'onibus';const nome=({'centro':'Praça do Centro','santa-monica':'Praça de Santa Mônica','praia-do-morro':'Bicicletário da orla','meaipe':'Feira de Meaípe','enseada-azul':'Jardim da Enseada'})[b.id]||'Ponto de ônibus · '+b.nome;equipamentos.push({x,y,tipo,nome,bairro:b.id});}
    const cxm=(x0+x1)/2,cym=(b.y0+b.y1)/2;
    list.sort((a,c)=>east?((coast[a.y]-a.x)-(coast[c.y]-c.x))||(a.y-c.y):(Math.hypot(a.x-cxm,a.y-cym)-Math.hypot(c.x-cxm,c.y-cym))||(a.id-c.id));
    bairroLots[b.id]=list;
    if(list.length){b.lx=list.reduce((n,l)=>n+l.x+1,0)/list.length;b.ly=list.reduce((n,l)=>n+l.y+1,0)/list.length;b.bx0=Math.min(...list.map(l=>l.x));b.bx1=Math.max(...list.map(l=>l.x+2));b.by0=Math.min(...list.map(l=>l.y));b.by1=Math.max(...list.map(l=>l.y+2));}
    else{b.lx=cxm;b.ly=cym;}
  }
  // Acesso ao quartel no terreno público entre os bairros.
  for(let y=QUARTEL.y+QUARTEL.h;y<=QUARTEL.y+QUARTEL.h+1;y++){
    for(let x=rodoviaFim(y)+1;x<QUARTEL.x+QUARTEL.w;x++)road(x,y,3,1);
  }
  // Cada rua tem um bloco válido para os veículos estacionados já existentes.
  for(let y=0;y<MAP_H;y++)for(let x=0;x<MAP_W;x++)if(get(x,y)===T.STREET)streetBlock[y*MAP_W+x]=0;

  // O aeroporto ocupa terras públicas fora dos bairros. Os lotes e seus IDs ficam intactos.
  const { terrain:bounds, accessY } = AIRPORT;
  for (let y=bounds.y;y<bounds.y+bounds.h;y++) for (let x=bounds.x;x<bounds.x+bounds.w;x++) {
    if (inAirport(x,y)) set(x,y,T.PLAZA);
  }
  for (let y=accessY-1;y<=accessY+1;y++) for (let x=21;x<rodoviaInicio(y);x++) {
    set(x,y,T.STREET);
    const i=y*MAP_W+x;vias[i]=3;eixo[i]=1;streetBlock[i]=0;
  }

  // Preserva os IDs dos lotes antigos; o restaurante só desloca casas do seu terreno.
  const mozer = LANDMARKS.find(l => l.id === 'mozer');
  if (mozer) {
    for (const lot of lots) if (lot.x < mozer.x + mozer.w && lot.x + 2 > mozer.x && lot.y < mozer.y + mozer.h && lot.y + 2 > mozer.y) lot.bloqueadoMozer = true;
    for (let y=mozer.y;y<mozer.y+mozer.h;y++) for(let x=mozer.x;x<mozer.x+mozer.w;x++) if(get(x,y)===T.GRASS) set(x,y,T.PLAZA);
  }

  // Coqueiros: na primeira faixa de areia, espaçados de forma determinística
  const palms = [];
  for (let y = 2; y < MAP_H - 2; y++) {
    if (!sandW[y] || isRocky(y) || isRocky(y - 1) || isRocky(y + 1)) continue;
    if (y >= BLACK_RANGE[0] - 1 && y <= BLACK_RANGE[1] + 1) continue;
    if (y % 3 === 0 && hash2(y, 1, 77) < 0.7) palms.push({ x: coast[y], y, s: hash2(y, 2, 78) });
  }

  const world={airport:AIRPORT,g,get,coast,sandW,lots,lotMap,owner,streetBlock,bairroLots,palms,vias,eixo,equipamentos};world.social=criarEspacos(world,T,MAP_W,MAP_H,8);world.paradas=gerarParadas(world,BAIRROS,LANDMARKS,8,T,MAP_W,MAP_H);return world;
}
