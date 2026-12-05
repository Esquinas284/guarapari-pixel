import { VIDEO_LAYOUT, assertLayout } from './layout.js';

const letters = word => Math.max(1, [...word.replace(/[^\p{L}\p{N}]/gu, '')].length);

// Fallback explícito: estimativa por letras dentro dos intervalos de fala do silencedetect.
export function estimateWords(lines, seg, silences = []) {
  return lines.flatMap((line, lineIndex) => {
    const [start, end] = seg[lineIndex];
    const pauses = silences.filter(s => s.start > start && s.end < end).sort((a, b) => a.start - b.start);
    const spans = []; let from = start;
    for (const pause of pauses) { spans.push([from, pause.start]); from = pause.end; }
    spans.push([from, end]);
    const spoken = spans.reduce((n, [a, b]) => n + b - a, 0);
    const at = fraction => { let target = fraction * spoken; for (const [a, b] of spans) { if (target <= b - a) return a + target; target -= b - a; } return end; };
    const tokens = line.trim().split(/\s+/).filter(Boolean), weights = tokens.map(letters);
    const total = weights.reduce((a, b) => a + b, 0); let used = 0;
    return tokens.map((text, i) => { const word = { text, start: at(used / total), end: at((used + weights[i]) / total), line: lineIndex, approximate: true }; used += weights[i]; return word; });
  });
}

// ElevenLabs retorna alignment e às vezes normalized_alignment, ambos por caractere.
export function wordsFromAlignment(alignment) {
  const chars = alignment?.characters, starts = alignment?.character_start_times_seconds, ends = alignment?.character_end_times_seconds;
  if (!Array.isArray(chars) || !Array.isArray(starts) || !Array.isArray(ends) || chars.length !== starts.length || chars.length !== ends.length)
    throw new Error('Alinhamento do ElevenLabs inválido');
  const out = []; let current = null;
  for (let i = 0; i < chars.length; i++) {
    if (/\s/u.test(chars[i])) { if (current) { out.push(current); current = null; } continue; }
    if (!current) current = { text: '', start: starts[i], end: ends[i] };
    current.text += chars[i]; current.end = ends[i];
  }
  if (current) out.push(current);
  if (out.some((w, i) => !Number.isFinite(w.start) || !Number.isFinite(w.end) || w.end < w.start || (i && w.start < out[i - 1].start)))
    throw new Error('Timestamps do ElevenLabs fora de ordem');
  return out;
}

export function groupWords(words, size = 3) {
  if (size < 2 || size > 4) throw new Error('Blocos devem ter 2 a 4 palavras');
  const chunks = [];
  for (let i = 0; i < words.length;) {
    const remaining = words.length - i;
    const count = remaining === size + 1 ? 2 : Math.min(size, remaining);
    chunks.push({ words: words.slice(i, i + count), start: words[i].start, end: words[i + count - 1].end });
    i += count;
  }
  return chunks;
}

export function drawKaraoke(ctx, words, t, { caption = VIDEO_LAYOUT.caption, title, cta, scene, fontSize = 64 } = {}) {
  const boxes = { title, scene, caption, cta };
  assertLayout(boxes, { width: ctx.canvas.width, height: ctx.canvas.height });
  const chunk = groupWords(words).find((c, i, all) => t >= c.start && t < (all[i + 1]?.start ?? c.end + 0.12));
  if (!chunk) return;
  const active = chunk.words.findIndex((w, i) => t >= w.start && t < (chunk.words[i + 1]?.start ?? w.end + 0.12));
  ctx.save();
  ctx.fillStyle = 'rgba(5, 10, 24, .82)'; ctx.fillRect(caption.x, caption.y, caption.w, caption.h);
  ctx.font = `900 ${fontSize}px Montserrat`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const parts = chunk.words.map(w => w.text.toUpperCase());
  const space = ctx.measureText(' ').width;
  const widths = parts.map(p => ctx.measureText(p).width);
  const total = widths.reduce((a, b) => a + b, 0) + space * (parts.length - 1);
  const scale = Math.min(1, (caption.w - 40) / total);
  ctx.translate(caption.x + caption.w / 2, caption.y + caption.h / 2); ctx.scale(scale, scale);
  let x = -total / 2;
  parts.forEach((part, i) => { ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.strokeStyle = '#06101D'; ctx.strokeText(part, x, 0); ctx.fillStyle = i === active ? '#FFD166' : '#FFFFFF'; ctx.fillText(part, x, 0); x += widths[i] + space; });
  ctx.restore();
}
