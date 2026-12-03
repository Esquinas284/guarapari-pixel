// Interior das casas: um cômodo único por morador, com móveis e decoração da profissão dele.
// Coordenadas do cômodo em "px do cômodo" (96 x 72); o app escala para caber na tela.
import { PROF } from './config.js';
import { hashStr, rng, pick, pixelText } from './util.js';

export const ROOM_W = 96, ROOM_H = 72, PAREDE = 18;
const PISOS = [['#C8955C', '#B8854C'], ['#E8D9B5', '#D8C9A5'], ['#9FB7C9', '#8FA7B9'], ['#D9A9A0', '#C99990'], ['#B5C99A', '#A5B98A']];
const PAREDES = ['#F2E2C4', '#BFE3E0', '#F7D6C9', '#E3E0F5', '#FFF1B8', '#D7EBC6'];
const ESTOFADO = ['#E63946', '#2E86C1', '#27AE60', '#8E6CCF', '#FF8C42', '#3B3A40'];

export function gerarInterior(dono) {
  const r = rng(hashStr('casa:' + dono.u));
  const prof = PROF[dono.p] || PROF['faz-tudo'], pt = (dono.pt || '').toLowerCase();
  const tema = /batman/.test(pt) ? 'batman' : /tartaruga/.test(pt) ? 'tartaruga' : /prefeit/.test(pt) ? 'prefeito' : prof.setor;
  const espelho = r() < 0.5; // cama de um lado ou do outro
  const X = (x, w) => (espelho ? ROOM_W - x - w : x);
  const m = [];
  const add = (tipo, x, y, w, h, solid = true, cor) => m.push({ tipo, x: X(x, w), y, w, h, solid, cor });
  add('cama', 6, 20, 18, 26, true, pick(r, ESTOFADO));
  add('tapete', 30, 40, 36, 18, false, pick(r, ESTOFADO));
  add('mesa', 40, 26, 16, 9);
  add('sofa', 70, 44, 20, 10, true, pick(r, ESTOFADO));
  add('geladeira', 82, 19, 9, 15);
  add('fogao', 72, 19, 9, 10);
  add('planta', 6, 58, 6, 8);
  add('planta', 86, 60, 6, 8);
  // item da profissão (no chão)
  const ITEM = { mar: 'isopor', panela: 'panela', obra: 'tijolos', saude: 'maleta', saber: 'estante', ordem: 'cofre', noite: 'som', tech: 'pc', turismo: 'mala', batman: 'pc', tartaruga: 'pizza', prefeito: 'urna' };
  add(ITEM[tema] || 'bau', 28, 20, 10, 8);
  const room={ dono, tema, espelho, piso: pick(r, PISOS), parede: pick(r, PAREDES), moveis: m, porta: { x: 42, y: ROOM_H - 4, w: 12, h: 4 }, janela: r() < 0.5 };
  if(String(dono.u).replace(/^@/,'').toLowerCase()==='lucianasandrinin')room.ents=(P,ctx,t)=>catHouseEntities(room,P,t);
  return room;
}

export function livreDentro(room, x, y) {
  if (x < 4 || x > ROOM_W - 4 || y < PAREDE + 4 || y > ROOM_H - 1) return false;
  if (y > ROOM_H - 4 && (x < room.porta.x || x > room.porta.x + room.porta.w)) return false;
  for (const f of room.moveis) if (f.solid && x > f.x - 2 && x < f.x + f.w + 2 && y > f.y + 2 && y < f.y + f.h + 3) return false;
  return true;
}
export const naPorta = (room, x, y) => y > ROOM_H - 3 && x >= room.porta.x && x <= room.porta.x + room.porta.w;
export const posCama = room => { const c = room.moveis.find(f => f.tipo === 'cama'); return { x: c.x + c.w / 2, y: c.y + 12 }; };
export const posSofa = room => { const s = room.moveis.find(f => f.tipo === 'sofa'); return { x: s.x + s.w / 2, y: s.y - 2 }; };

