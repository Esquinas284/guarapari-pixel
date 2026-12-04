import {gameNow,gameFrame,normalizePolice,pursuitTuning,updateCapture,nearestTarget} from './estabilidade55.js';
import {communityCases,communityGrade,evidenceMatches,inspectionDecision,uniquePlate,radioRequestKey,nextPatrolTarget,ACADEMY,shuffled} from './policia56.js';
// QG DA POLÍCIA de Guarapari Pixel: o quartel por dentro, a carreira com 13 patentes e as ocorrências
// (perseguição de viatura pela cidade, investigação com perícia e reconhecimento, blitz na Rodovia do Sol)
// e o rádio 190, que chama reforço dos outros policiais online.
// Suspeitos, testemunhas, motoristas e o Comandante são personagens inventados: nenhum morador real vira criminoso.
import { TS, MAP_W, LANDMARKS, BAIRROS } from './config.js';
import { T } from './world.js';
import { hashStr, rng, pick, pixelText } from './util.js';
import { retrato, visualDoMorador } from './boneco.js';
import { desenharCarro,perfilCarro } from './veiculos.js';
import { normalizarLook } from './avatar.js';
import { multEvento } from './eventos.js';
import * as online from './online.js';

export const L_QG = LANDMARKS.find(l => l.id === 'qg-policia');
export const QG_PORTA = L_QG ? { x: L_QG.x * TS + 38, y: (L_QG.y + 4) * TS + 4 } : null;
export const QG_VIATURA = L_QG ? { x: L_QG.x * TS + 83, y: (L_QG.y + 4) * TS + 2 } : null;

export const PATENTES = [
  { n: 'Recruta', s: 'Rct.', xp: 0 },
  { n: 'Soldado', s: 'Sd.', xp: 60 },
  { n: 'Cabo', s: 'Cb.', xp: 200 },
  { n: '3º Sargento', s: '3º Sgt.', xp: 420, req: { investigacao: 2 }, reqTxt: 'resolver 2 investigações' },
  { n: '2º Sargento', s: '2º Sgt.', xp: 700 },
  { n: '1º Sargento', s: '1º Sgt.', xp: 1050, req: { blitz: 4 }, reqTxt: 'comandar 4 blitze' },
  { n: 'Subtenente', s: 'Subten.', xp: 1500 },
  { n: 'Aspirante', s: 'Asp.', xp: 2100, req: { presos: 12 }, reqTxt: 'fazer 12 prisões' },
  { n: 'Tenente', s: 'Ten.', xp: 2900 },
  { n: 'Capitão', s: 'Cap.', xp: 3900, req: { perfeitas: 10 }, reqTxt: '10 ocorrências nota máxima' },
  { n: 'Major', s: 'Maj.', xp: 5200 },
  { n: 'Tenente-Coronel', s: 'Ten.-Cel.', xp: 6800, req: { presos: 40 }, reqTxt: 'fazer 40 prisões' },
  { n: 'Coronel', s: 'Cel.', xp: 8800, req: { perseguicao: 25 }, reqTxt: 'vencer 25 perseguições' },
];
const NOME_OC = { perseguicao: 'Perseguição', investigacao: 'Investigação', blitz: 'Blitz', reforco: 'Reforço 190', comunidade:'Achados e perdidos' };
const EMOJI_OC = { perseguicao: '🚨', investigacao: '🔎', blitz: '🚧', reforco: '📻', comunidade:'🤝' };
const MEDALHAS = {
  primeira: ['🥇', 'Primeira prisão', d => d.presos >= 1],
  dez: ['🎖️', '10 prisões', d => d.presos >= 10],
  cinquenta: ['🏆', '50 prisões', d => d.presos >= 50],
  detetive: ['🕵️', 'Detetive (5 investigações perfeitas)', d => (d.perf?.investigacao || 0) >= 5],
  ferro: ['🚧', 'Fiscal de Ferro (blitz 10 de 10)', d => d.blitz8],
  relampago: ['⚡', 'Prisão relâmpago (menos de 40 s)', d => d.relampago],
  reforco: ['📻', 'Parceiro de rádio (deu reforço)', d => d.reforco >= 1],
};
const LS = 'gp_policia';
const novo = () => ({ xp: 0, pat: 0, oc: { perseguicao: 0, investigacao: 0, blitz: 0, comunidade:0 }, presos: 0, reforco: 0, perfeitas: 0, perf: {}, medalhas: [], celas: [], farda: false, feitas: [] });
const ler=()=>{try{return normalizePolice(JSON.parse(localStorage.getItem(LS)||'null'),novo(),PATENTES.length);}catch{return normalizePolice(null,novo(),PATENTES.length);}};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rnd = (a, b) => a + Math.random() * (b - a);
const embaralha = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mmss = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

// ---------- personagens inventados ----------
const APELIDOS = ['Zé Lagartixa', 'Marquinho Sapeca', 'Tonhão do Morro', 'Dinho Furão', 'Biel Pé-de-Pano', 'Juca Tremoço', 'Nando Siri', 'Lelo Maré-Baixa', 'Rato da Orla', 'Fabinho Sereno', 'Cacá Ventania', 'Neném Chiclete', 'Tico Mergulhão', 'Beto Ressaca', 'Duda Gaivota', 'Russo da Ladeira'];
const MOTORISTAS = ['Carlos Menezes', 'Ana Ribeiro', 'Paulo Vieira', 'Júlia Barcellos', 'Marcos Lyrio', 'Patrícia Coutinho', 'Rogério Nunes', 'Fernanda Simões', 'Diego Pimentel', 'Luciana Queiroz', 'Renato Calmon', 'Sandra Loureiro', 'Igor Sarmento', 'Cristina Bravo'];
const TESTEMUNHAS = [['Dona Cida', 'vende picolé ali na esquina'], ['Seu Juca', 'pescador, tava voltando do píer'], ['Tia Nena', 'tem a barraca de acarajé'], ['Rafa', 'salva-vidas de folga'], ['Seu Brás', 'porteiro do prédio da frente'], ['Mel', 'passeava com o cachorro']];
const CAB = { preto: '#1B1B1B', castanho: '#6B4423', loiro: '#E8C35A', ruivo: '#B5651D', grisalho: '#BDBDBD' };
const CAMISA = { vermelha: '#FF3C38', azul: '#2E86C1', amarela: '#FFD166', verde: '#27AE60', preta: '#3B3A40', branca: '#FFFFFF' };
const CHAPEU = { 'boné': 'bone', 'chapéu de palha': 'palha', 'gorro': 'gorro', 'nada na cabeça': 'nenhum' };
const OCULOS = { 'óculos escuros': 'escuros', 'sem óculos': 'nenhum' };
const SKINS = ['#F5D0B5', '#E8B48F', '#D9A27A', '#C98E66', '#A56B45', '#8A5636', '#6B3F26'];
const CRIMES = ['Furto de celular', 'Roubo de bicicleta', 'Arrombamento', 'Pichação em patrimônio histórico', 'Furto de caixa registradora', 'Sumiço da bolsa de uma turista'];
const MODELOS = [['Gol', 'prata', '#AEB6BF'], ['Uno', 'vermelho', '#C0392B'], ['Onix', 'preto', '#2B2F36'], ['HB20', 'branco', '#ECEFF1'], ['Strada', 'azul', '#2E5C9A'], ['Kwid', 'laranja', '#E67E22'], ['Celta', 'verde', '#2E7D4F']];
const lookDe = (a, skin) => normalizarLook({ skin, hair: CAB[a.cab], hs: a.cab === 'grisalho' ? 'curto' : pick(Math.random, ['curto', 'moicano', 'cacheado', 'topete', 'raspado']), barba: Math.random() < .3 ? 'bigode' : 'nenhuma', shirt: CAMISA[a.camisa], estampa: 'lisa', pants: '#2C3E50', shoes: '#1B1B1B', hatT: CHAPEU[a.chapeu], hatColor: a.chapeu === 'boné' ? '#FF3C38' : '#E8C9A0', oculos: OCULOS[a.oculos], acc: 'nenhum', fantasia: 'nenhuma' });
const LETRAS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
const placaNova = (r = Math.random) => { const L = () => LETRAS[Math.floor(r() * LETRAS.length)], N = () => Math.floor(r() * 10); return `${L()}${L()}${L()}${N()}${L()}${N()}${N()}`; };
const mexePlaca = p => { const i = [2, 3, 5, 6][Math.floor(Math.random() * 4)], c = p[i]; const tr = /\d/.test(c) ? String((+c + 1 + Math.floor(Math.random() * 8)) % 10) : LETRAS[(LETRAS.indexOf(c) + 1 + Math.floor(Math.random() * 5)) % LETRAS.length]; return p.slice(0, i) + tr + p.slice(i + 1); };
const fmtPlaca = p => p.slice(0, 3) + '·' + p.slice(3);
const COMANDANTE = { nome: 'Coronel Amaral', look: normalizarLook({ skin: '#C98E66', hair: '#BDBDBD', hs: 'curto', barba: 'bigode', fantasia: 'policial' }) };

// =====================================================================
// QUARTEL POR DENTRO
// =====================================================================
const W = 176, H = 112, PAR = 22;
export function gerarQG(estado) {
  const m = [], add = (tipo, x, y, w, h, solid = true) => m.push({ tipo, x, y, w, h, solid });
  add('balcao', 8, 31, 38, 8); add('central', 56, 31, 44, 8); add('divisoria', 110, PAR, 3, 24); add('mesaCmd', 126, 33, 36, 9);
  add('bandeira', 116, 25, 6, 12); add('bandeira2', 166, 25, 6, 12);
  add('armarios', 6, 61, 40, 10); add('banco', 10, 88, 30, 4); add('vitrine', 66, 63, 40, 9); add('celas', 120, 59, 52, 32);
  add('planta', 50, 98, 6, 8); add('bebedouro', 104, 99, 5, 7); add('planta', 166, 98, 6, 8);
  const room = { qg: true, W, H, PAREDE: PAR, piso: ['#3A4660', '#34405A'], moveis: m, porta: { x: 80, y: H - 4, w: 16, h: 4 }, estado,
    pontos: { recepcao: { x: 27, y: 47 }, quadro: { x: 70, y: 47 }, turno: { x: 92, y: 47 }, gabinete: { x: 144, y: 52 }, vestiario: { x: 26, y: 80 }, mural: { x: 86, y: 80 }, cela: { x: 146, y: 101 } } };
  room.livre = (x, y) => {
    if (x < 4 || x > W - 4 || y < PAR + 4 || y > H - 1) return false;
    if (y > H - 4 && (x < room.porta.x || x > room.porta.x + room.porta.w)) return false;
    for (const f of m) if (f.solid && x > f.x - 2 && x < f.x + f.w + 2 && y > f.y + 2 && y < f.y + f.h + 3) return false;
    return true;
  };
  room.naPorta = (x, y) => y > H - 3 && x >= room.porta.x && x <= room.porta.x + room.porta.w;
  return room;
}

