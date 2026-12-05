import { retrato } from '../js/boneco.js';

export const VIDEO_COLORS = Object.freeze({ yellow: '#FFD166', red: '#E63946', night: '#0B1730' });

// Mesmo visual do morador no mapa, inclusive uniforme e skin de apoiador.
export function cardSeguidor(ctx, m, { x = 180, y = 430, w = 720, h = 220, alpha = 1 } = {}) {
  if (!m?.u || !m.look) throw new Error('cardSeguidor: morador sem @ ou visual');
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.fillStyle = '#000'; ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
  ctx.fillStyle = VIDEO_COLORS.night; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = VIDEO_COLORS.yellow; ctx.fillRect(x, y, w, 9);
  const portraitScale = Math.floor((h - 32) / 16);
  retrato(ctx, x + 24, y + 16, portraitScale, m.look);
  const textX = x + 24 + portraitScale * 11 + 28;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const handle = '@' + m.u.replace(/^@/, '');
  let size = 42; do { ctx.font = `800 ${size}px Montserrat`; size--; } while (ctx.measureText(handle).width > w - (textX - x) - 20 && size > 20);
  ctx.fillStyle = '#FFFFFF'; ctx.fillText(handle, textX, y + 65);
  ctx.font = '700 30px Montserrat'; ctx.fillStyle = VIDEO_COLORS.yellow;
  const job = m.pt || m.p || 'Morador';
  ctx.fillText(job, textX, y + 118, w - (textX - x) - 20);
  ctx.font = '700 24px Montserrat'; ctx.fillStyle = '#FFFFFF'; ctx.fillText('MORADOR DA CIDADE', textX, y + 165);
  ctx.restore();
}

export function closeRetrato(ctx, m, { x = 350, y = 460, scale = 39, expression = 'normal' } = {}) {
  if (!m?.look) throw new Error('closeRetrato: visual ausente');
  ctx.save(); ctx.fillStyle = VIDEO_COLORS.night; ctx.fillRect(x - 12, y - 12, 11 * scale + 24, 16 * scale + 24);
  retrato(ctx, x, y, scale, m.look);
  ctx.font = '900 46px Montserrat'; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
  ctx.fillStyle = VIDEO_COLORS.yellow;
  ctx.fillText({ feliz: '!', triste: '…', surpreso: '?!' }[expression] || '', x + 11 * scale - 20, y + 16);
  ctx.restore();
}

export function poseGodzilla(ctx, drawSprite, { x = 540, y = 760, scale = 20, t = 0, start = 0, pose = 'parado' } = {}) {
  ctx.save();
  const dt = Math.max(0, t - start);
  const dx = pose === 'andando' ? Math.min(100, dt * 180) - 100 : 0;
  const step = pose === 'andando' ? Math.sin(dt * 13) * 6 : 0;
  const lean = pose === 'triste' ? -0.11 : pose === 'rugindo' ? 0.08 : 0;
  ctx.translate(x + dx, y + step); ctx.rotate(lean);
  ctx.fillStyle = 'rgba(0,0,0,.36)'; ctx.fillRect(-185, 170 - step, 370, 18);
  ctx.globalAlpha *= pose === 'triste' ? 0.82 : 1;
  drawSprite(0, 0, scale);
  ctx.globalAlpha = 1;
  if (pose === 'rugindo') { ctx.fillStyle = VIDEO_COLORS.yellow; ctx.fillRect(145, -100, 70, 14); ctx.fillRect(165, -125, 48, 12); }
  if (pose === 'triste') { ctx.fillStyle = '#7ED6F3'; ctx.fillRect(86, -70, 13, 40); }
  ctx.restore();
}

export function vinheta(ctx, w, h, alpha = 0.32) {
  ctx.save(); const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.12, w / 2, h / 2, h * 0.68);
  g.addColorStop(0, 'rgba(11,23,48,0)'); g.addColorStop(1, `rgba(11,23,48,${alpha})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
}

export function particulas(ctx, t, start, end, kind = 'confete', count = 28) {
  if (t < start || t >= end) return;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const phase = (t - start) * (kind === 'agua' ? 0.55 : 0.9) + i * 0.618;
    const x = 90 + (i * 167) % 900, y = 450 + ((phase * 350 + i * 113) % 530);
    ctx.fillStyle = kind === 'poeira' ? 'rgba(211,181,132,.55)' : kind === 'agua' ? 'rgba(174,230,245,.65)' : [VIDEO_COLORS.yellow, VIDEO_COLORS.red, '#FFFFFF'][i % 3];
    ctx.fillRect(x, y, kind === 'confete' ? 11 : 7, kind === 'confete' ? 18 : 7);
  }
  ctx.restore();
}

// Transições curtas e determinísticas; o próximo diretor escolhe pelo beat.
export function transicao(ctx, t, start, type, { w = 1080, h = 1920, duration = 0.16 } = {}) {
  const k = Math.max(0, Math.min(1, (t - start) / duration));
  if (t < start || t >= start + duration) return;
  ctx.save(); ctx.fillStyle = VIDEO_COLORS.night;
  if (type === 'whip') { ctx.globalAlpha = (1 - k) * 0.35; ctx.fillRect(k * w, 0, w * 0.32, h); }
  else if (type === 'match') { ctx.globalAlpha = (1 - k) * 0.35; ctx.beginPath(); ctx.arc(w / 2, h / 2, 250 * k, 0, Math.PI * 2); ctx.fill(); }
  else if (type === 'wipe') { ctx.globalAlpha = (1 - k) * 0.5; ctx.fillRect(k * w, 0, w * 0.25, h); }
  else throw new Error(`transição desconhecida: ${type}`);
  ctx.restore();
}
