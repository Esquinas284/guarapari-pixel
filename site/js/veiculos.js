// Veículos, montarias, cachorros e os "pontos" novos da cidade (bicicletários, quiosques, haras, carros estacionados).
// Física arcade: velocidade com inércia (acelera e freia aos poucos), atrito por terreno e quique ao bater.
import { ladoDoTrilho } from './trilhos.js';
import { TS, MAP_H } from './config.js';
import { T, isRocky, rodoviaX, rodoviaFim } from './world.js';
import { hash2, rng, pick } from './util.js';

// k = quão rápido a velocidade chega no alvo (maior = mais "grudado" no controle)
export const MODOS = {
  pe: { nome: 'a pé', max: 20, run: 32, k: 14 },
  bike: { nome: 'bike', max: 78, k: 4.2 },
  moto: { nome:'moto Mozer', max:96, k:5.0 },
  carro: { nome: 'carro', max: 135, k: 2.6 },
  cavalo: { nome: 'cavalo', max: 90, k: 3.4 },
  jet: {nome:'jet ski',max:112,k:3.6},
};
const AGUA = new Set([T.DEEP, T.WATER, T.LAGOON, T.RIVER, T.ROCK]);
// multiplicador de velocidade por terreno (0 = não passa)
export function terreno(modo, v) {
  if(modo==='jet')return [T.DEEP,T.WATER,T.SHALLOW].includes(v)?(v===T.SHALLOW?.55:1):0;
  if (AGUA.has(v)) return 0;
  if (v === T.SHALLOW) return modo === 'pe' ? 0.55 : modo === 'cavalo' ? 0.6 : 0;
  if (modo === 'moto') return v===T.ROAD?1:v===T.STREET?.85:v===T.PLAZA?.35:0;
  if (modo === 'carro') return v === T.ROAD ? 1 : v === T.STREET ? 0.75 : v === T.GRASS ? 0.22 : v === T.PLAZA ? 0.18 : v === T.ORLA ? 0.22 : 0;
  if (modo === 'bike') return v === T.ROAD || v === T.STREET || v === T.ORLA || v === T.PLAZA ? 1 : v === T.SAND || v === T.BLACK ? 0.45 : v === T.FOREST ? 0.35 : 0.7;
  if (modo === 'cavalo') return v === T.SAND || v === T.BLACK ? 1.05 : v === T.FOREST ? 0.7 : 1;
  return v === T.FOREST ? 0.7 : 1;
}

const CORES_CARRO = ['#C8553D', '#F2F2F2', '#2E86C1', '#3B3A40', '#FFD166', '#27AE60', '#8E6CCF', '#E63946'];
const CORES_CAVALO = ['#8A5A35', '#3B2A1E', '#E8E0D0', '#B5651D'];
const COR_DOG = ['#D9A05B', '#C68642', '#F2E2C4', '#D9A05B', '#C68642', '#D9A05B', '#3B2A1E', '#F2E2C4', '#C68642', '#D9A05B'];
const NOMES_DOG = ['Caramelo', 'Paçoca', 'Pipoca', 'Farofa', 'Amendoim', 'Biscoito', 'Torresmo', 'Canjica', 'Bolacha', 'Quindim'];

