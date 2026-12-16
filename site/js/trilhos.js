// Obras do prefeito Paulo: VLT das praias (trilho no calçadão) e trenzinho turístico (Rodovia do Sol até o Centro).
import { rodoviaInicio } from './world.js';
const TS = 8, lerp = (a, b, k) => a + (b - a) * k, limite = (v, a, b) => Math.max(a, Math.min(b, v));
export const TUNEL = [82, 95]; // linhas do mapa em que o VLT passa por baixo do Morro da Pescaria
const ESTACOES = [['setiba', 'Setiba', 34], ['santa-monica', 'Santa Mônica', 54], ['perocao', 'Perocão', 77], ['praia-do-morro', 'Praia do Morro', 111],
  ['castanheiras', 'Centro · Castanheiras', 149], ['areia-preta', 'Radium · Areia Preta', 157], ['enseada-azul', 'Enseada Azul', 177], ['meaipe', 'Meaípe', 204]];

function medir(pts) { let s = 0; pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y); p.s = s; }); return s; }
export function trilhoVLT(w) {
  const bruto = y => w.coast[limite(y, 0, w.coast.length - 1)] * TS - 1;
  const suave = y => { let n = 0, t = 0; for (let d = -4; d <= 4; d++) { const k = 5 - Math.abs(d); t += bruto(y + d) * k; n += k; } return t / n; };
  const a = TUNEL[0] - 2, b = TUNEL[1] + 3, xa = suave(a), xb = suave(b), pts = [];
  for (let y = 31; y <= 207; y++) pts.push({ x: y > a && y < b ? lerp(xa, xb, (y - a) / (b - a)) : suave(y), y: y * TS + 4 });
  medir(pts); return pts;
}
// x do trilho em cada linha do mapa; perto das estações, a plataforma também ocupa espaço.
const guardado = new WeakMap();
export function ladoDoTrilho(w, ty, folga = 6) {
  let v = guardado.get(w); if (!v) guardado.set(w, v = trilhoVLT(w)); const p = v.find(q => q.y >= ty * TS) || v.at(-1);
  return p.x + folga + (ESTACOES.some(e => Math.abs(e[2] - ty) < 3.5) ? 12 : 0);
}
export function afastarDoTrilho(w) { for (const p of w.palms) p.x = Math.max(p.x, (ladoDoTrilho(w, p.y, 7) - 4) / TS); return w; }
// Volta completa: desce a rodovia, entra no Centro, passa na igreja e no Radium e sobe de novo.
export function rotaTrem() {
  const faixa = (y, l) => (rodoviaInicio(y) + l + .5) * TS, pts = [], canto = (x, y) => pts.push({ x, y });
  for (let y = 12; y <= 148; y++) canto(faixa(y, 3), y * TS + 4);
  canto(faixa(148, 3) + 5, 1200); canto(341, 1201); canto(346, 1206); canto(346, 1291); canto(351, 1297); canto(458, 1297);
  canto(463, 1293); canto(463, 1289); canto(458, 1285); canto(faixa(160, 0) + 5, 1285);
  for (let y = 159; y >= 12; y--) canto(faixa(y, 0), y * TS + 4);
  canto(faixa(11, 1), 91); canto(faixa(11, 2), 91); pts.push({ ...pts[0] });
  medir(pts); return pts;
}

