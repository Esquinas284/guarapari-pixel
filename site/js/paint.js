import { paintAirport } from './aeroporto-art.js';
import {facadeStyle} from './visual52.js';
import { desenharEspacos } from './social.js';
import { desenharMozer } from './mozer-art.js';
import { copa,quiosque } from './visual.js';
import { barcoPraia,guardaSol } from './praia-art.js';
// Pintura da camada estática (terreno, landmarks, casas) em pixel art
import { MAP_W, MAP_H, TS, BAIRROS, LANDMARKS, SETORES, PROF, SITE, QUARTEL } from './config.js';
import { desenharQuartelFora } from './quartel.js';
import { T, rodoviaX, rodoviaInicio, rodoviaFim, isRocky, SAND_W } from './world.js';
import { hash2, hashStr, rng, pick, pixelText, pixelTextWidth, fmt } from './util.js';

const P = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

const BASE = {
  [T.DEEP]: ['#124C72', '#195B80'], [T.WATER]: ['#207F9A', '#2B93AD'], [T.SHALLOW]: ['#56BEB9', '#85D6CA'],
  [T.SAND]: ['#F0DDB2', '#E7CDA0'], [T.BLACK]: ['#4A4650', '#605A61'], [T.GRASS]: ['#6C9A65', '#7DA975'],
  [T.ROCK]: ['#767B82', '#9A9EA4'], [T.FOREST]: ['#305E45', '#3C7450'], [T.RESTINGA]: ['#94A875', '#B0BD83'],
  [T.LAGOON]: ['#4A2E1C', '#5C3A24'], [T.RIVER]: ['#1A8FA0', '#2AA3B0'], [T.ROAD]: ['#394651', '#46525D'],
  [T.STREET]: ['#52636E', '#627480'], [T.ORLA]: ['#EADCCB', '#D8C2A8'], [T.PLAZA]: ['#E3D3C3', '#D2BFAA'],
  [T.HILL]: ['#28513F', '#3B6A4B'],
};
const WATERISH = new Set([T.DEEP, T.WATER, T.SHALLOW]);

function treeLo(ctx, x, y, big) {
  P(ctx, x + 3, y + 5, 2, 3, '#6B4423');
  P(ctx, x + 1, y + 1, 6, 5, '#2F6B1F');
  P(ctx, x + 2, y, 4, 1, '#2F6B1F');
  P(ctx, x + 2, y + 1, 3, 2, '#4C9A2A');
  P(ctx, x + 2, y + 1, 1, 1, '#7CC04A');
  if (big) P(ctx, x, y + 3, 1, 2, '#2F6B1F');
  P(ctx, x + 1, y + 7, 6, 1, 'rgba(0,0,0,.18)');
}

function paintTile(ctx, t, x, y, world, unfounded, occBlocks) {
  const px = x * TS, py = y * TS;
  const own = world.owner[y * MAP_W + x];
  const inLoteamento = t === T.STREET && own && unfounded.has(own - 1);
  // rua só existe onde já tem casa no quarteirão: a cidade se pavimenta conforme cresce
  const hiddenStreet = false; // ruas permanentes, inclusive em bairros ainda não fundados
  if (hiddenStreet) t = T.GRASS;
  const [a, b] = BASE[t];
  P(ctx, px, py, TS, TS, a);
  for (let i = 0; i < 5; i++) {
    const r = hash2(x * 8 + i, y * 8 + i * 3, t);
    if (r < 0.45) P(ctx, px + Math.floor(r * 16) % 8, py + Math.floor(r * 97) % 8, 1, 1, b);
  }
  // transição suave entre águas (dither)
  if (WATERISH.has(t)) {
    const left = world.get(x - 1, y);
    if (WATERISH.has(left) && left !== t) {
      const c = BASE[left][0];
      for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 3; xx++) if ((xx + yy) % 2 === 0 && xx < 3 - (yy % 2)) P(ctx, px + xx, py + yy, 1, 1, c);
    }
    if (t === T.SHALLOW && hash2(x, y, 90) < 0.12) P(ctx, px + 2, py + 5, 3, 1, '#B8F2EA');
    if (t === T.DEEP && hash2(x, y, 91) < 0.06) P(ctx, px + 3, py + 3, 2, 1, '#1A6E8A');
  }
  if (t === T.SAND || t === T.BLACK) {
    const wet = WATERISH.has(world.get(x + 1, y));
    if (wet) { P(ctx, px + 3, py, 5, TS, t === T.SAND ? '#D2B58A' : '#3A3742'); P(ctx, px + 7, py, 1, TS, t === T.SAND ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.25)'); }
    else if (WATERISH.has(world.get(x + 2, y)) && t === T.SAND) P(ctx, px + 4, py, 4, TS, '#E9D2A0');
  }
  if (t === T.GRASS) {
    if (hash2(x, y, 51) < 0.1) { P(ctx, px + 3, py + 4, 1, 2, '#8CCB52'); P(ctx, px + 4, py + 3, 1, 2, '#8CCB52'); }
    if (hash2(x, y, 52) < 0.04) { P(ctx, px + 5, py + 2, 1, 1, '#FFD166'); P(ctx, px + 1, py + 6, 1, 1, '#F7B2AD'); }
  }
  if (t === T.FOREST || t === T.HILL) {
    const n = t === T.HILL ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const ox = Math.floor(hash2(x, y, 60 + i) * 5), oy = Math.floor(hash2(x, y, 70 + i) * 5);
      P(ctx, px + ox, py + oy + 2, 4, 2, '#214C3D');
      P(ctx, px + ox, py + oy, 4, 3, t === T.HILL ? '#39694B' : '#467F55');
      P(ctx, px + ox + 1, py + oy, 2, 1, '#79A96A');
    }
  }
  if (t === T.RESTINGA && hash2(x, y, 80) < 0.4) { P(ctx, px + 2, py + 3, 3, 2, '#5E8A30'); if (hash2(x, y, 81) < 0.3) P(ctx, px + 3, py + 2, 1, 1, '#FFD166'); }
  if (t === T.ROAD) {
    const rx=rodoviaInicio(y),rf=rodoviaFim(y),k=x-rx;
    P(ctx,px,py,8,8,'#373F4A');
    const joins=(world.get(rx-1,y)===T.STREET&&world.eixo?.[y*MAP_W+rx-1]===1)||(world.get(rf+1,y)===T.STREET&&world.eixo?.[y*MAP_W+rf+1]===1);
    if(!joins){
      if(k===1){P(ctx,px+7,py,.45,8,'#E4C56A');P(ctx,px+6,py,.35,8,'#E4C56A');}
      if((k===0||k===2)&&y%2===0)P(ctx,px+7.7,py+1,.3,4,'#D6DAD9');
      if(x===rx){P(ctx,px,py,1,8,'#858D94');P(ctx,px+1.3,py,.4,8,'#E6E5DD');}
      if(x===rf){P(ctx,px+7,py,1,8,'#858D94');P(ctx,px+6.3,py,.4,8,'#E6E5DD');}
    }
  }
  if (t === T.STREET) {
    const avenue=world.vias?.[y*MAP_W+x]===2,road=(xx,yy)=>[T.ROAD,T.STREET].includes(world.get(xx,yy));
    P(ctx,px,py,8,8,avenue?'#414C59':'#505B65');
    for(let k=0;k<4;k++)if(hash2(x,y,k+417)>.4)P(ctx,px+1+k*1.5,py+2+k%4,.5,.5,avenue?'#596572':'#626D76');
    const curb='#AAB8BF',edge='#D7DCD8';
    if(!road(x,y-1)){P(ctx,px,py,8,1.5,curb);P(ctx,px,py+1,8,.5,edge);}
    if(!road(x,y+1)){P(ctx,px,py+6.5,8,1.5,curb);P(ctx,px,py+6.5,8,.5,edge);}
    if(!road(x-1,y)){P(ctx,px,py,1.5,8,curb);P(ctx,px+1,py,.5,8,edge);}
    if(!road(x+1,y)){P(ctx,px+6.5,py,1.5,8,curb);P(ctx,px+6.5,py,.5,8,edge);}
    // Faixa central no eixo de vias de duas pistas; não desenhar no interior do cruzamento.
    const axis=world.eixo?.[y*MAP_W+x]||0;
    const left=road(x-1,y),right=road(x+1,y),up=road(x,y-1),down=road(x,y+1);
    const topLane=!up&&down, leftLane=!left&&right;
    const same=(xx,yy)=>world.get(xx,yy)===T.STREET&&world.eixo?.[yy*MAP_W+xx]===axis;
    // Locate the actual midpoint of each 3/4-tile carriageway.
    if(axis===1&&left&&right){let a=0,b=0;while(a<5&&same(x,y-a-1))a++;while(b<5&&same(x,y+b+1))b++;const n=a+b+1,mid=n*4-a*8;if(n>=2&&n<=4&&mid>=0&&mid<8&&x%2===0)P(ctx,px+1,py+mid,5,.45,avenue?'#F4D472':'#D4D9D7');}
    if(axis===2&&up&&down){let a=0,b=0;while(a<5&&same(x-a-1,y))a++;while(b<5&&same(x+b+1,y))b++;const n=a+b+1,mid=n*4-a*8;if(n>=2&&n<=4&&mid>=0&&mid<8&&y%2===0)P(ctx,px+mid,py+1,.45,5,avenue?'#F4D472':'#D4D9D7');}
    // Faixa de pedestres nas entradas da rodovia, antes do encontro das pistas.
    if(axis===1&&(world.get(x-1,y)===T.ROAD||world.get(x+1,y)===T.ROAD)){const off=world.get(x-1,y)===T.ROAD?1:5;for(let k=1;k<7;k+=2)P(ctx,px+off,py+k,2,.75,'#EDEEE5');}
    // Calçada e sarjeta com profundidade, sem alterar colisão ou lotes.
    if(!up)P(ctx,px,py+1.5,8,.5,'#303C47');if(!down)P(ctx,px,py+6,8,.5,'#303C47');
    if(!left)P(ctx,px+1.5,py,.5,8,'#303C47');if(!right)P(ctx,px+6,py,.5,8,'#303C47');
    // Sidewalk slabs, drains and subtle shoulders follow the existing street topology.
    const slab='#7C8B92';
    if(!up&&x%2===0){P(ctx,px+3.5,py,.5,1,slab);if(x%8===0)P(ctx,px+5,py+1.6,2,.4,'#202B33');}
    if(!down&&x%2===0)P(ctx,px+3.5,py+7,.5,1,slab);
    if(!left&&y%2===0){P(ctx,px,py+3.5,1,.5,slab);if(y%8===0)P(ctx,px+1.6,py+5,.4,2,'#202B33');}
    if(!right&&y%2===0)P(ctx,px+7,py+3.5,1,.5,slab);
    // Stop bars on approaches to transverse streets (never across the highway itself).
    if(axis===1&&topLane&&left&&right&&road(x+1,y-1)&&!road(x-1,y-1)){P(ctx,px+6.3,py+2,.55,4.5,'#E4E5D8');}
    if(axis===2&&leftLane&&up&&down&&road(x-1,y+1)&&!road(x-1,y-1)){P(ctx,px+2,py+6.3,4.5,.55,'#E4E5D8');}
  }
  if(t===T.ORLA){P(ctx,px,py,3.5,8,'#B26860');P(ctx,px+3.5,py,.5,8,'#F6E6C8');P(ctx,px+4,py,4,8,'#E6D6B9');if(y%2===0)P(ctx,px+1.5,py+1,.5,4,'#FFF0D0');P(ctx,px+7.5,py,.5,8,'#BAAB90');if(y%4===0)P(ctx,px+5,py+2,2,.5,'#B5A78F');}
  if (t === T.ROCK) { P(ctx, px + 1, py + 1, 5, 4, '#7E7A86'); P(ctx, px + 2, py + 1, 3, 1, '#A8A3B0'); P(ctx, px + 1, py + 5, 5, 1, '#55525C'); }
  if (t === T.RIVER && hash2(x, y, 92) < 0.2) P(ctx, px + 1, py + 3, 3, 1, '#7FD3DC');
  if (inLoteamento && hash2(x, y, 93) < 0.12) { P(ctx, px + 3, py + 3, 1, 3, '#8A6A3E'); P(ctx, px + 3, py + 3, 1, 1, '#FF8C42'); }
  return t;
}