export function desenharInterior(P, ctx, room, t) {
  const [p1, p2] = room.piso;
  // piso em tábuas
  for (let y = PAREDE; y < ROOM_H; y += 4) { P(0, y, ROOM_W, 4, (y / 4) % 2 ? p1 : p2); for (let x = ((y / 4) % 3) * 9; x < ROOM_W; x += 24) P(x, y, 1, 4, 'rgba(0,0,0,.08)'); }
  // parede
  P(0,0,ROOM_W,PAREDE,room.parede);P(0,0,ROOM_W,2,'rgba(255,255,255,.22)');P(0,PAREDE-3,ROOM_W,3,'#8C8276');P(0,PAREDE-3,ROOM_W,.5,'#E7DCCC');P(0,PAREDE,ROOM_W,1,'rgba(0,0,0,.14)');for(let x=0;x<ROOM_W;x+=16)P(x,3,.5,PAREDE-7,'rgba(0,0,0,.035)');
  // janela com o mar
  const jx = room.espelho ? 14 : 62;
  P(jx, 3, 20, 11, '#FFFFFF'); P(jx + 1, 4, 18, 5, '#8ECAE6'); P(jx + 1, 9, 18, 4, '#2EC4B6');
  if (Math.sin(t * 2) > 0) P(jx + 4 + Math.round(Math.sin(t) * 3), 10, 3, 1, '#FFFFFF');
  P(jx + 10, 4, 1, 9, '#FFFFFF'); P(jx + 3, 5, 3, 1, '#FFD166');
  // quadro com o nome do dono
  const qx = room.espelho ? 54 : 30, nome = (room.dono.n || '').split(' ')[0].toUpperCase().slice(0, 8);
  P(qx - 2, 2, 34, 14, '#8A5A35'); P(qx - 1, 3, 32, 12, '#FFF8E7');
  pixelText(ctx, 'LAR DE', qx + 15 - 11, 4, '#8E3B46'); pixelText(ctx, nome, qx + 15 - Math.floor((nome.length * 4 - 1) / 2), 10, '#0B2545');
  decoParede(P, ctx, room, room.espelho ? 4 : 84, 4, t);
  // Optional wall-mounted TV and accent lighting, without changing the collision map.
  if(room.decor&&room.decor!=='original'){const x=room.espelho?3:84,y=4;P(x-1,y-1,11,8,'#25333E');P(x,y,9,5,'#152C40');P(x+.5,y+.5,8,4,room.decor==='neon'?'#735DB3':'#548C9D');P(x+1,y+1,5,.5,'#C5E5EC');P(x+4,y+6,2,.5,'#A5B5C5');P(x-1,y+8,11,.5,room.decor==='neon'?'#E7A3FF':'#F1D49D');}
  // porta
  P(room.porta.x, ROOM_H - 3, room.porta.w, 3, '#5A3A22'); P(room.porta.x + 2, ROOM_H - 2, room.porta.w - 4, 1, '#FFD166');
  // móveis (de trás pra frente)
  for (const f of [...room.moveis].sort((a, b) => a.y + a.h - (b.y + b.h))) movel(P, ctx, f, room, t);
}

