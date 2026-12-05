// Coordenadas em pixels para vídeos verticais 1080 × 1920.
export const VIDEO_LAYOUT = Object.freeze({
  title: { x: 90, y: 150, w: 900, h: 250 },
  scene: { x: 90, y: 420, w: 900, h: 650 },
  caption: { x: 90, y: 1110, w: 800, h: 170 },
  cta: { x: 90, y: 1320, w: 800, h: 170 },
});

export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function checkLayout(elements, { width = 1080, height = 1920 } = {}) {
  const warnings = [];
  for (const [name, box] of Object.entries(elements)) {
    if (!box) continue;
    if (box.x < 90 || box.x + box.w > width - 90 || box.y < 0 || box.y + box.h > Math.min(1500, height))
      warnings.push(`${name}: fora da zona segura`);
    if (box.y < 1700 && box.y + box.h > 1100 && box.x + box.w > 900)
      warnings.push(`${name}: invade a interface direita do Reels`);
  }
  const entries = Object.entries(elements).filter(([, b]) => b);
  for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
    if (overlaps(entries[i][1], entries[j][1])) warnings.push(`${entries[i][0]} × ${entries[j][0]}: sobreposição`);
  }
  return warnings;
}

export function assertLayout(elements, opts) {
  const warnings = checkLayout(elements, opts);
  if (warnings.length) throw new Error(warnings.join('; '));
}