export function desenharQG(P, ctx, room, t) {
  const [p1, p2] = room.piso;
  // piso de granito polido com reflexo
  for (let y = PAR; y < H; y += 8) for (let x = 0; x < W; x += 8) { P(x, y, 8, 8, ((x + y) / 8) % 2 ? p1 : p2); P(x, y, 8, .4, 'rgba(255,255,255,.05)'); }
  // brasão no chão (estrela no centro do saguão)
  { const cx = 88, cy = 52; ctx.save(); ctx.globalAlpha = .55; ctx.fillStyle = '#C9A23A'; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1F3A68'; ctx.beginPath(); ctx.arc(cx, cy, 7.4, 0, Math.PI * 2); ctx.fill(); estrela(ctx, cx, cy, 5.4, '#E8C35A'); ctx.restore(); }
  // parede
  P(0, 0, W, PAR, '#1F3A68'); P(0, 0, W, 2, '#2D4F86'); P(0, 13, W, 1, '#C9A23A'); P(0, 14, W, PAR - 14, '#162B4F'); P(0, PAR - 1, W, 1, 'rgba(0,0,0,.35)'); P(0, PAR, W, 2, 'rgba(0,0,0,.18)');
  for (let x = 0; x < W; x += 22) P(x, 15, .5, PAR - 16, 'rgba(255,255,255,.06)');
  // placas
  placa(P, ctx, 8, 3, 38, 'ALISTAMENTO'); placa(P, ctx, 118, 3, 50, 'COMANDO GERAL');
  // relógio de parede
  { const cx = 50, cy = 7; ctx.fillStyle = '#F2F2F2'; ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, 7); ctx.fill(); ctx.strokeStyle = '#0B1730'; ctx.lineWidth = .4; ctx.stroke();
    const d = new Date(), h = (d.getHours() % 12 + d.getMinutes() / 60) / 12 * Math.PI * 2, mi = d.getMinutes() / 60 * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(h) * 1.8, cy - Math.cos(h) * 1.8); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(mi) * 2.6, cy - Math.cos(mi) * 2.6); ctx.stroke(); }
  // quadro de ocorrências: mapa da cidade com alfinetes
  P(54, 1, 48, 19, '#5A3A22'); P(55, 2, 46, 17, '#B7834A');
  P(57, 3, 22, 14, '#E8E0C8'); P(57, 3, 22, 14, 'rgba(0,0,0,.04)'); P(73, 3, 6, 14, '#8ECAE6'); P(70, 3, 3, 14, '#F4E3B5'); P(64, 3, 1, 14, '#9AA3AD'); P(57, 9, 13, 1, '#9AA3AD');
  const abertas = room.estado?.abertas?.() || [];
  abertas.forEach((o, i) => { const px = 59 + ((hashStr(o.id) % 10)), py = 5 + (i * 4) % 11, on = Math.sin(t * 5 + i * 2) > -.3; P(px, py, 2, 2, on ? '#E63946' : '#8E1F28'); P(px + .5, py + 2, .5, 2, '#555'); });
  for (let i = 0; i < 3; i++) { P(82 + i * 6, 4 + (i % 2) * 2, 5, 6, ['#FFF8E7', '#FFE8A3', '#DFF3FF'][i]); P(83 + i * 6, 6 + (i % 2) * 2, 3, .5, '#555'); P(83 + i * 6, 7.5 + (i % 2) * 2, 2, .5, '#555'); P(84 + i * 6, 3.6 + (i % 2) * 2, 1, 1, '#E63946'); }
  pixelText(ctx, 'OCORRENCIAS', 80, 13, '#FFF8E7');
  // brasão na parede do comando
  ctx.save(); ctx.fillStyle = '#C9A23A'; ctx.beginPath(); ctx.arc(144, 16.5, 0, 0, 1); ctx.fill(); ctx.restore();
  // divisória de vidro do gabinete
  // portas
  P(room.porta.x, H - 3, room.porta.w, 3, '#9AA3AD'); P(room.porta.x + 1, H - 2, room.porta.w - 2, 1, '#8ECAE6');
  P(room.porta.x - 3, H - 6, 2, 6, '#C9A23A'); P(room.porta.x + room.porta.w + 1, H - 6, 2, 6, '#C9A23A');
  // marcas no chão dos pontos de interação (anel pulsando)
  for (const [k, p] of Object.entries(room.pontos)) { const a = .18 + .12 * Math.sin(t * 3 + p.x); ctx.strokeStyle = k === 'gabinete' && room.estado?.promo?.() ? `rgba(255,209,102,${a * 3})` : `rgba(142,202,230,${a})`; ctx.lineWidth = .7; ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, 6, 2.6, 0, 0, 7); ctx.stroke(); }
  for (const f of [...room.moveis].sort((a, b) => a.y + a.h - (b.y + b.h))) movel(P, ctx, f, t, room);
  // luz do teto: poças de luz
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y] of [[28, 52], [78, 52], [144, 50], [86, 86], [26, 86]]) { const g = ctx.createRadialGradient(x, y, 1, x, y, 26); g.addColorStop(0, 'rgba(255,240,200,.10)'); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.fillRect(x - 26, y - 26, 52, 52); }
  ctx.restore();
}
function placa(P, ctx, x, y, w, txt) { P(x, y, w, 8, '#0B1730'); P(x, y, w, .6, '#C9A23A'); P(x, y + 7.4, w, .6, '#C9A23A'); pixelText(ctx, txt, x + Math.round((w - (txt.length * 4 - 1)) / 2), y + 2, '#FFD166'); }
function estrela(ctx, cx, cy, r, cor, pontas = 5) {
  ctx.fillStyle = cor; ctx.beginPath();
  for (let i = 0; i < pontas * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / pontas, rr = i % 2 ? r * .45 : r; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
function movel(P, ctx, f, t, room) {
  const { x, y, w, h } = f, sombra = () => P(x + 1, y + h, w, 2, 'rgba(0,0,0,.22)');
  switch (f.tipo) {
    case 'balcao': sombra(); P(x, y, w, h, '#1F3A68'); P(x, y, w, 2, '#DCE3EA'); P(x, y + 2, w, .6, '#9AA3AD'); P(x + 2, y + 4, w - 4, .6, '#C9A23A');
      P(x + 4, y - 4, 7, 5, '#1B1B1B'); P(x + 5, y - 3, 5, 3, Math.sin(t * 2) > 0 ? '#8ECAE6' : '#5DADE2'); P(x + 7, y + 1, 1, 1, '#333');
      P(x + 26, y - 1, 6, 1.5, '#FFFFFF'); P(x + 27, y - 2, 4, 1, '#F2F2F2'); estrela(ctx, x + w / 2, y + 5.5, 2, '#E8C35A'); break;
    case 'central': sombra(); P(x, y, w, h, '#2B3443'); P(x, y, w, 2, '#4A5568');
      for (let i = 0; i < 3; i++) { const mx = x + 3 + i * 13; P(mx, y - 7, 11, 7, '#111'); const fl = (Math.floor(t * 1.5 + i) % 3);
        P(mx + 1, y - 6, 9, 5, ['#1E3A2E', '#22314A', '#2F2A1E'][fl]); P(mx + 2 + ((t * 6 + i * 3) % 6), y - 4, 1, 1, '#9AE6B4'); P(mx + 1, y - 3, 9, .5, 'rgba(255,255,255,.12)'); P(mx + 5, y, 1, 1, '#333'); }
      for (let i = 0; i < 6; i++) P(x + 4 + i * 2, y + 4, 1, 1, Math.sin(t * 7 + i * 1.7) > 0 ? ['#E63946', '#27AE60', '#FFD166'][i % 3] : '#3B3A40');
      P(x + 30, y + 3, 8, 3, '#1B1B1B'); P(x + 33, y + 1, 1, 2, '#9AA3AD'); P(x + 32.5, y, 2, 1, '#333'); pixelText(ctx, '190', x + 18, y + 3, '#E63946'); break;
    case 'divisoria': P(x, y, w, h, 'rgba(142,202,230,.35)'); P(x, y, .6, h, '#9AA3AD'); P(x + w - .6, y, .6, h, '#9AA3AD'); P(x, y + h - 1, w, 1, '#9AA3AD'); P(x + .8, y + 3, .5, h - 8, 'rgba(255,255,255,.4)'); break;
    case 'mesaCmd': sombra(); P(x, y, w, h, '#5A3A22'); P(x, y, w, 2, '#7A4E2C'); P(x + 2, y + 3, w - 4, .5, '#C9A23A'); P(x + 4, y - 1, 7, 2, '#FFFFFF'); P(x + 5, y - 1.5, 5, .5, '#DDD');
      P(x + 22, y - 1, 9, 2, '#0B1730'); pixelText(ctx, 'CEL', x + 23, y + 3.2, '#FFD166'); P(x + 14, y - 1, 3, 2, '#1B1B1B'); P(x + 32, y - 4, .5, 4, '#9AA3AD'); P(x + 32.5, y - 4, 2.5, 1.6, '#2E86C1'); break;
    case 'bandeira': P(x + 1, y - 3, .8, h + 3, '#C9A23A'); P(x + 1.8, y - 3, 5, 3.6, '#27AE60'); ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.moveTo(x + 4.3, y - 2.6); ctx.lineTo(x + 6.4, y - 1.2); ctx.lineTo(x + 4.3, y + .2); ctx.lineTo(x + 2.2, y - 1.2); ctx.fill(); ctx.fillStyle = '#1F3A68'; ctx.beginPath(); ctx.arc(x + 4.3, y - 1.2, .8, 0, 7); ctx.fill(); P(x, y + h, 3, 1, '#333'); break;
    case 'bandeira2': P(x + 1, y - 3, .8, h + 3, '#C9A23A'); P(x + 1.8, y - 3, 5, 3.6, '#1F3A68'); P(x + 1.8, y - 1.6, 5, .8, '#FFFFFF'); estrela(ctx, x + 3, y - 2.2, .8, '#FFD166'); P(x, y + h, 3, 1, '#333'); break;
    case 'armarios': sombra(); for (let i = 0; i < 5; i++) { const ax = x + i * 8; P(ax, y - 10, 7.4, h + 10, '#5F7A99'); P(ax, y - 10, 7.4, 1, '#7F98B5'); for (let k = 0; k < 3; k++) P(ax + 2, y - 7 + k * 1.4, 3.4, .5, '#3D5472'); P(ax + 5.6, y - 2, .8, 2, '#C9A23A'); pixelText(ctx, String(i + 1), ax + 1, y + 3, '#DCE3EA'); }
      P(x + 16, y - 10, 7.4, h + 10, '#20334F'); P(x + 17, y - 9, 5.4, 8, '#2C5FA8'); P(x + 18.5, y - 9.6, 2.4, 1.4, '#1A2A4A'); P(x + 19, y - 6, 1, 1, '#FFD166'); break;
    case 'banco': sombra(); P(x, y, w, h - 1, '#8A5A35'); P(x, y, w, 1, '#A97142'); P(x + 1, y + h - 1, 1, 2, '#3B2A1E'); P(x + w - 2, y + h - 1, 1, 2, '#3B2A1E'); P(x + 6, y - 1, 5, 1.4, '#F2F2F2'); break;
    case 'vitrine': sombra(); P(x, y - 8, w, h + 8, '#2B3443'); P(x + 1, y - 7, w - 2, h + 4, 'rgba(142,202,230,.22)'); P(x + 1, y - 2, w - 2, .6, '#9AA3AD');
      for (let i = 0; i < 5; i++) { const tx = x + 4 + i * 7.5; P(tx + 1, y - 6, 3, 2.4, '#E8C35A'); P(tx + 2, y - 3.6, 1, 1.4, '#C9A23A'); P(tx + .6, y - 2.4, 3.8, .6, '#8A6A1A'); }
      const md = room.estado?.medalhas?.() || 0; for (let i = 0; i < 7; i++) { const on = i < md; P(x + 4 + i * 5, y + 1, 3, 3, on ? '#E8C35A' : 'rgba(255,255,255,.12)'); if (on) P(x + 4.8 + i * 5, y - .4, 1.4, 1.4, '#E63946'); }
      P(x + 1, y - 7, 1, h + 4, 'rgba(255,255,255,.35)'); pixelText(ctx, 'HONRA', x + 11, y + 5.2 - 9, '#FFD166'); break;
    case 'celas': P(x, y - 12, w, h + 12, '#8C8F97'); P(x, y - 12, w, 1, '#A7AAB2'); P(x + w / 2 - .6, y - 12, 1.2, h + 12, '#6E7178');
      for (const cx of [x, x + w / 2]) { P(cx + 3, y - 6, 12, 5, '#6B4423'); P(cx + 3, y - 6, 12, 1.6, '#DCE3EA'); P(cx + 19, y + 6, 4, 4, '#F2F2F2'); P(cx + 2, y + h - 3, w / 2 - 4, 2, 'rgba(0,0,0,.18)'); }
      pixelText(ctx, 'CARCERAGEM', x + 6, y - 11, '#0B1730'); break;
    case 'planta': P(x + 1, y + 4, 4, 4, '#B5651D'); P(x, y, 6, 4, '#2F8F3A'); P(x + 2, y - 2, 2, 2, '#3FAE4A'); break;
    case 'bebedouro': sombra(); P(x, y, w, h, '#DADADA'); P(x + 1, y - 3, w - 2, 4, '#8ECAE6'); P(x + 2, y + 2, 1, 1, '#2E86C1'); break;
  }
}
// grades da carceragem (na frente dos presos, atrás de quem passa no corredor)
function grades(P, room, t) {
  const c = room.moveis.find(f => f.tipo === 'celas'); if (!c) return;
  const y0 = c.y - 8, y1 = c.y + c.h - 1;
  for (let x = c.x + 1; x < c.x + c.w; x += 2.6) P(x, y0, .7, y1 - y0, '#2B2F36');
  P(c.x, y0, c.w, 1, '#2B2F36'); P(c.x, y0 + (y1 - y0) / 2, c.w, .7, '#2B2F36'); P(c.x, y1, c.w, 1.2, '#2B2F36');
  P(c.x + c.w / 4 - 2, y0 + 10, 4, 2, '#C9A23A'); P(c.x + c.w * .75 - 2, y0 + 10, 4, 2, '#C9A23A');
}

// =====================================================================
// PAINÉIS (por cima do jogo) — visual de jogo, não de planilha
// =====================================================================
function painel(titulo, cls = '') {
  document.querySelector('#mg .mgx')?.click();
  const el = document.createElement('div'); el.id = 'mg'; el.className = 'pol ' + cls;
  el.innerHTML = `<div class="polbox"><div class="polhead"><span class="polstar">★</span><b>${titulo}</b><button class="mgx" aria-label="Fechar">✕</button></div><div class="polbody"></div></div>`;
  document.dispatchEvent(new Event('gp:reset-controls'));document.body.appendChild(el);
  const body = el.querySelector('.polbody');
  let fechou; const fim = new Promise(r => (fechou = r));
  let closed=false;const close=v=>{if(closed)return;closed=true;removeEventListener('keydown',kd,true);el.remove();fechou(v);};
  el.querySelector('.mgx').onclick = () => close(null);
  const kd=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(null);}};
  addEventListener('keydown', kd, true);
  return { el, body, close, fim, set: html => { body.innerHTML = html; return body; }, $: s => body.querySelector(s), $$: s => [...body.querySelectorAll(s)] };
}
// canvas nítido (desenho vetorial em 320 x A, escalado pela tela)
function tela(alt = 180) {
  const cv = document.createElement('canvas'), k = Math.min(4, Math.max(2, Math.round((devicePixelRatio || 1) * 1.5)));
  cv.width = 320 * k; cv.height = alt * k; cv.className = 'polcv';
  const c = cv.getContext('2d'); c.scale(k, k); c.imageSmoothingEnabled = false;
  return { cv, c, alt, pos: e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 320, y: (e.clientY - r.top) / r.height * alt }; } };
}
const loop = (el, f) => { const t0 = gameNow(); const go = n => { if (!el.isConnected) return; f((n - t0) / 1000); gameFrame(go); }; gameFrame(go); };
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function luzes(c, x, y, t, raio = 60, forca = .35) { // giroflex iluminando a cena
  const f = Math.floor(t * 6) % 2; c.save(); c.globalCompositeOperation = 'lighter';
  for (const [dx, cor, on] of [[-1, '230,57,70', f], [1, '46,134,193', 1 - f]]) { if (!on) continue; const g = c.createRadialGradient(x + dx * 6, y, 1, x + dx * 6, y, raio); g.addColorStop(0, `rgba(${cor},${forca})`); g.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = g; c.fillRect(x - raio - 8, y - raio, raio * 2 + 16, raio * 2); }
  c.restore();
}
// ---- cenário HD da rua (céu, morro, prédios com janelas, coqueiros, calçada e asfalto). Camadas fixas ficam em cache. ----
const _cache = {}, KC = 3;
const _sem = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function _predios(alt, noite) {
  const key = 'p' + alt + noite; if (_cache[key]) return _cache[key];
  const cv = document.createElement('canvas'); cv.width = 320 * KC; cv.height = alt * KC; const c = cv.getContext('2d'); c.scale(KC, KC); const r = _sem(noite ? 9 : 4), base = alt * .62;
  // morro ao fundo
  c.fillStyle = noite ? '#18244A' : '#7FA7A0'; c.beginPath(); c.moveTo(0, base); c.quadraticCurveTo(50, base - 46, 120, base - 30); c.quadraticCurveTo(190, base - 62, 250, base - 34); c.quadraticCurveTo(290, base - 22, 320, base - 40); c.lineTo(320, base); c.fill();
  let x = -4;
  while (x < 324) {
    const w = 22 + r() * 30, h = 26 + r() * 58, y = base - h, hue = noite ? ['#26355F', '#2B3A68', '#212E55'][Math.floor(r() * 3)] : ['#E9E2D0', '#F3D9B1', '#CFE3E8', '#F2C6B4', '#DDE7C7'][Math.floor(r() * 5)];
    const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, hue); g.addColorStop(1, tom(hue, -.18)); c.fillStyle = g; c.fillRect(x, y, w, h + 2);
    c.fillStyle = noite ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.5)'; c.fillRect(x, y, w, 1.4);
    if (r() < .45) { c.fillStyle = tom(hue, -.3); c.fillRect(x + w * .55, y - 5, w * .25, 5); }
    for (let yy = y + 5; yy < base - 5; yy += 7.5) for (let xx = x + 3.5; xx < x + w - 4; xx += 6.5) {
      if (noite) { const on = r() < .38; c.fillStyle = on ? ['#FFD58A', '#FFC266', '#FFE6A8'][Math.floor(r() * 3)] : 'rgba(10,16,36,.55)'; c.fillRect(xx, yy, 3.4, 4.2); }
      else { const vg = c.createLinearGradient(0, yy, 0, yy + 4.2); vg.addColorStop(0, '#9FD3F0'); vg.addColorStop(1, '#4F86B0'); c.fillStyle = vg; c.fillRect(xx, yy, 3.4, 4.2); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(xx, yy, 1, 4.2); }
    }
    if (!noite && r() < .35) { c.fillStyle = ['#E63946', '#2EC4B6', '#FFB703'][Math.floor(r() * 3)]; c.beginPath(); c.moveTo(x + 2, base - 9); c.lineTo(x + w - 2, base - 9); c.lineTo(x + w, base - 5); c.lineTo(x, base - 5); c.fill(); } // toldo
    x += w + .5 + r() * 2;
  }
  return (_cache[key] = cv);
}
function coqueiro(c, x, base, s, t, noite) {
  c.save(); c.translate(x, base); c.scale(s, s); const sw = Math.sin(t * 1.3 + x) * .06;
  c.strokeStyle = noite ? '#2A2A3A' : '#8B6B43'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(3, -20, 1, -40); c.stroke();
  c.translate(1, -40); c.rotate(sw); c.fillStyle = noite ? '#1E3A34' : '#2F8F4E';
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .48; c.save(); c.rotate(a + Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(7, -4, 16, 3); c.quadraticCurveTo(8, 1, 0, 2); c.fill(); c.restore(); }
  c.fillStyle = noite ? '#3A2E22' : '#6B4A2B'; c.beginPath(); c.arc(-1, 1.5, 1.6, 0, 7); c.arc(1.8, 2, 1.6, 0, 7); c.fill(); c.restore();
}
function ceuRua(c, t, alt, noite = true) {
  const g = c.createLinearGradient(0, 0, 0, alt * .62); if (noite) { g.addColorStop(0, '#050A1C'); g.addColorStop(.6, '#132250'); g.addColorStop(1, '#2C2F60'); } else { g.addColorStop(0, '#2F86D6'); g.addColorStop(.6, '#86CDF2'); g.addColorStop(1, '#FFE3B3'); }
  c.fillStyle = g; c.fillRect(0, 0, 320, alt);
  const sx = 268, sy = alt * .16; c.save(); c.globalCompositeOperation = 'lighter'; const sg = c.createRadialGradient(sx, sy, 2, sx, sy, noite ? 30 : 46); sg.addColorStop(0, noite ? 'rgba(255,244,214,.4)' : 'rgba(255,236,170,.9)'); sg.addColorStop(1, 'rgba(255,236,170,0)'); c.fillStyle = sg; c.fillRect(sx - 50, sy - 50, 100, 100); c.restore();
  c.fillStyle = noite ? '#F3EBD0' : '#FFF6D5'; c.beginPath(); c.arc(sx, sy, noite ? 8 : 9, 0, 7); c.fill();
  if (noite) { for (let i = 0; i < 40; i++) { const x = (i * 71) % 320, y = (i * 37) % (alt * .45); c.globalAlpha = .4 + ((i * 13 + Math.floor(t * 2)) % 7) / 12; c.fillStyle = '#DDE6FF'; c.beginPath(); c.arc(x, y, .55, 0, 7); c.fill(); } c.globalAlpha = 1; }
  else for (const [x0, y, k] of [[30, 16, 1], [150, 10, .8], [220, 26, .6]]) { const x = (x0 + t * 5 * k) % 380 - 30; c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); c.ellipse(x, y, 18 * k, 5 * k, 0, 0, 7); c.ellipse(x + 10 * k, y - 4 * k, 11 * k, 5 * k, 0, 0, 7); c.fill(); }
  c.drawImage(_predios(alt, noite), 0, 0, 320, alt);
  for (const [x, s] of [[18, .9], [96, .75], [176, .85], [300, .8]]) coqueiro(c, x, alt * .62, s, t, noite);
}
function asfalto(c, y0, alt) {
  // calçada de pedra portuguesa + meio-fio + asfalto com faixa
  const cg = c.createLinearGradient(0, y0 - 9, 0, y0); cg.addColorStop(0, '#D8D2C4'); cg.addColorStop(1, '#BDB6A6'); c.fillStyle = cg; c.fillRect(0, y0 - 9, 320, 9);
  c.strokeStyle = 'rgba(60,60,60,.25)'; c.lineWidth = .5; c.beginPath(); for (let x = 0; x < 330; x += 10) { c.moveTo(x, y0 - 9); c.quadraticCurveTo(x + 5, y0 - 4, x, y0 - 1.5); } c.stroke();
  for (let x = 0; x < 320; x += 12) { c.fillStyle = (x / 12) % 2 ? '#F2C14E' : '#2B2B2B'; c.fillRect(x, y0 - 2, 12, 2.2); }
  const g = c.createLinearGradient(0, y0, 0, alt); g.addColorStop(0, '#30353E'); g.addColorStop(1, '#1A1D23'); c.fillStyle = g; c.fillRect(0, y0, 320, alt - y0);
  c.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < 90; i++) c.fillRect((i * 53) % 320, y0 + (i * 29) % Math.max(1, alt - y0), 1.2, .8);
  const ym = y0 + (alt - y0) * .55; c.fillStyle = '#F2EBD3'; for (let x = 6; x < 320; x += 30) { c.beginPath(); if (c.roundRect) c.roundRect(x, ym, 16, 2, 1); else c.rect(x, ym, 16, 2); c.fill(); }
  const rg = c.createLinearGradient(0, y0, 0, y0 + 10); rg.addColorStop(0, 'rgba(255,255,255,.08)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = rg; c.fillRect(0, y0, 320, 10);
}
// carro de lado, desenhado com curvas (não é pixel)
function carroLado(c, x, y, cor, { placa = '', farol = true, viatura = false, t = 0, dir = 1, motorista = null, cinto = true, roda = 0 } = {}) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 1, 58, 5, 0, 0, 7); c.fill();
  const corp = viatura ? '#F4F6F8' : cor;
  const g = c.createLinearGradient(0, -38, 0, 0); g.addColorStop(0, tom(corp, .25)); g.addColorStop(.55, corp); g.addColorStop(1, tom(corp, -.35));
  c.fillStyle = g; c.beginPath(); c.moveTo(-56, -8); c.quadraticCurveTo(-57, -22, -44, -24); c.lineTo(-26, -26); c.quadraticCurveTo(-14, -42, 6, -42); c.lineTo(22, -42); c.quadraticCurveTo(34, -40, 40, -26); c.lineTo(52, -23); c.quadraticCurveTo(58, -20, 57, -8); c.lineTo(57, -4); c.lineTo(-56, -4); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .8; c.stroke();
  // vidros
  const v = c.createLinearGradient(0, -40, 0, -26); v.addColorStop(0, '#BFE3F5'); v.addColorStop(1, '#4F7FA3');
  c.fillStyle = v; c.beginPath(); c.moveTo(-22, -26); c.quadraticCurveTo(-12, -39, 4, -39); c.lineTo(8, -39); c.lineTo(8, -26); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(11, -26); c.lineTo(11, -39); c.lineTo(21, -39); c.quadraticCurveTo(31, -37, 36, -26); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(-14, -28); c.lineTo(-6, -37); c.lineTo(-3, -37); c.lineTo(-11, -28); c.fill();
  if (motorista) { c.save(); c.beginPath(); c.rect(11, -39, 23, 13); c.clip(); retrato(c, 13, -45, 1.4, motorista, false); if (cinto) { c.strokeStyle = '#1B1B1B'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(31, -38); c.lineTo(18, -26); c.stroke(); } c.restore(); }
  // portas, maçaneta, frisos
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = .6; c.beginPath(); c.moveTo(9.5, -26); c.lineTo(9.5, -6); c.moveTo(-22, -26); c.lineTo(-22, -6); c.moveTo(37, -24); c.lineTo(37, -8); c.stroke();
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-4, -20, 5, 1.4); c.fillRect(24, -20, 5, 1.4);
  if (viatura) { c.fillStyle = '#1F3A68'; c.fillRect(-56, -16, 113, 5); c.fillStyle = '#C9A23A'; c.fillRect(-56, -11, 113, 1); c.fillStyle = '#FFFFFF'; c.font = 'bold 6px Montserrat,system-ui,sans-serif'; c.textAlign = 'center'; c.save(); c.scale(dir, 1); c.fillText('POLÍCIA', dir * 8, -12); c.restore();
    const f = Math.floor(t * 6) % 2; c.fillStyle = '#2B2F36'; c.fillRect(-6, -46, 22, 4); c.fillStyle = f ? '#FF4D5A' : '#5A1A20'; c.fillRect(-5, -45.5, 9, 3); c.fillStyle = f ? '#1B3A66' : '#3FA9FF'; c.fillRect(6, -45.5, 9, 3); luzes(c, 5, -44, t, 40, .3); }
  // faróis
  c.fillStyle = farol ? '#FFF3C4' : '#4A4A4A'; rr(c, 51, -20, 6, 4, 1.5); c.fill(); if (farol) { c.save(); c.globalCompositeOperation = 'lighter'; const fg = c.createRadialGradient(58, -18, 1, 58, -18, 20); fg.addColorStop(0, 'rgba(255,243,196,.5)'); fg.addColorStop(1, 'rgba(255,243,196,0)'); c.fillStyle = fg; c.fillRect(40, -38, 40, 40); c.restore(); }
  c.fillStyle = '#E63946'; rr(c, -56, -20, 4, 5, 1.2); c.fill();
  // placa Mercosul
  if (placa) { c.save(); c.translate(-50, -10); c.fillStyle = '#FFFFFF'; rr(c, -1, -1, 20, 8, 1); c.fill(); c.fillStyle = '#1F5FA8'; c.fillRect(-1, -1, 20, 2); c.scale(dir, 1); c.fillStyle = '#111'; c.font = 'bold 5px monospace'; c.textAlign = 'center'; c.fillText(fmtPlaca(placa).replace('·', ''), dir * 9, 6); c.restore(); }
  // rodas
  for (const rx of [-34, 34]) { c.fillStyle = '#111'; c.beginPath(); c.arc(rx, -4, 9, 0, 7); c.fill(); c.fillStyle = '#9AA3AD'; c.beginPath(); c.arc(rx, -4, 5, 0, 7); c.fill(); c.strokeStyle = '#5F6670'; c.lineWidth = 1.2;
    for (let k = 0; k < 5; k++) { const a = roda + k * 1.256; c.beginPath(); c.moveTo(rx, -4); c.lineTo(rx + Math.cos(a) * 4.6, -4 + Math.sin(a) * 4.6); c.stroke(); } }
  c.restore();
}
function tom(hex, k) { const m = /^#([0-9a-f]{6})$/i.exec(hex); if (!m) return hex; const n = parseInt(m[1], 16); const f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
// insígnia da patente (divisas, estrelas)
export function insignia(c, x, y, idx, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const g = c.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, '#2D4F86'); g.addColorStop(1, '#162B4F');
  c.fillStyle = g; c.beginPath(); c.moveTo(-11, -13); c.lineTo(11, -13); c.lineTo(11, 4); c.quadraticCurveTo(11, 12, 0, 15); c.quadraticCurveTo(-11, 12, -11, 4); c.closePath(); c.fill();
  c.strokeStyle = '#C9A23A'; c.lineWidth = 1.4; c.stroke();
  const ouro = '#E8C35A', div = (n, arcos = 0) => { c.strokeStyle = ouro; c.lineWidth = 2; c.lineCap = 'round'; for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(-7, -6 + i * 4.5); c.lineTo(0, -10 + i * 4.5); c.lineTo(7, -6 + i * 4.5); c.stroke(); }
    for (let i = 0; i < arcos; i++) { c.beginPath(); c.arc(0, 3 + i * 3.2, 6.4, .25, Math.PI - .25); c.stroke(); } };
  if (idx === 0) { c.fillStyle = ouro; c.fillRect(-6, -1, 12, 2); }
  else if (idx === 1) div(1); else if (idx === 2) div(2); else if (idx <= 5) div(3, idx - 2);
  else if (idx === 6) { c.fillStyle = ouro; c.beginPath(); c.moveTo(0, -9); c.lineTo(7, 4); c.lineTo(-7, 4); c.closePath(); c.fill(); }
  else { const n = idx <= 9 ? idx - 6 : idx - 9, r = idx <= 9 ? 3.4 : 4.6, gap = idx <= 9 ? 7 : 8;
    for (let i = 0; i < n; i++) estrela(c, (i - (n - 1) / 2) * gap, idx <= 9 ? -1 : -2, r, ouro);
    if (idx >= 10) { c.strokeStyle = '#7FB069'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 9.5, .6, Math.PI - .6); c.stroke(); } }
  c.restore();
}
const insigniaURL = (idx, px = 44) => { const cv = document.createElement('canvas'); cv.width = cv.height = px * 2; const c = cv.getContext('2d'); insignia(c, px, px + 1, idx, px / 15); return cv.toDataURL(); };
// retrato em alta (3x), com fundo moderno: holofote + sombra; lineup = régua de altura da delegacia
const retratoURL = (look, s = 6, fundo = '#1F3A68', lineup = false) => {
  const m = 3, W = 11 * s * m, H = 16 * s * m, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  c.fillStyle = fundo; c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(W / 2, H * .38, W * .05, W / 2, H * .45, W * .85); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (lineup) { c.strokeStyle = 'rgba(255,255,255,.22)'; c.fillStyle = 'rgba(255,255,255,.45)'; c.font = `700 ${Math.round(W * .07)}px Montserrat,system-ui,sans-serif`; c.textAlign = 'left';
    for (let i = 0; i < 6; i++) { const y = H * (.1 + i * .14); c.lineWidth = i % 2 ? 1 : 2; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); if (!(i % 2)) c.fillText(['1,90', '1,70', '1,50'][i / 2], W * .03, y - W * .02); } }
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(W / 2, H * .91, W * .28, H * .03, 0, 0, 7); c.fill();
  retrato(c, 0, 0, s * m, look, false); return cv.toDataURL(); };