export function gerarPontos(world) {
  const r = rng(4242), orla = y => ({ x: (world.coast[y] - 1) * TS + 4, y: y * TS + 4 });
  const okY = y => world.sandW[y] > 0 && !isRocky(y) && !isRocky(y - 1) && !isRocky(y + 1);
  const bikes = [34, 106, 126, 151, 176, 204, 222].filter(okY).map(y => ({ x: ladoDoTrilho(world, y, 14), y: y * TS + 4, y0: y }));
  const quiosques = [];
  for (let y = 30; y < MAP_H - 8; y += 9) if (okY(y) && hash2(y, 7, 3) < 0.8 && !bikes.some(b => Math.abs(b.y0 - y) < 3) && !(y >= 118 && y <= 125))
    quiosques.push({ x: Math.max((world.coast[y] + 1.2) * TS, ladoDoTrilho(world, y, 7)), y: y * TS + 1, c: pick(r, ['#FF8C42', '#2EC4B6', '#FFD166', '#E63946']) });
  // carros estacionados em ruas de bairros com casa
  const carros = [];
  for (let y = 0; y < MAP_H && carros.length < 14; y += 1) for (let x = 0; x < 96 && carros.length < 14; x++) {
    if (world.get(x, y) !== T.STREET || hash2(x, y, 55) > 0.025) continue;
    const blk = world.streetBlock[y * 96 + x]; if (blk < 0) continue;
    const vert=world.eixo?.[y*96+x]===2;if(carros.some(c=>Math.hypot(c.x-(x*TS+4),c.y-(y*TS+4))<18))continue;
    carros.push({ x: x * TS + 4, y: y * TS + 4, ang: vert ? Math.PI / 2 : 0, cor: pick(r, CORES_CARRO) });
  }
  // locadora na entrada da cidade (perto da Rodovia do Sol)
  for(const [i,y] of [100,103,150,153].entries()){const x=rodoviaFim(y)+1;if(world.get(x,y)===T.STREET)carros.push({x:x*TS+4,y:y*TS+4,ang:Math.PI/2,cor:CORES_CARRO[i+2]});}
  // haras entre Setiba e Santa Mônica
  const haras = { x: 34 * TS, y: 42 * TS, w: 8 * TS, h: 5 * TS };
  const cavalos = [0, 1, 2].map(i => ({ x: haras.x + 12 + i * 18, y: haras.y + 18 + (i % 2) * 8, cor: CORES_CAVALO[i], ph: i * 2 }));
  // cachorros caramelo soltos pela orla e ruas
  const dogs = [];
  for (let i = 0; i < 10; i++) { let y; do { y = 30 + Math.floor(r() * 190); } while (!okY(y)); dogs.push({ id: i, x0: (world.coast[y] - 1) * TS + 4, y0: y * TS + 4, nome: NOMES_DOG[i], cor: COR_DOG[i], ph: r() * 6 }); }
  return { bikes, quiosques, carros, haras, cavalos, dogs };
}