// ---------- ALTA RESOLUÇÃO: detalhes de meio pixel (o canvas estático é pintado em 2x) ----------
const AGUA_HD = new Set([T.DEEP, T.WATER, T.SHALLOW, T.LAGOON, T.RIVER]);
function detalheTile(ctx, t, x, y, world, tipo) {
  const px = x * TS, py = y * TS, r = (i, s) => hash2(x * 13 + i * 7, y * 11 + i * 3, s);
  const meia = (i, s) => Math.floor(r(i, s) * 16) / 2;
  if (t === T.GRASS || t === T.RESTINGA) {
    for (let i = 0; i < 9; i++) { const a = r(i, 301); P(ctx, px + meia(i, 302), py + meia(i, 303), 0.5, a < 0.4 ? 1 : 0.5, a < 0.4 ? 'rgba(25,90,15,.30)' : a < 0.8 ? 'rgba(200,245,130,.35)' : 'rgba(255,255,255,.25)'); }
    if (r(0, 304) < 0.05) { const fx = px + meia(1, 305), fy = py + meia(2, 306); P(ctx, fx, fy, 0.5, 0.5, pick(rng(x * 99 + y), ['#FFFFFF', '#FFD166', '#F7B2AD', '#C39BFF'])); P(ctx, fx, fy + 0.5, 0.5, 0.5, '#3E8424'); }
  } else if (t === T.SAND) {
    for (let i = 0; i < 10; i++) P(ctx, px + meia(i, 311), py + meia(i, 312), 0.5, 0.5, r(i, 313) < 0.55 ? 'rgba(170,125,60,.22)' : 'rgba(255,255,255,.45)');
    if (r(0, 314) < 0.06) { P(ctx, px + 3, py + 4, 1, 0.5, '#F7B2AD'); P(ctx, px + 3.5, py + 3.5, 0.5, 0.5, '#FFE8D6'); } // conchinha
  } else if (t === T.BLACK) {
    for (let i = 0; i < 8; i++) P(ctx, px + meia(i, 321), py + meia(i, 322), 0.5, 0.5, r(i, 323) < 0.5 ? 'rgba(0,0,0,.3)' : 'rgba(156,246,200,.25)');
  } else if (t === T.STREET && world.vias?.[y*MAP_W+x]!==2) { // textura das ruas locais
    for(let j=0;j<7;j++)P(ctx,px+meia(j,335),py+meia(j,336),.5,.5,r(j,337)<.5?'rgba(12,24,32,.18)':'rgba(220,230,232,.13)');
    for (let i = 0; i < 4; i++) P(ctx, px + meia(i, 331), py + meia(i, 332), 0.5, 0.5, 'rgba(255,255,255,.25)');
  } else if (t === T.ORLA) {
    P(ctx, px, py, 0.5, TS, 'rgba(255,255,255,.35)'); P(ctx, px + TS - 0.5, py, 0.5, TS, 'rgba(0,0,0,.12)');
  } else if (t === T.ROAD) {
    for (let i = 0; i < 10; i++) P(ctx, px + meia(i, 341), py + meia(i, 342), 0.5, 0.5, r(i, 343) < 0.5 ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.08)');
    const rx=rodoviaInicio(y),rf=rodoviaFim(y);if(x===rx&&world.get(x-1,y)!==T.STREET)P(ctx,px,py,.5,8,'rgba(255,255,255,.24)');if(x===rf&&world.get(x+1,y)!==T.STREET)P(ctx,px+7.5,py,.5,8,'rgba(255,255,255,.24)');
  } else if (t === T.FOREST || t === T.HILL) {
    for (let i = 0; i < 8; i++) P(ctx, px + meia(i, 351), py + meia(i, 352), 0.5, 0.5, r(i, 353) < 0.5 ? 'rgba(10,40,5,.35)' : 'rgba(160,220,90,.35)');
  } else if (t === T.ROCK) {
    P(ctx, px + 1, py + 1, 2.5, 0.5, 'rgba(255,255,255,.35)'); P(ctx, px + 1, py + 4.5, 5, 0.5, 'rgba(0,0,0,.3)'); P(ctx, px + 5.5, py + 1.5, 0.5, 3, 'rgba(0,0,0,.25)');
  } else if (AGUA_HD.has(t)) {
    for (let i = 0; i < 3; i++) if (r(i, 361) < 0.5) P(ctx, px + meia(i, 362), py + meia(i, 363), 1.5 + r(i, 364) * 1.5, 0.5, t === T.DEEP ? 'rgba(120,200,230,.14)' : 'rgba(255,255,255,.2)');
  }
  // bordas: grama encontrando areia/rua ganha uma sombrinha; meio-fio claro na rua
  if (t === T.GRASS) {
    const b = world.get(x, y + 1), d = world.get(x + 1, y);
    if (b !== T.GRASS && b !== T.FOREST && !AGUA_HD.has(b)) P(ctx, px, py + TS - 0.5, TS, 0.5, 'rgba(30,60,10,.25)');
    if (d === T.SAND || d === T.ORLA) P(ctx, px + TS - 0.5, py, 0.5, TS, 'rgba(30,60,10,.2)');
  }
  if (tipo === T.STREET && t === T.STREET) {
    if (world.get(x, y - 1) !== T.STREET) P(ctx, px, py, TS, 0.5, 'rgba(255,255,255,.5)');
    if (world.get(x - 1, y) !== T.STREET) P(ctx, px, py, 0.5, TS, 'rgba(255,255,255,.4)');
  }
}

// trilha de terra da Praia do Morro até o mirante, com degraus de madeira
function trilhaMorro(ctx) {
  const pts = [[64, 96.5], [62.5, 95], [61, 93.5], [62, 92], [63.5, 90.5], [62.5, 89], [62, 87.8]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = 14;
    for (let k = 0; k <= n; k++) { const x = (x0 + (x1 - x0) * k / n) * TS, y = (y0 + (y1 - y0) * k / n) * TS; P(ctx, x - 2.5, y - 1.5, 5, 3, '#B08A5A'); P(ctx, x - 2, y - 1, 4, 2, '#C9A271'); }
    const x = (x0 + x1) / 2 * TS, y = (y0 + y1) / 2 * TS; P(ctx, x - 2.5, y, 5, 0.5, '#6B4423');
  }
}

// água com profundidade: do raso (claro) pro fundo (escuro), por linha
function profundidade(ctx, world) {
  for (let y = 0; y < MAP_H; y++) {
    const x0 = (world.coast[y] + Math.max(world.sandW[y], 2)) * TS, w = MAP_W * TS - x0;
    if (w <= 0) continue;
    const g = ctx.createLinearGradient(x0, 0, MAP_W * TS, 0);
    g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.18, 'rgba(255,255,255,0)'); g.addColorStop(0.55, 'rgba(0,20,60,.10)'); g.addColorStop(1, 'rgba(0,15,45,.28)');
    ctx.fillStyle = g; ctx.fillRect(x0, y * TS, w, TS);
  }
}