export class Linha {
  constructor({ id, nome, emoji, pts, fechada = false, paradas, v, vPasseio }) {
    Object.assign(this, { id, nome, emoji, pts, fechada, v, vPasseio }); this.L = pts.at(-1).s;
    this.paradas = paradas.map(p => ({ ...p, s: p.s ?? this.sDe(p.perto) }));
    this.dir = 1; this.s = this.paradas[0].s; this.vel = 0; this.espera = 3; this.viagem = null; this.t = null; this.feita = this.paradas[0].id;
  }
  sDe(q) { let m = 0, d = Infinity; for (const p of this.pts) { const k = Math.hypot(p.x - q.x, p.y - q.y); if (k < d) { d = k; m = p.s; } } return m; }
  volta(s) { return this.fechada ? ((s % this.L) + this.L) % this.L : limite(s, 0, this.L); }
  pos(s) {
    s = this.volta(s);
    let a = 0, b = this.pts.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.pts[m].s <= s) a = m; else b = m; }
    const p = this.pts[a], q = this.pts[b], k = q.s > p.s ? (s - p.s) / (q.s - p.s) : 0;
    return { x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), ang: Math.atan2(q.y - p.y, q.x - p.x) };
  }
  falta(s) { const d = (s - this.s) * this.dir; return this.fechada ? ((d % this.L) + this.L) % this.L : d; }
  // O trem vem buscar quem chamou: aparece poucos metros antes da parada, já no sentido certo.
  chamar(origem, destino) {
    const a = this.paradas.find(p => p.id === origem), b = this.paradas.find(p => p.id === destino);
    if (!a || !b || a === b || this.viagem) return false;
    this.dir = this.fechada ? 1 : Math.sign(b.s - a.s);
    const antes = this.falta(a.s);
    if (!(antes >= 0 && antes < 170)) this.s = this.volta(a.s - this.dir * (this.fechada ? 70 : 110));
    this.espera = 0; this.vel = this.v; this.viagem = { origem: a, destino: b, fase: 'vindo' }; return true;
  }
  cancelar() { this.viagem = null; this.espera = 2; }
  passo(t) { // uma vez por quadro, venha a chamada do jogo ou do desenho
    if (this.t === t) return; const dt = this.t == null ? 0 : limite(t - this.t, 0, .1); this.t = t; if (!dt) return;
    const V = this.viagem;
    if (this.espera > 0) { this.espera -= dt; this.vel = 0; if (this.espera <= 0 && V?.fase === 'embarque') V.fase = 'viagem'; return; }
    if (V?.fase === 'chegou') return;
    let alvo, parada;
    if (V) { parada = V.fase === 'vindo' ? V.origem : V.destino; alvo = Math.max(0, this.falta(parada.s)); }
    else { alvo = Infinity; for (const p of this.paradas) { if (p.id === this.feita) continue; const d = this.falta(p.s); if (d >= 0 && d < alvo) { alvo = d; parada = p; } }
      if (!parada) { this.dir *= -1; return; } }
    const max = Math.min(V?.fase === 'viagem' ? this.vPasseio : V ? this.v * 1.8 : this.v, Math.sqrt(120 * alvo) + 3);
    this.vel += (max - this.vel) * Math.min(1, dt * (max < this.vel ? 9 : 1.8));
    const anda = Math.min(alvo, this.vel * dt); this.s = this.volta(this.s + this.dir * anda);
    if (alvo - anda < .6) {
      this.s = parada.s; this.vel = 0; this.feita = parada.id; this.espera = 3;
      if (V?.fase === 'vindo') { V.fase = 'embarque'; this.espera = 1.1; }
      else if (V) V.fase = 'chegou';
      else if (!this.fechada) { if (parada === this.paradas[0]) this.dir = 1; else if (parada === this.paradas.at(-1)) this.dir = -1; }
    }
  }
}
export function criarLinhas(w) {
  const v = trilhoVLT(w), t = rotaTrem();
  const vlt = new Linha({ id: 'vlt', nome: 'VLT das Praias', emoji: '🚊', pts: v, v: 46, vPasseio: 96,
    paradas: ESTACOES.map(([id, nome, y]) => { const p = v.find(q => q.y >= y * TS + 4); return { id, nome, s: p.s, x: p.x + 9, y: p.y + 2 }; }) });
  const desce = y => { const p = t.find(q => q.y >= y * TS); return { s: p.s, x: p.x + 9, y: p.y }; };
  const trem = new Linha({ id: 'trem', nome: 'Trenzinho Turístico', emoji: '🚂', pts: t, fechada: true, v: 24, vPasseio: 62, paradas: [
    { id: 'entrada', nome: 'Entrada da cidade', ...desce(13) }, { id: 'monica', nome: 'Santa Mônica', ...desce(59.5) },
    { id: 'morro', nome: 'Praia do Morro · Câmara', ...desce(100) }, { id: 'igreja', nome: 'Igreja de 1677', perto: { x: 341, y: 1201 }, x: 354, y: 1202 },
    { id: 'radium', nome: 'Radium Hotel', perto: { x: 458, y: 1285 }, x: 450, y: 1277 }] });
  return { vlt, trem };
}
// O trenzinho ocupa a pista: os carros de trás freiam e os da frente aceleram para dar passagem.
export function tremNoTransito(trem, traffic) {
  const cars = traffic?.state?.cars; if (!cars) return;
  let blocos = traffic.blocosTrem;
  if (!blocos) { blocos = traffic.blocosTrem = [0, 1, 2, 3].map(i => ({ id: 'trem' + i, fixo: true, lane: -1, dir: 1, y: -999, v: 0, max: 0 })); cars.push(...blocos); }
  const q = trem.pos(trem.s), naPista = Math.abs(Math.sin(q.ang)) > .9 && q.x < 285, dir = Math.sin(q.ang) > 0 ? 1 : -1, lane = dir > 0 ? 3 : 0;
  blocos.forEach((b, i) => { b.lane = naPista ? lane : -1; b.dir = dir; b.y = trem.pos(trem.s - i * 16).y; });
  for (const c of cars) if (!c.fixo) { const d = (c.y - q.y) * dir; c.pressa = naPista && c.lane === lane && d > -2 && d < 190 ? trem.vel + 16 : 0; }
}