// ---------- desenho ----------
export function desenharCarro(P, x, y, ang, cor, t, comMotorista = null, moving = false, modelo = 'emprestado') {
  if (P.ctx && typeof document !== 'undefined') return desenharCarroHD(P.ctx, x, y, ang, cor, t, comMotorista, moving, modelo);
  const c = Math.cos(ang), s = Math.sin(ang);
  const horiz = Math.abs(c) >= Math.abs(s);
  P(x - 6, y + 3, 12, 2, 'rgba(0,0,0,.25)');
  if (horiz) {
    const f = c >= 0 ? 1 : -1; // frente
    P(x - 6, y - 3, 12, 6, cor); P(x - 5, y - 4, 10, 1, cor);
    P(x + (f > 0 ? 1 : -4), y - 3, 3, 6, '#8ECAE6'); P(x + (f > 0 ? -3 : 1), y - 3, 2, 6, '#5DA9C9');
    P(x - 5, y + 3, 2, 1, '#111'); P(x + 3, y + 3, 2, 1, '#111'); P(x - 5, y - 4, 2, 0, '#111');
    P(x + (f > 0 ? 5 : -6), y - 2, 1, 1, '#FFF3C4'); P(x + (f > 0 ? 5 : -6), y + 1, 1, 1, '#FFF3C4');
    if (comMotorista) P(x + (f > 0 ? -1 : 0), y - 2, 2, 2, comMotorista);
  } else {
    const f = s >= 0 ? 1 : -1;
    P(x - 3, y - 6, 6, 12, cor);
    P(x - 3, y + (f > 0 ? 1 : -4), 6, 3, '#8ECAE6'); P(x - 3, y + (f > 0 ? -3 : 1), 6, 2, '#5DA9C9');
    P(x - 4, y - 5, 1, 2, '#111'); P(x + 3, y - 5, 1, 2, '#111'); P(x - 4, y + 3, 1, 2, '#111'); P(x + 3, y + 3, 1, 2, '#111');
    P(x - 2, y + (f > 0 ? 5 : -6), 1, 1, '#FFF3C4'); P(x + 1, y + (f > 0 ? 5 : -6), 1, 1, '#FFF3C4');
    if (comMotorista) P(x - 1, y + (f > 0 ? -1 : 0), 2, 2, comMotorista);
  }
}
export function desenharBike(P, x, y, ang, t, moving) {
  if (P.ctx && typeof document !== 'undefined') return desenharBikeHD(P.ctx, x, y, ang, t, moving);
  const f = Math.cos(ang) >= 0 ? 1 : -1, sp = moving && Math.sin(t * 20) > 0;
  P(x - 4, y + 2, 9, 1, 'rgba(0,0,0,.2)');
  P(x - 4, y, 3, 2, '#1B1B1B'); P(x + 2, y, 3, 2, '#1B1B1B'); P(x - 3, y + (sp ? 0 : 1), 1, 1, '#9AA3AD'); P(x + 3, y + (sp ? 1 : 0), 1, 1, '#9AA3AD');
  P(x - 2, y - 1, 5, 1, '#E63946'); P(x + (f > 0 ? 2 : -2), y - 3, 1, 2, '#9AA3AD');
}
export function desenharCavalo(P, x, y, ang, cor, t, moving) {
  if (P.ctx && typeof document !== 'undefined') return desenharCavaloHD(P.ctx, x, y, ang, cor, t, moving);
  const f = Math.cos(ang) >= 0 ? 1 : -1, g = moving ? Math.sin(t * 16) : 0;
  P(x - 6, y + 4, 12, 1, 'rgba(0,0,0,.22)');
  // pernas
  P(x - 4, y + 1, 1, 3 + (g > 0 ? 0 : -1), cor); P(x - 2, y + 1, 1, 3 + (g > 0 ? -1 : 0), cor);
  P(x + 2, y + 1, 1, 3 + (g > 0 ? -1 : 0), cor); P(x + 4, y + 1, 1, 3 + (g > 0 ? 0 : -1), cor);
  P(x - 5, y - 3, 11, 4, cor); // corpo
  P(x + f * 5 + (f > 0 ? 0 : -2), y - 6, 3, 4, cor); P(x + f * 7 + (f > 0 ? 0 : -1), y - 5, 2, 2, cor); // pescoço e cabeça
  P(x + f * 5 + (f > 0 ? 0 : -2), y - 7, 1, 2, '#1B1B1B'); // crina
  P(x - f * 6 + (f > 0 ? 0 : -1), y - 3 + Math.round(g), 1, 4, '#1B1B1B'); // rabo
  P(x + f * 8 + (f > 0 ? 0 : -1), y - 5, 1, 1, '#111'); // olho
}
// cachorro em "pixel fino" (meio pixel do mapa), com contorno: do mesmo tamanho e estilo dos bonecos HD
const DOG = {
  corpo: ['...........dd...', '..........dccd..', '..........cckcl.', '..........ccclkk', '..........cccll.',
          '..ddddddddccc...', '..cccccccccc....', '..cclllllllc....'],
  pernasA: ['..c.c.....c.c...', '.c...c...c...c..', '.k...k...k...k..'],
  pernasB: ['..c.c.....c.c...', '..c.c.....c.c...', '..k.k.....k.k...'],
};
const SCD = 4, dogCache = new Map();
const tom = (hex, f) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, m = v => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))));
  return `rgb(${m(r)},${m(g)},${m(b)})`; };