function maquina(el, txt, vel = 22) { el.textContent = ''; let i = 0; return new Promise(r => { const go = () => { if (!el.isConnected) return r(); i += 1 + (txt.length > 140 ? 1 : 0); el.textContent = txt.slice(0, i); if (i < txt.length) setTimeout(go, 1000 / vel); else r(); }; go(); }); }

// =====================================================================
// A POLÍCIA (estado, mapa, ocorrências)
// =====================================================================
export class Policia {
  constructor(jogo) { this.j = jogo; this.d = ler(); this.ativa = null; this.sus = null; this.ofertaT = 0; this.recusas = 0; this.radioEnvio = 0; this._hudT = 0; this.convite = false;this.radioEnabled=this.d.radioEnabled!==false;this._radioSeen=new Map(); }
  salvar() { try { localStorage.setItem(LS, JSON.stringify(this.d)); } catch {} try { online.scheduleSave(); } catch {} }
  get sou() { return this.j.carreira?.atual === 'policial'; }
  get pat() { return PATENTES[Math.min(this.d.pat, PATENTES.length - 1)]; }
  get prox() { return PATENTES[this.d.pat + 1] || null; }
  falta(p = this.prox) { if (!p?.req) return null; for (const [k, v] of Object.entries(p.req)) { const tem = k in this.d.oc ? this.d.oc[k] : this.d[k] || 0; if (tem < v) return { k, v, tem, txt: p.reqTxt }; } return null; }
  promo() { const p = this.prox; return !!(this.sou && p && this.d.xp >= p.xp && !this.falta(p)); }
  tag() { return this.sou ? `${this.pat.n} PM` : null; }
  nome() { return (this.j.p?.nome || 'Policial').replace(/^@/, ''); }
  aplicarFarda() { const p = this.j.p; if (!p?.look) return; if (this.d.farda && p.look.fantasia !== 'policial') { this.d.antes = p.look.fantasia || 'nenhuma'; p.look = { ...p.look, fantasia: 'policial' }; } }