function decoParede(P, ctx, room, x, y, t) {
  const tm = room.tema;
  if (tm === 'mar') { P(x, y + 2, 8, 4, '#2E86C1'); P(x + 7, y + 3, 2, 2, '#2E86C1'); P(x + 1, y + 3, 1, 1, '#111'); P(x, y + 7, 8, 1, '#8A5A35'); }
  else if (tm === 'ordem') { P(x + 2, y, 4, 1, '#FFD166'); P(x + 1, y + 1, 6, 4, '#FFD166'); P(x + 3, y + 5, 2, 2, '#FFD166'); P(x + 3, y + 2, 2, 2, '#2C5FA8'); }
  else if (tm === 'saude') { P(x, y, 8, 8, '#FFFFFF'); P(x + 3, y + 1, 2, 6, '#E63946'); P(x + 1, y + 3, 6, 2, '#E63946'); }
  else if (tm === 'batman') { P(x - 1, y, 10, 8, '#1B1B1B'); P(x, y + 1, 8, 6, '#FFD166'); P(x + 2, y + 3, 4, 2, '#1B1B1B'); P(x + 1, y + 2, 1, 1, '#1B1B1B'); P(x + 6, y + 2, 1, 1, '#1B1B1B'); }
  else if (tm === 'prefeito') { P(x - 1, y, 10, 8, '#FFD166'); pixelText(ctx, 'VOTE', x - 1 + 1, y + 2, '#8E3B46'); }
  else if (tm === 'noite') { P(x + 1, y, 6, 8, '#C2185B'); P(x + 3, y + 2, 2, 4, '#1B1B1B'); P(x + 2, y + 1, 4, 1, '#FFD166'); }
  else if (tm === 'tech') { P(x, y + 1, 8, 6, '#1B1B1B'); P(x + 1, y + 2, 6, 4, Math.sin(t * 3) > 0 ? '#2EC4B6' : '#27AE60'); }
  else { P(x, y, 8, 8, '#8A5A35'); P(x + 1, y + 1, 6, 6, '#8ECAE6'); P(x + 1, y + 5, 6, 2, '#27AE60'); P(x + 4, y + 2, 2, 2, '#FFD166'); }
}