function quadroDog(cor, passo, rabo) {
  const k = cor + passo + rabo; if (dogCache.has(k)) return dogCache.get(k);
  const rows = [...DOG.corpo, ...(passo ? DOG.pernasA : DOG.pernasB)].map(r => r.split(''));
  if (rabo) { rows[3][0] = 't'; rows[4][1] = 't'; } else { rows[5][0] = 't'; rows[5][1] = 't'; }
  const W = 16, H = rows.length, c = document.createElement('canvas'); c.width = (W + 2) * SCD; c.height = (H + 2) * SCD;
  const g = c.getContext('2d'), pal = { c: cor, d: tom(cor, -0.3), l: tom(cor, 0.45), k: '#1B1B1B', t: tom(cor, -0.15) };
  g.fillStyle = '#2B1B12';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rows[y][x] !== '.') g.fillRect(x * SCD, y * SCD, 3 * SCD, 3 * SCD); // contorno
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ch = rows[y][x]; if (ch === '.') continue; g.fillStyle = pal[ch]; g.fillRect((x + 1) * SCD, (y + 1) * SCD, SCD, SCD); }
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(13 * SCD, 3 * SCD, SCD, SCD); // brilho no olho
  dogCache.set(k, c); return c;
}
export function desenharDog(P, x, y, cor, t, moving, dir = 1) {
  const ctx = P.ctx;
  if (!ctx || typeof document === 'undefined') { P(x - 2, y - 1, 5, 2, cor); return; }
  const passo = moving && Math.sin(t * 16) > 0 ? 1 : 0, rabo = Math.sin(t * (moving ? 12 : 7)) > 0 ? 1 : 0, bob = moving && passo ? 0.5 : 0;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(x - 3.5, y + 1.5, 8, 1);
  const q = quadroDog(cor, passo, rabo), w = 18 * 0.5, h = 13 * 0.5, X = x - 4.5, Y = y + 2.5 - h - bob;
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  if (dir < 0) { ctx.save(); ctx.translate(x * 2, 0); ctx.scale(-1, 1); ctx.drawImage(q, X, Y, w, h); ctx.restore(); }
  else ctx.drawImage(q, X, Y, w, h);
  ctx.imageSmoothingEnabled = sm;
}

// pontos fixos (sempre visíveis no mapa)
export function desenharPontos(P, pt, t, view, pixelText, ctx) {
  const vis = (x, y) => x > view.x - 30 && x < view.x + view.w + 30 && y > view.y - 30 && y < view.y + view.h + 30;
  for (const q of pt.quiosques) {
    if (!vis(q.x, q.y)) continue;
    P(q.x - 1, q.y + 8, 12, 1, 'rgba(0,0,0,.2)');
    P(q.x, q.y + 3, 10, 5, '#B5651D'); P(q.x + 1, q.y + 4, 8, 1, '#8A5A35');
    P(q.x - 1, q.y, 12, 3, q.c); P(q.x + 1, q.y - 1, 8, 1, q.c); P(q.x + 4, q.y - 2, 2, 1, '#2F8F3A');
    P(q.x + 2, q.y + 5, 2, 2, '#F2F2F2'); P(q.x + 6, q.y + 5, 2, 2, '#9CF6C8');
  }
  for (const b of pt.bikes) {
    if (!vis(b.x, b.y)) continue;
    P(b.x - 7, b.y - 6, 14, 1, '#2E86C1'); P(b.x - 7, b.y - 6, 1, 8, '#555'); P(b.x + 6, b.y - 6, 1, 8, '#555');
    for (let i = 0; i < 3; i++) desenharBike(P, b.x - 4 + i * 4, b.y, 0, t, false);
  }
  const h = pt.haras;
  if (vis(h.x + 30, h.y + 20)) {
    P(h.x + 2, h.y + 2, h.w - 4, h.h - 4, '#B89B5E');
    for (let x = h.x; x <= h.x + h.w; x += 4) { P(x, h.y, 1, 3, '#8A5A35'); P(x, h.y + h.h - 3, 1, 3, '#8A5A35'); }
    P(h.x, h.y + 1, h.w, 1, '#A0703F'); P(h.x, h.y + h.h - 2, h.w, 1, '#A0703F');
    for (let y = h.y; y <= h.y + h.h; y += 4) { P(h.x, y, 1, 2, '#8A5A35'); P(h.x + h.w, y, 1, 2, '#8A5A35'); }
    P(h.x + h.w - 14, h.y - 8, 14, 7, '#F2E2C4'); pixelText(ctx, 'HARAS', h.x + h.w - 13, h.y - 7, '#8E3B46');
  }
}

export { CORES_CARRO };

