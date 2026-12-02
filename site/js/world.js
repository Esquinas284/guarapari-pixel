// Geografia estilizada de Guarapari (norte no topo, mar a leste).
// Determinística: o mesmo código gera exatamente o mesmo mapa sempre.
import { MAP_W, MAP_H, BAIRROS, LANDMARKS } from './config.js';
import { hash2 } from './util.js';

export const T = {
  DEEP: 0, WATER: 1, SHALLOW: 2, SAND: 3, BLACK: 4, GRASS: 5, ROCK: 6, FOREST: 7,
  RESTINGA: 8, LAGOON: 9, RIVER: 10, ROAD: 11, STREET: 12, ORLA: 13, PLAZA: 14, HILL: 15,
};

// Pontos de controle da orla [y, x]
const COAST = [
  [0, 62], [20, 64], [34, 60], [44, 67], [52, 60], [66, 62], [74, 58], [82, 66], [88, 74],
  [95, 66], [101, 56], [120, 52], [136, 58], [142, 64], [150, 62], [156, 63], [164, 70],
  [172, 60], [182, 62], [190, 70], [200, 62], [214, 60], [226, 64], [239, 66],
];
const ROCKY = [[42, 46], [82, 95], [162, 166], [188, 192]];
export const BLACK_RANGE = [154, 161];

export function coastX(y) {
  let i = 0;
  while (i < COAST.length - 2 && COAST[i + 1][0] < y) i++;
  const [y0, x0] = COAST[i], [y1, x1] = COAST[i + 1];
  const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  const s = t * t * (3 - 2 * t);
  return x0 + (x1 - x0) * s + Math.sin(y * 0.9) * 0.5;
}
export const SAND_W = 6; // largura da faixa de areia (tiles)
export const rodoviaX = y => 30 + Math.round(Math.sin(y * 0.035) * 1.5);
const inRanges = (y, r) => r.some(([a, b]) => y >= a && y <= b);
export const isRocky = y => inRanges(y, ROCKY);

