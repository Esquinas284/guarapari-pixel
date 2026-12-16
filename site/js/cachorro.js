// Cachorros em alta definição: corpo montado por volumes (luz em cima, sombra embaixo), com pelagem e jeito próprios.
// Poses: trote, em pé, sentado e dormindo. Os quadros ficam guardados, então desenhar custa uma cópia de imagem.
const W = 42, H = 34, CHAO = 31, PX = 1 / 3, ESC = 4; // cada célula vale 1/3 de pixel do mapa
const CACHE = new Map();
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const hex = v => '#' + v.map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
// sombra puxa para o frio/avermelhado, luz puxa para o quente: pelo com mais vida do que só clarear e escurecer
const tom = (c, k) => { const v = rgb(c), a = k > 0 ? [255, 240, 205] : [58, 26, 28], f = Math.abs(k); return hex(v.map((n, i) => n + (a[i] - n) * f)); };

// Um jeito para cada morador do quintal: orelha, marcas e porte.
const RACAS = [
  { orelha: 'meia', mascara: 1, porte: 1 },                         // Caramelo: o clássico
  { orelha: 'caida', peito: 1, meias: 1, porte: .9 },               // Paçoca
  { orelha: 'pe', mancha: '#C68642', porte: .84 },                  // Pipoca
  { orelha: 'caida', mascara: 1, peito: 1, porte: .96 },            // Farofa
  { orelha: 'meia', meias: 1, porte: .86 },                         // Amendoim
  { orelha: 'pe', peito: 1, porte: .94 },                           // Biscoito
  { orelha: 'caida', fogo: 1, porte: .98 },                         // Torresmo: preto com marcas de fogo
  { orelha: 'caida', mancha: '#8A5A35', peito: 1, porte: .88 },     // Canjica
  { orelha: 'meia', mascara: 1, meias: 1, porte: 1 },               // Bolacha
  { orelha: 'pe', peito: 1, meias: 1, porte: .82 }];                // Quindim
export const racaDe = id => RACAS[((Number(id) || 0) % RACAS.length + RACAS.length) % RACAS.length];