// ---------- desenho fixo (entra no mapa uma vez só) ----------
export function pintarTrilhos(ctx, w, P, texto) {
  const pts = trilhoVLT(w), R = (x, y, a, b, c) => P(ctx, x, y, a, b, c), tun = p => p.y >= TUNEL[0] * TS && p.y < (TUNEL[1] + 1) * TS;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (tun(a)) continue;
    for (let k = 0; k < 8; k++) { const x = Math.round(lerp(a.x, b.x, k / 8) * 2) / 2, y = a.y + k;
      R(x - 4, y, 8, 1, k === 0 ? '#A9A39A' : '#B9B3A8'); R(x - 4, y, .5, 1, '#8D877D'); R(x + 3.5, y, .5, 1, '#8D877D');
      if (k % 4 === 1) R(x - 3, y, 6, 1, '#8F897F');
      R(x - 2.5, y, 1, 1, '#4C535B'); R(x + 1.5, y, 1, 1, '#4C535B'); R(x - 2.5, y, .5, 1, '#C7CED4'); R(x + 1.5, y, .5, 1, '#C7CED4'); } }
  for (const [y, cima] of [[TUNEL[0], true], [TUNEL[1] + 1, false]]) { const p = pts.find(q => q.y >= y * TS), x = Math.round(p.x), yy = p.y - 4; // bocas do túnel
    const z = cima ? yy - 1 : yy - 13; R(x - 9, z, 18, 14, '#6F7069'); R(x - 9, z, 18, 2, '#A5A69C'); R(x - 8, z + 2, 2, 12, '#85867D'); R(x + 6, z + 2, 2, 12, '#85867D');
    R(x - 5, z + 3, 10, 11, '#14191F'); R(x - 4, z + 2, 8, 1, '#14191F'); R(x - 7, z - 7, 15, 7, '#123B52'); texto(ctx, 'VLT', x - 5, z - 6, '#FFD166'); }
  for (const i of [0, pts.length - 1]) { const p = pts[i]; R(p.x - 4, p.y + (i ? 2 : -3), 8, 3, '#C8553D'); R(p.x - 4, p.y + (i ? 3 : -2), 8, 1, '#FFFFFF'); }
  for (const [, , y] of ESTACOES) { const p = pts.find(q => q.y >= y * TS + 4), x = Math.round(p.x) + 5, yy = p.y - 13; // plataforma coberta do lado da areia
    R(x, yy + 3, 9, 25, 'rgba(20,35,45,.22)'); R(x, yy, 8, 26, '#D6D2C6'); R(x, yy, 1, 26, '#FFD166'); R(x + 7, yy, 1, 26, '#A8A396'); for (let k = 2; k < 26; k += 4) R(x + 2, yy + k, 5, .5, '#BDB8AB');
    R(x + 5, yy - 3, 1, 11, '#37505F'); R(x + 1, yy - 5, 9, 6, '#178F87'); R(x + 1, yy - 5, 9, 1.5, '#53C9BE'); R(x + 1, yy + 1, 9, .5, '#0E5F5A');
    R(x + 3, yy + 5, 4, 2, '#8A5A35'); R(x + 3, yy + 7, 1, 1, '#5A3A22'); R(x + 6, yy + 7, 1, 1, '#5A3A22');
    R(x + 1, yy - 12, 13, 7, '#123B52'); R(x + 1, yy - 12, 13, .5, '#FFD166'); texto(ctx, 'VLT', x + 2, yy - 11, '#FFD166'); }
  // paradas do trenzinho: placa na calçada
  const placas = [108, 480, 804].map(y => ({ x: (rodoviaInicio(Math.floor(y / TS)) + 4) * TS + 3, y })).concat([{ x: 356, y: 1200 }, { x: 432, y: 1276 }]);
  for (const q of placas) {
    R(q.x, q.y - 12, 1, 13, '#5A3A22'); R(q.x - 5, q.y - 18, 11, 8, '#8E3B46'); R(q.x - 5, q.y - 18, 11, 1, '#FFD166'); R(q.x - 3, q.y - 15, 5, 2, '#FFE8B0');
    R(q.x + 1, q.y - 16, 2, 3, '#FFE8B0'); R(q.x - 3, q.y - 13, 1.5, 1, '#1B1B1B'); R(q.x + 1, q.y - 13, 1.5, 1, '#1B1B1B'); }
}
// Pátio do VLT, no lugar do antigo canteiro de obras.
export function pintarPatio(ctx, l, P, texto) {
  const x = l.x * TS, y = l.y * TS, R = (a, b, c, d, e) => P(ctx, x + a, y + b, c, d, e);
  R(-2, 22, 28, 3, 'rgba(20,35,45,.2)'); R(-2, 2, 28, 21, '#E9E4D6'); R(-2, 2, 28, 1, '#FFFFFF'); R(-3, -5, 30, 8, '#178F87'); R(-3, -5, 30, 1, '#53C9BE'); R(-3, 2.5, 30, .5, '#0E5F5A');
  texto(ctx, 'VLT', x + 7, y - 3, '#FFFFFF'); R(1, 6, 10, 17, '#24313B'); R(13, 6, 10, 17, '#24313B'); R(3, 11, 6, 12, '#F4F7F6'); R(3, 11, 6, 3, '#20394B'); R(3, 16, 6, 1, '#17A398'); R(4, 14.5, 1, 1, '#FFF3B0'); R(7, 14.5, 1, 1, '#FFF3B0');
  R(16, 8, 1, 15, '#8D969C'); R(19, 8, 1, 15, '#8D969C');
}

