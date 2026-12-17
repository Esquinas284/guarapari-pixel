// Radium Hotel reformado (pedido do prefeito Paulo): fachada restaurada e a recepção como atração turística.
const TS = 8;
export const PORTA_RADIUM = { x: 56 * TS + 4, y: 157 * TS + 5 };
export function pintarRadium(ctx, l, P, texto, info) {
  const x = l.x * TS, y = l.y * TS, R = (a, b, w, h, c) => P(ctx, x + a, y + b, w, h, c);
  R(-1, 32, 51, 2, 'rgba(20,35,45,.26)'); R(0, 3, 48, 29, '#FBF3E1'); R(44, 3, 4, 29, '#DCCDAE');
  R(-1, 1, 50, 2.5, '#C9974A'); R(-1, 1, 50, .8, '#F2CE85'); for (let i = 0; i < 12; i++) R(i * 4 + .5, 3.5, 2, 1, '#E5D3B0');
  R(13, -10, 22, 12, '#FBF3E1'); R(31, -10, 4, 12, '#DCCDAE'); R(12, -12, 24, 2.5, '#C9974A'); R(12, -12, 24, .8, '#F2CE85'); R(17, -15, 14, 3, '#FBF3E1'); R(16, -16, 16, 1.5, '#C9974A'); R(23.5, -22, 1, 6, '#6B7780'); R(24.5, -22, 6, 3.5, '#3A7CA5'); R(24.5, -20.9, 6, 1.2, '#FFFFFF');
  R(10, -8, 28, 9, '#12303F'); R(10, -8, 28, .8, '#57ECA0'); R(10, .2, 28, .8, '#57ECA0'); texto(ctx, 'RADIUM', x + 13, y - 6, '#9CF6C8');
  for (let i = 0; i < 2; i++) { const a = 1 + i * 38; R(a, -1, 8, .8, '#FFFFFF'); for (let k = 0; k < 4; k++) R(a + k * 2.4, -2.5, .5, 2, '#FFFFFF'); R(a + 3, -7, .6, 6, '#8A5A35'); R(a, -8, 7, 1.6, i ? '#2EC4B6' : '#E63946'); R(a + 2, -8, 1.5, 1.6, '#FFFFFF'); R(a + 5, -8, 1, 1.6, '#FFFFFF'); } // terraço
  info.radiumWindows = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) { const wx = x + 3 + c * 5 + (c > 3 ? 2 : 0), wy = y + 7 + r * 7;
    P(ctx, wx - .5, wy - .5, 4, 5, '#C9974A'); P(ctx, wx, wy, 3, 4, '#27485B'); P(ctx, wx, wy, 3, 1.4, '#FFE3A0'); P(ctx, wx, wy + 4.5, 3, .5, '#E5D3B0'); info.radiumWindows.push([wx, wy]); if (info.radiumWindows.length !== 12) info.windows?.push([wx + .5, wy + 1]); }
  for (const a of [2, 33]) { R(a, 22, 11, 8, '#27485B'); R(a + .5, 22.5, 10, 7, '#7FC4D9'); R(a + 5, 22, .8, 8, '#C9974A'); R(a + 1, 23, 2, 6, '#C6ECF5'); }
  R(17, 20, 14, 3, '#8E3B46'); for (let k = 0; k < 7; k++) R(17 + k * 2, 22.5, 1, 1, '#FFD166'); // marquise
  R(19, 23, 10, 9, '#3B2418'); R(19.6, 23.6, 4, 8.4, '#E7B96A'); R(24.4, 23.6, 4, 8.4, '#E7B96A'); R(20.2, 24.2, 2.8, 5, '#9CDCF2'); R(25, 24.2, 2.8, 5, '#9CDCF2');
  R(20, 32, 8, 7, '#B3263A'); R(20, 32, .6, 7, '#FFD166'); R(27.4, 32, .6, 7, '#FFD166'); // tapete
  for (const a of [15, 31]) { R(a, 29, 2.5, 3, '#A65A34'); R(a - 1, 25.5, 4.5, 2, '#3E9B5F'); R(a, 24.2, 2.5, 4, '#57B873'); }
}
export function acenderRadium(ctx, l, v, t, noite, texto) { // letreiro de neon, por cima do escuro
  const x = l.x * TS, y = l.y * TS; if (noite < .3 || x + 60 < v.x || x - 20 > v.x + v.w || y + 40 < v.y || y - 30 > v.y + v.h) return;
  const R = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); }, f = Math.sin(t * 23) > -.97 ? 1 : .55; ctx.save(); ctx.globalAlpha = f;
  R(7, -11, 34, 15, 'rgba(87,236,160,.12)'); R(9, -9, 30, 11, 'rgba(87,236,160,.14)'); R(10, -8, 28, 9, '#12303F'); R(10, -8, 28, .8, '#7DFFBF'); R(10, .2, 28, .8, '#7DFFBF'); texto(ctx, 'RADIUM', x + 13, y - 6, '#C9FFE2');
  R(2.5, 22.5, 10, 7, 'rgba(255,221,140,.55)'); R(33.5, 22.5, 10, 7, 'rgba(255,221,140,.55)'); R(20.2, 24.2, 2.8, 5, 'rgba(255,221,140,.7)'); R(25, 24.2, 2.8, 5, 'rgba(255,221,140,.7)'); ctx.restore();
}
export const HOSPEDES = [
  ['Quero ver a cidade toda lá do alto!', 'Morro da Pescaria', ['Mercado do Peixe', 'Aeroporto']],
  ['Me falaram de uma areia preta que brilha…', 'Praia da Areia Preta', ['Praia de Bacutia', 'Haras']],
  ['Qual é a igreja mais antiga da cidade?', 'Igreja de 1677', ['Câmara Municipal', 'Vila Natalina']],
  ['Onde eu como uma moqueca capixaba de verdade?', 'Panela de barro em Meaípe', ['Casa da Lavoura', 'Concessionária']],
  ['Quero uma foto com o peixão azul!', 'Marlim da Praia do Morro', ['Píer de Perocão', 'Lagoa de Caraís']],
  ['Bateu fome de pizza!', 'Pizzaria Pixel', ['Casa da Lavoura', 'Posto de Saúde']],
  ['Meu filho quer adotar um caramelo.', 'Pet Shop Caramelo', ['Haras', 'QG da Polícia']],
  ['Como vou para Meaípe vendo o mar?', 'VLT das Praias', ['Avião', 'Barco das ilhas']],
  ['Quero um passeio com calma, ouvindo as histórias da cidade.', 'Trenzinho Turístico', ['Corrida de bike', 'Jet ski']],
  ['De onde sai o barco para as ilhas?', 'Píer de Perocão', ['Lagoa de Caraís', 'Igreja de 1677']],
  ['Tem praia bem no Centro, pertinho de tudo?', 'Praia das Castanheiras', ['Três Praias', 'Setiba']],
  ['Onde fica aquela lagoa de água escura?', 'Parque Paulo César Vinha', ['Ilha Rasa', 'Praia do Morro']]];
export const NATALINO = ['Quero caçar presentes de Natal com a família!', 'Vila Natalina', ['Câmara Municipal', 'Aeroporto']];
const embaralha = (v, r) => { v = [...v]; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; };
export function sortearHospedes(n = 6, natal = false, r = Math.random) {
  return embaralha(natal ? [...HOSPEDES, NATALINO] : HOSPEDES, r).slice(0, n).map(([fala, certa, outras]) => ({ fala, certa, opcoes: embaralha([certa, ...outras], r) }));
}