// árvore com copa em camadas, luz do sol de cima-esquerda e sombra no chão
function arvoreHD(ctx, x0, y0, big) {
  // árvore maior (copa ~1,5 lote de largura), desenhada a partir do mesmo ponto
  copa((x,y,w,h,c)=>P(ctx,x,y,w,h,c),x0+4,y0+8,big,Math.floor(hash2(x0,y0,84)*3));
  for(let i=0;i<5;i++){const dx=hash2(x0+i,y0,85)*6-3,dy=hash2(x0,y0+i,86)*4-6;P(ctx,x0+4+dx,y0+8+dy,.5,.5,'rgba(215,240,160,.36)');}
}
function arvoreBase(ctx, x, y, big) {
  const s = big ? 1 : 0.85;
  P(ctx, x + 2.5, y + 6.5, 6 * s, 1.5, 'rgba(0,0,0,.18)');
  P(ctx, x + 3, y + 4.5, 2, 3, '#6B4423'); P(ctx, x + 3, y + 4.5, 0.5, 3, '#8A5A35'); P(ctx, x + 4.5, y + 4.5, 0.5, 3, '#4A2E18');
  const blob = (bx, by, w, h, c) => { P(ctx, bx + 0.5, by, w - 1, h, c); P(ctx, bx, by + 0.5, w, h - 1, c); };
  blob(x + 0.5, y + 1, 7, 5, '#24561A');
  blob(x + 1, y + 0.5, 6, 4.5, '#2F6B1F');
  blob(x + 1.5, y + 0.5, 4, 3, '#3E8424');
  blob(x + 2, y + 0.5, 2.5, 2, '#5AA832');
  P(ctx, x + 2.5, y + 1, 1, 0.5, '#8CCB52'); P(ctx, x + 4.5, y + 2, 0.5, 0.5, '#8CCB52'); P(ctx, x + 1.5, y + 3, 0.5, 0.5, '#7CC04A');
  P(ctx, x + 5, y + 4, 2, 0.5, '#1B4512'); P(ctx, x + 1, y + 4.5, 2, 0.5, '#1B4512');
}

// ---------- Casas ----------
const WALLS = ['#F4F2E8','#E8D4B9','#D8A99D','#A8C7D4','#E8CD97','#B3CDBE','#D6AB83','#D1C5DB','#C6D3B4'];
const ROOFS = ['#A95242','#A46C42','#87505D','#426D92','#B77A43','#5D6178'];

function win(ctx, x, y, windows) {
  P(ctx, x, y, 2, 2, '#24324A'); P(ctx, x, y, 1, 1, '#6FA9C4'); windows.push([x, y]);
  if (ctx.hd) { // moldura, vidro com reflexo e floreira
    P(ctx, x - 0.5, y - 0.5, 3, 0.5, '#FFFFFF'); P(ctx, x - 0.5, y + 2, 3, 0.5, '#FFFFFF'); P(ctx, x - 0.5, y, 0.5, 2, '#FFFFFF'); P(ctx, x + 2, y, 0.5, 2, '#FFFFFF');
    P(ctx, x, y, 2, 2, '#2B3B57'); P(ctx, x, y, 1, 1, '#5E93B3'); P(ctx, x + 0.5, y + 0.5, 0.5, 0.5, '#CFEFFF'); P(ctx, x + 1, y + 1, 1, 1, '#22304A');
    P(ctx, x + 1, y, 0.5, 2, 'rgba(255,255,255,.35)');
  }
}

const tomH = (h, k) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return '#' + c.map(v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))).toString(16).padStart(2, '0')).join(''); };
const PORTAS = ['#6B4423', '#8E3B46', '#2E86C1', '#27AE60', '#3B3A40', '#B5651D'];
// casa em alta: maior, com proporção de gente (porta do tamanho de uma pessoa)
function drawHouseHD(ctx, px, py, floors, seed, windows, bairro) {
  const r = rng(seed);
  const paletas={'praia-do-morro':['#FFFFFF','#9ED8EE','#B8E0D2','#E8D9B5'],'centro':['#FFE8D6','#E8D9B5','#E5D4ED','#F6B67A'],'santa-monica':['#C9F2C7','#FFD98A','#FFE8D6','#B8E0D2'],'meaipe':['#FFE8D6','#F6B67A','#FFD98A','#FFFFFF'],'enseada-azul':['#FFFFFF','#9ED8EE','#E5D4ED','#B8E0D2']};
  const wall = pick(r,paletas[bairro]||WALLS), roof = pick(r, ROOFS), type = Math.floor(r() * 3), porta = pick(r, PORTAS), venez = pick(r, ['#2E86C1', '#27AE60', '#8E3B46', '#FFFFFF', '#3B3A40']);
  const bx = px + 1, bw = 14, bottom = py + 15.5, h = floors === 1 ? 9 : 14, top = bottom - h;
  const rh = type === 1 ? 0 : floors === 1 ? 7 : 5;
  // sombra no chão (sol de cima-esquerda)
  P(ctx, bx + 2, top - rh + 2, bw, h + rh - 1, 'rgba(10,30,20,.16)'); P(ctx, bx + bw, top - rh + 3, 2, h + rh - 2, 'rgba(10,30,20,.10)');
  // jardinzinho e calçada
  P(ctx, bx - 0.5, bottom, bw + 1, 0.5, '#CFC6B8');
  P(ctx, px, bottom - 2, 1.5, 2, '#3E8424'); P(ctx, px + 0.5, bottom - 2.5, 0.5, 0.5, '#FF8C42'); P(ctx, px + 14.5, bottom - 2, 1.5, 2, '#2F8F3A');
  if (r() < 0.5) { P(ctx, px + 15, bottom - 3.5, 0.5, 3.5, '#5A3A22'); P(ctx, px + 14.5, bottom - 4.5, 1.5, 1, '#C0392B'); } // caixa de correio
  // parede com profundidade lateral e acabamento de alvenaria
  P(ctx,bx+bw-.5,top+1,1.5,h-.5,tomH(wall,-.30));P(ctx,bx+bw,bottom-1,1,1,'rgba(18,40,48,.24)');
  P(ctx, bx, top, bw, h, wall);
  for (let y = top + 1.5; y < bottom - 1.5; y += 1.5) P(ctx, bx, y, bw, 0.5, 'rgba(0,0,0,.045)');
  P(ctx, bx, top, 0.5, h, 'rgba(255,255,255,.4)'); P(ctx, bx + bw - 1.5, top, 1.5, h, 'rgba(0,0,0,.12)');
  P(ctx, bx, bottom - 1.5, bw, 1.5, tomH(wall, -0.22)); P(ctx, bx, bottom - 1.5, bw, 0.5, tomH(wall, -0.1));
  if (rh) P(ctx, bx, top, bw, 1, 'rgba(0,0,0,.18)');
  // janelas (com venezianas e floreira)
  const janela = (x, y) => {
    P(ctx,x-1,y-.5,4.5,4.5,tomH(wall,-.24));P(ctx, x - 0.5, y - 0.5, 4, 4, '#F4F4F4');
    P(ctx, x, y, 3, 3, '#2B3B57'); P(ctx, x, y, 1.5, 1.5, '#5E93B3'); P(ctx, x + 0.5, y + 0.5, 0.5, 0.5, '#CFEFFF'); P(ctx, x + 1.5, y, 0.5, 3, '#F4F4F4'); P(ctx, x, y + 1.5, 3, 0.5, '#F4F4F4');
    P(ctx, x - 1.5, y - 0.5, 1, 4, venez); P(ctx, x + 3.5, y - 0.5, 1, 4, venez); P(ctx, x - 1.5, y + 0.5, 1, 0.5, 'rgba(0,0,0,.2)'); P(ctx, x + 3.5, y + 0.5, 1, 0.5, 'rgba(0,0,0,.2)');
    windows.push([x + 0.5, y + 0.5]);
  };
  janela(bx + 2, bottom - 7.5); janela(bx + 9, bottom - 7.5);
  for (const fx of [bx + 1.5, bx + 8.5]) { P(ctx, fx, bottom - 4, 4, 1, '#5A3A22'); P(ctx, fx + 0.5, bottom - 4.5, 0.5, 0.5, '#E63946'); P(ctx, fx + 1.5, bottom - 4.5, 0.5, 0.5, '#FFD166'); P(ctx, fx + 2.5, bottom - 4.5, 0.5, 0.5, '#F7B2AD'); P(ctx, fx + 3, bottom - 4.5, 0.5, 0.5, '#3E8424'); }
  if (floors === 2) { janela(bx + 2, top + 2); janela(bx + 9, top + 2); P(ctx, bx, top + 6, bw, 0.5, 'rgba(0,0,0,.12)'); }
  // porta (do tamanho de uma pessoa) com degrau
  const dx = bx + 5.5;
  P(ctx, dx - 0.5, bottom - 7.5, 4, 7.5, '#F4F4F4'); P(ctx, dx, bottom - 7, 3, 7, porta); P(ctx, dx + 2.5, bottom - 7, 0.5, 7, tomH(porta, -0.3));
  P(ctx, dx + 0.5, bottom - 6.5, 2, 2, tomH(porta, 0.15)); P(ctx, dx + 0.5, bottom - 3.5, 2, 2.5, tomH(porta, 0.15)); P(ctx, dx + 2, bottom - 3.5, 0.5, 0.5, '#FFD166');
  P(ctx, dx - 1, bottom - 0.5, 5, 1, '#B8B0A6');
  // Identidade de fachada e detalhes que não alteram a colisão nem a posição das casas.
  P(ctx,bx+0.5,bottom-1.5,bw-1,.5,tomH(wall,.2));
  if(bairro==='praia-do-morro'||bairro==='enseada-azul'){P(ctx,bx+1,top+.5,bw-2,.5,'#5E93B3');P(ctx,bx+1,top+1,bw-2,.5,'#B8E0D2');}
  if(bairro==='centro'){P(ctx,bx+.5,top+1,1,h-2,tomH(wall,-.15));P(ctx,bx+bw-1.5,top+1,1,h-2,tomH(wall,-.15));}
  if(bairro==='santa-monica'||bairro==='meaipe'){P(ctx,bx-1,bottom-2.5,1.5,2,'#A0703F');P(ctx,bx-1.5,bottom-4,2.5,2,'#398B4B');P(ctx,bx-1,bottom-4.5,1,1,'#FFD166');}
  if((bairro==='praia-do-morro'||bairro==='enseada-azul')&&floors===2){P(ctx,bx-.5,top+6,bw+1,1,'#DDE7E8');P(ctx,bx,top+5,bw,.5,'#80B5CB');for(let k=1;k<bw;k+=2)P(ctx,bx+k,top+5,.5,1,'#E9F5F4');}
  if(bairro==='meaipe'&&floors===1){P(ctx,bx+1,bottom-9,bw-2,1.5,'#A94D37');for(let k=1;k<bw-1;k+=2)P(ctx,bx+k,bottom-9,1,1.5,'#FFF1CD');}
  // numeração, soleira e luz de entrada (detalhes só visuais)
  P(ctx,dx-1.5,bottom-6,.5,2,'#5B6672');P(ctx,dx-1.5,bottom-6,.5,.5,'#F7D99B');P(ctx,dx-1.5,bottom+.5,6,1,'#C6C4B9');P(ctx,dx-1,bottom+1.5,5,.5,'#929C9B');
  if(ctx.city52){const detail=facadeStyle(seed,floors);
    if(detail.entryLamp){P(ctx,dx+3.5,bottom-7,1,1.5,'#42515A');P(ctx,dx+3.5,bottom-6.5,1,.5,'#FFE0A1');windows.push([dx+3.5,bottom-6.5]);}
    if(detail.planter){P(ctx,bx+.5,bottom-2,3,1.5,'#9D704D');P(ctx,bx+1,bottom-3.5,2,1.5,'#38835B');P(ctx,bx+1.5,bottom-4,1,.5,'#B7DB83');}
    if(detail.balcony){P(ctx,bx+.5,top+6,bw-1,1,'#D7DAD4');P(ctx,bx+.5,top+4.5,bw-1,.5,'#526E7A');for(let x=bx+1;x<bx+bw-1;x+=2)P(ctx,x,top+5,.5,1.5,'#758D95');}
    if(detail.awning){for(let x=0;x<5;x++)P(ctx,dx-1+x,bottom-8.5,1,1.5,x%2?'#FFF1D9':venez);P(ctx,dx-1,bottom-7,5,.5,'rgba(20,40,50,.25)');}
  }
  // telhado
  if (type === 1) { // laje com platibanda, caixa d'água, antena e vasos
    P(ctx, bx - 1, top - 2, bw + 2, 2.5, '#E6E1DA'); P(ctx, bx - 1, top - 2, bw + 2, 0.5, '#FFFFFF'); P(ctx, bx - 1, top, bw + 2, 0.5, '#B8B0A6');
    P(ctx, bx + 9, top - 6, 4, 4, '#2E86C1'); P(ctx, bx + 9, top - 6, 4, 1, '#5DADE2'); P(ctx, bx + 12, top - 6, 1, 4, '#1F6FA0');
    P(ctx, bx + 2, top - 4.5, 0.5, 2.5, '#9AA3AD'); P(ctx, bx + 1, top - 4.5, 2.5, 0.5, '#9AA3AD');
    P(ctx, bx + 5, top - 3.5, 2, 1.5, '#B5651D'); P(ctx, bx + 5, top - 5, 2, 1.5, '#3E8424');
  } else {
    for (let i = 0; i < rh; i++) {
      const w = bw + 3 - i * 1.5, x0 = bx - 1.5 + i * 0.75, y = top - 1 - i;
      P(ctx, x0, y, w, 1, i % 2 ? roof : tomH(roof, -0.08));
      for (let k = (i % 2) * 1; k < w; k += 2) P(ctx, x0 + k, y + 0.5, 0.5, 0.5, 'rgba(0,0,0,.18)');
      P(ctx, x0, y, 0.5, 1, tomH(roof, 0.25)); P(ctx, x0 + w - 0.5, y, 0.5, 1, tomH(roof, -0.3));
    }
    P(ctx, bx - 1.5 + rh * 0.75 - 0.75, top - rh, bw + 3 - (rh - 1) * 1.5 + 0, 0.5, tomH(roof, 0.35)); // cumeeira
    P(ctx, bx - 1.5, top - 0.5, bw + 3, 0.5, 'rgba(0,0,0,.25)');
    if (r() < 0.5) { P(ctx, bx + 10, top - rh - 1, 2, 3, '#8A5A35'); P(ctx, bx + 10, top - rh - 1, 2, 0.5, '#5A3A22'); } // chaminé
    if (type === 2) { // varanda com toldo e colunas
      P(ctx, bx - 1, bottom - 8.5, bw + 2, 1.5, roof); P(ctx, bx - 1, bottom - 7, bw + 2, 0.5, 'rgba(0,0,0,.2)');
      for (let k = 0; k < bw + 2; k += 2) P(ctx, bx - 1 + k, bottom - 7, 1, 0.5, '#FFFFFF');
      P(ctx, bx - 0.5, bottom - 7, 0.5, 7, '#F4F4F4'); P(ctx, bx + bw, bottom - 7, 0.5, 7, '#F4F4F4');
    }
  }
}