// ---------- desenho vivo ----------
const visto = (v, x, y, f = 40) => x > v.x - f && x < v.x + v.w + f && y > v.y - f && y < v.y + v.h + f;
export function desenharVLT(ctx, linha, v) {
  const q = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  for (const k of [2, 1, 0]) { const p = linha.pos(linha.s + linha.dir * (16 - k * 16)), ln = p.y / TS; if (!visto(v, p.x, p.y) || (ln > TUNEL[0] && ln < TUNEL[1] + 1)) continue;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang + (linha.dir < 0 ? Math.PI : 0));
    q(-7.8, -3.2, 16, 8, 'rgba(15,28,36,.28)'); q(-7.8, -4, 15.6, 8, '#1E2F3B'); q(-7.5, -3.6, 15, 7.2, '#F5F8F7'); q(-7.5, -3.6, 15, 1.4, '#17A398'); q(-7.5, 2.2, 15, 1.4, '#17A398');
    for (let i = 0; i < 3; i++) { q(-6 + i * 4.4, -3.3, 3, .8, '#23485C'); q(-6 + i * 4.4, 2.5, 3, .8, '#23485C'); }
    q(-3.5, -1.5, 7, 3, '#D5DDDC'); q(-2.6, -1, 2, 2, '#A9B4B5'); q(.8, -1, 2, 2, '#A9B4B5');
    if (k === 0) { q(5, -2.8, 2.6, 5.6, '#12303F'); q(5.4, -2.4, .8, 3, '#5FA6BE'); q(7.3, -3, .8, 1.2, '#FFF3B0'); q(7.3, 1.8, .8, 1.2, '#FFF3B0'); }
    if (k === 2) { q(-7.6, -2.8, 2.4, 5.6, '#12303F'); q(-8, -3, .7, 1.2, '#FF5261'); q(-8, 1.8, .7, 1.2, '#FF5261'); }
    if (k === 1) { q(-.4, -4.6, .8, 9.2, '#3D4B54'); q(-2, -5, 4, .6, '#3D4B54'); }
    ctx.restore(); }
}
export function desenharTrem(ctx, linha, t, v, natal = false) {
  const q = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }, c0 = linha.pos(linha.s); if (!visto(v, c0.x, c0.y, 90)) return;
  const TOLDO = [['#E5A93B', '#FFF4DC'], ['#2E8B6B', '#FFF4DC'], ['#3A7CA5', '#FFF4DC']], GENTE = ['#F5D0B5', '#C98E66', '#7A4A2E', '#E8B48F'];
  for (let k = 3; k >= 0; k--) { const p = linha.pos(linha.s - k * 16); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang);
    q(-7, -3, 15, 8, 'rgba(15,28,36,.28)');
    if (k) { const [a, b] = TOLDO[k - 1]; q(7, -.5, 2.5, 1, '#3B2A1E'); q(-7, -4, 14, 8, '#6B2F22'); q(-6.5, -3.5, 13, 7, '#A9683F');
      for (let i = 0; i < 3; i++) for (const y of [-2.8, 1]) q(-5 + i * 4, y, 1.8, 1.8, GENTE[(i + k + (y > 0 ? 1 : 0)) % 4]);
      for (let i = 0; i < 7; i++) q(-7 + i * 2, -1.9, 2, 3.8, i % 2 ? b : a);
      if (natal) for (let i = 0; i < 7; i++) { const on = Math.sin(t * 4 + i + k) > 0; q(-6.5 + i * 2, -4.2, .9, .9, on ? '#FF5261' : '#57ECA0'); q(-6.5 + i * 2, 3.4, .9, .9, on ? '#FFD166' : '#FF5261'); }
    } else { q(-7, -4, 6, 8, '#9E2B2F'); q(-7.5, -4.5, 6.5, 9, '#C73B3B'); q(-6.5, -3.5, 4.5, 7, '#E05A4E'); q(-1, -3, 8, 6, '#24292E'); q(-1, -3, 8, 1.2, '#454D54'); q(1, -3.2, .8, 6.4, '#E5B94A'); q(4.4, -3.2, .8, 6.4, '#E5B94A');
      q(3, -1.3, 2.6, 2.6, '#11151A'); q(3.4, -.9, 1.8, 1.8, '#4A5157'); q(7, -3.6, 1.2, 7.2, '#E5B94A'); q(8, -1, 1, 2, '#FFF3B0'); q(0, -1, 1.6, 2, '#E5B94A'); }
    ctx.restore(); }
  const f = linha.pos(linha.s + 4);
  for (let i = 0; i < 5; i++) { const k = (t * .8 + i / 5) % 1; ctx.fillStyle = `rgba(245,246,244,${(.55 * (1 - k)).toFixed(2)})`; ctx.beginPath(); ctx.arc(f.x + Math.sin(i * 2 + t) * k * 3, f.y - 3 - k * 15, 1.5 + k * 4, 0, 7); ctx.fill(); }
}
