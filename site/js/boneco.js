import { desenharNaruto } from './fundador.js';
import {drawPoseArms} from './animacao54.js';
import { temPresenteKiss,visualPresente,desenharKiss } from './kiss.js';
import { drawSupportFX,drawSupportSkin,drawSupportAccessory } from './apoio-visual.js';
import { restoreCatGift } from './apoiadores.js';
// O boneco de Guarapari Pixel (7 x 13 px): o mesmo desenho no mapa, nas fichas, nos cards e no jogo.
// Visual = pele, cabelo (cor e estilo), barba, camisa e estampa, short, tênis, chapéu, óculos, acessório e fantasia/uniforme.
// O visual vira um código curto ("VISUAL GPK7Q2M9A") que o morador comenta no Instagram para todo mundo ver.
import { PROF, SETORES } from './config.js';
import { rng, pick, hashStr } from './util.js';

// v1 (códigos GP…): NÃO MEXER, senão os códigos já comentados no Instagram mudam de significado
const OPC1 = {
  skin: ['#F5D0B5', '#E8B48F', '#D9A27A', '#C98E66', '#A56B45', '#8A5636', '#6B3F26', '#4E2F1E'],
  hair: ['#1B1B1B', '#3B2A1E', '#6B4423', '#B5651D', '#E8C35A', '#F2F2F2', '#E63946', '#F7B2AD', '#2E86C1', '#8E6CCF'],
  hs: ['curto', 'longo', 'coque', 'moicano', 'careca', 'cacheado', 'blackpower', 'trancas'],
  barba: ['nenhuma', 'bigode', 'barba'],
  shirt: ['#FF3C38', '#FF8C42', '#FFD166', '#27AE60', '#2EC4B6', '#2E86C1', '#1A3A6B', '#8E6CCF', '#F7B2AD', '#FFFFFF', '#3B3A40', '#C2185B'],
  estampa: ['lisa', 'listrada', 'florida', 'regata'],
  pants: ['#2C3E50', '#1A5276', '#5D4037', '#27AE60', '#FF8C42', '#F2F2F2', '#E63946', '#8E6CCF', '#E8C9A0'],
  shoes: ['#F2F2F2', '#1B1B1B', '#E63946', '#2E86C1', '#C98E66'],
  hatT: ['nenhum', 'bone', 'palha', 'tiara', 'gorro', 'flor'],
  hatColor: ['#FFD166', '#FF3C38', '#FFFFFF', '#1B1B1B', '#2E86C1', '#27AE60', '#E8C9A0', '#F7B2AD'],
  oculos: ['nenhum', 'escuros', 'grau'],
  acc: ['nenhum', 'colar', 'mochila', 'prancha'],
  fantasia: ['nenhuma', 'batman', 'tartaruga', 'policial', 'medico', 'bombeiro', 'salvavidas', 'chef', 'obra', 'gari', 'prefeito', 'pescador', 'astronauta', 'mulhermaravilha'],
};
const ORDEM1 = ['skin', 'hair', 'hs', 'barba', 'shirt', 'estampa', 'pants', 'shoes', 'hatT', 'hatColor', 'oculos', 'acc', 'fantasia'];
// v2 (códigos GQ…): só ACRESCENTAR no fim das listas
const OPC2 = {
  skin: [...OPC1.skin, '#FFE6D0', '#3A2416'],
  hair: [...OPC1.hair, '#FF8C42', '#27AE60', '#BDBDBD', '#C2185B'],
  hs: [...OPC1.hs, 'franja', 'rabo', 'dreads', 'topete', 'raspado'],
  barba: [...OPC1.barba, 'cavanhaque'],
  rosto: ['normal', 'sardas', 'bochecha', 'protetor', 'pintura'],
  shirt: [...OPC1.shirt, '#F2C14E', '#0B6E4F', '#00B4D8', '#FF006E', '#FFB4A2'],
  estampa: [...OPC1.estampa, 'brasil', 'coracao', 'raio', 'xadrez'],
  pants: [...OPC1.pants, '#1B1B1B', '#F7B2AD', '#2EC4B6'],
  calcado: ['tenis', 'chinelo', 'descalco', 'bota'],
  shoes: OPC1.shoes,
  hatT: [...OPC1.hatT, 'cowboy', 'viseira', 'bandana', 'coroa'],
  hatColor: [...OPC1.hatColor, '#8E3B46', '#FF8C42'],
  oculos: [...OPC1.oculos, 'redondo', 'coracao', 'mergulho'],
  acc: [...OPC1.acc, 'relogio', 'brinco', 'cachecol', 'asas', 'boia'],
  segura: ['nenhum', 'bola', 'coco', 'sorvete', 'celular', 'livro', 'guitarra', 'microfone', 'camera', 'filhote', 'dinheiro', 'espeto'],
  fantasia: [...OPC1.fantasia, 'aranha', 'pirata', 'sereia', 'vampiro'],
};
// opções novas entram SÓ aqui (no fim de cada lista), pra não embaralhar os códigos GQ antigos
const NOVAS = {
  hs: ['ondulado', 'undercut', 'mariachiquinha'], barba: ['cheia', 'costeleta'], rosto: ['brilho', 'pinta'],
  shirt: ['#6D597A', '#B5E48C', '#4361EE', '#FFFFFF', '#E76F51'], estampa: ['tiedye', 'marinheiro', 'havaiana', 'oncinha', 'time'],
  pants: ['#E9C46A', '#6A4C93', '#264653'], calcado: ['sandalia', 'patins'], hatT: ['boina', 'praia', 'flores', 'fone', 'gatinho'],
  hatColor: ['#2EC4B6', '#1B1B1B', '#F7B2AD'], oculos: ['estrela', 'aviador'], acc: ['colarconchas', 'capa', 'pochete', 'violao'],
  segura: ['raquete', 'pipa', 'vara', 'buque', 'trofeu', 'picole'], fantasia: ['surfista', 'capoeira', 'rei', 'mergulhador', 'palhaco', 'robo'],
};
export const OPC = Object.fromEntries(Object.entries(OPC2).map(([k, v]) => [k, [...v, ...(NOVAS[k] || [])]]));
export const NOME_OPC = {
  hs: { curto: 'Curto', longo: 'Longo', coque: 'Coque', moicano: 'Moicano', careca: 'Careca', cacheado: 'Cacheado', blackpower: 'Black power', trancas: 'Tranças', franja: 'Franja', rabo: 'Rabo de cavalo', dreads: 'Dreads', topete: 'Topete', raspado: 'Raspado' , ondulado: 'Ondulado', undercut: 'Undercut', mariachiquinha: 'Maria-chiquinha' },
  barba: { nenhuma: 'Sem barba', bigode: 'Bigode', barba: 'Barba', cavanhaque: 'Cavanhaque', cheia: 'Barba cheia', costeleta: 'Costeleta' },
  rosto: { normal: 'Normal', sardas: 'Sardas', bochecha: 'Bochecha rosada', protetor: 'Protetor no nariz', pintura: 'Pintura', brilho: 'Glitter', pinta: 'Pintinha' },
  estampa: { lisa: 'Lisa', listrada: 'Listrada', florida: 'Florida', regata: 'Regata', brasil: 'Verde e amarela', coracao: 'Coração', raio: 'Raio', xadrez: 'Xadrez', tiedye: 'Tie-dye', marinheiro: 'Marinheiro', havaiana: 'Folhagem', oncinha: 'Oncinha', time: 'Camisa 10' },
  calcado: { tenis: 'Tênis', chinelo: 'Chinelo', descalco: 'Descalço', bota: 'Bota', sandalia: 'Sandália', patins: 'Patins' },
  hatT: { nenhum: 'Nada', bone: 'Boné', palha: 'Chapéu de palha', tiara: 'Tiara', gorro: 'Gorro', flor: 'Flor', cowboy: 'Chapéu de cowboy', viseira: 'Viseira', bandana: 'Bandana', coroa: 'Coroa', boina: 'Boina', praia: 'Chapéu de praia', flores: 'Coroa de flores', fone: 'Fone de ouvido', gatinho: 'Orelhas de gato' },
  oculos: { nenhum: 'Sem óculos', escuros: 'Escuros', grau: 'De grau', redondo: 'Redondinho', coracao: 'Coração', mergulho: 'Máscara de mergulho', estrela: 'Estrela', aviador: 'Aviador' },
  acc: { nenhum: 'Nada', colar: 'Colar', mochila: 'Mochila', prancha: 'Prancha', relogio: 'Relógio', brinco: 'Brincos', cachecol: 'Cachecol', asas: 'Asas', boia: 'Boia', colarconchas: 'Colar de conchas', capa: 'Capa de herói', pochete: 'Pochete', violao: 'Violão nas costas' },
  segura: { nenhum: 'Mãos livres', bola: 'Bola', coco: 'Coco', sorvete: 'Sorvete', celular: 'Celular', livro: 'Livro', guitarra: 'Guitarra', microfone: 'Microfone', camera: 'Câmera', filhote: 'Filhote', dinheiro: 'Dinheiro', espeto: 'Espetinho', raquete: 'Raquete de frescobol', pipa: 'Pipa', vara: 'Vara de pesca', buque: 'Buquê de flores', trofeu: 'Troféu', picole: 'Picolé' },
  fantasia: { nenhuma: 'Roupa normal', batman: 'Batman', tartaruga: 'Tartaruga ninja', policial: 'Policial', medico: 'Jaleco', bombeiro: 'Bombeiro', salvavidas: 'Salva-vidas',
    chef: 'Chef', obra: 'Obra', gari: 'Gari', prefeito: 'Terno', pescador: 'Pescador', astronauta: 'Astronauta', mulhermaravilha: 'Heroína', aranha: 'Homem-Aranha', pirata: 'Pirata', sereia: 'Sereia', vampiro: 'Vampiro', surfista: 'Roupa de surf', capoeira: 'Capoeira', rei: 'Rei/Rainha', mergulhador: 'Mergulhador', palhaco: 'Palhaço', robo: 'Robô' },
};
const ORDEM = ['skin', 'hair', 'hs', 'barba', 'rosto', 'shirt', 'estampa', 'pants', 'calcado', 'shoes', 'hatT', 'hatColor', 'oculos', 'acc', 'segura', 'fantasia'];
export const lookPadrao = () => ({ skin: OPC.skin[3], hair: OPC.hair[0], hs: 'curto', barba: 'nenhuma', rosto: 'normal', shirt: OPC.shirt[4], estampa: 'lisa', pants: OPC.pants[0], calcado: 'tenis', shoes: OPC.shoes[0], hatT: 'nenhum', hatColor: OPC.hatColor[0], oculos: 'nenhum', acc: 'nenhum', segura: 'nenhum', fantasia: 'nenhuma', ph: 0 });