function quadro(cor, id, pose, q, extra, acessorio) {
  const chave = [cor, id, pose, q, extra, acessorio].join('|'); let c = CACHE.get(chave); if (c) return c;
  const R = racaDe(id), K = R.porte, buf = new Array(W * H).fill(null);
  const sx = x => 19 + (x - 17) * K, sy = y => CHAO + (y - 27) * K; // tudo é pensado com o chão em y = 27
  const pele = (b, curto) => ({ l: tom(b, .34), c: b, d: tom(b, -.24), e: tom(b, -.42), curto });
  const base = pele(cor), longe = { l: tom(cor, -.2), c: tom(cor, -.28), d: tom(cor, -.4), e: tom(cor, -.5) };
  const claro = pele(R.fogo ? '#C07A3C' : tom(cor, .68)), escuro = pele(tom(cor, -.55)), contorno = tom(cor, -.74);
  const por = (x, y, v) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = v; };
  // volume: cápsula com raio variando; "separa" escurece a borda sobre o que já está desenhado
  const vol = (x1, y1, r1, x2, y2, r2, t, { separa = false, so = false } = {}) => {
    x1 = sx(x1); x2 = sx(x2); y1 = sy(y1); y2 = sy(y2); r1 *= K; r2 *= K;
    const dx = x2 - x1, dy = y2 - y1, m = dx * dx + dy * dy || 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / m)), cx = x1 + dx * k, cy = y1 + dy * k, r = r1 + (r2 - r1) * k, d = Math.hypot(x - cx, y - cy);
      if (so && !buf[y * W + x]) continue;
      if (d <= r) { const luz = (y - cy) / r * .85 + (x - cx) / r * .25; buf[y * W + x] = luz < -.42 ? t.l : luz > .52 ? t.d : t.c; }
      else if (separa && d <= r + .95 && buf[y * W + x]) buf[y * W + x] = t.e;
    }
  };
  const elo = (x, y, r, t, o) => vol(x, y, r, x, y, r, t, o);
  const perna = (x, y, px, py, t, pata, dobra = 0) => { const mx = (x + px) / 2 + dobra, my = (y + py) / 2; vol(x, y, 2.1, mx, my, 1.5, t); vol(mx, my, 1.5, px, py - 1, 1.2, t); vol(px, py - .7, 1.25, px + 1, py - .7, 1.15, pata); };
  const pataT = R.meias || R.fogo ? claro : base, pataL = R.meias || R.fogo ? { ...claro, l: claro.c, c: claro.d, d: claro.e } : longe;

  const cabeca = (x, y, { olho = 'aberto', boca = 0, orelha = 0 } = {}) => { // centro do crânio
    const orelhaCor = R.mascara || R.fogo ? escuro : R.mancha ? pele(R.mancha) : { l: tom(cor, -.1), c: tom(cor, -.26), d: tom(cor, -.4), e: tom(cor, -.5) };
    if (R.orelha === 'pe') vol(x - .2, y - 2.6, 1.7, x + .6, y - 6.6 + orelha, .5, longe); else vol(x + 1, y - 3, 1.4, x + 2, y - 4.4 + orelha, .9, longe); // orelha de trás
    vol(x - .2, y, 4.2, x + .9, y + .2, 3.8, base, { separa: true });
    if (R.mancha) vol(x + .4, y - 1.4, 2.3, x + 1.4, y - .6, 1.9, pele(R.mancha), { so: true });
    const foc = R.mascara ? escuro : R.peito || R.fogo ? claro : pele(tom(cor, .3));
    vol(x + 3, y + 1.3, 2.2, x + 6.1, y + 1.7, 1.55, foc);
    if (R.peito && !R.mascara) vol(x + 2.6, y - 3, .7, x + 3.4, y + .4, .8, claro, { so: true }); // risca na testa
    const ex = Math.round(sx(x + 2.1)), ey = Math.round(sy(y - .9));
    if (olho === 'aberto') { por(ex, ey, '#1A1214'); por(ex, ey + 1, '#1A1214'); por(ex + 1, ey, '#3A2418'); por(ex + 1, ey + 1, '#1A1214'); por(ex + 1, ey - 0, '#FFFFFF'); }
    else { por(ex, ey + 1, '#1A1214'); por(ex + 1, ey + 1, '#1A1214'); por(ex - 1, ey + (olho === 'feliz' ? 1 : 0), contorno); if (olho === 'feliz') { por(ex, ey, '#1A1214'); por(ex, ey + 1, base.c); } }
    if (R.fogo) { por(ex, ey - 2, claro.l); por(ex + 1, ey - 2, claro.c); }
    const nx = Math.round(sx(x + 7.2)), ny = Math.round(sy(y + .7)); for (const [a, b, v] of [[0, 0, '#20161A'], [-1, 0, '#20161A'], [0, 1, '#20161A'], [-1, -0, '#6B5560']]) por(nx + a, ny + b, v);
    for (let i = 0; i < 3; i++) por(nx - 2 - i, ny + 2 + (i === 2 ? -0 : 0), R.mascara ? '#160E0C' : contorno);
    if (boca) { const bx = nx - 2, by = ny + 3; por(bx, by, '#E8697D'); por(bx - 1, by, '#E8697D'); por(bx, by + 1, '#F58FA0'); por(bx - 1, by + 1, '#E8697D'); if (boca > 1) por(bx, by + 2, '#F58FA0'); }
    if (R.orelha === 'pe') { vol(x - 2, y - 2.6, 1.9, x - 2.2, y - 6.9 + orelha, .5, base, { separa: true }); vol(x - 1.8, y - 3, .7, x - 2, y - 5.4 + orelha, .3, pele('#E0A08C')); }
    else if (R.orelha === 'meia') { vol(x - 2, y - 3, 1.7, x - 2.9, y - 4.9 + orelha, 1.2, orelhaCor, { separa: true }); vol(x - 2.9, y - 4.9 + orelha, 1.1, x - 4.5, y - 2.7 + orelha, .8, orelhaCor); }
    else { vol(x - 2.1, y - 2.4, 1.6, x - 3.4, y + 2.4 + orelha, 1.7, orelhaCor, { separa: true }); }
    if (acessorio === 'gorro') { const v = pele('#D8343C'), b = pele('#F4F4F4'); vol(x - .6, y - 5, 2.5, x - 1.6, y - 7.4, 1.6, v); vol(x - 1.6, y - 7.4, 1.5, x - 4.4, y - 7.6, .8, v); elo(x - 5, y - 6.7, 1.15, b); vol(x - 3.1, y - 3.9, .9, x + 2.3, y - 4.1, .9, b); }
    if (acessorio === 'coroa') { const o = pele('#F2B632'); vol(x - 2.6, y - 4.5, .9, x + 2, y - 4.6, .9, o); for (const k of [-2.6, -.3, 2]) vol(x + k, y - 5, .6, x + k, y - 7, .5, o); por(sx(x - .3), sy(y - 4.6), '#E63946'); }
  };
  const colar = (x1, y1, x2, y2) => { if (acessorio === 'lenco') { const v = pele('#E63946'); vol(x1, y1, 1.1, x2, y2, 1.1, v, { so: true }); vol(x2 - 1.3, y2 + .2, 2, x2 - 1.9, y2 + 4, .5, v); por(sx(x2 - 1.4), sy(y2 + 1), '#FFE3E3'); por(sx(x1 - .2), sy(y1 + .6), '#FFE3E3'); }
    else if (extra !== 'rua') { vol(x1, y1, .8, x2, y2, .8, pele('#2E86C1'), { so: true }); por(sx(x2), sy(y2 + 1.2), '#FFD166'); } };
  const rabo = (x, y, b, alto = 1) => { const t = base; vol(x, y, 1.7, x - 3, y - 3.4 * alto, 1.4, t); vol(x - 3, y - 3.4 * alto, 1.4, x - 2 + b * 1.9, y - 7.2 * alto, 1, t); elo(x - 1.5 + b * 2.2, y - 7.7 * alto, .9, R.peito || R.meias ? claro : t); };

  if (pose === 'anda' || pose === 'pe') {
    const anda = pose === 'anda', f = q / 8 * Math.PI * 2, b = anda ? Math.abs(Math.sin(f)) * .8 : 0, pulso = anda ? Math.sin(f * 2) : 0;
    const passo = (x, fase, t, p, tras) => { const s = anda ? Math.cos(f + fase) : 0, u = anda ? Math.max(0, -Math.sin(f + fase)) : 0; perna(x, 17 - b, x + s * 3.6 + (tras ? -.4 : .2), 27 - u * 2.8, t, p, tras ? -1.2 + u * 1.6 : .5 + u); };
    passo(12, Math.PI, longe, pataL, 1); passo(23, 0, longe, pataL, 0);
    rabo(7.4, 13 - b, anda ? Math.sin(f) : [-1, 0, 1, 0][q % 4]);
    vol(10.3, 14.2 - b, 4.2, 21.6, 13.7 - b, 4.9, base);
    if (R.mancha) vol(13, 12.6 - b, 3.4, 16, 12.4 - b, 2.9, pele(R.mancha), { so: true });
    if (R.peito || R.fogo) vol(22.6, 15.8 - b, 3, 25, 13 - b, 2, claro, { so: true });
    vol(13, 17.3 - b, .8, 18, 17.6 - b, .9, { l: base.d, c: base.d, d: base.e }, { so: true });
    passo(10, 0, base, pataT, 1); passo(21, Math.PI, base, pataT, 0);
    vol(22, 12 - b, 3.9, 25.4, 8.3 - b, 3.3, base); if (R.peito) vol(25, 12.4 - b, 1.6, 26.4, 9.6 - b, 1.2, claro, { so: true });
    cabeca(27, 6.6 - b * .5, { olho: extra === 'pisca' ? 'fecha' : extra === 'feliz' ? 'feliz' : 'aberto', boca: anda || extra === 'lingua' || extra === 'feliz' ? 1 + q % 2 : 0, orelha: pulso * .5 }); colar(20.6, 8.8 - b, 25.4, 13.4 - b);
  } else if (pose === 'senta') {
    const b = [-1, 0, 1, 0][q % 4]; vol(8, 24.6, 1.6, 3.8, 24.4 - Math.abs(b) * .8, 1.3, base); vol(3.8, 24.4 - Math.abs(b) * .8, 1.3, 1.6, 22.4 + b * 1.6, .9, base);
    perna(21, 18, 22.2, 27, longe, pataL);
    vol(11.4, 21.4, 5, 19.6, 13.6, 4.4, base); if (R.mancha) vol(12, 17, 3, 15, 14.6, 2.6, pele(R.mancha), { so: true });
    if (R.peito || R.fogo) vol(21.4, 18, 2.4, 22.6, 12.5, 2.2, claro, { so: true });
    elo(11.6, 22.4, 4.3, base, { separa: true }); vol(13, 26.1, 1.2, 16.6, 26.2, 1.1, pataT);
    perna(18.8, 17.6, 19.6, 27, base, pataT);
    vol(19.6, 12.6, 3.9, 22, 8.2, 3.3, base);
    cabeca(23.4, 6.2, { olho: extra === 'pisca' ? 'fecha' : extra === 'feliz' ? 'feliz' : 'aberto', boca: extra === 'lingua' || extra === 'feliz' ? 1 + q % 2 : 0 }); colar(16.8, 10.2, 22.6, 13.6);
  } else { // dorme enroladinho, respirando
    const r = q % 2 ? .45 : 0; vol(6.6, 24.6, 1.7, 5, 21.4, 1.2, base); vol(10.4, 22.4 - r, 4.7 + r, 20.4, 22.7 - r * .5, 4.3 + r * .5, base); if (R.mancha) vol(12, 20, 3, 15.4, 19.6, 2.5, pele(R.mancha), { so: true });
    elo(11, 23.6, 3.4, base, { separa: true }); vol(12.4, 26, 1.1, 16, 26.2, 1.1, pataT); vol(20.4, 25.7, 1.4, 27, 26.1, 1.15, pataT); colar(20.6, 19.8, 22, 24.6);
    cabeca(24.6, 22.7, { olho: 'fecha', orelha: .4 });
  }
  // contorno fino na cor do próprio pelo
  const out = buf.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!buf[y * W + x] && ((x && buf[y * W + x - 1]) || (x < W - 1 && buf[y * W + x + 1]) || (y && buf[(y - 1) * W + x]) || (y < H - 1 && buf[(y + 1) * W + x]))) out[y * W + x] = contorno;
  c = document.createElement('canvas'); c.width = W * ESC; c.height = H * ESC; const g = c.getContext('2d');
  for (let i = 0; i < out.length; i++) if (out[i]) { g.fillStyle = out[i]; g.fillRect(i % W * ESC, Math.floor(i / W) * ESC, ESC, ESC); }
  CACHE.set(chave, c); if (CACHE.size > 420) CACHE.delete(CACHE.keys().next().value); return c;
}