  // ---------- mapa ----------
  rua(px, py, raio = 14) { const w = this.j.w, x0 = Math.floor(px / TS), y0 = Math.floor(py / TS); let best = null, bd = 1e9;
    for (let dy = -raio; dy <= raio; dy++) for (let dx = -raio; dx <= raio; dx++) { const v = w.get(x0 + dx, y0 + dy); if (v !== T.STREET && v !== T.ROAD) continue; const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = { x: (x0 + dx) * TS + TS / 2, y: (y0 + dy) * TS + TS / 2 }; } } return best; }
  bairroEm(px, py) { const tx = px / TS, ty = py / TS; return BAIRROS.find(b => b.id !== 'outros' && b.bx0 != null && tx >= b.bx0 - 1 && tx <= b.bx1 + 1 && ty >= b.by0 - 1 && ty <= b.by1 + 1) || null; }
  abertas(){return this.quadro().filter(o=>!this.d.feitas.includes(o.id)&&o.id!==this.ativa?.id);}
  quadro() {
    const slot = Math.floor(Date.now() / 6e5); if (this._q?.slot === slot) return this._q.lista;
    const r = rng(hashStr('pol' + slot)), lista = [];
    const bs = BAIRROS.filter(b => b.lx != null && b.id !== 'outros');
    for (const tipo of ['perseguicao', 'investigacao', 'blitz','comunidade']) {
      let o = null;
      if (tipo === 'perseguicao' && bs.length) { const b = pick(r, bs), p = this.rua(b.lx * TS, b.ly * TS); const [mod, corN, cor] = pick(r, MODELOS), placa = placaNova(r);
        if (p) o = { ...p, bairro: b.nome, carro: { mod, corN, cor, placa }, txt: `Veículo roubado: ${mod} ${corN}, placa ${fmtPlaca(placa)}. Visto agora em ${b.nome}.`, prio: 'ALTA' }; }
      if (tipo === 'investigacao') { const ls = LANDMARKS.filter(l => ['radium', 'igreja', 'panela', 'camara', 'posto-saude', 'caixa'].includes(l.id)); const l = pick(r, ls), crime = pick(r, CRIMES);
        if (l) o = { x: (l.x + l.w / 2) * TS, y: (l.y + l.h) * TS + 7, lugar: l.nome, crime, txt: `${crime}. Local: ${l.nome}. A cena está isolada esperando a perícia.`, prio: 'MÉDIA' }; }
      if (tipo === 'blitz') { const w = this.j.w; for (let k = 0; k < 30 && !o; k++) { const y = 30 + Math.floor(r() * 180); for (let x = 0; x < MAP_W; x++) if (w.get(x, y) === T.ROAD && w.get(x, y - 1) === T.ROAD && w.get(x, y + 1) === T.ROAD) { const b = this.bairroEm(x * TS, y * TS);
        o = { x: x * TS + TS / 2, y: y * TS + TS / 2, txt: `Blitz na Rodovia do Sol${b ? ', altura de ' + b.nome : ''}. Fiscalize 10 veículos.`, bairro: b?.nome, prio: 'ROTINA' }; break; } } }
      if(tipo==='comunidade'){const l=pick(r,LANDMARKS.filter(l=>['radium','camara','igreja','panela','posto-saude'].includes(l.id)));if(l)o={x:(l.x+l.w/2)*TS,y:(l.y+l.h)*TS+7,lugar:l.nome,txt:'Moradores precisam recuperar seus objetos perdidos em '+l.nome+'. Compare as fichas e devolva os pertences.',prio:'ROTINA'};}
      if (o) lista.push({ id: tipo + slot, tipo, ...o });
    }
    this._q = { slot, lista }; return lista;
  }
  aceitar(o) {
    const j=this.j;if(!this.sou||!j.on||!o||this.d.feitas.includes(o.id)||this.ativa?.fase==='abordagem'||this.ativa?.fase==='cena')return false;if(this.ativa?.id===o.id)return false;let pos={x:o.x,y:o.y};if(['investigacao','blitz','comunidade'].includes(o.tipo)&&!j.livre(pos.x,pos.y,'pe')){outer:for(let r=2;r<=24;r+=2)for(let i=0;i<16;i++){const a=i*Math.PI/8,x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r;if(j.livre(x,y,'pe')){pos={x,y};break outer;}}}
    if(['investigacao','blitz','comunidade'].includes(o.tipo)&&!j.livre(pos.x,pos.y,'pe')){j.ui.toast('Local temporariamente indisponível. Escolha outra ocorrência.');return false;}this.cancelarPerseguicao();this.ativa = { ...o,...pos, fase: 'ir', t0: this.j.t || 0 }; this.j.stopRoute();this.j.ui.limparChegada?.(); this.j.som('missao'); this.recusas = 0;
    this.j.ui.banner(`${EMOJI_OC[o.tipo]} ${NOME_OC[o.tipo]}`, o.tipo === 'perseguicao' ? 'Siga a seta vermelha. De viatura!' : 'Siga a seta vermelha até o local');
    if (o.tipo === 'perseguicao' && this.j.p?.modo !== 'carro') setTimeout(() => this.j.ui.toast('🚓 Pegue a viatura no pátio do QG: ela é bem mais rápida que carro comum.'), 2200);
    this.hud();return true;
  }
  alvo() { const A = this.ativa; if (!this.sou||!A || this.j.dentro || this.j.ilha || !this.j.on) return null; if (A.fase === 'perseguicao' && this.sus) return { x: this.sus.x, y: this.sus.y, missao: true, pol: true }; if (A.fase === 'ir') return { x: A.x, y: A.y, missao: true, pol: true }; return null; }
  viaturaLivre() { const p = this.j.p; return !(p?.modo === 'carro' && p.veic?.proprio === 'viatura'); }

  pertoCena(p) { const A = this.ativa; if (this.sou&&!this.j.dentro&&!this.j.ilha&&!this.j.corrida&&p.modo!=='jet'&&A?.fase === 'ir' && ['investigacao','blitz','comunidade'].includes(A.tipo) && dist(A, p) <= 18) return { tipo: 'pol:cena', ocorrenciaId:A.id, label: A.tipo==='comunidade'?'🤝 Atender moradores':A.tipo==='blitz'?'🚧 Montar a blitz aqui':'🔎 Entrar na cena do crime' }; return null; }
  perto(p) {
    if (!QG_PORTA || this.j.ilha) return null;
    const A = this.ativa;
    if (p.modo === 'pe' && this.viaturaLivre() && dist(QG_VIATURA, p) < 13) return { tipo: 'pol:viatura', label: this.sou ? '🚓 Entrar na viatura' : '🚓 Viatura da polícia (só policiais)' };
    if (p.modo === 'pe' && dist(QG_PORTA, p) < 12) return { tipo: 'pol:entrar', label: this.promo() ? '🎖️ Entrar no QG · sua promoção te espera!' : '🚓 Entrar no QG da Polícia' };
    return null;
  }
  pertoDentro(D){return [...this.acoesDentro(D)][0]||null;}
  *acoesDentro(D) {
    const q = D.p, pt = D.room.pontos, j = this.j;
    if (dist(pt.recepcao, q) < 12) yield this.sou ? { tipo: 'pol:ficha', label: '🪪 Recepção: minha ficha funcional' } : { tipo: 'pol:alistar', label: '📝 Alistar-se na Polícia' };
    if (dist(pt.quadro, q) < 10) yield { tipo: 'pol:quadro', label: this.sou ? `📋 Quadro de ocorrências (${this.abertas().length} abertas)` : '📋 Quadro de ocorrências' };
    if (dist(pt.turno, q) < 10) { if (this.sou) yield { tipo: 'turno', label: `👮 Turno de patrulha · ${Math.min(j.carreira.turnosHoje() + 1, 4)}/4` }; else if (j.quests.turnosPedidos().has('policial')) yield { tipo: 'turno', como: 'policial', label: '👮 Fazer o turno de Policial (quest)' }; else yield { tipo: 'pol:alistar', label: '👮 Central 190 (só policiais)' }; }
    if (dist(pt.gabinete, q) < 12) yield { tipo: 'pol:gabinete', label: this.promo() ? '🎖️ Gabinete: sua PROMOÇÃO está pronta!' : '🎖️ Falar com o Comandante' };
    if (dist(pt.vestiario, q) < 11) yield { tipo: 'pol:farda', label: j.p.look?.fantasia === 'policial' ? '👕 Vestiário: tirar a farda' : '👕 Vestiário: vestir a farda' };
    if (dist(pt.mural, q) < 11) yield { tipo: 'pol:mural', label: '🏅 Mural de Honra' };
    if (dist(pt.cela, q) < 12) yield { tipo: 'pol:cela', label: `🔒 Carceragem (${this.d.celas.length} presos seus)` };
    for (const n of D.npcs) if (dist({x:n.x??n.base.x,y:n.y??n.base.y},q)<10) yield {tipo:'npc',m:n.m,label:'💬 Falar com @'+n.m.u};
    yield { tipo: 'sairCasa', label: '🚪 Sair do QG' };
  }
  async agir(a) {
    const j = this.j, k = a.tipo.slice(4);
    if (k === 'entrar') return this.entrarQG();
    if (k === 'viatura') { if (!this.sou) { j.ui.toast('🚓 Só policiais dirigem a viatura. Aliste-se na recepção do QG!'); return; }
      Object.assign(j.p, { modo: 'carro', veic: { cor: '#F4F6F8', proprio: 'viatura' }, ang: 0, vx: 0, vy: 0, x: QG_VIATURA.x, y: QG_VIATURA.y }); j.som('motor'); j.ui.zoom(-1); this.sirene(true); setTimeout(() => { if (this.ativa?.fase !== 'perseguicao') this.sirene(false); }, 1400);
      j.ui.toast(this.ativa ? '🚓 Viatura na rua! Siga a seta vermelha.' : '🚓 Viatura na rua! A Central vai te chamar pelo rádio.'); j.evento('viatura'); return; }
    if (k === 'cena') {if(!this.pertoCena(j.p)||a.ocorrenciaId!==this.ativa?.id)return j.ui.toast('📻 Aproxime-se da ocorrência indicada pela seta vermelha.');return this.ativa.tipo==='comunidade'?this.comunidade():this.ativa.tipo==='blitz'?this.blitz():this.investigacao();}
    if (k === 'alistar') return this.alistamento();
    if (k === 'ficha') return this.ficha();
    if(k==='quadro')return this.painelQuadro();
    if (k === 'gabinete') return this.gabinete();
    if (k === 'farda') { const p = j.p; if (p.look.fantasia === 'policial') { p.look = { ...p.look, fantasia: this.d.antes && this.d.antes !== 'policial' ? this.d.antes : 'nenhuma' }; this.d.farda = false; j.ui.toast('👕 Farda guardada no armário 3.'); }
      else { this.d.antes = p.look.fantasia || 'nenhuma'; p.look = { ...p.look, fantasia: 'policial' }; this.d.farda = true; j.som('oi'); j.ui.toast(this.sou ? '👮 Farda vestida. Bom serviço!' : '👮 Ficou bem! (pra servir de verdade, aliste-se na recepção)'); }
      this.salvar(); return; }
    if (k === 'mural') return this.mural();
    if (k === 'cela') return this.carceragem();
  }
  entrarQG() {
    const j = this.j, room = gerarQG({ abertas: () => this.sou ? this.abertas() : [], medalhas: () => this.d.medalhas.length, promo: () => this.promo() });
    const ms = j.city.moradores.filter(m => m.s === 'ativo' && m !== j.morador), dia = new Date().toDateString();
    const pols = ms.filter(m => m.p === 'policial').sort((a, b) => hashStr(a.u + dia) - hashStr(b.u + dia)).slice(0, 4);
    const pos = [[27, 29, 'Na recepção', true], [78, 29, 'Operando o rádio 190', true], [44, 82, 'Se fardando no vestiário', false], [104, 84, 'De plantão no saguão', false]];
    const npcs = pols.map((m, i) => ({ m, papel: pos[i][2], base: { x: pos[i][0], y: pos[i][1] }, sentado: pos[i][3], ph: i * 2 }));
    room.ents = (P, ctx, t, boneco) => {
      const out = [{ y: 31, f: () => boneco(P, 144, 32, COMANDANTE.look, t, {}) }];
      const presos = this.d.celas.slice(-4);
      presos.forEach((pr, i) => { const x = 128 + (i % 2) * 26 + Math.floor(i / 2) * 9, y = 80 + Math.floor(i / 2) * 5; out.push({ y, f: () => boneco(P, x + Math.sin(t * .4 + i) * 2, y, pr.look, t, { walk: false }) }); });
      out.push({ y: 92, f: () => grades(P, room, t) });
      return out;
    };
    room.tags = [{ txt: `★ ${COMANDANTE.nome} · Comandante`, x: 144, y: 14, cor: '#FFD166' }];
    j.dentro = { qg: true, room, dono: { u: 'qg', n: 'QG' }, minha: false, desde: j.t || 0, p: { x: room.porta.x + room.porta.w / 2, y: H - 12, moving: false }, npcs, fora: { x: j.p.x, y: j.p.y } };
    j.alvo = null; j.keys.clear(); j.joy = { x: 0, y: 0 }; j.som('porta'); j.evento('visita:qg-policia');
    j.ui.entrouQG?.(j.dentro, this);
  }

  // ---------- loop do mapa ----------
  update(dt, t) {
    const j=this.j,p=j.p;if(!p)return;if(!this.sou&&this.ativa)this.cancelarPerseguicao();
    if (!this._farda) { this._farda = true; this.aplicarFarda(); }
    const A = this.ativa;
    if (A?.fase === 'ir' && A.tipo === 'perseguicao' && dist(A, p) < 80) { if (p.modo === 'carro') this.iniciarPerseguicao(t); else if (!A.avisou) { A.avisou = true; j.ui.toast('🚓 Você precisa de um carro pra perseguir! A viatura fica no pátio do QG.'); } }
    if (this.sou&&A?.tipo === 'reforco' && A.fase === 'ir') { if (Date.now() > A.ate) { this.ativa = null; j.ui.toast('📻 Central: reforço dispensado, a ocorrência foi encerrada.'); } else if (dist(A, p) < 40) { this.d.reforco++;const r=this.premiar('reforco',3);this.ativa=null; j.ui.banner('📻 Reforço prestado!', `+${r.xp} XP de polícia · +${r.moedas} 🪙`); } }
    if (A?.fase === 'perseguicao') this.passoPerseguicao(dt, t);
    // a Central chama quem está de serviço (sempre tem o que fazer)
    const livre = !A && !j.corrida && !document.querySelector('#mg') && !document.querySelector('#polRadio');
    if (livre && this.radioEnabled && this.sou && (j.t || 0) > 25 && (j.t || 0) - this.ofertaT > (this.recusas >= 2 ? 360 : this.recusas ? 200 : 100)) { this.ofertaT = j.t || 0; const o=nextPatrolTarget(this.abertas(),p); if (o) this.radio(`${this.pat.s} ${this.nome()}, ${o.txt}`, o); }
    if (livre && !this.sou && !this.convite && (j.t || 0) > 200) { this.convite = true; this.radio('A Polícia de Guarapari Pixel está recrutando! Aliste-se no QG (ao lado da Câmara) e suba de Recruta a Coronel.', null, true); }
    if (t - this._hudT > .2) { this._hudT = t; this.hud(); }
  }
  // cartão do rádio (não para o jogo)
  radio(texto, oc, convite = false, reforco = null) {
    document.querySelector('#polRadio')?.remove(); this.j.som('oi');
    const el = document.createElement('div'); el.id = 'polRadio';
    el.innerHTML = `<div class="prh"><span class="prled"></span>📻 ${reforco ? 'RÁDIO 190 · PEDIDO DE REFORÇO' : 'CENTRAL 190'}</div><p></p><div class="prb"><button class="ok">${convite ? '🧭 Ir ao QG' : reforco ? '🚓 Dar reforço' : '✅ Atender'}</button><button class="no">Agora não</button></div>`;
    document.body.appendChild(el); maquina(el.querySelector('p'), texto, 45);
    let closed=false;const fecha=()=>{if(closed)return false;closed=true;el.querySelectorAll('button').forEach(b=>b.disabled=true);el.classList.add('sai');setTimeout(()=>el.remove(),300);return true;};
    el.querySelector('.ok').onclick = () => { if(!fecha()||!this.j.on||(!convite&&(!this.sou||this.ativa)))return; if (convite) { this.j.alvoFixo={...QG_PORTA,label:'QG da Polícia'};this.j.rotaAte(QG_PORTA.x,QG_PORTA.y); this.j.ui.toast('🧭 Siga a seta até o QG da Polícia'); } else if (reforco) { this.j.stopRoute();this.ativa = { tipo: 'reforco', fase: 'ir', ...reforco, ate: Date.now() + 150e3, id: 'ref' + Date.now() }; this.j.ui.banner('📻 Reforço a caminho', `Chegue em ${reforco.bairro} em até 2:30`); } else if (oc) this.aceitar(oc); };
    el.querySelector('.no').onclick=()=>{if(fecha())this.recusas++;};
    setTimeout(() => el.isConnected && fecha(), 16000);
  }
  ouvirRadio(m) { // mensagem do chat de outro policial pedindo reforço
    try {
      if(!m?.texto||!/^📻 190/.test(m.texto)||online.souEu(m.de)||!this.sou||!this.radioEnabled||!this.j.on||this.ativa||Date.now()-Number(m.at||Date.now())>90e3)return;const key=radioRequestKey(m);if(!key||this._radioSeen.has(key))return;
      const b = BAIRROS.find(b => b.lx != null && m.texto.includes(b.nome)); if (!b) return;
      const p = this.rua(b.lx * TS, b.ly * TS) || { x: b.lx * TS, y: b.ly * TS };
      this._radioSeen.set(key,Date.now());while(this._radioSeen.size>100)this._radioSeen.delete(this._radioSeen.keys().next().value);this.radio(m.texto.replace(/^📻 190 · /,''),null,false,{x:p.x,y:p.y,bairro:b.nome});
    } catch {}
  }
  pedirReforco(bairro) { try { if (!online.conectadoChat() || Date.now() - this.radioEnvio < 180e3) return; this.radioEnvio = Date.now(); online.enviarChat(`📻 190 · ${this.pat.s} ${this.nome()}: perseguição em ${bairro}! Preciso de reforço!`.slice(0, 120)); } catch {} }
  hud() {
    let el = document.querySelector('#polHud'); const A = this.ativa, j = this.j;
    if (!A || j.dentro || j.ilha || !j.on || ['abordagem','cena'].includes(A.fase)) { if (el) el.remove(); return; }
    const modo = A.fase === 'perseguicao' && this.sus ? 'chase' : 'ir';
    if (!el || el.dataset.modo !== modo + A.id) {
      el?.remove(); el = document.createElement('div'); el.id = 'polHud'; el.dataset.modo = modo + A.id; document.body.appendChild(el);
      el.innerHTML = modo === 'chase' ? `<div class="ph"><b>🚨 PERSEGUIÇÃO</b><span class="pt"></span></div><div class="pbar"><i></i><em></em></div><small class="pf"></small><small class="pd"></small><button class="pcan">Encerrar perseguição</button>`
        : `<div class="ph"><b>${EMOJI_OC[A.tipo]} ${NOME_OC[A.tipo]}</b><span class="pt"></span></div><small class="pf"></small><div class="polActions55"><button class="proute">🧭 Traçar rota</button><button class="pcan">Cancelar</button></div>`;
      el.querySelector('.pcan')?.addEventListener('click',()=>{this.cancelarPerseguicao();j.ui.toast('📻 Ocorrência devolvida à Central.');});el.querySelector('.proute')?.addEventListener('click',()=>this.routeToScene());
    }
    const p = j.p, m = Math.round((this.sus ? dist(this.sus, p) : dist(A, p)) / TS * 4), q = s => el.querySelector(s);
    if (modo === 'chase') {
      const resta=(A.tuning?.limit||150)-(A.elapsed||0), cerco = Math.round(this.sus.cerco * 100), lon = this.sus.longe > .5;
      el.className = 'chase' + (lon ? ' perde' : '') + (cerco > 60 ? ' quase' : '');
      q('.pt').textContent = mmss(resta); q('.pbar i').style.width = cerco + '%'; q('.pbar em').textContent = `CERCO ${cerco}%`;
      q('.pf').textContent = lon ? `⚠️ Perdendo o suspeito! ${Math.max(0,(A.tuning?.loss||14)-this.sus.longe).toFixed(0)} s` : this.sus.fala || '';
      q('.pd').textContent = `📍 ${m} m · ${this.carro?.mod || ''} ${fmtPlaca(this.carro?.placa || '')}`;
    } else {
      el.className = 'ir'; q('.pt').textContent = `${m} m`;
      q('.pf').textContent = A.tipo === 'reforco' ? `Reforço em ${A.bairro} · ${mmss((A.ate - Date.now()) / 1000)}` : A.txt;
    }
  }

  // ---------- perseguição (no mapa, em tempo real) ----------
  ok(x, y) { const v = this.j.w.get(x, y); return v === T.STREET || v === T.ROAD; }
  iniciarPerseguicao(t) {
    const j = this.j, p = j.p, A = this.ativa, cx0 = Math.floor(p.x / TS), cy0 = Math.floor(p.y / TS); let best = null, bs = -1;
    for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) { const x = cx0 + dx, y = cy0 + dy; if (!this.ok(x, y)) continue; const d = Math.hypot(dx, dy); if (d < 4 || d > 8) continue; const fr = (dx * Math.cos(p.ang || 0) + dy * Math.sin(p.ang || 0)) / d; const sc = fr + Math.random() * .3; if (sc > bs) { bs = sc; best = { x, y }; } }
    if(!best){if(!A.spawnWarn){A.spawnWarn=true;j.ui.toast('📻 Vá até uma rua próxima para iniciar a perseguição.');}return;}
    j.stopRoute();this.carro=A.carro;A.fase='perseguicao';A.t1=t;A.elapsed=0;A.tuning=pursuitTuning(this.carMax(),j.driveStyle);
    this.sus = { cx: best.x, cy: best.y, x: best.x * TS + TS / 2, y: best.y * TS + TS / 2, dx: 0, dy: 0, nx: best.x, ny: best.y, v: 60, ang: 0, cerco: 0, longe: 0, falaT: t, fala: '📻 Central: suspeito avistado! Encoste nele pra fechar o cerco.', bat: 0 };
    this.escolher(); this.sirene(true); j.som('buzina'); j.ui.banner('🚨 PERSEGUIÇÃO!', `${A.carro.mod} ${A.carro.corN} · ${fmtPlaca(A.carro.placa)}`); j.ui.shake?.();
    this.pedirReforco(A.bairro || this.bairroEm(p.x, p.y)?.nome || 'Guarapari');
  }
  escolher() {
    const s = this.sus, p = this.j.p; let best = null, bs = -1e9;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (dx === -s.dx && dy === -s.dy && (s.dx || s.dy)) continue;
      const x = s.cx + dx, y = s.cy + dy; if (!this.ok(x, y) || !this.ok(x + dx, y + dy)) continue;
      const reto = dx === s.dx && dy === s.dy, d1 = Math.hypot((x + 3 * dx) * TS - p.x, (y + 3 * dy) * TS - p.y), d0 = Math.hypot(s.x - p.x, s.y - p.y);
      const sc = (reto ? 1.8 : 0) + Math.random() * 1.5 + (d1 - d0) / 16;
      if (sc > bs) { bs = sc; best = [dx, dy]; }
    }
    if (!best) { const rx = -s.dx, ry = -s.dy; best = this.ok(s.cx + rx, s.cy + ry) ? [rx, ry] : [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => this.ok(s.cx + a, s.cy + b)) || [0, 0]; }
    if ((best[0] !== s.dx || best[1] !== s.dy) && (s.dx || s.dy)) s.v *= .72; // freia na curva
    s.dx = best[0]; s.dy = best[1]; s.nx = s.cx + s.dx; s.ny = s.cy + s.dy;
  }
  carMax(){return perfilCarro(this.j.p?.veic?.proprio).max;}
  routeToScene(){const j=this.j,A=this.ativa;if(!A||A.fase!=='ir'||!this.sou||j.dentro||j.ilha||j.corrida)return false;const ok=j.rotaAte(A.x,A.y);if(ok){j.alvoFixo={x:A.x,y:A.y,label:NOME_OC[A.tipo],pol:true};j.ui.toast('🧭 Rota até a ocorrência.');}else j.ui.toast('Aproxime-se pelo joystick ou use o ônibus.');return ok;}
  passoPerseguicao(dt,t){
    const j=this.j,s=this.sus,p=j.p,A=this.ativa;if(!s||!A)return;A.elapsed=(A.elapsed||0)+dt;const tuning=A.tuning||pursuitTuning(this.carMax(),j.driveStyle);
    if (!s.parado) {
      const via=j.w.get(s.cx,s.cy)===T.ROAD,vmax=pursuitTuning(this.carMax(),j.driveStyle,via).speed*(1-.35*s.cerco);
      s.v += (vmax - s.v) * (1 - Math.exp(-2.2 * dt));
      let passo = s.v * dt;
      for (let k = 0; k < 4 && passo > 0; k++) {
        const tx = s.nx * TS + TS / 2, ty = s.ny * TS + TS / 2, rx = tx - s.x, ry = ty - s.y, d = Math.hypot(rx, ry);
        if (d <= passo) { s.x = tx; s.y = ty; s.cx = s.nx; s.cy = s.ny; passo -= d; this.escolher(); if (!s.dx && !s.dy) break; }
        else { s.x += rx / d * passo; s.y += ry / d * passo; passo = 0; }
      }
      if (s.dx || s.dy) { const alvo = Math.atan2(s.dy, s.dx); let da = alvo - s.ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; s.ang += da * Math.min(1, dt * 12); }
    }
    const d = dist(s, p), sp = Math.hypot(p.vx, p.vy);
    s.cerco=updateCapture(s.cerco,d,dt,p.modo==='carro',tuning.radius);
    if(d<tuning.radius&&p.modo==='carro'&&t-s.bat>2){s.bat=t;s.fala='📻 Mantenha a distância e acompanhe o veículo para completar o cerco.';}
    if (d > 220) s.longe += dt; else s.longe = Math.max(0, s.longe - dt * 2);
    if (t - s.falaT > 7) { s.falaT = t; const b = this.bairroEm(s.x, s.y)?.nome || 'a Rodovia do Sol', sent = Math.abs(s.dy) > Math.abs(s.dx) ? (s.dy > 0 ? 'sentido sul' : 'sentido norte') : (s.dx > 0 ? 'sentido praia' : 'sentido rodovia');
      s.fala = pick(Math.random, [`📻 Central: suspeito passando por ${b}, ${sent}.`, `📻 Câmera da prefeitura viu o ${this.carro.mod} em ${b}!`, `📻 Atenção, ${this.pat.s} ${this.nome()}: ele tá ${sent}, cuidado com pedestre!`, `📻 Testemunha diz que ele furou o sinal em ${b}.`]); }
    if (s.cerco >= 1 && !s.parado) { s.parado = true; s.v = 0; A.fase = 'abordagem'; this.sirene(false); j.keys.clear(); p.vx *= .2; p.vy *= .2; j.som('missao'); j.ui.banner('🛑 ENCOSTOU!', 'Hora da abordagem'); j.stopRoute();document.dispatchEvent(new Event('gp:reset-controls'));setTimeout(()=>{if(this.ativa===A&&j.on&&this.sou&&!document.querySelector('#mg'))this.abordagem(A.elapsed);else if(this.ativa===A) this.cancelarPerseguicao();},350); return; }
    if (s.longe>tuning.loss||A.elapsed>tuning.limit)this.falhou(s.longe>tuning.loss? 'O suspeito sumiu no meio do trânsito…' : 'Acabou o tempo: o suspeito escapou pela rodovia.');
  }
  falhou(msg) { this.sirene(false); const A = this.ativa; this.sus = null; this.ativa = null; this.hud(); if (A) { this.d.feitas.push(A.id); this.d.feitas=this.d.feitas.slice(-100); this.salvar(); } this.j.som('erro'); this.j.ui.banner('😤 Ele fugiu!', msg); setTimeout(() => this.j.ui.toast('📻 Central: tem mais ocorrência no quadro do QG. Bora de novo!'), 2600); }
  cancelarPerseguicao(){const active=this.ativa;this.sirene(false);this.sus=null;this.ativa=null;document.querySelector('#polRadio')?.remove();if(active&&this.j.alvoFixo?.pol)this.j.stopRoute();this.hud();}
  sirene(on) {
    const j = this.j;
    if (on && !this._sir && !j.mudo) { try { const a = j.audio ||= new (window.AudioContext || window.webkitAudioContext)(); const o = a.createOscillator(), l = a.createOscillator(), lg = a.createGain(), g = a.createGain(), f = a.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = 760; l.type = 'triangle'; l.frequency.value = .6; lg.gain.value = 240; l.connect(lg).connect(o.frequency); f.type = 'lowpass'; f.frequency.value = 1600; g.gain.value = .0001; g.gain.exponentialRampToValueAtTime(.016, a.currentTime + .3);
      o.connect(f).connect(g).connect(a.destination); o.start(); l.start(); this._sir = { a, o, l, g }; } catch {} }
    if (!on && this._sir) { const { a, o, l, g } = this._sir; this._sir = null; try { g.gain.setTargetAtTime(.0001, a.currentTime, .12); o.stop(a.currentTime + .5); l.stop(a.currentTime + .5); } catch {} }
  }
  draw(P, t, view) {
    const j = this.j, ctx = P.ctx;
    if (QG_VIATURA && this.viaturaLivre()) { desenharCarro(P, QG_VIATURA.x, QG_VIATURA.y, Math.PI / 2, '#F4F6F8', t); this.giroflex(P, QG_VIATURA.x, QG_VIATURA.y, Math.PI / 2, t, false); }
    const A = this.ativa;
    if (A?.fase === 'ir' && ctx) { const r = 7 + Math.sin(t * 4) * 2; ctx.save(); ctx.strokeStyle = Math.floor(t * 4) % 2 ? 'rgba(230,57,70,.85)' : 'rgba(46,134,193,.85)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(A.x, A.y, r, r * .55, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    const s = this.sus;
    if (s) { desenharCarro(P, s.x, s.y, s.ang, this.carro?.cor || '#AEB6BF', t, '#6B3F26', !s.parado);
      if (ctx && !s.parado && s.v > 60) { ctx.fillStyle = 'rgba(200,200,200,.35)'; for (let i = 1; i <= 3; i++) { const k = ((t * 8 + i) % 3) + i * 2; ctx.fillRect(s.x - Math.cos(s.ang) * (6 + k) - .7, s.y - Math.sin(s.ang) * (6 + k) - .7 + 1, 1.4, 1.4); } }
      if (ctx) { ctx.save(); ctx.fillStyle = '#E63946'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(s.parado ? '✋' : '❗', s.x, s.y - 10 - Math.abs(Math.sin(t * 6)) * 2); ctx.restore(); } }
  }
  giroflex(P, x, y, ang, t, ligado = true) {
    const ctx = P.ctx, horiz = Math.abs(Math.cos(ang)) >= Math.abs(Math.sin(ang)), f = ligado ? Math.floor(t * 7) % 2 : 2;
    const bx = horiz ? x - 2 : x - 2, by = horiz ? y - 5 : y - .5;
    P(bx - .3, by - .3, 4.6, 1.6, '#2B2F36'); P(bx, by, 2, 1, f === 0 ? '#FF4D5A' : '#7A1E26'); P(bx + 2, by, 2, 1, f === 1 ? '#4DB2FF' : '#1B3A66');
    if (ligado && ctx) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const cor = f ? '46,134,193' : '230,57,70', g = ctx.createRadialGradient(x, by, .5, x, by, 22); g.addColorStop(0, `rgba(${cor},.45)`); g.addColorStop(1, `rgba(${cor},0)`); ctx.fillStyle = g; ctx.fillRect(x - 22, by - 22, 44, 44); ctx.restore(); }
  }

  // ---------- recompensa, medalhas e promoção ----------
  premiar(tipo, estrelas, extra = {}) {
    const j=this.j,A=this.ativa;if(!this.sou||!j.on||!A||A.tipo!==tipo||A.paid||this.d.feitas.includes(A.id))return {xp:0,moedas:0,novas:[]};A.paid=true;
    const base = { perseguicao: [55, 95], investigacao: [50, 85], blitz: [40, 70], reforco: [25, 35], comunidade:[30,45] }[tipo], mult = [.25, .6, .85, 1.15][estrelas] ?? .6;
    const ev = multEvento('policia'), xp = Math.round(base[0] * mult * (1 + .04 * this.d.pat) * ev), moedas = Math.round(base[1] * mult * (1 + .06 * this.d.pat) * ev);
    this.d.xp+=xp;if(tipo in this.d.oc&&estrelas>0)this.d.oc[tipo]++; if (estrelas >= 3) { this.d.perfeitas++; this.d.perf[tipo] = (this.d.perf[tipo] || 0) + 1; }
    if (extra.preso) { this.d.presos++; this.d.celas.push({ nome: extra.preso.nome, crime: extra.preso.crime, look: extra.preso.look, em: Date.now() }); this.d.celas = this.d.celas.slice(-12); }
    if(A.id){this.d.feitas.push(A.id);this.d.feitas=this.d.feitas.slice(-100);}this.d.historico=[{id:A.id,tipo,estrelas,at:Date.now(),xp,moedas},...(this.d.historico||[])].slice(0,25);
    j.prog?.ganhar(Math.round(xp * .6), moedas, `${EMOJI_OC[tipo]} ${NOME_OC[tipo]}${ev > 1 ? ' · 🚨 Operação Verão 2x' : ''}`);
    try { j.carreira.d.xp.policial = (j.carreira.d.xp.policial || 0) + Math.round(xp * .5); j.carreira.salvar(); } catch {}
    j.evento('policia'); j.evento('policia:' + tipo);
    const novas = Object.entries(MEDALHAS).filter(([k, [, , ok]]) => !this.d.medalhas.includes(k) && ok(this.d)).map(([k]) => k);
    this.d.medalhas.push(...novas); this.salvar();
    novas.forEach((k, i) => setTimeout(() => { j.som('missao'); j.ui.banner(`${MEDALHAS[k][0]} Medalha!`, MEDALHAS[k][1]); }, 2800 + i * 2600));
    if (this.promo()) setTimeout(() => { j.ui.toast(`🎖️ Promoção a ${this.prox.n} liberada! Vá ao Gabinete do Comandante no QG.`); }, 3200 + novas.length * 2600);
    return { xp, moedas, novas };
  }
  resultado(pn, { titulo, sub, estrelas, r, linhas = [] }) {
    pn.set(`<div class="polres ${estrelas ? 'ok' : 'ruim'}"><div class="carimbo">${titulo}</div><div class="estrelas">${[0, 1, 2].map(i => `<i class="${i < estrelas ? 'on' : ''}">★</i>`).join('')}</div>
      <p class="sub">${sub}</p>${linhas.map(l => `<p class="lin">${l}</p>`).join('')}
      ${r ? `<div class="ganhos"><span>+${r.xp} XP de polícia</span><span>+${r.moedas} 🪙</span></div>` : ''}
      <div class="polxp">${this.barraXP()}</div><button class="polbtn" id="pFim">Continuar</button></div>`);
    pn.$('#pFim').onclick = () => pn.close(true);
  }
  barraXP() { const a = this.pat, p = this.prox; if (!p) return `<b>${a.n}</b> · topo da carreira`; const pc=Math.max(0,Math.min(100,Math.round((this.d.xp-a.xp)/(p.xp-a.xp)*100))), f = this.falta(p);
    return `<div class="xpl"><span>${a.n}</span><span>${p.n}</span></div><div class="xpt"><i style="width:${pc}%"></i></div><small>${this.d.xp >= p.xp ? (f ? `Falta: ${f.txt} (${f.tem}/${f.v})` : '🎖️ Promoção pronta! Vá ao Gabinete do Comandante') : `${p.xp - this.d.xp} XP pra ${p.n}`}</small>`; }

  // ---------- abordagem (fim da perseguição) ----------
  async abordagem(tempo) {
    const j=this.j,A=this.ativa;if(!A||A.fase!=='abordagem'||!this.sou||!j.on)return;const pn=painel('ABORDAGEM','abord'),sc=tela(170);const valid=()=>pn.el.isConnected&&this.ativa===A&&this.sou&&j.on&&!A.paid;
    const sus = { nome: pick(Math.random, APELIDOS), crime: 'Roubo de veículo', look: lookDe({ cab: pick(Math.random, Object.keys(CAB)), camisa: pick(Math.random, Object.keys(CAMISA)), chapeu: pick(Math.random, Object.keys(CHAPEU)), oculos: pick(Math.random, Object.keys(OCULOS)) }, pick(Math.random, SKINS)) };
    const PASSOS = [['🗣️', '"Polícia! Desliga o carro e mostra as mãos!"'], ['✋', 'Mandar descer e pôr as mãos na cabeça'], ['🔍', 'Busca pessoal (revista)'], ['🔗', 'Algemar e informar os direitos']];
    pn.set(''); pn.body.appendChild(sc.cv);
    const box = document.createElement('div'); box.className = 'polsteps'; pn.body.appendChild(box);
    const PRAZO = 10000; let k = 0, erros = 0, fugiu = false, cena = 0, maos = 0, prazo = Infinity;
    loop(pn.el, t => { const c = sc.c; ceuRua(c, t, 170); asfalto(c, 128, 170); luzes(c, 70, 100, t, 110, .22);
      carroLado(c, 80, 150, '#F4F6F8', { viatura: true, t, dir: 1 }); carroLado(c, 228, 150, this.carro?.cor || '#AEB6BF', { placa: this.carro?.placa || '', t, dir: 1, motorista: k < 2 ? sus.look : null, cinto: false });
      if (k >= 2) { c.save(); retrato(c, 168, 82 - (maos ? 3 : 0), 3.6, sus.look, false); if (k >= 2) { c.fillStyle = '#F5D0B5'; } c.restore(); }
      retrato(c, 112, 86, 3.6, j.p.look, false);
      if (k >= 4) { c.fillStyle = '#C9CED6'; c.beginPath(); c.arc(188, 128, 3, 0, 7); c.arc(196, 128, 3, 0, 7); c.lineWidth = 1.4; c.strokeStyle = '#C9CED6'; c.stroke(); }
      if (fugiu) { c.fillStyle = 'rgba(230,57,70,.18)'; c.fillRect(0, 0, 320, 170); }
      c.fillStyle = 'rgba(11,23,48,.75)'; c.fillRect(0, 0, 320, 16); c.fillStyle = '#FFD166'; c.font = 'bold 8px Montserrat,system-ui,sans-serif'; c.textAlign = 'left'; c.fillText(`Suspeito: ${sus.nome}`, 6, 11); c.textAlign = 'right'; c.fillText(`Procedimento ${Math.min(k + 1, 4)}/4`, 314, 11);
      if (!fugiu && k < 4 && prazo < Infinity) { const r = Math.max(0, (prazo - gameNow()) / PRAZO); c.fillStyle = 'rgba(11,23,48,.55)'; rr(c, 6, 19, 308, 4, 2); c.fill(); c.fillStyle = r < .35 ? '#FF5A5F' : '#FFD166'; rr(c, 6, 19, Math.max(4, 308 * r), 4, 2); c.fill();
        if (r <= 0) { prazo = Infinity; fuga('⏱️ Demorou demais! Ele tentou correr!'); } }
    });
    let ordem = embaralha(PASSOS.map((p, i) => i));
    const desenhar = msg => { ordem = embaralha(PASSOS.map((p, i) => i)); prazo = gameNow() + PRAZO; box.innerHTML = `<p class="polmsg">${msg}</p>${ordem.map(i => `<button class="polstep ${i < k ? 'feito' : ''}" data-i="${i}" ${i < k ? 'disabled' : ''}><span>${PASSOS[i][0]}</span>${PASSOS[i][1]}</button>`).join('')}`;
      box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => escolher(+b.dataset.i)); };
    const t0 = gameNow();
    const escolher = async i => {
      if(fugiu||!valid())return;
      if (i === k) { k++; j.som('oi'); if (k === 2) maos = 1; if (k >= 4) { prazo = Infinity; return fim(); } desenhar(['', '✅ Ele desligou o carro. E agora?', '✅ Mãos na cabeça. Próximo passo?', '✅ Revistado: nada de arma. Falta…'][k]); return; }
      fuga('⚠️ Procedimento errado! Ele tentou correr!');
    };
    const fuga = async aviso => {
      if (fugiu) return; erros++; j.som('erro'); fugiu = true; vib(120); prazo = Infinity;
      box.innerHTML = `<p class="polmsg alerta">${aviso}<br><b>TOQUE RÁPIDO pra segurar!</b></p><button class="polbtn grande" id="pSeg">✊ SEGURA!</button><div class="xpt"><i id="pSegB" style="width:0%"></i></div>`;
      let n = 0; const ate = gameNow() + 2600;
      await new Promise(res => { const b = pn.$('#pSeg'); b.onpointerdown = e => { e.preventDefault(); n++; pn.$('#pSegB').style.width = Math.min(100, n / 7 * 100) + '%'; vib(15); if (n >= 7) res(); }; const chk = () => { if (!pn.el.isConnected) return res(); if (gameNow() > ate) res(); else setTimeout(chk, 80); }; chk(); });
      if(!valid())return;fugiu=false;
      if(n<7){j.som('erro');const r=this.premiar('perseguicao',0);this.sus=null;this.ativa=null;this.hud();
        return this.resultado(pn, { titulo: 'FUGIU A PÉ', sub: `${sus.nome} escapou pelo meio das casas. Siga o procedimento na próxima!`, estrelas: 0, r, linhas: ['Ordem certa: comando verbal → mãos na cabeça → revista → algemas.'] }); }
      desenhar('😮‍💨 Segurou! Agora, com calma: qual o próximo passo?');
    };
    const fim=()=>{if(!valid())return;
      const seg=(gameNow()-t0)/1000,est=erros?1:tempo<85?3:2;
      if (tempo < 40) this.d.relampago = true;
      this.sus = null; const r = this.premiar('perseguicao', est, { preso: sus }); this.ativa = null; this.hud();
      j.som('missao'); this.resultado(pn, { titulo: 'PRESO!', sub: `${sus.nome} vai pra carceragem do QG. O ${this.carro?.mod || 'carro'} volta pro dono.`, estrelas: est, r, linhas: [`⏱️ Perseguição: ${mmss(tempo)} · abordagem em ${seg.toFixed(0)} s${erros ? ' · 1 erro de procedimento' : ' · procedimento perfeito'}`] });
    };
    desenhar('O suspeito parou. Faça a abordagem na ordem certa <b>(10 s por etapa!)</b>:');
    const v = await pn.fim; if (v === null && this.ativa===A) { this.sus = null; this.ativa = null; this.hud(); }
  }

  // ---------- investigação ----------
  async investigacao() {
    const j=this.j,A=this.ativa;if(!A||A.fase!=='ir'||!this.sou)return;A.fase='cena';j.stopRoute();this.hud();
    const ks = { cab: Object.keys(CAB), camisa: Object.keys(CAMISA), chapeu: Object.keys(CHAPEU), oculos: Object.keys(OCULOS) };
    const culp = Object.fromEntries(Object.entries(ks).map(([k, v]) => [k, pick(Math.random, v)]));
    const igual = (a, b) => Object.keys(ks).every(k => a[k] === b[k]), sus = [culp];
    const difs = embaralha(Object.keys(ks)); for (const k0 of difs.slice(0, 3)) for (let tent = 0; tent < 40; tent++) { const s = { ...culp }; for (const k of [k0]) s[k] = pick(Math.random, ks[k].filter(x => x !== culp[k])); if (!sus.some(o => igual(o, s))) { sus.push(s); break; } }
    const nomes = embaralha(APELIDOS), pessoas = embaralha(sus.map((a, i) => ({ a, nome: nomes[i], culpado: i === 0, look: lookDe(a, pick(Math.random, SKINS)) })));
    const [t1, t2] = embaralha(TESTEMUNHAS);
    const pistas = [
      { id: 'cab', x: 112, y: 76, ic: '🧪', txt: `Fio de cabelo ${culp.cab} preso no vidro quebrado` },
      { id: 'camisa', x: 238, y: 122, ic: '🧵', txt: `Pedaço de tecido de camisa ${culp.camisa} no portão` },
      { id: 'chapeu', x: 284, y: 38, ic: '📹', txt: `Câmera: a pessoa estava ${chapeuTxt(culp.chapeu)}` },
    ];
    const FALSAS = [[150, 152, 'Tampinha de refrigerante… nada a ver'], [40, 96, 'Reflexo do sol no azulejo'], [196, 120, 'Moeda de 5 centavos'], [262, 100, 'Prego enferrujado, tá aí faz anos'], [90, 124, 'Bituca de cigarro velha']];
    for (const [x, y, txt] of embaralha(FALSAS).slice(0, 3)) pistas.push({ id: 'f' + x, x, y, falsa: true, txt });
    const reais = () => pistas.filter(p => !p.falsa && achadas.has(p.id)).length; let multa = 0;
    const pn = painel(`🔎 ${esc(A.crime || 'Investigação')}`, 'inv'), sc = tela(170), achadas = new Set(), t0 = gameNow();
    let fase = 'pericia', interrog = 0, flash = null;
    pn.set(`<p class="polmsg" id="pMsg">Perícia: toque nos pontos suspeitos da cena (procure os brilhos).</p>`); pn.body.prepend(sc.cv);const hint=document.createElement('button');hint.className='polbtn sec';hint.textContent='🔦 Realçar pontos de interesse';hint.onclick=()=>{if(fase!=='pericia')return;multa+=4;const next=pistas.find(p=>!p.falsa&&!achadas.has(p.id));if(next)flash={x:next.x,y:next.y,t:0};pn.$('#pMsg').textContent=next?'Procure o círculo destacado na cena.':'Todas as pistas encontradas.';};pn.body.appendChild(hint);
    const cad = document.createElement('div'); cad.className = 'cadpistas'; pn.body.appendChild(cad);
    const atualizaCad = () => { cad.innerHTML = `<b>📒 Caderno de pistas</b>${pistas.filter(p => !p.falsa && achadas.has(p.id)).map(p => `<span>${p.ic} ${esc(p.txt)}</span>`).join('')}${fase !== 'pericia' ? `<span>🗣️ ${esc(t1[0])}: estava ${esc(oculosTxt(culp.oculos))}</span>` : ''}` + (reais() < 3 ? `<i>${3 - reais()} pista(s) escondida(s)… cuidado: tem brilho que não é pista (+8 s)</i>` : ''); };
    atualizaCad();
    loop(pn.el, t => { const c = sc.c; if (fase !== 'pericia') return; cenaCrime(c, t, A.lugar || 'Guarapari', pistas, achadas);
      if (flash && t - flash.t < .5) { c.strokeStyle = `rgba(255,209,102,${1 - (t - flash.t) * 2})`; c.lineWidth = 2; c.beginPath(); c.arc(flash.x, flash.y, 6 + (t - flash.t) * 40, 0, 7); c.stroke(); } flash && (flash.t ||= t); });
    sc.cv.onpointerdown = e => { if (fase !== 'pericia') return; const q = sc.pos(e); const p=nearestTarget(pistas,q,24,p=>!achadas.has(p.id));
      if (!p) { j.som('erro'); pn.$('#pMsg').textContent = 'Nada aqui… procure os brilhos na cena.'; return; }
      achadas.add(p.id); flash = { x: p.x, y: p.y };
      if (p.falsa) { multa += 8; j.som('erro'); vib(120); pn.$('#pMsg').textContent = `✘ ${p.txt}. Perdeu tempo: +8 s`; return; }
      j.som('concha'); vib(30); pn.$('#pMsg').textContent = `${p.ic} Pista coletada! ${reais()}/3`; atualizaCad();
      if(reais()===3){fase='transicao';setTimeout(()=>{if(pn.el.isConnected&&this.ativa===A)testemunhas();},450);} };
    const testemunhas = async () => {
      fase='testemunha';atualizaCad();sc.cv.remove();hint.remove();
      const lado = document.createElement('div'); lado.className = 'testemunha';
      lado.innerHTML = `<img src="${retratoURL(normalizarLook({ skin: pick(Math.random, SKINS), hair: '#3B2A1E', hs: 'coque', shirt: '#F7B2AD' }), 5, '#2D4F86')}" alt=""><div><b>${esc(t1[0])}</b><small>${esc(t1[1])}</small><p></p></div>`;
      pn.$('#pMsg').textContent = 'Testemunha no local:'; pn.$('#pMsg').after(lado);
      await maquina(lado.querySelector('p'), `"Moço, eu vi! Saiu correndo pro lado da praia. Tava ${oculosTxt(culp.oculos)}… e foi rápido demais, quase derrubou meu carrinho!"`, 40);
      if(!pn.el.isConnected||this.ativa!==A)return;const b=document.createElement('button');b.className='polbtn';b.textContent='🧑‍🤝‍🧑 Chamar os suspeitos pro reconhecimento'; lado.after(b); b.onclick = () => { lado.remove(); b.remove(); reconhecimento(); };
    };
    const FALA_C = ['"Eu?! Tava em casa vendo novela, juro… que câmera?"', '"Nunca nem passei por lá. Quer dizer, passei, mas foi rapidinho."', '"Pode revistar, não achou nada né? Então…"'];
    const FALA_I = ['"Tava na igreja, o pessoal todo me viu lá."', '"Tava pescando no píer, o pessoal me viu lá."', '"Tava no trabalho, tem até ponto batido!"', '"Fiquei na fila do ônibus mais de meia hora."'];
    const reconhecimento = () => {
      fase = 'reconhecimento'; atualizaCad();
      pn.$('#pMsg').innerHTML = 'Reconhecimento: compare com as pistas e <b>aponte o culpado</b>. Interrogar ajuda, mas gasta tempo.';
      const g = document.createElement('div'); g.className = 'lineup';
      g.innerHTML = pessoas.map((s, i) => `<div class="susp" data-i="${i}"><img src="${retratoURL(s.look, 6, '#47546E', true)}" alt=""><b>${esc(s.nome)}</b><small class="evidence56">${esc('Cabelo '+s.a.cab+' · camisa '+s.a.camisa+' · '+chapeuTxt(s.a.chapeu)+' · '+oculosTxt(s.a.oculos))}</small><small class="fala"></small><div class="sb"><button data-q="${i}">💬 Interrogar</button><button class="acusa" data-a="${i}">👉 É ele</button></div></div>`).join('');
      pn.$('#pMsg').after(g);
      g.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const s = pessoas[+b.dataset.q]; interrog++; b.disabled = true; j.som('oi'); maquina(b.closest('.susp').querySelector('.fala'), pick(Math.random, s.culpado ? FALA_C : FALA_I), 40); });
      g.querySelectorAll('[data-a]').forEach(b => b.onclick = () => acusar(pessoas[+b.dataset.a]));
    };
    const acusar=s=>{if(!pn.el.isConnected||this.ativa!==A||A.paid||!this.sou||!j.on)return;
      const seg=(gameNow()-t0)/1000+multa;
      if(evidenceMatches(s.a,culp)) { const est = interrog <= 1 && seg < 100 ? 3 : 2; const r = this.premiar('investigacao', est, { preso: { nome: s.nome, crime: A.crime, look: s.look } }); this.ativa = null; this.hud(); j.som('missao');
        this.resultado(pn, { titulo: 'CASO RESOLVIDO', sub: `${s.nome} confessou: "${pick(Math.random, ['Foi mal, foi mal… eu devolvo tudo!', 'Como vocês descobriram?!', 'Eu sabia que aquela câmera ia me entregar…'])}"`, estrelas: est, r, linhas: [`⏱️ ${mmss(seg)} · ${interrog} interrogatório(s)`] }); }
      else { const real = pessoas.find(p => p.culpado); const r = this.premiar('investigacao', 0); this.ativa = null; this.hud(); j.som('erro');
        this.resultado(pn, { titulo: 'PRESO ERRADO', sub: `${s.nome} era inocente e a Corregedoria mandou soltar. O culpado era ${real.nome}.`, estrelas: 0, r, linhas: ['Dica: todas as pistas do caderno têm que bater com a pessoa.'] }); }
    };
    await pn.fim;if(this.ativa===A){A.fase='ir';this.hud();}
  }

  // ---------- blitz ----------
  async blitz() {
    const j=this.j,A=this.ativa;if(!A||A.fase!=='ir'||!this.sou)return;A.fase='cena';j.stopRoute();this.hud();
    const N=10,LIM=18,procurado=placaNova(),hoje=Date.now(),ano=new Date().getFullYear(),carros=[],used=new Set([procurado]);
    const iProc = 2 + Math.floor(Math.random() * 5);
    for (let i = 0; i < N; i++) {
      const [mod, corN, cor] = pick(Math.random, MODELOS), placa=i===iProc?procurado:uniquePlate(used,placaNova), nome = pick(Math.random, MOTORISTAS);
      const c = { mod, cor, placa, nome, look: lookDe({ cab: pick(Math.random, Object.keys(CAB)), camisa: pick(Math.random, Object.keys(CAMISA)), chapeu: pick(Math.random, ['nada na cabeça', 'nada na cabeça', 'boné']), oculos: 'sem óculos' }, pick(Math.random, SKINS)),
        validade: hoje + rnd(40, 1500) * 864e5, docPlaca: placa, lic: ano, cinto: true, farol: true, erro: null, corN, docCor: corN };
      if (i === iProc) c.erro = 'procurado';
      else if (Math.random() < .55) { c.erro = pick(Math.random, ['cnh', 'placa', 'lic', 'cinto', 'farol', 'cor']);
        if (c.erro === 'cor') c.docCor = pick(Math.random, MODELOS.map(m => m[1]).filter(x => x !== corN));
        if (c.erro === 'cnh') c.validade = hoje - rnd(20, 500) * 864e5; if (c.erro === 'placa') c.docPlaca = mexePlaca(placa); if (c.erro === 'lic') c.lic = ano - 1 - Math.floor(Math.random() * 2); if (c.erro === 'cinto') c.cinto = false; if (c.erro === 'farol') c.farol = false; }
      carros.push(c);
    }
    const MOTIVO = { cnh: 'CNH vencida', placa: 'placa não bate com o documento', lic: 'licenciamento atrasado', cinto: 'motorista sem cinto', farol: 'farol queimado', cor: 'cor do carro não bate com o documento', procurado: 'PLACA PROCURADA' };
    const pn = painel('🚧 BLITZ · RODOVIA DO SOL', 'blitz'), sc = tela(150);
    pn.set(`<div class="hot">🚨 PROCURADO: <b>${fmtPlaca(procurado)}</b> <small>(se aparecer, DETENHA)</small></div>`); pn.body.appendChild(sc.cv);
    const docs = document.createElement('div'); docs.className = 'docs'; pn.body.appendChild(docs);const facts=document.createElement('div');facts.className='inspection56';pn.body.appendChild(facts);
    const acoes = document.createElement('div'); acoes.className = 'acoes'; acoes.innerHTML = `<button data-d="ok">✅ Liberar</button><button data-d="multa">📝 Multar</button><button data-d="deter" class="det">🚨 Deter</button>`; pn.body.appendChild(acoes);
    let i = 0, acertos = 0, anim = { x: -80, alvo: 150, sai: 0 }, tCar = gameNow(), ocupado = false, log = [], fb = null;
    const dt = ms => new Date(ms).toLocaleDateString('pt-BR');
    const mostra = () => { const c = carros[i]; tCar=gameNow()+750;anim={x:-80,alvo:150,sai:0};ocupado=false;acoes.querySelectorAll('button').forEach(b=>b.disabled=false);facts.textContent='Veículo '+(i+1)+'/'+N+' · placa visível: '+fmtPlaca(c.placa)+' · cor '+c.corN+' · cinto '+(c.cinto?'sim':'não')+' · farol '+(c.farol?'ok':'apagado')+' · ano virtual '+ano;
      docs.innerHTML = `<div class="doc cnh"><img src="${retratoURL(c.look, 4, '#DCE8D5')}" alt=""><div><small>CNH · CARTEIRA DE MOTORISTA</small><b>${esc(c.nome)}</b><span>Validade: <em>${dt(c.validade)}</em></span><span>Categoria: B</span></div></div>
        <div class="doc crlv"><small>CRLV · DOCUMENTO DO VEÍCULO</small><b>${esc(c.mod)}</b><span>Placa: <em>${fmtPlaca(c.docPlaca)}</em></span><span>Cor: <em>${c.docCor}</em> · Licenciado: <em>${c.lic}</em></span></div>`; };
    loop(pn.el, t => { const c = sc.c, car = carros[i]; ceuRua(c, t, 150, false); asfalto(c, 104, 150);
      for (const cx of [40, 120, 200, 280]) { c.fillStyle = '#FF8C42'; c.beginPath(); c.moveTo(cx, 146); c.lineTo(cx + 5, 130); c.lineTo(cx + 10, 146); c.fill(); c.fillStyle = '#FFFFFF'; c.fillRect(cx + 3, 137, 4, 2.4); }
      if (car) { anim.x += (anim.alvo - anim.x) * .08; if (anim.sai) anim.alvo += anim.sai * 4; carroLado(c, anim.x, 138, car.cor, { placa: car.placa, farol: car.farol, t, motorista: car.look, cinto: car.cinto, roda: -anim.x / 9 }); }
      retrato(c, 262, 58, 3.2, j.p.look, false); luzes(c, 300, 40, t, 70, .18);
      const resta = Math.max(0,Math.min(LIM,LIM-(gameNow()-tCar)/1000));
      c.fillStyle = 'rgba(11,23,48,.8)'; c.fillRect(0, 0, 320, 15); c.font = 'bold 8px Montserrat,system-ui,sans-serif'; c.fillStyle = '#FFD166'; c.textAlign = 'left'; c.fillText(`Veículo ${Math.min(i + 1, N)}/${N} · acertos ${acertos}`, 6, 10.5);
      c.textAlign = 'right'; c.fillStyle = resta < 5 ? '#FF5A5F' : '#FFFFFF'; c.fillText(`⏱ ${resta.toFixed(0)} s`, 314, 10.5);
      if (fb && gameNow() - fb.at < 1400) { c.save(); c.translate(160, 60); c.rotate(-.12); c.globalAlpha = Math.min(1, 1.6 - (gameNow() - fb.at) / 900); c.strokeStyle = fb.ok ? '#27AE60' : '#E63946'; c.lineWidth = 3; rr(c, -70, -16, 140, 30, 4); c.stroke(); c.fillStyle = fb.ok ? '#27AE60' : '#E63946'; c.font = 'bold 13px Montserrat,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(fb.txt, 0, 4); c.restore(); }
      if (!ocupado && car && resta <= 0) decidir(null);
    });
    const decidir = d => {
      if(ocupado||i>=N||!pn.el.isConnected||this.ativa!==A||A.paid||!this.sou||!j.on)return; ocupado=true;acoes.querySelectorAll('button').forEach(b=>b.disabled=true);const c=carros[i],certo=inspectionDecision(c,ano,hoje,procurado),ok=d===certo;
      if (ok) acertos++; j.som(ok ? 'concha' : 'erro'); vib(ok ? 20 : 120);
      fb = { ok, at: gameNow(), txt: ok ? (c.erro ? `✔ ${MOTIVO[c.erro].toUpperCase()}` : '✔ TUDO CERTO') : (d === null ? '✘ PASSOU DIRETO' : c.erro ? `✘ ERA: ${MOTIVO[c.erro]}` : '✘ ESTAVA REGULAR') };
      log.push(`${ok ? '✅' : '❌'} ${c.mod} ${fmtPlaca(c.placa)}${c.erro ? ' · ' + MOTIVO[c.erro] : ' · regular'}`);
      anim.sai = d === 'ok' || d === null ? 1 : 0; if (!anim.sai) anim.alvo = 150; setTimeout(()=>{if(!pn.el.isConnected||this.ativa!==A||A.paid)return;i++;if(i>=N)fim();else mostra();},950);
    };
    acoes.querySelectorAll('[data-d]').forEach(b => b.onclick = () => decidir(b.dataset.d));
    const fim = () => {if(!pn.el.isConnected||this.ativa!==A||A.paid||!j.on||!this.sou)return;const est = acertos >= 10 ? 3 : acertos >= 8 ? 2 : acertos >= 6 ? 1 : 0; if (acertos >= 10) this.d.blitz8 = true;
      const proc = carros[iProc], pegou = log[iProc]?.startsWith('✅'); const r = this.premiar('blitz', est, pegou ? { preso: { nome: proc.nome.split(' ')[0] + ' "Procurado"', crime: 'Veículo com mandado de busca', look: proc.look } } : {}); this.ativa = null; this.hud();
      j.som(est ? 'missao' : 'erro'); this.resultado(pn, { titulo: `BLITZ ${acertos}/${N}`, sub: pegou ? 'E você pegou o carro procurado! 🚨' : 'O carro procurado passou… fique de olho na placa lá em cima.', estrelas: est, r, linhas: log }); };
    mostra(); await pn.fim; if(this.ativa===A){A.fase='ir';this.hud();}
  }

  // ---------- painéis do quartel ----------
  async alistamento() {
    const j = this.j, preco = j.carreira.atual ? j.carreira.precoTroca() : 0, pn = painel('ALISTAMENTO');
    pn.set(`<div class="alist"><img class="ins" src="${insigniaURL(0)}" alt=""><h3>Polícia de Guarapari Pixel</h3>
      <p>Comece como <b>Recruta</b> e suba até <b>Coronel</b>: 13 patentes, perseguições de viatura, investigações, blitze e o rádio 190 com os outros policiais online.</p>
      <p class="jur" id="pJur"></p>${j.carreira.atual ? `<p class="hint">Você é ${esc(TRAB_NOME(j))} hoje. ${preco ? `Trocar custa ${preco} 🪙` : 'Trocar é grátis'} e seu nível na profissão antiga fica guardado.</p>` : ''}
      <button class="polbtn" id="pJura" disabled>🫡 Prestar juramento${preco ? ` · ${preco} 🪙` : ''}</button></div>`);
    await maquina(pn.$('#pJur'), '"Prometo proteger os moradores de Guarapari Pixel, das ilhas à Rodovia do Sol, com coragem, respeito e o procedimento certo."', 50);
    if (!pn.el.isConnected) return; pn.$('#pJura').disabled = false;
    pn.$('#pJura').onclick = () => {
      if (preco && j.prog.moedas < preco) return j.ui.toast(`Faltam ${preco - j.prog.moedas} 🪙 pro alistamento.`);
      if(!j.on||!j.carreira.trocar('policial'))return;
      if(preco){j.prog.moedas-=preco;j.prog.salvar();} this.d.farda = true; this.aplicarFarda(); this.salvar(); j.som('missao'); j.ui.hud?.();
      pn.close(true); j.ui.banner('👮 Bem-vindo à Polícia, Recruta!', 'Pegue sua primeira ocorrência no quadro'); this.ofertaT = (j.t || 0) - 80;
    };
    return pn.fim;
  }
  ficha() {
    const pn = painel('FICHA FUNCIONAL'), d = this.d;
    pn.set(`<div class="ficha"><img class="ret" src="${retratoURL(this.j.p.look, 7)}" alt=""><div class="fd"><img class="ins" src="${insigniaURL(d.pat)}" alt=""><h3>${esc(this.pat.n)} ${esc(this.nome())}</h3><small>Polícia de Guarapari Pixel · matrícula ${String(hashStr(this.nome()) % 90000 + 10000)}</small></div></div>
      <div class="polxp">${this.barraXP()}</div>
      <div class="stats"><span>🚨<b>${d.oc.perseguicao}</b>perseguições</span><span>🔎<b>${d.oc.investigacao}</b>investigações</span><span>🚧<b>${d.oc.blitz}</b>blitze</span><span>🔒<b>${d.presos}</b>prisões</span><span>📻<b>${d.reforco}</b>reforços</span><span>⭐<b>${d.perfeitas}</b>nota máxima</span></div>
      <h4>Medalhas</h4><div class="meds">${Object.entries(MEDALHAS).map(([k, [e, n]]) => `<span class="${d.medalhas.includes(k) ? 'on' : ''}" title="${esc(n)}">${e}<small>${esc(n)}</small></span>`).join('')}</div>
      <h4>Patentes</h4><div class="pats">${PATENTES.map((p, i) => `<span class="${i <= d.pat ? 'on' : ''} ${i === d.pat ? 'eu' : ''}"><img src="${insigniaURL(i, 18)}" alt="">${esc(p.n)}<small>${p.xp} XP${p.reqTxt ? ' · ' + esc(p.reqTxt) : ''}</small></span>`).join('')}</div>`);
    return pn.fim;
  }
  painelQuadro() {
    const j = this.j; if (!this.sou) { j.ui.toast('📋 Só policiais pegam ocorrências. Aliste-se na recepção (à esquerda)!'); return; }
    const pn=painel('QUADRO DE OCORRÊNCIAS'),ab=this.abertas().sort((a,b)=>dist(a,j.p)-dist(b,j.p)), prox = Math.ceil((6e5 - Date.now() % 6e5) / 60000);
    pn.set(`${this.ativa ? `<p class="polmsg alerta">Você já está numa ocorrência (${NOME_OC[this.ativa.tipo]}). Pegar outra cancela a atual.</p>` : ''}
      ${this.ativa?'<button class="polbtn" id="polCancel55">Cancelar ocorrência atual</button>':''}<button class="polbtn" id="polHistory55">📒 Histórico de ocorrências</button>
      ${ab.length ? ab.map(o => `<div class="oc ${o.tipo}"><span class="oe">${EMOJI_OC[o.tipo]}</span><div><b>${NOME_OC[o.tipo]} <em class="prio">${o.prio}</em></b><p>${esc(o.txt)}</p><small>📍 ${Math.round(dist(o,j.p)/TS*4)} m de você · até ${{ perseguicao:95,investigacao:85,blitz:70,comunidade:45 }[o.tipo]}🪙</small></div><button class="polbtn" data-o="${o.id}">Atender</button></div>`).join('')
        : '<p class="polmsg">Tudo resolvido por aqui! 👏</p>'}<p class="hint">Novas ocorrências chegam em ${prox} min. Fora do QG, a Central te chama pelo rádio.</p>`);
    pn.$('#polCancel55')?.addEventListener('click',()=>{this.cancelarPerseguicao();pn.close(true);this.painelQuadro();});pn.$('#polHistory55').onclick=()=>{pn.close(true);this.historyPanel();};
    pn.$('[data-o]').forEach(b=>b.onclick=()=>{const o=ab.find(x=>x.id===b.dataset.o);if(!o)return;pn.close(true);if(!this.aceitar(o))return;if(o.tipo==='perseguicao') j.ui.toast('🚓 Pegue a viatura no pátio, do lado direito do QG.'); });
    return pn.fim;
  }
  central(){const j=this.j;if(!j.on)return;const pn=painel('🚓 CENTRAL POLICIAL');const a=this.ativa;pn.set('<div class="polCentral56"><h3>'+esc(this.sou?this.pat.n+' · '+this.nome():'Polícia de Guarapari Pixel')+'</h3><p>'+esc(a?NOME_OC[a.tipo]+' · '+a.fase:'Nenhuma ocorrência em andamento')+'</p><button class="polbtn" id="polDeskQ">📋 Ocorrências abertas</button><button class="polbtn" id="polDeskH">📒 Histórico</button><button class="polbtn" id="polDeskT">🎓 Academia de treinamento</button><button class="polbtn sec" id="polDeskRadio">📻 Rádio automático: '+(this.radioEnabled?'ligado':'desligado')+'</button><button class="polbtn" id="polDeskGo">🧭 '+(a?'Ir à ocorrência':'Ir ao QG')+'</button></div>');pn.$('#polDeskQ').onclick=()=>{pn.close(true);if(this.sou)this.painelQuadro();else j.ui.toast('Aliste-se no QG primeiro.');};pn.$('#polDeskH').onclick=()=>{pn.close(true);this.historyPanel();};pn.$('#polDeskT').onclick=()=>{pn.close(true);this.academy();};pn.$('#polDeskRadio').onclick=()=>{this.radioEnabled=!this.radioEnabled;this.d.radioEnabled=this.radioEnabled;this.salvar();if(!this.radioEnabled)document.querySelector('#polRadio')?.remove();pn.close(true);this.central();};pn.$('#polDeskGo').onclick=()=>{pn.close(true);if(j.dentro||j.ilha)return j.ui.toast('Saia para a cidade primeiro.');if(a)return this.routeToScene();if(QG_PORTA&&j.rotaAte(QG_PORTA.x,QG_PORTA.y))j.alvoFixo={...QG_PORTA,label:'QG da Polícia'};else j.ui.toast('Aproxime-se do QG pelo mapa.');};return pn.fim;}
  academy(){const pn=painel('🎓 ACADEMIA POLICIAL');let i=0,score=0;const render=()=>{if(!pn.el.isConnected)return;if(i===ACADEMY.length){pn.set('<h3>Treinamento concluído: '+score+'/'+ACADEMY.length+'</h3><p>Treino gratuito, sem alterar moedas, XP ou patentes.</p><button class="polbtn" id="academyEnd">Voltar à central</button>');pn.$('#academyEnd').onclick=()=>{pn.close(true);this.central();};return;}const q=ACADEMY[i];pn.set('<p class="hint">TREINO '+(i+1)+'/'+ACADEMY.length+'</p><h3>'+esc(q.title)+'</h3><p>'+esc(q.q)+'</p>'+shuffled(q.opts.map((v,k)=>({v,k}))).map(o=>'<button class="polstep" data-ac="'+o.k+'">'+esc(o.v)+'</button>').join('')+'<div id="academyFeedback"></div>');pn.$('[data-ac]').forEach(b=>b.onclick=()=>{if(b.disabled)return;pn.$('[data-ac]').forEach(x=>x.disabled=true);const ok=+b.dataset.ac===q.correct;if(ok)score++;this.j.som(ok?'concha':'erro');pn.$('#academyFeedback').innerHTML='<p>'+esc((ok?'✅ ':'↻ ')+q.why)+'</p><button class="polbtn" id="academyNext">Continuar</button>';pn.$('#academyNext').onclick=()=>{i++;render();};});};render();return pn.fim;}
  async comunidade(){const j=this.j,A=this.ativa;if(!A||A.tipo!=="comunidade"||A.fase!=="ir"||!this.sou)return;A.fase="cena";j.stopRoute();this.hud();const pn=painel("🤝 ACHADOS E PERDIDOS"),cases=communityCases();let i=0,score=0;const render=()=>{if(!pn.el.isConnected||this.ativa!==A||A.paid||!this.sou||!j.on)return;if(i===cases.length){const estrelas=communityGrade(score,cases.length),r=this.premiar("comunidade",estrelas);this.ativa=null;this.hud();this.resultado(pn,{titulo:"ATENDIMENTO CONCLUÍDO",sub:score+" de "+cases.length+" objetos devolvidos corretamente.",estrelas,r});return;}const q=cases[i];pn.set(`<p class="hint">FICHA ${i+1}/${cases.length} · ${score} devoluções certas</p><h3>Objeto procurado</h3><div class="communityTicket56">${q.target.map(esc).join(" · ")}</div><p>Qual objeto corresponde à ficha?</p>${q.options.map((o,k)=>`<button class="polstep" data-item="${k}">📦 ${o.map(esc).join(" · ")}</button>`).join("")}<div id="communityFeedback"></div>`);pn.$('[data-item]').forEach(b=>b.onclick=()=>{if(b.disabled||this.ativa!==A)return;pn.$('[data-item]').forEach(x=>x.disabled=true);const ok=q.options[+b.dataset.item]===q.target;if(ok)score++;j.som(ok?'concha':'erro');pn.$('#communityFeedback').innerHTML='<p>'+esc(ok?'✅ Objeto devolvido!':'Objeto diferente. Compare tipo, cor e símbolo.')+'</p><button class="polbtn" id="communityNext">Continuar</button>';pn.$('#communityNext').onclick=()=>{i++;render();};});};render();await pn.fim;if(this.ativa===A){A.fase="ir";this.hud();}}
  historyPanel(){const pn=painel('📒 HISTÓRICO DE OCORRÊNCIAS');pn.set('<p class="hint">Últimas 25 ocorrências registradas nesta atualização.</p>'+((this.d.historico||[]).map(v=>'<div class="oc"><div><b>'+esc(NOME_OC[v.tipo]||v.tipo)+' · '+('★'.repeat(Math.max(0,Math.min(3,v.estrelas))))+'</b><small>'+new Date(v.at).toLocaleDateString('pt-BR')+' · +'+esc(v.moedas)+' 🪙 · +'+esc(v.xp)+' XP policial</small></div></div>').join('')||'<p>Nenhuma ocorrência registrada ainda.</p>')+'<button class="polbtn" id="polHistBack">Voltar ao quadro</button>');pn.$('#polHistBack').onclick=()=>{pn.close(true);this.painelQuadro();};return pn.fim;}
  async gabinete() {
    const j = this.j;
    if (!this.promo()) {
      const pn = painel('GABINETE DO COMANDANTE'), f = this.prox && this.falta(), fala = !this.sou ? 'Quer servir? A recepção cuida do alistamento. Aqui no gabinete eu promovo quem mostra serviço na rua.'
        : !this.prox ? `Coronel ${this.nome()}… você chegou ao topo. A cidade inteira dorme tranquila por sua causa.` : f && this.d.xp >= this.prox.xp ? `Experiência você já tem. Mas pra ${this.prox.n} eu preciso ver você ${f.txt} (${f.tem}/${f.v}).` : `${this.pat.n}, faltam ${this.prox.xp - this.d.xp} XP pra eu te promover a ${this.prox.n}. Rua, ${this.nome()}! A Central tem ocorrência te esperando.`;
      pn.set(`<div class="cmd"><img src="${retratoURL(COMANDANTE.look, 7, '#5A3A22')}" alt=""><div><b>${COMANDANTE.nome}</b><small>Comandante do QG</small><p id="pF"></p></div></div>${this.sou ? `<div class="polxp">${this.barraXP()}</div>` : ''}`);
      maquina(pn.$('#pF'), `"${fala}"`, 45); return pn.fim;
    }
    // cerimônia de promoção
    const nova = this.d.pat + 1, P = PATENTES[nova], pn = painel('CERIMÔNIA DE PROMOÇÃO', 'cerim'), sc = tela(190);
    pn.set(''); pn.body.appendChild(sc.cv); const txt = document.createElement('div'); txt.className = 'cerimtxt'; pn.body.appendChild(txt);
    let fase = 0, conf = [];
    loop(pn.el, t => { const c = sc.c; const g = c.createLinearGradient(0, 0, 0, 190); g.addColorStop(0, '#0B1730'); g.addColorStop(1, '#1F3A68'); c.fillStyle = g; c.fillRect(0, 0, 320, 190);
      for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#14264A' : '#18305A'; c.fillRect(i * 32, 0, 32, 120); }
      c.save(); c.globalCompositeOperation = 'lighter'; const sp = c.createRadialGradient(160, 110, 4, 160, 110, 110); sp.addColorStop(0, 'rgba(255,240,200,.35)'); sp.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = sp; c.beginPath(); c.moveTo(130, 0); c.lineTo(190, 0); c.lineTo(260, 190); c.lineTo(60, 190); c.fill(); c.restore();
      c.fillStyle = '#5A3A22'; c.fillRect(0, 150, 320, 40); c.fillStyle = '#7A4E2C'; c.fillRect(0, 150, 320, 3);
      for (const fx of [24, 284]) { c.fillStyle = '#C9A23A'; c.fillRect(fx, 40, 2, 110); c.fillStyle = fx < 100 ? '#27AE60' : '#1F3A68'; c.fillRect(fx + 2, 40, 26, 18); if (fx < 100) { c.fillStyle = '#FFD166'; c.beginPath(); c.moveTo(fx + 15, 42); c.lineTo(fx + 26, 49); c.lineTo(fx + 15, 56); c.lineTo(fx + 4, 49); c.fill(); c.fillStyle = '#1F3A68'; c.beginPath(); c.arc(fx + 15, 49, 3.6, 0, 7); c.fill(); } else { c.fillStyle = '#FFFFFF'; c.fillRect(fx + 2, 47, 26, 4); estrela(c, fx + 8, 44, 3, '#FFD166'); } }
      retrato(c, 60, 66, 5.4, COMANDANTE.look, false); retrato(c, 196, 62 - (fase >= 2 ? Math.abs(Math.sin(t * 3)) * 2 : 0), 5.8, j.p.look, false);
      if (fase >= 1) { const k = 1.6 + Math.sin(t * 2) * .05; c.save(); c.globalCompositeOperation = 'lighter'; const h = c.createRadialGradient(160, 52, 2, 160, 52, 40); h.addColorStop(0, 'rgba(255,209,102,.5)'); h.addColorStop(1, 'rgba(255,209,102,0)'); c.fillStyle = h; c.fillRect(110, 2, 100, 100); c.restore(); insignia(c, 160, 52, nova, k); }
      c.fillStyle = 'rgba(11,23,48,.85)'; c.fillRect(70, 160, 180, 22); c.fillStyle = '#FFD166'; c.font = 'bold 11px Montserrat,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(fase >= 1 ? P.n.toUpperCase() : 'QG DA POLÍCIA', 160, 175);
      for (const q of conf) { q.y += q.vy; q.x += q.vx; q.vy += .05; q.r += .1; c.save(); c.translate(q.x, q.y); c.rotate(q.r); c.fillStyle = q.c; c.fillRect(-2, -1, 4, 2); c.restore(); } conf = conf.filter(q => q.y < 200);
    });
    txt.innerHTML = `<div class="cmdfala"><b>${COMANDANTE.nome}</b><p id="pF"></p></div><button class="polbtn" id="pB" disabled>🫡 Bater continência</button>`;
    await maquina(pn.$('#pF'), `"Atenção, tropa! Pelo serviço prestado nas ruas de Guarapari Pixel, ${this.pat.n} ${this.nome()} está promovido a ${P.n}. Parabéns!"`, 42);
    if (!pn.el.isConnected) return; fase = 1; j.som('missao'); pn.$('#pB').disabled = false;
    pn.$('#pB').onclick=()=>{
      if(fase!==1||!j.on||!this.promo()||this.d.pat+1!==nova)return;fase=2; this.d.pat = nova; this.salvar(); for (let i = 0; i < 90; i++) conf.push({ x: 160 + rnd(-40, 40), y: 40, vx: rnd(-2.2, 2.2), vy: rnd(-3, -.5), r: rnd(0, 6), c: pick(Math.random, ['#FFD166', '#E63946', '#2E86C1', '#FFFFFF', '#27AE60']) });
      const bonus = 80 + nova * 40; j.prog?.ganhar(40 + nova * 15, bonus, `🎖️ Promovido a ${P.n}`); j.evento('promocao'); vib([40, 60, 40]);
      txt.innerHTML = `<p class="polmsg">🎖️ Agora você é <b>${esc(P.n)}</b>! +${bonus} 🪙 · seu nome no mapa já mostra a patente.</p><button class="polbtn" id="pFoto">📸 Foto da promoção pro Story</button><button class="polbtn sec" id="pOk">Continuar</button>`;
      pn.$('#pOk').onclick = () => pn.close(true); pn.$('#pFoto').onclick = () => this.foto(P, nova);
    };
    return pn.fim;
  }
  async foto(P, idx) {
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    const g = c.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#0B1730'); g.addColorStop(1, '#1F3A68'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920);
    for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.05)'; c.fillRect(i * 90, 0, 90, 1920); }
    c.save(); c.globalCompositeOperation = 'lighter'; const sp = c.createRadialGradient(540, 1000, 20, 540, 1000, 700); sp.addColorStop(0, 'rgba(255,240,200,.35)'); sp.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = sp; c.fillRect(0, 300, 1080, 1400); c.restore();
    c.textAlign = 'center'; c.fillStyle = '#FFD166'; c.font = 'bold 64px "Press Start 2P", monospace'; c.fillText('PROMOVIDO!', 540, 230);
    c.fillStyle = '#FFFFFF'; c.font = 'bold 54px "Pixelify Sans", sans-serif'; c.fillText('Polícia de Guarapari Pixel', 540, 320);
    insignia(c, 540, 520, idx, 9);
    retrato(c, 540 - 5.5 * 46, 700, 46, this.j.p.look, false);
    c.fillStyle = 'rgba(11,23,48,.9)'; c.fillRect(120, 1480, 840, 190); c.strokeStyle = '#C9A23A'; c.lineWidth = 6; c.strokeRect(120, 1480, 840, 190);
    c.fillStyle = '#FFD166'; c.font = 'bold 76px "Pixelify Sans", sans-serif'; c.fillText(P.n.toUpperCase(), 540, 1570); c.fillStyle = '#FFFFFF'; c.font = '48px "Pixelify Sans", sans-serif'; c.fillText(this.nome(), 540, 1640);
    c.fillStyle = '#8ECAE6'; c.font = 'bold 44px "Pixelify Sans", sans-serif'; c.fillText('SEGUE E MARCA @guaraparipixel', 540, 1790);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png')), file = new File([blob], 'promocao-guarapari-pixel.png', { type: 'image/png' });
    try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: `Fui promovido a ${P.n} na Polícia de Guarapari Pixel! @guaraparipixel` }); return; } } catch {}
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); this.j.ui.toast('📸 Foto salva! Poste nos Stories e marque @guaraparipixel');
  }
  mural() {
    const pn = painel('MURAL DE HONRA'), ms = this.j.city.moradores.filter(m => m.s === 'ativo' && m.p === 'policial').slice(0, 24);
    pn.set(`<p class="polmsg">O efetivo do QG: moradores de Guarapari Pixel que escolheram ser policiais.</p>
      <div class="efetivo">${ms.map(m => `<span><img src="${retratoURL(m.look || visualDoMorador(m), 3, '#2D4F86')}" alt="">@${esc(m.u)}</span>`).join('') || '<i>Ainda ninguém. Seja o primeiro!</i>'}</div>
      <h4>Suas medalhas</h4><div class="meds">${Object.entries(MEDALHAS).map(([k, [e, n]]) => `<span class="${this.d.medalhas.includes(k) ? 'on' : ''}">${e}<small>${esc(n)}</small></span>`).join('')}</div>`);
    return pn.fim;
  }
  carceragem() {
    const pn = painel('CARCERAGEM'), cs = [...this.d.celas].reverse();
    pn.set(cs.length ? `<p class="polmsg">Quem você já prendeu (personagens fictícios):</p><div class="presos">${cs.map(p => `<div><img src="${retratoURL(p.look, 4, '#6E7178')}" alt=""><b>${esc(p.nome)}</b><small>${esc(p.crime)}</small></div>`).join('')}</div>` : '<p class="polmsg">As celas estão vazias. Bora trabalhar, a Central tem ocorrência!</p>');
    return pn.fim;
  }
}
const chapeuTxt = k => k === 'nada na cabeça' ? 'sem nada na cabeça' : 'de ' + k, oculosTxt = k => k === 'sem óculos' ? 'sem óculos' : 'de ' + k;
const TRAB_NOME = j => ({ policial: 'Policial' }[j.carreira.atual] || j.carreira.cargo() || 'de outra profissão');
const vib = ms => { try { navigator.vibrate?.(ms); } catch {} };