// ---------- código do visual (base 36 com dígito verificador) ----------
const A36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ck36 = s => A36[[...s].reduce((a, c, i) => a + A36.indexOf(c) * (i + 1), 0) % 36];
export function codigoVisual(o) { // sempre gera a versão nova (GR + 12 + verificador), com BigInt (o número é grande)
  let n = 0n;
  for (const k of ORDEM) { const i = Math.max(0, OPC[k].indexOf(o[k])); n = n * BigInt(OPC[k].length) + BigInt(i); }
  let s = ''; do { s = A36[Number(n % 36n)] + s; n = n / 36n; } while (n > 0n);
  s = s.padStart(12, '0');
  return 'GR' + s + ck36(s);
}
export function lerCodigo(cod) {
  const t = String(cod || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  const ver = t[1], body = t.slice(2), L = ver === 'R' ? 13 : ver === 'Q' ? 11 : 9, ord = ver === 'P' ? ORDEM1 : ORDEM, op = ver === 'R' ? OPC : ver === 'Q' ? OPC2 : OPC1;
  if (!/^G[PQR]/.test(t) || body.length !== L) return null;
  const s = body.slice(0, L - 1); if (ck36(s) !== body[L - 1]) return null;
  let n = 0n; for (const c of s) { const v = A36.indexOf(c); if (v < 0) return null; n = n * 36n + BigInt(v); }
  const o = { ...lookPadrao() };
  for (const k of [...ord].reverse()) { const Lk = BigInt(op[k].length); o[k] = op[k][Number(n % Lk)]; n = n / Lk; }
  return n === 0n ? { ...o, ph: 0 } : null;
}

// ---------- individualidade: objeto na mão e acessório pelo que a pessoa escreveu ----------
const semAc = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const REGRAS = [ // [regex, objeto na mão, ajustes no visual]
  [/homem.?aranha|spider/, null, { fantasia: 'aranha' }], [/\bcabo\b/, null, { fantasia: 'policial' }], [/tequila/, 'tequila'], [/cachac|pinga|pingu|bebad|mendigo/, 'cachaca'], [/cervej/, 'cerveja'],
  [/futebol|gabigol|jogador|jogadora|estadio/, 'bola'], [/mecanic/, 'chave'], [/muay|lutador|boxe/, 'luvas'],
  [/presidente|ministro|vereador|candidat|politic/, 'microfone', { fantasia: 'prefeito' }], [/trapper|rapper|cantor|cantora|funk/, 'microfone', { acc: 'colar' }],
  [/roqueiro|musico|guitarr|banda/, 'guitarra'], [/dentista/, 'escova'], [/radiolog|cirurg|doutor|medic/, 'prancheta'],
  [/veterin|cachorro|cachoro/, 'filhote'], [/biolog/, 'lupa'], [/detetive/, 'lupa', { hatT: 'palha', hatColor: '#5D4037' }], [/barman|bartender|drink/, 'drink'],
  [/designer|artista|pintor/, 'pincel'], [/estudante|professor|fisico|matematic/, 'livro'], [/engenheiro(?! espacial)|arquitet/, 'planta', { hatT: 'capacete', hatColor: '#FFFFFF' }],
  [/banqueiro|bilionari|trilionari|milionari|ferrari|concession|gerente|empresa|dono de uma/, 'dinheiro', { oculos: 'escuros' }],
  [/sorvet|acai/, 'sorvete'], [/coco|suco|quiosque/, 'coco'], [/loja de roupa|roupa|moda|boutique/, 'bolsa'], [/milho/, 'milho'], [/feirante|agricult|fazendeir|agropecu|agricola|lavoura/, 'cesta', { hatT: 'palha', hatColor: '#E8C9A0' }],
  [/cabeleir|barbeir/, 'tesoura'], [/youtuber|blogueir|influenc|marketing|tiktok|social media/, 'celular'], [/churrasq/, 'espeto'],
  [/marinheir/, null, { hatT: 'gorro', hatColor: '#FFFFFF' }], [/piloto/, null, { hatT: 'bone', hatColor: '#1A3A6B', oculos: 'escuros' }],
  [/entregador|ifood|logistic|operador|clt|mercadinho|industrial/, 'caixa'], [/advogad|sindico|administrador/, 'pasta'],
  [/pedreiro|construt|construcao/, 'martelo'], [/salva/, 'boia'], [/guia/, 'bandeira'], [/turista/, 'camera', { hatT: 'palha', hatColor: '#E8C9A0' }],
  [/modelo/, 'bolsa', { oculos: 'escuros' }], [/chef|cozinh/, 'concha'], [/cabare/, 'leque'], [/guarda/, 'apito'], [/cavalo/, 'cenoura'],
];
export function individualidade(m) {
  const pt = semAc(m.pt || m.p);
  for (const [re, mao, ajuste] of REGRAS) if (re.test(pt)) return { mao, ajuste: ajuste ? { ...ajuste } : null };
  return { mao: null, ajuste: null };
}

// ---------- visual padrão de cada morador (pela profissão, com cabelo e pele sorteados pelo @) ----------
export function visualDoMorador(m) {
 const look=visualBaseMorador(m);
 return String(m.u).replace(/^@/,'').toLowerCase()==='lucianasandrinin'?restoreCatGift(m.u,look):look;
}
function visualBaseMorador(m) {
  if(temPresenteKiss(m.u)&&m.s!=='ilha_rasa')return visualPresente(m.u,{...lookPadrao(),ph:(hashStr(m.u)%600)/100},true);
  const ind = individualidade(m);
  if (m.v) { const o = lerCodigo(m.v); if (o) return { ...o, mao: ind.mao, ph: (hashStr(m.u) % 600) / 100 }; }
  const r = rng(hashStr(m.u)), prof = PROF[m.p] || PROF['faz-tudo'], pt = (m.pt || '').toLowerCase();
  const o = { ...lookPadrao(), skin: pick(r, OPC.skin), hair: pick(r, OPC.hair.slice(0, 6)), hs: pick(r, ['curto', 'curto', 'longo', 'coque', 'cacheado', 'careca', 'blackpower', 'trancas', 'moicano']),
    barba: r() < 0.25 ? pick(r, ['bigode', 'barba']) : 'nenhuma', shirt: SETORES[prof.setor].cor, estampa: pick(r, ['lisa', 'lisa', 'listrada', 'florida', 'regata']),
    pants: pick(r, OPC.pants.slice(0, 4)), shoes: pick(r, OPC.shoes), hatT: r() < 0.18 ? pick(r, ['bone', 'palha', 'gorro']) : 'nenhum', hatColor: pick(r, OPC.hatColor),
    oculos: r() < 0.15 ? pick(r, ['escuros', 'grau']) : 'nenhum', acc: 'nenhum', ph: r() * 6 };
  const f = /batman/.test(pt) ? 'batman' : /tartaruga/.test(pt) ? 'tartaruga' : /prefeit/.test(pt) ? 'prefeito'
    : /pol[ií]c|coronel|delegad|militar|sargento/.test(pt) || m.p === 'policial' ? 'policial' : m.p === 'medico' || m.p === 'enfermeiro' || m.p === 'dentista' ? 'medico'
    : m.p === 'bombeiro' ? 'bombeiro' : m.p === 'salva-vidas' ? 'salvavidas' : m.p === 'cozinheiro' || m.p === 'confeiteiro' ? 'chef'
    : m.p === 'pedreiro' || m.p === 'eletricista' ? 'obra' : m.p === 'gari' ? 'gari' : m.p === 'pescador' || m.p === 'marisqueiro' ? 'pescador'
    : /astronaut|espacial/.test(pt) ? 'astronauta' : 'nenhuma';
  o.fantasia = f;
  if (m.p === 'surfista') o.acc = 'prancha';
  if (m.p === 'estudante') o.acc = 'mochila';
  if (ind.ajuste) { if (ind.ajuste.fantasia && o.fantasia !== 'nenhuma') delete ind.ajuste.fantasia; Object.assign(o, ind.ajuste); }
  o.mao = ind.mao;
  if (m.s === 'ilha_rasa') { o.fantasia = 'preso'; o.mao = null; }
  return o;
}

// ---------- desenho (v2): boneco 9 x 15 "pixels finos" (cada um = meio pixel do mapa) ----------
// mesma grade de pixel do mapa em alta: proporção de jogo de verdade (casa ~2x a altura da pessoa)
export const BW = 9, BH = 15;
const hex2rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgb2hex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const tom = (h, k) => { if (!h || h[0] !== '#') return h; const c = hex2rgb(h); return rgb2hex(k > 0 ? c.map(v => v + (255 - v) * k) : c.map(v => v * (1 + k))); };
const UNIF = {
  policial: { shirt: '#2C5FA8', pants: '#1A2A4A', shoes: '#1B1B1B', hatT: 'quepe', hatC: '#1A2A4A' },
  medico: { shirt: '#F4F4F4', pants: '#8ECAE6' }, bombeiro: { shirt: '#C0392B', pants: '#C0392B', hatT: 'capacete', hatC: '#FFD166', shoes: '#1B1B1B' },
  salvavidas: { shirt: '#FF3C38', pants: '#FFD166', hatT: 'bone', hatC: '#FFD166' }, chef: { shirt: '#F4F4F4', pants: '#3B3A40', hatT: 'chef', hatC: '#FFFFFF' },
  obra: { shirt: '#FF8C42', pants: '#1A5276', hatT: 'capacete', hatC: '#FFD166', shoes: '#5D4037' }, gari: { shirt: '#FF8C42', pants: '#FF8C42', hatT: 'bone', hatC: '#FF8C42' },
  prefeito: { shirt: '#2C3E50', pants: '#2C3E50', shoes: '#1B1B1B' }, pescador: { shirt: '#FFD166', pants: '#27AE60', hatT: 'palha', hatC: '#E8C9A0' },
  preso: { shirt: '#FF8C42', pants: '#FF8C42' }, astronauta: { shirt: '#F2F2F2', pants: '#F2F2F2', shoes: '#9AA3AD' },
  batman: { shirt: '#4A4A58', pants: '#2B2B3A', shoes: '#1B1B1B' }, tartaruga: { skin: '#4C9A2A', shirt: '#4C9A2A', pants: '#4C9A2A', shoes: '#3D7F21' },
  mulhermaravilha: { shirt: '#C0392B', pants: '#1A3A6B', shoes: '#C0392B' },
  aranha: { shirt: '#D62828', pants: '#1F4E9C', shoes: '#D62828', skin: '#D62828' },
  pirata: { shirt: '#F4F4F4', pants: '#3B2A1E', shoes: '#1B1B1B', hatT: 'pirata', hatC: '#1B1B1B' },
  sereia: { shirt: '#C39BFF', pants: '#2EC4B6', shoes: '#2EC4B6' },
  vampiro: { shirt: '#1B1B1B', pants: '#1B1B1B', shoes: '#1B1B1B', skin: '#E8E0F0' },
  surfista: { shirt: '#1B1B1B', pants: '#1B1B1B' }, capoeira: { shirt: '#F4F4F4', pants: '#F4F4F4' },
  rei: { shirt: '#6A1B9A', pants: '#4A148C', shoes: '#FFD166', hatT: 'coroa' }, mergulhador: { shirt: '#1A3A6B', pants: '#1A3A6B', shoes: '#FFD166' },
  palhaco: { shirt: '#FF006E', pants: '#FFD166', shoes: '#E63946' }, robo: { shirt: '#9AA3AD', pants: '#7F8C8D', shoes: '#5D6D7E', skin: '#BDC3C7' },
};

// p(cx, cy, w, h, cor) em pixels finos, (0,0) = canto do boneco; (x, y) = pés no espaço de quem chama
export function desenharBoneco(P, x, y, o, t = 0, { walk = false, corte = null, step: st = null, bob: bb = null, hideArms=false } = {}) {
  const X = Math.round(x) - 4, Y = Math.round(y) - BH;
  const ph = o.ph || 0, step = st ?? (walk ? (Math.sin(t * 12 + ph) > 0 ? 1 : -1) : 0), bob = bb ?? (walk && Math.sin(t * 24 + ph) > 0 ? 1 : 0);
  const Q = corte == null ? P : (px, py, w, h, c) => { if (py < corte) P(px, py, w, Math.min(h, corte - py), c); };
  const p = (cx, cy, w, h, c) => Q(X + cx, Y + cy - (cy < 11 ? bob : 0), w, h, c);
  const f = o.fantasia || 'nenhuma', U = UNIF[f] || {}, mascara = f === 'batman' || f === 'tartaruga' || f === 'aranha' || f === 'astronauta' || f === 'robo' || f === 'mergulhador';
  const skin = U.skin || o.skin, shirt = U.shirt || o.shirt, pants = U.pants || o.pants, shoes = U.shoes || o.shoes;
  const hair = o.hair, hs = o.hs, hatT = U.hatT || o.hatT, hatC = U.hatC || o.hatColor;
  const sk2 = tom(skin, -0.18), sh2 = tom(shirt, -0.22), pa2 = tom(pants, -0.25), ha2 = tom(hair, -0.3), ha3 = tom(hair, 0.25);
  // capa e prancha (atrás do corpo)
  if (f === 'batman') { p(0, 6, 9, 7, '#141418'); p(1, 13, 7, 1, '#141418'); }
  if (f === 'mulhermaravilha') { p(0, 6, 9, 6, '#A8222F'); }
  if (o.acc === 'prancha') { p(7, 0, 2, 13, '#FFD166'); p(7, 4, 2, 1, '#E63946'); p(8, 0, 1, 13, '#E8B84A'); }
  if (o.acc === 'mochila') { p(1, 6, 7, 5, '#8E3B46'); }
  if (o.acc === 'asas') { p(-2, 5, 2, 5, '#FFFFFF'); p(9, 5, 2, 5, '#FFFFFF'); p(-2, 5, 1, 2, '#DCEBFF'); p(10, 5, 1, 2, '#DCEBFF'); }
  if (f === 'vampiro') { p(0, 6, 9, 7, '#5E0B15'); p(1, 13, 7, 1, '#3B0610'); }
  if (f === 'rei') { p(0, 6, 9, 8, '#B71C1C'); p(0, 6, 9, 1, '#F4F4F4'); p(1, 13, 7, 1, '#7F0000'); }
  if (o.acc === 'capa' && f === 'nenhuma') { p(0, 6, 9, 7, '#E63946'); p(1, 13, 7, 1, '#B02A35'); }
  if (o.acc === 'violao') { p(7, 4, 2, 7, '#B5651D'); p(7, 7, 2, 1, '#5A3A22'); p(8, 1, 1, 3, '#5A3A22'); }
  // pernas (alternam ao andar) e tênis
  const la = step > 0 ? 1 : 0, lb = step < 0 ? 1 : 0;
  p(2, 11, 2, 3 - la, pants); p(5, 11, 2, 3 - lb, pants); p(3, 11, 1, 3 - la, pa2); p(6, 11, 1, 3 - lb, pa2);
  if (f === 'nenhuma' && o.estampa === 'regata') { p(2, 12, 2, 2 - la, skin); p(5, 12, 2, 2 - lb, skin); } // bermuda
  const calc = U.shoes ? 'tenis' : o.calcado || 'tenis';
  if (calc === 'bota') { p(2, 12 - la, 2, 2, shoes); p(5, 12 - lb, 2, 2, shoes); }
  if (calc === 'sandalia') { p(1, 14 - la, 3, 1, skin); p(5, 14 - lb, 3, 1, skin); p(2, 13 - la, 1, 1, shoes); p(6, 13 - lb, 1, 1, shoes); p(1, 14 - la, 1, 1, shoes); p(7, 14 - lb, 1, 1, shoes); }
  else if (calc === 'patins') { p(1, 13 - la, 3, 1, '#E63946'); p(5, 13 - lb, 3, 1, '#E63946'); p(1, 14 - la, 1, 1, '#1B1B1B'); p(3, 14 - la, 1, 1, '#1B1B1B'); p(5, 14 - lb, 1, 1, '#1B1B1B'); p(7, 14 - lb, 1, 1, '#1B1B1B'); }
  else if (calc === 'chinelo' || calc === 'descalco') { p(1, 14 - la, 3, 1, skin); p(5, 14 - lb, 3, 1, skin); if (calc === 'chinelo') { p(1, 14 - la, 3, 1, 'rgba(0,0,0,0)'); p(2, 14 - la, 1, 1, shoes); p(6, 14 - lb, 1, 1, shoes); } }
  else p(1, 14 - la, 3, 1, shoes), p(5, 14 - lb, 3, 1, shoes);
  if (calc === 'tenis' || calc === 'bota') p(1, 14 - la, 1, 1, tom(shoes, 0.35)); p(7, 14 - lb, 1, 1, tom(shoes, -0.3));
  // tronco
  p(1, 6, 7, 5, shirt); p(6, 6, 2, 5, sh2); p(1, 10, 7, 1, sh2);
  p(3, 6, 3, 1, tom(shirt, 0.15)); // gola
  if (f === 'nenhuma') {
    if (o.estampa === 'listrada') { p(1, 7, 7, 1, 'rgba(255,255,255,.6)'); p(1, 9, 7, 1, 'rgba(255,255,255,.6)'); }
    if (o.estampa === 'florida') { p(2, 7, 1, 1, '#FFD166'); p(5, 8, 1, 1, '#F7B2AD'); p(3, 9, 1, 1, '#FFFFFF'); p(6, 7, 1, 1, '#FFFFFF'); }
    if (o.estampa === 'regata') { p(1, 6, 1, 2, skin); p(7, 6, 1, 2, skin); }
    if (o.estampa === 'brasil') { p(1, 7, 7, 1, '#27AE60'); p(1, 9, 7, 1, '#FFD166'); p(4, 8, 1, 1, '#1A3A6B'); }
    if (o.estampa === 'coracao') { p(3, 7, 1, 1, '#E63946'); p(5, 7, 1, 1, '#E63946'); p(3, 8, 3, 1, '#E63946'); p(4, 9, 1, 1, '#E63946'); }
    if (o.estampa === 'raio') { p(5, 7, 1, 1, '#FFD166'); p(4, 8, 2, 1, '#FFD166'); p(3, 9, 1, 1, '#FFD166'); }
    if (o.estampa === 'tiedye') { p(1, 7, 2, 1, '#FF006E'); p(3, 8, 2, 1, '#FFD166'); p(5, 7, 2, 1, '#00B4D8'); p(2, 9, 3, 1, '#8E6CCF'); p(6, 9, 1, 1, '#27AE60'); }
    if (o.estampa === 'marinheiro') { p(1, 7, 7, 1, '#1A3A6B'); p(1, 9, 7, 1, '#1A3A6B'); p(3, 6, 3, 1, '#1A3A6B'); }
    if (o.estampa === 'havaiana') { p(2, 7, 1, 1, '#27AE60'); p(3, 8, 1, 1, '#27AE60'); p(5, 7, 1, 1, '#FF8C42'); p(6, 9, 1, 1, '#27AE60'); p(2, 9, 1, 1, '#FF006E'); }
    if (o.estampa === 'oncinha') { p(2, 7, 1, 1, '#3B2A1E'); p(5, 8, 1, 1, '#3B2A1E'); p(3, 9, 1, 1, '#3B2A1E'); p(6, 7, 1, 1, '#3B2A1E'); }
    if (o.estampa === 'time') { p(3, 7, 1, 3, '#FFFFFF'); p(5, 7, 2, 1, '#FFFFFF'); p(5, 9, 2, 1, '#FFFFFF'); p(5, 8, 1, 1, '#FFFFFF'); p(6, 8, 1, 1, '#FFFFFF'); }
    if (o.estampa === 'xadrez') for (let xx = 1; xx < 8; xx++) for (let yy = 6; yy < 10; yy++) if ((xx + yy) % 2) p(xx, yy, 1, 1, 'rgba(0,0,0,.22)');
    p(2, 10, 5, 1, tom(pants, -0.35)); // cinto
  }
  // braços (balançam) e mãos
  const ba = step > 0 ? 1 : 0, bb2 = step < 0 ? 1 : 0, manga = f === 'nenhuma' && o.estampa === 'regata' ? skin : shirt;
  if(!hideArms){p(0,6+ba,1,3,manga);p(8,6+bb2,1,3,tom(manga,-.2));p(0,9+ba,1,1,skin);p(8,9+bb2,1,1,sk2);}
  if (f === 'mozer' && !hideArms) { p(0,9+ba,1,1,'#16171B'); p(8,9+bb2,1,1,'#16171B'); }
  const mao = o.segura && o.segura !== 'nenhum' ? o.segura : o.mao;
  if(mao&&!hideArms)desenharMao(p,mao,ba,bb2);
  // detalhes de uniforme/fantasia no peito
  if (f === 'mozer') { p(3,7,1,1,'#E5B65C'); p(4,7,1,1,'#E5B65C'); p(3,9,4,3,'#343036'); p(3,9,4,1,'#D1A756'); p(3,10,1,2,'#D1A756'); }
  if (f === 'batman') { p(3, 7, 3, 1, '#FFD166'); p(2, 7, 1, 1, '#FFD166'); p(6, 7, 1, 1, '#FFD166'); p(4, 8, 1, 1, '#FFD166'); p(2, 10, 5, 1, '#FFD166'); }
  if (f === 'policial') { p(2, 7, 1, 1, '#FFD166'); p(4, 6, 1, 5, '#1A2A4A'); p(2, 10, 5, 1, '#1B1B1B'); }
  if (f === 'medico') { p(4, 6, 1, 5, '#CFCFCF'); p(3, 7, 1, 2, '#2E86C1'); p(5, 7, 1, 2, '#2E86C1'); p(1, 11, 7, 1, '#F4F4F4'); }
  if (f === 'bombeiro' || f === 'obra' || f === 'gari') { p(1, 8, 7, 1, '#F2F2F2'); p(1, 10, 7, 1, '#F2F2F2'); }
  if (f === 'salvavidas') { p(2, 7, 5, 1, '#FFFFFF'); p(3, 8, 3, 1, '#FFFFFF'); }
  if (f === 'chef') { p(3, 7, 1, 1, '#1B1B1B'); p(3, 9, 1, 1, '#1B1B1B'); p(5, 7, 1, 1, '#1B1B1B'); p(5, 9, 1, 1, '#1B1B1B'); }
  if (f === 'prefeito') { p(4, 6, 1, 4, '#FFFFFF'); p(4, 7, 1, 3, '#C0392B'); p(1, 6, 1, 5, '#27AE60'); p(2, 8, 1, 1, '#FFD166'); }
  if (f === 'preso') { p(1, 7, 7, 1, '#1B1B1B'); p(1, 9, 7, 1, '#1B1B1B'); p(2, 12, 2, 1, '#1B1B1B'); p(5, 12, 2, 1, '#1B1B1B'); }
  if (f === 'pescador') { p(1, 6, 1, 5, '#27AE60'); p(7, 6, 1, 5, '#27AE60'); }
  if (f === 'tartaruga') { p(1, 6, 7, 5, '#8A5A35'); p(2, 7, 5, 3, '#C9A15A'); p(3, 7, 3, 1, '#E0BE76'); p(2, 10, 5, 1, '#FF8C42'); }
  if (f === 'astronauta') { p(2, 7, 2, 2, '#2E86C1'); p(5, 7, 2, 1, '#E63946'); p(5, 8, 2, 1, '#F2F2F2'); }
  if (f === 'mulhermaravilha') { p(1, 6, 7, 1, '#FFD166'); p(3, 7, 3, 1, '#FFD166'); p(2, 10, 5, 1, '#FFD166'); }
  if (f === 'pirata') { p(1, 10, 7, 1, '#C0392B'); p(1, 6, 1, 4, '#3B2A1E'); }
  if (f === 'sereia') { p(1, 11, 7, 3, '#2EC4B6'); p(2, 12, 1, 1, '#7FE0D8'); p(5, 11, 1, 1, '#7FE0D8'); p(0, 14, 3, 1, '#26A69A'); p(6, 14, 3, 1, '#26A69A'); p(2, 6, 2, 2, '#F7B2AD'); p(5, 6, 2, 2, '#F7B2AD'); }
  if (f === 'vampiro') { p(1, 5, 1, 2, '#C0392B'); p(7, 5, 1, 2, '#C0392B'); p(4, 6, 1, 4, '#C0392B'); }
  if (f === 'surfista') { p(1, 7, 7, 1, '#2EC4B6'); p(2, 12, 2, 1, '#2EC4B6'); p(5, 12, 2, 1, '#2EC4B6'); }
  if (f === 'capoeira') { p(1, 10, 7, 1, '#FFD166'); p(6, 10, 1, 2, '#FFD166'); }
  if (f === 'rei') { p(3, 7, 3, 1, '#FFD166'); p(4, 8, 1, 2, '#FFD166'); }
  if (f === 'mergulhador') { p(1, 7, 7, 1, '#FFD166'); p(7, 6, 2, 5, '#9AA3AD'); p(7, 6, 2, 1, '#E63946'); }
  if (f === 'palhaco') { p(3, 7, 1, 1, '#2EC4B6'); p(5, 8, 1, 1, '#27AE60'); p(3, 9, 1, 1, '#FFFFFF'); p(1, 6, 7, 1, '#FFFFFF'); }
  if (f === 'robo') { p(2, 7, 5, 3, '#5D6D7E'); p(3, 8, 1, 1, Math.sin(t * 6) > 0 ? '#E63946' : '#27AE60'); p(5, 8, 1, 1, '#FFD166'); }
  if (o.acc === 'colarconchas') { p(2, 6, 5, 1, '#FFE8D6'); p(3, 7, 1, 1, '#F7B2AD'); p(5, 7, 1, 1, '#F7B2AD'); }
  if (o.acc === 'pochete') { p(2, 10, 5, 1, '#2EC4B6'); p(5, 10, 1, 1, '#FFD166'); }
  if (f === 'aranha') { p(1, 8, 7, 1, '#1F4E9C'); p(0, 8, 1, 1, '#1F4E9C'); p(8, 8, 1, 1, '#1F4E9C'); p(3, 7, 3, 1, '#1B1B1B'); p(4, 6, 1, 3, '#1B1B1B'); p(3, 8, 1, 1, '#1B1B1B'); p(5, 8, 1, 1, '#1B1B1B'); }
  if (o.acc === 'relogio') p(0, 8 + ba, 1, 1, '#FFD166');
  if (o.acc === 'cachecol') { p(1, 6, 7, 1, '#E63946'); p(6, 7, 1, 3, '#E63946'); p(6, 9, 1, 1, '#FFFFFF'); }
  if (o.acc === 'boia') { p(0, 10, 9, 2, '#FFD166'); p(0, 10, 9, 1, '#FFE8A0'); p(2, 10, 1, 2, '#E63946'); p(6, 10, 1, 2, '#E63946'); }
  if (o.acc === 'colar') { p(3, 6, 3, 1, '#FFD166'); p(4, 7, 1, 1, '#FFD166'); }
  if (o.acc === 'mochila') { p(1, 6, 1, 4, '#6E2D37'); p(7, 6, 1, 4, '#6E2D37'); }
  // cabeça
  p(1, 1, 7, 5, skin); p(6, 1, 2, 5, sk2); p(2, 5, 5, 1, sk2); p(3, 6, 3, 0, skin);
  const olho = f === 'tartaruga' ? '#FFFFFF' : '#1B1414';
  if (o.rosto === 'sardas') { p(2, 4, 1, 1, tom(skin, -0.3)); p(6, 4, 1, 1, tom(skin, -0.3)); p(3, 4, 1, 1, tom(skin, -0.2)); }
  if (o.rosto === 'bochecha') { p(2, 4, 1, 1, '#F28C8C'); p(6, 4, 1, 1, '#F28C8C'); }
  if (o.rosto === 'brilho') { p(2, 4, 1, 1, '#FFD166'); p(6, 3, 1, 1, '#FFFFFF'); p(1, 2, 1, 1, '#FFE8A0'); }
  if (o.rosto === 'pinta') p(6, 4, 1, 1, tom(skin, -0.5));
  if (f === 'palhaco') { p(4, 4, 1, 1, '#E63946'); p(2, 2, 1, 1, '#FFFFFF'); p(6, 2, 1, 1, '#FFFFFF'); }
  if (o.rosto === 'pintura') { p(2, 4, 1, 1, '#E63946'); p(6, 4, 1, 1, '#E63946'); p(2, 5, 1, 1, '#FFD166'); p(6, 5, 1, 1, '#FFD166'); }
  if (o.acc === 'brinco') { p(1, 5, 1, 1, '#FFD166'); p(7, 5, 1, 1, '#FFD166'); }
  p(3, 3, 1, 1, olho); p(5, 3, 1, 1, olho); p(4, 4, 1, 1, o.rosto === 'protetor' ? '#FFFFFF' : sk2); p(4, 5, 1, 1, tom(skin, -0.35)); // olhos, nariz, boca
  if (o.barba === 'bigode' && !mascara) p(3, 4, 3, 1, hair);
  if (o.barba === 'cavanhaque' && !mascara) { p(3, 4, 1, 1, hair); p(5, 4, 1, 1, hair); p(4, 5, 1, 1, hair); }
  if (o.barba === 'cheia' && !mascara) { p(1, 3, 1, 3, hair); p(7, 3, 1, 3, ha2); p(1, 5, 7, 2, hair); p(2, 4, 5, 1, hair); p(4, 5, 1, 1, tom(hair, -0.35)); }
  if (o.barba === 'costeleta' && !mascara) { p(1, 2, 1, 3, hair); p(7, 2, 1, 3, ha2); }
  if (o.barba === 'barba' && !mascara) { p(1, 3, 1, 3, hair); p(7, 3, 1, 3, ha2); p(2, 5, 5, 1, hair); p(3, 4, 3, 1, hair); }
  // cabelo / máscara / capacete
  if (f === 'batman') { p(1, 0, 7, 4, '#1B1B1B'); p(1, -1, 1, 1, '#1B1B1B'); p(7, -1, 1, 1, '#1B1B1B'); p(3, 2, 1, 1, '#FFFFFF'); p(5, 2, 1, 1, '#FFFFFF'); p(2, 4, 5, 1, skin); p(4, 5, 1, 1, tom(skin, -0.35)); }
  else if (f === 'tartaruga') { p(1, 2, 7, 1, '#FF8C42'); p(0, 2, 1, 1, '#FF8C42'); p(-1, 3, 1, 2, '#FF8C42'); p(3, 2, 1, 1, '#FFFFFF'); p(5, 2, 1, 1, '#FFFFFF'); p(3, 5, 3, 1, '#2F6B1F'); }
  else if (f === 'aranha') { p(1, 0, 7, 1, '#D62828'); p(2, 2, 2, 2, '#F4F4F4'); p(5, 2, 2, 2, '#F4F4F4'); p(2, 2, 2, 1, '#1B1B1B'); p(5, 2, 2, 1, '#1B1B1B'); p(4, 1, 1, 5, '#8E1B1B'); p(1, 3, 7, 1, 'rgba(0,0,0,.25)'); }
  else if (f === 'robo') { p(0, -1, 9, 7, '#BDC3C7'); p(1, 1, 7, 3, '#2B2B3A'); p(2, 2, 2, 1, '#2EC4B6'); p(5, 2, 2, 1, '#2EC4B6'); p(4, -3, 1, 2, '#9AA3AD'); p(4, -4, 1, 1, '#E63946'); }
  else if (f === 'mergulhador') { p(0, -1, 9, 7, '#1A3A6B'); p(1, 1, 7, 3, '#8ECAE6'); p(3, 3, 1, 1, olho); p(5, 3, 1, 1, olho); p(2, 1, 2, 1, '#FFFFFF'); p(8, 2, 1, 4, '#FFD166'); }
  else if (f === 'astronauta') { p(0, -1, 9, 7, '#F2F2F2'); p(1, 0, 7, 5, '#2E86C1'); p(2, 0, 2, 1, '#8ECAE6'); p(8, -1, 1, 7, '#C9D1D9'); }
  else {
    if (hs === 'curto') { p(1, 0, 7, 1, hair); p(1, 1, 1, 2, hair); p(7, 1, 1, 1, hair); p(2, 1, 4, 1, hair); p(3, 0, 2, 1, ha3); }
    if (hs === 'longo') { p(1, 0, 7, 1, hair); p(0, 1, 2, 6, hair); p(7, 1, 2, 6, ha2); p(2, 1, 5, 1, hair); p(3, 0, 2, 1, ha3); }
    if (hs === 'coque') { p(1, 0, 7, 1, hair); p(1, 1, 1, 2, hair); p(7, 1, 1, 2, ha2); p(3, -2, 3, 2, hair); p(4, -2, 1, 1, ha3); }
    if (hs === 'moicano') { p(4, -2, 1, 3, hair); p(3, 0, 3, 1, hair); p(4, -2, 1, 1, ha3); }
    if (hs === 'careca') { p(3, 1, 2, 1, tom(skin, 0.2)); }
    if (hs === 'cacheado') { p(0, -1, 9, 3, hair); p(0, 2, 1, 3, hair); p(8, 2, 1, 3, ha2); for (let i = 0; i < 4; i++) p(1 + i * 2, -1, 1, 1, ha3); }
    if (hs === 'blackpower') { p(-1, -3, 11, 5, hair); p(-1, 2, 2, 3, hair); p(8, 2, 2, 3, ha2); p(1, -3, 3, 1, ha3); p(0, -2, 1, 1, ha3); }
    if (hs === 'franja') { p(1, 0, 7, 1, hair); p(1, 1, 7, 1, hair); p(1, 2, 2, 1, hair); p(6, 2, 2, 1, ha2); p(3, 0, 2, 1, ha3); }
    if (hs === 'rabo') { p(1, 0, 7, 1, hair); p(1, 1, 1, 2, hair); p(7, 1, 1, 2, ha2); p(8, 2, 1, 4, hair); p(8, 2, 1, 1, '#E63946'); p(3, 0, 2, 1, ha3); }
    if (hs === 'dreads') { p(0, 0, 9, 2, hair); p(0, 2, 1, 6, hair); p(8, 2, 1, 6, ha2); p(1, 2, 1, 2, hair); p(7, 2, 1, 2, ha2); for (let i = 0; i < 4; i++) p(1 + i * 2, 0, 1, 1, ha3); }
    if (hs === 'ondulado') { p(1, 0, 7, 1, hair); p(0, 1, 2, 5, hair); p(7, 1, 2, 5, ha2); p(2, 1, 5, 1, hair); p(0, 3, 1, 1, ha3); p(8, 4, 1, 1, ha3); p(3, 0, 2, 1, ha3); }
    if (hs === 'undercut') { p(2, -1, 6, 2, hair); p(5, -2, 3, 1, ha3); p(1, 1, 1, 1, tom(hair, -0.45)); p(7, 1, 1, 1, tom(hair, -0.45)); }
    if (hs === 'mariachiquinha') { p(1, 0, 7, 1, hair); p(2, 1, 5, 1, hair); p(-1, 1, 2, 3, hair); p(8, 1, 2, 3, ha2); p(-1, 1, 1, 1, '#E63946'); p(9, 1, 1, 1, '#E63946'); p(3, 0, 2, 1, ha3); }
    if (hs === 'topete') { p(1, 0, 7, 1, hair); p(2, -2, 5, 2, hair); p(5, -3, 3, 1, hair); p(3, -2, 2, 1, ha3); p(1, 1, 1, 1, hair); p(7, 1, 1, 1, ha2); }
    if (hs === 'raspado') { p(1, 0, 7, 1, tom(skin, -0.3)); p(1, 1, 1, 1, tom(skin, -0.3)); p(7, 1, 1, 1, tom(skin, -0.3)); }
    if (hs === 'trancas') { p(1, 0, 7, 1, hair); p(2, 1, 5, 1, hair); p(0, 1, 1, 8, hair); p(8, 1, 1, 8, ha2); p(0, 9, 1, 1, '#FFD166'); p(8, 9, 1, 1, '#FFD166'); p(3, 0, 1, 1, ha3); }
    if (!['careca', 'moicano', 'raspado'].includes(hs)) { p(3, 2, 1, 1, ha2); p(5, 2, 1, 1, ha2); } // sobrancelhas
    if (f === 'mulhermaravilha') { p(1, 0, 7, 1, '#FFD166'); p(4, 0, 1, 1, '#E63946'); }
  }
  // chapéus
  if (hatT === 'bone') { p(1, -1, 7, 2, hatC); p(6, 1, 3, 1, tom(hatC, -0.25)); p(2, -1, 2, 1, tom(hatC, 0.3)); }
  if (hatT === 'palha') { p(-1, 0, 11, 1, hatC); p(1, -2, 7, 2, hatC); p(1, -1, 7, 1, '#8A5A35'); p(0, 0, 1, 1, tom(hatC, -0.2)); }
  if (hatT === 'tiara') { p(1, 0, 7, 1, hatC); p(2, 0, 1, 1, tom(hatC, 0.4)); }
  if (hatT === 'gorro') { p(1, -2, 7, 3, hatC); p(1, 0, 7, 1, tom(hatC, -0.25)); p(4, -3, 1, 1, '#FFFFFF'); }
  if (hatT === 'flor') { p(6, 0, 3, 2, hatC); p(7, 0, 1, 1, '#FFFFFF'); p(6, 2, 1, 1, '#3E8424'); }
  if (hatT === 'quepe') { p(1, -1, 7, 2, hatC); p(1, 1, 7, 1, '#111111'); p(4, -1, 1, 1, '#FFD166'); }
  if (hatT === 'capacete') { p(1, -2, 7, 3, hatC); p(0, 1, 9, 1, tom(hatC, -0.2)); p(2, -2, 2, 1, tom(hatC, 0.4)); }
  if (hatT === 'cowboy') { p(-1, 0, 11, 1, hatC); p(1, -2, 7, 2, hatC); p(1, -1, 7, 1, tom(hatC, -0.35)); p(-1, -1, 1, 1, hatC); p(9, -1, 1, 1, hatC); }
  if (hatT === 'viseira') { p(1, 0, 7, 1, hatC); p(6, 1, 3, 1, tom(hatC, -0.25)); }
  if (hatT === 'bandana') { p(1, -1, 7, 2, hatC); p(8, 1, 1, 2, hatC); p(2, -1, 1, 1, '#FFFFFF'); p(5, 0, 1, 1, '#FFFFFF'); }
  if (hatT === 'coroa') { p(1, -1, 7, 2, '#FFD166'); p(1, -2, 1, 1, '#FFD166'); p(4, -2, 1, 1, '#FFD166'); p(7, -2, 1, 1, '#FFD166'); p(4, -1, 1, 1, '#E63946'); p(2, 0, 1, 1, '#2E86C1'); p(6, 0, 1, 1, '#27AE60'); }
  if (hatT === 'pirata') { p(0, -2, 9, 3, '#1B1B1B'); p(-1, 0, 11, 1, '#1B1B1B'); p(4, -1, 1, 1, '#FFFFFF'); p(5, 3, 1, 1, '#111111'); p(1, 2, 7, 1, 'rgba(0,0,0,.6)'); }
  if (hatT === 'boina') { p(1, -1, 7, 2, hatC); p(0, 0, 2, 1, hatC); p(4, -2, 1, 1, tom(hatC, -0.3)); }
  if (hatT === 'praia') { p(-2, 0, 13, 1, hatC); p(1, -2, 7, 2, hatC); p(1, -1, 7, 1, '#E63946'); p(-2, 0, 1, 1, tom(hatC, -0.2)); }
  if (hatT === 'flores') { p(2, 0, 5, 1, '#27AE60'); p(1, 0, 1, 1, '#FF006E'); p(3, -1, 1, 1, '#FFD166'); p(5, -1, 1, 1, '#E63946'); p(7, 0, 1, 1, '#8E6CCF'); }
  if (hatT === 'fone') { p(1, -1, 7, 1, '#1B1B1B'); p(0, 1, 1, 3, '#1B1B1B'); p(8, 1, 1, 3, '#1B1B1B'); p(0, 2, 1, 1, hatC); p(8, 2, 1, 1, hatC); }
  if (hatT === 'gatinho') { p(1, -1, 2, 2, hatC); p(6, -1, 2, 2, hatC); p(2, 0, 5, 1, hatC); p(2, -1, 1, 1, '#F7B2AD'); p(6, -1, 1, 1, '#F7B2AD'); }
  if (hatT === 'chef') { p(1, -5, 7, 5, '#FFFFFF'); p(0, -5, 9, 2, '#FFFFFF'); p(1, 0, 7, 1, '#DADADA'); p(6, -5, 2, 5, '#EDEDED'); }
  // óculos
  if (f !== 'batman' && f !== 'astronauta') {
    if (o.oculos === 'escuros') { p(2, 3, 2, 1, '#111111'); p(5, 3, 2, 1, '#111111'); p(4, 3, 1, 1, '#333333'); }
    if (o.oculos === 'redondo') { p(2, 3, 2, 1, 'rgba(40,40,40,.7)'); p(5, 3, 2, 1, 'rgba(40,40,40,.7)'); p(3, 3, 1, 1, '#8ECAE6'); p(5, 3, 1, 1, '#8ECAE6'); }
    if (o.oculos === 'coracao') { p(2, 3, 2, 1, '#E63946'); p(5, 3, 2, 1, '#E63946'); p(4, 3, 1, 1, '#C2185B'); }
    if (o.oculos === 'mergulho') { p(1, 2, 7, 2, '#2EC4B6'); p(2, 2, 5, 1, '#8ECAE6'); p(0, 2, 1, 1, '#1B1B1B'); p(8, 2, 1, 1, '#1B1B1B'); }
    if (o.oculos === 'estrela') { p(2, 3, 2, 1, '#FFD166'); p(5, 3, 2, 1, '#FFD166'); p(2, 2, 1, 1, '#FFD166'); p(6, 2, 1, 1, '#FFD166'); p(4, 3, 1, 1, '#E8A33D'); }
    if (o.oculos === 'aviador') { p(2, 3, 2, 2, 'rgba(80,60,20,.8)'); p(5, 3, 2, 2, 'rgba(80,60,20,.8)'); p(4, 3, 1, 1, '#FFD166'); }
    if (o.oculos === 'grau') { p(2, 3, 2, 1, 'rgba(30,30,30,.6)'); p(5, 3, 2, 1, 'rgba(30,30,30,.6)'); p(3, 3, 1, 1, olho); p(5, 3, 1, 1, olho); }
  }
}

// objetos na mão (pixels finos; a mão direita fica em x=8, y=9)
function desenharMao(p0, it, ba, bb) {
  const y = 9 + bb, yl = 9 + ba, fora = !['luvas', 'guitarra', 'apito'].includes(it);
  const p = fora ? (cx, cy, w, h, c) => p0(cx + 1, cy, w, h, c) : p0; // segura afastado do corpo: o objeto ganha contorno próprio
  if (fora) p0(9, y, 1, 1, '#00000000');
  switch (it) {
    case 'tequila': p(8, y - 7, 1, 1, '#C0392B'); p(8, y - 6, 1, 2, '#E8D9A0'); p(8, y - 4, 2, 5, '#E0A030'); p(8, y - 4, 1, 5, '#F7C95A'); p(8, y - 2, 2, 2, '#F2F2F2'); p(9, y - 2, 1, 1, '#27AE60'); p(8, y - 1, 1, 1, '#E63946'); break;
    case 'cachaca': p(8, y - 7, 1, 1, '#8A5A35'); p(8, y - 6, 1, 2, '#DDEFE8'); p(8, y - 4, 2, 5, '#D6EEE6'); p(9, y - 4, 1, 5, '#A9CFC3'); p(8, y - 2, 2, 2, '#F2E2C4'); break;
    case 'cerveja': p(8, y - 6, 1, 1, '#FFD166'); p(8, y - 5, 1, 1, '#6B4423'); p(8, y - 4, 2, 5, '#6B4423'); p(8, y - 4, 1, 5, '#8A5A35'); p(8, y - 2, 2, 1, '#F2F2F2'); break;
    case 'raquete': p(9, y - 5, 2, 3, '#E63946'); p(9, y - 2, 1, 3, '#8A5A35'); p(9, y - 4, 1, 1, '#FFFFFF'); break;
    case 'pipa': p(10, y - 9, 3, 3, '#FF8C42'); p(11, y - 9, 1, 3, '#FFD166'); p(10, y - 6, 1, 1, '#E63946'); p(9, y - 5, 1, 5, 'rgba(255,255,255,.7)'); break;
    case 'vara': p(9, y - 9, 1, 10, '#6B4423'); p(10, y - 9, 1, 1, '#6B4423'); p(11, y - 8, 1, 6, 'rgba(255,255,255,.6)'); break;
    case 'buque': p(8, y - 3, 3, 2, '#FF006E'); p(9, y - 4, 1, 1, '#FFD166'); p(8, y - 1, 3, 1, '#27AE60'); p(9, y, 1, 1, '#27AE60'); break;
    case 'trofeu': p(8, y - 4, 3, 2, '#FFD166'); p(9, y - 2, 1, 1, '#E8A33D'); p(8, y - 1, 3, 1, '#8A5A35'); p(7, y - 4, 1, 1, '#FFD166'); p(11, y - 4, 1, 1, '#FFD166'); break;
    case 'picole': p(9, y - 4, 2, 3, '#F7B2AD'); p(9, y - 4, 2, 1, '#FF006E'); p(9, y - 1, 1, 2, '#E8C9A0'); break;
    case 'bola': p(8, y, 2, 2, '#F4F4F4'); p(9, y, 1, 1, '#1B1B1B'); p(8, y + 1, 1, 1, '#1B1B1B'); break;
    case 'chave': p(9, y - 4, 1, 5, '#9AA3AD'); p(8, y - 4, 1, 1, '#9AA3AD'); p(10, y - 4, 1, 1, '#9AA3AD'); break;
    case 'microfone': p(9, y - 2, 1, 3, '#1B1B1B'); p(9, y - 3, 1, 1, '#9AA3AD'); p(10, y - 3, 1, 1, '#C9D1D9'); break;
    case 'guitarra': p(2, 9, 4, 2, '#C0392B'); p(3, 10, 2, 1, '#8E1F27'); p(6, 7, 1, 1, '#8A5A35'); p(7, 6, 1, 1, '#8A5A35'); p(8, 5, 1, 1, '#5A3A22'); break;
    case 'escova': p(9, y - 4, 1, 4, '#F4F4F4'); p(9, y - 5, 1, 1, '#2EC4B6'); break;
    case 'prancheta': p(8, y - 3, 2, 3, '#A0703F'); p(8, y - 2, 2, 2, '#F4F4F4'); break;
    case 'filhote': p(8, y - 2, 2, 2, '#D9A05B'); p(8, y - 3, 1, 1, '#B07A3A'); p(9, y - 1, 1, 1, '#1B1B1B'); break;
    case 'lupa': p(8, y - 3, 2, 2, '#8ECAE6'); p(8, y - 3, 2, 1, '#3B3A40'); p(9, y - 1, 1, 2, '#5A3A22'); break;
    case 'drink': p(8, y - 2, 2, 2, '#FF8C42'); p(8, y - 2, 2, 1, '#FFD166'); p(10, y - 4, 1, 2, '#E63946'); break;
    case 'pincel': p(9, y - 4, 1, 4, '#8A5A35'); p(9, y - 5, 1, 1, '#E63946'); break;
    case 'livro': p(8, y - 2, 2, 3, '#2E86C1'); p(8, y - 2, 1, 3, '#1A5276'); break;
    case 'planta': p(8, y - 4, 1, 5, '#8ECAE6'); p(9, y - 4, 1, 5, '#5DADE2'); break;
    case 'dinheiro': p(8, y - 1, 2, 1, '#27AE60'); p(9, y - 2, 2, 1, '#2ECC71'); p(8, y, 2, 1, '#1E8449'); break;
    case 'sorvete': p(9, y - 1, 1, 2, '#E8C9A0'); p(8, y - 3, 2, 2, '#F7B2AD'); p(8, y - 3, 1, 1, '#FFFFFF'); break;
    case 'coco': p(8, y - 2, 2, 2, '#4C9A2A'); p(8, y - 2, 1, 1, '#7CC04A'); p(9, y - 4, 1, 2, '#E63946'); break;
    case 'milho': p(9, y - 4, 1, 4, '#FFD166'); p(8, y - 3, 1, 2, '#5AA832'); break;
    case 'cesta': p(8, y - 1, 3, 2, '#A0703F'); p(8, y - 2, 1, 1, '#E63946'); p(9, y - 2, 1, 1, '#FF8C42'); p(10, y - 2, 1, 1, '#5AA832'); break;
    case 'tesoura': p(8, y - 3, 1, 1, '#C9D1D9'); p(10, y - 3, 1, 1, '#C9D1D9'); p(9, y - 2, 1, 1, '#9AA3AD'); p(8, y - 1, 1, 1, '#E63946'); p(10, y - 1, 1, 1, '#E63946'); break;
    case 'celular': p(8, y - 3, 1, 3, '#1B1B1B'); p(8, y - 2, 1, 1, '#5DADE2'); break;
    case 'espeto': p(9, y - 5, 1, 6, '#9AA3AD'); p(9, y - 4, 1, 1, '#8A3B1E'); p(9, y - 2, 1, 1, '#A0522D'); break;
    case 'luvas': p(-1, yl - 1, 2, 2, '#E63946'); p(8, y - 1, 2, 2, '#E63946'); break;
    case 'caixa': p(7, y - 2, 3, 3, '#C9A271'); p(7, y - 1, 3, 1, '#A0703F'); break;
    case 'pasta': p(8, y, 2, 2, '#5A3A22'); p(8, y - 1, 1, 1, '#3B2A1E'); break;
    case 'martelo': p(9, y - 3, 1, 4, '#8A5A35'); p(8, y - 4, 3, 1, '#6E6A74'); break;
    case 'boia': p(8, y - 4, 1, 5, '#E63946'); p(8, y - 2, 1, 1, '#FFFFFF'); break;
    case 'bandeira': p(9, y - 6, 1, 7, '#8A5A35'); p(10, y - 6, 1, 2, '#FFD166'); break;
    case 'camera': p(8, y - 1, 2, 2, '#1B1B1B'); p(9, y - 1, 1, 1, '#5DADE2'); break;
    case 'bolsa': p(8, y, 2, 2, '#F7B2AD'); p(8, y - 1, 1, 1, '#C2185B'); break;
    case 'concha': p(9, y - 4, 1, 4, '#9AA3AD'); p(8, y, 2, 1, '#9AA3AD'); break;
    case 'leque': p(8, y - 3, 3, 2, '#C2185B'); p(9, y - 1, 1, 1, '#8A5A35'); break;
    case 'apito': p(8, y - 1, 1, 1, '#FFD166'); p(4, 6, 1, 3, '#1B1B1B'); break;
    case 'cenoura': p(9, y - 3, 1, 3, '#FF8C42'); p(9, y - 4, 1, 1, '#5AA832'); break;
  }
}

// ---------- cache em alta: contorno, luz e sombra ----------
const SC = 3, PADX = 2, PADY = 6, LW = BW + 5, LH = BH + PADY + 1; // canvas em pixels finos (com folga pro cabelo/chapéu)
const PIX = 0.5; // 1 pixel fino = meio pixel do mapa
const CACHE = new Map();
const chave = o => ORDEM.map(k => o[k]).join('|') + '|' + (o.mao || '');
function ajusta(r, g, b, k) { return k > 0 ? [r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k] : [r * (1 + k), g * (1 + k), b * (1 + k)]; }
function quadroHD(o,step,bob,hideArms=false){
  const key=chave(o)+'|'+step+'|'+bob+'|'+Number(hideArms);
  let c=CACHE.get(key);if(c){CACHE.delete(key);CACHE.set(key,c);return c;}
  c = document.createElement('canvas'); c.width = LW * SC; c.height = LH * SC;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; // leitura de pixels sem ida e volta à placa de vídeo
  const Pc = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect((x + PADX) * SC, (y + PADY) * SC, w * SC, h * SC); };
  desenharBoneco(Pc,4,BH,o,0,{step,bob,hideArms});
  const W = c.width, H = c.height, img = g.getImageData(0, 0, W, H), d = img.data, out = new Uint8ClampedArray(d);
  const A = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[(y * W + x) * 4 + 3]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, a = d[i + 3];
    if (a < 40) { if (A(x - 1, y) > 200 || A(x + 1, y) > 200 || A(x, y - 1) > 200 || A(x, y + 1) > 200) { out[i] = 29; out[i + 1] = 36; out[i + 2] = 48; out[i + 3] = 215; } continue; }
    let k = 0;
    if(A(x,y-2)<40)k+=.23;if(A(x-2,y)<40)k+=.08;if(A(x+2,y)<40)k-=.13;if(A(x,y+2)<40)k-=.16;
    if (k) { const [r2, g2, b2] = ajusta(d[i], d[i + 1], d[i + 2], k); out[i] = r2; out[i + 1] = g2; out[i + 2] = b2; }
  }
  img.data.set(out); g.putImageData(img, 0, 0);
  CACHE.set(key, c); if (CACHE.size > 950) CACHE.delete(CACHE.keys().next().value);
  return c;
}
// (x, y) = pés no mundo (px do mapa)
export function desenharBonecoHD(ctx,x,y,o,t=0,op={}){drawSupportFX(ctx,x,y,o,t,op);if(o?.skinPresente==='naruto'||o?.fundador==='naruto')desenharNaruto(ctx,x,y,t,op);else if(o?.supportSkin&&drawSupportSkin(ctx,x,y,o.supportSkin,t,op)){}else if(o?.skinPresente==='kiss')desenharKiss(ctx,x,y,t,op);else desenharBaseHD(ctx,x,y,o,t,op);if(o?.festa&&op.corte==null)chapeuFesta(ctx,x,y,o.festa);drawSupportAccessory(ctx,x,y,o,t,op);}
// Chapéu da Festa da Praça: cada sexta tem a sua cor. Quem confirma que a pessoa esteve lá é o servidor.
const CORES_FESTA=[['#E6195F','#FFD166'],['#2E86DE','#FFFFFF'],['#3DA35D','#FFE066'],['#8E6CCF','#57ECA0'],['#FF8C42','#2B2838']];
function chapeuFesta(ctx,x,y,id){
  const [a,b]=CORES_FESTA[Math.floor((Date.parse(id)||0)/6048e5)%5],X=Math.round(x*2)/2,Y=Math.round(y*2)/2-7.2;
  for(let i=0;i<9;i++){const w=4.2*(1-i/10);ctx.fillStyle='#1D2430';ctx.fillRect(X-w/2-.35,Y-i*.5-.5,w+.7,.6);}
  for(let i=0;i<9;i++){const w=4.2*(1-i/10);ctx.fillStyle=i%4<2?a:b;ctx.fillRect(X-w/2,Y-i*.5-.5,w,.5);ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(X-w/2,Y-i*.5-.5,.5,.5);}
  ctx.fillStyle='#FFFFFF';ctx.fillRect(X-.9,Y-5.8,1.8,1.3);ctx.fillStyle=b;ctx.fillRect(X-.4,Y-6.2,.8,.6);
}
function desenharBaseHD(ctx,x,y,o,t=0,{walk=false,corte=null,pose=null,stride=null}={}){
  const phase = stride ?? t * 12 + (o.ph || 0);
  const step = pose?.step ?? (walk ? (Math.sin(phase) > 0 ? 1 : -1) : 0);
  const bob = walk && !pose && stride == null && Math.sin(phase * 2) > 0 ? 1 : 0;
  const lift = walk && stride != null && !pose && corte == null ? Math.sin(phase) ** 2 * .65 : 0;
  const X = Math.round(x * 2) / 2 - (4 + PADX) * PIX, Y = Math.round(y * 2) / 2 - (BH + PADY) * PIX - lift;
  if(corte==null){ctx.fillStyle='rgba(19,39,48,.16)';ctx.fillRect(x-3,y-.5,6,1.5);ctx.fillStyle='rgba(19,39,48,.24)';ctx.fillRect(x-2,y,4,.5);}
  const c=quadroHD(o,step,bob,!!pose?.arms&&corte==null);
  if (corte == null) ctx.drawImage(c, X, Y, LW * PIX, LH * PIX);
  else { const hh = Math.min(LH * PIX, corte - Y); if (hh > 0) ctx.drawImage(c, 0, 0, c.width, Math.round(hh / PIX * SC), X, Y, LW * PIX, Math.round(hh / PIX * SC) / SC * PIX); }
  if(pose?.arms&&corte==null){ctx.save();ctx.translate(x,y);drawPoseArms(ctx,o,pose);ctx.restore();}
}
export const ALTURA = BH * PIX; // altura do boneco em px do mapa (pra posicionar nomes e balões)