export function drawHouse(ctx, px, py, floors, seed, windows, bairro) {
  if (ctx.hd && floors <= 2) return drawHouseHD(ctx, px, py, floors, seed, windows, bairro);
  const r = rng(seed);
  const wall = pick(r, WALLS), roof = pick(r, ROOFS), type = Math.floor(r() * 3);
  const bx = px + 2, bw = 12, bottom = py + 15;
  P(ctx, bx + 1, bottom, bw, 1, 'rgba(0,0,0,.22)');
  if (ctx.hd) { // sombra projetada (sol de cima-esquerda)
    const hh = floors <= 1 ? 11 : floors === 2 ? 15 : 4 * Math.min(floors, 14) + 7;
    P(ctx, bx + 2, bottom - hh + 2, bw, hh, 'rgba(10,30,20,.16)'); P(ctx, bx + bw, bottom - hh + 3, 1.5, hh - 1, 'rgba(10,30,20,.10)');
  }
  if (floors <= 2) {
    const h = floors === 1 ? 7 : 12;
    P(ctx, bx, bottom - h, bw, h, wall);
    P(ctx, bx + bw - 1, bottom - h, 1, h, 'rgba(0,0,0,.14)');
    if (type === 1) { // laje com caixa d'água e planta
      P(ctx, bx - 1, bottom - h - 1, bw + 2, 2, '#E6E1DA'); P(ctx, bx - 1, bottom - h, bw + 2, 1, '#B8B0A6');
      P(ctx, bx + 8, bottom - h - 4, 3, 3, '#2E86C1'); P(ctx, bx + 8, bottom - h - 4, 3, 1, '#5DADE2');
      P(ctx, bx + 1, bottom - h - 3, 2, 2, '#3E8424');
    } else {
      const rh = floors === 1 ? 4 : 3;
      for (let i = 0; i < rh; i++) P(ctx, bx - 1 + i, bottom - h - 1 - i, bw + 2 - i * 2, 1, roof);
      P(ctx, bx - 1, bottom - h - 1, bw + 2, 1, 'rgba(0,0,0,.2)');
    }
    P(ctx, bx + 5, bottom - 4, 2, 4, '#6B4423'); P(ctx, bx + 6, bottom - 2, 1, 1, '#FFD166');
    if (ctx.hd) {
      P(ctx, bx, bottom - h, bw, 1, 'rgba(0,0,0,.10)'); P(ctx, bx, bottom - 0.5, bw, 0.5, 'rgba(0,0,0,.18)'); P(ctx, bx, bottom - h, 0.5, h, 'rgba(255,255,255,.35)');
      P(ctx, bx + 4.5, bottom - 4.5, 3, 0.5, '#F2F2F2'); P(ctx, bx + 4.5, bottom - 4, 0.5, 4, '#F2F2F2'); P(ctx, bx + 7, bottom - 4, 0.5, 4, '#F2F2F2');
      P(ctx, bx + 5, bottom - 4, 0.5, 4, '#8A5A35'); P(ctx, bx + 6.5, bottom - 2, 0.5, 0.5, '#FFF3C4');
      P(ctx, bx + 4.5, bottom, 3, 0.5, '#B8B0A6');
      for (const fx of [bx + 0.5, bx + 8.5]) { P(ctx, fx, bottom - 2.5, 3, 0.5, '#5A3A22'); P(ctx, fx + 0.5, bottom - 3, 0.5, 0.5, '#E63946'); P(ctx, fx + 1.5, bottom - 3, 0.5, 0.5, '#FFD166'); P(ctx, fx + 2, bottom - 3, 0.5, 0.5, '#3E8424'); }
      if (type !== 1) { const rh = floors === 1 ? 4 : 3; for (let i = 0; i < rh; i++) { P(ctx, bx - 1 + i, bottom - h - 1 - i + 0.5, bw + 2 - i * 2, 0.5, 'rgba(0,0,0,.18)'); for (let k = 0; k < bw + 2 - i * 2; k += 2) P(ctx, bx - 1 + i + k + (i % 2), bottom - h - 1 - i, 0.5, 0.5, 'rgba(255,255,255,.18)'); }
        P(ctx, bx - 1 + rh - 1, bottom - h - rh, bw + 2 - (rh - 1) * 2, 0.5, 'rgba(255,255,255,.35)'); }
    }
    win(ctx, bx + 1, bottom - 5, windows); win(ctx, bx + 9, bottom - 5, windows);
    if (floors === 2) for (const wx of [1, 5, 9]) win(ctx, bx + wx, bottom - 10, windows);
    if (type === 2) { P(ctx, bx - 1, bottom - 6, bw + 2, 1, roof); P(ctx, bx, bottom - 5, 1, 5, '#FFFFFF'); P(ctx, bx + bw - 1, bottom - 5, 1, 5, '#FFFFFF'); }
    if (r() < 0.5) { P(ctx, px, bottom - 2, 2, 2, '#3E8424'); P(ctx, px, bottom - 2, 1, 1, '#FF8C42'); }
  } else {
    const f = Math.min(floors, 14), h = 4 * f + 3, top = bottom - h;
    const coastal=['praia-do-morro','enseada-azul','perocao'].includes(bairro), facade=coastal?pick(r,['#E5E9E7','#B7D9E9','#F1E3CC']):wall;
    P(ctx, bx, top, bw, h, facade);
    P(ctx, bx + bw - 2, top, 2, h, 'rgba(0,0,0,.20)');
    if(ctx.hd){P(ctx,bx+.5,top+1,1,h-1,tomH(facade,.18));P(ctx,bx+bw-4,top+1,1,h-1,tomH(facade,-.14));}
    P(ctx, bx - 1, top - 1, bw + 2, 2, '#D9D4CC');
    P(ctx, bx + 2, top - 4, 3, 3, '#2E86C1');
    for (let k = 0; k < f - 1; k++) {
      const wy = top + 2 + k * 4;
      if (type === 0) P(ctx, bx, wy + 3, bw, 1, 'rgba(0,0,0,.1)');
      for (const wx of [1, 4, 7]) win(ctx, bx + wx, wy, windows);
      if(type===2)P(ctx,bx+9,wy+2,2,1,roof);
      if(ctx.hd&&coastal){P(ctx,bx-.5,wy+2.5,bw+1,1,'#DCE8E9');P(ctx,bx,wy+2,bw,.5,'#6091AA');P(ctx,bx+1,wy+2,.5,1,'#EAF6F8');P(ctx,bx+6,wy+2,.5,1,'#EAF6F8');}
    }
    P(ctx, bx, bottom - 4, bw, 4, '#3B3A40'); P(ctx, bx + 1, bottom - 3, 4, 3, '#8ECAE6'); P(ctx, bx + 7, bottom - 3, 3, 3, '#8ECAE6');
    P(ctx, bx - 1, bottom - 5, bw + 2, 1, roof);
    if (ctx.hd) {
      P(ctx, bx, top, 0.5, h, 'rgba(255,255,255,.35)'); P(ctx, bx - 1, top - 1, bw + 2, 0.5, '#FFFFFF');
      for (let k = 0; k < f - 1; k++) P(ctx, bx, top + 5.5 + k * 4, bw, 0.5, 'rgba(0,0,0,.08)');
      P(ctx, bx + 1, bottom - 3, 1, 3, 'rgba(255,255,255,.35)'); P(ctx, bx + 7, bottom - 3, 1, 3, 'rgba(255,255,255,.35)');
      P(ctx, bx - 1, bottom - 4.5, bw + 2, 0.5, 'rgba(0,0,0,.25)');
    }
  }
}