function movel(P, ctx, f, room, t) {
  const { x, y, w, h } = f;
  const sombra = () => P(x + 1, y + h, w, 2, 'rgba(0,0,0,.15)');
  switch (f.tipo) {
    case 'tapete': P(x, y, w, h, f.cor); P(x + 2, y + 2, w - 4, h - 4, 'rgba(255,255,255,.25)'); P(x + 4, y + 4, w - 8, h - 8, f.cor); break;
    case 'cama': sombra(); P(x, y, w, h, '#8A5A35'); P(x + 1, y + 1, w - 2, h - 3, '#FFFFFF'); P(x + 1, y + 9, w - 2, h - 11, f.cor); P(x + 3, y + 2, w - 6, 5, '#F2F2F2'); break;
    case 'mesa': sombra(); P(x, y, w, h - 3, '#A0703F'); P(x, y, w, 1, '#C08850'); P(x + 1, y + h - 3, 2, 3, '#6B4423'); P(x + w - 3, y + h - 3, 2, 3, '#6B4423');
      P(x + 3, y + 1, 4, 3, '#FFFFFF'); P(x + 4, y + 2, 2, 1, '#8E3B46'); P(x + 10, y + 1, 3, 2, '#2EC4B6'); break;
    case 'sofa': sombra(); P(x, y, w, h, f.cor); P(x + 1, y + 1, w - 2, 3, 'rgba(255,255,255,.25)'); P(x, y + h - 2, 2, 2, '#3B2A1E'); P(x + w - 2, y + h - 2, 2, 2, '#3B2A1E'); break;
    case 'geladeira': sombra(); P(x, y, w, h, '#F2F2F2'); P(x, y + 5, w, 1, '#BFBFBF'); P(x + w - 2, y + 2, 1, 2, '#9AA3AD'); P(x + w - 2, y + 7, 1, 3, '#9AA3AD'); P(x + 2, y + 2, 2, 2, '#FF8C42'); break;
    case 'fogao': sombra(); P(x, y, w, h, '#DADADA'); P(x + 1, y + 1, 3, 2, '#3B3A40'); P(x + 5, y + 1, 3, 2, '#3B3A40'); P(x + 1, y + 4, w - 2, 5, '#3B3A40');
      if (Math.sin(t * 9) > 0) P(x + 2, y + 1, 1, 1, '#FF8C42'); break;
    case 'planta': P(x + 1, y + 4, 4, 4, '#B5651D'); P(x, y, 6, 4, '#2F8F3A'); P(x + 2, y - 2, 2, 2, '#3FAE4A'); break;
    case 'isopor': sombra(); P(x, y, w, h, '#FFFFFF'); P(x, y, w, 2, '#2E86C1'); P(x + 2, y + 3, 6, 2, '#9AA3AD'); break;
    case 'panela': sombra(); P(x + 1, y + 2, w - 2, h - 2, '#5A3A22'); P(x, y + 1, w, 2, '#3B2A1E'); for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i * 0.33) % 1; P(x + 3 + i * 2, y - k * 8, 1, 1, `rgba(255,255,255,${(0.7 * (1 - k)).toFixed(2)})`); } break;
    case 'tijolos': sombra(); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) P(x + j * 5 + (i % 2) * 2, y + i * 3, 4, 2, '#C0392B'); P(x + 6, y - 2, 2, 3, '#9AA3AD'); break;
    case 'maleta': sombra(); P(x, y + 2, w, h - 2, '#F2F2F2'); P(x + 3, y, 4, 2, '#555'); P(x + 4, y + 3, 2, 4, '#E63946'); P(x + 3, y + 4, 4, 2, '#E63946'); break;
    case 'estante': sombra(); P(x, y - 4, w, h + 4, '#8A5A35'); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) P(x + 1 + j * 2, y - 3 + i * 4, 1, 3, ['#E63946', '#2E86C1', '#FFD166', '#27AE60'][(i + j) % 4]); break;
    case 'cofre': sombra(); P(x, y, w, h, '#3B3A40'); P(x + 3, y + 2, 4, 4, '#9AA3AD'); P(x + 4, y + 3, 2, 2, '#FFD166'); break;
    case 'som': sombra(); P(x, y, w, h, '#1B1B1B'); P(x + 2, y + 2, 3, 3, Math.sin(t * 8) > 0 ? '#C2185B' : '#8E6CCF'); P(x + 6, y + 2, 3, 3, '#3B3A40'); break;
    case 'pc': sombra(); P(x, y + 4, w, h - 4, '#A0703F'); P(x + 2, y - 2, 6, 5, '#1B1B1B'); P(x + 3, y - 1, 4, 3, Math.sin(t * 4) > 0 ? '#2EC4B6' : '#8ECAE6'); break;
    case 'mala': sombra(); P(x + 1, y + 1, w - 2, h - 1, '#FF8C42'); P(x + 3, y - 1, 4, 2, '#5A3A22'); P(x + 1, y + 4, w - 2, 1, '#FFD166'); break;
    case 'pizza': sombra(); P(x, y + 2, w, h - 2, '#E8C9A0'); P(x + 1, y + 3, w - 2, h - 4, '#FF8C42'); P(x + 3, y + 4, 1, 1, '#E63946'); P(x + 6, y + 5, 1, 1, '#E63946'); break;
    case 'urna': sombra(); P(x, y, w, h, '#F2F2F2'); P(x + 2, y + 1, 6, 1, '#1B1B1B'); pixelText(ctx, 'VOTO', x, y + 3, '#2E86C1'); break;
    default: sombra(); P(x, y, w, h, '#8A5A35'); P(x, y + 3, w, 1, '#FFD166');
  }
}

