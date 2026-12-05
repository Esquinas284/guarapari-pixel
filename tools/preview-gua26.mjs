// Evidência local do GUA-26; rascunho mudo, nunca destinado a publicação.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from '/usr/local/lib/node_modules/playwright-core/index.mjs';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'episodios/ep19/qa/gua26');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const server = spawn('node', [path.join(root, 'site/server.js')], { env: { ...process.env, PORT: '5188', HOST: '127.0.0.1' }, stdio: 'ignore' });
for (let i = 0; i < 80; i++) {
  try { if ((await fetch('http://127.0.0.1:5188/healthz')).ok) break; } catch {}
  await new Promise(r => setTimeout(r, 200));
}
const ff = args => {
  const r = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args]);
  if (r.status) throw new Error(r.stderr.toString());
};
try {
  for (const [label, port] of [['antes', 5189], ['depois', 5188]].filter(([label]) => !process.argv[2] || process.argv[2] === label)) {
    const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${port}/?video=manual&dados=ep19&ep=ep19&t=0`);
    await page.waitForFunction(() => !!window.EP, { timeout: 30000 });
    const dir = path.join(out, label); fs.mkdirSync(dir, { recursive: true });
    const capture = async (t, file) => {
      const data = await page.evaluate(t => { window.EP.frame(t); return document.querySelector('#map').toDataURL('image/png').split(',')[1]; }, t);
      fs.writeFileSync(path.join(dir, file), Buffer.from(data, 'base64'));
      if (errors.length) throw new Error(`${label} ${t}s: ${errors.join('; ')}`);
    };
    for (let s = 0; s <= 10; s++) await capture(s, `sec-${String(s).padStart(2, '0')}.png`);
    for (let f = 0; f < 90; f++) await capture(6 + f / 30, `clip-${String(f).padStart(3, '0')}.png`);
    ff(['-framerate', '1', '-i', path.join(dir, 'sec-%02d.png'), '-vf', 'scale=180:320,tile=4x3', '-frames:v', '1', path.join(out, `${label}-0a10-grade.jpg`)]);
    ff(['-framerate', '30', '-i', path.join(dir, 'clip-%03d.png'), '-vf', 'scale=540:960:flags=neighbor', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', path.join(out, `${label}-6a9-rascunho-sem-voz.mp4`)]);
    fs.copyFileSync(path.join(dir, 'sec-07.png'), path.join(out, `${label}-lannay-7s.png`));
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(`${label}: 0–10 s, 6–9 s, sem erros`);
    await page.close();
  }
} finally { await browser.close(); server.kill(); }
