// O boneco de Guarapari Pixel (7 x 13 px): o mesmo desenho no mapa, nas fichas, nos cards e no jogo.
// Visual = pele, cabelo (cor e estilo), barba, camisa e estampa, short, tênis, chapéu, óculos, acessório e fantasia/uniforme.
// O visual vira um código curto ("VISUAL GPK7Q2M9A") que o morador comenta no Instagram para todo mundo ver.
import { PROF, SETORES } from './config.js';
import { rng, pick, hashStr } from './util.js';

export const OPC = {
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
export const NOME_OPC = {
  hs: { curto: 'Curto', longo: 'Longo', coque: 'Coque', moicano: 'Moicano', careca: 'Careca', cacheado: 'Cacheado', blackpower: 'Black power', trancas: 'Tranças' },
  barba: { nenhuma: 'Sem barba', bigode: 'Bigode', barba: 'Barba' },
  estampa: { lisa: 'Lisa', listrada: 'Listrada', florida: 'Florida', regata: 'Regata' },
  hatT: { nenhum: 'Nada', bone: 'Boné', palha: 'Chapéu de palha', tiara: 'Tiara', gorro: 'Gorro', flor: 'Flor' },
  oculos: { nenhum: 'Sem óculos', escuros: 'Escuros', grau: 'De grau' },
  acc: { nenhum: 'Nada', colar: 'Colar', mochila: 'Mochila', prancha: 'Prancha' },
  fantasia: { nenhuma: 'Roupa normal', batman: 'Batman', tartaruga: 'Tartaruga ninja', policial: 'Policial', medico: 'Jaleco', bombeiro: 'Bombeiro', salvavidas: 'Salva-vidas',
    chef: 'Chef', obra: 'Obra', gari: 'Gari', prefeito: 'Terno', pescador: 'Pescador', astronauta: 'Astronauta', mulhermaravilha: 'Heroína' },
};
const ORDEM = ['skin', 'hair', 'hs', 'barba', 'shirt', 'estampa', 'pants', 'shoes', 'hatT', 'hatColor', 'oculos', 'acc', 'fantasia'];
export const lookPadrao = () => ({ skin: OPC.skin[3], hair: OPC.hair[0], hs: 'curto', barba: 'nenhuma', shirt: OPC.shirt[4], estampa: 'lisa', pants: OPC.pants[0], shoes: OPC.shoes[0], hatT: 'nenhum', hatColor: OPC.hatColor[0], oculos: 'nenhum', acc: 'nenhum', fantasia: 'nenhuma', ph: 0 });

// ---------- código do visual (base 36 com dígito verificador) ----------
const A36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export function codigoVisual(o) {
  let n = 0;
  for (const k of ORDEM) { const i = Math.max(0, OPC[k].indexOf(o[k])); n = n * OPC[k].length + i; }
  let s = ''; do { s = A36[n % 36] + s; n = Math.floor(n / 36); } while (n > 0);
  s = s.padStart(8, '0');
  const ck = [...s].reduce((a, c, i) => a + A36.indexOf(c) * (i + 1), 0) % 36;
  return 'GP' + s + A36[ck];
}
export function lerCodigo(cod) {
  const s0 = String(cod || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^GP/, '');
  if (s0.length !== 9) return null;
  const s = s0.slice(0, 8), ck = [...s].reduce((a, c, i) => a + A36.indexOf(c) * (i + 1), 0) % 36;
  if (A36[ck] !== s0[8]) return null;
  let n = 0; for (const c of s) { const v = A36.indexOf(c); if (v < 0) return null; n = n * 36 + v; }
  const o = {};
  for (const k of [...ORDEM].reverse()) { const L = OPC[k].length; o[k] = OPC[k][n % L]; n = Math.floor(n / L); }
  return n === 0 ? { ...o, ph: 0 } : null;
}

// ---------- visual padrão de cada morador (pela profissão, com cabelo e pele sorteados pelo @) ----------
export function visualDoMorador(m) {
  if (m.v) { const o = lerCodigo(m.v); if (o) return { ...o, ph: (hashStr(m.u) % 600) / 100 }; }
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
  if (m.s === 'ilha_rasa') o.fantasia = 'preso';
  return o;
}

// ---------- desenho ----------
// (x, y) = os pés do boneco (centro embaixo). P(x, y, w, h, cor) pinta em px do mundo.
export function desenharBoneco(P, x, y, o, t = 0, { walk = false, flip = false, corte = null, step: st = null, bob: bb = null } = {}) {
  const X = Math.round(x) - 3, Y = Math.round(y) - 13;
  const ph = o.ph || 0, step = st ?? (walk ? (Math.sin(t * 14 + ph) > 0 ? 1 : -1) : 0), bob = bb ?? (walk && Math.sin(t * 28 + ph) > 0 ? 1 : 0);
  const Q = corte == null ? P : (px, py, w, h, c) => { if (py < corte) P(px, py, w, Math.min(h, corte - py), c); };
  const p = (cx, cy, w, h, c) => Q(X + (flip ? 7 - cx - w : cx), Y + cy - bob, w, h, c);
  const f = o.fantasia || 'nenhuma';
  let skin = o.skin, shirt = o.shirt, pants = o.pants, shoes = o.shoes, hair = o.hair, hs = o.hs, hatT = o.hatT, hatC = o.hatColor;
  // uniformes e fantasias
  const U = {
    policial: { shirt: '#2C5FA8', pants: '#1A2A4A', shoes: '#1B1B1B', hatT: 'quepe', hatC: '#1A2A4A' },
    medico: { shirt: '#F2F2F2', pants: '#8ECAE6' }, bombeiro: { shirt: '#C0392B', pants: '#C0392B', hatT: 'capacete', hatC: '#FFD166', shoes: '#1B1B1B' },
    salvavidas: { shirt: '#FF3C38', pants: '#FFD166', hatT: 'bone', hatC: '#FFD166' }, chef: { shirt: '#F2F2F2', pants: '#3B3A40', hatT: 'chef', hatC: '#FFFFFF' },
    obra: { shirt: '#FF8C42', pants: '#1A5276', hatT: 'capacete', hatC: '#FFD166', shoes: '#5D4037' }, gari: { shirt: '#FF8C42', pants: '#FF8C42', hatT: 'bone', hatC: '#FF8C42' },
    prefeito: { shirt: '#2C3E50', pants: '#2C3E50', shoes: '#1B1B1B' }, pescador: { shirt: '#FFD166', pants: '#27AE60', hatT: 'palha', hatC: '#E8C9A0' },
    preso: { shirt: '#FF8C42', pants: '#FF8C42' }, astronauta: { shirt: '#F2F2F2', pants: '#F2F2F2', shoes: '#9AA3AD' },
    batman: { shirt: '#4A4A58', pants: '#2B2B3A', shoes: '#1B1B1B' }, tartaruga: { skin: '#4C9A2A', shirt: '#4C9A2A', pants: '#4C9A2A', shoes: '#4C9A2A' },
    mulhermaravilha: { shirt: '#C0392B', pants: '#1A3A6B', shoes: '#C0392B' },
  }[f];
  if (U) ({ shirt = shirt, pants = pants, shoes = shoes, skin = skin, hatT = hatT, hatC = hatC } = U);
  // capa (atrás)
  if (f === 'batman') { p(0, 5, 1, 7, '#141418'); p(6, 5, 1, 7, '#141418'); p(1, 11, 5, 1, '#141418'); }
  if (f === 'mulhermaravilha') { p(0, 5, 1, 6, '#C0392B'); p(6, 5, 1, 6, '#C0392B'); }
  if (o.acc === 'prancha') { p(6, 1, 2, 10, '#FFD166'); p(6, 4, 2, 1, '#E63946'); }
  // sombra
  P(X, Y + 13, 7, 1, 'rgba(0,0,0,.22)');
  // pernas e tênis
  const pl = step > 0 ? 1 : 0, pr = step < 0 ? 1 : 0;
  p(2, 9, 1, 3 - pl, pants); p(4, 9, 1, 3 - pr, pants); p(2, 9, 3, 1, pants);
  p(1 + (pl ? 0 : 1), 12 - pl, 2, 1, shoes); p(4 - (pr ? 0 : 0), 12 - pr, 2, 1, shoes);
  // tronco e braços
  const braco = o.estampa === 'regata' && !U ? skin : shirt;
  p(1, 5, 5, 4, shirt);
  p(0, 5 + (step > 0 ? 1 : 0), 1, 3, braco); p(6, 5 + (step < 0 ? 1 : 0), 1, 3, braco);
  p(0, 8 + (step > 0 ? 1 : 0), 1, 1, skin); p(6, 8 + (step < 0 ? 1 : 0), 1, 1, skin);
  if (!U) {
    if (o.estampa === 'listrada') { p(1, 6, 5, 1, 'rgba(255,255,255,.55)'); p(1, 8, 5, 1, 'rgba(255,255,255,.55)'); }
    if (o.estampa === 'florida') { p(2, 6, 1, 1, '#FFD166'); p(4, 7, 1, 1, '#F7B2AD'); p(1, 8, 1, 1, '#FFFFFF'); p(5, 5, 1, 1, '#FFFFFF'); }
    if (o.estampa === 'regata') { p(1, 5, 1, 1, skin); p(5, 5, 1, 1, skin); }
  }
  // detalhes dos uniformes no peito
  if (f === 'batman') { p(2, 6, 3, 1, '#FFD166'); p(3, 7, 1, 1, '#FFD166'); p(1, 8, 5, 1, '#FFD166'); }
  if (f === 'policial') { p(2, 6, 1, 1, '#FFD166'); p(4, 5, 1, 4, '#1A2A4A'); }
  if (f === 'medico') { p(3, 5, 1, 4, '#D0D0D0'); p(2, 6, 1, 1, '#2E86C1'); p(4, 6, 1, 1, '#2E86C1'); p(1, 9, 5, 1, '#F2F2F2'); }
  if (f === 'bombeiro' || f === 'obra' || f === 'gari') { p(1, 7, 5, 1, '#F2F2F2'); }
  if (f === 'salvavidas') { p(2, 6, 3, 1, '#FFFFFF'); }
  if (f === 'prefeito') { p(3, 5, 1, 3, '#FFFFFF'); p(3, 6, 1, 2, '#C0392B'); p(1, 5, 1, 4, '#27AE60'); p(2, 7, 1, 1, '#FFD166'); }
  if (f === 'preso') { p(1, 6, 5, 1, '#1B1B1B'); p(1, 8, 5, 1, '#1B1B1B'); }
  if (f === 'pescador') { p(1, 5, 5, 1, '#27AE60'); }
  if (f === 'tartaruga') { p(1, 5, 5, 4, '#8A5A35'); p(2, 6, 3, 2, '#C9A15A'); p(1, 9, 5, 1, '#5A3A22'); }
  if (f === 'astronauta') { p(2, 6, 3, 1, '#2E86C1'); p(3, 7, 1, 1, '#E63946'); }
  if (f === 'mulhermaravilha') { p(1, 5, 5, 1, '#FFD166'); p(2, 6, 3, 1, '#FFD166'); }
  if (o.acc === 'mochila') { p(0, 5, 1, 4, '#8E3B46'); p(6, 5, 1, 4, '#8E3B46'); }
  if (o.acc === 'colar') { p(2, 5, 3, 1, '#FFD166'); }
  // cabeça
  p(1, 1, 5, 4, skin); p(3, 5, 1, 0, skin);
  const olho = f === 'tartaruga' ? '#FFFFFF' : '#1B1B1B';
  p(2, 3, 1, 1, olho); p(4, 3, 1, 1, olho);
  if (o.barba === 'bigode' && !U) p(2, 4, 3, 1, hair);
  if (o.barba === 'barba' && !U) { p(1, 3, 1, 2, hair); p(5, 3, 1, 2, hair); p(2, 4, 3, 1, hair); }
  // cabelo
  if (f === 'batman') { p(1, 0, 5, 3, '#1B1B1B'); p(1, -1, 1, 1, '#1B1B1B'); p(5, -1, 1, 1, '#1B1B1B'); p(2, 2, 1, 1, '#FFFFFF'); p(4, 2, 1, 1, '#FFFFFF'); p(2, 3, 3, 1, skin); }
  else if (f === 'tartaruga') { p(1, 2, 5, 1, '#FF8C42'); p(0, 2, 1, 1, '#FF8C42'); p(-1, 3, 1, 1, '#FF8C42'); p(2, 2, 1, 1, '#FFFFFF'); p(4, 2, 1, 1, '#FFFFFF'); p(2, 4, 3, 1, '#2F6B1F'); }
  else if (f === 'astronauta') { p(0, 0, 7, 6, '#F2F2F2'); p(1, 1, 5, 3, '#2E86C1'); p(2, 1, 1, 1, '#8ECAE6'); }
  else {
    if (hs === 'curto') { p(1, 0, 5, 1, hair); p(1, 1, 1, 1, hair); p(5, 1, 1, 1, hair); }
    if (hs === 'longo') { p(1, 0, 5, 1, hair); p(0, 1, 1, 5, hair); p(6, 1, 1, 5, hair); p(1, 1, 1, 2, hair); p(5, 1, 1, 2, hair); }
    if (hs === 'coque') { p(1, 0, 5, 1, hair); p(2, -1, 3, 1, hair); p(3, -2, 1, 1, hair); }
    if (hs === 'moicano') { p(3, -1, 1, 2, hair); p(2, 0, 3, 1, hair); }
    if (hs === 'cacheado') { p(0, 0, 7, 2, hair); p(1, -1, 5, 1, hair); p(0, 2, 1, 2, hair); p(6, 2, 1, 2, hair); p(2, 0, 1, 1, 'rgba(255,255,255,.15)'); }
    if (hs === 'blackpower') { p(-1, -1, 9, 3, hair); p(0, -2, 7, 1, hair); p(-1, 2, 1, 2, hair); p(7, 2, 1, 2, hair); }
    if (hs === 'trancas') { p(1, 0, 5, 1, hair); p(0, 1, 1, 6, hair); p(6, 1, 1, 6, hair); p(0, 7, 1, 1, '#FFD166'); p(6, 7, 1, 1, '#FFD166'); }
    if (f === 'mulhermaravilha') p(1, 0, 5, 1, '#FFD166');
  }
  // chapéus
  if (hatT === 'bone') { p(1, -1, 5, 2, hatC); p(5, 1, 2, 1, hatC); }
  if (hatT === 'palha') { p(-1, 0, 9, 1, hatC); p(1, -1, 5, 1, hatC); p(1, 0, 5, 1, '#8A5A35'); }
  if (hatT === 'tiara') p(1, 0, 5, 1, hatC);
  if (hatT === 'gorro') { p(1, -1, 5, 2, hatC); p(3, -2, 1, 1, '#FFFFFF'); }
  if (hatT === 'flor') { p(5, 0, 2, 2, hatC); p(5, 0, 1, 1, '#FFFFFF'); }
  if (hatT === 'quepe') { p(1, -1, 5, 2, hatC); p(1, 1, 5, 1, '#1B1B1B'); p(3, -1, 1, 1, '#FFD166'); }
  if (hatT === 'capacete') { p(1, -1, 5, 2, hatC); p(0, 1, 7, 1, hatC); }
  if (hatT === 'chef') { p(1, -3, 5, 4, '#FFFFFF'); p(1, 1, 5, 1, '#E0E0E0'); }
  // óculos
  if (o.oculos === 'escuros' && f !== 'batman' && f !== 'astronauta') p(1, 3, 5, 1, '#111111');
  if (o.oculos === 'grau' && f !== 'batman' && f !== 'astronauta') { p(1, 2, 2, 2, 'rgba(20,20,20,.55)'); p(4, 2, 2, 2, 'rgba(20,20,20,.55)'); p(2, 3, 1, 1, olho); p(4, 3, 1, 1, olho); }
}

// ---------- versão em alta: contorno, luz e sombra (cache por visual e quadro da animação) ----------
const SC = 4, PADX = 2, PADY = 4, LW = 11, LH = 18; // canvas lógico 11x18 (x de -2 a 8, y de -4 a 13), 4 subpixels por pixel
const CACHE = new Map();
const chave = o => ORDEM.map(k => o[k]).join('|') + '|' + (o.hat || '') + (o.tie || '');
function ajusta(r, g, b, k) { return k > 0 ? [r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k] : [r * (1 + k), g * (1 + k), b * (1 + k)]; }
function quadroHD(o, step, bob) {
  const key = chave(o) + step + bob;
  let c = CACHE.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = LW * SC; c.height = LH * SC;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  // desenha sem a sombra do chão (ela entra depois, macia)
  const Pc = (x, y, w, h, col) => { if (col.startsWith('rgba(0,0,0')) return; g.fillStyle = col; g.fillRect((x + PADX) * SC, (y + PADY) * SC, w * SC, h * SC); };
  desenharBoneco(Pc, 3, 13, o, 0, { step, bob });
  const W = c.width, H = c.height, img = g.getImageData(0, 0, W, H), d = img.data, out = new Uint8ClampedArray(d);
  const A = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[(y * W + x) * 4 + 3]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, a = d[i + 3];
    if (a < 40) { // contorno escuro de 1 subpixel em volta de tudo
      if (A(x - 1, y) > 200 || A(x + 1, y) > 200 || A(x, y - 1) > 200 || A(x, y + 1) > 200) { out[i] = 18; out[i + 1] = 16; out[i + 2] = 30; out[i + 3] = 215; }
      continue;
    }
    // volume: luz por cima, sombra por baixo e à direita (perto da borda de cada forma)
    let k = 0;
    if (A(x, y - 2) < 40) k += 0.22; else if (A(x, y - 3) < 40) k += 0.1;
    if (A(x, y + 2) < 40) k -= 0.22; if (A(x + 2, y) < 40) k -= 0.14; if (A(x - 2, y) < 40) k += 0.06;
    if (k) { const [r2, g2, b2] = ajusta(d[i], d[i + 1], d[i + 2], k); out[i] = r2; out[i + 1] = g2; out[i + 2] = b2; }
  }
  img.data.set(out); g.putImageData(img, 0, 0);
  // brilho nos olhos e na cabeça
  CACHE.set(key, c); if (CACHE.size > 4000) CACHE.delete(CACHE.keys().next().value);
  return c;
}
// (x, y) = pés no mundo; desenha no contexto já transformado (px do mundo)
export function desenharBonecoHD(ctx, x, y, o, t = 0, { walk = false, corte = null } = {}) {
  const ph = o.ph || 0, step = walk ? (Math.sin(t * 14 + ph) > 0 ? 1 : -1) : 0, bob = walk && Math.sin(t * 28 + ph) > 0 ? 1 : 0;
  const X = Math.round(x) - 3 - PADX, Y = Math.round(y) - 13 - PADY;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; // sombra macia no chão
  if (corte == null) { ctx.fillRect(X + PADX + 0.5, Y + PADY + 13, 6, 1); ctx.fillRect(X + PADX + 1, Y + PADY + 13.5, 5, 0.5); }
  const c = quadroHD(o, step, bob);
  if (corte == null) ctx.drawImage(c, X, Y, LW, LH);
  else { const hh = Math.min(LH, corte - Y); if (hh > 0) ctx.drawImage(c, 0, 0, LW * SC, Math.round(hh * SC), X, Y, LW, Math.round(hh * SC) / SC); }
}

// retrato quadrado (fichas, álbum, cards): o boneco em alta, num fundo de céu e areia
export function retrato(ctx, x, y, s, o, fundo = true) {
  if (fundo) { ctx.fillStyle = '#8ECAE6'; ctx.fillRect(x, y, 11 * s, 16 * s); ctx.fillStyle = '#F4E3B5'; ctx.fillRect(x, y + 14 * s, 11 * s, 2 * s); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x + 3 * s, y + 14 * s, 5 * s, s / 2); }
  const c = quadroHD(o, 0, 0), sm = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false; ctx.save(); ctx.beginPath(); ctx.rect(x, y, 11 * s, 16 * s); ctx.clip();
  ctx.drawImage(c, x + (6 - 3 - PADX) * s, y + (15 - 13 - PADY) * s, LW * s, LH * s);
  ctx.restore(); ctx.imageSmoothingEnabled = sm;
}