// ================= POSTO DE SAÚDE (por dentro) =================
// recepção (check-up), consultório com 2 macas (turno de médico), sala de vacina, farmácia e espera
export function gerarPosto() {
  const m = [];
  const add = (tipo, x, y, w, h, solid = true, cor) => m.push({ tipo, x, y, w, h, solid, cor });
  add('balcao', 34, 24, 28, 8); add('maca', 6, 22, 12, 22); add('maca', 20, 22, 12, 22);
  add('vacina', 72, 22, 16, 9); add('armario', 86, 20, 8, 14); add('cadeiras', 58, 50, 30, 6); add('cadeiras', 8, 54, 30, 6);
  add('planta', 44, 60, 6, 8); add('bebedouro', 90, 52, 5, 8);
  return { posto: true, tema: 'posto', espelho: false, piso: ['#E8EEF0', '#DCE4E8'], parede: '#FFFFFF', moveis: m, porta: { x: 42, y: ROOM_H - 4, w: 12, h: 4 }, janela: true,
    pontos: { recepcao: { x: 48, y: 36 }, maca: { x: 19, y: 48 }, vacina: { x: 80, y: 35 }, farmacia: { x: 86, y: 38 } } };
}
export function desenharPosto(P, ctx, room, t) {
  const [p1, p2] = room.piso;
  for (let y = PAREDE; y < ROOM_H; y += 6) for (let x = 0; x < ROOM_W; x += 6) P(x, y, 6, 6, ((x + y) / 6) % 2 ? p1 : p2); // piso de lajota
  P(0,0,ROOM_W,PAREDE,room.parede);P(0,0,ROOM_W,2,'#F1F5F3');P(0,PAREDE-3,ROOM_W,3,'#B64D50');P(0,PAREDE-3,ROOM_W,.5,'#E49C9E');P(0,PAREDE,ROOM_W,1,'rgba(0,0,0,.15)');
  P(36, 2, 24, 9, '#0B6E4F'); pixelText(ctx, 'POSTO', 38, 4, '#FFFFFF'); // placa
  P(4, 3, 26, 11, '#BFE3E0'); pixelText(ctx, 'CONSULTA', 5, 6, '#0B2545');
  P(68, 3, 24, 11, '#FFF1B8'); pixelText(ctx, 'VACINA', 70, 6, '#8E3B46');
  P(62, 4, 4, 8, '#FFFFFF'); P(63, 5, 2, 6, '#E63946'); P(61, 7, 6, 2, '#E63946');
  // divisória do consultório (cortina)
  P(34, PAREDE, 1, 26, '#9AA3AD'); for (let y = PAREDE; y < PAREDE + 24; y += 3) P(33, y, 3, 2, Math.sin(t + y) > 0 ? '#8ECAE6' : '#7FB8D3');
  P(room.porta.x, ROOM_H - 3, room.porta.w, 3, '#9AA3AD'); P(room.porta.x + 1, ROOM_H - 2, room.porta.w - 2, 1, '#8ECAE6');
  for (const f of [...room.moveis].sort((a, b) => a.y + a.h - (b.y + b.h))) moveisPosto(P, ctx, f, t);
}
function moveisPosto(P, ctx, f, t) {
  const { x, y, w, h } = f, sombra = () => P(x + 1, y + h, w, 2, 'rgba(0,0,0,.12)');
  switch (f.tipo) {
    case 'balcao': sombra(); P(x, y, w, h, '#2E86C1'); P(x, y, w, 2, '#5DADE2'); P(x + 3, y + 3, 6, 3, '#1B1B1B'); P(x + 4, y + 3, 4, 2, Math.sin(t * 2) > 0 ? '#8ECAE6' : '#2EC4B6'); P(x + 14, y - 2, 6, 2, '#FFFFFF'); pixelText(ctx, 'INFO', x + 12, y + 3, '#FFFFFF'); break;
    case 'maca': sombra(); P(x, y, w, h, '#9AA3AD'); P(x + 1, y + 1, w - 2, h - 2, '#FFFFFF'); P(x + 2, y + 2, w - 4, 4, '#BFE3E0'); P(x + 1, y + h - 1, 2, 2, '#555'); P(x + w - 3, y + h - 1, 2, 2, '#555'); break;
    case 'vacina': sombra(); P(x, y, w, h, '#F2F2F2'); P(x, y, w, 1, '#DDD'); P(x + 2, y + 2, 2, 4, '#8ECAE6'); P(x + 5, y + 2, 2, 4, '#F7B2AD'); P(x + 9, y + 3, 5, 1, '#9AA3AD'); P(x + 13, y + 2, 1, 3, '#9AA3AD'); break;
    case 'armario': sombra(); P(x, y, w, h, '#FFFFFF'); P(x, y + 6, w, 1, '#DDD'); P(x + 2, y + 1, 4, 4, '#E63946'); P(x + 3, y + 1, 2, 4, '#FFFFFF'); P(x + 2, y + 2, 4, 2, '#FFFFFF'); for (let i = 0; i < 3; i++) P(x + 1 + i * 2, y + 8, 1, 3, ['#27AE60', '#FFD166', '#8E6CCF'][i]); break;
    case 'cadeiras': for (let i = 0; i < w; i += 6) { P(x + i, y, 5, 4, '#FF8C42'); P(x + i, y - 2, 5, 2, '#E8A33D'); P(x + i, y + 4, 1, 2, '#555'); P(x + i + 4, y + 4, 1, 2, '#555'); } break;
    case 'bebedouro': sombra(); P(x, y, w, h, '#DADADA'); P(x + 1, y - 3, w - 2, 4, '#8ECAE6'); P(x + 2, y + 2, 1, 1, '#2E86C1'); break;
    case 'planta': P(x + 1, y + 4, 4, 4, '#B5651D'); P(x, y, 6, 4, '#2F8F3A'); P(x + 2, y - 2, 2, 2, '#3FAE4A'); break;
  }
}