export function buildWorld() {
  const g = new Uint8Array(MAP_W * MAP_H);
  const inb = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
  const set = (x, y, v) => { if (inb(x, y)) g[y * MAP_W + x] = v; };
  const get = (x, y) => inb(x, y) ? g[y * MAP_W + x] : T.DEEP;
  const coast = new Int16Array(MAP_H);
  const sandW = new Int8Array(MAP_H);

  // 1. Terra, praia, mar
  for (let y = 0; y < MAP_H; y++) {
    const cx = Math.round(coastX(y));
    coast[y] = cx;
    const rocky = isRocky(y);
    const sw = rocky ? 0 : SAND_W;
    sandW[y] = sw;
    const black = y >= BLACK_RANGE[0] && y <= BLACK_RANGE[1];
    for (let x = 0; x < MAP_W; x++) {
      let v;
      if (x < cx) v = T.GRASS;
      else if (x < cx + sw) v = black ? T.BLACK : T.SAND;
      else if (rocky && x < cx + 2) v = T.ROCK;
      else {
        const d = x - (cx + Math.max(sw, 2));
        v = d < 3 ? T.SHALLOW : d < 13 + hash2(x, y, 3) * 2 ? T.WATER : T.DEEP;
      }
      set(x, y, v);
    }
  }

  const ellipse = (cx, cy, rx, ry, fn) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d <= 1) fn(x, y, d);
      }
  };

  // 2. Ilhas
  ellipse(80, 128, 4.2, 3, (x, y, d) => set(x, y, d > 0.55 ? T.SAND : T.FOREST));            // Ilha Rasa
  [[76, 70, 2.2, 1.7], [82, 74, 2.6, 2.1], [78.5, 79, 1.9, 1.6]].forEach(([a, b, c, e]) =>
    ellipse(a, b, c, e, (x, y, d) => set(x, y, d > 0.5 ? T.ROCK : T.FOREST)));                // Três Ilhas
  ellipse(73, 30, 2, 1.6, (x, y, d) => set(x, y, d > 0.5 ? T.ROCK : T.FOREST));              // ilhota de Setiba
  ellipse(coast[151] + SAND_W + 1.5, 151, 1.6, 1.4, (x, y) => set(x, y, T.ROCK));                     // Pedra da Paquera

  // 3. Morro da Pescaria
  ellipse(63, 88, 11, 8, (x, y, d) => {
    const v = get(x, y);
    if (v === T.GRASS || v === T.SAND) set(x, y, d < 0.4 ? T.HILL : T.FOREST);
  });
  // Três Praias (enseadinhas no costão)
  for (const y of [89, 90, 93, 94]) { set(coast[y], y, T.SAND); set(coast[y] + 1, y, T.SAND); }

  // 4. Parque Paulo César Vinha (restinga) + Lagoa de Caraís
  for (let y = 0; y <= 16; y++)
    for (let x = rodoviaX(y) + 3; x < coast[y]; x++) set(x, y, T.RESTINGA);
  ellipse(52, 9, 6, 3.4, (x, y) => set(x, y, T.LAGOON));

  // 5. Matas no interior norte
  for (let y = 0; y < 44; y++)
    for (let x = 0; x < rodoviaX(y) - 1; x++)
      if (hash2(x >> 1, y >> 1, 9) < 0.55) set(x, y, T.FOREST);

  // 6. Rio Perocão e canal do Centro/Muquiçaba
  const river = (fy, x1) => {
    for (let x = 0; x <= x1; x++) {
      const yy = Math.round(fy(x));
      set(x, yy, T.RIVER); set(x, yy + 1, T.RIVER);
    }
  };
  river(x => 74 + Math.sin(x * 0.3) * 1.2, coast[74] + SAND_W);
  river(x => 145 + Math.sin(x * 0.22) * 0.8, coast[145] + SAND_W);

  // 7. Rodovia do Sol (passa por cima dos rios = ponte)
  for (let y = 0; y < MAP_H; y++) { const rx = rodoviaX(y); set(rx, y, T.ROAD); set(rx + 1, y, T.ROAD); }

  // 8. Orla (calçadão)
  for (let y = 0; y < MAP_H; y++) {
    if (isRocky(y)) continue;
    const x = coast[y] - 1;
    if (get(x, y) === T.GRASS) set(x, y, T.ORLA);
  }

  // 9. Landmarks reservam terreno
  for (const L of LANDMARKS)
    for (let y = L.y; y < L.y + L.h; y++)
      for (let x = L.x; x < L.x + L.w; x++)
        if (get(x, y) === T.GRASS || get(x, y) === T.RESTINGA) set(x, y, T.PLAZA);

  // 10. Lotes: quarteirões 4x4 com 4 lotes 2x2 + rua de 1 tile (período 5)
  const lots = [];
  const lotMap = new Int32Array(MAP_W * MAP_H).fill(-1);
  const owner = new Uint8Array(MAP_W * MAP_H); // índice do bairro + 1 (ruas e lotes)
  const streetBlock = new Int32Array(MAP_W * MAP_H).fill(-1); // quarteirão dono de cada rua
  let blockId = 0;
  const bairroLots = {};
  for (const [bi, b] of BAIRROS.entries()) {
    const list = [];
    let x1 = b.x1;
    if (x1 == null) { x1 = 0; for (let y = b.y0; y <= b.y1; y++) x1 = Math.max(x1, coast[y] - 2); }
    for (let by = b.y0; by + 3 <= b.y1; by += 5) {
      for (let bx = b.x0; bx + 3 <= x1; bx += 5) {
        const blk = blockId++;
        for (let k = 0; k < 5; k++) {
          if (get(bx + 4, by + k) === T.GRASS) { set(bx + 4, by + k, T.STREET); owner[(by + k) * MAP_W + bx + 4] = bi + 1; streetBlock[(by + k) * MAP_W + bx + 4] = blk; }
          if (get(bx + k, by + 4) === T.GRASS) { set(bx + k, by + 4, T.STREET); owner[(by + 4) * MAP_W + bx + k] = bi + 1; streetBlock[(by + 4) * MAP_W + bx + k] = blk; }
        }
        for (const [dx, dy] of [[0, 0], [2, 0], [0, 2], [2, 2]]) {
          const lx = bx + dx, ly = by + dy;
          let ok = true;
          for (let yy = ly; yy < ly + 2 && ok; yy++)
            for (let xx = lx; xx < lx + 2; xx++)
              if (get(xx, yy) !== T.GRASS || lotMap[yy * MAP_W + xx] !== -1 || xx >= coast[yy] - 1) { ok = false; break; }
          if (!ok) continue;
          const lot = { id: lots.length, x: lx, y: ly, b: b.id, block: blk };
          lots.push(lot); list.push(lot);
          for (let yy = ly; yy < ly + 2; yy++) for (let xx = lx; xx < lx + 2; xx++) { lotMap[yy * MAP_W + xx] = lot.id; owner[yy * MAP_W + xx] = bi + 1; }
        }
      }
    }
    // Ordem de ocupação: litoral = mais perto do mar primeiro; interior = do centro pra fora
    const cxm = (b.x0 + x1) / 2, cym = (b.y0 + b.y1) / 2;
    list.sort((a, c) => b.lado === 'leste'
      ? ((coast[a.y] - a.x) - (coast[c.y] - c.x)) || (a.y - c.y)
      : (Math.hypot(a.x - cxm, a.y - cym) - Math.hypot(c.x - cxm, c.y - cym)) || (a.id - c.id));
    bairroLots[b.id] = list;
    // centro do rótulo
    if (list.length) {
      let sx = 0, sy = 0;
      for (const l of list) { sx += l.x + 1; sy += l.y + 1; }
      b.lx = sx / list.length; b.ly = sy / list.length;
      b.bx0 = Math.min(...list.map(l => l.x)); b.bx1 = Math.max(...list.map(l => l.x + 2));
      b.by0 = Math.min(...list.map(l => l.y)); b.by1 = Math.max(...list.map(l => l.y + 2));
    } else { b.lx = cxm; b.ly = cym; }
  }

  // Coqueiros: na primeira faixa de areia, espaçados de forma determinística
  const palms = [];
  for (let y = 2; y < MAP_H - 2; y++) {
    if (!sandW[y] || isRocky(y) || isRocky(y - 1) || isRocky(y + 1)) continue;
    if (y >= BLACK_RANGE[0] - 1 && y <= BLACK_RANGE[1] + 1) continue;
    if (y % 3 === 0 && hash2(y, 1, 77) < 0.7) palms.push({ x: coast[y], y, s: hash2(y, 2, 78) });
  }

  return { g, get, coast, sandW, lots, lotMap, owner, streetBlock, bairroLots, palms };
}