// ---------- Avatar procedural (16x24 lógicos) ----------
const SKIN = ['#F5D0B5', '#E8B48F', '#C98E66', '#A56B45', '#7A4A2E', '#5A3520'];
const HAIR = ['#1B1B1B', '#3B2A1E', '#6B4423', '#B5651D', '#E8C35A', '#A0A0A0', '#C0392B', '#2E86C1'];
const PANTS = ['#2C3E50', '#34495E', '#5D4037', '#1A5276', '#6B4423'];

export function drawAvatar(ctx, x, y, s, morador) {
  const r = rng(hashStr(morador.u || morador.n || 'x'));
  const skin = pick(r, SKIN), hair = pick(r, HAIR), pants = pick(r, PANTS);
  const style = Math.floor(r() * 6);
  const prof = PROF[morador.p] || PROF['faz-tudo'];
  const shirt = SETORES[prof.setor].cor;
  const px = (cx, cy, w, h, c) => P(ctx, x + cx * s, y + cy * s, w * s, h * s, c);
  px(4, 23, 8, 1, 'rgba(0,0,0,.25)');
  px(5, 17, 2, 5, pants); px(9, 17, 2, 5, pants);
  px(5, 22, 2, 1, '#222'); px(9, 22, 2, 1, '#222');
  px(4, 10, 8, 7, shirt); px(3, 11, 1, 5, shirt); px(12, 11, 1, 5, shirt);
  px(3, 16, 1, 1, skin); px(12, 16, 1, 1, skin);
  px(11, 10, 1, 7, 'rgba(0,0,0,.15)');
  px(5, 3, 6, 7, skin);
  px(6, 6, 1, 1, '#1B1B1B'); px(9, 6, 1, 1, '#1B1B1B');
  px(7, 8, 2, 1, '#8E3B46');
  if (style === 0) px(5, 2, 6, 2, hair);
  else if (style === 1) { px(4, 2, 8, 2, hair); px(4, 4, 1, 6, hair); px(11, 4, 1, 6, hair); }
  else if (style === 2) { px(5, 2, 6, 2, hair); px(7, 0, 2, 2, hair); }
  else if (style === 3) { px(4, 1, 8, 3, hair); px(4, 4, 1, 2, hair); px(11, 4, 1, 2, hair); }
  else if (style === 4) px(5, 3, 6, 1, skin);
  else { px(4, 2, 8, 2, '#C0392B'); px(10, 3, 3, 1, '#C0392B'); }
  const b = morador.b;
  if (b === 'meaipe' || b === 'muquicaba' || prof.setor === 'mar') { px(3, 2, 10, 1, '#E8C98A'); px(5, 0, 6, 2, '#E8C98A'); }
  else if (b === 'praia-do-morro') px(5, 5, 6, 1, '#1B1B1B');
  else if (b === 'setiba') px(10, 2, 2, 2, '#FF3C38');
  if (prof.setor === 'saude') px(7, 11, 2, 2, '#FF3C38');
  if (prof.setor === 'ordem') px(6, 11, 4, 1, '#FFD166');
  if (prof.id === 'salva-vidas') px(4, 10, 8, 2, '#FF3C38');
}

