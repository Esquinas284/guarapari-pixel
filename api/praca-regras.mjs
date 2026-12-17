// Regras da Praça (sala leve). Este arquivo é igual em site/js/praca-regras.js e api/praca-regras.mjs.
export const SALA = 'place:praca', PW = 176, PH = 180;
export const DECK = { x0: 52, x1: 124, y0: 66, y1: 78, cx: 88, meia: 36 };   // em cima do trio
export const RAMPA = { x0: 83, x1: 93, y0: 78, y1: 102 };
export const TRIO = { x0: 46, x1: 130, y0: 58, y1: 101 };
const SOLIDOS = [{ x0: 6, x1: 38, y0: 99, y1: 131 }, { x0: 138, x1: 162, y0: 96, y1: 129 }]; // quiosque e caixa d'água
export const FONTE = { x: 88, y: 143, rx: 13, ry: 8 };

export const noDeck = p => p.x >= DECK.x0 && p.x <= DECK.x1 && p.y >= DECK.y0 && p.y <= DECK.y1;
export function livre(x, y, trioAberto = true) {
  if (!(x >= 5 && x <= PW - 5 && y >= 60 && y <= PH - 8)) return false;
  if (x > TRIO.x0 && x < TRIO.x1 && y < TRIO.y1) return trioAberto && (noDeck({ x, y }) || (x >= RAMPA.x0 && x <= RAMPA.x1 && y >= RAMPA.y0 && y <= RAMPA.y1));
  for (const s of SOLIDOS) if (x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1) return false;
  return ((x - FONTE.x) / FONTE.rx) ** 2 + ((y - FONTE.y) / FONTE.ry) ** 2 > 1;
}
const G = 4, GW = PW / G, GH = PH / G, centro = i => i * G + G / 2;
export function livrePerto(x, y, trioAberto = true) {
  if (livre(x, y, trioAberto)) return { x, y };
  let m = null;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const a = centro(i), b = centro(j); if (!livre(a, b, trioAberto)) continue;
    const d = (a - x) ** 2 + (b - y) ** 2; if (!m || d < m.d) m = { x: a, y: b, d };
  }
  return { x: m.x, y: m.y };
}
function reto(a, b, aberto) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y));
  for (let i = 1; i <= n; i++) if (!livre(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, aberto)) return false;
  return true;
}
// caminho em pontos (busca em largura numa grade pequena, depois alisado)
export function rota(de, para, aberto = true) {
  const fim = livrePerto(para.x, para.y, aberto), ini = livrePerto(de.x, de.y, aberto);
  if (reto(ini, fim, aberto)) return [fim];
  const cel = p => { // célula livre mais próxima do ponto
    let m = -1, d = 1e9; const ci = Math.floor(p.x / G), cj = Math.floor(p.y / G);
    for (let j = cj - 3; j <= cj + 3; j++) for (let i = ci - 3; i <= ci + 3; i++) {
      if (i < 0 || j < 0 || i >= GW || j >= GH || !livre(centro(i), centro(j), aberto)) continue;
      const e = (centro(i) - p.x) ** 2 + (centro(j) - p.y) ** 2; if (e < d) { d = e; m = j * GW + i; }
    }
    return m;
  };
  const a = cel(ini), b = cel(fim); if (a < 0 || b < 0) return [];
  const veio = new Int32Array(GW * GH).fill(-1), fila = [a]; veio[a] = a;
  for (let k = 0; k < fila.length && veio[b] < 0; k++) {
    const c = fila[k], i = c % GW, j = (c - i) / GW;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = i + di, y = j + dj, n = y * GW + x;
      if (x < 0 || y < 0 || x >= GW || y >= GH || veio[n] >= 0 || !reto({ x: centro(i), y: centro(j) }, { x: centro(x), y: centro(y) }, aberto)) continue;
      veio[n] = c; fila.push(n);
    }
  }
  if (veio[b] < 0) return [];
  const pts = []; for (let c = b; c !== a; c = veio[c]) pts.unshift({ x: centro(c % GW), y: centro(Math.floor(c / GW)) });
  pts.unshift({ x: centro(a % GW), y: centro(Math.floor(a / GW)) }); pts.push(fim);
  const out = []; let p = ini;
  for (let i = 0; i < pts.length;) { let k = pts.length - 1; while (k > i && !reto(p, pts[k], aberto)) k--; out.push(pts[k]); p = pts[k]; i = k + 1; }
  return out;
}

// ---- trio que tomba: cada pessoa pesa pela distância do meio
export const LIMITE = reais => 3.2 + .35 * reais;
export const torque = xs => xs.reduce((s, x) => s + Math.max(-1, Math.min(1, (x - DECK.cx) / DECK.meia)), 0);
export const SEGURA = 3.5, CAIDO = 9000;
const h = s => { let n = 2166136261; for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619); return (n >>> 0) / 4294967296; };
export function pouso(id, lado) { return livrePerto(DECK.cx + lado * (50 + h(id + 'x') * 28), 106 + h(id + 'y') * 50, false); }

// ---- guerra de bexiga
export const BEXIGA = { alcance: 80, voo: 480, espera: 700, raio: 6 };
export function mira(de, x, y) { const dx = x - de.x, dy = y - de.y, d = Math.hypot(dx, dy), k = d > BEXIGA.alcance ? BEXIGA.alcance / d : 1; return { x: Math.max(0, Math.min(PW, de.x + dx * k)), y: Math.max(56, Math.min(PH, de.y + dy * k)) }; }

// ---- conversa segura: só frases prontas (o servidor recebe o número, nunca texto)
export const FRASES = [
  'Oi, gente! 👋', 'Bora pro trio! 🚚', 'Todo mundo pra ESQUERDA! ⬅️', 'Todo mundo pra DIREITA! ➡️', 'Vai tombar! 😱', 'Segura, peão! 🤠',
  'Guerra de bexiga! 💦', 'Errou! 😜', 'Me molhou todo! 😂', 'Agora é a minha vez! 😈', 'Paz, paz! ✌️', 'Solta o som! 🎶',
  'Que calor! 🥵', 'Partiu Praia do Morro! 🏖️', 'Cadê a moqueca? 🍲', 'Guarapari é bom demais! 💛', 'Sou morador daqui! 🏠', 'Tô de férias! 😎',
  'Gostei do visual! 🎨', 'Que chapéu é esse? 🎉', 'Valeu! 🙌', 'Parabéns! 👏', 'Já volto! 🏃', 'Tchau, gente! 👋',
];

// ---- festa: toda sexta, das 20h às 22h de Brasília
const DIA = 864e5, H3 = 3 * 36e5;
export const FESTA = { primeira: '2026-12-18', hora: 20, dura: 2 * 36e5, presenca: 180 };
export function festaEm(agora, primeira = FESTA.primeira) {
  const base = Date.parse(primeira + 'T00:00:00Z') + H3 + FESTA.hora * 36e5;
  const n = Math.max(0, Math.ceil((agora - base - FESTA.dura + 1) / (7 * DIA))), ini = base + n * 7 * DIA;
  return { id: new Date(ini - H3).toISOString().slice(0, 10), ini, fim: ini + FESTA.dura, ativa: agora >= ini && agora < ini + FESTA.dura };
}
