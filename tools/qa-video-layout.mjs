// Prévia visual curta do componente reutilizável; não é conteúdo para publicar.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '/usr/local/lib/node_modules/playwright-core/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] || '/tmp/gua23-layout-preview';
fs.mkdirSync(out, { recursive: true });
const html = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#091526"><canvas id="c" width="1080" height="1920"></canvas></body></html>`;
const server = http.createServer((req, res) => {
  if (req.url === '/') { res.setHeader('Content-Type', 'text/html'); res.end(html); return; }
  if (!/^\/video\/(captions|layout)\.js$/.test(req.url)) { res.writeHead(404).end(); return; }
  res.setHeader('Content-Type', 'text/javascript'); res.end(fs.readFileSync(path.join(root, 'site', req.url)));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/`);
  for (let frame = 0; frame < 90; frame++) {
    const png = await page.evaluate(async f => {
      const { drawKaraoke } = await import('/video/captions.js');
      const { VIDEO_LAYOUT } = await import('/video/layout.js');
      const c = document.getElementById('c'), x = c.getContext('2d'), t = f / 30;
      x.fillStyle = '#091526'; x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = '#14315b'; x.fillRect(90, 420, 900, 650);
      x.fillStyle = '#f2c14e'; x.fillRect(330 + Math.sin(t * 3) * 100, 610, 240, 260);
      x.fillStyle = '#fff'; x.font = 'bold 64px sans-serif'; x.textAlign = 'center';
      x.fillText('PRÉVIA DE LAYOUT', 540, 260);
      x.fillStyle = '#e63946'; x.fillRect(90, 1320, 800, 170);
      x.fillStyle = '#fff'; x.fillText('CTA DE TESTE', 490, 1425);
      const words = [
        { text: 'RETA', start: 0, end: .5 }, { text: 'FINAL', start: .5, end: 1 },
        { text: 'CADA', start: 1, end: 1.5 }, { text: 'PALAVRA', start: 1.5, end: 2 },
        { text: 'NO', start: 2, end: 2.5 }, { text: 'TEMPO', start: 2.5, end: 3 },
      ];
      drawKaraoke(x, words, t, VIDEO_LAYOUT);
      return c.toDataURL('image/png').split(',')[1];
    }, frame);
    fs.writeFileSync(path.join(out, `${String(frame).padStart(5, '0')}.png`), Buffer.from(png, 'base64'));
  }
  const run = args => { const result = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args]); if (result.status) throw new Error(result.stderr.toString()); };
  run(['-framerate', '30', '-i', path.join(out, '%05d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', path.join(out, 'rascunho.mp4')]);
  run(['-i', path.join(out, 'rascunho.mp4'), '-vf', 'fps=1,scale=180:320,tile=3x1', '-frames:v', '1', path.join(out, 'grade.jpg')]);
  console.log(out);
} finally { await browser.close(); server.close(); }