// ---------- Landmarks ----------
function drawLandmarks(ctx, info) {
  desenharQuartelFora((x,y,w,h,color)=>P(ctx,x,y,w,h,color),ctx,QUARTEL.x*TS,QUARTEL.y*TS);
  const L = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));
  if (L.mozer) desenharMozer(ctx, L.mozer, P, pixelText);
  { const l = L.radium; const x = l.x * TS, y = l.y * TS;
    P(ctx, x + 1, y + 32, 48, 1, 'rgba(0,0,0,.25)');
    P(ctx, x, y + 6, 48, 26, '#F2E2C4'); P(ctx, x, y + 4, 48, 2, '#B5651D'); P(ctx, x + 44, y + 6, 4, 26, '#D8C6A4');
    P(ctx, x + 18, y, 12, 6, '#F2E2C4'); P(ctx, x + 18, y - 1, 12, 1, '#B5651D');
    P(ctx, x + 11, y + 7, 27, 7, '#8E3B46'); pixelText(ctx, 'RADIUM', x + 13, y + 8, '#FFD166');
    info.radiumWindows = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
      const wx = x + 3 + c * 5 + (c > 3 ? 2 : 0), wy = y + 16 + r * 6;
      P(ctx, wx, wy, 3, 3, '#2B2B3A'); P(ctx, wx, wy, 3, 1, '#3E3E52'); info.radiumWindows.push([wx, wy]);
    }
    P(ctx, x + 22, y + 26, 4, 6, '#3B2A1E');
    for (let i = 0; i < 12; i++) P(ctx, x + 1 + i * 4, y + 29, 3, 3, i % 2 ? '#7A4A2E' : '#8A5A35');
  }
  { const l = L.igreja; const x = l.x * TS, y = l.y * TS;
    P(ctx, x + 3, y + 40, 20, 1, 'rgba(0,0,0,.25)');
    P(ctx, x + 2, y + 16, 20, 24, '#FAFAFA'); P(ctx, x + 20, y + 16, 2, 24, '#DADADA');
    for (let i = 0; i < 5; i++) P(ctx, x + 2 + i, y + 15 - i, 20 - i * 2, 1, '#C8553D');
    P(ctx, x + 8, y + 2, 8, 12, '#FAFAFA'); P(ctx, x + 15, y + 2, 1, 12, '#DADADA');
    P(ctx, x + 11, y + 5, 2, 3, '#FFD166');
    P(ctx, x + 11, y - 3, 2, 5, '#FFD166'); P(ctx, x + 9, y - 2, 6, 1, '#FFD166');
    P(ctx, x + 10, y + 32, 4, 8, '#2E86C1'); P(ctx, x + 5, y + 22, 3, 4, '#2E86C1'); P(ctx, x + 16, y + 22, 3, 4, '#2E86C1');
  }
  { const l = L.camara; const x = l.x * TS, y = l.y * TS;
    P(ctx, x + 2, y + 8, 28, 16, '#FFE8D6'); P(ctx, x, y + 6, 32, 3, '#8E3B46');
    for (let i = 0; i < 5; i++) P(ctx, x + 4 + i * 6, y + 10, 2, 14, '#FFFFFF');
    P(ctx, x + 14, y + 17, 4, 7, '#6B4423');
    P(ctx, x + 15, y - 6, 1, 12, '#555'); info.flag = [x + 16, y - 6];
  }
  if (info.vltEmObras) { const l = L['vlt-obras']; const x = l.x * TS, y = l.y * TS;
    P(ctx, x, y + 17, 24, 7, '#8B7862');
    for (let i = 0; i < 3; i++) { P(ctx, x + 2 + i * 8, y + 19, 6, 2, '#4A4F55'); P(ctx, x + 3 + i * 8, y + 22, 4, 1, '#C2C7CB'); }
    P(ctx, x + 2, y + 5, 2, 12, '#E8A33D'); P(ctx, x + 20, y + 5, 2, 12, '#E8A33D');
    P(ctx, x + 2, y + 5, 20, 2, '#E8A33D'); P(ctx, x + 4, y + 7, 16, 7, '#1E3550');
    pixelText(ctx, 'VLT', x + 7, y + 9, '#FFD166');
  }
  { const l = L.caixa; const x = l.x * TS, y = l.y * TS;
    P(ctx, x + 3, y + 10, 1, 14, '#555'); P(ctx, x + 12, y + 10, 1, 14, '#555'); P(ctx, x + 3, y + 16, 10, 1, '#555');
    P(ctx, x + 1, y + 2, 14, 9, '#8ECAE6'); P(ctx, x + 1, y + 1, 14, 1, '#6E6A74'); P(ctx, x + 12, y + 2, 3, 9, '#6FA9C4');
    info.caixa = [x + 1, y + 2, 14, 9];
  }
  { const l = L.panela; const x = l.x * TS, y = l.y * TS;
    P(ctx, x + 4, y + 10, 24, 12, '#7A4A2E'); P(ctx, x + 2, y + 8, 28, 3, '#5A3520'); P(ctx, x + 6, y + 22, 20, 2, '#5A3520');
    P(ctx, x, y + 11, 3, 2, '#5A3520'); P(ctx, x + 29, y + 11, 3, 2, '#5A3520');
    P(ctx, x + 8, y + 12, 6, 2, '#9A6A45');
    info.panela = [x + 16, y + 6];
  }
  { const l = L.fundadores; const x = l.x * TS, y = l.y * TS;
    // monumento de pedra com 20 vagas (2 colunas x 10), uma linha de folga entre os nomes
    P(ctx, x + 2, y + 79, 84, 2, 'rgba(0,0,0,.25)');
    P(ctx, x, y + 73, 88, 7, '#6E6A74'); P(ctx, x, y + 73, 88, 1, '#8F8A96');
    P(ctx, x + 2, y, 84, 74, '#1E1D22'); P(ctx, x + 3, y + 1, 82, 72, '#2B2A31');
    P(ctx, x + 2, y, 84, 1, '#8F8A96'); P(ctx, x + 85, y, 1, 74, '#141317');
    P(ctx, x + 3, y + 1, 82, 10, '#8E3B46');
    if (!ctx.video) pixelText(ctx, 'FUNDADORES', x + 44 - Math.floor(pixelTextWidth('FUNDADORES') / 2), y + 4, '#FFD166');
    P(ctx, x + 44, y + 14, 1, 57, '#4A4850');
    info.fundadoresSlots = [];
    for (let i = 0; i < 20; i++) {
      const cx = x + 5 + (i >= 10 ? 41 : 0), cy = y + 14 + (i % 10) * 6;
      info.fundadoresSlots.push([cx, cy]);
      const nome = info.fundadores?.[i];
      if (nome && !ctx.video) pixelText(ctx, nome.slice(0, 9), cx, cy, i === 0 ? '#FFD166' : '#FFFFFF');
      else P(ctx, cx, cy + 4, 34, 1, '#4A4850');
    }
  }
  if (L['posto-saude']) { const l = L['posto-saude'], x = (l.x + 1) * TS, y = (l.y + 1) * TS; // Posto de Saúde (votado pelos moradores)
    P(ctx, x - 2, y + 2, 60, 32, '#CFC6B8'); P(ctx, x - 2, y + 2, 60, 1, '#E3DCCF');                   // calçada
    P(ctx, x + 3, y + 33, 52, 2, 'rgba(0,0,0,.25)');
    P(ctx, x + 2, y + 8, 52, 24, '#FAFAFA'); P(ctx, x + 50, y + 8, 4, 24, '#E0E0E0');                   // paredes
    P(ctx, x, y + 5, 56, 4, '#C0392B'); P(ctx, x, y + 5, 56, 1, '#E74C3C'); P(ctx, x + 1, y + 9, 54, 1, 'rgba(0,0,0,.15)'); // marquise
    P(ctx, x - 1, y - 3, 58, 8, '#0B6E4F'); P(ctx, x - 1, y - 3, 58, 1, '#14946B');                      // letreiro
    pixelText(ctx, 'POSTO DE SAUDE', x + 28 - Math.floor(pixelTextWidth('POSTO DE SAUDE') / 2), y - 1, '#FFFFFF');
    P(ctx, x + 4, y + 12, 8, 8, '#FFFFFF'); P(ctx, x + 4, y + 12, 8, 1, '#DDD');                          // cruz na parede
    P(ctx, x + 7, y + 13, 2, 6, '#E63946'); P(ctx, x + 5, y + 15, 6, 2, '#E63946');
    for (const wx of [14, 38, 46]) { P(ctx, x + wx, y + 13, 6, 6, '#8ECAE6'); P(ctx, x + wx, y + 13, 6, 1, '#5DADE2'); P(ctx, x + wx + 3, y + 13, 1, 6, '#FFFFFF'); }
    P(ctx, x + 23, y + 18, 10, 14, '#8ECAE6'); P(ctx, x + 28, y + 18, 1, 14, '#5DADE2'); P(ctx, x + 22, y + 17, 12, 1, '#C0392B'); // porta de vidro
    P(ctx, x + 2, y + 24, 52, 1, '#E63946');                                                               // faixa vermelha
    // ambulância estacionada
    P(ctx, x + 58, y + 22, 14, 8, '#FFFFFF'); P(ctx, x + 68, y + 23, 4, 3, '#8ECAE6'); P(ctx, x + 58, y + 26, 14, 1, '#E63946');
    P(ctx, x + 62, y + 23, 3, 3, '#E63946'); P(ctx, x + 63, y + 22, 1, 5, '#E63946'); P(ctx, x + 61, y + 24, 5, 1, '#E63946');
    P(ctx, x + 60, y + 30, 2, 2, '#1B1B1B'); P(ctx, x + 68, y + 30, 2, 2, '#1B1B1B'); P(ctx, x + 64, y + 21, 2, 1, '#2E86C1');
    // banco, canteiro e placa de inauguração
    P(ctx, x - 6, y + 26, 6, 2, '#8A5A35'); P(ctx, x - 6, y + 28, 1, 2, '#5A3A22'); P(ctx, x - 1, y + 28, 1, 2, '#5A3A22');
    P(ctx, x + 2, y + 31, 18, 2, '#3E8424'); P(ctx, x + 4, y + 30, 1, 1, '#E63946'); P(ctx, x + 9, y + 30, 1, 1, '#FFD166'); P(ctx, x + 14, y + 30, 1, 1, '#F7B2AD');
    P(ctx, x + 36, y + 30, 16, 4, '#8E3B46'); P(ctx, x + 37, y + 31, 14, 2, '#FFD166');
  }
  if (L['qg-policia']) { const l = L['qg-policia'], x = l.x * TS, y = l.y * TS; // QG da Polícia (prédio + calçada + vaga da viatura)
    P(ctx, x, y + 31, 88, 9, '#CFC6B8'); P(ctx, x, y + 31, 88, 1, '#E3DCCF'); for (let k = 4; k < 88; k += 8) P(ctx, x + k, y + 32, 1, 8, 'rgba(0,0,0,.06)'); // calçada
    P(ctx, x + 3, y + 31, 72, 2, 'rgba(0,0,0,.28)');
    P(ctx, x + 2, y + 6, 74, 25, '#E9EDF2'); P(ctx, x + 2, y + 6, 74, 1, '#FFFFFF'); P(ctx, x + 72, y + 6, 4, 25, '#D5DBE3');  // paredes
    P(ctx, x + 2, y + 22, 74, 3, '#1F3A68'); P(ctx, x + 2, y + 25, 74, 1, '#C9A23A');                      // faixa azul e dourada
    P(ctx, x, y + 1, 78, 6, '#1F3A68'); P(ctx, x, y + 1, 78, 1, '#2D4F86'); P(ctx, x + 1, y + 7, 76, 1, 'rgba(0,0,0,.2)'); // platibanda
    P(ctx, x + 17, y - 6, 44, 9, '#0B1730'); P(ctx, x + 17, y - 6, 44, 1, '#C9A23A'); P(ctx, x + 17, y + 2, 44, 1, '#C9A23A');
    pixelText(ctx, 'QG POLICIA', x + 39 - Math.floor(pixelTextWidth('QG POLICIA') / 2), y - 4, '#FFD166');
    for (const wx of [6, 17, 52, 63]) { P(ctx, x + wx, y + 10, 8, 9, '#8ECAE6'); P(ctx, x + wx, y + 10, 8, 1, '#5DADE2'); P(ctx, x + wx + 4, y + 10, 1, 9, '#FFFFFF'); P(ctx, x + wx, y + 19, 8, 1, '#9AA3AD'); }
    P(ctx, x + 31, y + 12, 14, 19, '#2B3443'); P(ctx, x + 32, y + 14, 5, 17, '#8ECAE6'); P(ctx, x + 39, y + 14, 5, 17, '#8ECAE6'); P(ctx, x + 37, y + 14, 2, 17, '#2B3443'); // porta dupla de vidro
    P(ctx, x + 35, y + 8, 6, 4, '#C9A23A'); P(ctx, x + 36, y + 9, 4, 2, '#1F3A68'); P(ctx, x + 37.5, y + 9.5, 1, 1, '#FFD166');  // brasão
    P(ctx, x + 28, y + 30, 20, 2, '#B7AE9F');                                                              // degrau
    P(ctx, x + 1, y - 14, 1, 21, '#C9A23A'); P(ctx, x + 2, y - 14, 8, 5, '#27AE60'); P(ctx, x + 4, y - 13, 4, 3, '#FFD166'); P(ctx, x + 5, y - 12, 2, 1, '#1F3A68'); // mastro
    P(ctx, x + 78, y + 18, 10, 22, '#8E949C'); P(ctx, x + 78, y + 18, 10, 1, '#FFFFFF'); P(ctx, x + 78, y + 18, 1, 22, '#FFFFFF'); P(ctx, x + 87, y + 18, 1, 22, '#FFFFFF'); // vaga da viatura
    pixelText(ctx, '190', x + 78, y + 20, '#FFD166');
  }
  { const l = L.placa; const x = l.x * TS, y = l.y * TS;
    P(ctx, x + 5, y + 14, 2, 10, '#5A3A22'); P(ctx, x + 33, y + 14, 2, 10, '#5A3A22');
    P(ctx, x, y, 40, 15, '#1F5C3A'); P(ctx, x + 1, y + 1, 38, 13, '#2E7D4F');
    pixelText(ctx, 'GUARAPARI', x + 3, y + 2, '#FFFFFF'); pixelText(ctx, 'PIXEL', x + 11, y + 8, '#FFD166');
    info.placa = [x, y];
  }
}