// ================= sprites HD (pixel fino = meio pixel do mapa, com contorno), mesmo estilo dos bonecos =================
const SCV = 4, cacheV = new Map();
function quadroV(chave, rows, pal) {
  if (cacheV.has(chave)) return cacheV.get(chave);
  const W = Math.max(...rows.map(r => r.length)), H = rows.length, c = document.createElement('canvas'); c.width = (W + 2) * SCV; c.height = (H + 2) * SCV;
  const g = c.getContext('2d'); g.fillStyle = '#1B1410';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((rows[y][x] || '.') !== '.' && rows[y][x] !== ' ') g.fillRect(x * SCV, y * SCV, 3 * SCV, 3 * SCV);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ch = rows[y][x] || '.'; if (ch === '.' || ch === ' ') continue; g.fillStyle = pal[ch] || '#FF00FF'; g.fillRect((x + 1) * SCV, (y + 1) * SCV, SCV, SCV); }
  const r = { c, w: (W + 2) * 0.5, h: (H + 2) * 0.5 }; cacheV.set(chave, r); return r;
}
// desenha o quadro com os pés/rodas em (x, y); dir < 0 espelha
function pinta(ctx, q, x, y, dir = 1, ox = 0.5) {
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  const X = x - q.w * ox, Y = y - q.h;
  if (dir < 0) { ctx.save(); ctx.translate(x * 2, 0); ctx.scale(-1, 1); ctx.drawImage(q.c, X, Y, q.w, q.h); ctx.restore(); } else ctx.drawImage(q.c, X, Y, q.w, q.h);
  ctx.imageSmoothingEnabled = sm;
}
const sombra = (ctx, x, y, w) => { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y, w / 2, 1.1, 0, 0, Math.PI * 2); ctx.fill(); };

