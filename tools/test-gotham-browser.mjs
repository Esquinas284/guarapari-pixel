// Run with PLAYWRIGHT_MODULE=/path/to/playwright PLAYWRIGHT_BROWSERS_PATH=/path/to/browsers node tools/test-gotham-browser.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = resolve('site');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const file = resolve(root, '.' + pathname);
  if (!file.startsWith(root + '/') && file !== root) { res.writeHead(403).end(); return; }
  try { const data = await readFile(file); res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' }).end(data); }
  catch { res.writeHead(404).end(); }
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
const origin = `http://127.0.0.1:${server.address().port}`;
try {
  for (const viewport of [{ width: 360, height: 640 }, { width: 640, height: 360 }]) {
    const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/index.html?gotham=teste');
    await page.evaluate(() => { localStorage.setItem('gp_gotham', JSON.stringify({ fase: 5, tempo: 1234, inicio: Date.now() - 5000 })); });
    await page.evaluate(async () => { const { gothampari } = await import('/js/gotham-hd.js'); window.__game = gothampari(); });
    await page.waitForTimeout(500);
    await page.locator('#mg .mgbtn').click();
    await page.waitForFunction(() => window.__gc?.()?.estado?.modo === 'ataque');
    if (process.env.GOTHAM_SCREENSHOTS && viewport.width === 360) { await mkdir('docs/screenshots', { recursive: true }); await page.screenshot({ path: 'docs/screenshots/gua-9-boss.png' }); }
    for (let turn = 0; turn < 20; turn++) {
      const state = await page.evaluate(() => window.__gc().estado);
      if (state?.modo === 'fim') break;
      if (state.modo === 'defesa') {
        await page.evaluate(() => { const s = window.__gc().estado; for (const a of s.ataques) { a.passou = true; a.feito = true; a.x = -100; a.t = 2; } window.__frame(1); });
        continue;
      }
      await page.evaluate(() => {
        for (let n = 0; n < 300; n++) {
          const s = window.__gc().estado;
          if (s.cur >= s.zona + 5 && s.cur <= s.zona + s.larg - 5) break;
          window.__frame(1, 1 / 60);
        }
        window.__gc().toque();
      });
    }
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('gp_gotham')).fase === 6, null, { timeout: 5000 });
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('gp_gotham')));
    if (process.env.GOTHAM_SCREENSHOTS && viewport.width === 360) await page.screenshot({ path: 'docs/screenshots/gua-9-vitoria.png' });
    assert.ok(saved.fim);
    assert.equal(saved.tempo >= 1234, true);
    await page.locator('#mg .mgx').click();
    await page.evaluate(async () => { const { gothampari } = await import('/js/gotham-hd.js'); window.__game = gothampari(); });
    await page.waitForFunction(() => window.__gc?.()?.toque && document.querySelector('#mg .mgbtn')?.textContent.includes('FOTO'));
    const reopened = await page.evaluate(() => JSON.parse(localStorage.getItem('gp_gotham')));
    assert.equal(reopened.fim, saved.fim);
    assert.deepEqual(errors, []);
    console.log(`boss victory, reopen and save: ${viewport.width}x${viewport.height} OK`);
    await page.close();
  }
  for (const viewport of [{ width: 360, height: 640 }, { width: 640, height: 360 }]) for (const fase of [1, 2, 3, 4]) {
    const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/index.html?gotham=teste');
    await page.evaluate(fase => localStorage.setItem('gp_gotham', JSON.stringify({ fase, tempo: 0, inicio: Date.now() })), fase);
    await page.evaluate(async () => { const { gothampari } = await import('/js/gotham-hd.js'); window.__game = gothampari(); });
    await page.waitForTimeout(500); await page.locator('#mg .mgbtn').click();
    await page.waitForFunction(() => window.__gc?.()?.estado);
    const box = await page.locator('#mg .mgbox').boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= viewport.width, `phase ${fase} fits ${viewport.width}x${viewport.height}`);
    if (fase === 1) {
      const rect = await page.evaluate(() => window.__gc().estado.rects[0]);
      const canvas = await page.locator('#mg canvas').boundingBox();
      await page.mouse.click(canvas.x + (rect.x + 20) * canvas.width / 300, canvas.y + (rect.y + 15) * canvas.height / 190);
      await page.locator('#mg .mgPause').click();
      assert.equal(await page.locator('#mg').getAttribute('data-phase'), 'paused');
      const pausedAt = await page.evaluate(async () => (await import('/js/estabilidade55.js')).gameNow());
      await page.waitForTimeout(120);
      const stillAt = await page.evaluate(async () => (await import('/js/estabilidade55.js')).gameNow());
      assert.ok(stillAt - pausedAt < 5, 'manual pause freezes game time');
      await page.locator('#mg .mgGate').click();
      const hiddenAt = await page.evaluate(async () => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: true });
        document.dispatchEvent(new Event('visibilitychange'));
        return (await import('/js/estabilidade55.js')).gameNow();
      });
      await page.waitForTimeout(120);
      const hiddenStillAt = await page.evaluate(async () => (await import('/js/estabilidade55.js')).gameNow());
      assert.ok(hiddenStillAt - hiddenAt < 5, 'background freezes game time');
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: false });
        document.dispatchEvent(new Event('visibilitychange'));
      });
    } else if (fase === 2) {
      await page.keyboard.press('ArrowRight');
      await page.locator('#mg canvas').click({ position: { x: 40, y: 40 } });
    } else if (fase === 3) {
      await page.locator('#mg .mgbtn').click();
    } else {
      await page.waitForFunction(() => window.__gc?.()?.estado?.modo === 'vez', null, { timeout: 10000 });
      await page.keyboard.press('1');
    }
    assert.deepEqual(errors, [], `phase ${fase} has no page error`);
    console.log(`phase ${fase} touch/keyboard/pause smoke: ${viewport.width}x${viewport.height} OK`);
    await page.close();
  }
  for (const light of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });
    await page.goto(origin + '/index.html?gotham=teste');
    await page.evaluate(() => localStorage.setItem('gp_gotham', JSON.stringify({ fase: 5, inicio: Date.now() })));
    await page.evaluate(async light => {
      const { setActivityQuality } = await import('/js/minigames.js');
      const { gothampari } = await import('/js/gotham-hd.js');
      setActivityQuality(light); window.__game = gothampari();
    }, light);
    await page.waitForTimeout(500); await page.locator('#mg .mgbtn').click();
    const sample = await page.evaluate(() => {
      const cv = document.querySelector('#mg canvas');
      const times = []; for (let i = 0; i < 5; i++) { const start = performance.now(); window.__frame(60); times.push(performance.now() - start); }
      times.sort((a, b) => a - b); return { ms: times[2], width: cv.width, height: cv.height };
    });
    assert.equal(sample.width, light ? 300 : 600);
    assert.equal(sample.height, light ? 190 : 380);
    console.log(`${light ? 'light' : 'normal'} render median: ${sample.ms.toFixed(0)} ms / 60 frames, ${sample.width}x${sample.height}`);
    await page.close();
  }
} finally { await browser.close(); server.close(); }