const CAT_COATS=[['#20232D','#505464'],['#F8F0E5','#C9BDB1'],['#DD9148','#A85B2D'],['#9295A3','#545963'],['#F0DFBE','#705543'],['#EADBC7','#A26A46'],['#282832','#F0E7DF']];
export function houseCats(room,t=0){
 if(String(room?.dono?.u||'').replace(/^@/,'').toLowerCase()!=='lucianasandrinin')return [];
 t=Number.isFinite(t)?t:0;
 const preferred=[[31,48],[46,40],[64,46],[19,53],[76,58],[34,64],[61,65]];
 const chosen=[];
 return CAT_COATS.flatMap(([fur,mark],i)=>{
  const [bx,by]=preferred[i];
  let base=null;
  for(let radius=0;radius<=18&&!base;radius+=2)for(let k=0;k<12&&!base;k++){
   const x=Math.round(bx+radius*Math.cos(k*Math.PI/6)),y=Math.round(by+radius*Math.sin(k*Math.PI/6));
   if(x<7||x>89||y<26||y>66||!livreDentro(room,x,y)||chosen.some(p=>Math.hypot(p.x-x,p.y-y)<9))continue;
   base={x,y};
  }
  if(!base)return [];
  chosen.push(base);const q={x:Math.round(base.x+Math.sin(t*.55+i*1.7)*2),y:Math.round(base.y+Math.cos(t*.42+i)*1.5)};
  if(!livreDentro(room,q.x,q.y)){q.x=base.x;q.y=base.y;}
  return [{...q,id:'cat'+i,nome:['Sombra','Lua','Foguinho','Nuvem','Pérola','Canela','Meia-noite'][i],i,fur,mark}];
 });
}
function catHouseEntities(room,P,t){
 return houseCats(room,t).map(c=>({y:c.y,f:()=>drawHouseCat(P,c.x,c.y,t,c.i,c.fur,c.mark)}));
}
function drawHouseCat(P,x,y,t,i,fur,mark){
 const r=(a,b,w,h,c)=>P(x+a,y+b,w,h,c), blink=Math.sin(t*1.4+i*2)>.975;
 r(-4,0,8,1,'rgba(0,0,0,.2)');
 const tail=Math.sin(t*3+i)>0?-1:-2;
 r(3,-3,2,2,fur);r(4,tail-4,1,3,fur);r(5,tail-5,1,1,mark);
 r(-3,-4,6,4,fur);r(-2,-5,4,2,fur);r(1,-3,2,2,mark);
 r(-4,-7,5,4,fur);r(-4,-8,1,2,fur);r(0,-8,1,2,fur);
 r(-3,-7,1,1,'#C68D9E');r(0,-7,1,1,'#C68D9E');
 r(-3,-5,1,1,blink?mark:'#B4E38A');r(-1,-5,1,1,blink?mark:'#B4E38A');
 r(-2,-4,1,1,'#D18B9D');r(-3,-1,2,1,mark);r(1,-1,2,1,mark);
}

