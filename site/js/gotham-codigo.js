// Código da vitória no Gothampari (usado pelo jogo e pelo robô do Instagram).
// Quem zera recebe "GZ" + tempo de jogo + minuto em que terminou + conferência ligada ao @.
// O robô lê o código no direct: só bate com o @ de quem mandou, e a ordem é pela hora em que terminou.
export const GOTHAM_ABRE_MS = Date.parse('2026-12-03T19:00:00-03:00');
const b36 = (n, k) => Math.max(0, Math.min(36 ** k - 1, Math.floor(n))).toString(36).toUpperCase().padStart(k, '0');
function conf(u, seg, min) { let h = 2166136261; for (const ch of `gz|${String(u).toLowerCase().replace(/^@/, '')}|${seg}|${min}|guarapari`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h % (36 ** 4); }
export function codigoVitoria(arroba, tempoMs, fimMs) {
  if (!arroba) return null;
  const seg = Math.round((tempoMs || 0) / 1000), min = Math.round(((fimMs || Date.now()) - GOTHAM_ABRE_MS) / 60000) + 600; // +600: aceita até 10 h antes (relógio errado)
  return 'GZ' + b36(seg, 3) + b36(min, 3) + b36(conf(arroba, seg, min), 4);
}
// devolve { seg, fim } se o código bate com o @, null se não tem código, { invalido: true } se tem mas não bate
export function lerVitoria(texto, u) {
  let m = String(texto || '').toUpperCase().match(/\bGZ([0-9A-Z]{3})([0-9A-Z]{3})([0-9A-Z]{4})\b/);
  if (!m) { // quem joga rápido tem código começando com "GZ0" e às vezes esquece o 0: tenta com ele (a conferência ainda vale)
    const c = String(texto || '').toUpperCase().match(/\bGZ([0-9A-Z]{9})\b/);
    if (c) { const s = '0' + c[1]; m = ['GZ' + s, s.slice(0, 3), s.slice(3, 6), s.slice(6)]; }
  }
  if (!m) return null;
  const seg = parseInt(m[1], 36), min = parseInt(m[2], 36);
  if (parseInt(m[3], 36) !== conf(u, seg, min)) return { invalido: true, codigo: m[0] };
  return { seg, fim: GOTHAM_ABRE_MS + (min - 600) * 60000, codigo: m[0] };
}