// cena do crime (fachada, fita zebrada, cones e pistas brilhando)
const _cena = {}; // fundo da cena do crime desenhado uma vez (HD) por lugar
function fundoCrime(lugar, k) {
  const key = lugar + k; if (_cena[key]) return _cena[key];
  const cv = document.createElement('canvas'); cv.width = 320 * k; cv.height = 170 * k; const c = cv.getContext('2d'); c.scale(k, k);
  let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const lin = (y0, y1, ...st) => { const g = c.createLinearGradient(0, y0, 0, y1); st.forEach((cor, i) => g.addColorStop(i / (st.length - 1), cor)); return g; };
  c.fillStyle = lin(0, 30, '#4F95D9', '#A9D3F0'); c.fillRect(0, 0, 320, 30);
  c.fillStyle = lin(24, 132, '#8FC1D9', '#6A9DB8'); c.fillRect(0, 24, 18, 108); c.fillStyle = lin(28, 132, '#B9D98F', '#8CB566'); c.fillRect(302, 28, 18, 104); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(3, 50, 9, 14); c.fillRect(306, 56, 9, 14); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(16, 24, 3, 108); c.fillRect(301, 24, 3, 108);
  for (const x of [8, 312]) { c.strokeStyle = '#6B4A2E'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, 34); c.quadraticCurveTo(x + 2, 18, x - 1, 6); c.stroke(); c.fillStyle = '#2E8B57'; for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; c.beginPath(); c.ellipse(x - 1 + Math.cos(an) * 7, 6 + Math.sin(an) * 3, 8, 2.2, an, 0, 7); c.fill(); } }
  // fachada com reboco
  c.fillStyle = lin(18, 132, '#F3E6C6', '#E2D0A6', '#CDB98D'); c.fillRect(16, 18, 288, 114);
  for (let i = 0; i < 900; i++) { c.fillStyle = R() < .5 ? 'rgba(120,90,40,.07)' : 'rgba(255,255,255,.12)'; c.fillRect(16 + R() * 288, 18 + R() * 114, .6 + R(), .6 + R()); }
  c.fillStyle = lin(14, 22, '#FFF6E0', '#BFA97C'); c.fillRect(12, 14, 296, 7); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(16, 21, 288, 2.5);
  // letreiro
  c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 4; c.shadowOffsetY = 2; c.fillStyle = lin(25, 43, '#24497F', '#132C55'); rr(c, 56, 25, 208, 18, 4); c.fill(); c.restore();
  c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = .6; rr(c, 57, 26, 206, 16, 3.4); c.stroke();
  if (/farm/i.test(lugar)) { c.fillStyle = '#2ECC71'; c.fillRect(64, 31, 8, 3); c.fillRect(66.5, 28.5, 3, 8); }
  c.save(); c.shadowColor = 'rgba(255,209,102,.8)'; c.shadowBlur = 4; c.fillStyle = '#FFD166'; c.font = '800 8.5px Montserrat,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lugar.toUpperCase().slice(0, 34), 162, 34.5); c.restore();
  // toldo listrado com babado
  for (let i = 0; i < 10; i++) { const x = 40 + i * 24; c.fillStyle = lin(44, 56, i % 2 ? '#F05A64' : '#FFFFFF', i % 2 ? '#B92B37' : '#D9DEE6'); c.beginPath(); c.moveTo(x, 44); c.lineTo(x + 24, 44); c.lineTo(x + 22, 53); c.arc(x + 12, 53, 10, 0, Math.PI); c.lineTo(x + 2, 53); c.fill(); }
  c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(40, 63, 240, 4);
  // vitrine quebrada
  c.fillStyle = '#7E8A96'; rr(c, 57, 60, 96, 60, 2); c.fill(); c.fillStyle = '#C9D2DB'; c.fillRect(58.5, 61.5, 93, 57);
  c.fillStyle = lin(63, 117, '#2B4C66', '#5F8FB0', '#244259'); c.fillRect(61, 63, 88, 53);
  c.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 4; i++) c.fillRect(66 + i * 20, 92, 14, 24); c.fillStyle = 'rgba(230,57,70,.35)'; c.fillRect(70, 98, 8, 18); c.fillStyle = 'rgba(46,204,113,.3)'; c.fillRect(92, 102, 8, 14);
  c.save(); c.beginPath(); c.rect(61, 63, 88, 53); c.clip(); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(64, 63); c.lineTo(80, 63); c.lineTo(62, 100); c.lineTo(61, 90); c.fill(); c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(88, 63); c.lineTo(94, 63); c.lineTo(66, 116); c.lineTo(61, 116); c.fill();
  c.fillStyle = 'rgba(10,20,35,.55)'; c.beginPath(); c.moveTo(112, 76); for (const [x, y] of [[104, 66], [118, 64], [130, 74], [126, 90], [108, 92], [98, 82]]) c.lineTo(x, y); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .7; c.beginPath(); for (const [x, y] of [[100, 63], [128, 63], [149, 70], [96, 94], [138, 104], [118, 116], [61, 78], [149, 92]]) { c.moveTo(112, 76); c.lineTo(x + (R() - .5) * 3, y); } c.stroke();
  c.lineWidth = .4; c.strokeStyle = 'rgba(255,255,255,.6)'; c.beginPath(); for (let r = 7; r < 26; r += 7) { for (let i = 0; i <= 8; i++) { const an = i / 8 * Math.PI * 2, x = 112 + Math.cos(an) * r * (1 + R() * .3), y = 76 + Math.sin(an) * r * (.8 + R() * .3); i ? c.lineTo(x, y) : c.moveTo(x, y); } } c.stroke(); c.restore();
  // porta de madeira
  c.save(); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 3; c.fillStyle = '#4A3020'; c.fillRect(175, 57, 46, 75); c.restore();
  const gp = c.createLinearGradient(178, 0, 218, 0); gp.addColorStop(0, '#7A4E2C'); gp.addColorStop(.5, '#946038'); gp.addColorStop(1, '#6A4224'); c.fillStyle = gp; c.fillRect(178, 60, 40, 72);
  c.strokeStyle = 'rgba(40,20,8,.5)'; c.lineWidth = .8; for (const [x, y, w, h] of [[182, 64, 32, 26], [182, 95, 32, 32]]) { c.strokeRect(x, y, w, h); c.strokeStyle = 'rgba(255,220,170,.2)'; c.strokeRect(x + 1, y + 1, w - 2, h - 2); c.strokeStyle = 'rgba(40,20,8,.5)'; }
  c.strokeStyle = 'rgba(60,30,10,.25)'; c.lineWidth = .4; for (let i = 0; i < 14; i++) { const x = 179 + R() * 38; c.beginPath(); c.moveTo(x, 60); c.bezierCurveTo(x + 2, 80, x - 2, 110, x + 1, 132); c.stroke(); }
  // porta de aço
  c.fillStyle = '#3A3F47'; c.fillRect(228, 68, 54, 64); for (let y = 70; y < 130; y += 4) { c.fillStyle = lin(y, y + 4, '#C3CAD3', '#8B939E'); c.fillRect(230, y, 50, 3.6); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(230, y + 3.3, 50, .5); }
  c.fillStyle = lin(118, 132, 'rgba(0,0,0,0)', 'rgba(0,0,0,.35)'); c.fillRect(230, 118, 50, 14); c.fillStyle = '#B0B6BE'; rr(c, 252, 124, 8, 4, 1); c.fill();
  // câmera
  c.fillStyle = '#5E646D'; c.fillRect(296, 28, 3, 10); c.fillStyle = lin(31, 41, '#4B525C', '#1E2228'); rr(c, 278, 31, 18, 9, 2); c.fill(); c.fillStyle = '#0B0D10'; c.beginPath(); c.arc(280, 35.5, 3, 0, 7); c.fill(); c.fillStyle = 'rgba(120,180,255,.7)'; c.beginPath(); c.arc(279.3, 34.8, 1, 0, 7); c.fill();
  // calçada de pedra portuguesa (ondas)
  c.fillStyle = lin(130, 170, '#E9E4DA', '#CFC8BA'); c.fillRect(0, 130, 320, 40); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, 130, 320, 3);
  c.strokeStyle = 'rgba(55,55,58,.85)'; c.lineWidth = 1.6; for (let row = 0; row < 3; row++) { const y0 = 141 + row * 11; c.beginPath(); for (let x = 0; x <= 320; x += 4) { const y = y0 + Math.sin(x / 16 + row) * 3; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  for (let i = 0; i < 700; i++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.18)'; c.fillRect(R() * 320, 133 + R() * 37, 1, 1); }
  // cacos de vidro no chão
  for (let i = 0; i < 16; i++) { const x = 64 + R() * 84, y = 134 + R() * 10, r = 1 + R() * 2; c.fillStyle = `rgba(200,230,255,${.5 + R() * .4})`; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y + r * .6); c.lineTo(x - r * .8, y + r * .4); c.fill(); }
  // faixa zebrada
  c.save(); c.translate(0, 137); c.rotate(-.04); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-10, 3, 340, 9); c.fillStyle = lin(0, 9, '#FFE27A', '#F2B829'); c.fillRect(-10, 0, 340, 9); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-10, .6, 340, 1.4);
  c.fillStyle = '#121212'; c.font = '800 5.6px Montserrat,system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; for (let x = -6; x < 330; x += 112) c.fillText('POLÍCIA · NÃO ULTRAPASSE ·', x, 4.8); c.restore();
  for (const cx of [10, 298]) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx + 6, 167, 9, 2, 0, 0, 7); c.fill(); c.fillStyle = '#C24B12'; c.fillRect(cx - 1, 164, 14, 3);
    const gc = c.createLinearGradient(cx, 0, cx + 12, 0); gc.addColorStop(0, '#FF9B52'); gc.addColorStop(.45, '#FF7A26'); gc.addColorStop(1, '#C4500F'); c.fillStyle = gc; c.beginPath(); c.moveTo(cx + 1, 164); c.lineTo(cx + 5, 146); c.lineTo(cx + 7, 146); c.lineTo(cx + 11, 164); c.fill();
    c.fillStyle = '#F4F6F8'; c.beginPath(); c.moveTo(cx + 3.4, 155); c.lineTo(cx + 8.6, 155); c.lineTo(cx + 9.2, 158); c.lineTo(cx + 2.8, 158); c.fill(); }
  const v = c.createRadialGradient(160, 90, 80, 160, 90, 210); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,10,30,.35)'); c.fillStyle = v; c.fillRect(0, 0, 320, 170);
  return (_cena[key] = cv);
}
function cenaCrime(c, t, lugar, pistas, achadas) {
  const k = c.getTransform().a || 3; c.save(); c.imageSmoothingEnabled = true; c.drawImage(fundoCrime(lugar, k), 0, 0, 320, 170); c.restore();
  c.fillStyle = Math.sin(t * 5) > 0 ? '#FF3B47' : '#5A1015'; c.beginPath(); c.arc(292, 33.5, 1.1, 0, 7); c.fill();
  pistas.forEach((p, i) => {
    if (achadas.has(p.id) && p.falsa) { c.strokeStyle = 'rgba(80,80,80,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x - 4, p.y - 4); c.lineTo(p.x + 4, p.y + 4); c.moveTo(p.x + 4, p.y - 4); c.lineTo(p.x - 4, p.y + 4); c.stroke(); return; }
    if (achadas.has(p.id)) { c.fillStyle = '#FFD166'; c.beginPath(); c.moveTo(p.x - 5, p.y + 6); c.lineTo(p.x, p.y - 4); c.lineTo(p.x + 5, p.y + 6); c.fill(); c.fillStyle = '#111'; c.font = 'bold 7px Montserrat,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(String(pistas.filter(q => !q.falsa).indexOf(p) + 1), p.x, p.y + 5); return; }
    const a = .55 + .45 * Math.sin(t * 4 + i * 2); c.save(); c.globalCompositeOperation = 'lighter'; const gl = c.createRadialGradient(p.x, p.y, .5, p.x, p.y, 9); gl.addColorStop(0, `rgba(255,236,150,${.7 * a})`); gl.addColorStop(1, 'rgba(255,236,150,0)'); c.fillStyle = gl; c.fillRect(p.x - 9, p.y - 9, 18, 18); c.restore();
    c.save(); c.globalAlpha = a; c.fillStyle = '#FFF6C9'; c.translate(p.x, p.y); c.rotate(t * 1.5 + i); c.fillRect(-5, -.8, 10, 1.6); c.fillRect(-.8, -5, 1.6, 10); c.restore();
  });
  luzes(c, 320, 90, t, 120, .12);
}
export { carroLado, luzes, ceuRua, asfalto }; // usados nos vídeos (site/video)