/** Walkable indoor route, using only the existing collision rules. */
export function indoorRoute(room,from,to){
 const W=Math.floor(room.W||ROOM_W),H=Math.floor(room.H||ROOM_H);
 if(![from?.x,from?.y,to?.x,to?.y].every(Number.isFinite)||W<1||H<1||W*H>40000||to.x<0||to.x>W||to.y<0||to.y>H)return [];
 const free=room.livre||((x,y)=>livreDentro(room,x,y));
 const stride=W+1,N=stride*(H+1),prev=new Int32Array(N).fill(-2),queue=new Int32Array(N);
 const idx=(x,y)=>y*stride+x,xy=id=>({x:id%stride,y:Math.floor(id/stride)});
 let sx=Math.round(from.x),sy=Math.round(from.y);
 if(!free(sx,sy)){let best=Infinity;for(let y=Math.max(0,sy-2);y<=Math.min(H,sy+2);y++)for(let x=Math.max(0,sx-2);x<=Math.min(W,sx+2);x++){const d=Math.hypot(x-from.x,y-from.y);if(d<best&&free(x,y)){best=d;sx=x;sy=y;}}if(!Number.isFinite(best))return [];}
 if(sx<0||sx>W||sy<0||sy>H)return [];
 const start=idx(sx,sy);prev[start]=-1;let tail=1,front=0;queue[0]=start;
 let nearest=start,best=Infinity;
 while(front<tail){const cur=queue[front++],p=xy(cur),d=(p.x-to.x)**2+(p.y-to.y)**2;
  if(d<best){best=d;nearest=cur;}if(d<.26)break;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,y=p.y+dy;if(x<0||x>W||y<0||y>H||!free(x,y))continue;const n=idx(x,y);if(prev[n]!==-2)continue;prev[n]=cur;queue[tail++]=n;}
 }
 if(nearest===start)return [];
 const points=[];for(let id=nearest;id!==-1;id=prev[id])points.push(xy(id));points.reverse();
 // Keep each corner and final point; movement never cuts through solid furniture.
 return points.filter((p,i)=>i===0||i===points.length-1||((p.x-points[i-1].x)!==(points[i+1].x-p.x)||(p.y-points[i-1].y)!==(points[i+1].y-p.y))).filter((p,i)=>i!==0||Math.hypot(p.x-from.x,p.y-from.y)>.25);
}
export function homeActivities(room,p,t=0){
 if(!p||!room?.dono)return [];
 const items={sofa:['sofa','🛋️ Relaxar no sofá'],cama:['cama','🛏️ Descansar'],mesa:['mesa','☕ Sentar à mesa'],geladeira:['geladeira','🧃 Beber água'],pc:['pc','💻 Usar computador'],som:['som','🎵 Ouvir música']};
 const out=[];
 for(const [i,f] of room.moveis.entries()){
  if(!items[f.tipo])continue;
  const dx=Math.max(f.x-p.x,0,p.x-(f.x+f.w)),dy=Math.max(f.y-p.y,0,p.y-(f.y+f.h));
  if(Math.hypot(dx,dy)<=5)out.push({tipo:'homeActivity',pontoId:'f'+i,activity:items[f.tipo][0],label:items[f.tipo][1]});
 }
 for(const c of houseCats(room,t))if(Math.hypot(p.x-c.x,p.y-c.y)<=11)out.push({tipo:'catPet',pontoId:c.id,cat:c,label:'🐈 Fazer carinho em '+c.nome});
 return out;
}
