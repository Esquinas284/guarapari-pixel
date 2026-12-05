// Grade 1 quadro/s do Ep.19 v2, em rascunho; valida todas as caixas do diretor.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from '/usr/local/lib/node_modules/playwright-core/index.mjs';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'episodios/ep19/qa/gua26');
const tmp = path.join(out, '_audit'); fs.mkdirSync(tmp, { recursive: true });
const srv = spawn('node', [path.join(root, 'site/server.js')], { env: { ...process.env, PORT: '5188', HOST: '127.0.0.1' }, stdio: 'ignore' });
let browser;
try {
  for (let i = 0; i < 80; i++) { try { if ((await fetch('http://127.0.0.1:5188/healthz')).ok) break; } catch {} await new Promise(r => setTimeout(r, 200)); }
  browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:5188/?video=manual&dados=ep19&ep=ep19&t=0');
  await page.waitForFunction(() => !!window.EP);
  for (let s = 0; s <= 41; s++) {
    const data = await page.evaluate(t => { window.EP.frame(t); return document.querySelector('#map').toDataURL('image/jpeg', .85).split(',')[1]; }, s);
    fs.writeFileSync(path.join(tmp, `${String(s).padStart(2, '0')}.jpg`), Buffer.from(data, 'base64'));
    if (errors.length) throw new Error(`${s}s: ${errors.join('; ')}`);
  }
  const ff = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', '1', '-i', path.join(tmp, '%02d.jpg'), '-vf', 'scale=180:320,tile=6x7', '-frames:v', '1', path.join(out, 'depois-ep19-grade-completa.jpg')]);
  if (ff.status) throw new Error(ff.stderr.toString());
  fs.copyFileSync(path.join(tmp, '40.jpg'), path.join(out, 'depois-creditos-40s.jpg'));
  const last = await page.evaluate(() => { window.EP.frame(41.5); return document.querySelector('#map').toDataURL('image/jpeg', .85).split(',')[1]; });
  fs.writeFileSync(path.join(out, 'depois-loop-final.jpg'), Buffer.from(last, 'base64'));
  console.log('Ep.19: 42 quadros auditados, sem erro de layout');
} finally { if (browser) await browser.close(); srv.kill(); fs.rmSync(tmp, { recursive: true, force: true }); }