// ---- cavalo de lado: galope em 4 quadros, crina e rabo balançando
const CAVALO_CORPO = [
  '..................mm..',
  '.................mccc.',
  '................mccecn',
  '...............mcccccn',
  '..............mcccc...',
  '.r...........mcccc....',
  'rr.cccccccccccccc.....',
  'r.ccccccccccccccc.....',
  '..cllllllllllcccc.....',
  '..cccccccccccccc......',
];
const PERNAS = [
  ['..c.c.........c.c.....', '..c..c.......c..c.....', '..c...c.....c....c....', '..k...k.....k....k....'],
  ['...cc.........cc......', '...cc.........cc......', '...cc.........cc......', '...kk.........kk......'],
  ['....c.c.....c.c.......', '...c...c...c...c......', '..c.....c.c.....c.....', '..k.....kk......k.....'],
  ['...cc.........cc......', '...c.c.......c.c......', '...c.c.......c.c......', '...k.k.......k.k......'],
];
export function desenharCavaloHD(ctx, x, y, ang, cor, t, moving) {
  const f = Math.cos(ang) >= 0 ? 1 : -1, fr = moving ? Math.floor(t * 10) % 4 : 1, bob = moving && fr % 2 === 0 ? 0.5 : 0;
  const pal = { c: cor, l: tom(cor, 0.25), m: tom(cor, -0.45), r: tom(cor, -0.45), n: '#2A1A12', e: '#111111', k: '#2A1A12' };
  sombra(ctx, x, y + 0.5, 11);
  pinta(ctx, quadroV('cav' + cor + fr, [...CAVALO_CORPO, ...PERNAS[fr]], pal), x, y - bob, f);
}
// Veículos 28: modelos distintos, sprites de cima em alta densidade e direção contínua.
export const CARROS = Object.freeze({
  emprestado:{nome:'Compacto emprestado',max:90,k:2.5,freio:4.2,largura:6,comprimento:10.5},
  popular:{nome:'Sedã urbano',max:128,k:3.5,freio:5.2,largura:6.5,comprimento:11.5},
  esportivo:{nome:'GT Litoral',max:159,k:5.1,freio:6.6,largura:7,comprimento:13},
  suv:{nome:'SUV Atlântico',max:143,k:3.6,freio:5.8,largura:7,comprimento:12.5},
  classico:{nome:'Clássico 67',max:137,k:3.1,freio:4.9,largura:6.5,comprimento:12},
  supercarro:{nome:'Vortex GT-R',max:186,k:5.8,freio:7.4,largura:7,comprimento:13.5},
  viatura:{nome:'Viatura',max:156,k:4.2,freio:6,largura:7,comprimento:12}
});
export const perfilCarro=id=>CARROS[Object.hasOwn(CARROS,id)?id:'emprestado'];
// Orthographic 2.5D: each mesh is built in local car coordinates and projected
// into the same map footprint. Quantized angles cache the expensive body rendering.
const carroCache=new Map(),CAR_ANGLES=32;
function spriteCarro(modelo,cor,index){
 const key=modelo+':'+cor+':'+index;if(carroCache.has(key))return carroCache.get(key);
 const spec=perfilCarro(modelo),sport=['esportivo','supercarro'].includes(modelo),pol=modelo==='viatura';
 const L=spec.comprimento/2,W=spec.largura/2,A=index*2*Math.PI/CAR_ANGLES,ca=Math.cos(A),sa=Math.sin(A);
 const size=20,scale=6,c=document.createElement('canvas');c.width=size*scale;c.height=size*scale;
 const g=c.getContext('2d');g.scale(scale,scale);g.translate(size/2,size/2);
 const project=([x,y,z])=>[x*ca-y*sa,x*sa+y*ca-z*.86];
 const face=(pts,color,stroke=null)=>{g.beginPath();pts.forEach((p,i)=>{const [x,y]=project(p);if(i)g.lineTo(x,y);else g.moveTo(x,y);});g.closePath();g.fillStyle=color;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.13;g.stroke();}};
 const box=(x0,x1,y0,y1,z0,z1,top,side)=>{
 const b=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],t=b.map(p=>[p[0],p[1],z1]);
 for(let i=0;i<4;i++){const j=(i+1)%4;const d=(b[i][0]+b[j][0])*sa+(b[i][1]+b[j][1])*ca;if(d>0)face([b[i],b[j],t[j],t[i]],side);}
 face(t,top);
 };
 // Low chassis and dark rubber. Contact patches and metal rims are visible on the near flank.
 const wheels=[[-L+2,-W],[-L+2,W],[L-2.1,-W],[L-2.1,W]];
 for(const [x,y] of wheels)box(x-1.05,x+1.05,y-.45,y+.45,0,1.25,'#202A33','#101820');
 const suv=modelo==='suv',classic=modelo==='classico',hyper=modelo==='supercarro';
 const bodyZ=sport?1.25:suv?2.1:1.6,roofZ=hyper?2.35:sport?2.65:suv?4:classic?3.0:3.25;
 const ring=(l,w,z)=>[[-l+.85,-w,z],[l-1.25,-w,z],[l,-w+1.05,z],[l,w-1.05,z],[l-1.25,w,z],[-l+.85,w,z],[-l,w-1.05,z],[-l,-w+1.05,z]];
 const base=ring(L,W,.55),top=ring(L-.2,W-.12,bodyZ);
 for(let i=0;i<base.length;i++){const j=(i+1)%base.length,d=(base[i][0]+base[j][0])*sa+(base[i][1]+base[j][1])*ca;if(d>0)face([base[i],base[j],top[j],top[i]],tom(cor,-.35), '#22303C');}
 face(top,cor,'#18232B');
 // Sculpted hood/rear deck with beveled paint reflections.
 const x0=-L+(suv?1.2:classic?3.2:sport?2.1:2.35),x1=L-(hyper?4.3:sport?3.8:suv?2:classic?3.1:2.65),wy=W-.7;
 face([[x1,-wy,bodyZ],[L-.7,-W+1.1,bodyZ],[L-.7,W-1.1,bodyZ],[x1,wy,bodyZ]],tom(cor,.13));
 face([[-L+.75,-W+1,bodyZ],[x0,-wy,bodyZ],[x0,wy,bodyZ],[-L+.75,W-1,bodyZ]],tom(cor,-.12));
 const rz0=x0+(sport?.65:.9),rz1=x1-(sport?.85:.65),rw=W-(sport?1.28:1.03);
 const cb=[[x0,-wy,bodyZ],[x1,-wy,bodyZ],[x1,wy,bodyZ],[x0,wy,bodyZ]];
 const rt=[[rz0,-rw,roofZ],[rz1,-rw,roofZ],[rz1,rw,roofZ],[rz0,rw,roofZ]];
 const faces=[{p:[cb[0],cb[1],rt[1],rt[0]],c:'#29485B'},{p:[cb[1],cb[2],rt[2],rt[1]],c:'#446D83'},{p:[cb[2],cb[3],rt[3],rt[2]],c:'#203C50'},{p:[cb[3],cb[0],rt[0],rt[3]],c:'#537C8D'}];
 faces.sort((a,b)=>a.p.reduce((n,p)=>n+p[0]*sa+p[1]*ca,0)-b.p.reduce((n,p)=>n+p[0]*sa+p[1]*ca,0));
 for(const q of faces)face(q.p,q.c,'#1A2933');face(rt,tom(cor,.19),'#25333D');
 // Glazed roof on the GT and metal roof highlight on other models.
 if(sport)face([[rz0+.2,-rw+.25,roofZ+.02],[rz1-.2,-rw+.25,roofZ+.02],[rz1-.2,rw-.25,roofZ+.02],[rz0+.2,rw-.25,roofZ+.02]],'#243C4B','#5C8191');
 else face([[rz0+.18,-rw+.15,roofZ+.02],[rz1-.18,-rw+.15,roofZ+.02],[rz1-.18,-rw+.5,roofZ+.02],[rz0+.18,-rw+.5,roofZ+.02]],tom(cor,.53));
 const mid=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k);
 face([mid(rt[1],cb[1],.22),mid(rt[2],cb[2],.22),mid(rt[2],cb[2],.35),mid(rt[1],cb[1],.35)],'#A9C9D4');
 // Metallic side crease, mirrors and visible rims.
 for(const y of [-1,1]){
 const yy=y*(W-.32);
 face([[-L+1.3,yy,bodyZ-.05],[L-1.8,yy,bodyZ-.05],[L-2.2,yy,bodyZ+.07],[-L+1.6,yy,bodyZ+.07]],tom(cor,.48));
 box(x1-.3,x1+.28,y*W-.35,y*W+.35,bodyZ-.25,bodyZ+.18,tom(cor,.3),'#25313A');
 const near=y*ca>0;
 if(near)for(const xx of [-L+2,L-2.1]){
 const q=y*(W+.46);face([[xx-.65,q,.30],[xx+.65,q,.30],[xx+.65,q,.98],[xx-.65,q,.98]],'#6E7D86');
 face([[xx-.3,q,.4],[xx+.3,q,.4],[xx+.3,q,.88],[xx-.3,q,.88]],sport?'#D9E0E5':'#ADB7BD');
 }
 // LED light clusters on actual hood/deck edges.
 face([[L-.9,y*(W-1.65),bodyZ+.01],[L-.35,y*(W-1.05),bodyZ+.01],[L-.85,y*(W-.64),bodyZ+.01],[L-1.35,y*(W-1.25),bodyZ+.01]],'#F7F5D3','#B2C9C5');
 face([[-L+.25,y*(W-.85),bodyZ+.01],[-L+.75,y*(W-.85),bodyZ+.01],[-L+1.0,y*(W-1.6),bodyZ+.01],[-L+.4,y*(W-1.6),bodyZ+.01]],'#FF5361');
 }
 if(sport){
 // Carbon intake channels and real raised wing.
 for(const y of [-1,1])face([[x1+.3,y*.55,bodyZ+.02],[L-1.3,y*.55,bodyZ+.02],[L-1.65,y*1.3,bodyZ+.02],[x1+.3,y*1.15,bodyZ+.02]],'#232E37');
 for(const y of [-1,1])box(-L+.75,-L+1.15,y*(W-1.2)-.18,y*(W-1.2)+.18,bodyZ,bodyZ+.65,'#343F46','#121A23');
 box(-L+.45,-L+1.25,-W+.15,W-.15,bodyZ+.65,bodyZ+.88,'#3D4850','#121C26');
 }
 if(suv){for(const y of [-1,1])box(rz0-.2,rz1+.2,y*(rw-.15)-.13,y*(rw-.15)+.13,roofZ,roofZ+.22,'#C6D4D8','#4B5964');box(-L+.2,-L+.65,-W+.4,W-.4,.8,1.1,'#A4B3B9','#33424B');}
 if(classic){for(const side of [-1,1]){const y=side*(W-.95);face([[L-.6,y-.35,bodyZ+.03],[L-.2,y-.2,bodyZ+.03],[L-.2,y+.2,bodyZ+.03],[L-.6,y+.35,bodyZ+.03]],'#FFF1B0','#BFC7C4');}box(-L+.05,-L+.38,-W+.25,W-.25,.75,1.1,'#DDE4E5','#71818A');box(L-.4,L-.05,-W+.25,W-.25,.75,1.1,'#DDE4E5','#71818A');}
 if(hyper){face([[x1+.1,-.25,bodyZ+.04],[L-1,-.25,bodyZ+.04],[L-1,.25,bodyZ+.04],[x1+.1,.25,bodyZ+.04]],'#EDEFF2');box(-L+.25,-L+.75,-W+.1,W-.1,bodyZ+.95,bodyZ+1.2,'#27313B','#0B1520');}
 if(pol){box(rz0+.4,rz0+.95,-rw+.2,0,roofZ,roofZ+.35,'#F75765','#A42531');box(rz0+.4,rz0+.95,0,rw-.2,roofZ,roofZ+.35,'#609EFF','#2756A0');}
 const out={c,w:size,h:size};if(carroCache.size>=160)carroCache.delete(carroCache.keys().next().value);carroCache.set(key,out);return out;
}
export function desenharCarroHD(ctx,x,y,ang,cor,t,comMotorista=null,moving=true,modelo='emprestado'){
 if(!Number.isFinite(x)||!Number.isFinite(y))return;
 if(!Object.hasOwn(CARROS,modelo))modelo='emprestado';
 if(!/^#[0-9a-f]{6}$/i.test(cor||''))cor='#C8553D';cor=cor.toUpperCase();
 const spec=perfilCarro(modelo),sport=['esportivo','supercarro'].includes(modelo),a=Number.isFinite(ang)?ang:0;
 const idx=((Math.round(a/(2*Math.PI)*CAR_ANGLES)%CAR_ANGLES)+CAR_ANGLES)%CAR_ANGLES,q=spriteCarro(modelo,cor,idx);
 const sm=ctx.imageSmoothingEnabled;ctx.save();ctx.translate(x,y);
 ctx.save();ctx.rotate(a);ctx.fillStyle='rgba(9,17,24,.28)';ctx.beginPath();ctx.ellipse(.35,.55,spec.comprimento*.52,spec.largura*.51,0,0,Math.PI*2);ctx.fill();
 if(moving){ctx.fillStyle=sport?'rgba(210,222,232,.19)':'rgba(210,222,232,.10)';for(let i=0;i<3;i++){const d=((t||0)*13+i*2.8)%7;ctx.fillRect(-spec.comprimento/2-1-d,(-1)**i*(spec.largura/2-1),1.4,.35);}}
 if(!moving){ctx.fillStyle='rgba(255,65,55,.16)';ctx.fillRect(-spec.comprimento/2-1,-spec.largura/2+.5,1.6,1.4);ctx.fillRect(-spec.comprimento/2-1,spec.largura/2-1.9,1.6,1.4);}
 ctx.restore();ctx.imageSmoothingEnabled=false;ctx.drawImage(q.c,-q.w/2,-q.h/2,q.w,q.h);ctx.restore();ctx.imageSmoothingEnabled=sm;
}
// ---- bike de lado, pedal girando
export function desenharBikeHD(ctx, x, y, ang, t, moving) {
  const f = Math.cos(ang) >= 0 ? 1 : -1, g = moving ? Math.floor(t * 12) % 2 : 0;
  const rows=['.........gg.','..........g.','...rrrrrrr..','..r.r..r.r..','.ooor.r.ooo.',g?'o.p.o.op..o.':'o..po.o.p.o.','.ooo...ooo..'];
  sombra(ctx, x, y + 0.6, 8);
  pinta(ctx, quadroV('bike' + g, rows, {r:'#C95048',g:'#DAE4E7',o:'#27323D',p:'#A9BEC5'}), x, y + 1, f);
}
