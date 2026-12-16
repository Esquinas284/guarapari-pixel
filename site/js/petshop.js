// Pet Shop Caramelo: pedido do prefeito Paulo. Os caramelos saíram da rua e esperam um dono no quintal da loja.
import { desenharDog } from './cachorro.js';
const TS = 8;
export const QUINTAL = { x: 47 * TS, y: 89 * TS, w: 7 * TS - 4, h: 4 * TS + 2 };
export const PORTA_PET = { x: 50 * TS, y: 89 * TS + 4 };
export const ACESSORIOS = { nada: { n: 'Sem acessório', e: '🐕', preco: 0 }, lenco: { n: 'Lenço vermelho', e: '🧣', preco: 60 }, gorro: { n: 'Gorro de Natal', e: '🎅', preco: 0, natal: true }, coroa: { n: 'Coroa do prefeito', e: '👑', preco: 400 } };
const LUGAR = [[10, 11], [27, 12], [43, 13], [8, 20], [20, 21], [32, 20], [44.5, 21], [12, 29], [28, 30], [43, 29]]; // fileiras desencontradas
export function cachorroNoQuintal(d, t) { // anda um pouco, senta, volta e cochila, sempre dentro da cerca
  const [lx, ly] = LUGAR[d.id % 10], q = QUINTAL, c = (t + d.id * 5.3) % 26, v = k => k * k * (3 - 2 * k);
  const anda = c < 2.6 || (c >= 11 && c < 13.6), k = c < 2.6 ? v(c / 2.6) : c < 11 ? 1 : c < 13.6 ? 1 - v((c - 11) / 2.6) : 0;
  return { x: q.x + lx - 3 + k * 6, y: q.y + ly + k, dir: c < 11 ? 1 : -1, moving: anda, pose: anda ? null : c < 5 || c > 24.5 ? 'pe' : c < 11 ? 'senta' : d.id % 3 === 0 || c < 16 ? 'senta' : 'dorme' };
}
export function pintarPetshop(ctx, l, P, texto) {
  const x = l.x * TS, y = l.y * TS, R = (a, b, w, h, c) => P(ctx, x + a, y + b, w, h, c), q = QUINTAL;
  P(ctx, q.x, q.y, q.w, q.h, '#7FB069'); for (let i = 0; i < 30; i++) P(ctx, q.x + (i * 37) % (q.w - 2), q.y + (i * 23) % (q.h - 2), 1.5, .5, i % 2 ? '#6A9A57' : '#95C47E');
  R(17, 32, 6, 38, '#D8C49A'); for (let i = 0; i < 6; i++) R(17, 34 + i * 6, 6, .5, '#BFA978');
  for (const yy of [q.y - 1, q.y + q.h - 1]) for (let a = q.x; a < q.x + q.w; a += 4) { if (a > x + 12 && a < x + 24) continue; P(ctx, a, yy - 1, 4, 1, '#E4E1D6'); P(ctx, a, yy - 3, 2, 5, '#FFFFFF'); }
  for (const xx of [q.x - 1, q.x + q.w]) for (let b = q.y; b < q.y + q.h; b += 4) { P(ctx, xx, b, 1, 4, '#E4E1D6'); P(ctx, xx, b, 1, 1, '#FFFFFF'); }
  P(ctx, q.x + 2, q.y + 3, 7, 3, '#3A7CA5'); P(ctx, q.x + 3, q.y + 3, 5, 1, '#9CDCF2'); // bebedouro
  P(ctx, q.x + 42, q.y + 2, 8, 6, '#B5653A'); P(ctx, q.x + 41, q.y, 10, 3, '#8E3B46'); P(ctx, q.x + 45, q.y + 4, 3, 4, '#2B1A12'); // casinha
  R(1, 32, 39, 2, 'rgba(20,35,45,.22)'); R(0, 4, 40, 28, '#FFF3DC'); R(36, 4, 4, 28, '#E5D3B0');
  R(-1, -4, 42, 9, '#E8793A'); R(-1, -4, 42, 1, '#FFB073'); R(-1, 4.5, 42, .5, '#A94E1E'); texto(ctx, 'PET SHOP', x + 5, y - 2, '#FFFFFF');
  R(18.5, 8.5, 4, 3, '#8E3B46'); for (const a of [17.5, 19, 20.6, 22.2]) R(a, 6.9, 1.1, 1.3, '#8E3B46'); // patinha
  for (let i = 0; i < 10; i++) R(i * 4, 13, 4, 4, i % 2 ? '#FFFFFF' : '#2EC4B6'); R(0, 17, 40, .5, '#1B8C82');
  for (const a of [3, 26]) { R(a, 19, 11, 10, '#28506A'); R(a + .5, 19.5, 10, 9, '#8FD3E8'); R(a + 1, 20, 3, 8, '#B9E8F4'); }
  desenharDog(Object.assign((a, b, w, h, c) => P(ctx, a, b, w, h, c), { ctx }), x + 9, y + 26, '#D9A05B', 1, false, 1, { pose: 'senta', rua: true });
  R(28, 26, 7, 2, '#C73B3B'); R(29, 24, 2, 2, '#FFD166'); R(32, 23, 2, 3, '#E63946');
  R(17, 19, 7, 13, '#8A5A35'); R(18, 20, 5, 12, '#B77B4C'); R(18.5, 21, 4, 5, '#9CDCF2'); R(22, 27, .8, 1, '#FFD166');
}