const py0 = y => y * TS;
function drawBeach(ctx, world, pop) {
  // quiosques da Praia do Morro
  for (let y = 102; y <= 134; y += 6) {
    const x = world.coast[y] * TS + 1, py = y * TS;
    quiosque((x,y,w,h,c)=>P(ctx,x,y,w,h,c),x,py,y%12?'#BF544A':'#4384A1');
  }
  // posto de salva-vidas (Praia do Morro)
  { const y = 117, x = world.coast[y] * TS + 22, py = y * TS;
    P(ctx, x + 1, py + 10, 1, 8, '#8A5A35'); P(ctx, x + 8, py + 10, 1, 8, '#8A5A35'); P(ctx, x + 2, py + 14, 6, 1, '#8A5A35');
    P(ctx, x, py + 4, 10, 6, '#FF3C38'); P(ctx, x, py + 4, 10, 1, '#FFFFFF'); P(ctx, x + 2, py + 6, 6, 2, '#FFE8D6');
    P(ctx, x - 1, py + 2, 12, 2, '#FFFFFF'); P(ctx, x + 10, py - 4, 1, 6, '#555'); P(ctx, x + 11, py - 4, 4, 3, '#FF3C38');
    world.posto = { x, y: py };
  }
  // guarda-sóis e cangas: a praia enche conforme a cidade cresce
  const rows = [];
  for (let y = 0; y < MAP_H; y++) if (world.sandW[y] && !isRocky(y)) rows.push(y);
  const n = Math.min(Math.floor(rows.length/3), Math.round(pop / 16));const used=[];
  const cols = ['#FF3C38', '#FFD166', '#2EC4B6', '#F7B2AD', '#8E6CCF', '#FF8C42', '#FFFFFF'];
  for (let i = 0; i < n; i++) {
    const y = rows[Math.floor(hash2(i, 3, 11) * rows.length)];
    const x = Math.round((world.coast[y] + 1 + hash2(i, 4, 12) * (SAND_W - 2.4)) * TS), py = y * TS + Math.floor(hash2(i, 5, 13) * 6);
    if(used.some(q=>Math.hypot(x-q.x,py-q.y)<19))continue;used.push({x,y:py});
    const c = cols[Math.floor(hash2(i, 6, 14) * cols.length)], c2 = cols[(Math.floor(hash2(i, 6, 14) * cols.length) + 3) % cols.length];
    if (hash2(i, 7, 15) < 0.55) { // guarda-sol listrado com sombra e cadeirinha
      guardaSol((x,y,w,h,c)=>P(ctx,x,y,w,h,c),x,py,c,c2);
      if (hash2(i, 8, 16) < 0.5) { P(ctx, x + 5, py + 4, 3, 2, '#FFFFFF'); P(ctx, x + 7, py + 3, 1, 2, '#FFFFFF'); P(ctx, x + 5, py + 6, 1, 1, '#9AA3AD'); P(ctx, x + 7, py + 6, 1, 1, '#9AA3AD'); }
    } else { // canga listrada
      P(ctx, x, py, 3, 6, c); P(ctx, x, py + 1, 3, 1, c2); P(ctx, x, py + 4, 3, 1, c2); P(ctx, x + 3, py + 1, 1, 5, 'rgba(120,80,30,.15)');
    }
  }
  // detalhes da areia larga: castelinhos, rede de vôlei, frescobol, pegadas e barcos de pesca na beira
  for (const y of rows) {
    const h = hash2(y, 9, 401), x0 = world.coast[y] * TS;
    if (y % 9 === 4 && h < 0.5) { const x = x0 + Math.round(SAND_W * TS * 0.55); // castelinho de areia
      P(ctx, x, py0(y) + 4, 6, 2, '#D9BE85'); P(ctx, x + 1, py0(y) + 2, 4, 2, '#E3C98F'); P(ctx, x + 2, py0(y), 2, 2, '#E3C98F'); P(ctx, x + 2, py0(y) - 2, 1, 2, '#555'); P(ctx, x + 3, py0(y) - 2, 2, 1, '#E63946'); }
    if (y % 23 === 7) { const x = x0 + 12; // rede de vôlei
      P(ctx, x, py0(y), 1, 7, '#EDEDED'); P(ctx, x + 18, py0(y), 1, 7, '#EDEDED'); P(ctx, x + 1, py0(y) + 1, 17, 1, 'rgba(255,255,255,.85)'); P(ctx, x + 1, py0(y) + 3, 17, 1, 'rgba(255,255,255,.5)');
      for (let k = 2; k < 18; k += 2) P(ctx, x + k, py0(y) + 1, 1, 3, 'rgba(255,255,255,.35)'); }
    if (h > 0.82) for (let k = 0; k < 5; k++) P(ctx, x0 + 6 + k * 4, py0(y) + 3 + (k % 2) * 2, 1, 1, 'rgba(150,110,60,.28)'); // pegadas
    if (y % 31 === 11 && world.sandW[y]) { const x = x0 + (SAND_W - 1) * TS - 2; // barquinho de pesca puxado na areia
      barcoPraia((x,y,w,h,c)=>P(ctx,x,y,w,h,c),x,py0(y)+3); }
  }
  drawMarlim(ctx, world);
  // cadeia da Ilha Rasa (base de concreto; grades e presos ficam na camada viva)
  P(ctx, 77 * TS + 2, 126 * TS, 40, 26, '#8A8A8A'); P(ctx, 77 * TS + 3, 126 * TS + 24, 38, 2, 'rgba(0,0,0,.25)');
}

const MARLIM = [ // marlim azul saltando: bico pra cima, vela nas costas, rabo em meia-lua
  '...................S',
  '..................S.',
  '.................S..',
  '...............BBS..',
  '..............BKBB..',
  '......DD.....BBBB...',
  '.....DDDD...BBBL....',
  '.....DDDDD.BBBL.....',
  '......DDDDBBBL......',
  '.......DDBBBL.......',
  '........BBBL........',
  '.......BBBL.........',
  '.......BBL..........',
  '.......BBL..........',
  '........BL..........',
  '........BB..........',
  '.......DBBD.........',
  '......DD..DD........',
  '.....DD....DD.......',
];
function drawMarlim(ctx, world) {
  const y = 120, x = world.coast[y] * TS + 1, py = y * TS - 4;
  const C = { B: '#1F5FA8', D: '#163F73', L: '#9CCBF2', S: '#C9D1D9', K: '#0B1730' };
  P(ctx, x + 1, py + 26, 20, 2, 'rgba(0,0,0,.25)');
  P(ctx, x + 2, py + 19, 16, 7, '#B5ADA0'); P(ctx, x + 2, py + 19, 16, 1, '#D8D1C4'); P(ctx, x + 3, py + 25, 14, 1, '#8F877A');
  P(ctx, x + 5, py + 21, 10, 2, '#9A9284');
  MARLIM.forEach((row, j) => [...row].forEach((ch, i) => { if (C[ch]) P(ctx, x + i, py + j, 1, 1, C[ch]); }));
}

function drawFence(ctx, b, count) {
  if (b.bx0 == null) return;
  const x0 = b.bx0 * TS - 2, y0 = b.by0 * TS - 2, x1 = b.bx1 * TS + 2, y1 = b.by1 * TS + 2;
  ctx.fillStyle = '#8A6A3E';
  for (let x = x0; x < x1; x += 4) { ctx.fillRect(x, y0, 2, 1); ctx.fillRect(x, y1, 2, 1); }
  for (let y = y0; y < y1; y += 4) { ctx.fillRect(x0, y, 1, 2); ctx.fillRect(x1, y, 1, 2); }
  const txt = `${count}/${SITE.fundacaoMinima}`;
  const w = Math.max(pixelTextWidth(txt), pixelTextWidth('LOTEAMENTO')) + 6;
  const sx = Math.round(b.lx * TS - w / 2), sy = Math.round(b.ly * TS - 8);
  P(ctx, sx + Math.floor(w / 2) - 1, sy + 14, 2, 6, '#5A3A22');
  P(ctx, sx, sy, w, 15, '#F2E2C4'); P(ctx, sx, sy + 14, w, 1, '#B89B82');
  pixelText(ctx, 'LOTEAMENTO', sx + 3, sy + 2, '#8E3B46');
  pixelText(ctx, txt, sx + Math.round((w - pixelTextWidth(txt)) / 2), sy + 8, '#5A3520');
}