// op: { id, pose:'pe'|'senta'|'dorme', feliz, acessorio, rua }
function escolher(cor, t, moving, op) {
  const id = Number(op.id) || 0, u = t + id * 1.7, pose = moving ? 'anda' : op.pose || 'pe', ciclo = u % 5.2;
  const q = pose === 'anda' ? Math.floor(u * 13) % 8 : pose === 'dorme' ? Math.floor(u * .8) % 2 : Math.floor(u * (op.feliz ? 14 : 5)) % 4;
  const extra = pose === 'anda' || pose === 'dorme' ? (op.rua ? 'rua' : '') : op.feliz ? 'feliz' : ciclo < .16 ? 'pisca' : op.rua ? 'rua' : ciclo > 3 ? 'lingua' : '';
  return quadro(cor, id, pose, q, extra, op.acessorio || '');
}
// (x, y): mesmo ponto de sempre, com as patas em y + 2
export function desenharDog(P, x, y, cor, t = 0, moving = false, dir = 1, op = {}) {
  const ctx = P.ctx; if (!ctx || typeof document === 'undefined') { P(x - 2, y - 1, 5, 2, cor); return; }
  const c = escolher(cor, t, moving, op), w = W * PX, h = H * PX, X = Math.round((x - 19 * PX) * 3) / 3, Y = Math.round((y + 2 - CHAO * PX) * 3) / 3, K = racaDe(op.id).porte;
  ctx.fillStyle = 'rgba(16,30,34,.26)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 4.5 * K, 1.1, 0, 0, 7); ctx.fill();
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  if (dir < 0) { ctx.save(); ctx.translate(x * 2, 0); ctx.scale(-1, 1); ctx.drawImage(c, X, Y, w, h); ctx.restore(); } else ctx.drawImage(c, X, Y, w, h);
  ctx.imageSmoothingEnabled = sm;
  if (op.feliz) for (let i = 0; i < 3; i++) { const k = (t * .7 + i / 3) % 1, a = x + Math.sin(i * 2.1 + t * 2) * 4, b = y - 7 - k * 8; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#FF5D73'; ctx.fillRect(a - 1, b, 1, 1); ctx.fillRect(a + .6, b, 1, 1); ctx.fillRect(a - 1, b + .7, 2.6, .8); ctx.fillRect(a - .3, b + 1.5, 1.2, .7); ctx.globalAlpha = 1; }
  else if (op.pose === 'dorme' && !moving) { const k = (t * .4 + (op.id || 0) * .3) % 1, a = x + dir * 5 + k * 2, b = y - 4 - k * 6; ctx.globalAlpha = .9 * (1 - k); ctx.fillStyle = '#FFFFFF'; for (const [i, j, m] of [[0, 0, 1.8], [.9, .6, .6], [.3, 1.2, .6], [0, 1.8, 1.8]]) ctx.fillRect(a + i, b + j, m, .6); ctx.globalAlpha = 1; }
}
// retrato grande e vivo para as telas (canvas de 126 x 102)
export function retratoDog(cv, cor, t = 0, op = {}) { const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(escolher(cor, t, false, op), 0, 0, cv.width, cv.height); }