// retrato (fichas, álbum, cards)
export function retrato(ctx, x, y, s, o, fundo = true) {
  // caixa 11 x 16 (unidades s); o boneco ocupa ~80% da altura
  if (fundo) { ctx.fillStyle = '#8ECAE6'; ctx.fillRect(x, y, 11 * s, 16 * s); ctx.fillStyle = '#F4E3B5'; ctx.fillRect(x, y + 14 * s, 11 * s, 2 * s); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x + 3 * s, y + 14 * s, 5 * s, s / 2); }
  if(o?.skinPresente==='naruto'||o?.fundador==='naruto'){ctx.save();ctx.translate(x+5.5*s,y+14.5*s);ctx.scale(1.45*s,1.45*s);desenharNaruto(ctx,0,0,0);ctx.restore();return;}
  if(o?.supportSkin){ctx.save();ctx.translate(x+5.5*s,y+14.5*s);ctx.scale(1.45*s,1.45*s);const ok=drawSupportSkin(ctx,0,0,o.supportSkin,0);ctx.restore();if(ok)return;}
  if(o?.skinPresente==='kiss'){ctx.save();ctx.translate(x+5.5*s,y+14.5*s);ctx.scale(1.45*s,1.45*s);desenharKiss(ctx,0,0,0);ctx.restore();return;}
  const c = quadroHD(o, 0, 0), sm = ctx.imageSmoothingEnabled, k = (14.6 * s) / (BH + 3.5); // escala do pixel fino
  ctx.imageSmoothingEnabled = false; ctx.save(); ctx.beginPath(); ctx.rect(x, y, 11 * s, 16 * s); ctx.clip();
  ctx.drawImage(c, x + 5.5 * s - (4.5 + PADX) * k, y + 14.5 * s - (BH + PADY) * k, LW * k, LH * k);
  if(o?.festa){ctx.translate(x+5.5*s,y+14.5*s);ctx.scale(k*2,k*2);chapeuFesta(ctx,0,0,o.festa);}
  ctx.restore(); ctx.imageSmoothingEnabled = sm;
}