// Distribui moradores em lotes de forma ESTÁVEL (por ordem de chegada).
// Em produção, o pipeline grava lot_id/andar no banco e o site só lê.
export function assignHomes(world, moradores, fundadosIniciais) {
  const porBairro = {};
  for (const m of moradores) {
    if (m.s === 'ilha_rasa') { m.home = null; continue; }
    (porBairro[m.b] ||= []).push(m);
  }
  const fundados = new Set(fundadosIniciais);
  const stats = {};
  for (const b of BAIRROS) {
    const list = (porBairro[b.id] || []).sort((a, c) => a.o - c.o);
    const lots = world.bairroLots[b.id];
    const fundado = fundados.has(b.id) || list.length >= SITE.fundacaoMinima;
    stats[b.id] = { count: list.length, fundado, lots: lots.length };
    // Todo morador ganha casa na hora. A fundação do bairro (20 moradores) só tira a cerca do loteamento.
    const occupiedLegacy = new Set(lots.length ? list.map((_, i) => lots[i % lots.length]).filter(l => !l.bloqueadoMozer) : []);
    const spare = lots.filter(l => !l.bloqueadoMozer && !occupiedLegacy.has(l));
    let moved = 0;
    const validLots=lots.filter(l=>!l.bloqueadoMozer), floors=new Map();
    list.forEach((m, i) => {
      if (!lots.length) { m.home = null; return; }
      const legacy = lots[i % lots.length];
      const lot = legacy.bloqueadoMozer ? (spare.length?spare[moved++ % spare.length]:validLots.length?validLots[moved++ % validLots.length]:null) : legacy;
      if(!lot){m.home=null;m.fila=true;return;}
      const andar=(floors.get(lot.id)||0)+1;floors.set(lot.id,andar);
      m.home = lot; m.andar = andar; m.fila = false;
      (lot.moradores ||= []).push(m);
    });
  }
  return stats;
}

function drawUrban(ctx,world){
  // Urban finishing: drainage grates, tactile paving, curb shadows and small landscaped corners.
  for(let y=1;y<MAP_H-1;y++)for(let x=1;x<MAP_W-1;x++){const t=world.get(x,y);if(t!==T.STREET&&t!==T.ROAD)continue;const px=x*TS,py=y*TS;const sides=[[0,-1],[0,1],[-1,0],[1,0]];for(const [dx,dy] of sides){const q=world.get(x+dx,y+dy);if(![T.GRASS,T.PLAZA,T.ORLA,T.FOREST,T.RESTINGA].includes(q))continue;const vertical=!!dx,xx=px+(dx>0?7:0),yy=py+(dy>0?7:0);P(ctx,xx,yy,vertical?1:8,vertical?8:1,'#AFB7B3');P(ctx,xx+(dx<0?1:dx>0?-0.5:0),yy+(dy<0?1:dy>0?-0.5:0),vertical?.5:8,vertical?8:.5,'#35444E');if(hash2(x,y,871)<.12){const gx=vertical?xx+(dx>0?-2:1):px+2,gy=vertical?py+2:yy+(dy>0?-2:1);P(ctx,gx,gy,vertical?1.5:4,vertical?4:1.5,'#273944');for(let k=0;k<3;k++)P(ctx,gx+(vertical?0:k*1.25),gy+(vertical?k*1.25:0),vertical?1.5:.5,vertical?.5:1.5,'#7F929B');}}
  }
  for(const e of world.equipamentos||[]){const x=e.x*TS,y=e.y*TS;P(ctx,x,y,8,8,'#C8C4B2');P(ctx,x+.5,y+.5,7,7,'#E3DFD1');
    if(e.tipo==='praca'||e.tipo==='jardim'){P(ctx,x+1,y+1,6,4,'#548955');P(ctx,x+2,y+1,4,3,'#76B475');P(ctx,x+3,y+2,2,2,'#E9CF82');P(ctx,x+1,y+6,6,1,'#8E6245');}
    else if(e.tipo==='bike'){P(ctx,x+1,y+1,6,5,'#316D79');for(let k=1;k<7;k+=2)P(ctx,x+k,y+2,.5,3,'#D7E5E7');}
    else if(e.tipo==='feira'){P(ctx,x+1,y+3,6,4,'#95704E');P(ctx,x+.5,y+1,7,2,'#B54F40');for(let k=1;k<7;k+=2)P(ctx,x+k,y+1,1,2,'#FFF1CD');}
    else{P(ctx,x+1,y+2,6,4,'#45687E');P(ctx,x+1,y+1,6,1,'#8ECAE6');P(ctx,x+2,y+3,4,2,'#9FC8D0');P(ctx,x+2,y+6,4,1,'#74543A');}
  }
  for(const e of world.paradas||[]){const x=e.x,y=e.y;P(ctx,x-4,y+2,10,2,'rgba(0,0,0,.25)');P(ctx,x-3,y-2,8,4,'#D5DADF');P(ctx,x-4,y-7,1,10,'#33465A');P(ctx,x-4,y-9,9,6,'#12385C');P(ctx,x-3,y-8,7,4,'#51BCE0');P(ctx,x-2,y-7,5,2,'#F3F6EB');P(ctx,x-2,y-5,1,1,'#10253E');P(ctx,x+2,y-5,1,1,'#10253E');}
  for(let y=1;y<MAP_H-1;y++)for(let x=1;x<MAP_W-1;x++){const i=y*MAP_W+x;if(world.vias?.[i]!==2)continue;const px=x*TS,py=y*TS;
    if(world.get(x,y+1)===T.GRASS&&world.lotMap[i+MAP_W]===-1&&x%4===1){P(ctx,px+1,py+6,6,.5,'#F3EEE0');P(ctx,px+1,py+4,.5,2,'#F3EEE0');P(ctx,px+6,py+4,.5,2,'#F3EEE0');}
    if(ctx.hd&&world.get(x,y-1)===T.GRASS&&world.lotMap[i-MAP_W]===-1&&x%5===0){P(ctx,px+5,py+1,2,1,'#374D45');P(ctx,px+5.5,py-5,.5,6,'#49535B');P(ctx,px+5.5,py-5,2,.5,'#49535B');P(ctx,px+7,py-4.5,1,.5,'#FFF0AC');}
  }
}
export function paintStatic(world, stats, pop, fundadores = [], opts = { fences: true }) {
  const R = opts.hd || 1; // 2 = alta resolução (detalhes de meio pixel)
  const cv = document.createElement('canvas');
  cv.width = MAP_W * TS * R; cv.height = MAP_H * TS * R; cv.R = R;
  const ctx = cv.getContext('2d');
  ctx.video = !!opts.video || document.body.classList.contains('video');
  if (R > 1) { ctx.scale(R, R); ctx.hd = true; }ctx.city52=!!opts.city52;
  const unfounded = new Set(BAIRROS.map((b, i) => (!stats[b.id].fundado ? i : -1)).filter(i => i >= 0));
  const occBlocks = new Set(world.lots.filter(l => l.moradores?.length).map(l => l.block));
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const tipo = world.g[y * MAP_W + x], t = paintTile(ctx, tipo, x, y, world, unfounded, occBlocks);
    if (ctx.hd) detalheTile(ctx, t, x, y, world, tipo);
  }
  if (ctx.hd) profundidade(ctx, world);
  if (ctx.hd) trilhaMorro(ctx);
  const tree = ctx.hd ? arvoreHD : treeLo;
  // árvores no verde livre e nos lotes vazios
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    if (world.g[y * MAP_W + x] !== T.GRASS || world.owner[y * MAP_W + x]) continue;
    if (hash2(x, y, 31) < 0.16) tree(ctx, x * TS, y * TS, hash2(x, y, 32) < 0.5);
  }
  for (const lot of world.lots) {
    if (lot.moradores?.length || lot.bloqueadoMozer) continue;
    const bi = BAIRROS.findIndex(b => b.id === lot.b);
    if (hash2(lot.x, lot.y, 36) < 0.45) tree(ctx, lot.x * TS + Math.floor(hash2(lot.x, lot.y, 34) * 9), lot.y * TS + Math.floor(hash2(lot.x, lot.y, 35) * 9), true);
    else if (unfounded.has(bi) && opts.fences) { // estacas do loteamento
      P(ctx, lot.x * TS + 2, lot.y * TS + 3, 1, 3, '#8A6A3E'); P(ctx, lot.x * TS + 2, lot.y * TS + 3, 1, 1, '#FF8C42');
      P(ctx, lot.x * TS + 13, lot.y * TS + 12, 1, 3, '#8A6A3E'); P(ctx, lot.x * TS + 13, lot.y * TS + 12, 1, 1, '#FF8C42');
    } else if (hash2(lot.x, lot.y, 33) < 0.7) tree(ctx, lot.x * TS + Math.floor(hash2(lot.x, lot.y, 34) * 9), lot.y * TS + Math.floor(hash2(lot.x, lot.y, 35) * 9), true);
  }
  const info = { windows: [], fundadores, vltEmObras: !!opts.vltEmObras };
  drawBeach(ctx, world, pop);
  drawUrban(ctx,world);
  const occupied = world.lots.filter(l => l.moradores?.length).sort((a, b) => a.y - b.y || a.x - b.x);
  for (const lot of occupied) drawHouse(ctx, lot.x * TS, lot.y * TS, lot.moradores.length, hashStr('lot' + lot.id), info.windows, lot.b);
  drawLandmarks(ctx, info);
  if(world.airport) paintAirport(ctx);
  desenharEspacos(ctx,world.social,(x,y,w,h,c)=>P(ctx,x,y,w,h,c),pixelText);
  if(ctx.hd){for(const l of LANDMARKS){if(!['radium','igreja','camara','posto-saude','qg-policia'].includes(l.id))continue;const x=l.x*TS,y=l.y*TS,w=l.w*TS,h=l.h*TS;P(ctx,x+1,y+h,w-1,1,'#B9B9AD');P(ctx,x+2,y+h+1,w-3,1,'rgba(24,46,57,.2)');for(let k=3;k<w-3;k+=9){P(ctx,x+k,y+h-2,3,.5,'rgba(250,245,219,.6)');} } }
  if (opts.fences) for (const [i, b] of BAIRROS.entries()) if (unfounded.has(i)) drawFence(ctx, b, stats[b.id].count);
  if (!ctx.video) popSign(ctx, info, pop);
  return { canvas: cv, info };
}

export function popSign(ctx, info, pop) {
  const [x, y] = info.placa;
  P(ctx, x - 2, y + 15, 44, 8, '#FFD166');
  const t = 'POP ' + String(pop);
  pixelText(ctx, t, x + 20 - Math.floor(pixelTextWidth(t) / 2), y + 17, '#2B2B3A');
}

export { fmt };
