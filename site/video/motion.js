// Movimento reutilizável dos vídeos. Tempos e posições são absolutos para render determinístico.
const clamp = v => Math.max(0, Math.min(1, v));
export const progress = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;

export function entrance(t, start, { duration = 0.16, pop = false } = {}) {
  const k = progress(t, start, start + duration);
  if (!pop) return k;
  const c = 1.9;
  return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2;
}

export function enterLayer(ctx, t, start, { x = 0, y = 0, slideX = 0, slideY = 24, duration = 0.16, pop = false } = {}) {
  const k = entrance(t, start, { duration, pop });
  ctx.globalAlpha *= progress(t, start, start + duration);
  ctx.translate(x + slideX * (1 - k), y + slideY * (1 - k));
  if (pop) ctx.scale(k, k);
  ctx.translate(-x, -y);
  return k;
}

export function createCameraTrack(shots, locations, { punches = [], punchStrength = 0.045, punchDuration = 0.12 } = {}) {
  if (punches.length > 4) throw new Error(`camera: ${punches.length} punches; limite 4`);
  const point = p => typeof p === 'string' ? locations[p] : p;
  const tracks = [];
  shots.forEach((shot, i) => {
    const [start, end, from, to, requestedStart, requestedEnd] = shot;
    if (!(end > start) || !point(from) || !point(to)) throw new Error(`camera: plano ${i} inválido`);
    if (i && tracks[i - 1].end !== start) throw new Error(`camera: lacuna entre planos ${i - 1} e ${i}`);
    // Planos seguidos no mesmo lugar herdam a posição e o zoom anterior.
    const prev = tracks[i - 1], joined = prev && prev.end === start && prev.to === from && from === to;
    const z0 = joined ? prev.z1 : requestedStart;
    const z1 = joined ? z0 + Math.max(0, requestedEnd - requestedStart) : requestedEnd;
    if (!(z0 > 0 && z1 >= z0)) throw new Error(`camera: plano ${i} reverte o zoom (${z0}→${z1})`);
    tracks.push({ start, end, from, to, p0: joined ? prev.p1 : point(from), p1: point(to), z0, z1 });
  });
  for (const t of punches) if (!tracks.some(s => t >= s.start && t < s.end)) throw new Error(`camera: punch ${t} fora dos planos`);
  function at(t) {
    const i = Math.max(0, tracks.findIndex(s => t >= s.start && t < s.end));
    const s = tracks[t >= tracks.at(-1).end ? tracks.length - 1 : i];
    const k = progress(t, s.start, s.end);
    const baseZ = Math.exp(lerp(Math.log(s.z0), Math.log(s.z1), k));
    const hit = punches.find(p => t >= p && t < p + punchDuration);
    const punch = hit === undefined ? 1 : 1 + punchStrength * (1 - (t - hit) / punchDuration);
    return { x: lerp(s.p0.x, s.p1.x, k), y: lerp(s.p0.y, s.p1.y, k), z: baseZ * punch, i, k };
  }
  return { at, shots: tracks, punches };
}

// Ações para o mapa: a mesma função serve a qualquer morador e tempo do roteiro.
export const actions = {
  walk(from, to, t, start, end) {
    const k = progress(t, start, end);
    return { x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k), moving: t >= start && t < end, dir: Math.sign(to.x - from.x) || 1, act: 'indo' };
  },
  react(x, y, t, start, duration = 0.55) {
    const k = progress(t, start, start + duration);
    return { x, y: y - Math.sin(k * Math.PI) * 4, moving: false, pose: 'wave', act: 'reagindo' };
  },
  cheer(x, y, t, start, phase = 0) {
    const dt = t - start - phase * 0.025;
    const jump = dt >= 0 && dt <= 0.48 ? Math.sin(dt / 0.48 * Math.PI) * 3 : 0;
    return { x, y: y - jump, moving: false, pose: jump > 0 ? 'cheer' : null, act: 'comemorando' };
  },
  godzillaSad(x, y, t, start, duration = 0.9) {
    const k = progress(t, start, start + duration);
    return { x: x - 10 * k, y: y + 3 * k, moving: false, pose: null, act: 'triste', sad: k };
  },
};
